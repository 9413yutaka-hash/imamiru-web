// ==========================================================================
// マチナウ内決済（ハンドメイド限定・試験導入）サーバー側
// ==========================================================================
// 設計書: payment-design-20261213.md / 規約案: payment-terms-draft-20261213.md
// （どちらも弁護士確認が前提。確認前に本番有効化しない）
//
// 安全装置（どれか1つでも満たさなければ決済機能そのものを止める）
//   ①コード内スイッチ STORE_PAYMENT_ENABLED（既定 false）。
//     false の間は全 mode が payment_disabled を返し、購入ボタンも出ない。
//   ②専用の環境変数 STRIPE_CONNECT_RESTRICTED_KEY（既存のカード登録用
//     STRIPE_RESTRICTED_KEY・請求用 STRIPE_CHARGE_RESTRICTED_KEY とは別。
//     互いに切り替えない）。
//   ③Production（VERCEL_ENV=production）では STRIPE_MODE="live" かつ
//     制限付き本番キー rk_live_ の時だけ。権限の広い sk_live_ は拒否する。
//     Production 以外はテストモードだけ（STRIPE_MODE="test"、
//     rk_test_ / sk_test_）。Preview（machinau-preview）で本番キーを使わない。
// キーの値はログ・応答・Firestore に一切出さない。Stripe の応答本文も出さない。
//
// 資金の流れ（運営口座に売上金を入れない）
//   購入者 → 店主の連結アカウント残高（直接請求 direct charges）
//   application fee 1% → 運営の Stripe 残高
//   地域パートナー 0.5% は決済資金の分配にせず、運営取り分のうち半分を
//   既存のパートナー報酬フロー（月まとめ）で払うための記録だけ残す。
// 連結アカウントは Accounts v2（fees/losses とも Stripe 責任・Express・JP）。
// 旧 type=express（レガシー）はプラットフォームが損失を負う形なので使わない。
//
// 保存先（サーバーの Admin SDK だけが読み書き。ブラウザ直接アクセスは拒否）
//   storePayments/{storeId}              店主の決済設定（連結アカウント・特商法表記・規約同意）
//   storePaymentOrders/{orderId}         注文（在庫確保→確定／解放、返金記録）
//   storePaymentPartnerRewards/{orderId} パートナー報酬の記録（1注文1件、冪等）
//   storePaymentWebhookEvents/{eventId}  Webhook の処理済み記録（冪等性）
// 商品（販売価格・在庫・送料）は既存の storeCustomProfiles.menuItems の拡張項目
// （saleEnabled / salePriceJpy / stock / shippingJpy）に持つ。
//
// 注文通知は Resend（環境変数 RESEND_API_KEY）で店主へ送る。キーが
// 未設定の間は送信をスキップし、注文にその旨を記録する（注文確定は止めない）。
// 購入者へのメールは Stripe の領収書メール（receipt_email）に任せる。
// このファイルは Vercel Function ではない（api/moderate-submission.js と
// api/stripe-connect-webhook.js から呼ばれる）。
// ==========================================================================

import {
  FieldValue
} from "firebase-admin/firestore";

import {
  createHmac,
  randomUUID,
  timingSafeEqual
} from "node:crypto";

import {
  requireVerifiedStoreUser
} from "./store-self-service.js";

import {
  isActiveOwner,
  isEditableStore,
  readStoreCardPlanActive
} from "./store-profile.js";

// ①コード内スイッチ。2026-12-13 代表指示でテストモード通し確認のため true。
// Production は専用キー（rk_live_）と STRIPE_MODE="live" が未設定の間は
// 環境変数（②③）の条件で無効のまま（connect_key_not_configured /
// mode_not_allowed）。Preview はテストキー設定済みで有効になる。
export const STORE_PAYMENT_ENABLED =
  true;

// 決済利用規約への同意の版（規約案 payment-terms-draft-20261213.md）。
// 弁護士確認後の確定文案で版を上げ、再同意を求めること。
export const STORE_PAYMENT_TERMS_VERSION =
  "store-payment-2026-12-13-draft";

export const STORE_PAYMENTS_COLLECTION =
  "storePayments";

export const STORE_PAYMENT_ORDERS_COLLECTION =
  "storePaymentOrders";

export const STORE_PAYMENT_PARTNER_REWARDS_COLLECTION =
  "storePaymentPartnerRewards";

export const STORE_PAYMENT_WEBHOOK_EVENTS_COLLECTION =
  "storePaymentWebhookEvents";

// ②決済専用のサーバーキーの環境変数（既存の2つとは別。互いに切り替えない）。
export const CONNECT_KEY_ENV_NAME =
  "STRIPE_CONNECT_RESTRICTED_KEY";

export const CONNECT_WEBHOOK_SECRET_ENV_NAME =
  "STRIPE_CONNECT_WEBHOOK_SECRET";

// 注文通知メール（Resend）。キーの値はコード・ログ・Firestore に出さない。
export const ORDER_NOTIFICATION_API_KEY_ENV_NAME = "RESEND_API_KEY";
export const ORDER_NOTIFICATION_FROM_ENV_NAME = "ORDER_NOTIFICATION_FROM_EMAIL";
const ORDER_NOTIFICATION_DEFAULT_FROM = "マチナウ <orders@machinau.jp>";
const ORDER_NOTIFICATION_CLAIM_STALE_MS = 10 * 60 * 1000;

// 運営取り分1%・地域パートナー0.5%（代表決定 2026-12-13）。
// 取引額（商品価格＋送料）に対して円未満切り捨て。
// 消費税の扱い（税込1%か税別1%か）は未決定（税理士確認）。確定したらここだけ直す。
export const STORE_PAYMENT_APPLICATION_FEE_RATE =
  0.01;

export const STORE_PAYMENT_PARTNER_REWARD_RATE =
  0.005;

// 商品の販売項目の範囲（store-custom-profile.js の検証と同じ値）。
export const STORE_PAYMENT_SALE_LIMITS = {
  salePriceJpyMin: 50,
  salePriceJpyMax: 1000000,
  stockMax: 9999,
  shippingJpyMax: 100000,
  quantityMax: 99
};

// 在庫確保の保持時間。Stripeセッション期限より後に切れるよう余裕を持たせる。
// （セッション期限と同時刻だと、Stripe到達時点で最小30分を割り毎回拒否される）
export const STORE_PAYMENT_RESERVATION_MS =
  40 * 60 * 1000;

// Stripe Checkout の expires_at は送信時点で30分〜24時間先が必須。
// 送信直前に「今から31分後」で計算し、最小値を確実に超える。
export const STORE_PAYMENT_CHECKOUT_EXPIRES_MS =
  31 * 60 * 1000;

const STORE_ACCOUNTS_COLLECTION = "storeAccounts";
const STORE_MEMBERS_COLLECTION = "storeMembers";
const STORE_PROFILES_COLLECTION = "storeProfiles";
const STORE_CUSTOM_PROFILES_COLLECTION = "storeCustomProfiles";

const STORE_ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;
const STRIPE_ACCOUNT_ID_PATTERN = /^acct_[A-Za-z0-9]{1,100}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-() ]{8,20}$/;

const STRIPE_API_BASE = "https://api.stripe.com";
const STRIPE_REQUEST_TIMEOUT_MS = 10000;
// Accounts v2 は JSON 形式。版を固定して、Stripe 側の既定変更に引きずられない。
// Express ダッシュボードで fees/losses とも Stripe 負担にする組み合わせは
// 2026-11-18.endive 以降で対応するため、それより古い版には戻さない。
const STRIPE_V2_VERSION = "2026-11-18.endive";

const DEFAULT_ORIGIN = "https://machinau.jp";

function sendError(response, status, reason, extra) {
  return response.status(status).json(
    Object.assign({ success: false, reason: reason }, extra || {})
  );
}

// Stripe のエラー切り分け用。キーや応答本文（message 等）は出さず、
// HTTP ステータスと、安全な文字だけの type/code だけを返す。
// 403（キー権限不足）と 400（前提条件・リクエスト内容）を画面で見分けられるようにする。
const STRIPE_ERROR_VALUE_PATTERN = /^[A-Za-z0-9_.-]{1,80}$/;

function safeStripeErrorValue(value) {
  return typeof value === "string" && STRIPE_ERROR_VALUE_PATTERN.test(value) ? value : "";
}

function stripeErrorExtra(result) {
  return {
    stripeStatus: result && typeof result.status === "number" ? result.status : 0,
    stripeErrorType: safeStripeErrorValue(result && result.type),
    stripeErrorCode: safeStripeErrorValue(result && result.code)
  };
}

function readNowMillis(deps) {
  return deps && typeof deps.now === "function" ? deps.now() : Date.now();
}

function readStoreId(body) {
  const storeId = body && typeof body.storeId === "string" ? body.storeId.trim() : "";
  return STORE_ID_PATTERN.test(storeId) ? storeId : "";
}

function readText(value, maxLength) {
  if (value === undefined || value === null) {
    return "";
  }
  if (typeof value !== "string") {
    return null;
  }
  const text = value.trim();
  return text.length <= maxLength ? text : null;
}

// ==========================================================================
// Stripe 設定の読み取り（安全装置①②③）
// options.enabled は試験でスイッチの値を差し替えるためだけの引数
// （省略時はコードのスイッチ。本番の部品は渡さない＝リクエストから指定できない）。
// キーの値は返り値の serverKey だけに入れ、呼び出し元はログに出さない。
// ==========================================================================
export function readStorePaymentConfig(env, options) {
  const source = env || {};
  const enabled =
    options && typeof options.enabled === "boolean"
      ? options.enabled
      : STORE_PAYMENT_ENABLED;

  if (enabled !== true) {
    return { ok: false, reason: "payment_disabled" };
  }

  const mode = typeof source.STRIPE_MODE === "string" ? source.STRIPE_MODE.trim() : "";
  const serverKey =
    typeof source[CONNECT_KEY_ENV_NAME] === "string"
      ? source[CONNECT_KEY_ENV_NAME].trim()
      : "";

  if (serverKey === "") {
    return { ok: false, reason: "connect_key_not_configured" };
  }

  if (source.VERCEL_ENV === "production") {
    if (mode !== "live") {
      return { ok: false, reason: "mode_not_allowed" };
    }
    if (!serverKey.startsWith("rk_live_")) {
      return { ok: false, reason: "server_key_not_restricted_live" };
    }
    return { ok: true, mode: "live", serverKey: serverKey };
  }

  // Production 以外はテストモードだけ（Preview で本番キーを使わない）。
  if (mode !== "test") {
    return { ok: false, reason: "mode_not_allowed" };
  }
  if (!serverKey.startsWith("rk_test_") && !serverKey.startsWith("sk_test_")) {
    return { ok: false, reason: "key_mode_mismatch" };
  }
  return { ok: true, mode: "test", serverKey: serverKey };
}

// Webhook の署名検証用シークレット。フラグがオフでも、署名が合わないものは
// 受け付けない（判定の順番は webhook 側で署名→フラグ）。
export function readStorePaymentWebhookSecret(env) {
  const source = env || {};
  const secret =
    typeof source[CONNECT_WEBHOOK_SECRET_ENV_NAME] === "string"
      ? source[CONNECT_WEBHOOK_SECRET_ENV_NAME].trim()
      : "";
  return secret.startsWith("whsec_") ? secret : "";
}

// 戻り先 URL の起点。Preview では STORE_PAYMENT_ORIGIN に Preview の URL を入れる
// （入れなければ本番ドメインへ戻る）。https だけ（試験用の localhost は http 可）。
export function readStorePaymentOrigin(env, deps) {
  const candidates = [
    deps && typeof deps.origin === "string" ? deps.origin : "",
    env && typeof env.STORE_PAYMENT_ORIGIN === "string" ? env.STORE_PAYMENT_ORIGIN : ""
  ];

  for (const candidate of candidates) {
    const value = candidate.trim().replace(/\/+$/, "");
    if (/^https:\/\/[A-Za-z0-9.-]+(?::\d+)?$/.test(value)) {
      return value;
    }
    if (/^http:\/\/(localhost|127\.0\.0\.1)(?::\d+)?$/.test(value)) {
      return value;
    }
  }
  return DEFAULT_ORIGIN;
}

// ==========================================================================
// 特商法表記の検証
// 必須：販売者名・住所・電話・返品条件・発送期限・問い合わせメール・
//       表示方式（display＝そのまま表示／on_request＝請求開示方式）
// 請求開示方式でも、運営側では住所・電話を把握するため入力自体は必須。
// ==========================================================================
export const STORE_PAYMENT_LEGAL_DISCLOSURE_MODES = ["display", "on_request"];

export function validateStorePaymentLegal(input) {
  const source = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const legal = {
    sellerName: readText(source.sellerName, 100),
    address: readText(source.address, 200),
    phone: readText(source.phone, 20),
    contactEmail: readText(source.contactEmail, 254),
    returnPolicy: readText(source.returnPolicy, 1000),
    shippingLeadTime: readText(source.shippingLeadTime, 200),
    disclosureMode:
      typeof source.disclosureMode === "string" ? source.disclosureMode.trim() : ""
  };
  const missing = [];

  if (!legal.sellerName) {
    missing.push("sellerName");
  }
  if (!legal.address) {
    missing.push("address");
  }
  if (!legal.phone || !PHONE_PATTERN.test(legal.phone)) {
    missing.push("phone");
  }
  if (!legal.contactEmail || !EMAIL_PATTERN.test(legal.contactEmail)) {
    missing.push("contactEmail");
  }
  if (!legal.returnPolicy) {
    missing.push("returnPolicy");
  }
  if (!legal.shippingLeadTime) {
    missing.push("shippingLeadTime");
  }
  if (!STORE_PAYMENT_LEGAL_DISCLOSURE_MODES.includes(legal.disclosureMode)) {
    missing.push("disclosureMode");
  }

  return { ok: missing.length === 0, legal: legal, missing: missing };
}

// 購入者へ見せる特商法表記（請求開示方式では住所・電話を出さず、
// 「請求があれば遅滞なく提供する」旨と受付先メールを出す）。
export function buildPublicStorePaymentLegal(legal) {
  const checked = validateStorePaymentLegal(legal);

  if (!checked.ok) {
    return null;
  }

  const value = checked.legal;
  const onRequest = value.disclosureMode === "on_request";

  return {
    sellerName: value.sellerName,
    address: onRequest ? "" : value.address,
    phone: onRequest ? "" : value.phone,
    contactEmail: value.contactEmail,
    returnPolicy: value.returnPolicy,
    shippingLeadTime: value.shippingLeadTime,
    disclosureMode: value.disclosureMode
  };
}

// ==========================================================================
// 商品（menuItems の拡張項目）の検証
// saleEnabled / salePriceJpy（税込・円）/ stock / shippingJpy（全国一律・円）
// 価格・在庫・送料のどれかが未設定なら購入不可（保存自体は下書きとして許す）。
// ==========================================================================
function readSaleInteger(value, min, max) {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  return Number.isInteger(value) && value >= min && value <= max ? value : undefined;
}

// 保存時の形の検証（store-custom-profile.js から使う）。
// 戻り値 { ok:true, sale:{saleEnabled,salePriceJpy,stock,shippingJpy} } | { ok:false }
export function validateSaleItemInput(item) {
  const source = item && typeof item === "object" ? item : {};
  const limits = STORE_PAYMENT_SALE_LIMITS;

  if (
    source.saleEnabled !== undefined &&
    source.saleEnabled !== null &&
    typeof source.saleEnabled !== "boolean"
  ) {
    return { ok: false };
  }

  const salePriceJpy = readSaleInteger(
    source.salePriceJpy, limits.salePriceJpyMin, limits.salePriceJpyMax
  );
  const stock = readSaleInteger(source.stock, 0, limits.stockMax);
  const shippingJpy = readSaleInteger(source.shippingJpy, 0, limits.shippingJpyMax);

  if (salePriceJpy === undefined || stock === undefined || shippingJpy === undefined) {
    return { ok: false };
  }

  return {
    ok: true,
    sale: {
      saleEnabled: source.saleEnabled === true,
      salePriceJpy: salePriceJpy,
      stock: stock,
      shippingJpy: shippingJpy
    }
  };
}

// 購入できる商品か。availableStock は在庫確保分を引いた購入可能数
// （渡されなければ stock そのもの）。
export function evaluateSaleItem(item, availableStock) {
  const checked = validateSaleItemInput(item);
  const reasons = [];

  if (!checked.ok) {
    return { purchasable: false, reasons: ["invalid_sale_item"], sale: null };
  }

  const sale = checked.sale;

  if (!sale.saleEnabled) {
    reasons.push("sale_not_enabled");
  }
  if (sale.salePriceJpy === null) {
    reasons.push("sale_price_not_set");
  }
  if (sale.stock === null) {
    reasons.push("stock_not_set");
  }
  if (sale.shippingJpy === null) {
    reasons.push("shipping_not_set");
  }

  const available =
    Number.isInteger(availableStock) ? availableStock : sale.stock;

  if (sale.stock !== null && (!Number.isInteger(available) || available <= 0)) {
    reasons.push("out_of_stock");
  }

  return {
    purchasable: reasons.length === 0,
    reasons: reasons,
    sale: sale,
    availableStock: Number.isInteger(available) ? Math.max(0, available) : 0
  };
}

// ==========================================================================
// 手数料計算（運営1%・パートナー0.5%、取引額＝商品価格×数量＋送料、円未満切り捨て）
// ==========================================================================
export function computeStorePaymentFees(totalJpy) {
  const total = Number.isInteger(totalJpy) && totalJpy > 0 ? totalJpy : 0;
  return {
    totalJpy: total,
    applicationFeeJpy: Math.floor(total * STORE_PAYMENT_APPLICATION_FEE_RATE),
    partnerRewardJpy: Math.floor(total * STORE_PAYMENT_PARTNER_REWARD_RATE)
  };
}

// ==========================================================================
// 有効化条件5つの判定（全部そろうまで購入ボタンは出ない）
//   1. 有料店舗カード契約中 2. handmade カテゴリ
//   3. Stripe 本人確認完了（card_payments 有効）
//   4. 特商法表記の入力完了 5. 決済利用規約への同意（現行の版）
// ==========================================================================
export function evaluateStorePaymentEligibility(input) {
  const source = input || {};
  const legal = validateStorePaymentLegal(source.legal);
  const consent = source.termsConsent || {};
  const conditions = {
    planActive: source.planActive === true,
    handmadeCategory: source.categoryCode === "handmade",
    cardPaymentsActive: source.cardPaymentsActive === true,
    legalComplete: legal.ok,
    termsAgreed:
      consent.version === STORE_PAYMENT_TERMS_VERSION &&
      Number.isFinite(consent.agreedAtMillis) &&
      consent.agreedAtMillis > 0
  };
  const missing = Object.keys(conditions).filter(function(key) {
    return conditions[key] !== true;
  });

  return {
    eligible: missing.length === 0,
    conditions: conditions,
    missing: missing,
    legalMissing: legal.missing
  };
}

// ==========================================================================
// Stripe Accounts v2 の応答から状態を読む
// card_payments が active なら本人確認完了（購入ボタンを出せる）。
// 状態表示：not_started（未作成）/ active / requirements_due（要追加情報）/
//           pending（審査中・未完了）
// ==========================================================================
export function readStripeAccountState(accountData) {
  const data = accountData && typeof accountData === "object" ? accountData : null;

  if (!data || typeof data.id !== "string" || !STRIPE_ACCOUNT_ID_PATTERN.test(data.id)) {
    return { accountId: "", cardPaymentsStatus: "", cardPaymentsActive: false, state: "not_started" };
  }

  const merchant =
    data.configuration && data.configuration.merchant ? data.configuration.merchant : {};
  const capabilities = merchant.capabilities || {};
  const cardPayments = capabilities.card_payments || {};
  const status = typeof cardPayments.status === "string" ? cardPayments.status : "";
  const requirements = data.requirements || {};
  const summary = requirements.summary || {};
  const deadline = summary.minimum_deadline || {};
  const deadlineStatus = typeof deadline.status === "string" ? deadline.status : "";
  const entries = Array.isArray(requirements.entries) ? requirements.entries : [];
  const actionRequired = entries.some(function(entry) {
    return entry && entry.awaiting_action_from === "user";
  });

  let state = "pending";
  if (status === "active") {
    state = "active";
  } else if (deadlineStatus === "currently_due" || deadlineStatus === "past_due" || actionRequired) {
    state = "requirements_due";
  }

  return {
    accountId: data.id,
    cardPaymentsStatus: status,
    cardPaymentsActive: status === "active",
    state: state
  };
}

// 連結アカウント作成のリクエスト本文（Accounts v2・JSON）。
// 設定は作成時に確定し後から変更できないため、設計書の固定値をここに集める。
export function buildConnectedAccountParams(input) {
  return {
    contact_email: input.contactEmail,
    dashboard: "express",
    identity: {
      country: "JP"
    },
    defaults: {
      responsibilities: {
        fees_collector: "stripe",
        losses_collector: "stripe"
      }
    },
    configuration: {
      merchant: {
        capabilities: {
          card_payments: { requested: true }
        }
      },
      recipient: {
        capabilities: {
          stripe_balance: {
            stripe_transfers: { requested: true }
          }
        }
      }
    },
    include: [
      "configuration.merchant",
      "configuration.recipient",
      "defaults",
      "identity",
      "requirements"
    ],
    metadata: {
      machinau_store_id: input.storeId
    }
  };
}

// オンボーディングリンク作成のリクエスト本文（Accounts v2・JSON）。
// 2026-09-30.endive 以降、configurations は廃止され、Stripe が
// アカウントの設定から収集対象を自動判定する。
export function buildAccountLinkParams(input) {
  return {
    account: input.accountId,
    use_case: {
      type: "account_onboarding",
      account_onboarding: {
        collection_options: {
          fields: "currently_due",
          future_requirements: "include"
        },
        refresh_url: input.refreshUrl,
        return_url: input.returnUrl
      }
    }
  };
}

// Checkout Session 作成のリクエスト（v1・form 形式）。
// 直接請求：Stripe-Account ヘッダーは呼び出し側で付ける。
// application_fee_amount で運営取り分1%を徴収する。カードのみ・国内配送先のみ。
export function buildCheckoutSessionParams(input) {
  const params = {
    mode: "payment",
    // endive（2026-09-30）以降 payment_method_types は廃止。カードのみは allowed_ で指定する。
    "allowed_payment_method_types[0]": "card",
    "line_items[0][quantity]": input.quantity,
    "line_items[0][price_data][currency]": "jpy",
    "line_items[0][price_data][unit_amount]": input.salePriceJpy,
    "line_items[0][price_data][product_data][name]": input.itemName,
    "shipping_address_collection[allowed_countries][0]": "JP",
    "phone_number_collection[enabled]": "true",
    customer_email: input.buyerEmail,
    "payment_intent_data[receipt_email]": input.buyerEmail,
    "payment_intent_data[application_fee_amount]": input.applicationFeeJpy,
    "payment_intent_data[metadata][machinau_order_id]": input.orderId,
    "payment_intent_data[metadata][machinau_store_id]": input.storeId,
    "metadata[machinau_order_id]": input.orderId,
    "metadata[machinau_store_id]": input.storeId,
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    expires_at: input.expiresAtSeconds,
    locale: "ja"
  };

  if (input.shippingJpy > 0) {
    params["line_items[1][quantity]"] = 1;
    params["line_items[1][price_data][currency]"] = "jpy";
    params["line_items[1][price_data][unit_amount]"] = input.shippingJpy;
    params["line_items[1][price_data][product_data][name]"] = "送料";
  }

  return params;
}

// ==========================================================================
// Stripe API 呼び出し（REST fetch。SDK は使わない）
// 失敗しても例外は投げず { ok:false, status, type, code } を返す
// （キー・応答本文はどこにも出さない）。
// ==========================================================================
function encodeStripeForm(params) {
  const form = new URLSearchParams();
  Object.keys(params || {}).forEach(function(key) {
    const value = params[key];
    if (value !== undefined && value !== null) {
      form.append(key, String(value));
    }
  });
  return form.toString();
}

// 決済で呼んでよい Stripe の操作（方法とパス）。これ以外は送らない。
export const STORE_PAYMENT_STRIPE_OPERATIONS = Object.freeze([
  { method: "POST", path: /^\/v2\/core\/accounts$/ },
  { method: "GET", path: /^\/v2\/core\/accounts\/acct_[A-Za-z0-9]{1,100}$/ },
  { method: "POST", path: /^\/v2\/core\/account_links$/ },
  { method: "POST", path: /^\/v1\/checkout\/sessions$/ },
  { method: "POST", path: /^\/v1\/application_fees\/fee_[A-Za-z0-9]{1,100}\/refunds$/ }
]);

export function isStorePaymentStripeOperation(method, path) {
  return STORE_PAYMENT_STRIPE_OPERATIONS.some(function(operation) {
    return operation.method === method && operation.path.test(String(path || ""));
  });
}

async function callStripeConnect(config, deps, method, path, params, options) {
  const opts = options || {};

  if (!config || config.ok !== true || !isStorePaymentStripeOperation(method, path)) {
    return { ok: false, status: 0, type: "stripe_operation_not_allowed", code: "" };
  }

  const abortController = new AbortController();
  const timeoutId = setTimeout(function() {
    abortController.abort();
  }, STRIPE_REQUEST_TIMEOUT_MS);

  const headers = {
    "Authorization": "Bearer " + config.serverKey
  };
  let url = STRIPE_API_BASE + path;
  let body;

  if (path.indexOf("/v2/") === 0) {
    headers["Stripe-Version"] = STRIPE_V2_VERSION;
  }
  if (opts.stripeAccount) {
    headers["Stripe-Account"] = opts.stripeAccount;
  }
  if (opts.idempotencyKey) {
    headers["Idempotency-Key"] = opts.idempotencyKey;
  }

  if (method === "GET") {
    const query = encodeStripeForm(params);
    if (query !== "") {
      url += "?" + query;
    }
  } else if (opts.json === true) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(params || {});
  } else {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = encodeStripeForm(params);
  }

  try {
    const fetchFn = deps && typeof deps.fetch === "function" ? deps.fetch : fetch;
    const stripeResponse = await fetchFn(url, {
      method: method,
      headers: headers,
      body: body,
      signal: abortController.signal
    });
    let data = null;

    try {
      data = await stripeResponse.json();
    } catch (error) {
      data = null;
    }

    if (!stripeResponse.ok || !data || data.error) {
      const stripeError = data && data.error ? data.error : {};
      return {
        ok: false,
        status: stripeResponse.status,
        type: typeof stripeError.type === "string" ? stripeError.type : "",
        code: typeof stripeError.code === "string" ? stripeError.code : ""
      };
    }

    return { ok: true, status: stripeResponse.status, data: data };
  } catch (error) {
    return { ok: false, status: 0, type: "network_error", code: "" };
  } finally {
    clearTimeout(timeoutId);
  }
}

// ==========================================================================
// 店舗の決済状態の読み取り（共通）
// ==========================================================================
function readPaymentAccountEntry(paymentData, mode) {
  const accounts =
    paymentData && paymentData.accounts && typeof paymentData.accounts === "object"
      ? paymentData.accounts
      : {};
  const entry = accounts[mode];
  return entry && typeof entry === "object" ? entry : {};
}

// 店主本人（メール確認済み・有効な owner・編集可能な店舗）か確かめる。
// だめなら null（応答は送信済み）。
async function requirePaymentStoreOwner(request, response, deps, database, storeId) {
  const actor = await requireVerifiedStoreUser(request, response, deps);

  if (!actor) {
    return null;
  }
  if (storeId === "") {
    sendError(response, 400, "invalid_input", { field: "storeId" });
    return null;
  }

  const snapshots = await Promise.all([
    database.collection(STORE_MEMBERS_COLLECTION).doc(storeId + "_" + actor.uid).get(),
    database.collection(STORE_ACCOUNTS_COLLECTION).doc(storeId).get()
  ]);

  // 他人の店舗・存在しない店舗は区別せず同じ応答にする（存在有無を漏らさない）。
  if (
    !snapshots[0].exists ||
    !isActiveOwner(snapshots[0].data(), actor.uid, storeId) ||
    !snapshots[1].exists
  ) {
    sendError(response, 404, "store_not_found");
    return null;
  }
  if (!isEditableStore(snapshots[1].data())) {
    sendError(response, 403, "store_not_editable");
    return null;
  }

  return actor;
}

// 有効化条件の判定材料を集める。refreshStripe が true で連結アカウントが
// ある時は Stripe へ状態を問い合わせ、保存済みの状態を更新する
// （問い合わせに失敗したら保存済みの状態で判定する＝購入ボタンを誤って出さない）。
async function loadStorePaymentContext(database, storeId, deps, config, refreshStripe) {
  const snapshots = await Promise.all([
    database.collection(STORE_PROFILES_COLLECTION).doc(storeId).get(),
    database.collection(STORE_PAYMENTS_COLLECTION).doc(storeId).get(),
    database.collection(STORE_CUSTOM_PROFILES_COLLECTION).doc(storeId).get()
  ]);
  const profile = snapshots[0].exists ? snapshots[0].data() || {} : {};
  const payment = snapshots[1].exists ? snapshots[1].data() || {} : {};
  const custom = snapshots[2].exists ? snapshots[2].data() || {} : {};
  const planActive = await readStoreCardPlanActive(database, storeId, readNowMillis(deps));
  const entry = readPaymentAccountEntry(payment, config.mode);
  let accountState = {
    accountId: typeof entry.accountId === "string" ? entry.accountId : "",
    cardPaymentsStatus:
      typeof entry.cardPaymentsStatus === "string" ? entry.cardPaymentsStatus : "",
    cardPaymentsActive: entry.cardPaymentsActive === true,
    state: typeof entry.state === "string" ? entry.state : "not_started"
  };

  if (refreshStripe && accountState.accountId !== "" && config.ok) {
    const result = await callStripeConnect(
      config,
      deps,
      "GET",
      "/v2/core/accounts/" + accountState.accountId,
      {
        "include[0]": "configuration.merchant",
        "include[1]": "requirements"
      }
    );

    if (result.ok) {
      accountState = readStripeAccountState(result.data);
      await savePaymentAccountState(database, storeId, config.mode, accountState, deps);
    }
  }

  const eligibility = evaluateStorePaymentEligibility({
    planActive: planActive,
    categoryCode: typeof profile.categoryCode === "string" ? profile.categoryCode : "",
    cardPaymentsActive: accountState.cardPaymentsActive,
    legal: payment.legal,
    termsConsent: payment.termsConsent
  });

  return {
    profile: profile,
    payment: payment,
    custom: custom,
    planActive: planActive,
    accountState: accountState,
    eligibility: eligibility
  };
}

async function savePaymentAccountState(database, storeId, mode, accountState, deps) {
  const accounts = {};
  accounts[mode] = {
    accountId: accountState.accountId,
    cardPaymentsStatus: accountState.cardPaymentsStatus,
    cardPaymentsActive: accountState.cardPaymentsActive,
    state: accountState.state,
    checkedAtMillis: readNowMillis(deps)
  };
  await database.collection(STORE_PAYMENTS_COLLECTION).doc(storeId).set(
    {
      storeId: storeId,
      accounts: accounts,
      updatedAt: FieldValue.serverTimestamp()
    },
    { merge: true }
  );
}

// フラグ・設定が無効な時の共通応答（全 mode 共通）。
function sendPaymentDisabled(response, config) {
  return sendError(response, 503, config.reason || "payment_disabled", {
    paymentEnabled: false
  });
}

function paymentConfigFromDeps(deps) {
  return readStorePaymentConfig(deps && deps.env, {
    enabled: deps && typeof deps.paymentEnabled === "boolean" ? deps.paymentEnabled : undefined
  });
}

// ==========================================================================
// mode: storePaymentStatus（店主本人。状態表示用）
// ==========================================================================
export async function handleStorePaymentStatus(request, response, deps) {
  try {
    const config = paymentConfigFromDeps(deps);

    if (!config.ok) {
      // 編集画面はこの応答で決済セクションを出さない（フラグオフ時は一切出さない）。
      return response.status(200).json({
        success: true,
        paymentEnabled: false,
        reason: config.reason
      });
    }

    const body = deps.readRequestBody(request);
    const storeId = readStoreId(body);
    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const actor = await requirePaymentStoreOwner(request, response, deps, database, storeId);

    if (!actor) {
      return;
    }

    const context = await loadStorePaymentContext(database, storeId, deps, config, true);
    const legal = validateStorePaymentLegal(context.payment.legal);

    return response.status(200).json({
      success: true,
      paymentEnabled: true,
      mode: config.mode,
      storeId: storeId,
      categoryCode:
        typeof context.profile.categoryCode === "string" ? context.profile.categoryCode : "",
      eligible: context.eligibility.eligible,
      conditions: context.eligibility.conditions,
      missing: context.eligibility.missing,
      accountState: context.accountState.state,
      cardPaymentsActive: context.accountState.cardPaymentsActive,
      legal: legal.ok || context.payment.legal ? context.payment.legal || null : null,
      legalMissing: legal.missing,
      termsVersion: STORE_PAYMENT_TERMS_VERSION,
      termsAgreed: context.eligibility.conditions.termsAgreed
    });
  } catch (error) {
    console.error("店舗決済：状態取得エラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}

// ==========================================================================
// mode: storePaymentOnboardStart（店主本人）
// 連結アカウントが無ければ作成し、オンボーディングリンクを返す。
// ==========================================================================
export async function handleStorePaymentOnboardStart(request, response, deps) {
  try {
    const config = paymentConfigFromDeps(deps);

    if (!config.ok) {
      return sendPaymentDisabled(response, config);
    }

    const body = deps.readRequestBody(request);
    const storeId = readStoreId(body);
    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const actor = await requirePaymentStoreOwner(request, response, deps, database, storeId);

    if (!actor) {
      return;
    }

    const context = await loadStorePaymentContext(database, storeId, deps, config, false);

    if (!context.eligibility.conditions.planActive) {
      return sendError(response, 403, "plan_not_active");
    }
    if (!context.eligibility.conditions.handmadeCategory) {
      return sendError(response, 403, "category_not_supported");
    }

    let accountId = context.accountState.accountId;

    if (accountId === "") {
      let contactEmail =
        typeof body.contactEmail === "string" ? body.contactEmail.trim() : "";

      if (!EMAIL_PATTERN.test(contactEmail) && typeof deps.getActorEmail === "function") {
        const actorEmail = await deps.getActorEmail(actor.uid);
        contactEmail = typeof actorEmail === "string" ? actorEmail.trim() : "";
      }
      if (!EMAIL_PATTERN.test(contactEmail)) {
        const legal = validateStorePaymentLegal(context.payment.legal);
        contactEmail = legal.legal.contactEmail || "";
      }
      if (!EMAIL_PATTERN.test(contactEmail)) {
        return sendError(response, 400, "invalid_input", { field: "contactEmail" });
      }

      const created = await callStripeConnect(
        config,
        deps,
        "POST",
        "/v2/core/accounts",
        buildConnectedAccountParams({ contactEmail: contactEmail, storeId: storeId }),
        {
          json: true,
          // 旧形式のリクエストで使ったキーと衝突しないよう、版数入りの新しい名前空間にする。
          // 店舗・モードごとに固定し、応答喪失時の再試行で二重作成しない。
          idempotencyKey:
            "machinau-store-payment-account-20261118-" + config.mode + "-" + storeId
        }
      );

      if (!created.ok) {
        return sendError(
          response,
          502,
          "stripe_account_create_failed",
          stripeErrorExtra(created)
        );
      }

      const accountState = readStripeAccountState(created.data);

      if (accountState.accountId === "") {
        return sendError(
          response,
          502,
          "stripe_account_create_failed",
          stripeErrorExtra(created)
        );
      }

      accountId = accountState.accountId;
      await database.collection(STORE_PAYMENTS_COLLECTION).doc(storeId).set(
        {
          storeId: storeId,
          ownerUid: actor.uid,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp()
        },
        { merge: true }
      );
      await savePaymentAccountState(database, storeId, config.mode, accountState, deps);
    }

    const origin = readStorePaymentOrigin(deps.env, deps);
    const returnUrl =
      origin + "/store-profile.html?store=" + encodeURIComponent(storeId) + "&payment=return";
    const link = await callStripeConnect(
      config,
      deps,
      "POST",
      "/v2/core/account_links",
      buildAccountLinkParams({
        accountId: accountId,
        refreshUrl: returnUrl,
        returnUrl: returnUrl
      }),
      { json: true }
    );

    if (!link.ok || typeof link.data.url !== "string" || link.data.url.indexOf("https://") !== 0) {
      return sendError(
        response,
        502,
        "stripe_onboarding_link_failed",
        stripeErrorExtra(link)
      );
    }

    return response.status(200).json({
      success: true,
      onboardingUrl: link.data.url,
      accountState: context.accountState.state
    });
  } catch (error) {
    console.error("店舗決済：オンボーディング開始エラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}

// ==========================================================================
// mode: storePaymentProfileUpdate（店主本人。特商法表記＋規約同意）
// { storeId, legal:{...}, termsConsent:true, termsVersion }
// ==========================================================================
export async function handleStorePaymentProfileUpdate(request, response, deps) {
  try {
    const config = paymentConfigFromDeps(deps);

    if (!config.ok) {
      return sendPaymentDisabled(response, config);
    }

    const body = deps.readRequestBody(request);
    const storeId = readStoreId(body);
    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const actor = await requirePaymentStoreOwner(request, response, deps, database, storeId);

    if (!actor) {
      return;
    }

    const context = await loadStorePaymentContext(database, storeId, deps, config, false);

    if (!context.eligibility.conditions.handmadeCategory) {
      return sendError(response, 403, "category_not_supported");
    }

    const legal = validateStorePaymentLegal(body.legal);

    if (!legal.ok) {
      return sendError(response, 400, "legal_incomplete", { missing: legal.missing });
    }

    const update = {
      storeId: storeId,
      ownerUid: actor.uid,
      legal: legal.legal,
      updatedAt: FieldValue.serverTimestamp()
    };

    if (body.termsConsent === true) {
      if (body.termsVersion !== STORE_PAYMENT_TERMS_VERSION) {
        return sendError(response, 400, "terms_version_mismatch");
      }
      update.termsConsent = {
        version: STORE_PAYMENT_TERMS_VERSION,
        agreedAtMillis: readNowMillis(deps),
        agreedByUid: actor.uid
      };
    }

    await database.collection(STORE_PAYMENTS_COLLECTION).doc(storeId).set(update, { merge: true });

    const after = await loadStorePaymentContext(database, storeId, deps, config, false);

    return response.status(200).json({
      success: true,
      eligible: after.eligibility.eligible,
      conditions: after.eligibility.conditions,
      missing: after.eligibility.missing
    });
  } catch (error) {
    console.error("店舗決済：特商法表記の保存エラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}

// ==========================================================================
// mode: storePaymentOrders（店主本人。注文一覧）
// 注文通知メールとあわせて、発送に必要な情報はこの一覧で確認する。
// ==========================================================================
export async function handleStorePaymentOrders(request, response, deps) {
  try {
    const config = paymentConfigFromDeps(deps);

    if (!config.ok) {
      return sendPaymentDisabled(response, config);
    }

    const body = deps.readRequestBody(request);
    const storeId = readStoreId(body);
    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const actor = await requirePaymentStoreOwner(request, response, deps, database, storeId);

    if (!actor) {
      return;
    }

    const snapshot = await database
      .collection(STORE_PAYMENT_ORDERS_COLLECTION)
      .where("storeId", "==", storeId)
      .limit(100)
      .get();
    const orders = snapshot.docs
      .map(function(doc) {
        const order = doc.data() || {};
        return {
          orderId: doc.id,
          status: typeof order.status === "string" ? order.status : "",
          itemName: typeof order.itemName === "string" ? order.itemName : "",
          quantity: Number.isInteger(order.quantity) ? order.quantity : 0,
          totalJpy: Number.isInteger(order.totalJpy) ? order.totalJpy : 0,
          applicationFeeJpy:
            Number.isInteger(order.applicationFeeJpy) ? order.applicationFeeJpy : 0,
          refundedJpy: Number.isInteger(order.refundedJpy) ? order.refundedJpy : 0,
          buyerName: typeof order.buyerName === "string" ? order.buyerName : "",
          buyerEmail: typeof order.buyerEmail === "string" ? order.buyerEmail : "",
          buyerPhone: typeof order.buyerPhone === "string" ? order.buyerPhone : "",
          shippingAddress:
            order.shippingAddress && typeof order.shippingAddress === "object"
              ? order.shippingAddress
              : null,
          createdAtMillis: Number.isFinite(order.createdAtMillis) ? order.createdAtMillis : 0,
          paidAtMillis: Number.isFinite(order.paidAtMillis) ? order.paidAtMillis : 0,
          orderNotificationState:
            typeof order.orderNotificationState === "string"
              ? order.orderNotificationState
              : ""
        };
      })
      .filter(function(order) {
        return order.status === "paid" || order.status === "refunded" ||
          order.status === "partially_refunded";
      })
      .sort(function(a, b) {
        return b.createdAtMillis - a.createdAtMillis;
      });

    return response.status(200).json({ success: true, orders: orders });
  } catch (error) {
    console.error("店舗決済：注文一覧エラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}

// ==========================================================================
// 購入者向け（公開）
// ==========================================================================

// 有効な在庫確保（未期限切れの reserved 注文）の数量を商品ごとに数える。
async function readReservedQuantities(database, storeId, nowMillis) {
  const snapshot = await database
    .collection(STORE_PAYMENT_ORDERS_COLLECTION)
    .where("storeId", "==", storeId)
    .where("status", "==", "reserved")
    .limit(200)
    .get();
  const reserved = new Map();

  snapshot.docs.forEach(function(doc) {
    const order = doc.data() || {};
    if (
      Number.isInteger(order.itemIndex) &&
      Number.isInteger(order.quantity) &&
      Number.isFinite(order.reservationExpiresAtMillis) &&
      order.reservationExpiresAtMillis > nowMillis
    ) {
      reserved.set(
        order.itemIndex,
        (reserved.get(order.itemIndex) || 0) + order.quantity
      );
    }
  });

  return reserved;
}

// 店舗ページ用：購入ボタンを出してよい商品と特商法表記だけを返す。
// フラグオフ・条件未達なら null（一切出さない）。
export async function readPublicStorePayment(database, storeId, deps) {
  const config = paymentConfigFromDeps(deps);

  if (!config.ok || !STORE_ID_PATTERN.test(String(storeId || ""))) {
    return null;
  }

  try {
    const context = await loadStorePaymentContext(database, storeId, deps, config, false);

    if (!context.eligibility.eligible) {
      return null;
    }

    const legal = buildPublicStorePaymentLegal(context.payment.legal);
    const menuItems = Array.isArray(context.custom.menuItems) ? context.custom.menuItems : [];
    const reserved = await readReservedQuantities(database, storeId, readNowMillis(deps));
    const items = {};

    menuItems.forEach(function(item, index) {
      const sale = validateSaleItemInput(item).sale;
      const available = sale && sale.stock !== null
        ? sale.stock - (reserved.get(index) || 0)
        : 0;
      const evaluated = evaluateSaleItem(item, available);

      if (evaluated.purchasable) {
        items[index] = {
          itemIndex: index,
          salePriceJpy: evaluated.sale.salePriceJpy,
          shippingJpy: evaluated.sale.shippingJpy,
          availableStock: evaluated.availableStock
        };
      }
    });

    if (Object.keys(items).length === 0 || !legal) {
      return null;
    }

    return { legal: legal, items: items };
  } catch (error) {
    console.error("店舗決済：公開情報の読み取りエラー：", error && error.message);
    return null;
  }
}

// 最終確認画面（checkout.html）用の見積もり。金額はサーバーが決める。
async function loadCheckoutQuote(database, storeId, itemIndex, quantity, deps, config) {
  const context = await loadStorePaymentContext(database, storeId, deps, config, false);

  if (!context.eligibility.eligible) {
    return { ok: false, status: 403, reason: "payment_not_available" };
  }

  const menuItems = Array.isArray(context.custom.menuItems) ? context.custom.menuItems : [];
  const item = menuItems[itemIndex];

  if (!item || typeof item.name !== "string" || item.name.trim() === "") {
    return { ok: false, status: 404, reason: "item_not_found" };
  }

  const reserved = await readReservedQuantities(database, storeId, readNowMillis(deps));
  const sale = validateSaleItemInput(item).sale;
  const available = sale && sale.stock !== null
    ? sale.stock - (reserved.get(itemIndex) || 0)
    : 0;
  const evaluated = evaluateSaleItem(item, available);

  if (!evaluated.purchasable) {
    return { ok: false, status: 409, reason: "item_not_purchasable", reasons: evaluated.reasons };
  }
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > STORE_PAYMENT_SALE_LIMITS.quantityMax ||
    quantity > evaluated.availableStock
  ) {
    return { ok: false, status: 409, reason: "quantity_not_available" };
  }

  const totalJpy = evaluated.sale.salePriceJpy * quantity + evaluated.sale.shippingJpy;
  const fees = computeStorePaymentFees(totalJpy);

  return {
    ok: true,
    context: context,
    item: item,
    itemName: item.name.trim(),
    sale: evaluated.sale,
    availableStock: evaluated.availableStock,
    quantity: quantity,
    totalJpy: totalJpy,
    fees: fees,
    legal: buildPublicStorePaymentLegal(context.payment.legal)
  };
}

function readCheckoutInput(body) {
  const itemIndex = body && Number.isInteger(body.itemIndex) ? body.itemIndex : -1;
  const quantity =
    body && body.quantity === undefined ? 1
      : body && Number.isInteger(body.quantity) ? body.quantity : 0;
  return { storeId: readStoreId(body), itemIndex: itemIndex, quantity: quantity };
}

// mode: publicStorePaymentQuote（公開・読み取りだけ。最終確認画面の表示用）
export async function handlePublicStorePaymentQuote(request, response, deps) {
  try {
    const config = paymentConfigFromDeps(deps);

    if (!config.ok) {
      return sendPaymentDisabled(response, config);
    }

    const input = readCheckoutInput(deps.readRequestBody(request));

    if (input.storeId === "" || input.itemIndex < 0) {
      return sendError(response, 400, "invalid_input");
    }

    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const quote = await loadCheckoutQuote(
      database, input.storeId, input.itemIndex, input.quantity, deps, config
    );

    if (!quote.ok) {
      return sendError(response, quote.status, quote.reason, { reasons: quote.reasons || [] });
    }

    return response.status(200).json({
      success: true,
      storeId: input.storeId,
      itemIndex: input.itemIndex,
      itemName: quote.itemName,
      quantity: quote.quantity,
      salePriceJpy: quote.sale.salePriceJpy,
      shippingJpy: quote.sale.shippingJpy,
      totalJpy: quote.totalJpy,
      availableStock: quote.availableStock,
      legal: quote.legal
    });
  } catch (error) {
    console.error("店舗決済：見積もりエラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}

// mode: publicStorePaymentCheckout（公開。最終確認後のセッション作成）
// 個人情報提供への同意（personalInfoConsent）が必須。
// 在庫確保（reserved 注文の作成）→ Stripe Checkout Session 作成の順。
// Session 作成に失敗したら確保を解放（released）する。
export async function handlePublicStorePaymentCheckout(request, response, deps) {
  try {
    const config = paymentConfigFromDeps(deps);

    if (!config.ok) {
      return sendPaymentDisabled(response, config);
    }

    const body = deps.readRequestBody(request);
    const input = readCheckoutInput(body);

    if (input.storeId === "" || input.itemIndex < 0) {
      return sendError(response, 400, "invalid_input");
    }
    if (body.personalInfoConsent !== true) {
      return sendError(response, 400, "personal_info_consent_required");
    }

    const buyerName = readText(body.buyerName, 100);
    const buyerEmail = readText(body.buyerEmail, 254);
    const buyerPhone = readText(body.buyerPhone, 20);
    const postalCode = readText(body.postalCode, 10);
    const address = readText(body.address, 300);

    if (
      !buyerName || !buyerEmail || !EMAIL_PATTERN.test(buyerEmail) ||
      !buyerPhone || !PHONE_PATTERN.test(buyerPhone) ||
      !postalCode || !/^[0-9]{3}-?[0-9]{4}$/.test(postalCode) ||
      !address
    ) {
      return sendError(response, 400, "invalid_input", { field: "buyer" });
    }

    const database = deps.getFirestore(deps.getFirebaseAdminApp());

    // 在庫確保の連打防止（同じ送信元・同じ店舗で10秒に1回まで）。
    if (
      typeof deps.claimRateLimit === "function" &&
      typeof deps.hashClientIpAddress === "function" &&
      typeof deps.computeRateLimitIdentifier === "function"
    ) {
      const allowed = await deps.claimRateLimit(
        database,
        "storeRegistrationRateLimits",
        deps.computeRateLimitIdentifier(
          "storePaymentCheckout",
          deps.hashClientIpAddress(request) + ":" + input.storeId
        ),
        10 * 1000
      );

      if (!allowed) {
        return sendError(response, 429, "rate_limited");
      }
    }

    const nowMillis = readNowMillis(deps);
    const orderId = "ord_" + randomUUID().replace(/-/g, "");
    const reservationExpiresAtMillis = nowMillis + STORE_PAYMENT_RESERVATION_MS;

    // 在庫確保はトランザクションの中で再確認する（同時購入の競合対策）。
    // 条件判定・金額はトランザクション外の見積もりと食い違ったら止める。
    const quote = await loadCheckoutQuote(
      database, input.storeId, input.itemIndex, input.quantity, deps, config
    );

    if (!quote.ok) {
      return sendError(response, quote.status, quote.reason, { reasons: quote.reasons || [] });
    }

    const accountId = quote.context.accountState.accountId;

    if (!STRIPE_ACCOUNT_ID_PATTERN.test(accountId)) {
      return sendError(response, 403, "payment_not_available");
    }

    const reservedOutcome = await database.runTransaction(async function(transaction) {
      const customRef = database.collection(STORE_CUSTOM_PROFILES_COLLECTION).doc(input.storeId);
      const customSnapshot = await transaction.get(customRef);
      const custom = customSnapshot.exists ? customSnapshot.data() || {} : {};
      const menuItems = Array.isArray(custom.menuItems) ? custom.menuItems : [];
      const item = menuItems[input.itemIndex];
      const ordersQuery = database
        .collection(STORE_PAYMENT_ORDERS_COLLECTION)
        .where("storeId", "==", input.storeId)
        .where("status", "==", "reserved")
        .limit(200);
      const ordersSnapshot = await transaction.get(ordersQuery);
      let reservedQuantity = 0;

      ordersSnapshot.docs.forEach(function(doc) {
        const order = doc.data() || {};
        if (
          order.itemIndex === input.itemIndex &&
          Number.isInteger(order.quantity) &&
          Number.isFinite(order.reservationExpiresAtMillis) &&
          order.reservationExpiresAtMillis > nowMillis
        ) {
          reservedQuantity += order.quantity;
        }
      });

      const sale = validateSaleItemInput(item).sale;
      const available = sale && sale.stock !== null ? sale.stock - reservedQuantity : 0;
      const evaluated = evaluateSaleItem(item, available);

      if (
        !evaluated.purchasable ||
        input.quantity > evaluated.availableStock ||
        evaluated.sale.salePriceJpy !== quote.sale.salePriceJpy ||
        evaluated.sale.shippingJpy !== quote.sale.shippingJpy ||
        !item || item.name !== quote.item.name
      ) {
        return { ok: false };
      }

      transaction.set(database.collection(STORE_PAYMENT_ORDERS_COLLECTION).doc(orderId), {
        orderId: orderId,
        storeId: input.storeId,
        itemIndex: input.itemIndex,
        itemName: quote.itemName,
        quantity: input.quantity,
        salePriceJpy: quote.sale.salePriceJpy,
        shippingJpy: quote.sale.shippingJpy,
        totalJpy: quote.totalJpy,
        applicationFeeJpy: quote.fees.applicationFeeJpy,
        partnerRewardJpy: quote.fees.partnerRewardJpy,
        partnerUid:
          typeof quote.context.payment.partnerUid === "string"
            ? quote.context.payment.partnerUid
            : "",
        stripeAccountId: accountId,
        stripeMode: config.mode,
        status: "reserved",
        buyerName: buyerName,
        buyerEmail: buyerEmail,
        buyerPhone: buyerPhone,
        shippingAddress: { postalCode: postalCode, address: address, country: "JP" },
        personalInfoConsentAtMillis: nowMillis,
        reservationExpiresAtMillis: reservationExpiresAtMillis,
        createdAtMillis: nowMillis,
        updatedAt: FieldValue.serverTimestamp()
      });

      return { ok: true };
    });

    if (!reservedOutcome.ok) {
      return sendError(response, 409, "item_not_purchasable");
    }

    const origin = readStorePaymentOrigin(deps.env, deps);
    const session = await callStripeConnect(
      config,
      deps,
      "POST",
      "/v1/checkout/sessions",
      buildCheckoutSessionParams({
        orderId: orderId,
        storeId: input.storeId,
        itemName: quote.itemName,
        quantity: input.quantity,
        salePriceJpy: quote.sale.salePriceJpy,
        shippingJpy: quote.sale.shippingJpy,
        applicationFeeJpy: quote.fees.applicationFeeJpy,
        buyerEmail: buyerEmail,
        successUrl: origin + "/checkout.html?result=success&store=" + encodeURIComponent(input.storeId),
        cancelUrl: origin + "/checkout.html?result=cancel&store=" + encodeURIComponent(input.storeId) +
          "&item=" + input.itemIndex,
        expiresAtSeconds: Math.floor((readNowMillis(deps) + STORE_PAYMENT_CHECKOUT_EXPIRES_MS) / 1000)
      }),
      {
        stripeAccount: accountId,
        idempotencyKey: "machinau-store-payment-checkout-" + orderId
      }
    );

    const orderRef = database.collection(STORE_PAYMENT_ORDERS_COLLECTION).doc(orderId);

    if (!session.ok || typeof session.data.url !== "string" || session.data.url.indexOf("https://") !== 0) {
      // 失敗時は在庫確保を解放する。
      await orderRef.set(
        { status: "released", releasedReason: "checkout_session_failed", updatedAt: FieldValue.serverTimestamp() },
        { merge: true }
      );
      return sendError(response, 502, "stripe_checkout_failed", { stripeStatus: session.status });
    }

    await orderRef.set(
      {
        stripeCheckoutSessionId: typeof session.data.id === "string" ? session.data.id : "",
        updatedAt: FieldValue.serverTimestamp()
      },
      { merge: true }
    );

    return response.status(200).json({
      success: true,
      orderId: orderId,
      checkoutUrl: session.data.url
    });
  } catch (error) {
    console.error("店舗決済：購入手続きエラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}

// ==========================================================================
// Webhook（api/stripe-connect-webhook.js から呼ばれる）
// ==========================================================================

// Stripe-Signature ヘッダーの検証（t=...,v1=...）。許容ずれ5分。
// 失敗時は理由を細分化して返す（診断用。シークレット値・署名値は出さない）。
// reason: invalid_signature_header（ヘッダー欠落・形式不正）
//         invalid_signature_timestamp（時刻ずれ5分超）
//         invalid_signature_mismatch（HMAC不一致）
export function diagnoseStripeWebhookSignature(rawBody, signatureHeader, secret, nowSeconds) {
  if (typeof rawBody !== "string" || typeof signatureHeader !== "string" || !secret) {
    return { ok: false, reason: "invalid_signature_header" };
  }

  let timestamp = "";
  const signatures = [];

  signatureHeader.split(",").forEach(function(part) {
    const pair = part.trim().split("=");
    if (pair[0] === "t") {
      timestamp = pair[1] || "";
    } else if (pair[0] === "v1") {
      signatures.push(pair[1] || "");
    }
  });

  const timestampSeconds = Number(timestamp);

  if (!/^\d+$/.test(timestamp) || signatures.length === 0) {
    return { ok: false, reason: "invalid_signature_header" };
  }

  const now = Number.isInteger(nowSeconds) ? nowSeconds : Math.floor(Date.now() / 1000);

  if (Math.abs(now - timestampSeconds) > 300) {
    return { ok: false, reason: "invalid_signature_timestamp" };
  }

  const expected = createHmac("sha256", secret)
    .update(timestamp + "." + rawBody, "utf8")
    .digest("hex");
  const expectedBuffer = Buffer.from(expected, "utf8");

  const matched = signatures.some(function(signature) {
    const candidate = Buffer.from(signature, "utf8");
    return candidate.length === expectedBuffer.length &&
      timingSafeEqual(candidate, expectedBuffer);
  });

  return matched
    ? { ok: true, reason: "" }
    : { ok: false, reason: "invalid_signature_mismatch" };
}

export function verifyStripeWebhookSignature(rawBody, signatureHeader, secret, nowSeconds) {
  return diagnoseStripeWebhookSignature(rawBody, signatureHeader, secret, nowSeconds).ok;
}

function readOrderIdFromMetadata(object) {
  const metadata = object && object.metadata ? object.metadata : {};
  const orderId = typeof metadata.machinau_order_id === "string" ? metadata.machinau_order_id : "";
  return /^ord_[A-Za-z0-9]{1,64}$/.test(orderId) ? orderId : "";
}


// ==========================================================================
// 注文通知メール（Resend）
// checkout.session.completed で注文が確定した時、特商法表記の問い合わせ
// メール（店主の連絡先）へ送る。購入者の住所・電話・メールは入れない
// （発送情報は管理画面の注文一覧で確認する形にし、転送で漏れる経路を作らない）。
// 二重送信防止：注文の orderNotificationState をトランザクションで
// "sending" に確保してから送る。sent は再送しない。skipped / failed は
// Webhook 再送時に再試行できる。送信の成否で注文確定は止めない。
// ==========================================================================
export function buildOrderNotificationEmail(order, orderId, origin) {
  const itemName = typeof order.itemName === "string" && order.itemName !== ""
    ? order.itemName : "商品";
  const quantity = Number.isInteger(order.quantity) ? order.quantity : 0;
  const totalJpy = Number.isInteger(order.totalJpy) ? order.totalJpy : 0;
  const paidAtMillis = Number.isFinite(order.paidAtMillis) && order.paidAtMillis > 0
    ? order.paidAtMillis
    : (Number.isFinite(order.createdAtMillis) ? order.createdAtMillis : 0);
  const paidAtText = paidAtMillis > 0
    ? new Intl.DateTimeFormat("ja-JP", {
        timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", hour12: false
      }).format(new Date(paidAtMillis))
    : "";
  const storeId = typeof order.storeId === "string" ? order.storeId : "";
  const ordersUrl = origin + "/store-profile.html" +
    (storeId !== "" ? "?store=" + encodeURIComponent(storeId) : "");
  const subjectItem = itemName.replace(/[\r\n]+/g, " ").slice(0, 60);
  return {
    subject: "【マチナウ】新しい注文が入りました（" + subjectItem + "）",
    text: [
      "新しい注文が入りました。",
      "",
      "商品名：" + itemName,
      "数量：" + quantity,
      "金額：" + totalJpy.toLocaleString("ja-JP") + "円（商品＋送料）",
      "注文番号：" + orderId,
      paidAtText !== "" ? "注文日時：" + paidAtText : "",
      "",
      "発送先などの詳しい情報は、管理画面の注文一覧でご確認ください。",
      ordersUrl,
      "",
      "※このメールは注文のお知らせです。購入者への連絡・発送は店主様からお願いいたします。"
    ].filter(function(line, index, lines) {
      return line !== "" || (index > 0 && lines[index - 1] !== "");
    }).join("\n")
  };
}

export async function sendOrderNotificationEmail(database, orderId, deps) {
  const nowMillis = readNowMillis(deps);
  const env = deps && deps.env ? deps.env : {};
  const apiKey = typeof env[ORDER_NOTIFICATION_API_KEY_ENV_NAME] === "string"
    ? env[ORDER_NOTIFICATION_API_KEY_ENV_NAME].trim() : "";
  const from = typeof env[ORDER_NOTIFICATION_FROM_ENV_NAME] === "string" &&
      env[ORDER_NOTIFICATION_FROM_ENV_NAME].trim() !== ""
    ? env[ORDER_NOTIFICATION_FROM_ENV_NAME].trim()
    : ORDER_NOTIFICATION_DEFAULT_FROM;
  const orderRef = database.collection(STORE_PAYMENT_ORDERS_COLLECTION).doc(orderId);
  let claimHeld = false;

  try {
    // 送信権を確保する（sent / 送信中は送らない）。
    const claimed = await database.runTransaction(async function(transaction) {
      const orderSnapshot = await transaction.get(orderRef);
      if (!orderSnapshot.exists) {
        return { state: "order_not_found" };
      }
      const order = orderSnapshot.data() || {};
      if (order.status !== "paid" && order.status !== "refunded" &&
          order.status !== "partially_refunded") {
        return { state: "not_paid" };
      }
      const state = typeof order.orderNotificationState === "string"
        ? order.orderNotificationState : "";
      const claimedAt = Number.isFinite(order.orderNotificationClaimedAtMillis)
        ? order.orderNotificationClaimedAtMillis : 0;
      if (state === "sent") {
        return { state: "already_sent" };
      }
      if (state === "sending" && nowMillis - claimedAt < ORDER_NOTIFICATION_CLAIM_STALE_MS) {
        return { state: "already_sending" };
      }
      const paymentSnapshot = await transaction.get(
        database.collection(STORE_PAYMENTS_COLLECTION).doc(order.storeId)
      );
      const payment = paymentSnapshot.exists ? paymentSnapshot.data() || {} : {};
      const legal = validateStorePaymentLegal(payment.legal);
      const recipient = legal.legal && typeof legal.legal.contactEmail === "string"
        ? legal.legal.contactEmail : "";
      transaction.set(orderRef, {
        orderNotificationState: "sending",
        orderNotificationClaimedAtMillis: nowMillis,
        updatedAt: FieldValue.serverTimestamp()
      }, { merge: true });
      return { state: "claimed", order: order, recipient: recipient };
    });

    if (claimed.state !== "claimed") {
      return { ok: true, orderNotificationState: claimed.state };
    }
    claimHeld = true;

    const record = async function(fields) {
      await orderRef.set(
        Object.assign({}, fields, { updatedAt: FieldValue.serverTimestamp() }),
        { merge: true }
      );
    };

    if (apiKey === "") {
      await record({
        orderNotificationState: "skipped_no_api_key",
        orderNotificationSkippedAtMillis: nowMillis
      });
      return { ok: true, orderNotificationState: "skipped_no_api_key" };
    }
    if (!EMAIL_PATTERN.test(claimed.recipient)) {
      await record({
        orderNotificationState: "failed_no_recipient",
        orderNotificationFailedAtMillis: nowMillis
      });
      return { ok: true, orderNotificationState: "failed_no_recipient" };
    }

    const email = buildOrderNotificationEmail(
      claimed.order, orderId, readStorePaymentOrigin(env, deps)
    );
    const fetchFn = deps && typeof deps.fetch === "function" ? deps.fetch : fetch;
    const abortController = new AbortController();
    const timeoutId = setTimeout(function() { abortController.abort(); }, 10000);
    let status = 0;
    let providerId = "";
    try {
      const resendResponse = await fetchFn("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + apiKey,
          "Content-Type": "application/json",
          "Idempotency-Key": "machinau-order-notification-" + orderId
        },
        body: JSON.stringify({
          from: from, to: [claimed.recipient],
          subject: email.subject, text: email.text
        }),
        signal: abortController.signal
      });
      status = typeof resendResponse.status === "number" ? resendResponse.status : 0;
      if (resendResponse.ok) {
        try {
          const data = await resendResponse.json();
          providerId = data && typeof data.id === "string" ? data.id.slice(0, 100) : "";
        } catch (error) { providerId = ""; }
      }
    } finally {
      clearTimeout(timeoutId);
    }

    if (status >= 200 && status < 300) {
      await record({
        orderNotificationState: "sent",
        orderNotificationSentAtMillis: nowMillis,
        orderNotificationProviderId: providerId
      });
      return { ok: true, orderNotificationState: "sent" };
    }
    await record({
      orderNotificationState: "failed",
      orderNotificationFailedAtMillis: nowMillis,
      orderNotificationFailureStatus: status
    });
    return { ok: true, orderNotificationState: "failed" };
  } catch (error) {
    // 通知の失敗で注文確定を止めない。確保できていない時は記録も触らない
    // （送信済みの記録を failed で上書きして二重送信の元にしない）。
    if (!claimHeld) {
      return { ok: true, orderNotificationState: "failed" };
    }
    try {
      await orderRef.set({
        orderNotificationState: "failed",
        orderNotificationFailedAtMillis: nowMillis,
        updatedAt: FieldValue.serverTimestamp()
      }, { merge: true });
    } catch (recordError) { /* 記録も失敗したら注文一覧で気づく形に任せる */ }
    return { ok: true, orderNotificationState: "failed" };
  }
}

// checkout.session.completed：注文確定・在庫減算・パートナー報酬記録。
// 冪等性：イベントIDの記録と注文状態の両方で二重処理を防ぐ。
async function handleCheckoutCompleted(database, event, deps) {
  const session = event.data && event.data.object ? event.data.object : {};
  const orderId = readOrderIdFromMetadata(session);

  if (orderId === "" || session.payment_status !== "paid") {
    return { handled: false, reason: "not_paid_or_unknown_order" };
  }

  const nowMillis = readNowMillis(deps);
  const outcome = await database.runTransaction(async function(transaction) {
    const eventRef = database
      .collection(STORE_PAYMENT_WEBHOOK_EVENTS_COLLECTION)
      .doc(event.id);
    const eventSnapshot = await transaction.get(eventRef);

    if (eventSnapshot.exists) {
      return { duplicate: true };
    }

    const orderRef = database.collection(STORE_PAYMENT_ORDERS_COLLECTION).doc(orderId);
    const orderSnapshot = await transaction.get(orderRef);

    if (!orderSnapshot.exists) {
      transaction.set(eventRef, {
        eventId: event.id, type: event.type, result: "order_not_found",
        processedAtMillis: nowMillis
      });
      return { handled: false };
    }

    const order = orderSnapshot.data() || {};

    if (order.status === "paid" || order.status === "refunded" ||
        order.status === "partially_refunded") {
      transaction.set(eventRef, {
        eventId: event.id, type: event.type, result: "already_paid",
        processedAtMillis: nowMillis
      });
      return { duplicate: true };
    }

    // 在庫減算（商品の並びが変わっていたら名前で探す。見つからなければ
    // 注文確定は止めない＝決済済みのため。記録に残す）。
    let stockDecremented = false;
    const customRef = database.collection(STORE_CUSTOM_PROFILES_COLLECTION).doc(order.storeId);
    const customSnapshot = await transaction.get(customRef);

    if (customSnapshot.exists) {
      const custom = customSnapshot.data() || {};
      const menuItems = Array.isArray(custom.menuItems) ? custom.menuItems.slice() : [];
      let index = Number.isInteger(order.itemIndex) ? order.itemIndex : -1;

      if (!menuItems[index] || menuItems[index].name !== order.itemName) {
        index = menuItems.findIndex(function(item) {
          return item && item.name === order.itemName;
        });
      }

      if (index >= 0 && Number.isInteger(menuItems[index].stock)) {
        menuItems[index] = Object.assign({}, menuItems[index], {
          stock: Math.max(0, menuItems[index].stock - (order.quantity || 0))
        });
        transaction.set(
          customRef,
          {
            menuItems: menuItems,
            revision: (Number.isInteger(custom.revision) ? custom.revision : 0) + 1,
            updatedAt: FieldValue.serverTimestamp()
          },
          { merge: true }
        );
        stockDecremented = true;
      }
    }

    const shipping = session.shipping_details || session.customer_details || {};
    const shippingAddress = shipping.address || {};

    transaction.set(
      orderRef,
      {
        status: "paid",
        paidAtMillis: nowMillis,
        stockDecremented: stockDecremented,
        stripeCheckoutSessionId: typeof session.id === "string" ? session.id : "",
        stripePaymentIntentId:
          typeof session.payment_intent === "string" ? session.payment_intent : "",
        buyerName:
          typeof shipping.name === "string" && shipping.name !== ""
            ? shipping.name
            : order.buyerName || "",
        shippingAddress: {
          postalCode:
            typeof shippingAddress.postal_code === "string"
              ? shippingAddress.postal_code
              : (order.shippingAddress || {}).postalCode || "",
          address: [
            shippingAddress.state,
            shippingAddress.city,
            shippingAddress.line1,
            shippingAddress.line2
          ].filter(function(part) { return typeof part === "string" && part !== ""; }).join(" ") ||
            (order.shippingAddress || {}).address || "",
          country: "JP"
        },
        updatedAt: FieldValue.serverTimestamp()
      },
      { merge: true }
    );

    // パートナー報酬の記録（担当パートナーがいる店だけ。1注文1件で冪等）。
    if (
      typeof order.partnerUid === "string" && order.partnerUid !== "" &&
      Number.isInteger(order.partnerRewardJpy) && order.partnerRewardJpy > 0
    ) {
      transaction.set(
        database.collection(STORE_PAYMENT_PARTNER_REWARDS_COLLECTION).doc(orderId),
        {
          orderId: orderId,
          storeId: order.storeId,
          partnerUid: order.partnerUid,
          amountJpy: order.partnerRewardJpy,
          status: "recorded",
          createdAtMillis: nowMillis,
          updatedAt: FieldValue.serverTimestamp()
        },
        { merge: true }
      );
    }

    transaction.set(eventRef, {
      eventId: event.id, type: event.type, result: "paid",
      processedAtMillis: nowMillis
    });

    return { handled: true };
  });

  // 注文通知メール（失敗しても注文確定は止めない）。
  // 既に確定済みの注文への再送でも、未送信ならここで送り直せる。
  const notification = await sendOrderNotificationEmail(database, orderId, deps);
  return Object.assign({}, outcome, {
    orderNotificationState: notification.orderNotificationState
  });
}

// checkout.session.expired：在庫確保の解放。
async function handleCheckoutExpired(database, event, deps) {
  const session = event.data && event.data.object ? event.data.object : {};
  const orderId = readOrderIdFromMetadata(session);

  if (orderId === "") {
    return { handled: false };
  }

  const nowMillis = readNowMillis(deps);
  const outcome = await database.runTransaction(async function(transaction) {
    const eventRef = database
      .collection(STORE_PAYMENT_WEBHOOK_EVENTS_COLLECTION)
      .doc(event.id);
    const eventSnapshot = await transaction.get(eventRef);

    if (eventSnapshot.exists) {
      return { duplicate: true };
    }

    const orderRef = database.collection(STORE_PAYMENT_ORDERS_COLLECTION).doc(orderId);
    const orderSnapshot = await transaction.get(orderRef);
    const order = orderSnapshot.exists ? orderSnapshot.data() || {} : null;

    if (order && order.status === "reserved") {
      transaction.set(
        orderRef,
        { status: "released", releasedReason: "checkout_expired", updatedAt: FieldValue.serverTimestamp() },
        { merge: true }
      );
    }
    transaction.set(eventRef, {
      eventId: event.id, type: event.type, result: "expired",
      processedAtMillis: nowMillis
    });
    return { handled: true };
  });

  return outcome;
}

// charge.refunded：返金記録・application fee の返還・パートナー報酬の差し引き記録。
// application fee は自動では戻らないため、明示的に返金する（設計書5章）。
// 返還額は返金割合に応じて切り捨て。全額返金なら全額返す。
async function handleChargeRefunded(database, event, deps, config) {
  const charge = event.data && event.data.object ? event.data.object : {};
  const orderId = readOrderIdFromMetadata(charge);
  const amount = Number.isInteger(charge.amount) ? charge.amount : 0;
  const amountRefunded = Number.isInteger(charge.amount_refunded) ? charge.amount_refunded : 0;

  if (orderId === "" || amount <= 0 || amountRefunded <= 0) {
    return { handled: false, reason: "unknown_order" };
  }

  const nowMillis = readNowMillis(deps);
  const prepared = await database.runTransaction(async function(transaction) {
    const eventRef = database
      .collection(STORE_PAYMENT_WEBHOOK_EVENTS_COLLECTION)
      .doc(event.id);
    const eventSnapshot = await transaction.get(eventRef);

    if (eventSnapshot.exists) {
      return { duplicate: true };
    }

    const orderRef = database.collection(STORE_PAYMENT_ORDERS_COLLECTION).doc(orderId);
    const orderSnapshot = await transaction.get(orderRef);

    if (!orderSnapshot.exists) {
      transaction.set(eventRef, {
        eventId: event.id, type: event.type, result: "order_not_found",
        processedAtMillis: nowMillis
      });
      return { handled: false };
    }

    const order = orderSnapshot.data() || {};
    const applicationFeeJpy =
      Number.isInteger(order.applicationFeeJpy) ? order.applicationFeeJpy : 0;
    const feeRefundTargetJpy = amountRefunded >= amount
      ? applicationFeeJpy
      : Math.floor(applicationFeeJpy * amountRefunded / amount);
    const feeRefundedJpy =
      Number.isInteger(order.applicationFeeRefundedJpy) ? order.applicationFeeRefundedJpy : 0;
    const feeRefundDueJpy = Math.max(0, feeRefundTargetJpy - feeRefundedJpy);
    const partnerRewardJpy =
      Number.isInteger(order.partnerRewardJpy) ? order.partnerRewardJpy : 0;
    const partnerAdjustmentJpy = amountRefunded >= amount
      ? partnerRewardJpy
      : Math.floor(partnerRewardJpy * amountRefunded / amount);

    transaction.set(
      orderRef,
      {
        status: amountRefunded >= amount ? "refunded" : "partially_refunded",
        refundedJpy: amountRefunded,
        applicationFeeRefundDueJpy: feeRefundDueJpy,
        applicationFeeId:
          typeof charge.application_fee === "string" ? charge.application_fee : "",
        refundedAtMillis: nowMillis,
        updatedAt: FieldValue.serverTimestamp()
      },
      { merge: true }
    );

    // パートナー報酬は返金分を差し引く（翌月調整の元記録）。
    if (typeof order.partnerUid === "string" && order.partnerUid !== "" && partnerAdjustmentJpy > 0) {
      transaction.set(
        database.collection(STORE_PAYMENT_PARTNER_REWARDS_COLLECTION).doc(orderId),
        {
          status: amountRefunded >= amount ? "reversed" : "partially_reversed",
          adjustmentJpy: -partnerAdjustmentJpy,
          updatedAt: FieldValue.serverTimestamp()
        },
        { merge: true }
      );
    }

    transaction.set(eventRef, {
      eventId: event.id, type: event.type, result: "refunded_recorded",
      processedAtMillis: nowMillis
    });

    return {
      handled: true,
      feeRefundDueJpy: feeRefundDueJpy,
      applicationFeeId: typeof charge.application_fee === "string" ? charge.application_fee : ""
    };
  });

  if (!prepared.handled || prepared.feeRefundDueJpy <= 0) {
    return prepared;
  }

  // application fee の返還（Stripe への明示的な返金）。
  // 失敗したら注文に未返還として残し、運営が手動で返す（記録は消さない）。
  if (!/^fee_[A-Za-z0-9]{1,100}$/.test(prepared.applicationFeeId)) {
    await database.collection(STORE_PAYMENT_ORDERS_COLLECTION).doc(orderId).set(
      { applicationFeeRefundState: "fee_id_unknown", updatedAt: FieldValue.serverTimestamp() },
      { merge: true }
    );
    return Object.assign({}, prepared, { feeRefundState: "fee_id_unknown" });
  }

  const refund = await callStripeConnect(
    config,
    deps,
    "POST",
    "/v1/application_fees/" + prepared.applicationFeeId + "/refunds",
    { amount: prepared.feeRefundDueJpy },
    { idempotencyKey: "machinau-store-payment-fee-refund-" + event.id }
  );

  const orderRef = database.collection(STORE_PAYMENT_ORDERS_COLLECTION).doc(orderId);
  const orderSnapshot = await orderRef.get();
  const order = orderSnapshot.exists ? orderSnapshot.data() || {} : {};
  const alreadyRefunded =
    Number.isInteger(order.applicationFeeRefundedJpy) ? order.applicationFeeRefundedJpy : 0;

  await orderRef.set(
    refund.ok
      ? {
          applicationFeeRefundedJpy: alreadyRefunded + prepared.feeRefundDueJpy,
          applicationFeeRefundDueJpy: 0,
          applicationFeeRefundState: "refunded",
          updatedAt: FieldValue.serverTimestamp()
        }
      : {
          applicationFeeRefundState: "refund_failed",
          updatedAt: FieldValue.serverTimestamp()
        },
    { merge: true }
  );

  return Object.assign({}, prepared, {
    feeRefundState: refund.ok ? "refunded" : "refund_failed"
  });
}

// Webhook イベントの処理（署名検証は呼び出し側）。
export async function processStorePaymentWebhookEvent(database, event, deps) {
  const config = paymentConfigFromDeps(deps);

  if (!config.ok) {
    return { ok: false, reason: config.reason };
  }
  if (!event || typeof event.id !== "string" || typeof event.type !== "string") {
    return { ok: false, reason: "invalid_event" };
  }

  if (event.type === "checkout.session.completed") {
    return Object.assign({ ok: true }, await handleCheckoutCompleted(database, event, deps));
  }
  if (event.type === "checkout.session.expired") {
    return Object.assign({ ok: true }, await handleCheckoutExpired(database, event, deps));
  }
  if (event.type === "charge.refunded") {
    return Object.assign(
      { ok: true },
      await handleChargeRefunded(database, event, deps, config)
    );
  }

  return { ok: true, handled: false, reason: "ignored_event_type" };
}
