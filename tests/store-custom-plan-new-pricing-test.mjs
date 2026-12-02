// 料金改定（2026-12-03から・代表決定 2026-12-01）：新規のセルフ運用契約は初回登録料800円＋月額300円。
// 改定前に成立した契約は月額100円・初回登録料なしのまま。契約した月は800円、翌月から300円になることを、
// 実ハンドラ＋実モジュール（firebase-admin はモック）で確かめる。Stripe の請求は行わない。
// run: node --import ./tests/mockfa-occ/register.mjs tests/store-custom-plan-new-pricing-test.mjs
import { REPO_URL } from "./_paths.mjs";
const ADMIN = "admin@example.com";
const sa = (id) => JSON.stringify({ type: "service_account", project_id: id, private_key: "-----FAKE-KEY-FOR-TESTS-----" });
const TRIAL_ENV = { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "preview/stripe-card-setup", FIREBASE_SERVICE_ACCOUNT_KEY: sa("chikashoku-app"), FIREBASE_SERVICE_ACCOUNT_KEY_PREVIEW: sa("machinau-preview") };
Object.assign(process.env, TRIAL_ENV, { RATE_LIMIT_HMAC_SECRET: "fake", ADMIN_EMAIL: ADMIN, OPENAI_API_KEY: "sk-" + "fake-openai-for-tests", STRIPE_MODE: "test", STRIPE_RESTRICTED_KEY: "rk_" + "test_FAKEKEYFORLOCALTESTS0001", STRIPE_PUBLISHABLE_KEY: "pk_" + "test_FAKEPUBLISHABLEFORTESTS01" });
const pw = (uid, email) => ({ uid, email, email_verified: true, firebase: { sign_in_provider: "password" } });
globalThis.__MOCK_TOKENS = Object.fromEntries(["u1", "u2"].map((u) => [u, pw(u, u + "@example.com")]));
globalThis.__MOCK_TOKENS.admin = pw("adm1", ADMIN);
const S = globalThis.__MOCK_DB = { docs: new Map(), writes: [], failAddFor: null, seq: 0 };
globalThis.fetch = async (url) => { throw new Error("unexpected network " + url); };
const jst = (y, mo, d, h = 0, mi = 0, s = 0, ms = 0) => Date.UTC(y, mo - 1, d, h, mi, s, ms) - 9 * 3600000;
let NOW = jst(2026, 11, 20, 10, 0);
Date.now = () => NOW;
const { Timestamp } = await import("firebase-admin/firestore");
const { default: handler } = await import(REPO_URL + "/api/moderate-submission.js?v=" + Date.now());
const B = await import(REPO_URL + "/api/_lib/store-custom-plan-billing.js");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 500) : ""}`); };
let ip = 0;
const res = () => ({ code: 200, body: null, headers: {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, setHeader(k, v) { this.headers[k] = v; }, send(b) { this.body = b; return this; }, end() { return this; } });
const clearRate = () => { for (const k of [...S.docs.keys()]) if (k.startsWith("storeRegistrationRateLimits/")) S.docs.delete(k); };
async function call(body, token) {
  clearRate();
  const r = res(); const e = console.error; console.error = () => {};
  try { await handler({ method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113." + (++ip % 250), ...(token ? { authorization: "Bearer " + token } : {}) }, body, query: {} }, r); } finally { console.error = e; }
  return r;
}
const usage = (id, m) => S.docs.get("storeCustomPlanUsage/" + id + "_" + m);
const invoice = (id, m) => S.docs.get("storeCustomPlanInvoices/" + id + "_" + m);
const plan = (id) => S.docs.get("storeCustomPlans/" + id);

const CLD = "https://res.cloudinary.com/cdhyctnp/image/upload/";
const at = Timestamp.fromMillis(jst(2026, 9, 1));
const card = (uid) => S.docs.set("accountBilling/" + uid, { uid, test: { customerId: "cus_" + uid, paymentMethodId: "pm_" + uid, setupStatus: "succeeded", card: { brand: "visa", last4: "4242", expMonth: 12, expYear: 2099 }, cardVersion: 1, detachPendingPaymentMethods: [] } });
function seedStore(id, uid) {
  S.docs.set("storeAccounts/" + id, { storeName: "店" + id, registrationStatus: "active", enabled: true, countryCode: "JP", prefecture: "沖縄県", city: "那覇市", locationFormattedAddress: "沖縄県那覇市", latitude: 26.2, longitude: 127.68, duplicateCandidates: [] });
  S.docs.set("storeMembers/" + id + "_" + uid, { uid, storeId: id, role: "owner", status: "active" });
  S.docs.set("storeProfiles/" + id, { storeId: id, status: "published", revision: 1, categoryCode: "cafe_sweets", description: "無料の紹介文" + id, moderationStatus: "passed", moderatedText: "無料の紹介文" + id, businessHours: null, photos: [{ url: CLD + "v1/machinau_store_profiles/" + id + "/f.webp", publicId: "machinau_store_profiles/" + id + "/f", moderationStatus: "passed" }], publishedAt: at, updatedAt: at });
}
seedStore("LG1", "u2"); seedStore("NP1", "u1");
["u1", "u2"].forEach(card);
const SUB = (storeId) => ({ mode: "storeCustomPlanSubscribe", storeId, contractModel: "monthly", planConsentVersion: "store-card-monthly-2026-12-03" });
const CLOSE = (month) => ({ mode: "adminStoreCustomPlanMonthlyClose", month, execute: true });

// ---- 単位：金額の決め方 ----
t("U1 改定前の契約（記録なし）は月額100円・初回なし", B.storeCustomPlanPlanFeeJpyForMonth({ planKind: "self", contractSubscribedAt: Timestamp.fromMillis(jst(2026, 11, 20)) }, "2026-11") === 100 && B.storeCustomPlanPlanFeeJpyForMonth({ planKind: "self", contractSubscribedAt: Timestamp.fromMillis(jst(2026, 11, 20)) }, "2026-12") === 100);
t("U2 新料金の契約は契約月800円・翌月300円", B.storeCustomPlanPlanFeeJpyForMonth({ planKind: "self", monthlyFeeJpy: 300, initialFeeJpy: 800, contractSubscribedAt: Timestamp.fromMillis(jst(2026, 12, 5)) }, "2026-12") === 800 && B.storeCustomPlanPlanFeeJpyForMonth({ planKind: "self", monthlyFeeJpy: 300, initialFeeJpy: 800, contractSubscribedAt: Timestamp.fromMillis(jst(2026, 12, 5)) }, "2027-01") === 300);
t("U3 申込時点の料金：改定前100/0・改定後300/800・運営管理500/0", (() => { const a = B.storeCustomPlanPricingForSubscribe("self", jst(2026, 12, 2, 23, 59)); const b = B.storeCustomPlanPricingForSubscribe("self", jst(2026, 12, 3, 0, 0)); const c = B.storeCustomPlanPricingForSubscribe("managed", jst(2026, 12, 5)); return a.monthlyFeeJpy === 100 && a.initialFeeJpy === 0 && b.monthlyFeeJpy === 300 && b.initialFeeJpy === 800 && c.monthlyFeeJpy === 500 && c.initialFeeJpy === 0; })());

// ---- 改定前の契約（2026-11-20 申込） ----
NOW = jst(2026, 11, 20, 10, 0);
let r = await call(SUB("LG1"), "u2");
t("L1 改定前の申込が成立", r.code === 200 && plan("LG1") && plan("LG1").status === "active", r.body);
t("L2 同意の証跡は月額100円・初回0円", plan("LG1").consent.feeJpy === 100 && plan("LG1").consent.initialFeeJpy === 0 && plan("LG1").monthlyFeeJpy === 100, plan("LG1").consent);
t("L3 利用月の記録に料金が残る（100/0）", usage("LG1", "2026-11").monthlyFeeJpy === 100 && usage("LG1", "2026-11").initialFeeJpy === 0, usage("LG1", "2026-11"));

// ---- 新料金の契約（2026-12-05 申込） ----
NOW = jst(2026, 12, 5, 10, 0);
r = await call(SUB("NP1"), "u1");
t("N1 改定後の申込が成立", r.code === 200 && plan("NP1") && plan("NP1").status === "active", r.body);
t("N2 同意の証跡は月額300円・初回800円", plan("NP1").consent.feeJpy === 300 && plan("NP1").consent.initialFeeJpy === 800 && plan("NP1").monthlyFeeJpy === 300 && plan("NP1").initialFeeJpy === 800, plan("NP1").consent);
t("N3 利用月の記録に料金が残る（300/800）", usage("NP1", "2026-12").monthlyFeeJpy === 300 && usage("NP1", "2026-12").initialFeeJpy === 800, usage("NP1", "2026-12"));

// ---- 締め：2026-11（改定前の契約のみ） ----
NOW = jst(2026, 12, 1, 10, 0);
r = await call(CLOSE("2026-11"), "admin");
t("C1 11月分の請求書は100円", invoice("LG1", "2026-11") && invoice("LG1", "2026-11").planFeeJpy === 100 && invoice("LG1", "2026-11").amountJpy === 100, invoice("LG1", "2026-11"));

// ---- 締め：2026-12（新契約は初回800円・旧契約は100円のまま） ----
NOW = jst(2027, 1, 1, 10, 0);
r = await call(CLOSE("2026-12"), "admin");
t("C2 新契約の12月分は初回登録料800円（月額ではない）", invoice("NP1", "2026-12") && invoice("NP1", "2026-12").planFeeJpy === 800 && invoice("NP1", "2026-12").amountJpy === 800 && invoice("NP1", "2026-12").monthlyFeeJpy === 300 && invoice("NP1", "2026-12").initialFeeJpy === 800, invoice("NP1", "2026-12"));
t("C3 旧契約の12月分も100円のまま", invoice("LG1", "2026-12") && invoice("LG1", "2026-12").planFeeJpy === 100 && invoice("LG1", "2026-12").amountJpy === 100, invoice("LG1", "2026-12"));

// ---- 締め：2027-01（新契約は月額300円に移る） ----
NOW = jst(2027, 2, 1, 10, 0);
r = await call(CLOSE("2027-01"), "admin");
t("C4 新契約の1月分は月額300円", invoice("NP1", "2027-01") && invoice("NP1", "2027-01").planFeeJpy === 300 && invoice("NP1", "2027-01").amountJpy === 300, invoice("NP1", "2027-01"));
t("C5 旧契約の1月分も100円のまま", invoice("LG1", "2027-01") && invoice("LG1", "2027-01").planFeeJpy === 100 && invoice("LG1", "2027-01").amountJpy === 100, invoice("LG1", "2027-01"));

console.log(`TOTAL ${pass + fail}  PASS ${pass}  FAIL ${fail}`);
process.exit(fail ? 1 : 0);
