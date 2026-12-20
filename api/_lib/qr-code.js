// ==========================================================================
// QRコード生成(店舗ページの共有欄用)。外部CDN・外部APIに依存しないため、
// サーバー側でQRコードのモジュール(白黒のマス目)を組み立て、SVGとして出す。
// 対応範囲：バイトモード(UTF-8)・誤り訂正レベルM・バージョン1〜10。
// 店舗ページのURL(https://machinau.jp/shop/{storeId})は最長でもこの範囲に入る。
// 範囲を超える文字列は null を返し、呼び出し側はQRを出さない(壊れたQRを出さない)。
// このファイルは Vercel Function ではない(api/_lib 配下)。
// ==========================================================================

// バージョンごとの誤り訂正レベルMのブロック構成。
// [誤り訂正コードワード数/ブロック, [[ブロック数, データコードワード数/ブロック], ...]]
const QR_M_BLOCKS = [
  null,
  [10, [[1, 16]]],
  [16, [[1, 28]]],
  [26, [[1, 44]]],
  [18, [[2, 32]]],
  [24, [[2, 43]]],
  [16, [[4, 27]]],
  [18, [[4, 31]]],
  [22, [[2, 38], [2, 39]]],
  [22, [[3, 36], [2, 37]]],
  [26, [[4, 43], [1, 44]]]
];

// 位置合わせパターンの中心座標(バージョンごと)。
const QR_ALIGNMENT_CENTERS = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50]
];

// 余りビット数(バージョンごと)。
const QR_REMAINDER_BITS = [0, 0, 7, 7, 7, 7, 7, 0, 0, 0, 0];

function qrDataCodewordCount(version) {
  return QR_M_BLOCKS[version][1].reduce(function(total, group) {
    return total + group[0] * group[1];
  }, 0);
}

// バイトモードの文字数指示子はバージョン1〜9で8ビット、10〜26で16ビット。
function qrCharCountBits(version) {
  return version <= 9 ? 8 : 16;
}

function qrChooseVersion(byteLength) {
  for (let version = 1; version <= 10; version += 1) {
    const neededBits = 4 + qrCharCountBits(version) + byteLength * 8;
    if (neededBits <= qrDataCodewordCount(version) * 8) {
      return version;
    }
  }
  return 0;
}

// ---- ガロア体 GF(256) の演算(原始多項式 x^8+x^4+x^3+x^2+1) ----
const QR_GF_EXP = new Array(512);
const QR_GF_LOG = new Array(256);
(function buildGaloisTables() {
  let value = 1;
  for (let i = 0; i < 255; i += 1) {
    QR_GF_EXP[i] = value;
    QR_GF_LOG[value] = i;
    value <<= 1;
    if (value & 0x100) {
      value ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i += 1) {
    QR_GF_EXP[i] = QR_GF_EXP[i - 255];
  }
})();

function qrGfMultiply(a, b) {
  return a === 0 || b === 0 ? 0 : QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
}

// 誤り訂正コードワード(Reed-Solomon)。生成多項式は (x-α^0)...(x-α^(n-1))。
function qrErrorCorrectionCodewords(data, ecLength) {
  const generator = [1];
  for (let i = 0; i < ecLength; i += 1) {
    const next = new Array(generator.length + 1).fill(0);
    for (let j = 0; j < generator.length; j += 1) {
      next[j] ^= qrGfMultiply(generator[j], QR_GF_EXP[i]);
      next[j + 1] ^= generator[j];
    }
    generator.splice(0, generator.length, ...next);
  }
  // generator は低次→高次の順。割り算は高次側から行う。
  const result = new Array(ecLength).fill(0);
  for (const byte of data) {
    const factor = byte ^ result.shift();
    result.push(0);
    if (factor !== 0) {
      for (let i = 0; i < ecLength; i += 1) {
        result[i] ^= qrGfMultiply(generator[ecLength - 1 - i], factor);
      }
    }
  }
  return result;
}

// データコードワード列(モード・文字数・データ・終端・パディング)を組み立てる。
function qrBuildDataCodewords(bytes, version) {
  const capacityBits = qrDataCodewordCount(version) * 8;
  const bits = [];
  const pushBits = function(value, length) {
    for (let i = length - 1; i >= 0; i -= 1) {
      bits.push((value >>> i) & 1);
    }
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, qrCharCountBits(version));
  for (const byte of bytes) {
    pushBits(byte, 8);
  }
  pushBits(0, Math.min(4, capacityBits - bits.length));
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }
  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j += 1) {
      byte = (byte << 1) | bits[i + j];
    }
    codewords.push(byte);
  }
  const padBytes = [0xec, 0x11];
  for (let i = 0; codewords.length < qrDataCodewordCount(version); i += 1) {
    codewords.push(padBytes[i % 2]);
  }
  return codewords;
}

// ブロック分割・誤り訂正・インターリーブ後の最終ビット列。
function qrBuildFinalBits(bytes, version) {
  const dataCodewords = qrBuildDataCodewords(bytes, version);
  const ecLength = QR_M_BLOCKS[version][0];
  const blocks = [];
  let offset = 0;
  for (const group of QR_M_BLOCKS[version][1]) {
    for (let i = 0; i < group[0]; i += 1) {
      const data = dataCodewords.slice(offset, offset + group[1]);
      offset += group[1];
      blocks.push({ data: data, ec: qrErrorCorrectionCodewords(data, ecLength) });
    }
  }
  const bits = [];
  const pushByte = function(byte) {
    for (let i = 7; i >= 0; i -= 1) {
      bits.push((byte >>> i) & 1);
    }
  };
  const maxDataLength = Math.max(...blocks.map(function(block) { return block.data.length; }));
  for (let i = 0; i < maxDataLength; i += 1) {
    for (const block of blocks) {
      if (i < block.data.length) {
        pushByte(block.data[i]);
      }
    }
  }
  for (let i = 0; i < ecLength; i += 1) {
    for (const block of blocks) {
      pushByte(block.ec[i]);
    }
  }
  for (let i = 0; i < QR_REMAINDER_BITS[version]; i += 1) {
    bits.push(0);
  }
  return bits;
}

function qrMaskApplies(mask, row, column) {
  switch (mask) {
    case 0: return (row + column) % 2 === 0;
    case 1: return row % 2 === 0;
    case 2: return column % 3 === 0;
    case 3: return (row + column) % 3 === 0;
    case 4: return (Math.floor(row / 2) + Math.floor(column / 3)) % 2 === 0;
    case 5: return ((row * column) % 2) + ((row * column) % 3) === 0;
    case 6: return (((row * column) % 2) + ((row * column) % 3)) % 2 === 0;
    default: return (((row + column) % 2) + ((row * column) % 3)) % 2 === 0;
  }
}

// 形式情報(誤り訂正レベルM=00・マスク番号)。BCH(15,5)+固定マスク。
function qrFormatBits(mask) {
  const data = (0b00 << 3) | mask;
  let remainder = data;
  for (let i = 0; i < 10; i += 1) {
    remainder = (remainder << 1) ^ (((remainder >>> 9) & 1) !== 0 ? 0x537 : 0);
  }
  return (((data << 10) | (remainder & 0x3ff)) ^ 0x5412) & 0x7fff;
}

// 型番情報(バージョン7以上)。BCH(18,6)。
function qrVersionBits(version) {
  let remainder = version;
  for (let i = 0; i < 12; i += 1) {
    remainder = (remainder << 1) ^ (((remainder >>> 11) & 1) !== 0 ? 0x1f25 : 0);
  }
  return ((version << 12) | (remainder & 0xfff)) & 0x3ffff;
}

// マスク評価(ペナルティ)。規格の4規則で読み取りやすさを比べる。
function qrPenaltyScore(modules) {
  const size = modules.length;
  let score = 0;
  const lines = [];
  for (let i = 0; i < size; i += 1) {
    lines.push(modules[i]);
    lines.push(modules.map(function(row) { return row[i]; }));
  }
  // 規則1：同じ色が5つ以上連続
  for (const line of lines) {
    let runColor = line[0];
    let runLength = 1;
    for (let i = 1; i <= size; i += 1) {
      if (i < size && line[i] === runColor) {
        runLength += 1;
      } else {
        if (runLength >= 5) {
          score += 3 + (runLength - 5);
        }
        runColor = line[i];
        runLength = 1;
      }
    }
  }
  // 規則2：2x2の同色ブロック
  for (let row = 0; row < size - 1; row += 1) {
    for (let column = 0; column < size - 1; column += 1) {
      const color = modules[row][column];
      if (modules[row][column + 1] === color && modules[row + 1][column] === color && modules[row + 1][column + 1] === color) {
        score += 3;
      }
    }
  }
  // 規則3：位置検出パターンに似た並び(1011101の前後どちらかに4マス分の白)
  const patternA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const patternB = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  for (const line of lines) {
    for (let i = 0; i + 11 <= size; i += 1) {
      let matchA = true;
      let matchB = true;
      for (let j = 0; j < 11; j += 1) {
        if (line[i + j] !== patternA[j]) { matchA = false; }
        if (line[i + j] !== patternB[j]) { matchB = false; }
      }
      if (matchA || matchB) {
        score += 40;
      }
    }
  }
  // 規則4：黒マスの割合の偏り
  let darkCount = 0;
  for (const row of modules) {
    for (const cell of row) {
      darkCount += cell;
    }
  }
  const percent = (darkCount * 100) / (size * size);
  score += Math.floor(Math.abs(percent - 50) / 5) * 10;
  return score;
}

// 文字列からQRコードのモジュール行列(1=黒・0=白、余白なし)を作る。
// 対応範囲を超える場合は null。
export function buildQrCodeModules(text) {
  if (typeof text !== "string" || text === "") {
    return null;
  }
  const bytes = Array.from(new TextEncoder().encode(text));
  const version = qrChooseVersion(bytes.length);
  if (version === 0) {
    return null;
  }
  const size = version * 4 + 17;
  const finalBits = qrBuildFinalBits(bytes, version);

  // 機能パターンの配置(マスクごとに複製するため、土台を1つ作る)。
  const base = Array.from({ length: size }, function() { return new Array(size).fill(-1); });
  const setModule = function(row, column, value) {
    if (row >= 0 && row < size && column >= 0 && column < size) {
      base[row][column] = value;
    }
  };
  // 位置検出パターンと分離帯
  const drawFinder = function(top, left) {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const inRing = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6);
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setModule(top + dr, left + dc, inRing || inCore ? 1 : 0);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);
  // タイミングパターン
  for (let i = 8; i < size - 8; i += 1) {
    setModule(6, i, i % 2 === 0 ? 1 : 0);
    setModule(i, 6, i % 2 === 0 ? 1 : 0);
  }
  // 位置合わせパターン(位置検出と重なる隅は除く)
  const centers = QR_ALIGNMENT_CENTERS[version];
  for (const centerRow of centers) {
    for (const centerColumn of centers) {
      const overlapsFinder =
        (centerRow <= 8 && centerColumn <= 8) ||
        (centerRow <= 8 && centerColumn >= size - 9) ||
        (centerRow >= size - 9 && centerColumn <= 8);
      if (overlapsFinder) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const ring = Math.max(Math.abs(dr), Math.abs(dc));
          setModule(centerRow + dr, centerColumn + dc, ring === 1 ? 0 : 1);
        }
      }
    }
  }
  // 形式情報の予約(値はマスク決定後に書く。暗黒モジュールは常に黒)
  for (let i = 0; i <= 8; i += 1) {
    if (base[8][i] === -1) { base[8][i] = 0; }
    if (base[i][8] === -1) { base[i][8] = 0; }
  }
  for (let i = 0; i < 8; i += 1) {
    base[8][size - 1 - i] = 0;
    base[size - 1 - i][8] = 0;
  }
  base[size - 8][8] = 1;
  // 型番情報(バージョン7以上)
  if (version >= 7) {
    const versionBits = qrVersionBits(version);
    for (let i = 0; i < 18; i += 1) {
      const bit = (versionBits >>> i) & 1;
      base[Math.floor(i / 3)][size - 11 + (i % 3)] = bit;
      base[size - 11 + (i % 3)][Math.floor(i / 3)] = bit;
    }
  }

  // データビットの配置(右下から2列ずつ、上下交互)。マスクはデータ部だけに掛ける。
  const placeData = function(mask) {
    const modules = base.map(function(row) { return row.slice(); });
    let bitIndex = 0;
    let upward = true;
    for (let column = size - 1; column > 0; column -= 2) {
      if (column === 6) {
        column -= 1;
      }
      for (let step = 0; step < size; step += 1) {
        const row = upward ? size - 1 - step : step;
        for (const currentColumn of [column, column - 1]) {
          if (modules[row][currentColumn] === -1) {
            let bit = bitIndex < finalBits.length ? finalBits[bitIndex] : 0;
            bitIndex += 1;
            if (qrMaskApplies(mask, row, currentColumn)) {
              bit ^= 1;
            }
            modules[row][currentColumn] = bit;
          }
        }
      }
      upward = !upward;
    }
    // 形式情報の書き込み
    const formatBits = qrFormatBits(mask);
    const formatBit = function(i) { return (formatBits >>> i) & 1; };
    for (let i = 0; i <= 5; i += 1) { modules[i][8] = formatBit(i); }
    modules[7][8] = formatBit(6);
    modules[8][8] = formatBit(7);
    modules[8][7] = formatBit(8);
    for (let i = 9; i < 15; i += 1) { modules[8][14 - i] = formatBit(i); }
    for (let i = 0; i < 8; i += 1) { modules[8][size - 1 - i] = formatBit(i); }
    for (let i = 8; i < 15; i += 1) { modules[size - 15 + i][8] = formatBit(i); }
    modules[size - 8][8] = 1;
    return modules;
  };

  let bestModules = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask += 1) {
    const modules = placeData(mask);
    const score = qrPenaltyScore(modules);
    if (score < bestScore) {
      bestScore = score;
      bestModules = modules;
    }
  }
  return bestModules;
}

// QRコードをSVG文字列にする(余白4マス・白地に黒)。作れない文字列は空文字。
export function buildQrCodeSvg(text, ariaLabel) {
  const modules = buildQrCodeModules(text);
  if (!modules) {
    return "";
  }
  const size = modules.length;
  const quiet = 4;
  const total = size + quiet * 2;
  let path = "";
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      if (modules[row][column] === 1) {
        path += "M" + (column + quiet) + " " + (row + quiet) + "h1v1h-1z";
      }
    }
  }
  const label = typeof ariaLabel === "string" && ariaLabel !== ""
    ? " role=\"img\" aria-label=\"" + ariaLabel.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\"", "&quot;") + "\""
    : " aria-hidden=\"true\"";
  return "<svg class=\"share-qr\" viewBox=\"0 0 " + total + " " + total + "\"" + label +
    " xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"" + total + "\" height=\"" + total +
    "\" fill=\"#ffffff\"/><path d=\"" + path + "\" fill=\"#000000\"/></svg>";
}
