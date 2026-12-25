// 全点検No.18｜鮮度の証明（店主管理店舗だけ・30日以内だけ相対表示）。
// - 対象は無料オーナーカード＋有料店舗カード（listingType=store_profile）だけ。
//   運営の無料掲載・一般投稿には付けない（No.16と同じ線引き）。
// - 根拠時刻は店主の保存（profile.updatedAt）・公開（publishedAt）・
//   メニュー保存（custom.updatedAt）のうち一番新しいもの。
// - 30日より古い・時刻なし・壊れた時刻・未来すぎる場合は出さない。
// - 一覧（app.js）と専用ページ（store-page.js）で同じ判定・同じ文言（日・英・繁）。
// run: node --import ./tests/mockfa-occ/register.mjs tests/store-freshness-20261225-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 500) : ""}`); };

globalThis.__MOCK_DB = { docs: new Map(), writes: [], failAddFor: null, seq: 0 };
const PG = await import("../api/_lib/store-page.js");

// translations.js を読み、app.js の鮮度関数を取り出す。
function loadAppFreshness() {
  const dictSrc = read("translations.js") + "\n;globalThis.__dict = MACHINAU_TRANSLATIONS;";
  const dictCtx = { console };
  vm.createContext(dictCtx);
  vm.runInContext(dictSrc, dictCtx);
  const dict = dictCtx.__dict;
  const app = read("app.js");
  const start = app.indexOf("const STORE_FRESHNESS_MAX_AGE_MS");
  const end = app.indexOf("function getStoreImadakeChipHtml(");
  if (start < 0 || end <= start) throw new Error("app freshness not found");
  const src =
    'const STORE_PROFILE_LIST_LISTING_TYPE = "store_profile";\n' +
    "const __dict = " + JSON.stringify({
      shop_freshness_within_hour: dict.shop_freshness_within_hour,
      shop_freshness_hours: dict.shop_freshness_hours,
      shop_freshness_day: dict.shop_freshness_day,
      shop_freshness_days: dict.shop_freshness_days
    }) + ";\n" +
    "function getMachinauTranslation(key, language) { return __dict[key][language] || __dict[key].ja; }\n" +
    app.slice(start, end) + "\n;globalThis.__fn = getStoreFreshnessText;";
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return { fn: ctx.__fn, dict };
}
const { fn: appFreshness, dict } = loadAppFreshness();

const NOW = Date.parse("2026-12-25T12:00:00+09:00");
const iso = (msAgo) => new Date(NOW - msAgo).toISOString();
const H = 3600000, D = 24 * H;
const shop = (over = {}) => ({ listingType: "store_profile", profileUpdatedAt: null, createdAt: null, custom: null, ...over });

// [名前, shop, 言語, 期待]
const cases = [
  ["30分前は1時間以内", shop({ profileUpdatedAt: iso(30 * 60000) }), "ja", "1時間以内に店主が更新"],
  ["ちょうど1時間は1時間前", shop({ profileUpdatedAt: iso(H) }), "ja", "1時間前に店主が更新"],
  ["3時間前", shop({ profileUpdatedAt: iso(3 * H) }), "ja", "3時間前に店主が更新"],
  ["23時間前", shop({ profileUpdatedAt: iso(23 * H) }), "ja", "23時間前に店主が更新"],
  ["ちょうど24時間は1日前", shop({ profileUpdatedAt: iso(D) }), "ja", "1日前に店主が更新"],
  ["5日前", shop({ profileUpdatedAt: iso(5 * D) }), "ja", "5日前に店主が更新"],
  ["ちょうど30日は出す", shop({ profileUpdatedAt: iso(30 * D) }), "ja", "30日前に店主が更新"],
  ["30日+1秒は出さない", shop({ profileUpdatedAt: iso(30 * D + 1000) }), "ja", ""],
  ["31日前は出さない", shop({ profileUpdatedAt: iso(31 * D) }), "ja", ""],
  ["時刻なしは出さない", shop(), "ja", ""],
  ["壊れた時刻は出さない", shop({ profileUpdatedAt: "not-a-date" }), "ja", ""],
  ["未来2時間は出さない", shop({ profileUpdatedAt: iso(-2 * H) }), "ja", ""],
  ["未来30分は時計ずれとして1時間以内", shop({ profileUpdatedAt: iso(-30 * 60000) }), "ja", "1時間以内に店主が更新"],
  ["公開時刻が新しければ公開時刻を使う", shop({ profileUpdatedAt: iso(20 * D), createdAt: iso(2 * H) }), "ja", "2時間前に店主が更新"],
  ["メニュー保存が新しければそれを使う", shop({ profileUpdatedAt: iso(20 * D), custom: { updatedAt: iso(4 * H) } }), "ja", "4時間前に店主が更新"],
  ["運営無料掲載（listingTypeなし）には付けない", { profileUpdatedAt: iso(H) }, "ja", ""],
  ["一般投稿には付けない", { listingType: "submission", profileUpdatedAt: iso(H) }, "ja", ""],
  ["英語・時間", shop({ profileUpdatedAt: iso(3 * H) }), "en", "Updated by the shop 3 hr ago"],
  ["英語・1日", shop({ profileUpdatedAt: iso(D) }), "en", "Updated by the shop 1 day ago"],
  ["英語・複数日", shop({ profileUpdatedAt: iso(5 * D) }), "en", "Updated by the shop 5 days ago"],
  ["繁體中文・時間", shop({ profileUpdatedAt: iso(3 * H) }), "zh-TW", "店家於 3 小時前更新"],
  ["繁體中文・日", shop({ profileUpdatedAt: iso(5 * D) }), "zh-TW", "店家於 5 天前更新"]
];
for (const [name, s, lang, expected] of cases) {
  const got = appFreshness(s, lang, NOW);
  t("app.js " + name, got === expected, { got, expected });
}

// 専用ページ側：同じケース（store/custom の形に変換）で同じ文言になる。
const labelsOf = (lang) => {
  const html = PG.buildStorePageHtml("teststore", {
    storeName: "テスト店", categoryCode: "cafe_sweets", description: "紹介",
    location: { prefecture: "沖縄県", city: "恩納村" }, photos: [],
    updatedAt: iso(3 * H), publishedAt: null
  }, null, lang, { nowMillis: NOW });
  return html;
};
t("専用ページ ja 3時間前", labelsOf("ja").includes("3時間前に店主が更新"));
t("専用ページ en 3 hr ago", labelsOf("en").includes("Updated by the shop 3 hr ago"));
t("専用ページ zh-TW 3小時前", labelsOf("zh-TW").includes("店家於 3 小時前更新"));

const oldHtml = PG.buildStorePageHtml("teststore", {
  storeName: "テスト店", categoryCode: "cafe_sweets", description: "紹介",
  location: { prefecture: "沖縄県", city: "恩納村" }, photos: [],
  updatedAt: iso(31 * D), publishedAt: iso(40 * D)
}, null, "ja", { nowMillis: NOW });
t("専用ページ 31日前は出さない", !oldHtml.includes("店主が更新"));

const menuHtml = PG.buildStorePageHtml("teststore", {
  storeName: "テスト店", categoryCode: "cafe_sweets", description: "紹介",
  location: { prefecture: "沖縄県", city: "恩納村" }, photos: [],
  updatedAt: iso(20 * D), publishedAt: null
}, { menuItems: [{ name: "品", description: "", priceText: "500", photoUrl: "", allergens: [] }], links: [], story: "", updatedAt: iso(2 * D) }, "ja", { nowMillis: NOW });
t("専用ページ メニュー保存が新しければ2日前", menuHtml.includes("2日前に店主が更新"));

// 公開APIの許可リストに updatedAt が入っている（保存時刻だけ。監査項目は増やさない）。
const profileSrc = read("api/_lib/store-profile.js");
t("公開APIにupdatedAt", profileSrc.includes("updatedAt: readPublicIsoDate(profile.updatedAt)"));
t("公開APIにpublishedByUidを出さない", !/publishedByUid:\s*readPublic/.test(profileSrc));
const customSrc = read("api/_lib/store-custom-profile.js");
t("公開customにupdatedAt", customSrc.includes("updatedAt: updatedAtMillis > 0"));

// 一覧カード：今だけ投稿チップがある時は鮮度チップを重ねない。
const appSrc = read("app.js");
t("今だけチップ優先（重複させない）", appSrc.includes('const freshnessText = imadakeChipHtml === "" ? getStoreFreshnessText'));
t("鮮度を並び順に使わない", !/sort\([^)]*Freshness/.test(appSrc));
t("スマホでも鮮度チップを出すCSS例外", read("style.css").includes(".shop-info-row .info-chip-freshness"));

// 翻訳キー4件が3言語そろっている。
for (const key of ["shop_freshness_within_hour", "shop_freshness_hours", "shop_freshness_day", "shop_freshness_days"]) {
  const entry = dict[key] || {};
  t("翻訳キー " + key, ["ja", "en", "zh-TW"].every((l) => typeof entry[l] === "string" && entry[l] !== ""), entry);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
