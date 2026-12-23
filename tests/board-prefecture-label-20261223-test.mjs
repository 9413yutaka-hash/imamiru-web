// 全点検No.9 掲示板の都道府県ラベル（2026-12-23 追加）
// 「都道府県」ラベルに説明文キー community_board_select_area_guide が
// 当たっており、JS実行後に説明文へ置き換わっていた。
// 正しい既存キー community_board_prefecture_label（日・英・繁）を当てる。
// run: node tests/board-prefecture-label-20261223-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };

const html = read("board.html");
const dict = read("translations.js");

// 都道府県ラベルに正しいキーが当たっている
t("都道府県ラベルは community_board_prefecture_label",
  html.includes('<span data-i18n="community_board_prefecture_label">都道府県</span>'));
t("説明文キーが都道府県ラベルに当たっていない",
  !html.includes('<span data-i18n="community_board_select_area_guide">都道府県</span>'));

// 既存キーに3言語そろっている（applyLanguageで英・繁に切り替わる）
const keyAt = dict.indexOf("community_board_prefecture_label: {");
const keyBlock = keyAt >= 0 ? dict.slice(keyAt, keyAt + 200) : "";
t("辞書キー community_board_prefecture_label がある", keyAt >= 0);
t("辞書キーに日本語がある", keyBlock.includes('ja: "都道府県"'));
t("辞書キーに英語がある", keyBlock.includes('en: "Prefecture"'));
t("辞書キーに繁體中文がある", keyBlock.includes('"zh-TW": "都道府縣"'));

// board.html の data-i18n はすべて辞書にあり、初期表示と辞書の日本語が一致する
// （キー当て違いの再発防止）
const entries = {};
for (const m of dict.matchAll(/^\s{2}([A-Za-z0-9_]+):\s*\{\s*\n\s*ja:\s*"((?:[^"\\]|\\.)*)"/gm)) {
  entries[m[1]] = m[2];
}
let checked = 0, mismatched = [];
for (const m of html.matchAll(/data-i18n="([^"]+)"[^>]*>([^<]*)</g)) {
  checked++;
  if (entries[m[1]] !== m[2].trim()) mismatched.push(m[1]);
}
t(`board.htmlのdata-i18n ${checked}件すべて辞書日本語と一致`, checked > 0 && mismatched.length === 0);
if (mismatched.length) console.log("  不一致:", mismatched.join(", "));

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
