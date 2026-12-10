// STEP 42-D server: card-first store registration and automatic takeover of operator listings (no operator approval).
// REAL moderate-submission handler + REAL api/_lib modules on mocked firebase-admin (optimistic-concurrency transactions).
// Google geocoding is answered by a local stub. No Stripe, no Cloudinary, no network, no real data.
// run: node --import ./tests/mockfa-occ/register.mjs tests/store-card-registration-test.mjs
import { REPO_URL } from "./_paths.mjs";
process.env.FIREBASE_SERVICE_ACCOUNT_KEY = "{}"; process.env.RATE_LIMIT_HMAC_SECRET = "fake"; process.env.ADMIN_EMAIL = "admin@example.com"; process.env.GOOGLE_MAPS_API_KEY = "fake-maps-key";
const pw = (uid, email, verified = true) => ({ uid, email, email_verified: verified, firebase: { sign_in_provider: "password" } });
globalThis.__MOCK_TOKENS = { u1: pw("u1", "a@example.com"), u2: pw("u2", "b@example.com"), u3: pw("u3", "c@example.com"), u4: pw("u4", "d@example.com"), u5: pw("u5", "e@example.com"), u6: pw("u6", "f@example.com"), unverified: pw("u7", "g@example.com", false), admin: pw("adm1", "admin@example.com") };
const S = globalThis.__MOCK_DB = { docs: new Map(), writes: [], failAddFor: null, seq: 0 };
let otherNetwork = 0, geocodeCalls = 0;
globalThis.fetch = async (url) => {
  const u = new URL(String(url));
  if (u.hostname !== "maps.googleapis.com") { otherNetwork++; throw new Error("unexpected network " + url); }
  geocodeCalls++;
  return { ok: true, status: 200, json: async () => ({ status: "OK", results: [{ types: ["street_address"], formatted_address: "日本、沖縄県島尻郡八重瀬町", geometry: { location: { lat: 26.15, lng: 127.72 } }, address_components: [{ types: ["country", "political"], short_name: "JP", long_name: "Japan" }, { types: ["administrative_area_level_1", "political"], short_name: "沖縄県", long_name: "沖縄県" }, { types: ["locality", "political"], short_name: "八重瀬町", long_name: "八重瀬町" }] }] }) };
};
const { Timestamp } = await import("firebase-admin/firestore");
const { getFirestore } = await import("firebase-admin/firestore");
const { default: handler } = await import(REPO_URL + "/api/moderate-submission.js?v=" + Date.now());
const LC = await import(REPO_URL + "/api/_lib/listing-profile-copy.js");
const IM = await import(REPO_URL + "/api/_lib/imadake.js");
const MC = await import(REPO_URL + "/api/_lib/imadake-monthly-close.js");
const CH = await import(REPO_URL + "/api/_lib/imadake-monthly-charge.js");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 700) : ""}`); };
let ip = 0;
async function call(body, token) {
  const r = { code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, setHeader() {}, send(b) { this.body = b; return this; }, end() { return this; } };
  const e = console.error; console.error = () => {};
  try { await handler({ method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100." + (++ip % 250), ...(token ? { authorization: "Bearer " + token } : {}) }, body, query: {} }, r); } finally { console.error = e; }
  return r;
}
const FAKE_RK = "rk_" + "test_FAKEKEYFORLOCALTESTS0001", FAKE_PK = "pk_" + "test_FAKEPUBLISHABLEFORTESTS01";
Object.assign(process.env, { VERCEL_ENV: "preview", STRIPE_MODE: "test", STRIPE_RESTRICTED_KEY: FAKE_RK, STRIPE_PUBLISHABLE_KEY: FAKE_PK });
// STEP 58｜新規登録・引き継ぎは月額100円の申込と一体。申込を受け付ける Preview 試験の環境(Preview の Firebase)で試す。
const sa = (id) => JSON.stringify({ type: "service_account", project_id: id, private_key: "-----FAKE-KEY-FOR-TESTS-----" });
Object.assign(process.env, { VERCEL_GIT_COMMIT_REF: "preview/stripe-card-setup", FIREBASE_SERVICE_ACCOUNT_KEY: sa("chikashoku-app"), FIREBASE_SERVICE_ACCOUNT_KEY_PREVIEW: sa("machinau-preview") });
const CONSENT = (await import(REPO_URL + "/api/_lib/store-custom-plan-billing.js")).STORE_CARD_PLAN_CONSENT_VERSION; // 版が変わっても追従する
const card = (uid, o = {}) => S.docs.set("accountBilling/" + uid, { uid, test: { customerId: "cus_" + uid, paymentMethodId: "pm_" + uid, setupStatus: "succeeded", card: { brand: "visa", last4: "4242", expMonth: 12, expYear: 2099 }, cardVersion: 1, detachPendingPaymentMethods: [], ...o } });
const clearRate = () => { for (const k of [...S.docs.keys()]) if (k.startsWith("storeRegistrationRateLimits/")) S.docs.delete(k); };
const docsIn = (col) => [...S.docs.entries()].filter(([k]) => k.startsWith(col + "/") && !k.slice(col.length + 1).includes("/")).map(([k, v]) => ({ id: k.split("/")[1], v }));
const REG = (name) => ({ mode: "storeSelfRegister", storeName: name, categoryCode: "gourmet", countryCode: "JP", address: "沖縄県島尻郡八重瀬町1-1", sourceLanguage: "ja", planConsentVersion: CONSENT });

// operator listing (permanent ad) with hours / closed days / payment / takeout / photos
const LISTING = { title: "本日のおすすめ", shopName: "八重瀬の食堂", category: "グルメ", content: "地元の食材を使った定食の店です。\n駐車場あり。", address: "沖縄県島尻郡八重瀬町", latitude: 26.15, longitude: 127.72, status: "approved", isPermanentAd: true, authorType: "shopAd", websiteUrl: "https://example.com/source", paymentMethods: ["cash", "qr"], takeout: true, businessStartTime: "11:00", businessEndTime: "21:00", closedDays: ["tue"], irregularClosed: true, imageUrls: ["https://res.cloudinary.com/cdhyctnp/image/upload/v1/machinau_admin/a1.jpg", "https://res.cloudinary.com/cdhyctnp/image/upload/v1/machinau_admin/a2.jpg"] };
S.docs.set("submissions/L1", { ...LISTING });
S.docs.set("submissions/L2", { ...LISTING, shopName: "二号店", content: "二号店の紹介" });
S.docs.set("submissions/L3", { ...LISTING, shopName: "三号店" });
S.docs.set("submissions/NOTAD", { ...LISTING, isPermanentAd: false, authorType: "admin" });
const listingBefore = JSON.stringify(S.docs.get("submissions/L1"));

// ===================== A: new store registration =====================
let r = await call(REG("新しいカフェ"), "u1");
const s1 = S.docs.get("storeAccounts/" + r.body.storeId) || {};
t("A1 カード未登録でも新規登録できる（2026-11-18代表決定）：即時に登録（active）・owner と店舗情報の下書きを作成・運営の承認待ちにしない", r.code === 200 && r.body.registrationStatus === "active" && s1.registrationStatus === "active" && S.docs.get("storeMembers/" + r.body.storeId + "_u1").role === "owner" && S.docs.get("storeProfiles/" + r.body.storeId).status === "draft", { body: r.body, s1 });
t("A4 登録だけでは契約は作られない（契約は公開の申込みの時）", r.body.plan === null && docsIn("storeCustomPlans").length === 0, r.body);
card("u1", { card: { brand: "visa", last4: "4242", expMonth: 1, expYear: 2020 } });
clearRate();
r = await call(REG("期限切れでも登録できる店"), "u1");
t("A2 期限切れのカードでも登録できる（登録ではカードを見ない）", r.code === 200 && r.body.registrationStatus === "active", r.body);
card("u2"); clearRate();
r = await call(REG("新しいカフェ"), "u2");
const dupOther = S.docs.get("storeAccounts/" + r.body.storeId) || {};
t("A3 別のアカウントが同じ名前・近くの店を登録：承認待ちにせず active・重複の候補として記録", r.code === 200 && dupOther.registrationStatus === "active" && (dupOther.reviewFlags || []).includes("possible_duplicate"), dupOther);
clearRate();
r = await call(REG("八重瀬の食堂"), "u2");
const dup = S.docs.get("storeAccounts/" + r.body.storeId) || {};
t("A5 運営掲載と同じ名前で100m以内（重複の候補）：承認待ちにせず active・重複の候補と記録（possible_duplicate）を保存", r.code === 200 && dup.registrationStatus === "active" && (dup.reviewFlags || []).includes("possible_duplicate") && (dup.duplicateCandidates || []).some((c) => c.id === "L1"), dup);
const rapid = [];
for (const n of ["連続1", "連続2", "連続3"]) { clearRate(); rapid.push(await call(REG(n), "u1")); }
const last = S.docs.get("storeAccounts/" + rapid[2].body.storeId) || {};
t("A6 24時間に3件を超える登録：承認待ちにせず active・記録（rapid_registrations）を保存", rapid.every((x) => x.code === 200 && x.body.registrationStatus === "active") && last.registrationStatus === "active" && (last.reviewFlags || []).includes("rapid_registrations"), { flags: last.reviewFlags, codes: rapid.map((x) => x.code) });
t("A7 承認待ち（pending_review）の店舗は1件も作られない", docsIn("storeAccounts").every((d) => d.v.registrationStatus === "active"), docsIn("storeAccounts").map((d) => d.v.registrationStatus));
r = await call(REG("x"), "unverified");
t("A8 メール未確認は 403（従来どおり）", r.code === 403 && r.body.reason === "email_not_verified", r.body);
clearRate();
const sameOwner = await call(REG("新しいカフェ"), "u1");
t("A9 同じアカウントの同じ店（名前・100m以内）は 409 already_registered（既存の店舗を上書きしない）", sameOwner.code === 409 && sameOwner.body.reason === "already_registered", sameOwner.body);

// ===================== B: automatic takeover =====================
const CLAIM = (submissionId, extra = {}) => ({ mode: "storeListingClaimCreate", submissionId, targetType: "new_store", role: "owner", publicReferenceUrl: "", note: "", planConsentVersion: CONSENT, contractModel: "monthly", ...extra });
const storesBefore = docsIn("storeAccounts").length;
r = await call(CLAIM("L1"), "u3");
t("B1 カード未登録では引き継げない（2026-12-11代表決定：引き継ぐ＝契約）：409 card_required・紐付け・店舗・契約は作られない", r.code === 409 && r.body.reason === "card_required" && !S.docs.get("storeListingLinks/L1") && docsIn("storeAccounts").length === storesBefore && docsIn("storeCustomPlans").length === 0, r.body);
clearRate();
r = await call(CLAIM("L1", { planConsentVersion: "" }), "u3");
t("B1b 同意が無くても引き継げない（カード確認が先・何も作られない）", r.code === 409 && !S.docs.get("storeListingLinks/L1") && docsIn("storeAccounts").length === storesBefore, r.body);
card("u3"); clearRate();
r = await call(CLAIM("L1", { planConsentVersion: "" }), "u3");
t("B1c カードがあっても同意が無ければ 400 plan_consent_required・何も作られない", r.code === 400 && r.body.reason === "plan_consent_required" && !S.docs.get("storeListingLinks/L1") && docsIn("storeAccounts").length === storesBefore && docsIn("storeCustomPlans").length === 0, r.body);
clearRate();
r = await call(CLAIM("L1"), "u3");
const claimPlan = S.docs.get("storeCustomPlans/" + r.body.storeId) || {};
t("B1d カード＋同意で引き継ぎと同時に契約が成立（初回800円・月額300円・税込・同意の証跡・申込経路 listing_claim）", r.code === 200 && claimPlan.status === "active" && claimPlan.ownerUid === "u3" && claimPlan.monthlyFeeJpy === 300 && claimPlan.initialFeeJpy === 800 && claimPlan.consent.feeJpy === 300 && claimPlan.consent.initialFeeJpy === 800 && claimPlan.consent.version === CONSENT && claimPlan.signupChannel === "listing_claim", { body: r.body, claimPlan });
const link = S.docs.get("storeListingLinks/L1") || {};
const newStore = S.docs.get("storeAccounts/" + r.body.storeId) || {};
const claimDoc = (docsIn("storeListingClaims").find((d) => d.v.submissionId === "L1") || {}).v || {};
t("B2 運営の承認なしでその場で引き継ぎ完了（approved・自動の記録・紐付け active・新しい店舗 active・owner）", r.code === 200 && r.body.status === "approved" && link.status === "active" && link.storeId === r.body.storeId && link.verificationMethod === "auto_card_registered" && claimDoc.status === "approved" && claimDoc.decidedByType === "auto" && claimDoc.verificationMethod === "auto_card_registered" && newStore.registrationStatus === "active" && newStore.createdByType === "listingClaim" && S.docs.get("storeMembers/" + r.body.storeId + "_u3").role === "owner" && docsIn("storeAccounts").length === storesBefore + 1, { body: r.body, link, claimDoc });
const prof = S.docs.get("storeProfiles/" + r.body.storeId) || {};
t("B3 運営掲載の文章・営業時間（定休日は休み・不定休は補足）・カテゴリ・支払い方法・テイクアウトを店舗情報（下書き）へ写す", prof.status === "draft" && prof.description === LISTING.content && prof.categoryCode === "gourmet" && JSON.stringify(prof.paymentMethodCodes) === '["cash","qr"]' && JSON.stringify(prof.featureCodes) === '["takeout"]' && prof.businessHours && JSON.stringify(prof.businessHours.weekly.tue) === "[]" && JSON.stringify(prof.businessHours.weekly.mon) === '[{"open":"11:00","close":"21:00"}]' && prof.businessHours.note === "不定休" && prof.copiedFromSubmissionId === "L1", prof);
t("B4 写さないもの：情報元ページ（websiteUrl）・Moderation 済みの記録（公開は店主の保存・公開の確認を通す）", !("websiteUrl" in prof) && !("moderatedText" in prof) && !("moderationStatus" in prof), Object.keys(prof));
t("B5 運営掲載（submissions）は書き換えない", JSON.stringify(S.docs.get("submissions/L1")) === listingBefore);
t("B6 写真の複製は代表の承認まで止めている（photoCopy: disabled・写真なし・Cloudinary への通信なし）", r.body.photoCopy === "disabled" && !prof.photos && otherNetwork === 0 && LC.LISTING_PHOTO_COPY_ENABLED === false, { photoCopy: r.body.photoCopy, photos: prof.photos });
card("u4");
const w0 = S.writes.length;
r = await call(CLAIM("L1"), "u4");
t("B7 二重引き継ぎの防止：管理者がいる掲載は、別のアカウントでも 409 listing_already_linked（奪えない・書き込みなし）", r.code === 409 && r.body.reason === "listing_already_linked" && S.docs.get("storeListingLinks/L1").storeId === link.storeId && S.writes.length === w0, r.body);
// concurrency: two accounts at the same time
card("u5"); card("u6");
const both = await Promise.all([call(CLAIM("L2"), "u5"), call(CLAIM("L2"), "u6")]);
const okCount = both.filter((x) => x.code === 200).length;
const l2stores = docsIn("storeAccounts").filter((d) => d.v.sourceSubmissionId === "L2");
t("B8 同時の引き継ぎ：片方だけが成功（もう片方は 409）・作られる店舗は1つ・紐付けは1つ", okCount === 1 && both.some((x) => x.code === 409 && x.body.reason === "listing_already_linked") && l2stores.length === 1 && S.docs.get("storeListingLinks/L2").storeId === l2stores[0].id, both.map((x) => [x.code, x.body.reason]));
r = await call(CLAIM("NOTAD"), "u4");
t("B9 運営の常設店舗広告でない投稿は引き継げない（404 listing_not_found）", r.code === 404 && r.body.reason === "listing_not_found", r.body);
// existing store target: fill only empty fields
S.docs.set("storeProfiles/" + (await (async () => { clearRate(); const rr = await call(REG("既存の店"), "u4"); return rr.body.storeId; })()), {});
const existingStoreId = docsIn("storeMembers").find((d) => d.v.uid === "u4").v.storeId;
S.docs.set("storeProfiles/" + existingStoreId, { storeId: existingStoreId, status: "draft", storeName: "既存の店", categoryCode: "cafe_sweets", description: "店主が書いた紹介文", sourceLanguage: "ja" });
const preview0 = await call({ mode: "storeListingClaimPreview", submissionId: "L3" }, "u4");
const previewStore0 = ((preview0.body || {}).eligibleStores || []).find((x) => x.storeId === existingStoreId) || {};
t("B10a 引き継ぎ画面の候補に契約の有無が付く（未契約は planActive: false）", preview0.code === 200 && previewStore0.planActive === false, preview0.body);
clearRate();
r = await call(CLAIM("L3", { targetType: "existing_store", targetStoreId: existingStoreId }), "u4");
t("B10b 契約が無い既存店舗へはつなげない（403 plan_required・紐付けは作られない＝途中離脱で塞がれない）", r.code === 403 && r.body.reason === "plan_required" && !S.docs.get("storeListingLinks/L3"), r.body);
clearRate();
const subExisting = await call({ mode: "storeCustomPlanSubscribe", storeId: existingStoreId, contractModel: "monthly", planConsentVersion: CONSENT }, "u4");
const preview1 = await call({ mode: "storeListingClaimPreview", submissionId: "L3" }, "u4");
const previewStore1 = ((preview1.body || {}).eligibleStores || []).find((x) => x.storeId === existingStoreId) || {};
t("B10c その店舗で契約を申し込むと候補が planActive: true になる（再申込み不要でつなげる）", subExisting.code === 200 && previewStore1.planActive === true, { subExisting: subExisting.body, previewStore1 });
clearRate();
r = await call(CLAIM("L3", { targetType: "existing_store", targetStoreId: existingStoreId }), "u4");
const exProf = S.docs.get("storeProfiles/" + existingStoreId);
t("B10 登録済みの自店舗へつなぐ：紐付け完了・店主が入れた紹介文とカテゴリは上書きしない・空の営業時間等だけ運営掲載で埋める", r.code === 200 && r.body.storeId === existingStoreId && S.docs.get("storeListingLinks/L3").storeId === existingStoreId && exProf.description === "店主が書いた紹介文" && exProf.categoryCode === "cafe_sweets" && exProf.businessHours && JSON.stringify(exProf.paymentMethodCodes) === '["cash","qr"]', exProf);
r = await call(CLAIM("L3", { targetType: "existing_store", targetStoreId: l2stores[0].id }), "u4");
t("B11 他人の店舗へはつなげない（403 target_store_not_allowed）", r.code === 403 && r.body.reason === "target_store_not_allowed", r.body);
// admin revoke still works; after revoke another card-registered account can take over
const rv = await call({ mode: "adminStoreListingLinkRevoke", submissionId: "L1", reason: "店舗からの申し出" }, "admin");
clearRate();
r = await call(CLAIM("L1"), "u4");
t("B12 運営による紐付けの解除は従来どおり（Admin だけ・履歴を残す）。解除後は別のアカウントが引き継げる", rv.code === 200 && r.code === 200 && S.docs.get("storeListingLinks/L1").status === "active" && S.docs.get("storeListingLinks/L1").storeId === r.body.storeId && (S.docs.get("storeListingLinks/L1").history || []).some((h) => h.event === "revoked"), { rv: rv.body, r: r.body });
const notAdmin = await call({ mode: "adminStoreListingLinkRevoke", submissionId: "L1", reason: "x" }, "u3");
t("B13 店主は紐付けを解除できない（Admin だけ）", notAdmin.code === 403 || notAdmin.code === 401, notAdmin.code);
// STEP 42-F｜運営の店舗一覧：引き継ぎで作られた店舗は listingClaim として返し、旧店舗URL(token)の発行・運営の所在地上書きはしない。
const claimedId = S.docs.get("storeListingLinks/L1").storeId;
const adminList = await call({ mode: "adminListStoreAccounts" }, "admin");
const listed = ((adminList.body && adminList.body.storeAccounts) || []).find((x) => x.storeId === claimedId) || {};
t("B14 運営の店舗一覧：引き継いだ店舗は createdByType listingClaim（運営登録の店舗と区別）", adminList.code === 200 && listed.createdByType === "listingClaim", { code: adminList.code, listed: listed.createdByType });
const rot = await call({ mode: "adminRotateStoreToken", storeId: claimedId }, "admin");
t("B15 旧店舗URL(token)の再発行は撤去（STEP 43-B）：410 legacy_feature_removed・tokenHash なし", rot.code === 410 && rot.body.reason === "legacy_feature_removed" && !S.docs.get("storeAccounts/" + claimedId).tokenHash, rot.body);
const loc = await call({ mode: "imadakeAdminStoreLocation", storeId: claimedId, address: "沖縄県那覇市泉崎1-1-1" }, "admin");
t("B16 引き継いだ店舗の所在地は運営の画面から上書きしない：409 self_registered_store", loc.code === 409 && loc.body.reason === "self_registered_store", loc.body);

// ===================== C: photos (copy logic, mocked Cloudinary) =====================
const db = getFirestore();
S.docs.set("storeProfiles/pc1", { storeId: "pc1", status: "draft" });
const copies = [];
const mockDeps = { copyListingPhotoToStore: async (url, storeId) => { copies.push(url); return { url: "https://res.cloudinary.com/cdhyctnp/image/upload/v2/machinau_store_profiles/" + storeId + "/c" + copies.length + ".jpg", publicId: "machinau_store_profiles/" + storeId + "/c" + copies.length }; } };
const many = { imageUrls: Array.from({ length: 12 }, (_, i) => "https://res.cloudinary.com/cdhyctnp/image/upload/v1/machinau_admin/p" + i + ".jpg").concat(["https://evil.example.com/x.jpg"]) };
const off = await LC.copyListingPhotosToProfile(db, "pc1", many, mockDeps);
t("C1 既定（承認前）は写真を複製しない（Cloudinary を呼ばない）", off.status === "disabled" && copies.length === 0, off);
const on = await LC.copyListingPhotosToProfile(db, "pc1", many, mockDeps, { enabled: true });
const pcPhotos = S.docs.get("storeProfiles/pc1").photos || [];
t("C2 複製（モック）：マチナウの Cloudinary の画像だけ・最大10枚・店舗の写真フォルダー・photos に保存", on.status === "copied" && copies.length === 10 && !copies.some((u) => u.includes("evil")) && pcPhotos.length === 10 && pcPhotos.every((p) => p.publicId.startsWith("machinau_store_profiles/pc1/")), { on, n: pcPhotos.length });
const again = await LC.copyListingPhotosToProfile(db, "pc1", many, mockDeps, { enabled: true });
t("C3 店主の写真が既にある時は複製しない（上書きしない）", again.status === "skipped_existing" && copies.length === 10, again);
// STEP 42-F｜Preview 実証の条件（試験の印 previewTrial: "STEP42-F" ＋ Preview・対象ブランチ・machinau-preview の判定）。
const FT = await import(REPO_URL + "/api/_lib/firebase-target.js");
const trialOn = { ...mockDeps, isListingPhotoCopyTrialEnabled: () => true };
const trialOff = { ...mockDeps, isListingPhotoCopyTrialEnabled: () => false };
const marked = { ...many, previewTrial: "STEP42-F" };
t("C4 試験の印の無い掲載は、試験環境でも複製しない", LC.isListingPhotoCopyAllowed(many, trialOn) === false && LC.isListingPhotoCopyAllowed({ ...many, previewTrial: "STEP42-E" }, trialOn) === false);
t("C5 試験の印があっても、環境の判定が false（Production など）なら複製しない", LC.isListingPhotoCopyAllowed(marked, trialOff) === false && LC.isListingPhotoCopyAllowed(marked, mockDeps) === false);
S.docs.set("storeProfiles/pc2", { storeId: "pc2", status: "draft" });
const before5 = copies.length;
const offEnv = await LC.copyListingPhotosToProfile(db, "pc2", marked, trialOff);
const onTrial = await LC.copyListingPhotosToProfile(db, "pc2", marked, trialOn);
t("C6 試験の印＋試験環境の時だけ複製（最大10枚・店舗の写真フォルダー）。実証の終了後（LISTING_PHOTO_COPY_PREVIEW_TRIAL false）は複製しない", offEnv.status === "disabled" && (LC.LISTING_PHOTO_COPY_PREVIEW_TRIAL ? onTrial.status === "copied" && copies.length - before5 === 10 : onTrial.status === "disabled" && copies.length === before5) && (S.docs.get("storeProfiles/pc2").photos || []).every((p) => p.publicId.startsWith("machinau_store_profiles/pc2/")), { offEnv, onTrial });
const prodEnv = { VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "main" };
t("C7 環境の判定：Production・対象外のブランチ・ローカルでは false", FT.isPreviewListingPhotoCopyTrialEnabled(prodEnv) === false && FT.isPreviewListingPhotoCopyTrialEnabled({ VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "preview/other" }) === false && FT.isPreviewListingPhotoCopyTrialEnabled({}) === false);
t("C8 本番の有効化 LISTING_PHOTO_COPY_ENABLED は false のまま・Preview実証の有効化も解除済み", LC.LISTING_PHOTO_COPY_ENABLED === false && LC.LISTING_PHOTO_COPY_PREVIEW_TRIAL === false);
S.docs.set("storeProfiles/pc3", { storeId: "pc3", status: "draft" });
let active = 0, peak = 0;
const slowDeps = { copyListingPhotoToStore: async (url, storeId) => { active++; peak = Math.max(peak, active); const n = Number(url.split("/p").pop().split(".")[0]); await new Promise((r) => setTimeout(r, 30 - n * 2)); active--; if (n === 3) throw new Error("x"); return { url: "https://res.cloudinary.com/cdhyctnp/image/upload/v2/machinau_store_profiles/" + storeId + "/k" + n + ".jpg", publicId: "machinau_store_profiles/" + storeId + "/k" + n }; } };
const conc = await LC.copyListingPhotosToProfile(db, "pc3", many, slowDeps, { enabled: true });
const order = (S.docs.get("storeProfiles/pc3").photos || []).map((p) => p.publicId.split("/").pop());
t("C9 複製は同時に最大5件・並び順は掲載の順・1枚の失敗で他は止まらない", conc.status === "copied" && conc.copied === 9 && peak === 5 && JSON.stringify(order) === JSON.stringify(["k0", "k1", "k2", "k4", "k5", "k6", "k7", "k8", "k9"]), { conc, peak, order });

// ===================== D: old operator approval removed (STEP 43-B) =====================
S.docs.set("submissions/L4", { ...LISTING, shopName: "四号店" });
S.docs.set("storeListingClaims/legacy1", { submissionId: "L4", claimantUid: "u6", targetType: "new_store", targetStoreId: "", role: "owner", publicReferenceUrl: "", note: "", claimCode: "ABC234", status: "pending", verificationMethod: "operator_review", createdAt: Timestamp.fromMillis(Date.now()) });
const writesBeforeD = S.writes.length;
const ap = await call({ mode: "adminStoreListingClaimReview", claimId: "legacy1", decision: "approve", reason: "", verificationChannel: "official_website", verificationNote: "" }, "admin");
t("D1 旧方式の運営の承認・却下は撤去：410 legacy_feature_removed・紐付けを作らない・申請の記録は消さない（そのまま）", ap.code === 410 && ap.body.reason === "legacy_feature_removed" && !S.docs.get("storeListingLinks/L4") && S.docs.get("storeListingClaims/legacy1").status === "pending" && S.writes.length === writesBeforeD, ap.body);
const removed = [];
for (const mode of ["adminCountPendingStoreListingClaims", "storeListingClaimWithdraw", "adminStoreRegistrationReview", "shopTokenValidate", "shopSubmissionCreate"]) {
  const rr = await call({ mode, claimId: "legacy1", storeId: "x", decision: "approve" }, mode.startsWith("admin") ? "admin" : "u6");
  removed.push([mode, rr.code, rr.body && rr.body.reason]);
}
t("D2 撤去した旧方式の mode はすべて 410（未対応件数・申請の取り下げ・セルフ登録の運営確認・店舗専用URLの確認／投稿）・書き込みなし", removed.every((x) => x[1] === 410 && x[2] === "legacy_feature_removed") && S.writes.length === writesBeforeD, removed);

// ===================== Z: invariants =====================
t("Z1 課金開始済み（CV課金・月次請求は true）・月末締めの書き込みは false のまま・Stripe／Cloudinary への通信なし（地図の住所確認だけ模擬）", IM.IMADAKE_CV_BILLING_STARTED === true && MC.IMADAKE_MONTHLY_CLOSE_WRITES_ENABLED === false && CH.IMADAKE_MONTHLY_CHARGE_ENABLED === true && otherNetwork === 0 && geocodeCalls > 0);
const touched = [...new Set(S.writes.map((w) => w.split("/")[0]))].sort();
// 2026-11-18 代表決定(STEP 58の変更)｜新規登録・引き継ぎでは契約を作らない。
t("Z2 書き込み先は店舗登録・引き継ぎ・契約だけ（請求書・submissions は書かない。2026-12-11代表決定：引き継ぎで契約が成立）", !touched.includes("submissions") && !touched.includes("imadakeMonthlyInvoices") && !touched.includes("storeCustomPlanInvoices") && touched.every((c) => ["accountBilling", "storeAccounts", "storeMembers", "storeProfiles", "storeListingLinks", "storeListingClaims", "storeRegistrationRateLimits", "storeCustomPlans", "storeCustomPlanEvents", "storeCustomPlanUsage"].includes(c)), touched);
console.log(`\nTOTAL ${pass + fail}  PASS ${pass}  FAIL ${fail}`);
process.exit(0);
