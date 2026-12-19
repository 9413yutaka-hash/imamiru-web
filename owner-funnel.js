// 店主登録ファネル計測（2026-12-20、提案6）
// shop.html（案内）→ store-account.html（アカウント作成・店舗登録・カード登録）
// → store-profile.html（編集・公開・有料申込）の各ステップを GA4 イベント
// owner_funnel_step（パラメータ funnel_step）で測り、どこで離脱しているか分かるようにする。
//
// 営業メール等の UTM（utm_source / utm_medium / utm_campaign / utm_content / utm_term）は
// 着地時に sessionStorage へ覚え、以降のステップにも付ける。内部リンク（店舗アカウント作成等）
// へも引き継ぐ。UTM の値は英数字と ._- だけ（最大64文字）に絞り、それ以外は捨てる。
//
// メールアドレス・店名・カード情報・店舗IDなどの個人情報は一切送らない。
// GA4 は本番ドメイン（machinau.jp / imamiru-web.vercel.app）でのみ読み込む
// （index.html・掲示板・店舗専用ページと同じ考え方）。Preview・localhost では
// gtag を定義せず、計測関数は何もしない（画面の動きに影響させない）。
(function () {
  "use strict";

  var GA_ID = "G-PGM7GNVQX8";
  var PRODUCTION_HOSTS = ["machinau.jp", "imamiru-web.vercel.app"];
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  var UTM_STORAGE_KEY = "machinauOwnerUtm";
  var UTM_VALUE_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;
  var STEP_PATTERN = /^[a-z][a-z0-9_]{1,48}$/;
  var PARAM_VALUE_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;

  function sanitizeUtmValue(value) {
    return typeof value === "string" && UTM_VALUE_PATTERN.test(value) ? value : "";
  }

  function readStoredUtm() {
    try {
      var parsed = JSON.parse(sessionStorage.getItem(UTM_STORAGE_KEY) || "null");
      if (!parsed || typeof parsed !== "object") {
        return {};
      }
      var utm = {};
      UTM_KEYS.forEach(function (key) {
        var value = sanitizeUtmValue(parsed[key]);
        if (value) {
          utm[key] = value;
        }
      });
      return utm;
    } catch (error) {
      return {};
    }
  }

  // 着地URLのUTMがあれば覚え直す（新しい流入を優先）。無ければ覚えているものを使う。
  function captureUtm() {
    var params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch (error) {
      return readStoredUtm();
    }
    var found = {};
    UTM_KEYS.forEach(function (key) {
      var value = sanitizeUtmValue(params.get(key) || "");
      if (value) {
        found[key] = value;
      }
    });
    if (Object.keys(found).length === 0) {
      return readStoredUtm();
    }
    try {
      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(found));
    } catch (error) {
      // 保存できなくても、このページの計測には使える。
    }
    return found;
  }

  var utm = captureUtm();

  function loadGa4() {
    if (PRODUCTION_HOSTS.indexOf(window.location.hostname) === -1) {
      return;
    }
    if (typeof window.gtag === "function") {
      return;
    }
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", GA_ID);
    var gaScript = document.createElement("script");
    gaScript.async = true;
    gaScript.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(gaScript);
  }

  // ステップ計測。params は固定の識別子だけ（例：{ plan_tier: "free" }）。
  // 値が想定外の形なら捨てる（個人情報が混ざらないようにする）。
  function sendStep(step, params) {
    if (typeof step !== "string" || !STEP_PATTERN.test(step)) {
      return;
    }
    if (typeof window.gtag !== "function") {
      return;
    }
    var eventParams = { funnel_step: step };
    UTM_KEYS.forEach(function (key) {
      if (utm[key]) {
        eventParams[key] = utm[key];
      }
    });
    if (params && typeof params === "object") {
      Object.keys(params).forEach(function (key) {
        var value = params[key];
        if (/^[a-z][a-z0-9_]{0,32}$/.test(key) && typeof value === "string" && PARAM_VALUE_PATTERN.test(value)) {
          eventParams[key] = value;
        }
      });
    }
    try {
      window.gtag("event", "owner_funnel_step", eventParams);
    } catch (error) {
      // 計測失敗で画面の動きを止めない。
    }
  }

  // 内部リンクへUTMを引き継ぐ（shop.html → store-account.html 等）。
  // 同じオリジンの相対リンクだけが対象。外部リンク・既にUTM付きのリンクは触らない。
  function propagateUtmToInternalLinks() {
    if (Object.keys(utm).length === 0) {
      return;
    }
    document.querySelectorAll("a[href]").forEach(function (link) {
      var href = link.getAttribute("href") || "";
      if (!/^[A-Za-z0-9._/-]+\.html(\?[^#]*)?(#.*)?$/.test(href) || href.indexOf("utm_") !== -1) {
        return;
      }
      var hashIndex = href.indexOf("#");
      var hash = hashIndex === -1 ? "" : href.slice(hashIndex);
      var base = hashIndex === -1 ? href : href.slice(0, hashIndex);
      var separator = base.indexOf("?") === -1 ? "?" : "&";
      var query = UTM_KEYS.filter(function (key) { return utm[key]; })
        .map(function (key) { return key + "=" + encodeURIComponent(utm[key]); })
        .join("&");
      link.setAttribute("href", base + separator + query + hash);
    });
  }

  loadGa4();
  window.machinauOwnerFunnel = sendStep;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", propagateUtmToInternalLinks);
  } else {
    propagateUtmToInternalLinks();
  }
})();
