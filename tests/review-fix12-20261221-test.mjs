// 12回目外部レビュー指摘（古い画面・余白・紹介文の一瞬表示）の再発防止テスト（2026-12-21 追加）
// run: node tests/review-fix12-20261221-test.mjs
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };
const app = read("app.js"), account = read("store-account.html"), tr = read("translations.js");

// 1. 全ページの translations.js に同じ版番号が付いている
const htmlFiles = readdirSync(ROOT).filter((f) => f.endsWith(".html"));
const refs = [];
for (const f of htmlFiles) {
  for (const m of read(f).matchAll(/<script src="(translations\.js[^"]*)"/g)) refs.push(m[1]);
}
t("translations.js の読み込みが13か所ある", refs.length === 13);
t("translations.js は全ページ同じ版番号", new Set(refs).size === 1 && /^translations\.js\?v=\d{8}[a-z]$/.test(refs[0]));
const version = refs[0].split("?v=")[1];
t("app.js の版番号も揃っている", read("index.html").includes(`src="app.js?v=${version}"`));
t("japan-place-names-i18n.js の版番号も揃っている",
  read("index.html").includes(`src="japan-place-names-i18n.js?v=${version}"`) &&
  read("board.html").includes(`src="japan-place-names-i18n.js?v=${version}"`));

// 2. HTMLはキャッシュしない（読み物のAPIページは対象外）
const vercel = JSON.parse(read("vercel.json"));
const noCache = (vercel.headers || []).filter((h) =>
  (h.headers || []).some((x) => x.key === "Cache-Control" && x.value === "no-cache"));
t("HTML no-cache の設定が2件ある", noCache.length === 2);
t("トップ(/)が no-cache", noCache.some((h) => h.source === "/"));
const htmlPattern = noCache.map((h) => h.source).find((s) => s !== "/");
const htmlRe = new RegExp("^" + htmlPattern + "$");
t("静的HTMLが no-cache 対象", htmlRe.test("/store-account.html") && htmlRe.test("/index.html") && htmlRe.test("/board.html"));
t("読み物APIページは no-cache 対象外", !htmlRe.test("/column-list.html") && !htmlRe.test("/column/abc.html"));
t("JSは no-cache 対象外", !htmlRe.test("/translations.js"));
t("rewrites と crons が残っている", Array.isArray(vercel.rewrites) && vercel.rewrites.length === 7 && Array.isArray(vercel.crons));

// 3. 登録画面の余白
t("手順の案内の下に余白がある", account.includes('<p class="note" style="margin-bottom: 6px;" data-i18n="store_signup_steps">'));
t("カード案内の下に余白がある", account.includes('<p class="note" style="margin-bottom: 16px;" data-i18n="store_signup_card_note">'));

// 4. 紹介文の訳が届くまで原文を出さない
const block = tr.match(/shop_description_loading: \{([\s\S]*?)\n  \},/);
t("shop_description_loading が3言語ある", !!block && block[1].includes("ja:") && block[1].includes("en:") && block[1].includes('"zh-TW":'));
t("Loading文言が英語で出る", tr.includes('en: "Loading description…"'));
t("取得待ち判定がある", app.includes("function isShopDescriptionTranslationPending(shop, language)"));
t("カード表示が取得待ちでLoadingになる", app.includes('getMachinauTranslation("shop_description_loading", language)'));
t("正式店舗カードがカード表示を使う", app.includes("const displayMessage = getShopCardDisplayMessage(shop, language);"));
t("運営掲載カードがカード表示を使う", app.includes("getShopCardDisplayMessage(shop, currentCardLanguage)"));
t("取得待ちは短い紹介を出さない", (app.match(/descriptionPending \? "" : getShopCardSummaryHtml/g) || []).length === 2);
t("原文の言語が表示言語と同じ時は原文のまま", app.includes("shop.sourceLanguage !== language"));
t("正式店舗カードへ原文の言語を引き継ぐ", app.includes('sourceLanguage: typeof store.sourceLanguage === "string" ? store.sourceLanguage : "",'));
t("失敗時は原文表示に戻す記録がある", app.includes("function markShopDescriptionTranslationFailed(firestoreIds, language, retryLater)"));
t("無料掲載の失敗で原文に戻す", app.includes("markShopDescriptionTranslationFailed(\n            shopIdsNeedingTranslation,"));
t("正式店舗の失敗で原文に戻す", app.includes("markShopDescriptionTranslationFailed(storeIds, language, false)"));
t("訳が届かなかった正式店舗も原文に戻す", app.includes("missingDescriptionStoreIds"));
t("失敗した店舗を頼み直しの対象から外す", app.includes("!shopDescriptionTranslationFailedKeys.has(language + \":\" + firestoreId)"));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
