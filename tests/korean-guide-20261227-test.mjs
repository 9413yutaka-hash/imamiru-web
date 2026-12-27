// 全面調査プラン項目12｜韓国語案内の追随（2026-12-27追加）
// - 規約・特商法・プライバシー冒頭に韓国語の注意書きがあり、日本語文も韓国語に触れる
// - shop.html の紹介文翻訳説明に韓国語がある
// - shop.html / shop-guide.html の「日本語版のみ」注意書きが韓国語利用者に韓国語で出る
// - プライバシーの最終更新日・改定履歴に韓国語追加が残っている
// run: node tests/korean-guide-20261227-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

const KO_NOTE = "이 페이지의 공식 문서는 일본어판입니다. 현재 한국어 번역은 제공하지 않으며, 내용에 차이가 있는 경우 일본어판이 우선합니다.";
for (const f of ["terms.html", "tokushoho.html", "privacy.html"]) {
  const s = read(f);
  t(`${f} 冒頭に韓国語の注意書き`, s.includes(KO_NOTE));
  t(`${f} 日本語文が英語・繁體中文・韓国語に触れる`, s.includes("英語・繁體中文・韓国語の翻訳は現時点では用意しておらず"));
  t(`${f} 既存の英語・繁體中文の注意書きが残っている`,
    s.includes("This page's official text is the Japanese version.") &&
    s.includes("本頁正式文本為日文版。"));
}

const shop = read("shop.html");
t("shop.html 紹介文翻訳説明に韓国語", shop.includes("紹介文は、英語・繁體中文・韓国語の表示で自動翻訳されます（店名・住所は原文のままです）。"));

const KO_NOTICE = "이 페이지는 현재 일본어로만 제공됩니다. 가게 등록 및 관리 화면은 한국어로 사용할 수 있으며, 이용약관과 개인정보 처리방침은 일본어로만 제공됩니다.";

// 注意書きスクリプトを実際に動かして言語判定を確認する
function noticeText(file, { search = "", stored = null, navLang = "ja" } = {}) {
  const s = read(file);
  const m = s.match(/<script>\n(\(function\(\)\{var lang="ja";[\s\S]*?\}\)\(\);)\n<\/script>/);
  if (!m) return null;
  const el = { hidden: true, textContent: "" };
  const ctx = {
    URLSearchParams,
    location: { search },
    localStorage: { getItem: () => stored },
    navigator: { language: navLang },
    document: { getElementById: () => el },
  };
  vm.createContext(ctx);
  vm.runInContext(m[1], ctx);
  return el;
}

for (const f of ["shop.html", "shop-guide.html"]) {
  const ko1 = noticeText(f, { search: "?lang=ko" });
  t(`${f} ?lang=ko で韓国語の注意書き`, !!ko1 && ko1.hidden === false && ko1.textContent === KO_NOTICE, ko1);
  const ko2 = noticeText(f, { stored: "ko", navLang: "ja-JP" });
  t(`${f} 保存済み言語 ko で韓国語の注意書き`, !!ko2 && ko2.textContent === KO_NOTICE, ko2);
  const ko3 = noticeText(f, { navLang: "ko-KR" });
  t(`${f} ブラウザ言語 ko で韓国語の注意書き`, !!ko3 && ko3.textContent === KO_NOTICE, ko3);
  const en = noticeText(f, { search: "?lang=en" });
  t(`${f} ?lang=en は従来どおり英語`, !!en && en.textContent.startsWith("This page is currently available in Japanese only."), en);
  const zh = noticeText(f, { search: "?lang=zh-TW" });
  t(`${f} ?lang=zh-TW は従来どおり繁體中文`, !!zh && zh.textContent.startsWith("本頁目前僅提供日文版。"), zh);
  const ja = noticeText(f, { navLang: "ja-JP" });
  t(`${f} 日本語では注意書きを出さない`, !!ja && ja.hidden === true, ja);
}

const priv = read("privacy.html");
t("privacy 最終更新日が2026年12月27日", priv.includes('<p class="updated">最終更新日：2026年12月27日</p>'));
t("privacy 改定履歴に韓国語追加（2026-12-27）",
  priv.includes('data-revision="2026-12-27"') &&
  priv.includes("2026年12月27日改定：7（表示言語に韓国語を追加）・冒頭の言語案内に韓国語を追加。"));
t("privacy 既存の改定履歴が残っている",
  priv.includes('data-revision="2026-12-23"') && priv.includes('data-revision="2026-12-21"'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
