// 外部レビュー指摘3点の再発防止テスト（2026-12-22 追加）
// ① 現在地未取得時はカードの距離系表示を隠す
// ② 未取得・未選択時の見出しは「沖縄で楽しめる場所」
// ③ 読み物カードは翻訳待ちの間Loading表示（日本語原文を出さない）
// run: node tests/review-fix14-20261222-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };
const app = read("app.js"), index = read("index.html"), tr = read("translations.js");

// ① 写真上バッジに「現在地未取得」を出さない
const photoTags = app.slice(app.indexOf("function getShopPhotoTagsHtml"), app.indexOf("function getBusinessStatus("));
t("写真タグは距離が分かる時だけ", photoTags.includes("shop_photo_tag_distance") && !photoTags.includes("shop_distance_unknown"));
// ① 正式カード・無料掲載カードとも距離不明ならチップを隠す
t("距離チップは距離不明で隠れる（2か所）",
  (app.match(/!Number\.isFinite\(shop\.distanceKm\)/g) || []).length >= 2);
t("地域選択中も従来どおり隠れる",
  app.includes("selectedShopRegion ||\n            !Number.isFinite(shop.distanceKm)") &&
  app.includes("selectedShopRegion ||\n                    !Number.isFinite(shop.distanceKm)"));

// ② 見出し
t("未取得時の見出しが3言語ある",
  tr.includes('ja: "沖縄で楽しめる場所"') &&
  tr.includes('en: "Places to Enjoy in Okinawa"') &&
  tr.includes('"zh-TW": "沖繩好玩的地方"'));
t("取得後は従来の見出しに戻る",
  app.includes('isMachinauLocationAcquired()\n          ? "shops_heading"\n          : "shops_heading_no_location"'));
t("地域選択時の見出しは維持", app.includes('"shops_region_heading"'));
t("初期表示の見出しが未取得用", index.includes('id="shopsHeading" data-i18n="shops_heading_no_location"'));

// ③ 読み物カードLoading
t("読み物は翻訳待ちでLoading表示",
  app.includes("columnTranslationPending") &&
  app.includes('"shop_description_loading",\n                currentLanguage'));
t("取得失敗時は原文に戻す",
  app.includes("columnEntryTranslationFailedKeys") &&
  (app.match(/columnEntryTranslationFailedKeys\.add/g) || []).length >= 3);
t("失敗済みは再取得しない",
  app.includes("!columnEntryTranslationFailedKeys.has(\n            language + \":\" + slug\n          )"));

// 版番号
t("資産の版番号が揃っている",
  index.includes('href="style.css?v=20261222b"') &&
  index.includes('src="translations.js?v=20261222b"') &&
  index.includes('src="app.js?v=20261222b"'));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
