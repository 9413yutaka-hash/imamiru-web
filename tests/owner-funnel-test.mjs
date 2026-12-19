// 店主登録ファネル計測（owner-funnel.js）
// 1. 本番ドメインでのみ GA4 を読み込む（Preview・localhost では読み込まない）
// 2. UTM を受け取り sessionStorage に覚え、以降のステップと内部リンクへ引き継ぐ
// 3. 個人情報らしい値（メール等）や想定外の形の値は送らない
// 4. shop.html / store-account.html / store-profile.html が計測を読み込み、
//    主要ステップ（閲覧・CTA・アカウント作成・店舗登録・カード登録・公開・有料申込）を送る
// run: node tests/owner-funnel-test.mjs
import { REPO_ROOT } from "./_paths.mjs";
import { readFileSync } from "node:fs";
import vm from "node:vm";

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && d !== "" ? " :: " + JSON.stringify(d).slice(0, 500) : ""}`); };

const code = readFileSync(REPO_ROOT + "/owner-funnel.js", "utf8");

function runFunnel({ hostname, search = "", stored = null, links = [] }) {
  const appended = [];
  const storage = new Map(stored ? [[stored[0], stored[1]]] : []);
  const linkObjects = links.map((href) => ({
    href,
    getAttribute(name) { return name === "href" ? this.href : null; },
    setAttribute(name, value) { if (name === "href") this.href = value; },
  }));
  const ctx = {
    URLSearchParams,
    Date,
    console,
    sessionStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
    },
    document: {
      readyState: "complete",
      head: { appendChild: (el) => appended.push(el) },
      createElement: (tag) => ({ tag }),
      querySelectorAll: () => linkObjects,
      addEventListener: () => {},
    },
  };
  ctx.window = ctx;
  ctx.location = { hostname, search };
  ctx.window.location = ctx.location;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return { ctx, appended, storage, linkObjects };
}

// 1. production host loads GA4 once
{
  const r = runFunnel({ hostname: "machinau.jp", search: "?utm_source=email&utm_medium=outreach&utm_campaign=owner_202612" });
  t("1 production host loads gtag.js once", r.appended.length === 1 && /googletagmanager\.com\/gtag\/js\?id=G-PGM7GNVQX8/.test(r.appended[0].src), r.appended);
  t("1 gtag defined and funnel sender exposed", typeof r.ctx.gtag === "function" && typeof r.ctx.machinauOwnerFunnel === "function");
  r.ctx.machinauOwnerFunnel("account_created");
  const events = r.ctx.dataLayer.map((a) => Array.from(a)).filter((a) => a[0] === "event");
  t("2 step event carries funnel_step and UTM", events.length === 1 && events[0][1] === "owner_funnel_step" &&
    events[0][2].funnel_step === "account_created" && events[0][2].utm_source === "email" &&
    events[0][2].utm_medium === "outreach" && events[0][2].utm_campaign === "owner_202612", events);
  t("2 UTM remembered in sessionStorage", /owner_202612/.test(r.storage.get("machinauOwnerUtm") || ""), [...r.storage.entries()]);
}

// 2. stored UTM reused on later pages + propagated to internal links only
{
  const stored = ["machinauOwnerUtm", JSON.stringify({ utm_source: "email", utm_campaign: "owner_202612" })];
  const r = runFunnel({
    hostname: "machinau.jp",
    stored,
    links: ["store-account.html?view=signup", "https://lin.ee/zjtyOaQ", "terms.html", "store-account.html?utm_source=other"],
  });
  r.ctx.machinauOwnerFunnel("store_published", { plan_tier: "free" });
  const events = r.ctx.dataLayer.map((a) => Array.from(a)).filter((a) => a[0] === "event");
  t("2 stored UTM attached on later page", events[0][2].utm_source === "email" && events[0][2].plan_tier === "free", events);
  t("2 UTM propagated to internal signup link", r.linkObjects[0].href === "store-account.html?view=signup&utm_source=email&utm_campaign=owner_202612", r.linkObjects[0].href);
  t("2 external link untouched", r.linkObjects[1].href === "https://lin.ee/zjtyOaQ");
  t("2 link already carrying UTM untouched", r.linkObjects[3].href === "store-account.html?utm_source=other");
}

// 3. non-production host: no GA4, sender is a no-op
for (const host of ["localhost", "imamiru-git-preview-work-9413yutaka-hashs-projects.vercel.app"]) {
  const r = runFunnel({ hostname: host, search: "?utm_source=email" });
  let threw = false;
  try { r.ctx.machinauOwnerFunnel("account_created"); } catch { threw = true; }
  t(`3 non-production host ${host}: no gtag.js, no gtag, sender does not throw`,
    r.appended.length === 0 && typeof r.ctx.gtag === "undefined" && !threw, r.appended);
}

// 3. personal-looking / malformed values are dropped
{
  const r = runFunnel({ hostname: "machinau.jp", search: "?utm_source=someone%40example.com&utm_campaign=ok_campaign" });
  r.ctx.machinauOwnerFunnel("store_registered", { category: "handmade", email: "someone@example.com", store_name: "店名" });
  r.ctx.machinauOwnerFunnel("Bad Step!");
  const events = r.ctx.dataLayer.map((a) => Array.from(a)).filter((a) => a[0] === "event");
  const params = events[0][2];
  t("3 email-like UTM value dropped, clean campaign kept", !("utm_source" in params) && params.utm_campaign === "ok_campaign", params);
  t("3 personal params dropped, fixed identifiers kept", params.category === "handmade" && !("email" in params) && !("store_name" in params), params);
  t("3 malformed step name not sent", events.length === 1, events);
}

// 4. pages wire the funnel
const shop = readFileSync(REPO_ROOT + "/shop.html", "utf8");
const account = readFileSync(REPO_ROOT + "/store-account.html", "utf8");
const profile = readFileSync(REPO_ROOT + "/store-profile.html", "utf8");
t("4 shop.html loads owner-funnel.js and sends landing + CTA steps",
  shop.includes('<script src="owner-funnel.js"></script>') && shop.includes('"shop_landing_view"') && shop.includes('"shop_cta_click"'));
t("4 store-account.html loads owner-funnel.js and sends signup/account/store/card steps",
  account.includes('<script src="owner-funnel.js"></script>') &&
  ["signup_view", "account_created", "signup_error", "email_verified", "store_form_open", "store_registered", "card_setup_start", "card_registered"]
    .every((s) => account.includes(`funnelStep("${s}"`)));
t("4 store-profile.html loads owner-funnel.js and sends profile/publish/subscribe steps",
  profile.includes('<script src="owner-funnel.js"></script>') &&
  ["profile_view", "store_published", "plan_subscribed"].every((s) => profile.includes(`funnelStep("${s}"`)));
t("4 no page sends email/store name/card fields as funnel params",
  !/funnelStep\("[a-z_]+", \{[^}]*(email|storeName|cardNumber)\s*:/.test(account + profile));

console.log(`\nowner-funnel: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
