// 店主向け「この街のマチナウ利用状況」(代表決定 2026-11-05・A案 GA4)。
//
// 旅行者が現在地の取得に成功し、市町村が判定できた時だけ、ブラウザが GA4 へ
// location_area_resolved(area_prefecture・area_city。座標・住所は送らない)を送る(app.js)。
// ここでは次の2つを行う。
//   ①定期実行(30分ごと、合言葉 X-Machinau-Cron-Secret)：GA4 Data API で対象の都道府県の市町村ごとの
//     利用人数(totalUsers＝そのイベントを送った異なる利用者数。GA4 の推定値)と利用回数(eventCount)を
//     今日・過去7日間・過去30日間の3期間まとめて1回で取得し、少人数の秘匿をした後の値だけを Firestore に保存する。
//   ②店主の画面(mode storeAreaUsage)：保存済みの値だけを返す。店主の閲覧で GA4 は呼ばない。
// 都道府県全体の合計も併せて保存し、その市町村の人数が 0人・10人未満の期間は、店主の画面では
// 県全体の数字に切り替えて出す(代表決定 2026-12-09。その旨は画面に明記する)。
//
// 少人数の秘匿：人数1〜9人は「10人未満」(人数・回数とも返さない)。回数は10回単位に丸める(期間の差から
// 少人数の行動を割り出しにくくする)。GA4 のしきい値で行が伏せられた可能性がある時は0と区別して「非表示」。
// 生の人数・回数は保存しない・返さない。
//
// GA4 の認証は Firebase のサービスアカウント(既存の環境変数。新しい秘密値は作らない)で JWT を署名して行う。
// GA4 の管理画面でこのサービスアカウントに閲覧の権限を付け、Google Cloud で Analytics Data API(と、
// プロパティ ID を自動で探す時は Analytics Admin API)を有効にするまでは、取得は「設定待ち」で止まる。
//
// 30分ごとの更新(代表決定 2026-11-05)：GitHub Actions の定期実行は実際には1日数回しか動かないため、既存の自動実行
// (cron-job.org が呼ぶ情報収集 /api/admin-source-collect＝情報収集は停止中で、この更新だけを行う・掲載期限の定期実行
// /api/expire。既存のジョブ・合言葉は変えない)に相乗りする(refreshAreaUsageIfDue)。
// 前回の成功から25分以上たっている時だけ取得する。GitHub Actions の定期実行(area-usage-refresh.yml)は予備として残す。
// 実行の記録(直近12回の時刻・呼び出し元・成否)を保存し、公開の状態確認(mode areaUsageRefreshStatus)で確かめられる。

import {
  createSign,
  randomUUID,
  timingSafeEqual
} from "node:crypto";

import {
  Timestamp
} from "firebase-admin/firestore";

import {
  readFirebaseServiceAccountText
} from "./firebase-target.js";

import {
  checkStoreProfileEditor
} from "./store-profile.js";

export const AREA_USAGE_EVENT_NAME = "location_area_resolved";
export const AREA_USAGE_PREFECTURE_PARAM = "area_prefecture";
export const AREA_USAGE_CITY_PARAM = "area_city";
export const GA4_MEASUREMENT_ID = "G-PGM7GNVQX8";

// 人数がこれより少ない時は「10人未満」(回数も出さない)。
export const AREA_USAGE_MIN_USERS = 10;
// 回数の丸めの単位。
export const AREA_USAGE_EVENT_ROUNDING = 10;

export const AREA_USAGE_PERIODS = ["today", "last7Days", "last30Days"];
const PERIOD_DAYS_BACK = { today: 0, last7Days: 6, last30Days: 29 };

// 集計の対象(沖縄41市町村から開始。全国へは都道府県を足すだけで広げられる)。
// 市町村名は japan-municipalities.js(郡名を除いた正式名)と同じ。店舗の所在地(storeAccounts.city)も同じ形。
export const AREA_USAGE_TARGETS = [
  {
    countryCode: "JP",
    prefecture: "沖縄県",
    municipalities: ["那覇市", "宜野湾市", "石垣市", "浦添市", "名護市", "糸満市", "沖縄市", "豊見城市", "うるま市", "宮古島市", "南城市", "国頭村", "大宜味村", "東村", "今帰仁村", "本部町", "恩納村", "宜野座村", "金武町", "伊江村", "読谷村", "嘉手納町", "北谷町", "北中城村", "中城村", "西原町", "与那原町", "南風原町", "渡嘉敷村", "座間味村", "粟国村", "渡名喜村", "南大東村", "北大東村", "伊平屋村", "伊是名村", "久米島町", "八重瀬町", "多良間村", "竹富町", "与那国町"]
  }
];

export const AREA_USAGE_STATS_COLLECTION = "areaUsageStats";
export const AREA_USAGE_STATE_COLLECTION = "areaUsageRefreshState";
const AREA_USAGE_STATE_ID = "ga4";
const REFRESH_LOCK_LEASE_MS = 2 * 60 * 1000;
// 相乗りの更新：前回の成功からこの時間がたっていれば取得する(30分ごとの呼び出しの揺れを吸収し、より短い間隔で
// 呼ばれても30分に1回程度にする)。失敗の後は、この時間をおいて次の呼び出しで再実行する。
export const AREA_USAGE_REFRESH_DUE_MS = 25 * 60 * 1000;
export const AREA_USAGE_RETRY_AFTER_FAILURE_MS = 5 * 60 * 1000;
const AREA_USAGE_RUN_HISTORY_LIMIT = 12;
// 公開の状態確認：前回の成功がこの時間より古ければ「遅れ」(30分ごとの更新が1回抜けても ok のまま)。
const AREA_USAGE_STATUS_STALE_MS = 65 * 60 * 1000;
// 最終更新からこれより経つと、画面に「更新が遅れています」と出す(30分ごとの更新が数回続けて届かない時)。
export const AREA_USAGE_STALE_AFTER_MS = 2 * 60 * 60 * 1000;
// 店主の画面の読み取りの、関数のインスタンスごとの一時保存(同時に多くの店主が開いても Firestore の読み取りを抑える)。
const READ_CACHE_MS = 60 * 1000;

const GA4_SCOPE = "https://www.googleapis.com/auth/analytics.readonly";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GA4_DATA_API = "https://analyticsdata.googleapis.com/v1beta/";
const GA4_ADMIN_API = "https://analyticsadmin.googleapis.com/v1beta/";

export function areaUsageStatsDocId(countryCode, prefecture) {
  return countryCode + "_" + prefecture;
}

export function findAreaUsageTarget(countryCode, prefecture, city) {
  const target = AREA_USAGE_TARGETS.find(function(entry) {
    return entry.countryCode === countryCode && entry.prefecture === prefecture;
  });

  return target && target.municipalities.includes(city) ? target : null;
}

// ---------- 少人数の秘匿(保存する前に行う) ----------

// row：GA4 の行({ users, events })または null(行が無い)。thresholded：しきい値で伏せられた可能性。
export function suppressAreaUsageValue(row, thresholded) {
  if (!row) {
    return thresholded ? { state: "withheld" } : { state: "zero" };
  }

  const users = Number.isFinite(row.users) ? Math.max(0, Math.floor(row.users)) : 0;
  const events = Number.isFinite(row.events) ? Math.max(0, Math.floor(row.events)) : 0;

  if (users === 0 && events === 0) {
    return thresholded ? { state: "withheld" } : { state: "zero" };
  }

  if (users < AREA_USAGE_MIN_USERS) {
    return { state: "under_min" };
  }

  return {
    state: "ok",
    users: users,
    events: Math.max(AREA_USAGE_EVENT_ROUNDING, Math.round(events / AREA_USAGE_EVENT_ROUNDING) * AREA_USAGE_EVENT_ROUNDING)
  };
}

// ---------- 日付(GA4 のプロパティのタイムゾーン) ----------

export function dateKeyInTimeZone(millis, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(millis));
  const get = function(type) {
    return parts.find(function(part) { return part.type === type; }).value;
  };
  return get("year") + "-" + get("month") + "-" + get("day");
}

function shiftDateKey(dateKey, days) {
  const date = new Date(dateKey + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

export function buildAreaUsagePeriods(todayKey) {
  const periods = {};
  AREA_USAGE_PERIODS.forEach(function(period) {
    periods[period] = { startDate: shiftDateKey(todayKey, PERIOD_DAYS_BACK[period]), endDate: todayKey };
  });
  return periods;
}

// ---------- GA4 の認証・呼び出し ----------

export class AreaUsageGa4Error extends Error {
  constructor(code, httpStatus) {
    super(code);
    this.code = code;
    this.httpStatus = httpStatus || 0;
  }
}

function base64Url(value) {
  return Buffer.from(value).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function readServiceAccount(env) {
  let text = "";

  try {
    text = readFirebaseServiceAccountText(env);
  } catch (error) {
    throw new AreaUsageGa4Error("service_account_unavailable");
  }

  let account = null;

  try {
    account = JSON.parse(typeof text === "string" ? text : "");
  } catch (error) {
    throw new AreaUsageGa4Error("service_account_unavailable");
  }

  if (!account || typeof account.client_email !== "string" || typeof account.private_key !== "string") {
    throw new AreaUsageGa4Error("service_account_unavailable");
  }

  return account;
}

let cachedAccessToken = { token: "", expiresAtMillis: 0, email: "" };

export function resetAreaUsageCachesForTests() {
  cachedAccessToken = { token: "", expiresAtMillis: 0, email: "" };
  readCache.clear();
}

async function getGa4AccessToken(deps, nowMillis) {
  const account = readServiceAccount(deps.env);

  if (cachedAccessToken.token !== "" && cachedAccessToken.email === account.client_email && cachedAccessToken.expiresAtMillis - 60 * 1000 > nowMillis) {
    return cachedAccessToken.token;
  }

  const issuedAt = Math.floor(nowMillis / 1000);
  const unsigned =
    base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." +
    base64Url(JSON.stringify({ iss: account.client_email, scope: GA4_SCOPE, aud: GOOGLE_TOKEN_URL, iat: issuedAt, exp: issuedAt + 3600 }));
  let signature = "";

  try {
    const signer = createSign("RSA-SHA256");
    signer.update(unsigned);
    signature = signer.sign(account.private_key).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  } catch (error) {
    throw new AreaUsageGa4Error("service_account_unavailable");
  }

  const response = await deps.fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=" + encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer") + "&assertion=" + encodeURIComponent(unsigned + "." + signature)
  });
  const result = await response.json().catch(function() { return null; });

  if (!response.ok || !result || typeof result.access_token !== "string") {
    throw new AreaUsageGa4Error("google_auth_failed", response.status);
  }

  cachedAccessToken = {
    token: result.access_token,
    expiresAtMillis: nowMillis + (Number.isFinite(result.expires_in) ? result.expires_in : 3600) * 1000,
    email: account.client_email
  };
  return cachedAccessToken.token;
}

// Google の API の失敗を、原因が分かる短い記号にする(応答の本文はログに出さない)。
export function classifyGoogleApiError(httpStatus, body, api) {
  const error = body && body.error ? body.error : {};
  const status = typeof error.status === "string" ? error.status : "";
  const message = typeof error.message === "string" ? error.message : "";
  const details = Array.isArray(error.details) ? JSON.stringify(error.details) : "";

  if (httpStatus === 403 && (/SERVICE_DISABLED|has not been used|is disabled/i.test(message + details))) {
    return api === "admin" ? "ga4_admin_api_disabled" : "ga4_data_api_disabled";
  }

  if (httpStatus === 403 || status === "PERMISSION_DENIED") {
    return "ga4_permission_denied";
  }

  if (httpStatus === 400 && /customEvent|dimension/i.test(message)) {
    return "ga4_custom_dimension_missing";
  }

  if (httpStatus === 429 || status === "RESOURCE_EXHAUSTED") {
    return "ga4_quota_exhausted";
  }

  if (httpStatus === 404) {
    return "ga4_property_not_found";
  }

  return "ga4_request_failed";
}

async function callGoogleApi(deps, token, url, method, body, api) {
  const response = await deps.fetch(url, {
    method: method,
    headers: Object.assign({ Authorization: "Bearer " + token }, body ? { "Content-Type": "application/json" } : {}),
    body: body ? JSON.stringify(body) : undefined
  });
  const result = await response.json().catch(function() { return null; });

  if (!response.ok) {
    throw new AreaUsageGa4Error(classifyGoogleApiError(response.status, result, api), response.status);
  }

  return result || {};
}

// GA4 のプロパティ ID：環境変数 GA4_PROPERTY_ID(数字)があればそれを使う。無ければ、このサービスアカウントが
// 見られるプロパティから、測定 ID G-PGM7GNVQX8 のウェブのデータストリームを持つものを探す(Admin API)。
async function resolveGa4PropertyId(deps, token, state) {
  const fromEnv = deps.env && typeof deps.env.GA4_PROPERTY_ID === "string" ? deps.env.GA4_PROPERTY_ID.trim() : "";

  if (/^[0-9]{1,20}$/.test(fromEnv)) {
    return fromEnv;
  }

  if (typeof state.propertyId === "string" && /^[0-9]{1,20}$/.test(state.propertyId)) {
    return state.propertyId;
  }

  const summaries = await callGoogleApi(deps, token, GA4_ADMIN_API + "accountSummaries?pageSize=200", "GET", null, "admin");
  const properties = [];
  (Array.isArray(summaries.accountSummaries) ? summaries.accountSummaries : []).forEach(function(summary) {
    (Array.isArray(summary.propertySummaries) ? summary.propertySummaries : []).forEach(function(property) {
      if (typeof property.property === "string" && /^properties\/[0-9]+$/.test(property.property)) {
        properties.push(property.property.slice("properties/".length));
      }
    });
  });

  for (const propertyId of properties.slice(0, 20)) {
    const streams = await callGoogleApi(deps, token, GA4_ADMIN_API + "properties/" + propertyId + "/dataStreams?pageSize=200", "GET", null, "admin");
    const matched = (Array.isArray(streams.dataStreams) ? streams.dataStreams : []).some(function(stream) {
      return stream && stream.webStreamData && stream.webStreamData.measurementId === GA4_MEASUREMENT_ID;
    });

    if (matched) {
      return propertyId;
    }
  }

  throw new AreaUsageGa4Error("ga4_property_not_found");
}

function eventFilter(prefectures, extraExpressions) {
  return {
    andGroup: {
      expressions: [
        { filter: { fieldName: "eventName", stringFilter: { matchType: "EXACT", value: AREA_USAGE_EVENT_NAME } } },
        { filter: { fieldName: "customEvent:" + AREA_USAGE_PREFECTURE_PARAM, inListFilter: { values: prefectures } } }
      ].concat(extraExpressions || [])
    }
  };
}

function readMetric(row, index) {
  const value = row && Array.isArray(row.metricValues) && row.metricValues[index] ? Number(row.metricValues[index].value) : NaN;
  return Number.isFinite(value) ? value : 0;
}

function readDimension(row, index) {
  return row && Array.isArray(row.dimensionValues) && row.dimensionValues[index] && typeof row.dimensionValues[index].value === "string"
    ? row.dimensionValues[index].value
    : "";
}

// 計測の開始日：対象の地域でこのイベントが最初に記録された日(過去30日の中で)。一度決まったら変えない。
async function findMeasurementStartDate(deps, token, propertyId, prefectures) {
  const report = await callGoogleApi(deps, token, GA4_DATA_API + "properties/" + propertyId + ":runReport", "POST", {
    dateRanges: [{ startDate: "29daysAgo", endDate: "today" }],
    dimensions: [{ name: "date" }],
    metrics: [{ name: "eventCount" }],
    dimensionFilter: eventFilter(prefectures, [
      { notExpression: { filter: { fieldName: "customEvent:" + AREA_USAGE_CITY_PARAM, stringFilter: { matchType: "EXACT", value: "(not set)" } } } }
    ]),
    orderBys: [{ dimension: { dimensionName: "date" } }],
    limit: 40
  }, "data");
  const dates = (Array.isArray(report.rows) ? report.rows : [])
    .filter(function(row) { return readMetric(row, 0) > 0 && /^[0-9]{8}$/.test(readDimension(row, 0)); })
    .map(function(row) {
      const value = readDimension(row, 0);
      return value.slice(0, 4) + "-" + value.slice(4, 6) + "-" + value.slice(6, 8);
    })
    .sort();

  return dates.length > 0 ? dates[0] : "";
}

// 対象の都道府県の市町村×3期間を1回の runReport で取る。
async function fetchAreaUsageReport(deps, token, propertyId, prefectures) {
  return callGoogleApi(deps, token, GA4_DATA_API + "properties/" + propertyId + ":runReport", "POST", {
    dateRanges: AREA_USAGE_PERIODS.map(function(period) {
      return { startDate: PERIOD_DAYS_BACK[period] === 0 ? "today" : PERIOD_DAYS_BACK[period] + "daysAgo", endDate: "today", name: period };
    }),
    dimensions: [
      { name: "customEvent:" + AREA_USAGE_PREFECTURE_PARAM },
      { name: "customEvent:" + AREA_USAGE_CITY_PARAM }
    ],
    metrics: [{ name: "totalUsers" }, { name: "eventCount" }],
    dimensionFilter: eventFilter(prefectures),
    limit: 10000,
    returnPropertyQuota: true
  }, "data");
}

// 都道府県全体の合計(市町村で分けずに取るので、利用人数は GA4 が重複を除いた値)。
// 店主の画面で、その市町村の人数が 0人・10人未満の時に県全体の数字へ切り替えるために使う
// (代表決定 2026-12-09)。市町村ごとの行を足し算すると人数が二重に数えられるため、別に取る。
async function fetchAreaUsagePrefectureReport(deps, token, propertyId, prefectures) {
  return callGoogleApi(deps, token, GA4_DATA_API + "properties/" + propertyId + ":runReport", "POST", {
    dateRanges: AREA_USAGE_PERIODS.map(function(period) {
      return { startDate: PERIOD_DAYS_BACK[period] === 0 ? "today" : PERIOD_DAYS_BACK[period] + "daysAgo", endDate: "today", name: period };
    }),
    dimensions: [
      { name: "customEvent:" + AREA_USAGE_PREFECTURE_PARAM }
    ],
    metrics: [{ name: "totalUsers" }, { name: "eventCount" }],
    dimensionFilter: eventFilter(prefectures),
    limit: 100,
    returnPropertyQuota: true
  }, "data");
}

// GA4 の応答 → 保存する文書(都道府県ごと)。
export function buildAreaUsageStatsDocs(report, options) {
  const metadata = report && report.metadata ? report.metadata : {};
  const thresholded = metadata.subjectToThresholding === true || metadata.dataLossFromOtherRow === true;
  const timeZone = typeof metadata.timeZone === "string" && metadata.timeZone !== "" ? metadata.timeZone : "Asia/Tokyo";
  const todayKey = dateKeyInTimeZone(options.nowMillis, timeZone);
  const periods = buildAreaUsagePeriods(todayKey);
  const headers = Array.isArray(report.dimensionHeaders) ? report.dimensionHeaders.map(function(header) { return header.name; }) : [];
  const rangeIndex = headers.indexOf("dateRange");
  const prefectureIndex = headers.indexOf("customEvent:" + AREA_USAGE_PREFECTURE_PARAM);
  const cityIndex = headers.indexOf("customEvent:" + AREA_USAGE_CITY_PARAM);
  const values = new Map();

  (Array.isArray(report.rows) ? report.rows : []).forEach(function(row) {
    const period = rangeIndex >= 0 ? readDimension(row, rangeIndex) : AREA_USAGE_PERIODS[0];
    const key = period + "|" + readDimension(row, prefectureIndex) + "|" + readDimension(row, cityIndex);
    const previous = values.get(key) || { users: 0, events: 0 };
    values.set(key, { users: previous.users + readMetric(row, 0), events: previous.events + readMetric(row, 1) });
  });

  // 都道府県全体の合計(任意。渡された時だけ prefectureTotals を保存する)。
  const prefectureReport = options.prefectureReport || null;
  const prefectureThresholded = prefectureReport && prefectureReport.metadata
    ? prefectureReport.metadata.subjectToThresholding === true || prefectureReport.metadata.dataLossFromOtherRow === true
    : false;
  const prefectureValues = new Map();

  if (prefectureReport) {
    const prefHeaders = Array.isArray(prefectureReport.dimensionHeaders) ? prefectureReport.dimensionHeaders.map(function(header) { return header.name; }) : [];
    const prefRangeIndex = prefHeaders.indexOf("dateRange");
    const prefNameIndex = prefHeaders.indexOf("customEvent:" + AREA_USAGE_PREFECTURE_PARAM);

    (Array.isArray(prefectureReport.rows) ? prefectureReport.rows : []).forEach(function(row) {
      const period = prefRangeIndex >= 0 ? readDimension(row, prefRangeIndex) : AREA_USAGE_PERIODS[0];
      const key = period + "|" + readDimension(row, prefNameIndex);
      const previous = prefectureValues.get(key) || { users: 0, events: 0 };
      prefectureValues.set(key, { users: previous.users + readMetric(row, 0), events: previous.events + readMetric(row, 1) });
    });
  }

  return options.targets.map(function(target) {
    const cities = {};
    target.municipalities.forEach(function(city) {
      cities[city] = {};
      AREA_USAGE_PERIODS.forEach(function(period) {
        cities[city][period] = suppressAreaUsageValue(values.get(period + "|" + target.prefecture + "|" + city) || null, thresholded);
      });
    });

    const data = {
      countryCode: target.countryCode,
      prefecture: target.prefecture,
      source: "ga4",
      timeZone: timeZone,
      periods: periods,
      thresholded: thresholded,
      measurementStartDate: options.measurementStartDate || "",
      cities: cities,
      refreshedAt: Timestamp.fromMillis(options.nowMillis),
      runId: options.runId
    };

    if (prefectureReport) {
      const prefectureTotals = {};
      AREA_USAGE_PERIODS.forEach(function(period) {
        prefectureTotals[period] = suppressAreaUsageValue(prefectureValues.get(period + "|" + target.prefecture) || null, prefectureThresholded);
      });
      data.prefectureTotals = prefectureTotals;
    }

    return {
      id: areaUsageStatsDocId(target.countryCode, target.prefecture),
      data: data
    };
  });
}

// ---------- 定期実行 ----------

function readMillis(value) {
  return value && typeof value.toMillis === "function" ? value.toMillis() : 0;
}

function readCronSecretHeader(request) {
  const value = request.headers && request.headers["x-machinau-cron-secret"];
  return typeof value === "string" ? value : "";
}

function cronSecretsMatch(provided, expected) {
  if (typeof provided !== "string" || typeof expected !== "string" || provided === "" || expected === "") {
    return false;
  }

  const providedBuffer = Buffer.from(provided, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  return providedBuffer.length === expectedBuffer.length && timingSafeEqual(providedBuffer, expectedBuffer);
}

async function acquireRefreshLock(database, runId, nowMillis) {
  const stateRef = database.collection(AREA_USAGE_STATE_COLLECTION).doc(AREA_USAGE_STATE_ID);

  return database.runTransaction(async function(transaction) {
    const snapshot = await transaction.get(stateRef);
    const state = snapshot.exists ? snapshot.data() || {} : {};

    if (state.lockRunId && readMillis(state.lockLeaseUntil) > nowMillis) {
      return null;
    }

    transaction.set(stateRef, { lockRunId: runId, lockLeaseUntil: Timestamp.fromMillis(nowMillis + REFRESH_LOCK_LEASE_MS) }, { merge: true });
    return state;
  });
}

// GA4 から取得して保存する。戻り値 { status: "refreshed" | "failed", ... }。
// 実行の記録(直近12回)。時刻・呼び出し元(collect＝cron-job.org の情報収集の呼び出し／expire＝掲載期限の定期実行／
// direct＝mode areaUsageRefresh)・成否だけ。
function appendRunHistory(history, nowMillis, trigger, result) {
  const previous = Array.isArray(history) ? history : [];
  return previous.concat([{ at: Timestamp.fromMillis(nowMillis), trigger: trigger, result: result }]).slice(-AREA_USAGE_RUN_HISTORY_LIMIT);
}

export async function runAreaUsageRefresh(database, deps, nowMillis, runId, trigger) {
  const runTrigger = trigger === "collect" || trigger === "expire" ? trigger : "direct";
  const state = await acquireRefreshLock(database, runId, nowMillis);

  if (state === null) {
    return { status: "already_running" };
  }

  const stateRef = database.collection(AREA_USAGE_STATE_COLLECTION).doc(AREA_USAGE_STATE_ID);
  const everSucceeded = readMillis(state.lastSuccessAt) > 0;

  try {
    const token = await getGa4AccessToken(deps, nowMillis);
    const propertyId = await resolveGa4PropertyId(deps, token, state);
    const prefectures = AREA_USAGE_TARGETS.map(function(target) { return target.prefecture; });
    let measurementStartDate = typeof state.measurementStartDate === "string" ? state.measurementStartDate : "";

    if (measurementStartDate === "") {
      measurementStartDate = await findMeasurementStartDate(deps, token, propertyId, prefectures);
    }

    const report = await fetchAreaUsageReport(deps, token, propertyId, prefectures);
    const prefectureReport = await fetchAreaUsagePrefectureReport(deps, token, propertyId, prefectures);
    const docs = buildAreaUsageStatsDocs(report, { nowMillis: nowMillis, runId: runId, targets: AREA_USAGE_TARGETS, measurementStartDate: measurementStartDate, prefectureReport: prefectureReport });
    const batch = database.batch();

    docs.forEach(function(doc) {
      batch.set(database.collection(AREA_USAGE_STATS_COLLECTION).doc(doc.id), doc.data);
    });
    batch.set(stateRef, {
      lockRunId: "",
      lockLeaseUntil: Timestamp.fromMillis(0),
      propertyId: propertyId,
      measurementStartDate: measurementStartDate,
      lastAttemptAt: Timestamp.fromMillis(nowMillis),
      lastSuccessAt: Timestamp.fromMillis(nowMillis),
      lastErrorCode: "",
      lastRunId: runId,
      recentRuns: appendRunHistory(state.recentRuns, nowMillis, runTrigger, "ok")
    }, { merge: true });
    await batch.commit();

    // お店の反応(リストNo.15)：地域の集計を保存した後に取得する。失敗・遅れでも地域の集計は止めない。
    let shopUsage = { stores: 0, actionsAvailable: false, actionsErrorCode: "" };
    try {
      shopUsage = await refreshShopUsage(database, deps, token, propertyId, nowMillis, runId);
      if (shopUsage.actionsErrorCode) {
        console.error("お店の反応：行動の集計エラー：", shopUsage.actionsErrorCode);
      }
    } catch (error) {
      shopUsage.actionsErrorCode = error instanceof AreaUsageGa4Error ? error.code : "server_error";
      console.error("お店の反応：集計エラー：", shopUsage.actionsErrorCode);
    }

    const quota = report.propertyQuota && report.propertyQuota.tokensPerDay ? report.propertyQuota.tokensPerDay : null;

    return {
      status: "refreshed",
      prefectures: docs.length,
      rows: Array.isArray(report.rows) ? report.rows.length : 0,
      thresholded: docs.length > 0 ? docs[0].data.thresholded : false,
      shopUsageStores: shopUsage.stores,
      shopUsageActionsAvailable: shopUsage.actionsAvailable,
      measurementStarted: measurementStartDate !== "",
      tokensPerDayRemaining: quota && Number.isFinite(quota.remaining) ? quota.remaining : null
    };
  } catch (error) {
    const code = error instanceof AreaUsageGa4Error ? error.code : "server_error";

    await stateRef.set({
      lockRunId: "",
      lockLeaseUntil: Timestamp.fromMillis(0),
      lastAttemptAt: Timestamp.fromMillis(nowMillis),
      lastErrorCode: code,
      lastRunId: runId,
      recentRuns: appendRunHistory(state.recentRuns, nowMillis, runTrigger, "failed")
    }, { merge: true });

    // 一度も取得できていない間は、GA4・Google Cloud の設定待ち(代表の操作)として扱う。
    return { status: "failed", errorCode: code, setupPending: !everSucceeded };
  }
}

// mode: areaUsageRefresh (POST、定期実行。合言葉は他の定期実行と同じ AI_COLLECT_CRON_SECRET)
// Production だけで GA4 を読む(Preview の Firebase は本番の GA4 の権限を持たない・Preview から本番の数値を作らない)。
export async function handleAreaUsageRefresh(request, response, deps) {
  const expected = deps.env ? deps.env.AI_COLLECT_CRON_SECRET : "";

  if (typeof expected !== "string" || expected === "") {
    return response.status(503).json({ success: false, reason: "cron_secret_not_configured" });
  }

  if (!cronSecretsMatch(readCronSecretHeader(request), expected)) {
    return response.status(401).json({ success: false, reason: "unauthorized" });
  }

  if (!deps.env || deps.env.VERCEL_ENV !== "production") {
    return response.status(200).json({ success: true, status: "skipped", reason: "not_production" });
  }

  try {
    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const nowMillis = typeof deps.now === "function" ? deps.now() : Date.now();
    const result = await runAreaUsageRefresh(database, deps, nowMillis, randomUUID());

    if (result.status === "already_running") {
      return response.status(409).json({ success: false, reason: "already_running" });
    }

    if (result.status === "failed") {
      // 設定待ちの間は 200(定期実行の失敗の通知を30分ごとに出さない)。一度取得できた後の失敗は 500。
      return response.status(result.setupPending ? 200 : 500).json({ success: false, reason: result.setupPending ? "setup_pending" : "refresh_failed", errorCode: result.errorCode });
    }

    return response.status(200).json(Object.assign({ success: true }, result));
  } catch (error) {
    console.error("地域の利用状況：更新エラー：", error && error.message);
    return response.status(500).json({ success: false, reason: "server_error" });
  }
}

// 前回の成功から25分以上(失敗の直後は5分おいて)なら取得する。
export function isAreaUsageRefreshDue(state, nowMillis) {
  const source = state || {};
  const lastSuccess = readMillis(source.lastSuccessAt);
  const lastAttempt = readMillis(source.lastAttemptAt);

  if (lastSuccess > 0 && nowMillis - lastSuccess >= 0 && nowMillis - lastSuccess < AREA_USAGE_REFRESH_DUE_MS) {
    return false;
  }

  return !(lastAttempt > lastSuccess && nowMillis - lastAttempt >= 0 && nowMillis - lastAttempt < AREA_USAGE_RETRY_AFTER_FAILURE_MS);
}

// 既存の自動実行(掲載期限の定期実行)からの相乗り。合言葉の確認は呼び出し側(既存の認証)で済んでいる。
// Production だけ。例外は投げない(呼び出し側の処理に影響させない)。
export async function refreshAreaUsageIfDue(deps, trigger) {
  if (!deps || !deps.env || deps.env.VERCEL_ENV !== "production") {
    return { status: "skipped", reason: "not_production" };
  }

  try {
    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const nowMillis = typeof deps.now === "function" ? deps.now() : Date.now();
    const snapshot = await database.collection(AREA_USAGE_STATE_COLLECTION).doc(AREA_USAGE_STATE_ID).get();

    if (!isAreaUsageRefreshDue(snapshot.exists ? snapshot.data() : null, nowMillis)) {
      return { status: "not_due" };
    }

    return await runAreaUsageRefresh(database, deps, nowMillis, randomUUID(), trigger);
  } catch (error) {
    console.error("地域の利用状況：相乗りの更新エラー：", error && error.message);
    return { status: "failed", errorCode: "server_error" };
  }
}

// mode: areaUsageRefreshStatus (GET・認証不要・読むだけ)。30分ごとの更新が動いているかの確認用。
// 返すのは ok・状態の語・前回の成功の時刻・直近12回の実行の時刻と呼び出し元と成否だけ(数値・市町村・原因の詳細・秘密は返さない)。
// 同じ実行環境では Firestore の読み取りを60秒に1回までにする。
const STATUS_MEMO_MS = 60 * 1000;
let statusMemo = { atMs: 0, state: null };

export function resetAreaUsageStatusMemoForTests() {
  statusMemo = { atMs: 0, state: null };
}

function toIso(value) {
  const millis = readMillis(value);
  return millis > 0 ? new Date(millis).toISOString() : "";
}

export async function handleAreaUsageRefreshStatus(request, response, deps) {
  response.setHeader("Cache-Control", "no-store");
  const nowMillis = typeof deps.now === "function" ? deps.now() : Date.now();

  try {
    if (nowMillis - statusMemo.atMs >= STATUS_MEMO_MS || nowMillis < statusMemo.atMs) {
      const database = deps.getFirestore(deps.getFirebaseAdminApp());
      const snapshot = await database.collection(AREA_USAGE_STATE_COLLECTION).doc(AREA_USAGE_STATE_ID).get();
      statusMemo = { atMs: nowMillis, state: snapshot.exists ? snapshot.data() || {} : {} };
    }

    const state = statusMemo.state || {};
    const lastSuccess = readMillis(state.lastSuccessAt);
    const condition = lastSuccess === 0 ? "never_succeeded" : nowMillis - lastSuccess > AREA_USAGE_STATUS_STALE_MS ? "stale" : "ok";
    const recentRuns = (Array.isArray(state.recentRuns) ? state.recentRuns : []).map(function(run) {
      return { at: toIso(run && run.at), trigger: run && (run.trigger === "collect" || run.trigger === "expire") ? run.trigger : "direct", result: run && run.result === "ok" ? "ok" : "failed" };
    });

    return response.status(condition === "ok" ? 200 : 503).json({ ok: condition === "ok", state: condition, lastSuccessAt: toIso(state.lastSuccessAt), recentRuns: recentRuns });
  } catch (error) {
    statusMemo = { atMs: 0, state: null };
    console.error("地域の利用状況：状態の確認エラー");
    return response.status(503).json({ ok: false, state: "unavailable" });
  }
}

// ---------- 店主の画面 ----------

const readCache = new Map();

async function readCachedDoc(database, collection, id, nowMillis) {
  const key = collection + "/" + id;
  const cached = readCache.get(key);

  if (cached && nowMillis - cached.readAtMillis < READ_CACHE_MS) {
    return cached.promise;
  }

  // 読み取りの途中の Promise ごと保存する(同時に開いた店主が同じ読み取りを共有する)。失敗した時は保存を消す。
  const promise = database.collection(collection).doc(id).get().then(function(snapshot) {
    return snapshot.exists ? snapshot.data() || {} : null;
  });
  readCache.set(key, { promise: promise, readAtMillis: nowMillis });
  promise.catch(function() {
    readCache.delete(key);
  });
  return promise;
}

function readStoreId(body) {
  const storeId = body && typeof body.storeId === "string" ? body.storeId.trim() : "";
  return storeId !== "" && storeId.length <= 100 && /^[A-Za-z0-9_-]+$/.test(storeId) ? storeId : "";
}

// 計測の開始より前の日は、集計の対象の期間に含めない(推測で補わない)。
function clipPeriod(period, measurementStartDate) {
  if (!period) {
    return null;
  }

  const startDate = measurementStartDate !== "" && measurementStartDate > period.startDate ? measurementStartDate : period.startDate;
  return { startDate: startDate, endDate: period.endDate, clipped: startDate !== period.startDate };
}

// 保存済みの文書 → 店主の画面に返す形(秘匿の済んだ値だけ)。
export function buildStoreAreaUsageResponse(account, statsDoc, stateDoc, nowMillis) {
  const area = {
    countryCode: typeof account.countryCode === "string" ? account.countryCode : "",
    prefecture: typeof account.prefecture === "string" ? account.prefecture : "",
    city: typeof account.city === "string" ? account.city : ""
  };

  if (area.prefecture === "" || area.city === "") {
    return { status: "area_unknown", area: area };
  }

  if (!findAreaUsageTarget(area.countryCode, area.prefecture, area.city)) {
    return { status: "not_covered", area: area };
  }

  const state = stateDoc || {};
  // 最後の取得が失敗した時だけ lastErrorCode が入る(取得に成功すると空に戻る)。
  const refreshFailed = typeof state.lastErrorCode === "string" && state.lastErrorCode !== "";
  const refreshedAtMillis = statsDoc ? readMillis(statsDoc.refreshedAt) : 0;

  if (!statsDoc || refreshedAtMillis === 0) {
    return { status: "preparing", area: area, refreshFailed: refreshFailed };
  }

  const measurementStartDate = typeof statsDoc.measurementStartDate === "string" ? statsDoc.measurementStartDate : "";

  if (measurementStartDate === "") {
    return { status: "not_started", area: area, updatedAtMillis: refreshedAtMillis, refreshFailed: refreshFailed };
  }

  const cityValues = statsDoc.cities && statsDoc.cities[area.city] ? statsDoc.cities[area.city] : {};
  const prefectureValues = statsDoc.prefectureTotals || {};
  const buildPeriods = function(source) {
    const result = {};

    AREA_USAGE_PERIODS.forEach(function(period) {
      const value = source[period] || { state: "withheld" };
      const range = clipPeriod(statsDoc.periods ? statsDoc.periods[period] : null, measurementStartDate);
      const entry = { state: ["ok", "under_min", "zero", "withheld"].includes(value.state) ? value.state : "withheld" };

      if (entry.state === "ok" && Number.isFinite(value.users) && Number.isFinite(value.events)) {
        entry.users = value.users;
        entry.events = value.events;
      } else if (entry.state === "ok") {
        entry.state = "withheld";
      }

      if (range) {
        entry.startDate = range.startDate;
        entry.endDate = range.endDate;
        entry.clipped = range.clipped;
      }

      result[period] = entry;
    });

    return result;
  };
  const periods = buildPeriods(cityValues);
  // 都道府県全体の値(市町村の人数が 0人・10人未満の時の切り替え用。古い保存文書には無い)。
  const prefecturePeriods = buildPeriods(prefectureValues);

  return {
    status: "ok",
    area: area,
    periods: periods,
    prefecturePeriods: prefecturePeriods,
    measurementStartDate: measurementStartDate,
    timeZone: typeof statsDoc.timeZone === "string" ? statsDoc.timeZone : "Asia/Tokyo",
    updatedAtMillis: refreshedAtMillis,
    stale: nowMillis - refreshedAtMillis > AREA_USAGE_STALE_AFTER_MS,
    refreshFailed: refreshFailed,
    minUsers: AREA_USAGE_MIN_USERS
  };
}

// mode: storeAreaUsage (POST、ログイン済み店舗アカウント。その店舗の owner だけ)
// 店舗の所在地はサーバーの storeAccounts から読む(画面から送られた地域は使わない)。GA4 は呼ばない。
export async function handleStoreAreaUsage(request, response, deps) {
  try {
    const actor = await deps.resolveStoreUserActor(request);

    if (!actor.ok) {
      return response.status(actor.status).json({ success: false, reason: actor.status === 401 ? "login_required" : "store_account_required" });
    }

    const body = (await deps.readRequestBody(request)) || {};
    const storeId = readStoreId(body);

    if (storeId === "") {
      return response.status(400).json({ success: false, reason: "invalid_store" });
    }

    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const editor = await checkStoreProfileEditor(database, storeId, actor.actor.uid);

    if (!editor.ok) {
      return response.status(editor.status).json({ success: false, reason: editor.reason });
    }

    const accountSnapshot = await database.collection("storeAccounts").doc(storeId).get();
    const account = accountSnapshot.exists ? accountSnapshot.data() || {} : {};
    const nowMillis = typeof deps.now === "function" ? deps.now() : Date.now();
    const target = findAreaUsageTarget(account.countryCode, account.prefecture, account.city);
    let statsDoc = null;
    let stateDoc = null;

    if (target) {
      const docs = await Promise.all([
        readCachedDoc(database, AREA_USAGE_STATS_COLLECTION, areaUsageStatsDocId(target.countryCode, target.prefecture), nowMillis),
        readCachedDoc(database, AREA_USAGE_STATE_COLLECTION, AREA_USAGE_STATE_ID, nowMillis)
      ]);
      statsDoc = docs[0];
      stateDoc = docs[1];
    }

    return response.status(200).json(Object.assign({ success: true, storeId: storeId }, buildStoreAreaUsageResponse(account, statsDoc, stateDoc, nowMillis)));
  } catch (error) {
    console.error("地域の利用状況：店主の表示エラー：", error && error.message);
    return response.status(500).json({ success: false, reason: "server_error" });
  }
}

// ---------- 店主向け「あなたのお店の反応」(リストNo.15、2026-12-24代表承認) ----------
//
// 専用ページ(/shop/{storeId})の閲覧回数と、電話・地図・予約・購入・共有等の行動
// (shop_action_click)を、地域の利用状況と同じ30分ごとの定期実行で GA4 から取得し、
// 店舗ごとに保存する。店主の画面(mode storeShopUsage)は保存済みの値だけを返し、
// その店舗の owner だけが自分の店の数字を見られる。
// 数字は盛らない・隠さない：自分の店の数字なので少人数の秘匿はせず、実数をそのまま返す。
// GA4 のしきい値で伏せられた可能性がある時は thresholded を付け、画面では 0回と断定しない。
// 行動の集計は GA4 のカスタムディメンション(shop_id・action)の登録が前提。未登録の間は
// 行動だけ取得できず(actionsAvailable=false)、閲覧と地域の集計は止めない。

export const SHOP_USAGE_EVENT_NAME = "shop_action_click";
export const SHOP_USAGE_STATS_COLLECTION = "shopUsageStats";
const SHOP_USAGE_STATE_ID = "ga4";
export const SHOP_USAGE_ACTIONS = ["phone", "map", "reservation", "purchase", "share", "website", "social", "link", "imadake_read_more"];
const SHOP_USAGE_MAX_STORES = 500;

function shopUsageDateRanges() {
  return AREA_USAGE_PERIODS.map(function(period) {
    return { startDate: PERIOD_DAYS_BACK[period] === 0 ? "today" : PERIOD_DAYS_BACK[period] + "daysAgo", endDate: "today", name: period };
  });
}

// 専用ページの閲覧：pagePath が /shop/ で始まる行。店舗IDはパスの先頭部分。
async function fetchShopViewsReport(deps, token, propertyId) {
  return callGoogleApi(deps, token, GA4_DATA_API + "properties/" + propertyId + ":runReport", "POST", {
    dateRanges: shopUsageDateRanges(),
    dimensions: [{ name: "pagePath" }],
    metrics: [{ name: "screenPageViews" }],
    dimensionFilter: {
      filter: { fieldName: "pagePath", stringFilter: { matchType: "BEGINS_WITH", value: "/shop/" } }
    },
    limit: 10000,
    returnPropertyQuota: true
  }, "data");
}

// 行動：shop_action_click を shop_id × action で分ける(カスタムディメンション登録が前提)。
async function fetchShopActionsReport(deps, token, propertyId) {
  return callGoogleApi(deps, token, GA4_DATA_API + "properties/" + propertyId + ":runReport", "POST", {
    dateRanges: shopUsageDateRanges(),
    dimensions: [
      { name: "customEvent:shop_id" },
      { name: "customEvent:action" }
    ],
    metrics: [{ name: "eventCount" }],
    dimensionFilter: {
      filter: { fieldName: "eventName", stringFilter: { matchType: "EXACT", value: SHOP_USAGE_EVENT_NAME } }
    },
    limit: 10000,
    returnPropertyQuota: true
  }, "data");
}

export function shopIdFromPagePath(pagePath) {
  const match = /^\/shop\/([A-Za-z0-9_-]{1,100})(?:[/?#]|$)/.exec(typeof pagePath === "string" ? pagePath : "");
  return match ? match[1] : "";
}

function emptyShopPeriods() {
  const periods = {};
  AREA_USAGE_PERIODS.forEach(function(period) {
    periods[period] = { views: 0, actions: {}, actionTotal: 0 };
  });
  return periods;
}

// GA4 の応答(閲覧・行動) → 保存する文書。actionsReport が null の時は行動未取得。
export function buildShopUsageStatsDoc(viewsReport, actionsReport, options) {
  const metadata = viewsReport && viewsReport.metadata ? viewsReport.metadata : {};
  const thresholded = metadata.subjectToThresholding === true || metadata.dataLossFromOtherRow === true ||
    (actionsReport && actionsReport.metadata &&
      (actionsReport.metadata.subjectToThresholding === true || actionsReport.metadata.dataLossFromOtherRow === true));
  const timeZone = typeof metadata.timeZone === "string" && metadata.timeZone !== "" ? metadata.timeZone : "Asia/Tokyo";
  const todayKey = dateKeyInTimeZone(options.nowMillis, timeZone);
  const stores = {};

  const ensureStore = function(storeId) {
    if (!stores[storeId]) {
      if (Object.keys(stores).length >= SHOP_USAGE_MAX_STORES) {
        return null;
      }
      stores[storeId] = emptyShopPeriods();
    }
    return stores[storeId];
  };

  const viewHeaders = Array.isArray(viewsReport.dimensionHeaders) ? viewsReport.dimensionHeaders.map(function(header) { return header.name; }) : [];
  const viewRangeIndex = viewHeaders.indexOf("dateRange");
  const viewPathIndex = viewHeaders.indexOf("pagePath");
  (Array.isArray(viewsReport.rows) ? viewsReport.rows : []).forEach(function(row) {
    const period = viewRangeIndex >= 0 ? readDimension(row, viewRangeIndex) : AREA_USAGE_PERIODS[0];
    const storeId = shopIdFromPagePath(readDimension(row, viewPathIndex));
    if (storeId === "" || !AREA_USAGE_PERIODS.includes(period)) {
      return;
    }
    const store = ensureStore(storeId);
    if (store) {
      store[period].views += Math.max(0, Math.floor(readMetric(row, 0)));
    }
  });

  if (actionsReport) {
    const actionHeaders = Array.isArray(actionsReport.dimensionHeaders) ? actionsReport.dimensionHeaders.map(function(header) { return header.name; }) : [];
    const actionRangeIndex = actionHeaders.indexOf("dateRange");
    const shopIndex = actionHeaders.indexOf("customEvent:shop_id");
    const actionIndex = actionHeaders.indexOf("customEvent:action");
    (Array.isArray(actionsReport.rows) ? actionsReport.rows : []).forEach(function(row) {
      const period = actionRangeIndex >= 0 ? readDimension(row, actionRangeIndex) : AREA_USAGE_PERIODS[0];
      const storeId = readDimension(row, shopIndex);
      const action = readDimension(row, actionIndex);
      if (!/^[A-Za-z0-9_-]{1,100}$/.test(storeId) || !SHOP_USAGE_ACTIONS.includes(action) || !AREA_USAGE_PERIODS.includes(period)) {
        return;
      }
      const store = ensureStore(storeId);
      if (store) {
        const count = Math.max(0, Math.floor(readMetric(row, 0)));
        store[period].actions[action] = (store[period].actions[action] || 0) + count;
        store[period].actionTotal += count;
      }
    });
  }

  return {
    source: "ga4",
    timeZone: timeZone,
    periods: buildAreaUsagePeriods(todayKey),
    thresholded: thresholded === true,
    actionsAvailable: actionsReport !== null && actionsReport !== undefined,
    stores: stores,
    refreshedAt: Timestamp.fromMillis(options.nowMillis),
    runId: options.runId
  };
}

// 地域の集計と同じ定期実行の中で呼ぶ。失敗しても地域の集計は止めない(呼び出し側で分ける)。
async function refreshShopUsage(database, deps, token, propertyId, nowMillis, runId) {
  const viewsReport = await fetchShopViewsReport(deps, token, propertyId);
  let actionsReport = null;
  let actionsErrorCode = "";

  try {
    actionsReport = await fetchShopActionsReport(deps, token, propertyId);
  } catch (error) {
    // カスタムディメンション未登録など。閲覧だけでも保存し、行動は未取得と明記する。
    actionsErrorCode = error instanceof AreaUsageGa4Error ? error.code : "server_error";
  }

  const doc = buildShopUsageStatsDoc(viewsReport, actionsReport, { nowMillis: nowMillis, runId: runId });
  await database.collection(SHOP_USAGE_STATS_COLLECTION).doc(SHOP_USAGE_STATE_ID).set(doc);
  return { stores: Object.keys(doc.stores).length, actionsAvailable: doc.actionsAvailable, actionsErrorCode: actionsErrorCode };
}

// 保存済みの文書 → 店主の画面に返す形(その店舗の分だけ)。
export function buildStoreShopUsageResponse(storeId, statsDoc, nowMillis) {
  const refreshedAtMillis = statsDoc ? readMillis(statsDoc.refreshedAt) : 0;

  if (!statsDoc || refreshedAtMillis === 0) {
    return { status: "preparing" };
  }

  const store = statsDoc.stores && statsDoc.stores[storeId] ? statsDoc.stores[storeId] : null;
  const periods = {};

  AREA_USAGE_PERIODS.forEach(function(period) {
    const value = store && store[period] ? store[period] : { views: 0, actions: {}, actionTotal: 0 };
    const range = statsDoc.periods ? statsDoc.periods[period] : null;
    const actions = {};
    SHOP_USAGE_ACTIONS.forEach(function(action) {
      const count = value.actions && Number.isFinite(value.actions[action]) ? Math.max(0, Math.floor(value.actions[action])) : 0;
      if (count > 0) {
        actions[action] = count;
      }
    });
    periods[period] = {
      views: Number.isFinite(value.views) ? Math.max(0, Math.floor(value.views)) : 0,
      actions: actions,
      actionTotal: Number.isFinite(value.actionTotal) ? Math.max(0, Math.floor(value.actionTotal)) : 0,
      startDate: range ? range.startDate : "",
      endDate: range ? range.endDate : ""
    };
  });

  return {
    status: "ok",
    periods: periods,
    actionsAvailable: statsDoc.actionsAvailable === true,
    thresholded: statsDoc.thresholded === true,
    timeZone: typeof statsDoc.timeZone === "string" ? statsDoc.timeZone : "Asia/Tokyo",
    updatedAtMillis: refreshedAtMillis,
    stale: nowMillis - refreshedAtMillis > AREA_USAGE_STALE_AFTER_MS
  };
}

// mode: storeShopUsage (POST、ログイン済み店舗アカウント。その店舗の owner だけ)
// 保存済みの値だけを返す。GA4 は呼ばない。他の店舗の数字は返さない。
export async function handleStoreShopUsage(request, response, deps) {
  try {
    const actor = await deps.resolveStoreUserActor(request);

    if (!actor.ok) {
      return response.status(actor.status).json({ success: false, reason: actor.status === 401 ? "login_required" : "store_account_required" });
    }

    const body = (await deps.readRequestBody(request)) || {};
    const storeId = readStoreId(body);

    if (storeId === "") {
      return response.status(400).json({ success: false, reason: "invalid_store" });
    }

    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const editor = await checkStoreProfileEditor(database, storeId, actor.actor.uid);

    if (!editor.ok) {
      return response.status(editor.status).json({ success: false, reason: editor.reason });
    }

    const nowMillis = typeof deps.now === "function" ? deps.now() : Date.now();
    const statsDoc = await readCachedDoc(database, SHOP_USAGE_STATS_COLLECTION, SHOP_USAGE_STATE_ID, nowMillis);

    return response.status(200).json(Object.assign({ success: true, storeId: storeId }, buildStoreShopUsageResponse(storeId, statsDoc, nowMillis)));
  } catch (error) {
    console.error("お店の反応：店主の表示エラー：", error && error.message);
    return response.status(500).json({ success: false, reason: "server_error" });
  }
}
