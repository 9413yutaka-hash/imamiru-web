// 全点検No.5 編集画面の繁體中文切替ボタン（2026-12-23 追加）
// store-profile.html の言語切替が日本語／Englishのみで、
// 辞書に繁訳があるのに選べなかった問題の修正確認。
// run: node tests/store-profile-zh-switch-20261223-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };
const html = read("store-profile.html"), dict = read("translations.js");

// 言語切替に3言語のボタンがそろっている
t("日本語ボタンがある", html.includes('<button type="button" data-language="ja" aria-pressed="true">日本語</button>'));
t("Englishボタンがある", html.includes('<button type="button" data-language="en" aria-pressed="false">English</button>'));
t("繁體中文ボタンがある", html.includes('<button type="button" data-language="zh-TW" aria-pressed="false">繁體中文</button>'));

// 切替の仕組みは data-language 共通処理のまま（ボタン追加だけで効く）
t("クリックで currentLanguage を切り替える共通処理がある",
  html.includes('currentLanguage = button.getAttribute("data-language");'));
t("保存済み言語の読み取りが対応言語を検証している",
  html.includes("MACHINAU_SUPPORTED_LANGUAGES.includes(stored)"));

// 辞書に編集画面の繁訳がある（例：画面タイトル）
t("辞書に store_profile_doc_title の繁訳がある",
  dict.includes('"zh-TW": "店家基本資訊｜Machinau"'));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
