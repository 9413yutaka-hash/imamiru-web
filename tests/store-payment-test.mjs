// マチナウ内決済（ハンドメイド限定・試験導入）の模擬テスト。
// Firebase・Stripe はすべて模擬（実際の Firestore・Stripe には接続しない。
// キーは偽物の文字列）。初期状態（フラグオフ）では全 mode が無効応答になること、
// 試験用に有効化した時だけ条件判定・在庫確保・注文確定・返金が動くことを確かめる。
// run: node --import ./tests/mockfa-occ/register.mjs tests/store-payment-test.mjs
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const NOW = 1765600000000;

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 500) : ""}`); };

const S = globalThis.__MOCK_DB = { docs: new Map(), writes: [], failAddFor: null, seq: 0 };
const { Timestamp, getFirestore } = await import("firebase-admin/firestore");
const SP = await import("../api/_lib/store-payment.js");
const CP = await import("../api/_lib/store-custom-profile.js");
const PG = await import("../api/_lib/store-page.js");

const LEGAL = {
  sellerName: "テスト工房（運営者：山田太郎）",
  address: "〒900-0000 沖縄県那覇市テスト1-2-3",
  phone: "090-0000-0000",
  contactEmail: "shop@example.jp",
  returnPolicy: "不良品・誤送は到着後7日以内にご連絡ください。返送料は当店負担で交換または返金します。",
  shippingLeadTime: "注文後3営業日以内に発送",
  disclosureMode: "on_request"
};

// ---------- 純粋関数の検証 ----------
t("P1 フラグは有効（テスト通し確認のため）", SP.STORE_PAYMENT_ENABLED === true);
t("P2 Productionで専用キー未設定は無効", SP.readStorePaymentConfig(
  { VERCEL_ENV: "production", STRIPE_MODE: "live" }
).reason === "connect_key_not_configured");
t("P2b フラグオフでは設定が無効", SP.readStorePaymentConfig(
  { VERCEL_ENV: "preview", STRIPE_MODE: "test", STRIPE_CONNECT_RESTRICTED_KEY: "rk_test_fake" },
  { enabled: false }
).reason === "payment_disabled");
t("P3 Production以外はテストのみ（live拒否）", SP.readStorePaymentConfig(
  { VERCEL_ENV: "preview", STRIPE_MODE: "live", STRIPE_CONNECT_RESTRICTED_KEY: "rk_live_fake" },
  { enabled: true }
).ok === false);
t("P4 Productionでsk_live_は拒否", SP.readStorePaymentConfig(
  { VERCEL_ENV: "production", STRIPE_MODE: "live", STRIPE_CONNECT_RESTRICTED_KEY: "sk_live_fake" },
  { enabled: true }
).reason === "server_key_not_restricted_live");
t("P5 Productionでrk_live_＋liveは有効", SP.readStorePaymentConfig(
  { VERCEL_ENV: "production", STRIPE_MODE: "live", STRIPE_CONNECT_RESTRICTED_KEY: "rk_live_fake" },
  { enabled: true }
).ok === true);
t("P6 専用キー未設定は無効（既存キーへ切り替えない）", SP.readStorePaymentConfig(
  { VERCEL_ENV: "preview", STRIPE_MODE: "test", STRIPE_RESTRICTED_KEY: "rk_test_fake" },
  { enabled: true }
).reason === "connect_key_not_configured");

const fees = SP.computeStorePaymentFees(3500);
t("P7 手数料：運営1%・パートナー0.5%（円未満切り捨て）",
  fees.applicationFeeJpy === 35 && fees.partnerRewardJpy === 17, fees);
t("P8 手数料：小額でも切り捨て", SP.computeStorePaymentFees(199).applicationFeeJpy === 1);

t("P9 特商法：全部そろえば有効", SP.validateStorePaymentLegal(LEGAL).ok === true);
const legalMissing = SP.validateStorePaymentLegal({ sellerName: "x" });
t("P10 特商法：未入力を列挙", legalMissing.ok === false && legalMissing.missing.includes("address")
  && legalMissing.missing.includes("returnPolicy") && legalMissing.missing.includes("disclosureMode"), legalMissing);
t("P11 特商法：請求開示方式では住所・電話を公開しない", (() => {
  const pub = SP.buildPublicStorePaymentLegal(LEGAL);
  return pub.address === "" && pub.phone === "" && pub.contactEmail === LEGAL.contactEmail;
})());
t("P12 特商法：表示方式では住所・電話を公開", (() => {
  const pub = SP.buildPublicStorePaymentLegal({ ...LEGAL, disclosureMode: "display" });
  return pub.address === LEGAL.address && pub.phone === LEGAL.phone;
})());

const consent = { version: SP.STORE_PAYMENT_TERMS_VERSION, agreedAtMillis: NOW };
const eligibleInput = {
  planActive: true, categoryCode: "handmade", cardPaymentsActive: true,
  legal: LEGAL, termsConsent: consent
};
t("P13 有効化条件5つ全部そろえば有効", SP.evaluateStorePaymentEligibility(eligibleInput).eligible === true);
for (const [name, patch, missing] of [
  ["契約なし", { planActive: false }, "planActive"],
  ["handmade以外", { categoryCode: "gourmet" }, "handmadeCategory"],
  ["本人確認未完了", { cardPaymentsActive: false }, "cardPaymentsActive"],
  ["特商法未入力", { legal: {} }, "legalComplete"],
  ["規約未同意", { termsConsent: null }, "termsAgreed"]
]) {
  const result = SP.evaluateStorePaymentEligibility({ ...eligibleInput, ...patch });
  t("P14 有効化条件：" + name + "では無効", result.eligible === false && result.missing.includes(missing), result);
}

t("P15 商品：価格・在庫・送料がそろえば購入可",
  SP.evaluateSaleItem({ saleEnabled: true, salePriceJpy: 3000, stock: 1, shippingJpy: 500 }).purchasable === true);
t("P16 商品：送料未設定は購入不可",
  SP.evaluateSaleItem({ saleEnabled: true, salePriceJpy: 3000, stock: 1, shippingJpy: null }).reasons.includes("shipping_not_set"));
t("P17 商品：在庫0は購入不可",
  SP.evaluateSaleItem({ saleEnabled: true, salePriceJpy: 3000, stock: 0, shippingJpy: 0 }).reasons.includes("out_of_stock"));
t("P18 商品：販売オフは購入不可",
  SP.evaluateSaleItem({ saleEnabled: false, salePriceJpy: 3000, stock: 1, shippingJpy: 0 }).purchasable === false);
t("P19 商品：不正な価格は保存時検証で拒否",
  CP.validateStoreCustomProfileInput(
    { menuItems: [{ name: "作品", saleEnabled: true, salePriceJpy: "3000", stock: 1, shippingJpy: 0 }], links: [], story: "" },
    "S1"
  ).ok === false);
t("P20 商品：販売項目は保存時検証を通る", (() => {
  const result = CP.validateStoreCustomProfileInput(
    { menuItems: [{ name: "作品", saleEnabled: true, salePriceJpy: 3000, stock: 1, shippingJpy: 500 }], links: [], story: "" },
    "S1"
  );
  return result.ok && result.fields.menuItems[0].salePriceJpy === 3000;
})());

const accountParams = SP.buildConnectedAccountParams({ contactEmail: "shop@example.jp", storeId: "S1" });
t("P21 連結アカウント：fees/lossesともStripe・Express・JP",
  accountParams.defaults.responsibilities.fees_collector === "stripe"
  && accountParams.defaults.responsibilities.losses_collector === "stripe"
  && accountParams.dashboard === "express"
  && accountParams.identity.country === "JP"
  && accountParams.configuration.merchant.capabilities.card_payments.requested === true
  && accountParams.configuration.recipient.capabilities.stripe_balance
    .stripe_transfers.requested === true
  && !("stripe_transfers" in accountParams.configuration.recipient.capabilities));
const linkParams = SP.buildAccountLinkParams({
  accountId: "acct_123",
  refreshUrl: "https://preview.example.jp/store-profile.html?store=S1&payment=return",
  returnUrl: "https://preview.example.jp/store-profile.html?store=S1&payment=return"
});
t("P21b オンボーディングリンク：configurationsを送らない",
  linkParams.account === "acct_123"
  && linkParams.use_case.type === "account_onboarding"
  && !("configurations" in linkParams.use_case.account_onboarding)
  && linkParams.use_case.account_onboarding.collection_options.fields === "currently_due"
  && linkParams.use_case.account_onboarding.collection_options.future_requirements === "include");
t("P22 アカウント状態：card_payments activeで本人確認完了", (() => {
  const state = SP.readStripeAccountState({
    id: "acct_123",
    configuration: { merchant: { capabilities: { card_payments: { status: "active" } } } },
    requirements: { summary: { minimum_deadline: { status: "eventually_due" } }, entries: [] }
  });
  return state.cardPaymentsActive === true && state.state === "active";
})());
t("P23 アカウント状態：要追加情報", (() => {
  const state = SP.readStripeAccountState({
    id: "acct_123",
    configuration: { merchant: { capabilities: { card_payments: { status: "pending" } } } },
    requirements: { summary: { minimum_deadline: { status: "currently_due" } }, entries: [] }
  });
  return state.cardPaymentsActive === false && state.state === "requirements_due";
})());

const sessionParams = SP.buildCheckoutSessionParams({
  orderId: "ord_x", storeId: "S1", itemName: "作品", quantity: 1,
  salePriceJpy: 3000, shippingJpy: 500, applicationFeeJpy: 35,
  buyerEmail: "buyer@example.jp",
  successUrl: "https://machinau.jp/checkout.html?result=success",
  cancelUrl: "https://machinau.jp/checkout.html?result=cancel",
  expiresAtSeconds: 1765601800
});
t("P24 Checkout：カードのみ・国内配送・application fee・領収書メール",
  sessionParams["allowed_payment_method_types[0]"] === "card"
  && !("payment_method_types[0]" in sessionParams)
  && sessionParams["shipping_address_collection[allowed_countries][0]"] === "JP"
  && sessionParams["payment_intent_data[application_fee_amount]"] === 35
  && sessionParams["payment_intent_data[receipt_email]"] === "buyer@example.jp");

const rawBody = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
const secret = "whsec_fake";
const ts = Math.floor(NOW / 1000);
const signature = createHmac("sha256", secret).update(ts + "." + rawBody).digest("hex");
t("P25 Webhook署名：正しい署名は通る",
  SP.verifyStripeWebhookSignature(rawBody, `t=${ts},v1=${signature}`, secret, ts) === true);
t("P26 Webhook署名：改ざんは拒否",
  SP.verifyStripeWebhookSignature(rawBody + " ", `t=${ts},v1=${signature}`, secret, ts) === false);
t("P27 Webhook署名：古い時刻は拒否",
  SP.verifyStripeWebhookSignature(rawBody, `t=${ts},v1=${signature}`, secret, ts + 3600) === false);
t("P27b Webhook署名診断：正しい署名はok",
  SP.diagnoseStripeWebhookSignature(rawBody, `t=${ts},v1=${signature}`, secret, ts).ok === true);
t("P27c Webhook署名診断：改ざんはmismatch",
  SP.diagnoseStripeWebhookSignature(rawBody + " ", `t=${ts},v1=${signature}`, secret, ts).reason
    === "invalid_signature_mismatch");
t("P27d Webhook署名診断：古い時刻はtimestamp",
  SP.diagnoseStripeWebhookSignature(rawBody, `t=${ts},v1=${signature}`, secret, ts + 3600).reason
    === "invalid_signature_timestamp");
t("P27e Webhook署名診断：ヘッダー欠落はheader",
  SP.diagnoseStripeWebhookSignature(rawBody, "", secret, ts).reason
    === "invalid_signature_header");
t("P27f Webhook署名診断：形式不正はheader",
  SP.diagnoseStripeWebhookSignature(rawBody, "v1=abc", secret, ts).reason
    === "invalid_signature_header");

// ---------- ハンドラーの検証（模擬Firestore・模擬Stripe） ----------
const stripeCalls = [];
const resendCalls = [];
let stripeErrorMode = "";
let resendErrorMode = false;
const fakeFetch = async (url, options = {}) => {
  const u = String(url);
  stripeCalls.push({ url: u, method: options.method, headers: options.headers, body: options.body });
  const json = (data) => ({ ok: true, status: 200, json: async () => data });
  const stripeError = (status, type, code) => ({
    ok: false,
    status: status,
    json: async () => ({ error: { type: type, code: code, message: "本文は出さない" } })
  });
  if (stripeErrorMode === "account_create" && u.endsWith("/v2/core/accounts")) {
    return stripeError(403, "permission_error", "account_create_forbidden");
  }
  if (stripeErrorMode === "account_link" && u.endsWith("/v2/core/account_links")) {
    return stripeError(400, "invalid_request_error", "bad code/with slash");
  }
  if (u.includes("/v2/core/accounts/acct_")) {
    return json({
      id: "acct_123",
      configuration: { merchant: { capabilities: { card_payments: { status: "active" } } } },
      requirements: { summary: { minimum_deadline: { status: "eventually_due" } }, entries: [] }
    });
  }
  if (u.endsWith("/v2/core/accounts")) {
    return json({
      id: "acct_new1",
      configuration: { merchant: { capabilities: { card_payments: { status: "pending" } } } },
      requirements: { summary: { minimum_deadline: { status: "currently_due" } }, entries: [] }
    });
  }
  if (u.endsWith("/v2/core/account_links")) {
    return json({ url: "https://connect.stripe.com/setup/fake" });
  }
  if (u.endsWith("/v1/checkout/sessions")) {
    return json({ id: "cs_test_fake", url: "https://checkout.stripe.com/c/pay/fake" });
  }
  if (u.includes("/v1/application_fees/")) {
    return json({ id: "fr_fake" });
  }
  if (u === "https://api.resend.com/emails") {
    resendCalls.push({ url: u, method: options.method, headers: options.headers, body: options.body });
    if (resendErrorMode) {
      return { ok: false, status: 422, json: async () => ({ message: "本文は出さない" }) };
    }
    return json({ id: "email_fake_1" });
  }
  throw new Error("unexpected fetch " + u);
};

function makeDeps(enabled) {
  return {
    env: {
      VERCEL_ENV: "preview",
      STRIPE_MODE: "test",
      STRIPE_CONNECT_RESTRICTED_KEY: "rk_test_fake",
      STORE_PAYMENT_ORIGIN: "https://preview.example.jp"
    },
    paymentEnabled: enabled,
    fetch: fakeFetch,
    getFirebaseAdminApp: () => ({}),
    getFirestore: () => getFirestore(),
    readRequestBody: (request) => request.body || {},
    resolveStoreUserActor: async (request) => ({
      ok: true,
      actor: { uid: request.uid || "u1", emailVerified: true }
    }),
    getActorEmail: async () => "owner@example.jp",
    now: () => NOW
  };
}

const res = () => ({
  code: 200, body: null, headers: {},
  status(c) { this.code = c; return this; },
  json(b) { this.body = b; return this; },
  setHeader(k, v) { this.headers[k] = v; },
  send(b) { this.body = b; return this; }
});
async function call(handler, body, deps, uid = "u1") {
  const r = res();
  const e = console.error; console.error = () => {};
  try { await handler({ method: "POST", headers: {}, body, query: {}, uid }, r, deps); }
  finally { console.error = e; }
  return r;
}

function seedStore(storeId, categoryCode = "handmade") {
  S.docs.set(`storeMembers/${storeId}_u1`, { storeId, uid: "u1", role: "owner", status: "active" });
  S.docs.set(`storeAccounts/${storeId}`, { registrationStatus: "active", enabled: true, storeName: "テスト工房" });
  S.docs.set(`storeProfiles/${storeId}`, { categoryCode, status: "published" });
  S.docs.set(`storeCustomPlans/${storeId}`, {
    ownerUid: "u1", status: "active", periodKind: "monthly",
    accessUntil: Timestamp.fromMillis(NOW + 30 * 24 * 3600 * 1000)
  });
  S.docs.set(`storeCustomProfiles/${storeId}`, {
    revision: 1, moderationStatus: "passed", story: "", links: [],
    menuItems: [{
      name: "シーグラスの置物", description: "", priceText: "3,000円", photo: null, allergens: [],
      saleEnabled: true, salePriceJpy: 3000, stock: 1, shippingJpy: 500
    }]
  });
}
seedStore("S1");
S.docs.set("storePayments/S1", {
  storeId: "S1", ownerUid: "u1", partnerUid: "p1", legal: LEGAL,
  termsConsent: { version: SP.STORE_PAYMENT_TERMS_VERSION, agreedAtMillis: NOW, agreedByUid: "u1" },
  accounts: { test: { accountId: "acct_123", cardPaymentsStatus: "active", cardPaymentsActive: true, state: "active" } }
});

// フラグオフ：全 mode 無効応答・購入ボタンなし
const offDeps = makeDeps(false);
const offStatus = await call(SP.handleStorePaymentStatus, { storeId: "S1" }, offDeps);
t("P28 フラグオフ：statusはpaymentEnabled:false",
  offStatus.code === 200 && offStatus.body.paymentEnabled === false, offStatus.body);
for (const [name, handler, body] of [
  ["onboard", SP.handleStorePaymentOnboardStart, { storeId: "S1" }],
  ["profileUpdate", SP.handleStorePaymentProfileUpdate, { storeId: "S1", legal: LEGAL }],
  ["orders", SP.handleStorePaymentOrders, { storeId: "S1" }],
  ["quote", SP.handlePublicStorePaymentQuote, { storeId: "S1", itemIndex: 0, quantity: 1 }],
  ["checkout", SP.handlePublicStorePaymentCheckout, { storeId: "S1", itemIndex: 0, quantity: 1, personalInfoConsent: true }]
]) {
  const r = await call(handler, body, offDeps);
  t("P29 フラグオフ：" + name + "は503 payment_disabled",
    r.code === 503 && r.body.reason === "payment_disabled", r.body);
}
t("P30 フラグオフ：公開決済情報はnull",
  (await SP.readPublicStorePayment(getFirestore(), "S1", offDeps)) === null);

const pageStore = {
  storeName: "テスト工房", categoryCode: "handmade", description: "工房です",
  photos: [], location: { prefecture: "沖縄県", city: "那覇市", formattedAddress: "沖縄県那覇市" },
  contact: {}, paymentMethodCodes: [], featureCodes: [], businessFormCodes: []
};
const pageCustom = { menuItems: [{ name: "シーグラスの置物", description: "", priceText: "3,000円", photoUrl: "", allergens: [] }], links: [], story: "" };
const htmlOff = PG.buildStorePageHtml("S1", pageStore, pageCustom, "ja", {});
t("P31 フラグオフ相当：店舗ページに購入ボタン・特商法表記が出ない",
  !htmlOff.includes("data-payment-buy=") && !htmlOff.includes("store-payment-legal"));

// 試験用に有効化
const deps = makeDeps(true);
const status = await call(SP.handleStorePaymentStatus, { storeId: "S1" }, deps);
t("P32 有効時：条件がそろえばeligible",
  status.code === 200 && status.body.eligible === true && status.body.accountState === "active", status.body);

const publicPayment = await SP.readPublicStorePayment(getFirestore(), "S1", deps);
t("P33 有効時：公開決済情報に商品と特商法表記",
  !!publicPayment && publicPayment.items[0].salePriceJpy === 3000
  && publicPayment.legal.address === "", publicPayment);
const htmlOn = PG.buildStorePageHtml("S1", pageStore, pageCustom, "ja", { payment: publicPayment });
t("P34 有効時：店舗ページに購入ボタン・返品条件・発送期限・特商法リンク",
  htmlOn.includes('data-payment-buy="0"') && htmlOn.includes("返品条件")
  && htmlOn.includes("注文後3営業日以内に発送") && htmlOn.includes('href="#store-payment-legal"'));
t("P35 有効時：請求開示方式では住所を出さない", !htmlOn.includes("那覇市テスト1-2-3"));

const quote = await call(SP.handlePublicStorePaymentQuote,
  { storeId: "S1", itemIndex: 0, quantity: 1 }, deps);
t("P36 見積もり：支払総額は価格＋送料",
  quote.code === 200 && quote.body.totalJpy === 3500 && quote.body.legal.sellerName.includes("山田太郎"), quote.body);

const noConsent = await call(SP.handlePublicStorePaymentCheckout, {
  storeId: "S1", itemIndex: 0, quantity: 1,
  buyerName: "購入者", buyerEmail: "buyer@example.jp", buyerPhone: "090-1111-2222",
  postalCode: "900-0000", address: "沖縄県那覇市テスト2-3-4"
}, deps);
t("P37 購入：個人情報提供の同意なしは拒否",
  noConsent.code === 400 && noConsent.body.reason === "personal_info_consent_required", noConsent.body);

stripeCalls.length = 0;
const checkout = await call(SP.handlePublicStorePaymentCheckout, {
  storeId: "S1", itemIndex: 0, quantity: 1, personalInfoConsent: true,
  buyerName: "購入者", buyerEmail: "buyer@example.jp", buyerPhone: "090-1111-2222",
  postalCode: "900-0000", address: "沖縄県那覇市テスト2-3-4"
}, deps);
t("P38 購入：Checkout URLを返す",
  checkout.code === 200 && checkout.body.checkoutUrl.startsWith("https://checkout.stripe.com/"), checkout.body);
const sessionCall = stripeCalls.find((c) => c.url.endsWith("/v1/checkout/sessions"));
t("P39 購入：直接請求（Stripe-Account）とapplication fee 1%",
  !!sessionCall && sessionCall.headers["Stripe-Account"] === "acct_123"
  && String(sessionCall.body).includes("application_fee_amount%5D=35"), sessionCall && sessionCall.body);
const orderId = checkout.body.orderId;
const reservedOrder = S.docs.get("storePaymentOrders/" + orderId);
t("P40 購入：在庫確保（reserved）として記録",
  !!reservedOrder && reservedOrder.status === "reserved" && reservedOrder.totalJpy === 3500, reservedOrder);

const secondCheckout = await call(SP.handlePublicStorePaymentCheckout, {
  storeId: "S1", itemIndex: 0, quantity: 1, personalInfoConsent: true,
  buyerName: "購入者2", buyerEmail: "buyer2@example.jp", buyerPhone: "090-1111-2222",
  postalCode: "900-0000", address: "沖縄県那覇市テスト2-3-4"
}, deps);
t("P41 在庫確保中は次の購入を受け付けない（一点物）",
  secondCheckout.code === 409, secondCheckout.body);

// Webhook：注文確定・在庫減算・パートナー報酬・冪等性
const completedEvent = {
  id: "evt_completed_1", type: "checkout.session.completed",
  data: { object: {
    id: "cs_test_fake", payment_status: "paid", payment_intent: "pi_fake",
    metadata: { machinau_order_id: orderId, machinau_store_id: "S1" },
    shipping_details: { name: "購入者", address: { postal_code: "900-0000", state: "沖縄県", city: "那覇市", line1: "テスト2-3-4" } }
  } }
};
const completed = await SP.processStorePaymentWebhookEvent(getFirestore(), completedEvent, deps);
const paidOrder = S.docs.get("storePaymentOrders/" + orderId);
t("P42 Webhook：注文確定（paid）",
  completed.ok && paidOrder.status === "paid" && paidOrder.stockDecremented === true, paidOrder);
t("P43 Webhook：在庫が減る",
  S.docs.get("storeCustomProfiles/S1").menuItems[0].stock === 0);
const reward = S.docs.get("storePaymentPartnerRewards/" + orderId);
t("P44 Webhook：パートナー報酬0.5%を記録",
  !!reward && reward.amountJpy === 17 && reward.partnerUid === "p1", reward);
const duplicate = await SP.processStorePaymentWebhookEvent(getFirestore(), completedEvent, deps);
t("P45 Webhook：同じイベントの再送は冪等（在庫は二重に減らない）",
  duplicate.duplicate === true && S.docs.get("storeCustomProfiles/S1").menuItems[0].stock === 0, duplicate);

const orders = await call(SP.handleStorePaymentOrders, { storeId: "S1" }, deps);
t("P46 店主の注文一覧に確定注文が出る",
  orders.code === 200 && orders.body.orders.length === 1
  && orders.body.orders[0].buyerEmail === "buyer@example.jp", orders.body);

// 注文通知メール：キー未設定ではスキップ記録、注文確定は止まらない
t("P46b 注文通知：APIキー未設定はスキップを記録",
  completed.orderNotificationState === "skipped_no_api_key"
  && S.docs.get("storePaymentOrders/" + orderId).orderNotificationState === "skipped_no_api_key"
  && resendCalls.length === 0, completed);
const depsWithMailKey = {
  ...deps, env: { ...deps.env, RESEND_API_KEY: "re_fake" }
};
const notified = await SP.sendOrderNotificationEmail(getFirestore(), orderId, depsWithMailKey);
const mailBody = resendCalls.length === 1 ? JSON.parse(resendCalls[0].body) : {};
t("P46c 注文通知：店主の連絡先へ送る",
  notified.orderNotificationState === "sent" && resendCalls.length === 1
  && mailBody.to[0] === "shop@example.jp"
  && mailBody.subject.startsWith("【マチナウ】新しい注文が入りました")
  && mailBody.text.includes("シーグラスの置物") && mailBody.text.includes("3,500円")
  && mailBody.text.includes(orderId), mailBody);
t("P46d 注文通知：購入者の住所・電話・メールを入れない",
  !mailBody.text.includes("テスト2-3-4") && !mailBody.text.includes("090-1111-2222")
  && !mailBody.text.includes("buyer@example.jp"), mailBody.text);
const notifiedAgain = await SP.sendOrderNotificationEmail(getFirestore(), orderId, depsWithMailKey);
t("P46e 注文通知：送信済みは二重に送らない",
  notifiedAgain.orderNotificationState === "already_sent" && resendCalls.length === 1, notifiedAgain);
// 送信失敗は記録に残り、再試行できる
S.docs.set("storePaymentOrders/" + orderId, {
  ...S.docs.get("storePaymentOrders/" + orderId), orderNotificationState: "failed"
});
resendErrorMode = true;
const notifyFailed = await SP.sendOrderNotificationEmail(getFirestore(), orderId, depsWithMailKey);
resendErrorMode = false;
t("P46f 注文通知：送信失敗を記録する",
  notifyFailed.orderNotificationState === "failed"
  && S.docs.get("storePaymentOrders/" + orderId).orderNotificationFailureStatus === 422,
  notifyFailed);

// Webhook：返金（application fee返還・パートナー差し引き）
stripeCalls.length = 0;
const refunded = await SP.processStorePaymentWebhookEvent(getFirestore(), {
  id: "evt_refunded_1", type: "charge.refunded",
  data: { object: {
    id: "ch_fake", amount: 3500, amount_refunded: 3500, application_fee: "fee_123",
    metadata: { machinau_order_id: orderId, machinau_store_id: "S1" }
  } }
}, deps);
const refundedOrder = S.docs.get("storePaymentOrders/" + orderId);
t("P47 返金：注文がrefundedになり取り分返還を記録",
  refunded.ok && refundedOrder.status === "refunded"
  && refundedOrder.applicationFeeRefundState === "refunded"
  && refundedOrder.applicationFeeRefundedJpy === 35, refundedOrder);
t("P48 返金：application fee返還をStripeへ明示的に依頼",
  stripeCalls.some((c) => c.url.includes("/v1/application_fees/fee_123/refunds")));
t("P49 返金：パートナー報酬を差し引き記録",
  S.docs.get("storePaymentPartnerRewards/" + orderId).status === "reversed");

// オンボーディング開始（新規店）
seedStore("S2");
stripeCalls.length = 0;
const onboard = await call(SP.handleStorePaymentOnboardStart, { storeId: "S2" }, deps);
t("P50 オンボーディング：リンクを返す",
  onboard.code === 200 && onboard.body.onboardingUrl.startsWith("https://connect.stripe.com/"), onboard.body);
const createCall = stripeCalls.find((c) => c.url.endsWith("/v2/core/accounts"));
const createBody = createCall ? JSON.parse(createCall.body) : {};
t("P51 オンボーディング：Accounts v2でfees/lossesともStripe",
  createBody.defaults.responsibilities.fees_collector === "stripe"
  && createBody.defaults.responsibilities.losses_collector === "stripe"
  && createBody.contact_email === "owner@example.jp"
  && createBody.configuration.recipient.capabilities.stripe_balance
    .stripe_transfers.requested === true, createBody);
t("P51b オンボーディング：版数と冪等キーが新しい形式",
  createCall.headers["Stripe-Version"] === "2026-11-18.endive"
  && createCall.headers["Idempotency-Key"]
    === "machinau-store-payment-account-20261118-test-S2", createCall.headers);
const linkCall = stripeCalls.find((c) => c.url.endsWith("/v2/core/account_links"));
const linkBody = linkCall ? JSON.parse(linkCall.body) : {};
t("P51c オンボーディング：リンクにconfigurationsを含めない",
  linkCall.headers["Stripe-Version"] === "2026-11-18.endive"
  && !("configurations" in linkBody.use_case.account_onboarding), linkBody);
t("P52 オンボーディング：連結アカウントを保存",
  S.docs.get("storePayments/S2").accounts.test.accountId === "acct_new1");

// 特商法＋同意の保存
const legalBad = await call(SP.handleStorePaymentProfileUpdate,
  { storeId: "S2", legal: { sellerName: "x" } }, deps);
t("P53 特商法保存：未入力は400", legalBad.code === 400 && legalBad.body.reason === "legal_incomplete", legalBad.body);
const legalOk = await call(SP.handleStorePaymentProfileUpdate, {
  storeId: "S2", legal: LEGAL, termsConsent: true,
  termsVersion: SP.STORE_PAYMENT_TERMS_VERSION
}, deps);
t("P54 特商法保存：入力完了＋同意で保存（本人確認前なのでeligibleではない）",
  legalOk.code === 200 && legalOk.body.conditions.legalComplete === true
  && legalOk.body.conditions.termsAgreed === true && legalOk.body.eligible === false, legalOk.body);

// handmade以外は決済セクション対象外
seedStore("S3", "gourmet");
const gourmetStatus = await call(SP.handleStorePaymentStatus, { storeId: "S3" }, deps);
t("P55 handmade以外は条件未達（カテゴリ）",
  gourmetStatus.body.eligible === false && gourmetStatus.body.missing.includes("handmadeCategory"), gourmetStatus.body);
const gourmetOnboard = await call(SP.handleStorePaymentOnboardStart, { storeId: "S3" }, deps);
t("P56 handmade以外はオンボーディング開始不可",
  gourmetOnboard.code === 403 && gourmetOnboard.body.reason === "category_not_supported", gourmetOnboard.body);

// Stripe 失敗時の切り分け情報（ステータス・type・code だけ。本文は出さない）
seedStore("S4");
stripeErrorMode = "account_create";
const createFailed = await call(SP.handleStorePaymentOnboardStart, { storeId: "S4" }, deps);
stripeErrorMode = "";
t("P56b アカウント作成失敗：stripeStatus/type/codeを返す",
  createFailed.code === 502
  && createFailed.body.reason === "stripe_account_create_failed"
  && createFailed.body.stripeStatus === 403
  && createFailed.body.stripeErrorType === "permission_error"
  && createFailed.body.stripeErrorCode === "account_create_forbidden", createFailed.body);
t("P56c アカウント作成失敗：Stripe応答本文は出さない",
  !JSON.stringify(createFailed.body).includes("本文は出さない"), createFailed.body);

seedStore("S5");
const onboardS5 = await call(SP.handleStorePaymentOnboardStart, { storeId: "S5" }, deps);
stripeErrorMode = "account_link";
const linkFailed = await call(SP.handleStorePaymentOnboardStart, { storeId: "S5" }, deps);
stripeErrorMode = "";
t("P56d リンク作成失敗：stripeStatus/typeを返し、安全でないcodeは空にする",
  onboardS5.code === 200
  && linkFailed.code === 502
  && linkFailed.body.reason === "stripe_onboarding_link_failed"
  && linkFailed.body.stripeStatus === 400
  && linkFailed.body.stripeErrorType === "invalid_request_error"
  && linkFailed.body.stripeErrorCode === "", linkFailed.body);

// 入口（moderate-submission の実ハンドラー）経由でも、専用キー未設定なら無効応答
// （本番で rk_live_ 未設定の間、フラグが true でも決済が動かないことの確認）
{
  const sa = (id) => JSON.stringify({ type: "service_account", project_id: id, private_key: "-----FAKE-KEY-FOR-TESTS-----" });
  Object.assign(process.env, {
    VERCEL_ENV: "preview",
    FIREBASE_SERVICE_ACCOUNT_KEY: sa("chikashoku-app"),
    FIREBASE_SERVICE_ACCOUNT_KEY_PREVIEW: sa("machinau-preview"),
    RATE_LIMIT_HMAC_SECRET: "fake-rate-limit-secret-for-tests"
  });
  const { default: handler } = await import("../api/moderate-submission.js?v=" + Date.now());
  const callHandler = async (body) => {
    const r = res();
    const e = console.error; console.error = () => {};
    try {
      await handler(
        { method: "POST", headers: { "content-type": "application/json" }, body, query: {} },
        r
      );
    } finally { console.error = e; }
    return r;
  };
  delete process.env.STRIPE_CONNECT_RESTRICTED_KEY;
  delete process.env.STRIPE_MODE;
  const viaStatus = await callHandler({ mode: "storePaymentStatus", storeId: "S1" });
  t("P60 入口経由：専用キー未設定ではpaymentEnabled:false",
    viaStatus.code === 200 && viaStatus.body.paymentEnabled === false, viaStatus.body);
  const viaCheckout = await callHandler({
    mode: "publicStorePaymentCheckout", storeId: "S1", itemIndex: 0, quantity: 1,
    personalInfoConsent: true
  });
  t("P61 入口経由：専用キー未設定では購入手続き503",
    viaCheckout.code === 503 && viaCheckout.body.reason === "connect_key_not_configured", viaCheckout.body);
}

// 静的ファイルの確認（購入画面・編集画面・ルール）
const checkoutHtml = readFileSync(join(ROOT, "checkout.html"), "utf8");
t("P57 checkout.html：法定6項目と同意欄がある",
  checkoutHtml.includes("checkout_payment_method") && checkoutHtml.includes("checkout_lead_time")
  && checkoutHtml.includes("checkout_application_period") && checkoutHtml.includes("checkout_return")
  && checkoutHtml.includes("personalInfoConsent") && checkoutHtml.includes("checkout_seller_note"));
const profileHtml = readFileSync(join(ROOT, "store-profile.html"), "utf8");
t("P58 store-profile.html：決済セクションは初期hidden",
  profileHtml.includes('id="paymentSection" hidden') && profileHtml.includes("storePaymentStatus"));
t("P58b store-profile.html：決済エラーにstripeStatus/type/codeを出す",
  profileHtml.includes('"stripeStatus=" + result.stripeStatus')
  && profileHtml.includes('"type=" + result.stripeErrorType')
  && profileHtml.includes('"code=" + result.stripeErrorCode'));
const rules = readFileSync(join(ROOT, "firestore.rules"), "utf8");
t("P59b expires_atは30分超・在庫確保はセッション期限より後",
  SP.STORE_PAYMENT_CHECKOUT_EXPIRES_MS > 30 * 60 * 1000
  && SP.STORE_PAYMENT_RESERVATION_MS > SP.STORE_PAYMENT_CHECKOUT_EXPIRES_MS);
t("P59c checkout.html：失敗表示に理由コードを出す",
  checkoutHtml.includes("reasonDetail(data)")
  && checkoutHtml.includes('" / stripeStatus=" + status'));
t("P59 firestore.rules：新規コレクションはブラウザ直接アクセス拒否",
  ["storePayments", "storePaymentOrders", "storePaymentPartnerRewards", "storePaymentWebhookEvents"]
    .every((name) => rules.includes("match /" + name + "/")));
const webhookJs = readFileSync(join(ROOT, "api/stripe-connect-webhook.js"), "utf8");
t("P62 Webhook：失敗理由を細分化しストリーム優先で読む",
  webhookJs.includes('"invalid_signature_body"')
  && webhookJs.includes("diagnoseStripeWebhookSignature")
  && webhookJs.indexOf("Symbol.asyncIterator") < webhookJs.indexOf("typeof request.body"));

console.log(`\nTOTAL ${pass + fail}  PASS ${pass}  FAIL ${fail}`);
process.exit(fail ? 1 : 0);
