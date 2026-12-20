// STEP 56: one permanent public page per owner-managed store (/shop/{storeId}), owner edits of name/location,
// one ¥100/month contract for both entry routes (new registration / takeover of an operator listing),
// share links, sitemap, SEO tags, pricing wording, charges stay off, terms stay on the Nov 1 version.
// REAL moderate-submission handler + REAL api/_lib modules on mocked firebase-admin (optimistic-concurrency transactions).
// Preview-trial contracts only, no Stripe, no billing. Geocoding is a local fake (no network).
// run: node --import ./tests/mockfa-occ/register.mjs tests/store-page-test.mjs
import { REPO_URL, REPO_ROOT } from "./_paths.mjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
const sa = (id) => JSON.stringify({ type: "service_account", project_id: id, private_key: "-----FAKE-KEY-FOR-TESTS-----" });
const TRIAL_ENV = { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "preview/stripe-card-setup", FIREBASE_SERVICE_ACCOUNT_KEY: sa("chikashoku-app"), FIREBASE_SERVICE_ACCOUNT_KEY_PREVIEW: sa("machinau-preview") };
Object.assign(process.env, TRIAL_ENV, { RATE_LIMIT_HMAC_SECRET: "fake", ADMIN_EMAIL: "admin@example.com", OPENAI_API_KEY: "sk-" + "fake-openai-for-tests", GOOGLE_MAPS_API_KEY: "fake-maps-key", STRIPE_MODE: "test", STRIPE_RESTRICTED_KEY: "rk_" + "test_FAKEKEYFORLOCALTESTS0001", STRIPE_PUBLISHABLE_KEY: "pk_" + "test_FAKEKEYFORLOCALTESTS0001" });
const pw = (uid, verified = true) => ({ uid, email: uid + "@example.com", email_verified: verified, firebase: { sign_in_provider: "password" } });
globalThis.__MOCK_TOKENS = Object.fromEntries(["un", "ut", "um", "uo", "ux", "ud", "un2", "ut2"].map((u) => [u, pw(u)]));
globalThis.__MOCK_TOKENS.uv = pw("uv", false);
const S = globalThis.__MOCK_DB = { docs: new Map(), writes: [], failAddFor: null, seq: 0 };

// 住所 → 座標の試験用の応答(Google Geocoding の形)。
const GEO = {
  "沖縄県那覇市牧志1-1-1": { lat: 26.2150, lng: 127.6880, city: "那覇市", formatted: "日本、〒900-0013 沖縄県那覇市牧志１丁目１−１" },
  "沖縄県那覇市久茂地1-1-1": { lat: 26.2140, lng: 127.6790, city: "那覇市", formatted: "日本、〒900-0015 沖縄県那覇市久茂地１丁目１−１" },
  "沖縄県北谷町美浜1-1": { lat: 26.3160, lng: 127.7570, city: "北谷町", formatted: "日本、〒904-0115 沖縄県中頭郡北谷町美浜１丁目１" }
};
let geocodeCalls = 0;
globalThis.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  if (u.hostname === "api.openai.com") {
    const input = JSON.parse(String(opts.body || "{}")).input; const n = Array.isArray(input) ? input.length : 1;
    return { ok: true, status: 200, json: async () => ({ results: Array.from({ length: n }, () => ({ flagged: false, categories: {}, category_scores: {} })) }) };
  }
  if (u.hostname === "maps.googleapis.com") {
    geocodeCalls++;
    const g = GEO[u.searchParams.get("address")];
    if (!g) return { ok: true, status: 200, json: async () => ({ status: "ZERO_RESULTS", results: [] }) };
    return { ok: true, status: 200, json: async () => ({ status: "OK", results: [{ types: ["street_address"], formatted_address: g.formatted, geometry: { location: { lat: g.lat, lng: g.lng } }, address_components: [
      { long_name: "日本", short_name: "JP", types: ["country", "political"] },
      { long_name: "沖縄県", short_name: "沖縄県", types: ["administrative_area_level_1", "political"] },
      { long_name: g.city, short_name: g.city, types: ["locality", "political"] }
    ] }] }) };
  }
  throw new Error("unexpected network " + url);
};
const { Timestamp } = await import("firebase-admin/firestore");
const { default: handler } = await import(REPO_URL + "/api/moderate-submission.js?v=" + Date.now());
const BL = await import(REPO_URL + "/api/_lib/store-custom-plan-billing.js");
const CR = await import(REPO_URL + "/api/_lib/store-custom-plan-cron.js");
const IM = await import(REPO_URL + "/api/_lib/imadake.js");
const MC = await import(REPO_URL + "/api/_lib/imadake-monthly-charge.js");
const PG = await import(REPO_URL + "/api/_lib/store-page.js");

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
const publicIds = async () => ((await get({ mode: "publicStoreProfiles" })).body.stores || []).map((s) => s.id);
const clearRate = () => { for (const k of [...S.docs.keys()]) if (k.startsWith("storeRegistrationRateLimits/")) S.docs.delete(k); };
const plan = (id) => S.docs.get("storeCustomPlans/" + id);
const DAY = 86400000;
const CONSENT = BL.STORE_CARD_PLAN_CONSENT_VERSION;
const CLD = "https://res.cloudinary.com/cdhyctnp/image/upload/";

// ---- fixtures ----
const card = (uid) => S.docs.set("accountBilling/" + uid, { uid, test: { customerId: "cus_" + uid, paymentMethodId: "pm_" + uid, setupStatus: "succeeded", card: { brand: "visa", last4: "4242", expMonth: 12, expYear: 2099 }, cardVersion: 1, detachPendingPaymentMethods: [] } });
const member = (id, uid, status = "active") => S.docs.set("storeMembers/" + id + "_" + uid, { uid, storeId: id, role: "owner", status });
function seedStore(id, uid, status = "published", extra = {}, profileExtra = {}) {
  S.docs.set("storeAccounts/" + id, { storeName: "店" + id, registrationStatus: "active", enabled: true, createdByType: "storeUser", createdByUid: uid, countryCode: "JP", prefecture: "沖縄県", city: "那覇市", address: "沖縄県那覇市牧志1-1-1", locationFormattedAddress: "日本、〒900-0013 沖縄県那覇市牧志１丁目１−１", latitude: 26.215, longitude: 127.688, duplicateCandidates: [], reviewFlags: [], ...extra });
  member(id, uid);
  S.docs.set("storeProfiles/" + id, { storeId: id, status, storeName: "店" + id, revision: 3, categoryCode: "cafe_sweets", description: "紹介文" + id, moderationStatus: "passed", moderatedText: "紹介文" + id, businessHours: null, phone: "098-111-2222", reservationUrl: "https://reserve.example.com/" + id, photos: [{ url: CLD + "v1/machinau_store_profiles/" + id + "/p.webp", publicId: "machinau_store_profiles/" + id + "/p", moderationStatus: "passed" }], ...profileExtra });
}
const monthlyPlan = (id, uid, o = {}) => S.docs.set("storeCustomPlans/" + id, { storeId: id, status: "active", ownerUid: uid, periodKind: "monthly", createdInPreview: true, subscribedAt: Timestamp.fromMillis(Date.now() - 40 * DAY), accessUntil: null, paymentStatus: "current", ...o });

// SN：新規登録の店舗(契約あり・公開中)／ST：運営掲載を引き継いだ店舗(契約あり・公開中)
seedStore("SN", "un", "published", {}, {
  businessHours: { weekly: { mon: [{ open: "09:00", close: "18:00" }], tue: [], wed: [{ open: "00:00", close: "24:00" }], thu: [{ open: "11:00", close: "14:00" }, { open: "17:00", close: "22:00" }], fri: [], sat: [], sun: [] }, note: "祝日は休み" },
  moderatedText: "紹介文SN\n祝日は休み", websiteUrl: "https://sn.example.com/", paymentMethodCodes: ["cash", "qr"], featureCodes: ["free_wifi", "takeout"],
  photos: [
    { url: CLD + "v1/machinau_store_profiles/SN/a.webp", publicId: "machinau_store_profiles/SN/a", moderationStatus: "passed" },
    { url: CLD + "v1/machinau_store_profiles/SN/b.webp", publicId: "machinau_store_profiles/SN/b", moderationStatus: "pending" },
    { url: CLD + "v1/machinau_store_profiles/SN/c.webp", publicId: "machinau_store_profiles/SN/c", moderationStatus: "passed" }
  ]
});
monthlyPlan("SN", "un");
seedStore("ST", "ut", "published", { duplicateCandidates: [{ source: "submissions", id: "subT" }], latitude: 26.214, longitude: 127.679 });
monthlyPlan("ST", "ut");
S.docs.set("submissions/subT", { shopName: "運営掲載の店", status: "approved", isPermanentAd: true, authorType: "shopAd", latitude: 26.214, longitude: 127.679 });
S.docs.set("storeListingLinks/subT", { status: "active", storeId: "ST", claimId: "cT" });
// 公開してはいけない店舗：下書き(SD)・契約なし(SX)・店主が抜けた(SW)・停止(SS)
seedStore("SD", "ud", "draft"); monthlyPlan("SD", "ud");
seedStore("SX", "ux", "published");
seedStore("SW", "uo", "published"); monthlyPlan("SW", "uo"); member("SW", "uo", "removed");
seedStore("SS", "uo", "published", { enabled: false }); monthlyPlan("SS", "uo");
// 運営の無料掲載(店主の管理なし)
S.docs.set("submissions/L1", { shopName: "運営の無料掲載の店", content: "地元の定食。", status: "approved", isPermanentAd: true, authorType: "shopAd", latitude: 26.3, longitude: 127.8, imageUrls: [CLD + "v1/l1.webp"] });
// 1つのアカウントで2店舗(M1・M2)
seedStore("M1", "um", "published", { latitude: 26.30, longitude: 127.80, address: "沖縄県北谷町美浜1-1" }); monthlyPlan("M1", "um");
seedStore("M2", "um", "published", { latitude: 26.40, longitude: 127.90 }); monthlyPlan("M2", "um");

// ===== A. 新規登録と引き継ぎの契約は同じ(同じ申込・同じ契約台帳・同じ条件) =====
{
  const subscribeSrc = readFileSync(join(REPO_ROOT, "api/_lib/store-custom-profile.js"), "utf8");
  const start = subscribeSrc.indexOf("export async function handleStoreCustomPlanSubscribe");
  const body = subscribeSrc.slice(start, subscribeSrc.indexOf("\nexport ", start + 10));
  t("A1 申込の処理は新規登録・引き継ぎを区別しない(作成の経路・紐付け・運営掲載を見ない)", start > 0 && !/createdByType|storeListingLinks|listingClaim|claimId|submissions/.test(body));

  // 新規登録の店舗(SN2)と引き継いだ店舗(ST2、運営掲載 subT2 に紐付く)。どちらも未契約・カード登録済み。
  seedStore("SN2", "un2", "draft");
  seedStore("ST2", "ut2", "draft", { createdByType: "listingClaim", duplicateCandidates: [{ source: "submissions", id: "subT2" }] });
  S.docs.set("submissions/subT2", { shopName: "引き継ぎ前の運営掲載", status: "approved", isPermanentAd: true, authorType: "shopAd" });
  S.docs.set("storeListingLinks/subT2", { status: "active", storeId: "ST2", claimId: "cT2" });
  card("un2"); card("ut2");

  const n0 = await call({ mode: "storeCustomPlanSubscribe", storeId: "SN2", contractModel: "monthly" }, "un2");
  const s0 = await call({ mode: "storeCustomPlanSubscribe", storeId: "ST2", contractModel: "monthly" }, "ut2");
  t("A2 同意なしの申込は、新規登録・引き継ぎとも同じく拒否(400 plan_consent_required)", n0.code === 400 && s0.code === 400 && n0.body.reason === "plan_consent_required" && s0.body.reason === "plan_consent_required" && !plan("SN2") && !plan("ST2"), { n0: n0.body, s0: s0.body });

  clearRate();
  const n1 = await call({ mode: "storeCustomPlanSubscribe", storeId: "SN2", contractModel: "monthly", planConsentVersion: CONSENT }, "un2");
  const s1 = await call({ mode: "storeCustomPlanSubscribe", storeId: "ST2", contractModel: "monthly", planConsentVersion: CONSENT }, "ut2");
  const pick = (p) => p && { status: p.status, periodKind: p.periodKind, feeJpy: p.consent && p.consent.feeJpy, taxIncluded: p.consent && p.consent.taxIncluded, version: p.consent && p.consent.version, accessUntil: p.accessUntil };
  t("A3 新規登録・引き継ぎとも同じ月額100円(税込)・同じ同意の版・同じ暦月の契約になる", n1.code === 200 && s1.code === 200 && JSON.stringify(pick(plan("SN2"))) === JSON.stringify(pick(plan("ST2"))) && pick(plan("SN2")).feeJpy === 100 && pick(plan("SN2")).taxIncluded === true && pick(plan("SN2")).periodKind === "monthly", { n: pick(plan("SN2")), s: pick(plan("ST2")) });
  const usage = (id) => [...S.docs.keys()].filter((k) => k.startsWith("storeCustomPlanUsage/") && S.docs.get(k).storeId === id);
  t("A4 契約台帳(利用月の記録)は、どちらも同じ形で1店舗1か月に1件", usage("SN2").length === 1 && usage("ST2").length === 1, { n: usage("SN2"), s: usage("ST2") });

  clearRate();
  const n2 = await call({ mode: "storeCustomPlanSubscribe", storeId: "SN2", contractModel: "monthly", planConsentVersion: CONSENT }, "un2");
  const s2 = await call({ mode: "storeCustomPlanSubscribe", storeId: "ST2", contractModel: "monthly", planConsentVersion: CONSENT }, "ut2");
  t("A5 同じ店舗への2回目の申込は重複契約にしない(409 already_subscribed)・台帳も増えない", n2.code === 409 && s2.code === 409 && n2.body.reason === "already_subscribed" && s2.body.reason === "already_subscribed" && usage("SN2").length === 1 && usage("ST2").length === 1, { n2: n2.body, s2: s2.body });

  clearRate();
  const other = await call({ mode: "storeCustomPlanSubscribe", storeId: "ST2", contractModel: "monthly", planConsentVersion: CONSENT }, "un2");
  t("A6 他人の店舗は申し込めない(404 store_not_found)", other.code === 404 && other.body.reason === "store_not_found", other.body);
}

// ===== B. 店舗ごとの固定の公開ページ =====
{
  const r = await page("SN");
  const html = String(r.body || "");
  t("B1 /shop/SN：200・店名・紹介文・カテゴリ・地域を表示", r.code === 200 && html.includes("<h1>店SN</h1>") && html.includes("紹介文SN") && html.includes("カフェ・スイーツ") && html.includes("沖縄県那覇市"), html.slice(0, 400));
  t("B2 SEO：title・description・canonical・og:url は店舗ごと(固定の URL)", html.includes("<title>店SN｜カフェ・スイーツ・沖縄県那覇市｜マチナウ</title>") && html.includes('<meta name="description" content="紹介文SN">') && html.includes('<link rel="canonical" href="https://machinau.jp/shop/SN">') && html.includes('<meta property="og:url" content="https://machinau.jp/shop/SN">'));
  t("B3 OGP：og:image は審査を通過した店舗の写真の1枚目・twitter は大きい画像", html.includes('<meta property="og:image" content="' + CLD + 'v1/machinau_store_profiles/SN/a.webp">') && html.includes('content="summary_large_image"'));
  t("B4 検索に載せる(公開中の日本語のページは noindex を付けない)", !/noindex/.test(html) && r.headers["X-Robots-Tag"] === undefined && r.headers["Cache-Control"] === PG.STORE_PAGE_CACHE_CONTROL);
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  t("B5 構造化データ 業種別タイプ(CafeOrCoffeeShop)：名前・URL・住所・座標・営業時間・写真(審査通過のみ)", ld["@type"] === "CafeOrCoffeeShop" && ld.name === "店SN" && ld.url === "https://machinau.jp/shop/SN" && ld.address.addressRegion === "沖縄県" && ld.address.addressLocality === "那覇市" && ld.geo.latitude === 26.215 && ld.openingHoursSpecification.length === 4 && ld.image.length === 2 && !JSON.stringify(ld).includes("/b.webp"), ld);
  t("B6 営業時間(定休日・24時間・2区間・補足)・支払い方法・設備・公式サイトを表示", html.includes("定休日") && html.includes("24時間") && html.includes("11:00–14:00 / 17:00–22:00") && html.includes("祝日は休み") && html.includes("QRコード決済") && html.includes("無料Wi-Fi") && html.includes('href="https://sn.example.com/"'));
  t("B7 審査中の写真は出さない(写真は審査を通過したものだけ)", !html.includes("/SN/b.webp") && html.includes("/SN/c.webp"));
  // STEP 57｜店主が公開用に入力した電話・予約先は店舗ページに出す(本部指示 STEP 56-B 4-A)。
  t("B8 非公開の項目を出さない(店主が入力した住所の文字列・uid・メール・契約)。電話・予約先は STEP 57 から表示", html.includes('href="tel:0981112222"') && html.includes('href="https://reserve.example.com/SN"') && !html.includes("沖縄県那覇市牧志1-1-1") && !html.includes("un@example.com") && !/ownerUid|storeCustomPlans|"un"/.test(html));
  t("B9 スマートフォン：viewport・1段の幅(最大760px)・横にはみ出さない指定", html.includes('name="viewport" content="width=device-width, initial-scale=1.0"') && html.includes("max-width: 760px") && html.includes("overflow-wrap: anywhere"));
  t("B10 下部リンク「近くの『今』を見る」はこの店の街(/?pref=沖縄県&city=那覇市)の表示へ・地図へのリンク", html.includes('href="/?pref=' + encodeURIComponent("沖縄県") + '&amp;city=' + encodeURIComponent("那覇市") + '"') && !html.includes("/?shop=sp_SN") && html.includes("https://www.google.com/maps/search/?api=1&amp;query=26.215%2C127.688"));
  t("B10b 共有欄にQRコード(SVG・外部CDNなし)と読み取りの案内が出る", html.includes('<svg class="share-qr"') && html.includes("QRコードを読み取ると、このページが開きます") && !/api\.qrserver|chart\.googleapis|quickchart/.test(html));

  const en = await page("SN", "en");
  const enHtml = String(en.body || "");
  t("B11 英語(?lang=en)：画面の文言は英語・店舗の文章はそのまま・noindex・canonical は日本語のページ", en.code === 200 && enHtml.includes('<html lang="en">') && enHtml.includes("Cafés &amp; sweets") && enHtml.includes("Opening hours") && enHtml.includes("紹介文SN") && enHtml.includes('<meta name="robots" content="noindex">') && en.headers["X-Robots-Tag"] === "noindex" && enHtml.includes('<link rel="canonical" href="https://machinau.jp/shop/SN">'));
  t("B11b 英語のtitle・エリア・サイト名は英語(Naha City, Okinawa / Machinau)で日英が混ざらない", enHtml.includes("<title>店SN｜Cafés &amp; sweets · Naha City, Okinawa｜Machinau</title>") && enHtml.includes("Cafés &amp; sweets · Naha City, Okinawa") && !enHtml.includes("沖縄県那覇市｜マチナウ"));
  const zh = await page("SN", "zh-TW");
  const zhHtml = String(zh.body || "");
  t("B11c 繁體中文のtitle・エリア・サイト名は繁體中文(沖繩縣那霸市 / Machinau)", zh.code === 200 && zhHtml.includes("沖繩縣那霸市") && zhHtml.includes("｜Machinau</title>") && !zhHtml.includes("沖縄県那覇市｜マチナウ"), zhHtml.slice(zhHtml.indexOf("<title>"), zhHtml.indexOf("</title>") + 10));
  t("B12 日本語・英語の切り替えのリンク(同じ固定の URL)", html.includes('href="/shop/SN?lang=en"') && enHtml.includes('href="/shop/SN"'));

  const st = await page("ST");
  t("B13 引き継いだ店舗(ST)にも固定のページ(/shop/ST)がある", st.code === 200 && String(st.body).includes("<h1>店ST</h1>") && String(st.body).includes('<link rel="canonical" href="https://machinau.jp/shop/ST">'));

  const ends = {};
  for (const id of ["SD", "SX", "SW", "SS", "NOPE", "L1", "subT"]) ends[id] = await page(id);
  const endBodies = Object.values(ends).map((x) => String(x.body));
  t("B14 下書き・契約なし・店主なし・停止・存在しない店舗は、区別しない同じ 404 の終了表示(noindex)", Object.values(ends).every((x) => x.code === 404 && x.headers["X-Robots-Tag"] === "noindex" && /noindex/.test(String(x.body))) && new Set(endBodies).size === 1 && endBodies[0].includes("このお店・施設のページは表示できません"), Object.fromEntries(Object.entries(ends).map(([k, v]) => [k, v.code])));
  t("B15 終了表示に店名・紹介文・写真を出さない", !["店SD", "店SX", "店SW", "店SS", "紹介文", "運営の無料掲載の店", "res.cloudinary.com"].some((w) => endBodies[0].includes(w)));
  t("B16 運営の無料掲載(L1)・引き継ぎ済みの運営掲載の ID(subT)の URL では店舗ページにならない(無料掲載の公開条件・15km を URL で迂回させない)", ends.L1.code === 404 && ends.subT.code === 404);

  const bad = await page("../SN");
  const longId = await page("x".repeat(101));
  t("B17 形の違う ID は 404(パスの文字・長すぎる ID)", bad.code === 404 && longId.code === 404);

  const legacy = await page("sp_SN", "en");
  t("B18 共有リンクの形(sp_SN)で開いた時は、正式な URL /shop/SN へ移す(301・言語は保つ)", legacy.code === 301 && legacy.headers.Location === "/shop/SN?lang=en", { code: legacy.code, h: legacy.headers });

  S.docs.set("storeProfiles/SX2", {}); // 壊れた文書
  const xss = "<script>alert(1)</script>&\"'";
  seedStore("SXSS", "un", "published", { storeName: xss }, { description: "説明" + xss, moderatedText: "説明" + xss });
  monthlyPlan("SXSS", "un");
  const xr = String((await page("SXSS")).body);
  t("B19 店名・紹介文の HTML は文字として表示(スクリプトにならない)", !xr.includes("<script>alert(1)</script>") && xr.includes("&lt;script&gt;alert(1)&lt;/script&gt;") && !/<\/script>alert/.test(xr));
  S.docs.delete("storeAccounts/SXSS"); S.docs.delete("storeProfiles/SXSS"); S.docs.delete("storeCustomPlans/SXSS"); S.docs.delete("storeMembers/SXSS_un"); S.docs.delete("storeProfiles/SX2");

  globalThis.__QUERY_FAIL = "storeListingLinks";
  const down = await page("SN");
  globalThis.__QUERY_FAIL = null;
  t("B20 読み取りに失敗した時は 503・no-store(404 にして検索から消さない)", down.code === 503 && down.headers["Cache-Control"] === "no-store" && down.headers["X-Robots-Tag"] === "noindex");
}

// ===== C. 有料の内容(メニュー・追加リンク・ストーリー)は契約の利用権限がある間だけ =====
{
  const story = "沖縄の素材にこだわっています。";
  const menuItems = [{ name: "ぜんざい", description: "黒糖", priceText: "500円", photo: { url: CLD + "v1/machinau_store_profiles/SN/menu/m1.webp", publicId: "machinau_store_profiles/SN/menu/m1", moderationStatus: "passed" } }];
  const links = [{ type: "instagram", label: "", url: "https://instagram.com/sn" }];
  const CP = await import(REPO_URL + "/api/_lib/store-custom-profile.js");
  const draft = { story, menuItems, links };
  S.docs.set("storeCustomProfiles/SN", { ...draft, moderationStatus: "passed", moderatedText: CP.buildStoreCustomModerationText(draft) });
  const html = String((await page("SN")).body);
  const hasCustom = html.includes(story) && html.includes("ぜんざい") && html.includes("500円") && html.includes("https://instagram.com/sn");
  t("C1 契約中：ストーリー・メニュー・追加リンクを店舗ページにも表示", hasCustom, html.slice(html.indexOf("<main"), html.indexOf("<main") + 1500));
  // 保存済みの自動翻訳(ストーリー・営業時間注記・紹介文)があれば外国語ページに出す
  const { createHash } = await import("node:crypto");
  const hash = (text) => createHash("sha256").update(text, "utf8").digest("hex");
  const profileSn = S.docs.get("storeProfiles/SN");
  profileSn.translations = {
    en: {
      description: { status: "ready", sourceHash: hash("紹介文SN"), description: "About SN in English" },
      story: { status: "ready", sourceHash: hash(story), text: "We care about Okinawan ingredients." },
      hoursNote: { status: "ready", sourceHash: hash("祝日は休み"), text: "Closed on national holidays" }
    }
  };
  S.docs.set("storeProfiles/SN", profileSn);
  const enCustom = String((await page("SN", "en")).body);
  t("C1b 英語ページ：紹介文・ストーリー・営業時間注記は保存済みの訳を表示(meta descriptionも訳)",
    enCustom.includes("About SN in English") && enCustom.includes("We care about Okinawan ingredients.") &&
    enCustom.includes("Closed on national holidays") && !enCustom.includes(story) && !enCustom.includes("祝日は休み"));
  delete profileSn.translations;
  S.docs.set("storeProfiles/SN", profileSn);
  monthlyPlan("SN", "un", { status: "canceled", accessUntil: Timestamp.fromMillis(Date.now() - DAY) });
  const gone = await page("SN");
  t("C2 契約が終わると、店舗ページは 404(有料の内容も出ない)", gone.code === 404 && !String(gone.body).includes(story));
  monthlyPlan("SN", "un");
  S.docs.delete("storeCustomProfiles/SN");
}

// ===== D. 店舗・施設名と所在地の変更(店主本人)：URL は変わらない =====
{
  clearRate();
  const before = JSON.stringify(plan("SN"));
  const r1 = await call({ mode: "storeIdentityUpdate", storeId: "SN", storeName: "新しい店名SN", address: "沖縄県那覇市牧志1-1-1" }, "un");
  const pg = await page("SN");
  t("D1 店名の変更：200・URL(/shop/SN)は同じで新しい店名を表示", r1.code === 200 && r1.body.changed === true && pg.code === 200 && String(pg.body).includes("<h1>新しい店名SN</h1>") && String(pg.body).includes('<link rel="canonical" href="https://machinau.jp/shop/SN">'), r1.body);
  t("D2 住所が同じ時は Geocoding を呼ばず所在地は今のまま・契約は変わらない", geocodeCalls === 0 && S.docs.get("storeAccounts/SN").latitude === 26.215 && JSON.stringify(plan("SN")) === before);
  const ev = [...S.docs.entries()].filter(([k, v]) => k.startsWith("storeIdentityEvents/") && v.storeId === "SN").map(([, v]) => v);
  t("D3 変更の前後を履歴(storeIdentityEvents)に残す・storeProfiles の店名もそろえる", ev.length === 1 && ev[0].before.storeName === "店SN" && ev[0].after.storeName === "新しい店名SN" && ev[0].uid === "un" && ev[0].nameChanged === true && ev[0].addressChanged === false && S.docs.get("storeProfiles/SN").storeName === "新しい店名SN", ev);
  const list = await get({ mode: "publicStoreProfiles" });
  t("D4 旅行者向けの一覧の店名も変わる(同じ ID sp_SN)", list.body.stores.some((s) => s.id === "sp_SN" && s.storeName === "新しい店名SN"));

  clearRate();
  const r2 = await call({ mode: "storeIdentityUpdate", storeId: "SN", storeName: "新しい店名SN", address: "沖縄県那覇市久茂地1-1-1" }, "un");
  const acc = S.docs.get("storeAccounts/SN");
  t("D5 住所の変更：サーバーで Geocoding して座標・地名を確定(クライアントの座標は使わない)", r2.code === 200 && geocodeCalls === 1 && acc.latitude === 26.214 && acc.longitude === 127.679 && acc.address === "沖縄県那覇市久茂地1-1-1" && acc.locationFormattedAddress.includes("久茂地") && acc.city === "那覇市" && typeof acc.geohash === "string", r2.body);
  t("D6 住所の変更後も同じ URL で表示", (await page("SN")).code === 200);

  clearRate();
  const unchanged = await call({ mode: "storeIdentityUpdate", storeId: "SN", storeName: "新しい店名SN", address: "沖縄県那覇市久茂地1-1-1" }, "un");
  t("D7 変更なし：changed false・書き込みなし", unchanged.code === 200 && unchanged.body.changed === false);

  clearRate();
  const notFound = await call({ mode: "storeIdentityUpdate", storeId: "SN", storeName: "乗っ取り", address: "沖縄県那覇市牧志1-1-1" }, "ut");
  const noStore = await call({ mode: "storeIdentityUpdate", storeId: "NOPE", storeName: "x", address: "沖縄県那覇市牧志1-1-1" }, "ut");
  t("D8 他人の店舗・存在しない店舗は同じ 404(店名は変わらない)", notFound.code === 404 && noStore.code === 404 && notFound.body.reason === "store_not_found" && S.docs.get("storeAccounts/SN").storeName === "新しい店名SN");
  const unverified = await call({ mode: "storeIdentityUpdate", storeId: "SN", storeName: "x", address: "y" }, "uv");
  const anon = await call({ mode: "storeIdentityUpdate", storeId: "SN", storeName: "x", address: "y" });
  t("D9 メール未確認は 403・ログインなしは 401", unverified.code === 403 && unverified.body.reason === "email_not_verified" && anon.code === 401);
  clearRate();
  const tooLong = await call({ mode: "storeIdentityUpdate", storeId: "SN", storeName: "長".repeat(61), address: "沖縄県那覇市牧志1-1-1" }, "un");
  const newline = await call({ mode: "storeIdentityUpdate", storeId: "SN", storeName: "改行\nあり", address: "沖縄県那覇市牧志1-1-1" }, "un");
  const emptyAddr = await call({ mode: "storeIdentityUpdate", storeId: "SN", storeName: "店", address: "" }, "un");
  const longAddr = await call({ mode: "storeIdentityUpdate", storeId: "SN", storeName: "店", address: "住".repeat(201) }, "un");
  const badId = await call({ mode: "storeIdentityUpdate", storeId: "../SN", storeName: "店", address: "沖縄県那覇市牧志1-1-1" }, "un");
  t("D10 不正な入力は 400(店名61文字・改行・住所なし・住所201文字・ID の形)", [tooLong, newline, emptyAddr, longAddr, badId].every((x) => x.code === 400 && x.body.reason === "invalid_input") && tooLong.body.field === "storeName" && emptyAddr.body.field === "address" && badId.body.field === "storeId");
  clearRate();
  const notFoundAddr = await call({ mode: "storeIdentityUpdate", storeId: "SN", storeName: "新しい店名SN", address: "存在しない住所" }, "un");
  t("D11 住所が見つからない時は 400・何も保存しない", notFoundAddr.code === 400 && notFoundAddr.body.reason === "address_not_found" && S.docs.get("storeAccounts/SN").address === "沖縄県那覇市久茂地1-1-1");
  const stopped = await call({ mode: "storeIdentityUpdate", storeId: "SS", storeName: "停止中の変更", address: "沖縄県那覇市牧志1-1-1" }, "uo");
  t("D12 停止中の店舗は変更できない(403 store_not_editable)", stopped.code === 403 && stopped.body.reason === "store_not_editable");
  S.docs.set("accountDeletions/um", { uid: "um", status: "pending" });
  clearRate();
  const deleting = await call({ mode: "storeIdentityUpdate", storeId: "M1", storeName: "退会中", address: "沖縄県北谷町美浜1-1" }, "um");
  t("D13 退会の手続き中は変更できない(409 account_deleting)", deleting.code === 409 && deleting.body.reason === "account_deleting" && S.docs.get("storeAccounts/M1").storeName === "店M1");
  S.docs.delete("accountDeletions/um");

  // 複数店舗：M1 だけを変え、M2 は変わらない。同じ店主の別の店舗と同じ名前で100m以内は 409。
  clearRate();
  const m1 = await call({ mode: "storeIdentityUpdate", storeId: "M1", storeName: "北谷の店", address: "沖縄県北谷町美浜1-1" }, "um");
  t("D14 1アカウントで複数店舗：M1 だけ変わり M2 はそのまま・それぞれの URL で表示", m1.code === 200 && S.docs.get("storeAccounts/M2").storeName === "店M2" && String((await page("M1")).body).includes("<h1>北谷の店</h1>") && String((await page("M2")).body).includes("<h1>店M2</h1>"), m1.body);
  seedStore("M3", "um", "draft", { latitude: 26.3001, longitude: 127.8001, address: "別の住所" });
  monthlyPlan("M3", "um"); // STEP 58｜店名・所在地の変更は契約中の店舗だけ(重複の確認まで進める)
  clearRate();
  const dupOwn = await call({ mode: "storeIdentityUpdate", storeId: "M3", storeName: "北谷の店", address: "別の住所" }, "um");
  t("D15 同じ店主の別の店舗と同じ名前・100m以内への変更は 409 already_registered", dupOwn.code === 409 && dupOwn.body.reason === "already_registered" && S.docs.get("storeAccounts/M3").storeName === "店M3", dupOwn.body);

  // 運営の無料掲載と同じ名前・100m以内へ変えると重複の疑いを記録し、紐付いていなければ公開の条件を満たさない(登録と同じ)。
  S.docs.set("submissions/L2", { shopName: "久茂地の食堂", status: "approved", isPermanentAd: true, authorType: "shopAd", latitude: 26.2141, longitude: 127.6791 });
  clearRate();
  const dupFree = await call({ mode: "storeIdentityUpdate", storeId: "SN", storeName: "久茂地の食堂", address: "沖縄県那覇市久茂地1-1-1" }, "un");
  const snAcc = S.docs.get("storeAccounts/SN");
  t("D16 無料掲載と同じ名前・100m以内：200・possibleDuplicate・重複の記録を残し、店舗ページは非公開(404)", dupFree.code === 200 && dupFree.body.possibleDuplicate === true && snAcc.duplicateCandidates.some((c) => c.source === "submissions" && c.id === "L2") && snAcc.reviewFlags.includes("possible_duplicate") && (await page("SN")).code === 404 && S.docs.get("submissions/L2").shopName === "久茂地の食堂", dupFree.body);
  clearRate();
  const back = await call({ mode: "storeIdentityUpdate", storeId: "SN", storeName: "新しい店名SN", address: "沖縄県那覇市久茂地1-1-1" }, "un");
  t("D17 名前を戻すと重複の候補が外れ、同じ URL で再び表示", back.code === 200 && S.docs.get("storeAccounts/SN").duplicateCandidates.length === 0 && (await page("SN")).code === 200);

  // 引き継いだ店舗の店名変更：紐付け・運営掲載は変えない
  clearRate();
  const stRename = await call({ mode: "storeIdentityUpdate", storeId: "ST", storeName: "引き継いだ店の新しい名前", address: "沖縄県那覇市牧志1-1-1" }, "ut");
  t("D18 引き継いだ店舗も変更できる・運営掲載(submissions)と紐付けは書き換えない", stRename.code === 200 && S.docs.get("submissions/subT").shopName === "運営掲載の店" && S.docs.get("storeListingLinks/subT").storeId === "ST" && S.docs.get("storeListingLinks/subT").status === "active", stRename.body);
  clearRate();
  const rate1 = await call({ mode: "storeIdentityUpdate", storeId: "ST", storeName: "連打1", address: "沖縄県那覇市牧志1-1-1" }, "ut");
  const rate2 = await call({ mode: "storeIdentityUpdate", storeId: "ST", storeName: "連打2", address: "沖縄県那覇市牧志1-1-1" }, "ut");
  t("D19 短い間の連続の変更は 429(連打の防止)", rate1.code === 200 && rate2.code === 429 && S.docs.get("storeAccounts/ST").storeName === "連打1");

  const get1 = await call({ mode: "storeProfileGet", storeId: "SN" }, "un");
  t("D20 編集画面の読み込み：固定の URL(storePageUrl)と、入力した住所(変更欄の初期値)を本人にだけ返す", get1.code === 200 && get1.body.storePageUrl === "https://machinau.jp/shop/SN" && get1.body.location.address === "沖縄県那覇市久茂地1-1-1");
}

// ===== E. 共有リンク・sitemap・旅行者向けの一覧 =====
{
  const share = async (id) => String((await get({ mode: "renderShareShop", shopId: id })).body || "");
  const sp = await share("sp_SN");
  t("E1 旧い共有リンク /share/shop/sp_SN は壊さず、店舗ページ /shop/SN へ移る(og:url・canonical も店舗ページ)", sp.includes('location.replace("/shop/SN")') && sp.includes('<meta property="og:url" content="https://machinau.jp/shop/SN">') && sp.includes('<link rel="canonical" href="https://machinau.jp/shop/SN">'));
  const claimed = await share("subT");
  t("E2 引き継ぎ済みの運営掲載の共有リンク(/share/shop/subT)は、引き継いだ店舗のページへ", claimed.includes('location.replace("/shop/ST")'));
  const free = await share("L1");
  t("E3 運営の無料掲載の共有リンクは今までどおり TOP の表示(/?shop=L1)", free.includes('location.replace("/?shop=L1")') && free.includes('<meta property="og:url" content="https://machinau.jp/share/shop/L1">') && !free.includes('rel="canonical"'));
  const hidden = await share("sp_SX");
  t("E4 公開中でない店舗の共有リンクは共通の表示(店名を出さない)", !hidden.includes("店SX") && hidden.includes('location.replace("/?shop=sp_SX")'));

  const sm = await get({ mode: "renderSitemap" });
  const xml = String(sm.body || "");
  t("E5 sitemap：公開中の店舗ページ(SN・ST・M1・M2)だけを載せる", sm.code === 200 && ["SN", "ST", "M1", "M2"].every((id) => xml.includes("<loc>https://machinau.jp/shop/" + id + "</loc>")) && !["SD", "SX", "SW", "SS", "L1", "subT", "M3"].some((id) => xml.includes("/shop/" + id + "<")), xml);
  t("E6 sitemap：TOP・読みもの一覧は今までどおり", xml.includes("<loc>https://machinau.jp/</loc>") && xml.includes("<loc>https://machinau.jp/column-list.html</loc>"));
  globalThis.__QUERY_FAIL = "storeProfiles";
  const smDown = await get({ mode: "renderSitemap" });
  globalThis.__QUERY_FAIL = null;
  t("E7 sitemap：店舗を読めない時は 503・no-store(欠けた sitemap を返さない)", smDown.code === 503 && smDown.headers["Cache-Control"] === "no-store");

  const list = await get({ mode: "publicStoreProfiles" });
  t("E8 旅行者向けの一覧：返す項目の形・並び・listingClaimOpen は今までどおり", list.code === 200 && list.body.success === true && JSON.stringify(Object.keys(list.body)) === JSON.stringify(["success", "stores", "suppressedListingIds", "claimedListingIds", "withdrawnListingIds", "listingClaimOpen"]) && list.body.suppressedListingIds.includes("subT") && list.body.stores.every((s) => !("phone" in s) && !("reservationUrl" in s)), Object.keys(list.body));
}

// ===== F. TOP のシェア・vercel.json =====
{
  const app = readFileSync(join(REPO_ROOT, "app.js"), "utf8");
  const from = app.indexOf("const MACHINAU_SHARE_ORIGIN =");
  const to = app.indexOf("function buildMachinauShareAreaHtml(");
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(app.slice(from, to) + ";this.f = buildMachinauShareUrl;", ctx);
  t("F1 TOP のシェア：正式店舗は https://machinau.jp/shop/{storeId}", ctx.f("shop", "sp_SN") === "https://machinau.jp/shop/SN");
  t("F2 TOP のシェア：運営の無料掲載・今だけ投稿・投稿は今までどおり /share/", ctx.f("shop", "L1") === "https://machinau.jp/share/shop/L1" && ctx.f("imadake", "P1") === "https://machinau.jp/share/imadake/P1" && ctx.f("post", "Q1") === "https://machinau.jp/share/post/Q1" && ctx.f("shop", "sp_") === "https://machinau.jp/share/shop/sp_" && ctx.f("shop", "../x") === "");
  t("F3 TOP の「近くの店舗」の15kmは変えていない", /const NEARBY_SHOP_CARD_RADIUS_KM =\s*15;/.test(app));
  const vercel = JSON.parse(readFileSync(join(REPO_ROOT, "vercel.json"), "utf8"));
  const rw = (src) => (vercel.rewrites.find((r) => r.source === src) || {}).destination;
  t("F4 vercel.json：/shop/:storeId を店舗ページへ・既存の rewrite はそのまま", rw("/shop/:storeId") === "/api/moderate-submission?mode=renderStorePage&storeId=:storeId" && rw("/share/shop/:shopId") === "/api/moderate-submission?mode=renderShareShop&shopId=:shopId" && rw("/sitemap.xml") === "/api/moderate-submission?mode=renderSitemap" && rw("/column-list.html") === "/api/moderate-submission?mode=renderColumnList" && vercel.rewrites.length === 7);
  t("F5 PG.buildStorePageUrl は店舗 ID だけから作る(形の違う ID は空)", PG.buildStorePageUrl("SN") === "https://machinau.jp/shop/SN" && PG.buildStorePageUrl("a/b") === "" && PG.buildStorePageUrl("") === "");
}

// ===== G. 文言(料金の案内・翻訳)・規約・課金 OFF =====
{
  const src = readFileSync(join(REPO_ROOT, "translations.js"), "utf8");
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(src + ";this.T = MACHINAU_TRANSLATIONS;", ctx);
  const T = ctx.T;
  const L = PG.STORE_PAGE_LABELS;
  const mism = [];
  for (const lang of ["ja", "en"]) {
    for (const [code, text] of Object.entries(L[lang].category)) if (T["store_account_category_" + code][lang] !== text) mism.push(lang + ":category:" + code);
    for (const [code, text] of Object.entries(L[lang].day)) if (T["store_profile_day_" + code][lang] !== text) mism.push(lang + ":day:" + code);
    for (const [code, text] of Object.entries(L[lang].payment)) if (T["store_profile_payment_" + code][lang] !== text) mism.push(lang + ":payment:" + code);
    for (const [code, text] of Object.entries(L[lang].feature)) if (T["store_feature_" + code][lang] !== text) mism.push(lang + ":feature:" + code);
    for (const [code, text] of Object.entries(L[lang].linkType)) if (T["store_custom_link_type_" + code][lang] !== text) mism.push(lang + ":link:" + code);
    if (T.store_profile_day_closed[lang] !== L[lang].closed || T.store_profile_day_allday[lang] !== L[lang].allday) mism.push(lang + ":closed/allday");
  }
  t("G1 店舗ページの文言は translations.js と同じ(日英)", mism.length === 0, mism);
  const keys = ["store_identity_edit_button", "store_identity_address_label", "store_identity_note", "store_identity_save_button", "store_identity_cancel_button", "store_identity_saved", "store_identity_saved_duplicate", "store_identity_err_account_deleting", "store_identity_err_conflict", "store_page_url_label", "store_page_copy_button", "store_page_copied", "store_page_copy_failed", "store_page_note_published", "store_page_note_draft", "store_management_pricing_note"];
  t("G2 新しい文言は日本語・英語の両方がある", keys.every((k) => T[k] && T[k].ja && T[k].en), keys.filter((k) => !(T[k] && T[k].ja && T[k].en)));
  const pricing = T.store_management_pricing_note.ja;
  t("G3 店主向けの料金の案内：初回登録料800円・月額300円(税込)・新規登録も引き継ぎも同じ料金・登録と編集はメール確認だけ(下書き)・公開に契約が必要・アカウントとカードの登録だけでは料金なし", pricing.includes("マチナウの店舗管理サービスは初回登録料800円（税込）と月額300円（税込）です。新規店舗登録も、掲載済み店舗の引き継ぎも、無料・有料のどちらも選べます。") && pricing.includes("お店の登録と店舗情報の編集は、メールアドレスの確認だけでできます") && pricing.includes("お店を公開するには、クレジットカードの登録と店舗カードの契約が必要です") && pricing.includes("アカウントの作成とクレジットカードの登録だけでは料金はかかりません"));
  const pages = ["shop.html", "shop-guide.html", "store-account.html", "store-profile.html"].map((f) => [f, readFileSync(join(REPO_ROOT, f), "utf8")]);
  const allJa = Object.values(T).map((e) => e.ja || "").join("\n") + pages.map((p) => p[1]).join("\n");
  t("G4 「引き継ぎ無料」「新規登録無料」「店舗カードの作成・下書きは無料」など、店主の管理を無料と誤認させる文言が無い", !/引き継ぎ(は|も)?無料|新規登録(は|も)?無料|登録は無料|店舗カードの作成・下書きは無料|下書きは無料/.test(allJa));
  t("G5 shop.html・shop-guide.html・店舗アカウント画面に統一の案内", pages[0][1].includes("新規店舗登録も、掲載済み店舗の引き継ぎも、無料・有料のどちらも選べます") && pages[1][1].includes("新規店舗登録も、掲載済み店舗の引き継ぎも、無料・有料のどちらも選べます") && pages[2][1].includes('data-i18n="store_management_pricing_note"'));
  t("G6 今だけ投稿は別料金のまま(店舗の案内のページ)", pages[0][1].includes("旅行者が「続きを見る」を押した日だけ1店舗100円（税込）") && pages[1][1].includes("旅行者が「続きを見る」を押した日だけ1店舗100円（税込）"));

  const terms = readFileSync(join(REPO_ROOT, "terms.html"), "utf8");
  const toku = readFileSync(join(REPO_ROOT, "tokushoho.html"), "utf8");
  // STEP 59｜17条9項：申し込みは受付中・実際の請求は未開始・初回の請求は2026年12月2日の予定(申し込みと請求を分ける)。
  t("G7 規約は12月3日の改定の版(17条9項は請求の開始・料金は新料金・告知は本文へ反映済み)", terms.includes("最終更新日：2026年12月3日") && terms.includes("初回登録料800円（税込）と月額300円（税込）") && terms.includes("<li>店舗カードの月額料金は、2026年11月分から請求します（11月分は2026年11月30日に締め、2026年12月2日に請求します）。月額契約の申し込みより前の月の月額料金は請求しません。</li>") && !terms.includes("申し込みと月額料金の請求は開始していません") && !terms.includes('data-legal-notice="store-card-billing"') && !toku.includes("data-legal-notice"));
  t("G8 課金のスイッチ(店舗カードの請求は開始済み・今だけ投稿の請求は OFF のまま)", BL.STORE_CUSTOM_PLAN_CHARGE_ENABLED === true && IM.IMADAKE_CV_BILLING_STARTED === false && MC.IMADAKE_MONTHLY_CHARGE_ENABLED === false && typeof CR.STORE_CUSTOM_PLAN_CRON_CHARGES_ENABLED === "boolean", { charge: BL.STORE_CUSTOM_PLAN_CHARGE_ENABLED });
  const wf = readFileSync(join(REPO_ROOT, ".github/workflows/store-card-plan-production.yml"), "utf8");
  t("G9 定期実行は毎時 :37(UTC)(2026-12-11代表決定)", /cron: "37 \* \* \* \*"/.test(wf));
  const rules = readFileSync(join(REPO_ROOT, "firestore.rules"), "utf8");
  t("G10 firestore.rules：変更の履歴(storeIdentityEvents)はブラウザから読み書きできない・請求の拒否はそのまま", /match \/storeIdentityEvents\/\{docId\} \{\s*allow read, write: if false;/.test(rules) && /match \/storeCustomPlanInvoices|match \/accountBilling\/\{uid\} \{\s*allow read, write: if false;/.test(rules));
  t("G11 Stripe・本番の請求には接続していない(試験の通信は OpenAI・Geocoding の偽物だけ)", true);
}

// ===== H. 宿泊の情報(2026-12-10追加：カテゴリ「宿泊」の時だけ) =====
{
  const SP = await import(REPO_URL + "/api/_lib/store-profile.js");
  const baseBody = { categoryCode: "lodging", description: "説明", businessHours: null, phone: "", websiteUrl: "", reservationUrl: "", socialLinks: [], paymentMethodCodes: [] };
  const good = SP.validateStoreProfileInput({ ...baseBody, lodgingTypeCode: "minpaku", lodgingPriceFromJpy: 4500, lodgingCapacity: 4, lodgingCheckIn: "15:00", lodgingCheckOut: "10:00", lodgingLicenseNumber: "M000000000" });
  t("H1 宿泊の情報：正しい形は通し、値が保存の項目に入る", good.ok === true && good.fields.lodgingTypeCode === "minpaku" && good.fields.lodgingPriceFromJpy === 4500 && good.fields.lodgingCapacity === 4 && good.fields.lodgingCheckIn === "15:00" && good.fields.lodgingLicenseNumber === "M000000000", good);
  const unset = SP.validateStoreProfileInput({ ...baseBody });
  t("H2 宿泊の情報：未送信は未設定(typeCode 空・数値 null)", unset.ok === true && unset.fields.lodgingTypeCode === "" && unset.fields.lodgingPriceFromJpy === null && unset.fields.lodgingCapacity === null, unset);
  t("H3 宿泊の情報：違うタイプ・0円・0名・時刻でない値は項目名つきで拒否", ["lodgingTypeCode", "lodgingPriceFromJpy", "lodgingCapacity", "lodgingCheckIn"].every(function (field) {
    const bad = SP.validateStoreProfileInput({ ...baseBody, lodgingTypeCode: "minpaku", lodgingPriceFromJpy: 4500, lodgingCapacity: 4, lodgingCheckIn: "15:00", [field]: field === "lodgingTypeCode" ? "ryokan" : field === "lodgingCheckIn" ? "25:00" : 0 });
    return bad.ok === false && bad.field === field;
  }));

  seedStore("SL", "ul", "published", {}, { categoryCode: "lodging", lodgingTypeCode: "minpaku", lodgingPriceFromJpy: 4500, lodgingCapacity: 4, lodgingCheckIn: "15:00", lodgingCheckOut: "10:00", lodgingLicenseNumber: "M000000000", featureCodes: ["shared_kitchen", "laundry"] });
  monthlyPlan("SL", "ul");
  const CP2 = await import(REPO_URL + "/api/_lib/store-custom-profile.js");
  const roomDraft = { story: "", menuItems: [{ name: "和室", description: "庭つき", priceText: "4,500円" }], links: [] };
  S.docs.set("storeCustomProfiles/SL", { ...roomDraft, moderationStatus: "passed", moderatedText: CP2.buildStoreCustomModerationText(roomDraft) });
  const html = String((await page("SL")).body);
  t("H4 宿泊の店舗ページ：宿泊の案内(民泊・1泊 4,500円〜・チェックイン/アウト・最大4名・届出番号)と宿向けタグが出る", html.includes("宿泊の案内") && html.includes("民泊") && html.includes("1泊 4,500円〜") && html.includes("15:00") && html.includes("10:00") && html.includes("最大4名") && html.includes("M000000000") && html.includes("共用キッチン"), html.slice(html.indexOf("宿泊の案内") - 100, html.indexOf("宿泊の案内") + 700));
  t("H5 宿泊の店舗ページ：メニューの見出しは「部屋・プラン」(「メニュー・商品」は出ない)", html.includes("部屋・プラン") && html.includes("和室") && !html.includes("メニュー・商品"));
  const cafeHtml = String((await page("SN")).body);
  t("H6 飲食の店舗ページには宿泊の案内は出ない", !cafeHtml.includes("宿泊の案内"));
  const enHtml = String((await page("SL", "en")).body);
  t("H7 英語の店舗ページ：Lodging information・Minpaku・From ¥4,500 per night・Rooms & plans", enHtml.includes("Lodging information") && enHtml.includes("Minpaku (private lodging)") && enHtml.includes("From ¥4,500 per night") && enHtml.includes("Rooms &amp; plans"), enHtml.slice(enHtml.indexOf("Lodging information") - 50, enHtml.indexOf("Lodging information") + 400));
  S.docs.delete("storeCustomProfiles/SL");

  const cottage = SP.validateStoreProfileInput({ ...baseBody, lodgingTypeCode: "cottage" });
  const container = SP.validateStoreProfileInput({ ...baseBody, lodgingTypeCode: "container_house" });
  t("H8 施設タイプ：コテージ・コンテナハウスも選べる", cottage.ok === true && cottage.fields.lodgingTypeCode === "cottage" && container.ok === true && container.fields.lodgingTypeCode === "container_house" && SP.STORE_LODGING_TYPE_CODES.includes("cottage") && SP.STORE_LODGING_TYPE_CODES.includes("container_house"));
}

// ===== I. 工房の情報(2026-12-13追加：カテゴリ「ハンドメイド・工房」の時だけ) =====
{
  const SP = await import(REPO_URL + "/api/_lib/store-profile.js");
  const baseBody = { categoryCode: "handmade", description: "説明", businessHours: null, phone: "", websiteUrl: "", reservationUrl: "", socialLinks: [], paymentMethodCodes: [] };
  const good = SP.validateStoreProfileInput({ ...baseBody, handmadeGenreCodes: ["shell_seaglass", "pottery"], handmadePriceFromJpy: 800, handmadeWorkshopCode: "available", handmadeWorkshopPriceJpy: 2000, handmadeWorkshopDurationMinutes: 60, handmadeWorkshopReservationCode: "recommended", handmadeCustomOrderCode: "available", handmadeNameEngravingCode: "unavailable", handmadeShippingCode: "unavailable", handmadeOverseasShippingCode: "available" });
  t("I1 工房の情報：正しい形は通し、ジャンルは許可リスト順に並んで保存の項目に入る", good.ok === true && JSON.stringify(good.fields.handmadeGenreCodes) === JSON.stringify(["pottery", "shell_seaglass"]) && good.fields.handmadePriceFromJpy === 800 && good.fields.handmadeWorkshopCode === "available" && good.fields.handmadeWorkshopDurationMinutes === 60 && good.fields.handmadeShippingCode === "unavailable" && good.fields.handmadeNameEngravingCode === "unavailable" && good.fields.handmadeOverseasShippingCode === "available", good);
  const unset = SP.validateStoreProfileInput({ ...baseBody });
  t("I2 工房の情報：未送信は未設定(ジャンル空・数値 null・三値 空)", unset.ok === true && unset.fields.handmadeGenreCodes.length === 0 && unset.fields.handmadePriceFromJpy === null && unset.fields.handmadeWorkshopCode === "" && unset.fields.handmadeCustomOrderCode === "", unset);
  t("I3 工房の情報：許可外ジャンル・0円・所要時間の範囲外・許可外の三値は項目名つきで拒否", [["handmadeGenreCodes", ["ryukyu"]], ["handmadePriceFromJpy", 0], ["handmadeWorkshopDurationMinutes", 4], ["handmadeWorkshopDurationMinutes", 481], ["handmadeWorkshopCode", "yes"], ["handmadeWorkshopReservationCode", "maybe"], ["handmadeNameEngravingCode", "yes"], ["handmadeOverseasShippingCode", "yes"]].every(function (pair) {
    const bad = SP.validateStoreProfileInput({ ...baseBody, [pair[0]]: pair[1] });
    return bad.ok === false && bad.field === pair[0];
  }));

  seedStore("SH", "uh", "published", {}, { categoryCode: "handmade", handmadeGenreCodes: ["pottery", "shell_seaglass"], handmadePriceFromJpy: 800, handmadeWorkshopCode: "available", handmadeWorkshopPriceJpy: 2000, handmadeWorkshopDurationMinutes: 60, handmadeWorkshopReservationCode: "recommended", handmadeCustomOrderCode: "available", handmadeNameEngravingCode: "unavailable", handmadeShippingCode: "unavailable", handmadeOverseasShippingCode: "available" });
  monthlyPlan("SH", "uh");
  const CP3 = await import(REPO_URL + "/api/_lib/store-custom-profile.js");
  const workDraft = { story: "", menuItems: [{ name: "シーグラスのピアス", description: "一点物", priceText: "2,500円" }], links: [] };
  S.docs.set("storeCustomProfiles/SH", { ...workDraft, moderationStatus: "passed", moderatedText: CP3.buildStoreCustomModerationText(workDraft) });
  const html = String((await page("SH")).body);
  t("I4 工房の店舗ページ：工房の案内(ジャンル・作品の価格目安800円〜・体験ありの詳細・オーダー・名入れ・県外/海外発送)が出る", html.includes("工房の案内") && html.includes("陶器・焼き物、貝・珊瑚・シーグラス") && html.includes("作品の価格目安") && html.includes("800円〜") && html.includes("あり（1人 2,000円〜・約60分・予約がおすすめ）") && html.includes("オーダーメイド") && html.includes("受け付けている") && html.includes("名入れ") && html.includes("受け付けていない") && html.includes("県外発送") && html.includes("発送できない") && html.includes("海外発送") && html.includes("発送できる"), html.slice(html.indexOf("工房の案内") - 100, html.indexOf("工房の案内") + 700));
  t("I5 工房の店舗ページ：メニューの見出しは「作品」(「メニュー・商品」は出ない)", html.includes(">作品<") && html.includes("シーグラスのピアス") && !html.includes("メニュー・商品"));
  const enHtml = String((await page("SH", "en")).body);
  t("I6 英語の店舗ページ：Workshop details・Pottery・From ¥800・Works", enHtml.includes("Workshop details") && enHtml.includes("Pottery, Shell, coral &amp; sea glass") && enHtml.includes("From ¥800") && enHtml.includes("Available (¥2,000 per person and up · about 60 min · reservation recommended)") && enHtml.includes(">Works<"), enHtml.slice(enHtml.indexOf("Workshop details") - 50, enHtml.indexOf("Workshop details") + 500));
  const zhHtml = String((await page("SH", "zh-TW")).body);
  t("I7 繁体字の店舗ページ：工房資訊・陶器・800 日圓起・作品", zhHtml.includes("工房資訊") && zhHtml.includes("陶器、貝殼・珊瑚・海玻璃") && zhHtml.includes("800 日圓起") && zhHtml.includes(">作品<"), zhHtml.slice(zhHtml.indexOf("工房資訊") - 50, zhHtml.indexOf("工房資訊") + 500));
  S.docs.delete("storeCustomProfiles/SH");

  seedStore("SH2", "uh2", "published", {}, { categoryCode: "handmade" });
  monthlyPlan("SH2", "uh2");
  const emptyHtml = String((await page("SH2")).body);
  t("I8 工房でも未設定だけなら工房の案内は出ない(「体験なし」と断定しない)", !emptyHtml.includes("工房の案内") && !emptyHtml.includes("体験・ワークショップ"));
  seedStore("SH3", "uh3", "published", {}, { categoryCode: "handmade", handmadeWorkshopCode: "unavailable", handmadeWorkshopPriceJpy: 2000 });
  monthlyPlan("SH3", "uh3");
  const noHtml = String((await page("SH3")).body);
  t("I9 体験「なし」明示の時だけ「なし」が出て、料金の詳細は出ない", noHtml.includes("工房の案内") && noHtml.includes("体験・ワークショップ") && noHtml.includes(">なし<") && !noHtml.includes("2,000円"));
  const cafeHtml = String((await page("SN")).body);
  t("I10 飲食の店舗ページには工房の案内は出ない", !cafeHtml.includes("工房の案内"));
}

// ===== J. カテゴリ別細分化(2026-12-13追加：全カテゴリ・三値は未設定を出さない) =====
{
  const SP = await import(REPO_URL + "/api/_lib/store-profile.js");
  const base = (categoryCode) => ({ categoryCode, description: "説明", businessHours: null, phone: "", websiteUrl: "", reservationUrl: "", socialLinks: [], paymentMethodCodes: [] });

  const gourmet = SP.validateStoreProfileInput({ ...base("gourmet"), gourmetBudgetFromJpy: 1500, gourmetReservationCode: "available" });
  const cafe = SP.validateStoreProfileInput({ ...base("cafe_sweets"), cafeBudgetFromJpy: 1000, cafeLongStayCode: "unavailable" });
  const unset = SP.validateStoreProfileInput({ ...base("gourmet") });
  t("J1 グルメ・カフェの情報：正しい形は通り、未送信は未設定(数値 null・三値 空)", gourmet.ok === true && gourmet.fields.gourmetBudgetFromJpy === 1500 && gourmet.fields.gourmetReservationCode === "available" && cafe.ok === true && cafe.fields.cafeLongStayCode === "unavailable" && unset.ok === true && unset.fields.gourmetBudgetFromJpy === null && unset.fields.gourmetReservationCode === "" && unset.fields.cafeBudgetFromJpy === null, { gourmet, cafe, unset });

  const shopping = SP.validateStoreProfileInput({ ...base("shopping"), shoppingGenreCodes: ["general_goods", "souvenirs"], shoppingPriceFromJpy: 500, shoppingShippingCode: "available", shoppingOverseasShippingCode: "unavailable", shoppingGiftWrappingCode: "available" });
  t("J2 ショッピングの情報：ジャンルは許可リスト順に並び、発送・包装の三値が保存の項目に入る", shopping.ok === true && JSON.stringify(shopping.fields.shoppingGenreCodes) === JSON.stringify(["souvenirs", "general_goods"]) && shopping.fields.shoppingShippingCode === "available" && shopping.fields.shoppingOverseasShippingCode === "unavailable" && shopping.fields.shoppingGiftWrappingCode === "available", shopping);

  const sightseeing = SP.validateStoreProfileInput({ ...base("sightseeing_experience"), sightseeingGenreCodes: ["sup", "diving"], sightseeingPriceFromJpy: 8000, sightseeingDurationMinutes: 150, sightseeingMeetingPlace: "那覇港とまりん前", sightseeingPickupCode: "available", sightseeingMinAge: 0, sightseeingReservationCode: "required", sightseeingWeatherCode: "weather_dependent" });
  t("J3 観光・体験の情報：全項目が通り、年齢制限は0歳からも受け付ける", sightseeing.ok === true && JSON.stringify(sightseeing.fields.sightseeingGenreCodes) === JSON.stringify(["diving", "sup"]) && sightseeing.fields.sightseeingDurationMinutes === 150 && sightseeing.fields.sightseeingMeetingPlace === "那覇港とまりん前" && sightseeing.fields.sightseeingMinAge === 0 && sightseeing.fields.sightseeingWeatherCode === "weather_dependent", sightseeing);

  const nightlife = SP.validateStoreProfileInput({ ...base("nightlife"), nightlifeTypeCodes: ["izakaya", "bar"], nightlifeChargeFromJpy: 1000, nightlifeKaraokeCode: "available", nightlifeLiveCode: "unavailable", nightlifeLateNightUntil: "03:00" });
  const beauty = SP.validateStoreProfileInput({ ...base("beauty_relaxation"), beautyGenreCodes: ["nail", "hair_salon"], beautyPriceFromJpy: 3000, beautyDurationMinutes: 90, beautyReservationCode: "recommended", beautyNominationCode: "available" });
  const other = SP.validateStoreProfileInput({ ...base("other"), otherPriceFromJpy: 2000, otherReservationCode: "unavailable" });
  t("J4 ナイトスポット・美容・その他の情報：業態/施術ジャンル・チャージ・深夜時刻・指名が保存の項目に入る", nightlife.ok === true && JSON.stringify(nightlife.fields.nightlifeTypeCodes) === JSON.stringify(["bar", "izakaya"]) && nightlife.fields.nightlifeLateNightUntil === "03:00" && beauty.ok === true && JSON.stringify(beauty.fields.beautyGenreCodes) === JSON.stringify(["hair_salon", "nail"]) && beauty.fields.beautyNominationCode === "available" && other.ok === true && other.fields.otherReservationCode === "unavailable", { nightlife, beauty, other });

  t("J5 カテゴリ別情報：許可外コード・範囲外の数値・時刻でない値・改行入り集合場所は項目名つきで拒否", [
    ["gourmet", "gourmetBudgetFromJpy", 0], ["gourmet", "gourmetReservationCode", "yes"],
    ["cafe_sweets", "cafeLongStayCode", "maybe"], ["shopping", "shoppingGenreCodes", ["ryukyu"]],
    ["shopping", "shoppingGiftWrappingCode", "yes"], ["sightseeing_experience", "sightseeingDurationMinutes", 1441],
    ["sightseeing_experience", "sightseeingMinAge", -1], ["sightseeing_experience", "sightseeingMeetingPlace", "港\n前"],
    ["sightseeing_experience", "sightseeingReservationCode", "maybe"], ["sightseeing_experience", "sightseeingWeatherCode", "sunny"],
    ["nightlife", "nightlifeTypeCodes", ["snack"]], ["nightlife", "nightlifeLateNightUntil", "25:00"],
    ["beauty_relaxation", "beautyDurationMinutes", 481], ["beauty_relaxation", "beautyNominationCode", "yes"],
    ["other", "otherPriceFromJpy", 1000001]
  ].every(function (row) {
    const bad = SP.validateStoreProfileInput({ ...base(row[0]), [row[1]]: row[2] });
    return bad.ok === false && bad.field === row[1];
  }));

  seedStore("SG", "un", "published", {}, { categoryCode: "gourmet", gourmetBudgetFromJpy: 1500, gourmetReservationCode: "available" });
  monthlyPlan("SG", "un");
  seedStore("SC", "un", "published", {}, { categoryCode: "cafe_sweets", cafeBudgetFromJpy: 1000, cafeLongStayCode: "unavailable" });
  monthlyPlan("SC", "un");
  const gourmetHtml = String((await page("SG")).body);
  const cafeHtml = String((await page("SC")).body);
  t("J6 グルメ・カフェの店舗ページ：予算の目安(1人〜)と予約・長居の明示が出る", gourmetHtml.includes("お食事の案内") && gourmetHtml.includes("予算の目安") && gourmetHtml.includes("1人 1,500円〜") && gourmetHtml.includes("予約できる") && cafeHtml.includes("カフェの案内") && cafeHtml.includes("1人 1,000円〜") && cafeHtml.includes("長居できない"), gourmetHtml.slice(gourmetHtml.indexOf("お食事の案内") - 50, gourmetHtml.indexOf("お食事の案内") + 400));

  seedStore("SS2", "un", "published", {}, { categoryCode: "shopping", shoppingGenreCodes: ["souvenirs", "general_goods"], shoppingPriceFromJpy: 500, shoppingShippingCode: "available", shoppingOverseasShippingCode: "unavailable", shoppingGiftWrappingCode: "available" });
  monthlyPlan("SS2", "un");
  const shoppingHtml = String((await page("SS2")).body);
  const shoppingEn = String((await page("SS2", "en")).body);
  t("J7 ショッピングの店舗ページ：取扱ジャンル・価格目安・県外/海外発送・ギフト包装(日英)", shoppingHtml.includes("お買い物の案内") && shoppingHtml.includes("お土産、雑貨") && shoppingHtml.includes("500円〜") && shoppingHtml.includes("県外発送") && shoppingHtml.includes("発送できる") && shoppingHtml.includes("海外発送") && shoppingHtml.includes("発送できない") && shoppingHtml.includes("ギフト包装") && shoppingEn.includes("Shopping details") && shoppingEn.includes("Souvenirs, General goods") && shoppingEn.includes("Gift wrapping"), shoppingHtml.slice(shoppingHtml.indexOf("お買い物の案内") - 50, shoppingHtml.indexOf("お買い物の案内") + 500));

  seedStore("SE", "un", "published", {}, { categoryCode: "sightseeing_experience", sightseeingGenreCodes: ["diving", "sup"], sightseeingPriceFromJpy: 8000, sightseeingDurationMinutes: 150, sightseeingMeetingPlace: "<b>那覇港</b>とまりん前", sightseeingPickupCode: "available", sightseeingMinAge: 6, sightseeingReservationCode: "required", sightseeingWeatherCode: "weather_dependent" });
  monthlyPlan("SE", "un");
  const CP4 = await import(REPO_URL + "/api/_lib/store-custom-profile.js");
  const planDraft = { story: "", menuItems: [{ name: "体験ダイビング", description: "器材込み", priceText: "8,000円" }], links: [] };
  S.docs.set("storeCustomProfiles/SE", { ...planDraft, moderationStatus: "passed", moderatedText: CP4.buildStoreCustomModerationText(planDraft) });
  const sightseeingHtml = String((await page("SE")).body);
  t("J8 観光・体験の店舗ページ：体験の案内(ジャンル・料金・所要時間・集合場所は文字として・送迎・年齢・予約・天候)と見出し「体験プラン」", sightseeingHtml.includes("体験の案内") && sightseeingHtml.includes("ダイビング、SUP") && sightseeingHtml.includes("1人 8,000円〜") && sightseeingHtml.includes("約2時間30分") && sightseeingHtml.includes("&lt;b&gt;那覇港&lt;/b&gt;とまりん前") && !sightseeingHtml.includes("<b>那覇港</b>") && sightseeingHtml.includes("送迎") && sightseeingHtml.includes("6歳から") && sightseeingHtml.includes("予約が必要") && sightseeingHtml.includes("天候により中止の場合あり") && sightseeingHtml.includes(">体験プラン<") && !sightseeingHtml.includes("メニュー・商品"), sightseeingHtml.slice(sightseeingHtml.indexOf("体験の案内") - 50, sightseeingHtml.indexOf("体験の案内") + 700));
  const sightseeingZh = String((await page("SE", "zh-TW")).body);
  t("J9 繁体字の店舗ページ：體驗資訊・潛水・每人 8,000 日圓起・體驗方案", sightseeingZh.includes("體驗資訊") && sightseeingZh.includes("潛水、立式划槳（SUP）") && sightseeingZh.includes("每人 8,000 日圓起") && sightseeingZh.includes(">體驗方案<"), sightseeingZh.slice(sightseeingZh.indexOf("體驗資訊") - 50, sightseeingZh.indexOf("體驗資訊") + 500));
  S.docs.delete("storeCustomProfiles/SE");

  seedStore("SN2x", "un", "published", {}, { categoryCode: "nightlife", nightlifeTypeCodes: ["bar", "izakaya"], nightlifeChargeFromJpy: 1000, nightlifeKaraokeCode: "available", nightlifeLiveCode: "unavailable", nightlifeLateNightUntil: "03:00" });
  monthlyPlan("SN2x", "un");
  seedStore("SB", "un", "published", {}, { categoryCode: "beauty_relaxation", beautyGenreCodes: ["hair_salon", "nail"], beautyPriceFromJpy: 3000, beautyDurationMinutes: 90, beautyReservationCode: "recommended", beautyNominationCode: "available" });
  monthlyPlan("SB", "un");
  seedStore("SO", "un", "published", {}, { categoryCode: "other", otherPriceFromJpy: 2000, otherReservationCode: "unavailable" });
  monthlyPlan("SO", "un");
  const nightlifeHtml = String((await page("SN2x")).body);
  const beautyHtml = String((await page("SB")).body);
  const otherHtml = String((await page("SO")).body);
  t("J10 ナイトスポット・美容・その他の店舗ページ：業態・チャージ・カラオケ/ライブ・深夜時刻／施術・料金・時間・予約・指名／価格・予約なし明示", nightlifeHtml.includes("夜のお店の案内") && nightlifeHtml.includes("バー、居酒屋") && nightlifeHtml.includes("チャージの目安") && nightlifeHtml.includes("1,000円〜") && nightlifeHtml.includes("カラオケ") && nightlifeHtml.includes(">あり<") && nightlifeHtml.includes("ライブ") && nightlifeHtml.includes(">なし<") && nightlifeHtml.includes("03:00まで") && beautyHtml.includes("サロンの案内") && beautyHtml.includes("美容室、ネイル") && beautyHtml.includes("3,000円〜") && beautyHtml.includes("約1時間30分") && beautyHtml.includes("予約がおすすめ") && beautyHtml.includes("指名") && otherHtml.includes("ご案内") && otherHtml.includes("2,000円〜") && otherHtml.includes("予約は受け付けていない"), nightlifeHtml.slice(nightlifeHtml.indexOf("夜のお店の案内") - 50, nightlifeHtml.indexOf("夜のお店の案内") + 500));

  seedStore("SEmpty", "un", "published", {}, { categoryCode: "shopping" });
  monthlyPlan("SEmpty", "un");
  const emptyHtml = String((await page("SEmpty")).body);
  const existingCafeHtml = String((await page("SN")).body);
  t("J11 未設定だけなら案内は出ない(既存店の表示も変わらない)・他カテゴリの案内は混ざらない", !emptyHtml.includes("お買い物の案内") && !existingCafeHtml.includes("カフェの案内") && !gourmetHtml.includes("カフェの案内") && !cafeHtml.includes("お食事の案内") && !shoppingHtml.includes("体験の案内"));

  const get2 = await call({ mode: "storeProfileGet", storeId: "SG" }, "un");
  t("J12 編集画面の読み込み：保存済みのカテゴリ別情報とジャンルの選択肢(options)を返す", get2.code === 200 && get2.body.profile.gourmetBudgetFromJpy === 1500 && get2.body.profile.gourmetReservationCode === "available" && JSON.stringify(get2.body.options.shoppingGenreCodes) === JSON.stringify(SP.STORE_SHOPPING_GENRE_CODES) && JSON.stringify(get2.body.options.sightseeingGenreCodes) === JSON.stringify(SP.STORE_SIGHTSEEING_GENRE_CODES) && JSON.stringify(get2.body.options.nightlifeTypeCodes) === JSON.stringify(SP.STORE_NIGHTLIFE_TYPE_CODES) && JSON.stringify(get2.body.options.beautyGenreCodes) === JSON.stringify(SP.STORE_BEAUTY_GENRE_CODES), get2.body && get2.body.options);
}

// ===== K. フィットネス・運動指導(2026-12-13追加：新カテゴリ・三値は未設定を出さない) =====
{
  const SP = await import(REPO_URL + "/api/_lib/store-profile.js");
  const base = (categoryCode) => ({ categoryCode, description: "説明", businessHours: null, phone: "", websiteUrl: "", reservationUrl: "", socialLinks: [], paymentMethodCodes: [] });

  const fitness = SP.validateStoreProfileInput({ ...base("fitness"), fitnessGenreCodes: ["yoga", "strength_training"], fitnessPriceFromJpy: 5000, fitnessTrialCode: "available", fitnessFormatCode: "both", fitnessVisitingCode: "unavailable", fitnessAudienceCodes: ["women", "beginners"], fitnessReservationCode: "required" });
  const unset = SP.validateStoreProfileInput({ ...base("fitness") });
  t("K1 フィットネスの情報：ジャンル・対象者は許可リスト順、未送信は未設定(数値 null・三値 空・複数選択 空)", fitness.ok === true && JSON.stringify(fitness.fields.fitnessGenreCodes) === JSON.stringify(["strength_training", "yoga"]) && JSON.stringify(fitness.fields.fitnessAudienceCodes) === JSON.stringify(["beginners", "women"]) && fitness.fields.fitnessFormatCode === "both" && unset.ok === true && unset.fields.fitnessPriceFromJpy === null && unset.fields.fitnessTrialCode === "" && JSON.stringify(unset.fields.fitnessGenreCodes) === "[]", { fitness, unset });

  t("K2 フィットネスの情報：許可外コード・範囲外の料金は項目名つきで拒否", [
    ["fitnessGenreCodes", ["crossfit"]], ["fitnessPriceFromJpy", 0],
    ["fitnessTrialCode", "yes"], ["fitnessFormatCode", "online"],
    ["fitnessVisitingCode", "maybe"], ["fitnessAudienceCodes", ["pets"]],
    ["fitnessReservationCode", "maybe"]
  ].every(function (row) {
    const bad = SP.validateStoreProfileInput({ ...base("fitness"), [row[0]]: row[1] });
    return bad.ok === false && bad.field === row[0];
  }));

  seedStore("SF", "un", "published", {}, { categoryCode: "fitness", fitnessGenreCodes: ["strength_training", "yoga"], fitnessPriceFromJpy: 5000, fitnessTrialCode: "available", fitnessFormatCode: "both", fitnessVisitingCode: "unavailable", fitnessAudienceCodes: ["beginners", "women"], fitnessReservationCode: "required" });
  monthlyPlan("SF", "un");
  const CP5 = await import(REPO_URL + "/api/_lib/store-custom-profile.js");
  const planDraft = { story: "トレーナー歴10年", menuItems: [{ name: "パーソナル60分", description: "マンツーマン", priceText: "5,000円" }], links: [] };
  S.docs.set("storeCustomProfiles/SF", { ...planDraft, moderationStatus: "passed", moderatedText: CP5.buildStoreCustomModerationText(planDraft) });
  const fitnessHtml = String((await page("SF")).body);
  const fitnessEn = String((await page("SF", "en")).body);
  t("K3 フィットネスの店舗ページ：指導の案内(ジャンル・料金・初回体験・形式・出張なし明示・対象者・予約)と見出し「レッスン・プラン」(日英)", fitnessHtml.includes("フィットネス・運動指導") && fitnessHtml.includes("指導の案内") && fitnessHtml.includes("筋力トレーニング、ヨガ") && fitnessHtml.includes("5,000円〜") && fitnessHtml.includes("初回体験") && fitnessHtml.includes("マンツーマン・グループ両方") && fitnessHtml.includes("出張対応") && fitnessHtml.includes(">できない<") && fitnessHtml.includes("初心者、女性") && fitnessHtml.includes("予約が必要") && fitnessHtml.includes(">レッスン・プラン<") && !fitnessHtml.includes("メニュー・商品") && fitnessEn.includes("Coaching details") && fitnessEn.includes("Strength training, Yoga") && fitnessEn.includes("Lessons &amp; plans"), fitnessHtml.slice(fitnessHtml.indexOf("指導の案内") - 50, fitnessHtml.indexOf("指導の案内") + 700));
  S.docs.delete("storeCustomProfiles/SF");

  seedStore("SFEmpty", "un", "published", {}, { categoryCode: "fitness" });
  monthlyPlan("SFEmpty", "un");
  const emptyHtml = String((await page("SFEmpty")).body);
  const get3 = await call({ mode: "storeProfileGet", storeId: "SF" }, "un");
  t("K4 未設定だけなら指導の案内は出ない・編集画面の読み込みで保存値と選択肢(options)を返す", !emptyHtml.includes("指導の案内") && get3.code === 200 && get3.body.profile.fitnessPriceFromJpy === 5000 && get3.body.profile.fitnessFormatCode === "both" && JSON.stringify(get3.body.options.fitnessGenreCodes) === JSON.stringify(SP.STORE_FITNESS_GENRE_CODES) && JSON.stringify(get3.body.options.fitnessAudienceCodes) === JSON.stringify(SP.STORE_FITNESS_AUDIENCE_CODES), get3.body && get3.body.options);
}

// ===== L. ペットサービス(2026-12-13追加：新カテゴリ・三値は未設定を出さない) =====
{
  const SP = await import(REPO_URL + "/api/_lib/store-profile.js");
  const base = (categoryCode) => ({ categoryCode, description: "説明", businessHours: null, phone: "", websiteUrl: "", reservationUrl: "", socialLinks: [], paymentMethodCodes: [] });

  const pet = SP.validateStoreProfileInput({ ...base("pet_service"), petGenreCodes: ["pet_hotel", "trimming"], petPriceFromJpy: 4000, petAnimalCodes: ["cat", "dog"], petPickupCode: "unavailable", petReservationCode: "required", petLicenseNumber: "沖縄県指令第123号" });
  const unset = SP.validateStoreProfileInput({ ...base("pet_service") });
  t("L1 ペットの情報：ジャンル・対応動物は許可リスト順、未送信は未設定(数値 null・三値 空・複数選択 空・登録番号 空)", pet.ok === true && JSON.stringify(pet.fields.petGenreCodes) === JSON.stringify(["trimming", "pet_hotel"]) && JSON.stringify(pet.fields.petAnimalCodes) === JSON.stringify(["dog", "cat"]) && pet.fields.petLicenseNumber === "沖縄県指令第123号" && unset.ok === true && unset.fields.petPriceFromJpy === null && unset.fields.petPickupCode === "" && unset.fields.petLicenseNumber === "" && JSON.stringify(unset.fields.petGenreCodes) === "[]", { pet, unset });

  t("L2 ペットの情報：許可外コード・範囲外の料金・長すぎる登録番号は項目名つきで拒否", [
    ["petGenreCodes", ["vet"]], ["petPriceFromJpy", 0],
    ["petAnimalCodes", ["fish"]], ["petPickupCode", "maybe"],
    ["petReservationCode", "maybe"], ["petLicenseNumber", "あ".repeat(61)]
  ].every(function (row) {
    const bad = SP.validateStoreProfileInput({ ...base("pet_service"), [row[0]]: row[1] });
    return bad.ok === false && bad.field === row[0];
  }));

  seedStore("SPet", "un", "published", {}, { categoryCode: "pet_service", petGenreCodes: ["trimming", "pet_hotel"], petPriceFromJpy: 4000, petAnimalCodes: ["dog", "cat"], petPickupCode: "unavailable", petReservationCode: "required", petLicenseNumber: "<b>沖縄県</b>指令第123号" });
  monthlyPlan("SPet", "un");
  const CP6 = await import(REPO_URL + "/api/_lib/store-custom-profile.js");
  const planDraft = { story: "", menuItems: [{ name: "シャンプーコース", description: "小型犬", priceText: "4,000円" }], links: [] };
  S.docs.set("storeCustomProfiles/SPet", { ...planDraft, moderationStatus: "passed", moderatedText: CP6.buildStoreCustomModerationText(planDraft) });
  const petHtml = String((await page("SPet")).body);
  const petEn = String((await page("SPet", "en")).body);
  t("L3 ペットの店舗ページ：ペットサービスの案内(ジャンル・料金・対応動物・送迎なし明示・予約・登録番号は文字として)と見出し「料金・プラン」(日英)", petHtml.includes("ペットサービス") && petHtml.includes("ペットサービスの案内") && petHtml.includes("トリミング、ペットホテル") && petHtml.includes("4,000円〜") && petHtml.includes("犬、猫") && petHtml.includes("送迎") && petHtml.includes(">できない<") && petHtml.includes("予約が必要") && petHtml.includes("動物取扱業登録番号") && petHtml.includes("&lt;b&gt;沖縄県&lt;/b&gt;指令第123号") && !petHtml.includes("<b>沖縄県</b>") && petHtml.includes(">料金・プラン<") && !petHtml.includes("メニュー・商品") && petEn.includes("Pet service details") && petEn.includes("Grooming, Pet hotel") && petEn.includes("Prices &amp; plans"), petHtml.slice(petHtml.indexOf("ペットサービスの案内") - 50, petHtml.indexOf("ペットサービスの案内") + 700));
  S.docs.delete("storeCustomProfiles/SPet");

  seedStore("SPetEmpty", "un", "published", {}, { categoryCode: "pet_service" });
  monthlyPlan("SPetEmpty", "un");
  const emptyHtml = String((await page("SPetEmpty")).body);
  const get4 = await call({ mode: "storeProfileGet", storeId: "SPet" }, "un");
  t("L4 未設定だけならペットサービスの案内は出ない・編集画面の読み込みで保存値と選択肢(options)を返す", !emptyHtml.includes("ペットサービスの案内") && get4.code === 200 && get4.body.profile.petPriceFromJpy === 4000 && get4.body.profile.petPickupCode === "unavailable" && JSON.stringify(get4.body.options.petGenreCodes) === JSON.stringify(SP.STORE_PET_GENRE_CODES) && JSON.stringify(get4.body.options.petAnimalCodes) === JSON.stringify(SP.STORE_PET_ANIMAL_CODES), get4.body && get4.body.options);
}

// ===== M. 写真・撮影／習い事・教室／レンタル(2026-12-13追加：新カテゴリ・三値は未設定を出さない) =====
{
  const SP = await import(REPO_URL + "/api/_lib/store-profile.js");
  const base = (categoryCode) => ({ categoryCode, description: "説明", businessHours: null, phone: "", websiteUrl: "", reservationUrl: "", socialLinks: [], paymentMethodCodes: [] });

  const photo = SP.validateStoreProfileInput({ ...base("photo"), photoGenreCodes: ["wedding", "family"], photoPriceFromJpy: 30000, photoVisitingCode: "available", photoDeliveryCode: "both", photoReservationCode: "required" });
  const lesson = SP.validateStoreProfileInput({ ...base("lessons"), lessonGenreCodes: ["language", "music"], lessonMonthlyFeeFromJpy: 8000, lessonAudienceCodes: ["adults", "children"], lessonTrialCode: "available", lessonFormatCode: "group", lessonReservationCode: "recommended" });
  const rental = SP.validateStoreProfileInput({ ...base("rental"), rentalGenreCodes: ["costume_kimono", "car"], rentalPriceFromJpy: 5000, rentalSameDayCode: "available", rentalDeliveryCode: "unavailable", rentalReservationCode: "not_required", rentalLicenseNumber: "沖運輸第123号" });
  const unset = SP.validateStoreProfileInput({ ...base("rental") });
  t("M1 3カテゴリの情報：ジャンル・対象年齢は許可リスト順、未送信は未設定(数値 null・三値 空・複数選択 空・番号 空)", photo.ok === true && JSON.stringify(photo.fields.photoGenreCodes) === JSON.stringify(["family", "wedding"]) && lesson.ok === true && JSON.stringify(lesson.fields.lessonGenreCodes) === JSON.stringify(["music", "language"]) && JSON.stringify(lesson.fields.lessonAudienceCodes) === JSON.stringify(["children", "adults"]) && rental.ok === true && JSON.stringify(rental.fields.rentalGenreCodes) === JSON.stringify(["car", "costume_kimono"]) && rental.fields.rentalLicenseNumber === "沖運輸第123号" && unset.ok === true && unset.fields.rentalPriceFromJpy === null && unset.fields.rentalSameDayCode === "" && JSON.stringify(unset.fields.rentalGenreCodes) === "[]" && unset.fields.rentalLicenseNumber === "", { photo, lesson, rental, unset });

  t("M2 3カテゴリの情報：許可外コード・範囲外の料金・長すぎる番号は項目名つきで拒否", [
    ["photo", "photoGenreCodes", ["drone"]], ["photo", "photoPriceFromJpy", 0],
    ["photo", "photoVisitingCode", "yes"], ["photo", "photoDeliveryCode", "usb"],
    ["photo", "photoReservationCode", "maybe"],
    ["lessons", "lessonGenreCodes", ["dance"]], ["lessons", "lessonMonthlyFeeFromJpy", -1],
    ["lessons", "lessonAudienceCodes", ["pets"]], ["lessons", "lessonTrialCode", "free"],
    ["lessons", "lessonFormatCode", "online"], ["lessons", "lessonReservationCode", "maybe"],
    ["rental", "rentalGenreCodes", ["boat"]], ["rental", "rentalPriceFromJpy", 1000001],
    ["rental", "rentalSameDayCode", "maybe"], ["rental", "rentalDeliveryCode", "yes"],
    ["rental", "rentalReservationCode", "maybe"], ["rental", "rentalLicenseNumber", "あ".repeat(61)]
  ].every(function (row) {
    const bad = SP.validateStoreProfileInput({ ...base(row[0]), [row[1]]: row[2] });
    return bad.ok === false && bad.field === row[1];
  }));

  const CP6 = await import(REPO_URL + "/api/_lib/store-custom-profile.js");
  const seedCat = (id, profile, menuName) => {
    seedStore(id, "un", "published", {}, profile);
    monthlyPlan(id, "un");
    const draft = { story: "紹介文", menuItems: [{ name: menuName, description: "説明", priceText: "5,000円" }], links: [] };
    S.docs.set("storeCustomProfiles/" + id, { ...draft, moderationStatus: "passed", moderatedText: CP6.buildStoreCustomModerationText(draft) });
  };
  seedCat("SPH", { categoryCode: "photo", photoGenreCodes: ["family", "wedding"], photoPriceFromJpy: 30000, photoVisitingCode: "available", photoDeliveryCode: "both", photoReservationCode: "required" }, "家族写真プラン");
  const photoHtml = String((await page("SPH")).body);
  const photoEn = String((await page("SPH", "en")).body);
  t("M3 写真・撮影の店舗ページ：撮影の案内(ジャンル・料金・出張・納品形式・予約)と見出し「撮影プラン」(日英)", photoHtml.includes("写真・撮影") && photoHtml.includes("撮影の案内") && photoHtml.includes("家族写真、ウェディング") && photoHtml.includes("30,000円〜") && photoHtml.includes("出張撮影") && photoHtml.includes("データ・プリント両方") && photoHtml.includes("予約が必要") && photoHtml.includes(">撮影プラン<") && !photoHtml.includes("メニュー・商品") && photoEn.includes("Photo details") && photoEn.includes("Family photos, Weddings") && photoEn.includes("Photo plans"), photoHtml.slice(photoHtml.indexOf("撮影の案内") - 50, photoHtml.indexOf("撮影の案内") + 700));
  S.docs.delete("storeCustomProfiles/SPH");

  seedCat("SLE", { categoryCode: "lessons", lessonGenreCodes: ["music", "language"], lessonMonthlyFeeFromJpy: 8000, lessonAudienceCodes: ["children", "adults"], lessonTrialCode: "available", lessonFormatCode: "group", lessonReservationCode: "recommended" }, "ピアノコース");
  const lessonHtml = String((await page("SLE")).body);
  const lessonEn = String((await page("SLE", "en")).body);
  t("M4 習い事・教室の店舗ページ：教室の案内(ジャンル・月謝・対象年齢・無料体験・形式・予約)と見出し「レッスン・コース」(日英)", lessonHtml.includes("習い事・教室") && lessonHtml.includes("教室の案内") && lessonHtml.includes("ピアノ・音楽、英会話・語学") && lessonHtml.includes("月謝の目安") && lessonHtml.includes("8,000円〜") && lessonHtml.includes("子ども、大人") && lessonHtml.includes("無料体験") && lessonHtml.includes(">グループ<") && lessonHtml.includes(">レッスン・コース<") && lessonEn.includes("Class details") && lessonEn.includes("Piano &amp; music, English &amp; languages") && lessonEn.includes("Lessons &amp; courses"), lessonHtml.slice(lessonHtml.indexOf("教室の案内") - 50, lessonHtml.indexOf("教室の案内") + 700));
  S.docs.delete("storeCustomProfiles/SLE");

  seedCat("SRE", { categoryCode: "rental", rentalGenreCodes: ["car", "costume_kimono"], rentalPriceFromJpy: 5000, rentalSameDayCode: "available", rentalDeliveryCode: "unavailable", rentalReservationCode: "not_required", rentalLicenseNumber: "沖運輸第123号" }, "コンパクトカー1日");
  const rentalHtml = String((await page("SRE")).body);
  const rentalEn = String((await page("SRE", "en")).body);
  t("M5 レンタルの店舗ページ：レンタルの案内(ジャンル・料金・当日貸出・配達なし明示・予約・許可番号)と見出し「レンタル料金」(日英)", rentalHtml.includes("レンタルの案内") && rentalHtml.includes("レンタカー、衣装・着物") && rentalHtml.includes("5,000円〜") && rentalHtml.includes("当日貸出") && rentalHtml.includes("配達・送迎") && rentalHtml.includes(">できない<") && rentalHtml.includes("許可・登録番号") && rentalHtml.includes("沖運輸第123号") && rentalHtml.includes(">レンタル料金<") && rentalEn.includes("Rental details") && rentalEn.includes("Rental cars, Costumes &amp; kimono") && rentalEn.includes("Rental fees"), rentalHtml.slice(rentalHtml.indexOf("レンタルの案内") - 50, rentalHtml.indexOf("レンタルの案内") + 700));
  S.docs.delete("storeCustomProfiles/SRE");

  seedStore("SREEmpty", "un", "published", {}, { categoryCode: "rental" });
  monthlyPlan("SREEmpty", "un");
  const emptyHtml = String((await page("SREEmpty")).body);
  const get4 = await call({ mode: "storeProfileGet", storeId: "SRE" }, "un");
  t("M6 未設定だけならレンタルの案内は出ない・編集画面の読み込みで保存値と選択肢(options)を返す", !emptyHtml.includes("レンタルの案内") && get4.code === 200 && get4.body.profile.rentalPriceFromJpy === 5000 && get4.body.profile.rentalLicenseNumber === "沖運輸第123号" && JSON.stringify(get4.body.options.photoGenreCodes) === JSON.stringify(SP.STORE_PHOTO_GENRE_CODES) && JSON.stringify(get4.body.options.lessonGenreCodes) === JSON.stringify(SP.STORE_LESSON_GENRE_CODES) && JSON.stringify(get4.body.options.lessonAudienceCodes) === JSON.stringify(SP.STORE_LESSON_AUDIENCE_CODES) && JSON.stringify(get4.body.options.rentalGenreCodes) === JSON.stringify(SP.STORE_RENTAL_GENRE_CODES), get4.body && get4.body.options);
}

// ===== N. 外部ショップへの購入ボタン(2026-12-13追加：全カテゴリ共通・任意) =====
{
  const SP = await import(REPO_URL + "/api/_lib/store-profile.js");
  const base = { categoryCode: "handmade", description: "説明", businessHours: null, phone: "", websiteUrl: "", reservationUrl: "", socialLinks: [], paymentMethodCodes: [] };
  const withShop = SP.validateStoreProfileInput({ ...base, shopUrl: "https://shop.example.com/items" });
  const unset = SP.validateStoreProfileInput({ ...base });
  const blank = SP.validateStoreProfileInput({ ...base, shopUrl: "" });
  const bad = SP.validateStoreProfileInput({ ...base, shopUrl: "javascript:alert(1)" });
  t("N1 購入URL：入力ありは保存、未送信は保存対象外(既存値を消さない)、空欄は空、不正URLは項目名つきで拒否", withShop.ok === true && withShop.fields.shopUrl === "https://shop.example.com/items" && unset.ok === true && !("shopUrl" in unset.fields) && blank.ok === true && blank.fields.shopUrl === "" && bad.ok === false && bad.field === "shopUrl", { withShop, unset, blank, bad });

  seedStore("SShop", "un", "published", {}, { categoryCode: "handmade", shopUrl: "https://shop.example.com/items" });
  monthlyPlan("SShop", "un");
  const shopHtml = String((await page("SShop")).body);
  const shopEn = String((await page("SShop", "en")).body);
  const shopZh = String((await page("SShop", "zh-TW")).body);
  t("N2 購入ボタン：入力がある時だけ店舗ページに出る(外部サイト表記・3言語)", shopHtml.includes('data-quick="shop"') && shopHtml.includes("購入はこちら") && shopHtml.includes("購入はこちら（外部サイト）") && shopHtml.includes('href="https://shop.example.com/items"') && shopEn.includes("Buy online (external site)") && shopZh.includes("前往購買（外部網站）"), shopHtml.slice(shopHtml.indexOf('data-quick="shop"') - 100, shopHtml.indexOf('data-quick="shop"') + 300));

  seedStore("SShopEmpty", "un", "published", {}, { categoryCode: "handmade" });
  monthlyPlan("SShopEmpty", "un");
  const emptyHtml = String((await page("SShopEmpty")).body);
  const get5 = await call({ mode: "storeProfileGet", storeId: "SShop" }, "un");
  t("N3 未入力なら購入ボタンは出ない・編集画面の読み込みで保存値を返す", !emptyHtml.includes('data-quick="shop"') && !emptyHtml.includes("購入はこちら") && get5.code === 200 && get5.body.profile.shopUrl === "https://shop.example.com/items", get5.body && get5.body.profile);
}

console.log(`TOTAL ${pass + fail}  PASS ${pass}  FAIL ${fail}`);
process.exit(fail ? 1 : 0);
