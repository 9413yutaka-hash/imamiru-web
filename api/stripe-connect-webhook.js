// ==========================================================================
// マチナウ内決済（ハンドメイド限定）Stripe Connect Webhook 受信口
// ==========================================================================
// Stripe ダッシュボードで「連結アカウントのイベント」を受け取る Webhook として
// 登録する（直接請求のイベントは連結アカウント側で起きるため）。
// 対象イベント：checkout.session.completed / checkout.session.expired /
//               charge.refunded
// 署名検証（STRIPE_CONNECT_WEBHOOK_SECRET）が通らないものは受け付けない。
// フラグ（STORE_PAYMENT_ENABLED）がオフの間は 503 を返し、Stripe 側の
// 再送に任せる（注文を黙って落とさない）。
// 冪等性は api/_lib/store-payment.js 側（イベントID＋注文状態）で守る。
// ==========================================================================

import {
  cert,
  getApps,
  initializeApp
} from "firebase-admin/app";

import {
  getFirestore
} from "firebase-admin/firestore";

import {
  assertFirebaseTarget,
  readFirebaseServiceAccountText
} from "./_lib/firebase-target.js";

import {
  diagnoseStripeWebhookSignature,
  processStorePaymentWebhookEvent,
  readStorePaymentWebhookSecret
} from "./_lib/store-payment.js";

// 署名検証には生の本文が要るため、本文の自動解析を止める。
export const config = {
  api: {
    bodyParser: false
  }
};

function getFirebaseAdminApp() {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  const serviceAccountText = readFirebaseServiceAccountText(process.env);

  if (!serviceAccountText) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_KEY が設定されていません。");
  }

  let serviceAccount;

  try {
    serviceAccount = JSON.parse(serviceAccountText);
  } catch (error) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_KEY のJSON形式が正しくありません。");
  }

  assertFirebaseTarget(process.env, serviceAccount);

  return initializeApp({
    credential: cert(serviceAccount)
  });
}

async function readRawBody(request) {
  // ストリーム優先：request.body に触る前に生の本文を読む。
  // （bodyParser が効いて解析済みオブジェクトが入る環境でも、
  //   ストリームに残っていれば生の本文で署名検証できるようにする）
  if (request && typeof request[Symbol.asyncIterator] === "function") {
    const chunks = [];

    for await (const chunk of request) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    if (chunks.length > 0) {
      return Buffer.concat(chunks).toString("utf8");
    }
    // ストリームが空（既に消費済み等）の時だけ request.body を見る。
  }

  if (typeof request.body === "string") {
    return request.body;
  }
  if (Buffer.isBuffer(request.body)) {
    return request.body.toString("utf8");
  }
  if (request.body && typeof request.body === "object") {
    // 解析済みの本文では署名検証ができない（生の本文が要る）。
    return null;
  }

  return "";
}

export default async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");

  if (request.method !== "POST") {
    return response.status(405).json({ success: false, reason: "method_not_allowed" });
  }

  const secret = readStorePaymentWebhookSecret(process.env);

  if (secret === "") {
    return response.status(503).json({ success: false, reason: "webhook_not_configured" });
  }

  let rawBody = null;

  try {
    rawBody = await readRawBody(request);
  } catch (error) {
    rawBody = null;
  }

  const signatureHeader =
    request.headers && typeof request.headers["stripe-signature"] === "string"
      ? request.headers["stripe-signature"]
      : "";

  // 失敗理由を細分化して返す（診断用。シークレット値・署名値は出さない）。
  if (rawBody === null) {
    return response.status(400).json({ success: false, reason: "invalid_signature_body" });
  }

  const diagnosis = diagnoseStripeWebhookSignature(rawBody, signatureHeader, secret);

  if (!diagnosis.ok) {
    return response.status(400).json({ success: false, reason: diagnosis.reason });
  }

  let event = null;

  try {
    event = JSON.parse(rawBody);
  } catch (error) {
    event = null;
  }

  if (!event || typeof event.id !== "string" || typeof event.type !== "string") {
    return response.status(400).json({ success: false, reason: "invalid_event" });
  }

  try {
    const database = getFirestore(getFirebaseAdminApp());
    const result = await processStorePaymentWebhookEvent(database, event, {
      env: process.env,
      fetch: function(url, options) {
        return fetch(url, options);
      }
    });

    if (!result.ok) {
      // フラグオフ・設定不足の間は再送に任せる。
      return response.status(503).json({ success: false, reason: result.reason });
    }

    return response.status(200).json({ received: true });
  } catch (error) {
    console.error("店舗決済 Webhook：処理エラー：", error && error.message);
    return response.status(500).json({ success: false, reason: "server_error" });
  }
}
