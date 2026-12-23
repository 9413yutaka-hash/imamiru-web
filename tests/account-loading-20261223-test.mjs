// 全点検No.8 アカウント画面の読み込み中表示（2026-12-23 追加）
// JSとログイン状態の確認が終わるまで、空の枠ではなく
// 「読み込んでいます…」が見えること。文言は編集画面と同じ
// 既存キー store_profile_loading（日・英・繁）を再利用する。
// run: node tests/account-loading-20261223-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };

const html = read("store-account.html");
const dict = read("translations.js");

// 初期HTML（JS実行前）に読み込み中表示が見えている（hiddenでない）
t("初期HTMLに読み込み中パネルがある（hiddenなし）",
  html.includes('<div class="panel" id="accountLoadingPanel">'));
t("読み込み中文言が既存キー＋日本語初期表示",
  html.includes('data-i18n="store_profile_loading">読み込んでいます…</p>'));

// 既存キーに3言語そろっている（applyLanguageで英・繁に切り替わる）
const keyAt = dict.indexOf("store_profile_loading: {");
const keyBlock = keyAt >= 0 ? dict.slice(keyAt, keyAt + 200) : "";
t("辞書キー store_profile_loading がある", keyAt >= 0);
t("辞書キーに日本語がある", keyBlock.includes('ja: "読み込んでいます…"'));
t("辞書キーに英語がある", keyBlock.includes('en: "Loading…"'));
t("辞書キーに繁體中文がある", keyBlock.includes('"zh-TW": "載入中…"'));

// 最初の画面が出る showView() で読み込み中表示を隠す
// （ログイン・新規登録・再設定・アカウント、Firebase初期化失敗時の
//   showView("login") もすべてこの経路を通る）
t("showView() が読み込み中パネルを隠す",
  html.includes('document.getElementById("accountLoadingPanel").hidden = true;'));

// ログインの流れは変えていない（各画面は初期HTMLでhiddenのまま）
for (const view of ["loginView", "signupView", "resetView", "accountView"]) {
  t(`${view} は初期HTMLでhiddenのまま`,
    new RegExp(`id="${view}" hidden`).test(html));
}

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
