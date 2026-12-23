// 全点検No.10 店舗ページの空見出し・メニュー未翻訳（2026-12-23 追加）
// - 紹介文・ストーリー・営業時間注記の訳が揃っていても、メニューの訳が
//   無ければ翻訳生成を頼む（繁體中文でメニューだけ日本語のままにならない）。
// - 空のメニュー行だけでは「作品」等の見出しを出さない。
// - 対応言語が空文字だけの時は「お店の情報」見出しを出さない。
// run: node tests/store-page-menu-translation-20261223-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };

const page = read("api/_lib/store-page.js");

// 翻訳要否判定にメニューが入っている
const missingAt = page.indexOf("function storePageTranslationMissing");
const missingBlock = missingAt >= 0 ? page.slice(missingAt, missingAt + 2200) : "";
t("storePageTranslationMissing がある", missingAt >= 0);
t("メニュー項目の原文ハッシュで訳の有無を見る",
  missingBlock.includes("computeStoreMenuItemSourceHash") &&
  missingBlock.includes("store.menuTranslations[language]"));
t("メニュー未翻訳でも生成を頼む（menuMissing を返す）",
  missingBlock.includes("menuMissing"));

// 空のメニュー行だけでは見出しを出さない
t("表示対象メニューを displayMenuItems で絞る",
  page.includes("const displayMenuItems =") &&
  page.includes("if (displayMenuItems.length > 0)"));
t("空行判定は名前・説明・価格・写真・購入ボタン",
  page.includes('readText(item.name) !== ""') &&
  page.includes("isSafeImageUrl(item.photoUrl)") &&
  page.includes("payment.items[entry.itemIndex]"));
t("元の並びの番号を保つ（購入ボタンの対応を壊さない）",
  page.includes("const itemIndex = entry.itemIndex;"));

// 対応言語が空だけでは「お店の情報」を出さない
t("対応言語の空文字を除く",
  page.includes('.filter(function(name) { return readText(name) !== ""; })'));
t("お店の情報は中身がある時だけ",
  page.includes("if (facts.length > 0) {"));

// 構造化データは head の ld+json のまま（画面に英語行を出さない）
t("構造化データは application/ld+json",
  page.includes('<script type="application/ld+json">'));

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
