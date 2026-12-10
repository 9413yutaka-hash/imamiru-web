// 2026-12-11代表決定｜店舗カード定期実行の信頼性改善(A+B)。
// A: GitHub Actions の schedule は毎時 :37(UTC)。B: Vercel Cron(3時間ごと :17 UTC)が
// GET mode=storeCustomPlanCronVercel を呼ぶ。本番環境・CRON_SECRET の一致・接続先が本番Firebaseの
// 確認がすべて通った時だけ既存の定期実行ハンドラへ委譲し、それ以外は実行せず失敗を返す(fail closed)。
// REAL moderate-submission handler on mocked firebase-admin. No network, no real services. Fake secrets.
// run: node --import ./tests/mockfa-occ/register.mjs tests/store-card-vercel-cron-test.mjs
import { REPO_URL } from "./_paths.mjs";
import { readFileSync } from "node:fs";
const sa = (id) => JSON.stringify({ type: "service_account", project_id: id, private_key: "-----FAKE-KEY-FOR-TESTS-----" });
const BILLING_SECRET = "fake-" + "billing-cron-secret-0001";
const VERCEL_SECRET = "fake-" + "vercel-cron-secret-0001";
Object.assign(process.env, {
  VERCEL_ENV: "production",
  FIREBASE_SERVICE_ACCOUNT_KEY: sa("chikashoku-app"),
  STORE_CARD_BILLING_CRON_SECRET: BILLING_SECRET,
  AI_COLLECT_CRON_SECRET: "fake-" + "collect-secret-0001",
  CRON_SECRET: VERCEL_SECRET,
  RATE_LIMIT_HMAC_SECRET: "fake-" + "rate-limit-secret-0001"
});
delete process.env.FIREBASE_SERVICE_ACCOUNT_KEY_PREVIEW;
const S = globalThis.__MOCK_DB = { docs: new Map(), writes: [], failAddFor: null, seq: 0 };
let networkCalls = 0;
globalThis.fetch = async (url) => { networkCalls++; throw new Error("unexpected network " + url); };
const jst = (y, mo, d, h = 0, mi = 0) => Date.UTC(y, mo - 1, d, h, mi) - 9 * 3600000;
let NOW = jst(2026, 12, 11, 10, 17);
Date.now = () => NOW;
const { default: handler } = await import(REPO_URL + "/api/moderate-submission.js?v=" + Date.now());

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 700) : ""}`); };
const res = () => ({ code: 200, body: null, headers: {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, setHeader(k, v) { this.headers[k] = v; }, send(b) { this.body = b; return this; }, end() { return this; } });
async function callVercelCron(headers = {}) {
  const r = res(); const e = console.error; console.error = () => {};
  try {
    await handler({ method: "GET", headers, body: undefined, query: { mode: "storeCustomPlanCronVercel" } }, r);
  } finally { console.error = e; }
  return r;
}
const runs = () => [...S.docs.entries()].filter(([k]) => k.startsWith("storeCustomPlanCronRuns/")).map(([, v]) => v);
const BEARER = { authorization: "Bearer " + VERCEL_SECRET };

// ---- ガード：実行しないケース ----
process.env.VERCEL_ENV = "preview";
let r = await callVercelCron(BEARER);
t("V1 Preview環境：403 vercel_cron_not_production・実行記録なし", r.code === 403 && r.body.reason === "vercel_cron_not_production" && runs().length === 0, r.body);
process.env.VERCEL_ENV = "production";

delete process.env.CRON_SECRET;
r = await callVercelCron(BEARER);
t("V2 CRON_SECRET未設定：503 vercel_cron_secret_not_configured・実行記録なし（未設定の間は動かない）", r.code === 503 && r.body.reason === "vercel_cron_secret_not_configured" && runs().length === 0, r.body);
process.env.CRON_SECRET = VERCEL_SECRET;

r = await callVercelCron({});
t("V3 Authorizationなし：401・実行記録なし", r.code === 401 && r.body.reason === "unauthorized" && runs().length === 0, r.body);

r = await callVercelCron({ authorization: "Bearer " + "fake-" + "wrong-secret-000000" });
t("V4 Bearer不一致：401・実行記録なし", r.code === 401 && r.body.reason === "unauthorized" && runs().length === 0, r.body);

process.env.FIREBASE_SERVICE_ACCOUNT_KEY = sa("machinau-preview");
r = await callVercelCron(BEARER);
t("V5 接続先が本番Firebaseでない：503 firebase_target_not_production・実行記録なし", r.code === 503 && r.body.reason === "firebase_target_not_production" && runs().length === 0, r.body);
process.env.FIREBASE_SERVICE_ACCOUNT_KEY = sa("chikashoku-app");

delete process.env.STORE_CARD_BILLING_CRON_SECRET;
r = await callVercelCron(BEARER);
t("V6 請求の合言葉が未設定：委譲先の既存検証で503 cron_secret_not_configured・実行記録なし", r.code === 503 && r.body.reason === "cron_secret_not_configured" && runs().length === 0, r.body);
process.env.STORE_CARD_BILLING_CRON_SECRET = BILLING_SECRET;

// ---- 委譲：本番＋正しい合言葉 ----
r = await callVercelCron(BEARER);
t("V7 本番＋正しいBearer＋接続先が本番：既存ハンドラへ委譲され200・実行記録1件・外部通信なし", r.code === 200 && r.body.success === true && runs().length === 1 && networkCalls === 0, r.body);

NOW = jst(2026, 12, 11, 13, 17);
r = await callVercelCron(BEARER);
t("V8 同じ日に再度呼ばれても200（冪等・二重に請求しない）", r.code === 200 && r.body.success === true && runs().length === 2, r.body);

// ---- 呼び出し経路の形 ----
const wf = readFileSync(new URL("../.github/workflows/store-card-plan-production.yml", import.meta.url), "utf8");
t("W1 GitHub Actions：毎時 :37(UTC)の1つだけ・検証ステップとconcurrencyは維持", /^\s*schedule:\n\s*- cron: "37 \* \* \* \*"/m.test(wf) && (wf.match(/^\s*-\s*cron:/gm) || []).length === 1 && wf.includes("store-card-plan-production.yml@refs/heads/main") && wf.includes('t.projectId==="chikashoku-app"') && /concurrency:\n  group: store-card-plan-production/.test(wf) && !/echo[^\n]*\$CRON_SECRET/.test(wf));

const vercel = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
t("W2 vercel.json：cronsは3時間ごと :17(UTC)で新modeを呼び、既存rewritesは維持", Array.isArray(vercel.crons) && vercel.crons.length === 1 && vercel.crons[0].path === "/api/moderate-submission?mode=storeCustomPlanCronVercel" && vercel.crons[0].schedule === "17 */3 * * *" && Array.isArray(vercel.rewrites) && vercel.rewrites.length === 7, vercel.crons);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
