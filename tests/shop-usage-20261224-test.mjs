// 店主向け「あなたのお店の反応」(リストNo.15)：集計の形と店主画面の配線。
// run: node --import ./tests/mockfa-occ/register.mjs tests/shop-usage-20261224-test.mjs
import { REPO_ROOT, REPO_URL } from "./_paths.mjs";
import { readFileSync } from "node:fs";

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 500) : ""}`); };

process.env.FIREBASE_SERVICE_ACCOUNT_KEY = process.env.FIREBASE_SERVICE_ACCOUNT_KEY || JSON.stringify({ type: "service_account", project_id: "x", client_email: "a@b.example", private_key: "x" });
const AU = await import(REPO_URL + "/api/_lib/area-usage.js");
const now = Date.parse("2026-12-24T03:00:00Z"); // JST 12:00

t("pagePathから店舗ID", AU.shopIdFromPagePath("/shop/Abc123") === "Abc123" && AU.shopIdFromPagePath("/shop/Abc123?lang=en") === "Abc123" && AU.shopIdFromPagePath("/shop/") === "" && AU.shopIdFromPagePath("/") === "");

const views = {
  metadata: { timeZone: "Asia/Tokyo" },
  dimensionHeaders: [{ name: "dateRange" }, { name: "pagePath" }],
  rows: [
    { dimensionValues: [{ value: "last7Days" }, { value: "/shop/storeA" }], metricValues: [{ value: "12" }] },
    { dimensionValues: [{ value: "last7Days" }, { value: "/shop/storeA?lang=en" }], metricValues: [{ value: "3" }] },
    { dimensionValues: [{ value: "today" }, { value: "/shop/storeB" }], metricValues: [{ value: "2" }] },
    { dimensionValues: [{ value: "last7Days" }, { value: "/other" }], metricValues: [{ value: "99" }] }
  ]
};
const actions = {
  metadata: { timeZone: "Asia/Tokyo" },
  dimensionHeaders: [{ name: "dateRange" }, { name: "customEvent:shop_id" }, { name: "customEvent:action" }],
  rows: [
    { dimensionValues: [{ value: "last7Days" }, { value: "storeA" }, { value: "phone" }], metricValues: [{ value: "2" }] },
    { dimensionValues: [{ value: "last7Days" }, { value: "storeA" }, { value: "map" }], metricValues: [{ value: "4" }] },
    { dimensionValues: [{ value: "last7Days" }, { value: "storeA" }, { value: "unknown_action" }], metricValues: [{ value: "9" }] },
    { dimensionValues: [{ value: "last7Days" }, { value: "bad id!" }, { value: "phone" }], metricValues: [{ value: "9" }] }
  ]
};
const doc = AU.buildShopUsageStatsDoc(views, actions, { nowMillis: now, runId: "r1" });
t("閲覧は店舗ごとに合算", doc.stores.storeA.last7Days.views === 15 && doc.stores.storeB.today.views === 2, doc.stores);
t("行動は許可リストだけ・合計", doc.stores.storeA.last7Days.actions.phone === 2 && doc.stores.storeA.last7Days.actions.map === 4 && doc.stores.storeA.last7Days.actionTotal === 6);
t("不正IDは保存しない", !doc.stores["bad id!"]);
t("期間の範囲", doc.periods.last7Days.startDate === "2026-12-18" && doc.periods.last7Days.endDate === "2026-12-24", doc.periods);
t("行動取得済み", doc.actionsAvailable === true);

const docNoActions = AU.buildShopUsageStatsDoc(views, null, { nowMillis: now, runId: "r2" });
t("行動未取得でも閲覧は保存", docNoActions.actionsAvailable === false && docNoActions.stores.storeA.last7Days.views === 15);

const saved = Object.assign({}, doc, { refreshedAt: { toMillis: () => now } });
const res = AU.buildStoreShopUsageResponse("storeA", saved, now);
t("自分の店だけ返す", res.status === "ok" && res.periods.last7Days.views === 15 && !JSON.stringify(res).includes("storeB"));
t("行動の内訳は0を出さない", res.periods.last7Days.actions.phone === 2 && !("share" in res.periods.last7Days.actions));
const resNone = AU.buildStoreShopUsageResponse("storeZ", saved, now);
t("記録のない店は0（盛らない）", resNone.periods.last7Days.views === 0 && resNone.periods.last7Days.actionTotal === 0);
t("未集計はpreparing", AU.buildStoreShopUsageResponse("storeA", null, now).status === "preparing");

const account = readFileSync(REPO_ROOT + "/store-account.html", "utf8");
t("店主画面にパネルと配線", account.includes('id="shopUsagePanel"') && account.includes('mode: "storeShopUsage"') && account.includes("shop_usage_next_none"));
const moderate = readFileSync(REPO_ROOT + "/api/moderate-submission.js", "utf8");
t("APIルーティング", moderate.includes('requestBody.mode === "storeShopUsage"') && moderate.includes("handleStoreShopUsage"));
const translations = readFileSync(REPO_ROOT + "/translations.js", "utf8");
t("辞書キー", translations.includes("shop_usage_heading") && translations.includes("shop_usage_note_method"));

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
