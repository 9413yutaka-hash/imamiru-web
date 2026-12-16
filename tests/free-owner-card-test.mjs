// 2026-12-16 代表決定｜無料オーナーカード。
// 店主が自分で登録・管理し、本人確認のカード登録＋明示同意で無料公開できる。
// 写真3枚まで(旅行者表示)、専用アドレスなし(モーダルのみ)、今だけ投稿なし。
// 有料移行は既存の契約申込み(明示同意)。引き継ぎも無料を選べる。
// REAL moderate-submission handler + mocked firebase-admin。Stripe・ネットワークなし。
// run: node --import ./tests/mockfa-occ/register.mjs tests/free-owner-card-test.mjs
import { REPO_URL } from "./_paths.mjs";
const sa = (id) => JSON.stringify({ type: "service_account", project_id: id, private_key: "-----FAKE-KEY-FOR-TESTS-----" });
const TRIAL_ENV = { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "preview/stripe-card-setup", FIREBASE_SERVICE_ACCOUNT_KEY: sa("chikashoku-app"), FIREBASE_SERVICE_ACCOUNT_KEY_PREVIEW: sa("machinau-preview") };
Object.assign(process.env, TRIAL_ENV, { RATE_LIMIT_HMAC_SECRET: "fake", ADMIN_EMAIL: "admin@example.com", OPENAI_API_KEY: "sk-" + "fake-openai-for-tests", GOOGLE_MAPS_API_KEY: "fake-maps-key", STRIPE_MODE: "test", STRIPE_RESTRICTED_KEY: "rk_" + "test_FAKEKEYFORLOCALTESTS0001", STRIPE_PUBLISHABLE_KEY: "pk_" + "test_FAKEKEYFORLOCALTESTS0001" });
const pw = (uid) => ({ uid, email: uid + "@example.com", email_verified: true, firebase: { sign_in_provider: "password" } });
globalThis.__MOCK_TOKENS = Object.fromEntries(["ua", "ub", "uc"].map((u) => [u, pw(u)]));
const S = globalThis.__MOCK_DB = { docs: new Map(), writes: [], failAddFor: null, seq: 0 };
globalThis.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  if (u.hostname === "api.openai.com") {
    const input = JSON.parse(String(opts.body || "{}")).input; const n = Array.isArray(input) ? input.length : 1;
    return { ok: true, status: 200, json: async () => ({ results: Array.from({ length: n }, () => ({ flagged: false, categories: {}, category_scores: {} })) }) };
  }
  if (u.hostname === "maps.googleapis.com") {
    const g = { lat: 26.2160, lng: 127.6890, city: "那覇市", formatted: "日本、〒900-0013 沖縄県那覇市牧志２丁目２−２" };
    return { ok: true, status: 200, json: async () => ({ status: "OK", results: [{ types: ["street_address"], formatted_address: g.formatted, geometry: { location: { lat: g.lat, lng: g.lng } }, address_components: [
      { long_name: "日本", short_name: "JP", types: ["country", "political"] },
      { long_name: "沖縄県", short_name: "沖縄県", types: ["administrative_area_level_1", "political"] },
      { long_name: g.city, short_name: g.city, types: ["locality", "political"] }
    ] }] }) };
  }
  throw new Error("unexpected network " + url);
};
const { default: handler } = await import(REPO_URL + "/api/moderate-submission.js?v=" + Date.now());
const SP = await import(REPO_URL + "/api/_lib/store-profile.js");
const BL = await import(REPO_URL + "/api/_lib/store-custom-plan-billing.js");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 700) : ""}`); };
let ip = 0;
const res = () => ({ code: 200, body: null, headers: {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, setHeader(k, v) { this.headers[k] = v; }, send(b) { this.body = b; return this; }, end() { return this; } });
async function call(body, uid) {
  const r = res(); const e = console.error; console.error = () => {};
  try { await handler({ method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "192.0.2." + (++ip % 250), ...(uid ? { authorization: "Bearer " + uid } : {}) }, body, query: {} }, r); } finally { console.error = e; }
  return r;
}
async function get(query) { const r = res(); const e = console.error; console.error = () => {}; try { await handler({ method: "GET", headers: {}, query }, r); } finally { console.error = e; } return r; }
const clearRate = () => { for (const k of [...S.docs.keys()]) if (k.includes("RateLimits/")) S.docs.delete(k); };
const doc = (k) => S.docs.get(k);
const rev = (id) => { const p = doc("storeProfiles/" + id) || {}; return typeof p.revision === "number" ? p.revision : 0; };
const FREE = SP.FREE_OWNER_CARD_CONSENT_VERSION;
const CLD = "https://res.cloudinary.com/cdhyctnp/image/upload/";
const card = (uid, expYear = 2099) => S.docs.set("accountBilling/" + uid, { uid, test: { customerId: "cus_" + uid, paymentMethodId: "pm_" + uid, setupStatus: "succeeded", card: { brand: "visa", last4: "4242", expMonth: 12, expYear }, cardVersion: 1, detachPendingPaymentMethods: [] } });
const PROFILE = (storeId, revision, extra = {}) => ({ mode: "storeProfileUpdate", storeId, expectedRevision: revision, categoryCode: "cafe_sweets", description: "無料カードの紹介文です。", businessHours: null, phone: "098-123-4567", websiteUrl: "https://shop.example.com/", paymentMethodCodes: ["cash"], supportedLanguageCodes: ["ja"], ...extra });
const addPhotos = (storeId, n) => {
  const p = doc("storeProfiles/" + storeId);
  p.photos = Array.from({ length: n }, (_, i) => ({ url: CLD + "v1/machinau_store_profiles/" + storeId + "/p" + i + ".webp", publicId: "machinau_store_profiles/" + storeId + "/p" + i, moderationStatus: "passed" }));
};

// ===== A. 無料公開：同意なし・カードなしでは公開できない → 同意＋カードで無料公開 =====
let ID = "";
{
  clearRate();
  const r = await call({ mode: "storeSelfRegister", storeName: "無料カードのカフェ", categoryCode: "cafe_sweets", countryCode: "JP", address: "沖縄県那覇市牧志2-2-2", sourceLanguage: "ja" }, "ua");
  ID = r.body && r.body.storeId;
  t("A1 登録は下書きだけ(契約も同意も作られない)", r.code === 200 && !doc("storeCustomPlans/" + ID) && !doc("storeProfiles/" + ID).freeCardConsentVersion, r.body);
  clearRate();
  await call(PROFILE(ID, rev(ID)), "ua");
  addPhotos(ID, 5);

  clearRate();
  const p0 = await call({ mode: "storeProfilePublish", storeId: ID, expectedRevision: rev(ID) }, "ua");
  t("A2 同意なしでは公開できない(missing に plan・無料で公開できる印が付く)", p0.code === 409 && p0.body.missing.includes("plan") && p0.body.freeCardAvailable === true && p0.body.freeCardConsentVersion === FREE, p0.body);

  clearRate();
  const p1 = await call({ mode: "storeProfilePublish", storeId: ID, expectedRevision: rev(ID), freeCardConsentVersion: FREE }, "ua");
  t("A3 同意してもカード未登録では公開できない", p1.code === 409 && p1.body.missing.includes("plan") && doc("storeProfiles/" + ID).status === "draft", p1.body);

  card("ua"); clearRate();
  const p2 = await call({ mode: "storeProfilePublish", storeId: ID, expectedRevision: rev(ID), freeCardConsentVersion: FREE }, "ua");
  const prof = doc("storeProfiles/" + ID);
  t("A4 同意＋カード登録で無料公開できる(同意の証跡が残る・契約は作られない)", p2.code === 200 && prof.status === "published" && prof.freeCardConsentVersion === FREE && prof.freeCardConsentUid === "ua" && !doc("storeCustomPlans/" + ID), { body: p2.body, prof });
  t("A5 公開状態は planTier free・カード登録済みを返す", p2.body.publication.planTier === "free" && p2.body.publication.cardRegistered === true && p2.body.publication.missing.length === 0, p2.body.publication);
}

// ===== B. 旅行者表示：モーダル用(写真3枚・電話あり・詳しい項目なし)、専用ページは404 =====
{
  const listApi = await get({ mode: "publicStoreProfiles" });
  const inList = (listApi.body.stores || []).find((s) => s.id === "sp_" + ID) || {};
  t("B1 一覧に出る(planTier free・写真は3枚まで・電話あり)", inList.planTier === "free" && inList.photos.length === 3 && inList.phone === "098-123-4567", inList);
  t("B2 Webサイト・設備・業種別の詳しい項目は出さない", inList.websiteUrl === "" && inList.featureCodes.length === 0 && inList.cafe.budgetFromJpy === null, inList);
  const pg = await get({ mode: "renderStorePage", storeId: ID });
  t("B3 専用ページ /shop/{id} は無い(404)", pg.code === 404, pg.code);
}

// ===== C. 今だけ投稿は有料だけ =====
{
  clearRate();
  const r = await call({ mode: "imadakePostCreate", storeId: ID, categoryCode: "restaurant", headline: "今日だけ", body: "本文です。", sourceLanguage: "ja", imageUrls: [], imagePublicIds: [], actionTargets: {}, categoryFields: {}, paymentMethods: [] }, "ua");
  t("C1 無料カードでは今だけ投稿できない(409 plan_required)", r.code === 409 && r.body.reason === "plan_required", r.body);
}

// ===== D. カード失効で表示から消え、直せば戻る =====
{
  card("ua", 2020);
  const listApi = await get({ mode: "publicStoreProfiles" });
  t("D1 カード期限切れでは一覧から消える", !(listApi.body.stores || []).some((s) => s.id === "sp_" + ID), listApi.body.stores);
  card("ua");
  const listApi2 = await get({ mode: "publicStoreProfiles" });
  t("D2 カードを直せば操作なしで戻る", (listApi2.body.stores || []).some((s) => s.id === "sp_" + ID));
}

// ===== E. 有料移行：明示同意の契約申込みで専用ページが開く =====
{
  clearRate();
  const sub = await call({ mode: "storeCustomPlanSubscribe", storeId: ID, contractModel: "monthly", planConsentVersion: BL.STORE_CARD_PLAN_CONSENT_VERSION }, "ua");
  t("E1 有料移行は既存の契約申込み(初月800円・月額300円)", sub.code === 200 && doc("storeCustomPlans/" + ID).status === "active", sub.body);
  const listApi = await get({ mode: "publicStoreProfiles" });
  const inList = (listApi.body.stores || []).find((s) => s.id === "sp_" + ID) || {};
  t("E2 移行後は planTier paid・写真は全部出る", inList.planTier === "paid" && inList.photos.length === 5, inList);
  const pg = await get({ mode: "renderStorePage", storeId: ID });
  t("E3 専用ページが開く(200)", pg.code === 200, pg.code);
}

// ===== F. 引き継ぎ：無料を選べる(同意必須・契約は作らない) =====
{
  S.docs.set("submissions/LF", { title: "おすすめ", shopName: "掲載中の食堂", category: "グルメ", content: "運営が掲載した紹介文。", address: "沖縄県那覇市牧志2-2-2", latitude: 26.2161, longitude: 127.6891, status: "approved", isPermanentAd: true, authorType: "shopAd", paymentMethods: ["cash"], imageUrls: [] });
  card("ub"); clearRate();
  const noConsent = await call({ mode: "storeListingClaimCreate", submissionId: "LF", targetType: "new_store", role: "owner", publicReferenceUrl: "", note: "", claimPlan: "free" }, "ub");
  t("F1 無料引き継ぎは同意なしではできない", noConsent.code === 403 && noConsent.body.reason === "free_card_consent_required" && !doc("storeListingLinks/LF"), noConsent.body);
  clearRate();
  const r = await call({ mode: "storeListingClaimCreate", submissionId: "LF", targetType: "new_store", role: "owner", publicReferenceUrl: "", note: "", claimPlan: "free", freeCardConsentVersion: FREE }, "ub");
  const claimId = r.body && r.body.storeId;
  t("F2 無料引き継ぎが完了し、契約は作られず同意の証跡が残る", r.code === 200 && doc("storeListingLinks/LF").storeId === claimId && !doc("storeCustomPlans/" + claimId) && doc("storeProfiles/" + claimId).freeCardConsentVersion === FREE, { body: r.body });
}

console.log(`TOTAL ${pass + fail} PASS ${pass} FAIL ${fail}`);
process.exit(fail > 0 ? 1 : 0);
