// 全面調査2026-12-26 指摘1（代表承認）｜有料店舗カード→専用ページの言語引き継ぎ
// リンク（全面リンク・詳細リンク）とカード本体クリック遷移の両方に現在の
// 表示言語を付ける。日本語は従来どおりクエリ無し。無料オーナーカードは
// 従来どおりモーダル。共有URLは正式URLのまま。
// run: node tests/store-page-lang-handover-20261227-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 300) : ""}`); };

const app = read("app.js");
const indexHtml = read("index.html");

// ヘルパー関数だけを取り出して実際に動かす
const start = app.indexOf("function buildStorePagePathForLanguage(storeId, language) {");
t("buildStorePagePathForLanguage がある", start >= 0);
const end = app.indexOf("\n}\n", start);
const fnSrc = app.slice(start, end + 3);
const ctx = { MACHINAU_DEFAULT_LANGUAGE: "ja" };
vm.createContext(ctx);
vm.runInContext(fnSrc + "\n;globalThis.__build = buildStorePagePathForLanguage;", ctx);
const build = ctx.__build;

t("日本語はクエリ無し（正式URLのまま）", build("abc123", "ja") === "/shop/abc123");
t("英語は ?lang=en", build("abc123", "en") === "/shop/abc123?lang=en");
t("繁體中文は ?lang=zh-TW", build("abc123", "zh-TW") === "/shop/abc123?lang=zh-TW");
t("韓国語は ?lang=ko", build("abc123", "ko") === "/shop/abc123?lang=ko");
t("言語が無い時はクエリ無し", build("abc123", "") === "/shop/abc123" && build("abc123", undefined) === "/shop/abc123");
t("店舗IDはエンコードされる", build("a b/c", "en") === "/shop/a%20b%2Fc?lang=en");

// 配線：カードのリンクと遷移の両方がヘルパーを使う
t("カードの storePagePath が現在の表示言語で作られる",
  app.includes("buildStorePagePathForLanguage(shop.firestoreId.slice(3), language)"));
t("全面リンクが storePagePath を使う",
  app.includes('class="store-profile-card-link" href="${escapeHtml(storePagePath)}"'));
t("詳細リンクが storePagePath を使う",
  app.includes('class="shop-button detail-button"\n            href="${escapeHtml(storePagePath)}"'));
t("カード本体クリック遷移が現在の表示言語を付ける",
  /window\.location\.href =\s*\n\s*buildStorePagePathForLanguage\(\s*\n\s*firestoreId\.slice\(3\),\s*\n\s*getCurrentMachinauLanguage\(\)\s*\n\s*\);/.test(app));
t("言語なしの /shop/ 直書き遷移が残っていない",
  !app.includes('window.location.href =\n      "/shop/"'));
t("カードの言語なし /shop/ 直書きが残っていない",
  !app.includes('? "/shop/" + encodeURIComponent(shop.firestoreId.slice(3))'));

// 変えていないこと
t("無料オーナーカードはモーダルのまま（専用ページへ行かない）",
  app.includes('storeProfileShop.planTier === "free"') &&
  app.includes('openShopModal(firestoreId, "card")'));
t("共有URLは正式URLのまま（言語を付けない）",
  app.includes('MACHINAU_SHARE_ORIGIN +\n      "/shop/" +\n      encodeURIComponent(id.slice(3))'));
t("app.js版番号20261227a", indexHtml.includes("app.js?v=20261227a"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
