// 2026-12-21追加｜占い・ヒーリングカテゴリ(spiritual)。
// ジャンル(98項目・上限10個)・対応形式・専用項目の検証、「その他」自由入力の
// Moderation対象化、住所案1(登録時住所必須のまま、hideAddress="available" の時だけ
// 旅行者表示を市町村までに切り地図・距離・ピンを出さない)、hidePhone、
// 既存店(未設定・"unavailable")の表示不変、無料オーナーカードでも抑制が効くこと。
// REAL moderate-submission handler + mocked firebase-admin。ネットワークなし。
// run: node --import ./tests/mockfa-occ/register.mjs tests/spiritual-category-test.mjs
import { REPO_URL } from "./_paths.mjs";
const sa = (id) => JSON.stringify({ type: "service_account", project_id: id, private_key: "-----FAKE-KEY-FOR-TESTS-----" });
const TRIAL_ENV = { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "preview/stripe-card-setup", FIREBASE_SERVICE_ACCOUNT_KEY: sa("chikashoku-app"), FIREBASE_SERVICE_ACCOUNT_KEY_PREVIEW: sa("machinau-preview") };
Object.assign(process.env, TRIAL_ENV, { RATE_LIMIT_HMAC_SECRET: "fake", ADMIN_EMAIL: "admin@example.com", OPENAI_API_KEY: "sk-" + "fake-openai-for-tests", GOOGLE_MAPS_API_KEY: "fake-maps-key", STRIPE_MODE: "test", STRIPE_RESTRICTED_KEY: "rk_" + "test_FAKEKEYFORLOCALTESTS0001", STRIPE_PUBLISHABLE_KEY: "pk_" + "test_FAKEKEYFORLOCALTESTS0001" });
const pw = (uid) => ({ uid, email: uid + "@example.com", email_verified: true, firebase: { sign_in_provider: "password" } });
globalThis.__MOCK_TOKENS = Object.fromEntries(["un", "uf"].map((u) => [u, pw(u)]));
const S = globalThis.__MOCK_DB = { docs: new Map(), writes: [], failAddFor: null, seq: 0 };
globalThis.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  if (u.hostname === "api.openai.com") {
    const input = JSON.parse(String(opts.body || "{}")).input; const n = Array.isArray(input) ? input.length : 1;
    return { ok: true, status: 200, json: async () => ({ results: Array.from({ length: n }, () => ({ flagged: false, categories: {}, category_scores: {} })) }) };
  }
  throw new Error("unexpected network " + url);
};
const { Timestamp } = await import("firebase-admin/firestore");
const { default: handler } = await import(REPO_URL + "/api/moderate-submission.js?v=" + Date.now());
const SP = await import(REPO_URL + "/api/_lib/store-profile.js");
const SS = await import(REPO_URL + "/api/_lib/store-self-service.js");
const CP = await import(REPO_URL + "/api/_lib/store-custom-profile.js");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 700) : ""}`); };
let ip = 0;
const res = () => ({ code: 200, body: null, headers: {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, setHeader(k, v) { this.headers[k] = v; }, send(b) { this.body = b; return this; }, end() { return this; } });
async function call(body, uid) {
  const r = res(); const e = console.error; console.error = () => {};
  try { await handler({ method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113." + (++ip % 250), ...(uid ? { authorization: "Bearer " + uid } : {}) }, body, query: {} }, r); } finally { console.error = e; }
  return r;
}
async function get(query) { const r = res(); const e = console.error; console.error = () => {}; try { await handler({ method: "GET", headers: {}, query }, r); } finally { console.error = e; } return r; }
const page = (storeId, lang) => get({ mode: "renderStorePage", storeId, ...(lang ? { lang } : {}) });
const DAY = 86400000;
const CLD = "https://res.cloudinary.com/cdhyctnp/image/upload/";
const card = (uid) => S.docs.set("accountBilling/" + uid, { uid, test: { customerId: "cus_" + uid, paymentMethodId: "pm_" + uid, setupStatus: "succeeded", card: { brand: "visa", last4: "4242", expMonth: 12, expYear: 2099 }, cardVersion: 1, detachPendingPaymentMethods: [] } });
function seedStore(id, uid, profileExtra = {}) {
  S.docs.set("storeAccounts/" + id, { storeName: "店" + id, registrationStatus: "active", enabled: true, createdByType: "storeUser", createdByUid: uid, countryCode: "JP", prefecture: "沖縄県", city: "那覇市", address: "沖縄県那覇市牧志1-1-1", locationFormattedAddress: "日本、〒900-0013 沖縄県那覇市牧志１丁目１−１", latitude: 26.215, longitude: 127.688, duplicateCandidates: [], reviewFlags: [] });
  S.docs.set("storeMembers/" + id + "_" + uid, { uid, storeId: id, role: "owner", status: "active" });
  S.docs.set("storeProfiles/" + id, { storeId: id, status: "published", storeName: "店" + id, revision: 3, categoryCode: "spiritual", description: "紹介文" + id, moderationStatus: "passed", moderatedText: "紹介文" + id, businessHours: null, phone: "098-111-2222", reservationUrl: "https://reserve.example.com/" + id, photos: [{ url: CLD + "v1/machinau_store_profiles/" + id + "/p.webp", publicId: "machinau_store_profiles/" + id + "/p", moderationStatus: "passed" }], ...profileExtra });
}
const monthlyPlan = (id, uid) => S.docs.set("storeCustomPlans/" + id, { storeId: id, status: "active", ownerUid: uid, periodKind: "monthly", createdInPreview: true, subscribedAt: Timestamp.fromMillis(Date.now() - 40 * DAY), accessUntil: null, paymentStatus: "current" });
const seedMenu = (id, menuName) => {
  const draft = { story: "", menuItems: [{ name: menuName, description: "説明", priceText: "3,000円" }], links: [] };
  S.docs.set("storeCustomProfiles/" + id, { ...draft, moderationStatus: "passed", moderatedText: CP.buildStoreCustomModerationText(draft) });
};

// ===== A. カテゴリ・ジャンル・対応形式の定義と検証 =====
{
  const codes = SS.STORE_CATEGORY_CODES;
  t("A1 カテゴリ spiritual は rental の後・lodging の前(既存の並びを壊さない)",
    codes.indexOf("spiritual") === codes.indexOf("rental") + 1 && codes.indexOf("lodging") === codes.indexOf("spiritual") + 1, codes);
  t("A2 ジャンルは98項目(ユタ・ノロ・ミーサ・その他を含む)・対応形式は7項目・上限10個",
    SP.STORE_SPIRITUAL_GENRE_CODES.length === 98 && ["yuta", "noro", "misa", "tarot", "reiki", "other"].every((c) => SP.STORE_SPIRITUAL_GENRE_CODES.includes(c)) &&
    JSON.stringify(SP.STORE_SPIRITUAL_FORMAT_CODES) === JSON.stringify(["in_person", "visiting_event", "phone", "online", "line_chat", "email_report", "remote_healing"]) &&
    SP.STORE_SPIRITUAL_GENRE_MAX === 10, SP.STORE_SPIRITUAL_GENRE_CODES.length);

  const base = { categoryCode: "spiritual", description: "説明", businessHours: null, phone: "", websiteUrl: "", reservationUrl: "", socialLinks: [], paymentMethodCodes: [] };
  const good = SP.validateStoreProfileInput({ ...base, spiritualGenreCodes: ["noro", "tarot", "tarot", "other"], spiritualGenreOtherText: "島の拝み", spiritualFormatCodes: ["online", "in_person"], spiritualPriceFromJpy: 3000, spiritualReservationCode: "required", spiritualHideAddressCode: "available", spiritualHidePhoneCode: "unavailable" });
  const unset = SP.validateStoreProfileInput({ ...base });
  t("A3 専用項目：ジャンル・形式は許可リスト順(重複除去)、未送信は未設定(数値 null・三値 空・複数選択 空・自由入力 空)",
    good.ok === true && JSON.stringify(good.fields.spiritualGenreCodes) === JSON.stringify(["tarot", "noro", "other"]) &&
    JSON.stringify(good.fields.spiritualFormatCodes) === JSON.stringify(["in_person", "online"]) &&
    good.fields.spiritualGenreOtherText === "島の拝み" && good.fields.spiritualPriceFromJpy === 3000 &&
    good.fields.spiritualHideAddressCode === "available" && good.fields.spiritualHidePhoneCode === "unavailable" &&
    unset.ok === true && unset.fields.spiritualPriceFromJpy === null && unset.fields.spiritualReservationCode === "" &&
    unset.fields.spiritualHideAddressCode === "" && unset.fields.spiritualHidePhoneCode === "" &&
    JSON.stringify(unset.fields.spiritualGenreCodes) === "[]" && unset.fields.spiritualGenreOtherText === "", { good, unset });

  const eleven = SP.STORE_SPIRITUAL_GENRE_CODES.slice(0, 11);
  const ten = SP.STORE_SPIRITUAL_GENRE_CODES.slice(0, 10);
  t("A4 ジャンル上限：10個は通り、11個は項目名つきで拒否",
    SP.validateStoreProfileInput({ ...base, spiritualGenreCodes: ten }).ok === true &&
    (() => { const bad = SP.validateStoreProfileInput({ ...base, spiritualGenreCodes: eleven }); return bad.ok === false && bad.field === "spiritualGenreCodes"; })());
  t("A5 許可外コード・範囲外の料金・長すぎる/改行入りの自由入力・三値以外は項目名つきで拒否", [
    ["spiritualGenreCodes", ["kaminchu"]], ["spiritualFormatCodes", ["fax"]],
    ["spiritualPriceFromJpy", 0], ["spiritualPriceFromJpy", 1000001],
    ["spiritualReservationCode", "maybe"], ["spiritualHideAddressCode", "yes"],
    ["spiritualHidePhoneCode", "hide"], ["spiritualGenreOtherText", "あ".repeat(61)],
    ["spiritualGenreOtherText", "改行\n入り"]
  ].every(function (row) {
    const bad = SP.validateStoreProfileInput({ ...base, [row[0]]: row[1] });
    return bad.ok === false && bad.field === row[0];
  }));

  // 「その他」自由入力は Moderation 対象。既存店(自由入力なし)は組み立て結果が従来同一。
  const publishBase = {
    account: { registrationStatus: "active", enabled: true, countryCode: "JP", latitude: 26.215, longitude: 127.688, duplicateCandidates: [] },
    ownerActive: true, planActive: true
  };
  const photo = [{ url: CLD + "v1/machinau_store_profiles/X/p.webp", publicId: "machinau_store_profiles/X/p", moderationStatus: "passed" }];
  const existing = SP.evaluateStorePublishConditions({ ...publishBase, profile: { description: "紹介文", businessHours: null, moderationStatus: "passed", moderatedText: "紹介文", photos: photo } });
  const withOther = SP.evaluateStorePublishConditions({ ...publishBase, profile: { description: "紹介文", businessHours: null, moderationStatus: "passed", moderatedText: "紹介文\n島の拝み", spiritualGenreOtherText: "島の拝み", photos: photo } });
  const otherNotModerated = SP.evaluateStorePublishConditions({ ...publishBase, profile: { description: "紹介文", businessHours: null, moderationStatus: "passed", moderatedText: "紹介文", spiritualGenreOtherText: "島の拝み", photos: photo } });
  t("A6 Moderation：「その他」自由入力は審査対象テキストに含まれ、未審査の自由入力があると公開条件 moderation を満たさない。既存店は不変",
    existing.length === 0 && withOther.length === 0 && otherNotModerated.includes("moderation"), { existing, withOther, otherNotModerated });
}

// ===== B. 専用ページ表示(住所・電話を載せる設定/未設定は従来どおり) =====
{
  seedStore("SSP", "un", { moderatedText: "紹介文SSP\n島の拝み", spiritualGenreCodes: ["tarot", "yuta", "other"], spiritualGenreOtherText: "島の拝み", spiritualFormatCodes: ["in_person", "online", "line_chat"], spiritualPriceFromJpy: 3000, spiritualReservationCode: "required" });
  monthlyPlan("SSP", "un"); seedMenu("SSP", "タロット30分");
  const html = String((await page("SSP")).body);
  const en = String((await page("SSP", "en")).body);
  const zh = String((await page("SSP", "zh-TW")).body);
  t("B1 鑑定の案内(ジャンル＋その他の自由入力・対応形式・料金・予約)と見出し「鑑定メニュー」(日英繁)",
    html.includes("占い・ヒーリング") && html.includes("鑑定の案内") && html.includes("タロット、ユタ（沖縄の霊媒・判断）、その他（島の拝み）") &&
    html.includes("対応形式") && html.includes("対面（店舗・サロン）、オンライン（Zoom等）、LINE・チャット鑑定") &&
    html.includes("3,000円〜") && html.includes("予約が必要") && html.includes(">鑑定メニュー<") && !html.includes("メニュー・商品") &&
    en.includes("Fortune-telling &amp; healing") && en.includes("About the readings") && en.includes("Tarot") && en.includes("Reading menu") &&
    zh.includes("占卜・療癒") && zh.includes("鑑定資訊") && zh.includes("塔羅牌") && zh.includes("鑑定菜單"),
    html.slice(html.indexOf("鑑定の案内") - 50, html.indexOf("鑑定の案内") + 700));
  t("B2 未設定の既存表示は不変：住所(番地)・地図・電話が出る",
    html.includes("牧志１丁目１−１") && html.includes("google.com/maps") && html.includes('href="tel:0981112222"'));

  seedStore("SSPEmpty", "un", {});
  monthlyPlan("SSPEmpty", "un");
  const emptyHtml = String((await page("SSPEmpty")).body);
  t("B3 専用項目が未設定だけなら鑑定の案内は出ない", !emptyHtml.includes("鑑定の案内"));

  const get1 = await call({ mode: "storeProfileGet", storeId: "SSP" }, "un");
  t("B4 編集画面の読み込みで保存値と選択肢(options)を返す",
    get1.code === 200 && get1.body.profile.spiritualPriceFromJpy === 3000 &&
    JSON.stringify(get1.body.profile.spiritualGenreCodes) === JSON.stringify(["tarot", "yuta", "other"]) &&
    JSON.stringify(get1.body.options.spiritualGenreCodes) === JSON.stringify(SP.STORE_SPIRITUAL_GENRE_CODES) &&
    JSON.stringify(get1.body.options.spiritualFormatCodes) === JSON.stringify(SP.STORE_SPIRITUAL_FORMAT_CODES) &&
    get1.body.options.spiritualGenreMax === 10, get1.body && get1.body.options);
}

// ===== C. 住所案1：hideAddress / hidePhone = "available" の抑制 =====
{
  seedStore("SSH", "un", { spiritualGenreCodes: ["reiki"], spiritualFormatCodes: ["remote_healing", "phone"], spiritualPriceFromJpy: 5000, spiritualHideAddressCode: "available", spiritualHidePhoneCode: "available" });
  monthlyPlan("SSH", "un"); seedMenu("SSH", "遠隔ヒーリング");
  const html = String((await page("SSH")).body);
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  t("C1 専用ページ：住所は市町村まで・番地/地図/電話を出さない(構造化データも番地・座標・電話なし)",
    html.includes("沖縄県那覇市") && !html.includes("牧志") && !html.includes("google.com/maps") &&
    !html.includes("098-111-2222") && !html.includes("tel:") &&
    ld.address.addressLocality === "那覇市" && !("streetAddress" in ld.address) && !("geo" in ld) && !("telephone" in ld),
    { ld });
  t("C2 抑制しても鑑定の案内・予約導線は出る", html.includes("鑑定の案内") && html.includes("レイキヒーリング") && html.includes('href="https://reserve.example.com/SSH"'));

  const list = (await get({ mode: "publicStoreProfiles" })).body.stores || [];
  const hidden = list.find((s) => s.id === "sp_SSH") || {};
  const shown = list.find((s) => s.id === "sp_SSP") || {};
  t("C3 一覧API：座標を返さない(距離・15km・地図ピンの対象外)・住所は都道府県＋市区町村・addressHidden",
    hidden.location.latitude === null && hidden.location.longitude === null &&
    hidden.location.formattedAddress === "沖縄県那覇市" && hidden.location.addressHidden === true &&
    JSON.stringify(hidden.spiritual.genreCodes) === JSON.stringify(["reiki"]), hidden.location);
  t("C4 一覧API：未設定の店は座標・住所が従来どおり",
    shown.location.latitude === 26.215 && shown.location.longitude === 127.688 &&
    shown.location.formattedAddress.includes("牧志") && shown.location.addressHidden === false, shown.location);

  seedStore("SSU", "un", { spiritualHideAddressCode: "unavailable", spiritualHidePhoneCode: "unavailable" });
  monthlyPlan("SSU", "un");
  const uHtml = String((await page("SSU")).body);
  t("C5 \"unavailable\"(そのまま表示)は住所・地図・電話が従来どおり",
    uHtml.includes("牧志１丁目１−１") && uHtml.includes("google.com/maps") && uHtml.includes('href="tel:0981112222"'));

  t("C6 連絡先の組み立てでも hidePhone は電話を返さない",
    SP.buildPublicStoreContact({ phone: "098-111-2222", spiritualHidePhoneCode: "available" }).phone === "" &&
    SP.buildPublicStoreContact({ phone: "098-111-2222" }).phone === "098-111-2222");
}

// ===== D. 無料オーナーカードでも抑制が効く(詳しい項目は出さない区別は不変) =====
{
  card("uf");
  seedStore("SSF", "uf", { spiritualGenreCodes: ["tarot"], spiritualPriceFromJpy: 3000, spiritualHideAddressCode: "available", spiritualHidePhoneCode: "available", freeCardConsentVersion: SP.FREE_OWNER_CARD_CONSENT_VERSION, freeCardConsentUid: "uf" });
  const list = (await get({ mode: "publicStoreProfiles" })).body.stores || [];
  const free = list.find((s) => s.id === "sp_SSF") || {};
  t("D1 無料カード：planTier free・電話なし・住所は市町村まで・座標なし・ジャンル等の詳しい項目は出さない",
    free.planTier === "free" && free.phone === "" && free.location.latitude === null &&
    free.location.formattedAddress === "沖縄県那覇市" && free.location.addressHidden === true &&
    JSON.stringify(free.spiritual.genreCodes) === "[]" && free.spiritual.priceFromJpy === null, free);
  const pg = await page("SSF");
  t("D2 無料カードに専用ページは無い(404・区別は不変)", pg.code === 404, pg.code);
}

console.log(`\nTOTAL ${pass + fail}  PASS ${pass}  FAIL ${fail}`);
process.exit(fail ? 1 : 0);
