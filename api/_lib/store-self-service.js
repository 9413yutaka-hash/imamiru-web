// ==========================================================================
// 正式店舗参加基盤 Phase 2A｜セルフ店舗登録(サーバー側)
// ==========================================================================
// メール確認済みの店舗アカウント(Phase 1)が、運営を介さずに自分の店舗・施設を
// 登録する。運営が店舗キー・専用URL(token)を発行する旧方式とは別の経路で、
// セルフ登録店舗にはtokenHashを一切作らない(=validateStoreToken()では必ず
// 不一致になり、旧URL経路では操作できない)。
//
// 作成するデータ(すべてサーバーのAdmin SDKだけが読み書きする)
//   storeAccounts/{storeId}        管理情報。所在地の項目名は運営登録店舗(STEP 4A
//                                  Option A)と同じにし、後のPhaseで今だけ投稿が
//                                  無改修でこの所在地を使えるようにする
//   storeMembers/{storeId}_{uid}   店舗とログインユーザーの関係(role:"owner")
//   storeProfiles/{storeId}        常設の公開情報の最低限のdraft(まだ公開しない)
//
// 1 uid = 1 store の制約は置かない(storeMembersは店舗×ユーザーの組で持つ)。
// 既存の運営無料店舗(submissions)は重複の疑いを調べるために読むだけで、
// 書き換え・紐付け・統合は一切しない。
// このファイルはVercel Functionではない(api/moderate-submission.jsから呼ばれる)。

import {
  readAccountDeletion
} from "./account-deletion-state.js";

import {
  FieldValue
} from "firebase-admin/firestore";

import {
  encodeTownNowGeohash,
  computeTownNowDistanceKm
} from "./town-now-threads.js";

import {
  buildImadakeRegionKey
} from "./imadake.js";

import {
  STORE_MANAGED_PLAN_SIGNUP_ENABLED
} from "./store-custom-plan-billing.js";

import {
  JAPAN_MUNICIPALITIES_BY_PREFECTURE
} from "./japan-municipalities.js";

const STORE_ACCOUNTS_COLLECTION = "storeAccounts";
const STORE_MEMBERS_COLLECTION = "storeMembers";
const STORE_PROFILES_COLLECTION = "storeProfiles";
const STORE_REGISTRATION_RATE_LIMITS_COLLECTION = "storeRegistrationRateLimits";

export const STORE_NAME_MAX_LENGTH = 60;
export const STORE_ADDRESS_MAX_LENGTH = 200;
const STORE_REVIEW_REASON_MAX_LENGTH = 200;

// 常設店舗のカテゴリ(内部値は英語code。表示名は画面側の翻訳キーで出す)。
// TOPの既存カテゴリ(日本語の内部値)への対応付けは、旅行者へ公開する段階(2D)で行う。
export const STORE_CATEGORY_CODES = [
  "gourmet",
  "cafe_sweets",
  "shopping",
  // 2026-12-13追加｜ハンドメイド・工房(物販系のためショッピングの次)。
  "handmade",
  "sightseeing_experience",
  "nightlife",
  "beauty_relaxation",
  // 2026-12-13追加｜フィットネス・運動指導(パーソナルトレーナー・ヨガ・教室等)。
  "fitness",
  // 2026-12-13追加｜ペットサービス(トリミング・ペットホテル・シッター等。動物病院は含めない)。
  "pet_service",
  // 2026-12-13追加｜写真・撮影／習い事・教室／レンタル(チャッピー提示の業種拡充)。
  "photo",
  "lessons",
  "rental",
  // 2026-12-21追加｜占い・ヒーリング(占い師・ヒーラー・スピリチュアル系)。
  // 既存カテゴリの並びは変えず、rental の後・lodging の前に足す(append-only)。
  "spiritual",
  "lodging",
  "other"
];

const STORE_SOURCE_LANGUAGES = ["ja", "en"];

// 連打・機械的な大量登録を止めるための待ち時間(同じユーザー単位)。
const STORE_REGISTRATION_PREVIEW_COOLDOWN_MS = 3 * 1000;
const STORE_REGISTRATION_COOLDOWN_MS = 30 * 1000;

// 「異常な連続登録」の目安：同じユーザーが24時間以内にこの件数を超えて登録したら、記録(reviewFlags)に残す。
// STEP 42-D(代表決定)：運営確認(pending_review)へは回さない。登録はカード登録済みなら即時に有効。
const STORE_RAPID_REGISTRATION_WINDOW_MS = 24 * 60 * 60 * 1000;
const STORE_RAPID_REGISTRATION_LIMIT = 3;

// 「既存店舗との強い重複疑い」：名前(表記ゆれを除いた形)が完全に同じで、
// かつ100m以内。名前が似ているだけ・近いだけでは審査待ちにしない(保守的)。
const STORE_DUPLICATE_RADIUS_KM = 0.1;

const STORE_GEOCODING_TIMEOUT_MS = 8000;

// Google Geocodingの第1行政区分の略称(short_name)が、ISO 3166-2の地域コードと
// 一致することを確認できている国だけ、日本以外でもregionKeyを作る。
// それ以外の国は空文字にする(国・座標が正しく保存されることを優先)。
const REGION_KEY_SHORT_NAME_COUNTRIES = ["US", "CA", "AU"];

// 住所の結果がこれらの種類「だけ」の場合は、店舗の位置として粗すぎる
// (国・都道府県・市区町村の中心点等)ため登録しない。
const COARSE_GEOCODE_RESULT_TYPES = [
  "political",
  "country",
  "administrative_area_level_1",
  "administrative_area_level_2",
  "administrative_area_level_3",
  "administrative_area_level_4",
  "administrative_area_level_5",
  "colloquial_area",
  "locality",
  "sublocality",
  "sublocality_level_1",
  "postal_code",
  "postal_code_prefix",
  "natural_feature"
];


function readTrimmedString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function countCharacters(text) {
  return Array.from(text).length;
}

// 1行テキスト。上限超過・改行・制御文字を含む場合はnull(=不正)を返す。
function readSingleLineText(value, maxLength) {
  const text = readTrimmedString(value);

  if (
    countCharacters(text) > maxLength ||
    /[\u0000-\u001F\u007F]/.test(text)
  ) {
    return null;
  }

  return text;
}

function readCountryCode(value) {
  const code = readTrimmedString(value).toUpperCase();

  return /^[A-Z]{2}$/.test(code) ? code : "";
}

function readCoordinate(value, min, max) {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max
    ? value
    : null;
}

// 重複判定用の店名。全角半角・大文字小文字・空白・記号の違いだけを無視する。
export function normalizeStoreNameForMatching(value) {
  return String(value || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function readStoreRegistrationInput(body) {
  const storeName = readSingleLineText(body.storeName, STORE_NAME_MAX_LENGTH);

  if (storeName === null || storeName === "") {
    return { ok: false, field: "storeName" };
  }

  const categoryCode = readTrimmedString(body.categoryCode);

  if (!STORE_CATEGORY_CODES.includes(categoryCode)) {
    return { ok: false, field: "categoryCode" };
  }

  const countryCode = readCountryCode(body.countryCode);

  if (countryCode === "") {
    return { ok: false, field: "countryCode" };
  }

  // 2026-11-22 代表決定｜固定の店舗がない形態(キッチンカー・出店・出張など)は、住所なしで
  // 登録できる(locationMode: "mobile")。住所の代わりに、主な活動エリア(都道府県・市区町村)を
  // 市区町村マスタで確かめて持つ。座標は持たない(今日の場所は今だけ投稿ごとに持つ)。
  const locationMode = body.locationMode === "mobile" ? "mobile" : "fixed";

  if (locationMode === "mobile") {
    if (countryCode !== "JP") {
      return { ok: false, field: "countryCode" };
    }

    const activityPrefecture = readSingleLineText(body.activityPrefecture, 20);
    const activityCity = readSingleLineText(body.activityCity, 60);
    const cities = activityPrefecture ? JAPAN_MUNICIPALITIES_BY_PREFECTURE[activityPrefecture] : null;

    if (!activityPrefecture || !activityCity || !Array.isArray(cities) || !cities.includes(activityCity)) {
      return { ok: false, field: "activityArea" };
    }

    const sourceLanguageMobile = STORE_SOURCE_LANGUAGES.includes(body.sourceLanguage)
      ? body.sourceLanguage
      : "ja";

    return {
      ok: true,
      storeName: storeName,
      categoryCode: categoryCode,
      countryCode: countryCode,
      address: "",
      locationMode: "mobile",
      activityPrefecture: activityPrefecture,
      activityCity: activityCity,
      sourceLanguage: sourceLanguageMobile
    };
  }

  const address = readSingleLineText(body.address, STORE_ADDRESS_MAX_LENGTH);

  if (address === null || address === "") {
    return { ok: false, field: "address" };
  }

  const sourceLanguage = STORE_SOURCE_LANGUAGES.includes(body.sourceLanguage)
    ? body.sourceLanguage
    : "ja";

  return {
    ok: true,
    storeName: storeName,
    categoryCode: categoryCode,
    countryCode: countryCode,
    address: address,
    locationMode: "fixed",
    activityPrefecture: "",
    activityCity: "",
    sourceLanguage: sourceLanguage
  };
}

function readLocationInput(body) {
  const countryCode = readCountryCode(body.countryCode);

  if (countryCode === "") {
    return { ok: false, field: "countryCode" };
  }

  const address = readSingleLineText(body.address, STORE_ADDRESS_MAX_LENGTH);

  if (address === null || address === "") {
    return { ok: false, field: "address" };
  }

  return { ok: true, countryCode: countryCode, address: address };
}

function buildRegionKeyForCountry(countryCode, adminArea1) {
  if (!adminArea1) {
    return "";
  }

  if (countryCode === "JP") {
    return buildImadakeRegionKey(countryCode, adminArea1.long_name);
  }

  const shortName =
    typeof adminArea1.short_name === "string" ? adminArea1.short_name.trim() : "";

  if (
    REGION_KEY_SHORT_NAME_COUNTRIES.includes(countryCode) &&
    /^[A-Z]{2,3}$/.test(shortName)
  ) {
    return countryCode + "-" + shortName;
  }

  return "";
}

// 住所 → 座標・国・第1行政区分・市区町村(サーバー側Google Geocoding)。
// 既存の運営用geocodeStoreAddress()(日本・日本語固定)は変更せず、こちらは
// 店舗が選んだ国(components=country:XX)の中だけで検索する。地名は日本なら
// 日本語、それ以外は英語で取得する(運営登録店舗の日本語表記と揃えるため)。
// 失敗時は例外を投げず{ ok:false, reason }を返す(呼び出し元は何も保存しない)。
export async function geocodeStoreAddressInCountry(
  address,
  countryCode,
  deps
) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return { ok: false, reason: "geocoding_unavailable" };
  }

  const requestUrl = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  requestUrl.searchParams.set("address", address);
  requestUrl.searchParams.set("components", "country:" + countryCode);
  requestUrl.searchParams.set("region", countryCode.toLowerCase());
  requestUrl.searchParams.set("language", countryCode === "JP" ? "ja" : "en");
  requestUrl.searchParams.set("key", apiKey);

  const abortController = new AbortController();
  const timeoutId = setTimeout(function() {
    abortController.abort();
  }, STORE_GEOCODING_TIMEOUT_MS);

  let responseData;

  try {
    const response = await fetch(requestUrl, { signal: abortController.signal });
    responseData = await response.json();
  } catch (error) {
    return { ok: false, reason: "geocoding_unavailable" };
  } finally {
    clearTimeout(timeoutId);
  }

  if (responseData && responseData.status === "ZERO_RESULTS") {
    return { ok: false, reason: "address_not_found" };
  }

  if (
    !responseData ||
    responseData.status !== "OK" ||
    !Array.isArray(responseData.results) ||
    responseData.results.length === 0
  ) {
    return { ok: false, reason: "geocoding_unavailable" };
  }

  const result = responseData.results[0];
  const components = result.address_components;
  const resultTypes = Array.isArray(result.types) ? result.types : [];

  if (
    resultTypes.length === 0 ||
    resultTypes.every(function(type) {
      return COARSE_GEOCODE_RESULT_TYPES.includes(type);
    })
  ) {
    return { ok: false, reason: "location_too_coarse" };
  }

  const country = deps.findAddressComponentByType(components, "country");
  const resolvedCountryCode =
    country && typeof country.short_name === "string"
      ? country.short_name.toUpperCase()
      : "";

  if (resolvedCountryCode !== countryCode) {
    return { ok: false, reason: "country_mismatch" };
  }

  const location = result.geometry && result.geometry.location ? result.geometry.location : null;
  const latitude = location ? readCoordinate(location.lat, -90, 90) : null;
  const longitude = location ? readCoordinate(location.lng, -180, 180) : null;

  if (latitude === null || longitude === null) {
    return { ok: false, reason: "address_not_found" };
  }

  const adminArea1 = deps.findAddressComponentByType(components, "administrative_area_level_1");
  const locality = deps.findAddressComponentByType(components, "locality");
  const postalTown = deps.findAddressComponentByType(components, "postal_town");
  const adminArea2 = deps.findAddressComponentByType(components, "administrative_area_level_2");
  const sublocality1 = deps.findAddressComponentByType(components, "sublocality_level_1");
  const longName = function(component) {
    return component && typeof component.long_name === "string" ? component.long_name : "";
  };

  let city = longName(locality) || longName(postalTown);

  // 政令指定都市の区(例：大阪市＋北区)は、運営登録店舗と同じ「大阪市北区」の形にする。
  if (
    countryCode === "JP" &&
    city.endsWith("市") &&
    longName(sublocality1).endsWith("区")
  ) {
    city = city + longName(sublocality1);
  }

  if (city === "") {
    city = longName(adminArea2) || longName(sublocality1);
  }

  return {
    ok: true,
    latitude: latitude,
    longitude: longitude,
    countryCode: countryCode,
    // 項目名は運営登録店舗(STEP 4A)に合わせてprefectureのまま。日本以外では
    // 「第1行政区分(州・省等)」の名前を入れる。
    prefecture: longName(adminArea1),
    city: city,
    regionKey: buildRegionKeyForCountry(countryCode, adminArea1),
    formattedAddress: typeof result.formatted_address === "string" ? result.formatted_address : "",
    partialMatch: result.partial_match === true
  };
}

// オーナー化 MVP-1｜座標 → 国・第1行政区分・市区町村・regionKey(逆ジオコーディング)。
// 運営無料掲載を「新しい店舗」として引き継ぐ時に、運営が置いた座標から
// 世界共通の構造化所在地を作るために使う(座標そのものは変えない)。
// 失敗時は例外を投げず{ ok:false, reason }を返す。
export async function reverseGeocodeStoreLocation(latitude, longitude, deps) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return { ok: false, reason: "geocoding_unavailable" };
  }

  const lat = readCoordinate(latitude, -90, 90);
  const lng = readCoordinate(longitude, -180, 180);

  if (lat === null || lng === null) {
    return { ok: false, reason: "location_missing" };
  }

  const request = async function(language) {
    const requestUrl = new URL("https://maps.googleapis.com/maps/api/geocode/json");
    requestUrl.searchParams.set("latlng", lat + "," + lng);
    requestUrl.searchParams.set("language", language);
    requestUrl.searchParams.set("key", apiKey);

    const abortController = new AbortController();
    const timeoutId = setTimeout(function() {
      abortController.abort();
    }, STORE_GEOCODING_TIMEOUT_MS);

    try {
      const response = await fetch(requestUrl, { signal: abortController.signal });
      return await response.json();
    } finally {
      clearTimeout(timeoutId);
    }
  };

  let responseData;

  try {
    // まず英語で国を判定し、日本なら運営登録店舗と同じ日本語の地名で取り直す。
    responseData = await request("en");
    const firstCountry =
      responseData && Array.isArray(responseData.results) && responseData.results[0]
        ? deps.findAddressComponentByType(responseData.results[0].address_components, "country")
        : null;

    if (firstCountry && firstCountry.short_name === "JP") {
      responseData = await request("ja");
    }
  } catch (error) {
    return { ok: false, reason: "geocoding_unavailable" };
  }

  if (
    !responseData ||
    responseData.status !== "OK" ||
    !Array.isArray(responseData.results) ||
    responseData.results.length === 0
  ) {
    return { ok: false, reason: responseData && responseData.status === "ZERO_RESULTS" ? "address_not_found" : "geocoding_unavailable" };
  }

  const components = responseData.results[0].address_components;
  const country = deps.findAddressComponentByType(components, "country");
  const countryCode =
    country && typeof country.short_name === "string" ? country.short_name.toUpperCase() : "";

  if (!/^[A-Z]{2}$/.test(countryCode)) {
    return { ok: false, reason: "address_not_found" };
  }

  const longName = function(component) {
    return component && typeof component.long_name === "string" ? component.long_name : "";
  };
  const adminArea1 = deps.findAddressComponentByType(components, "administrative_area_level_1");
  const locality = deps.findAddressComponentByType(components, "locality");
  const postalTown = deps.findAddressComponentByType(components, "postal_town");
  const adminArea2 = deps.findAddressComponentByType(components, "administrative_area_level_2");
  const sublocality1 = deps.findAddressComponentByType(components, "sublocality_level_1");

  let city = longName(locality) || longName(postalTown);

  if (countryCode === "JP" && city.endsWith("市") && longName(sublocality1).endsWith("区")) {
    city = city + longName(sublocality1);
  }

  if (city === "") {
    city = longName(adminArea2) || longName(sublocality1);
  }

  return {
    ok: true,
    latitude: lat,
    longitude: lng,
    countryCode: countryCode,
    prefecture: longName(adminArea1),
    city: city,
    regionKey: buildRegionKeyForCountry(countryCode, adminArea1),
    formattedAddress:
      typeof responseData.results[0].formatted_address === "string"
        ? responseData.results[0].formatted_address
        : ""
  };
}

function sendError(response, status, reason, extra) {
  return response.status(status).json(
    Object.assign({ success: false, reason: reason }, extra || {})
  );
}

// ログイン済み・メール確認済みの店舗アカウントだけを通す。権限判定はuidだけで行う。
export async function requireVerifiedStoreUser(request, response, deps) {
  const result = await deps.resolveStoreUserActor(request);

  if (!result.ok) {
    sendError(response, result.status, result.status === 401 ? "login_required" : "store_account_required");
    return null;
  }

  if (result.actor.emailVerified !== true) {
    sendError(response, 403, "email_not_verified");
    return null;
  }

  return result.actor;
}

function buildPublicLocation(location) {
  return {
    formattedAddress: location.formattedAddress,
    countryCode: location.countryCode,
    prefecture: location.prefecture,
    city: location.city,
    regionKey: location.regionKey,
    latitude: location.latitude,
    longitude: location.longitude,
    partialMatch: location.partialMatch
  };
}

// 既存の店舗(運営登録・セルフ登録のstoreAccounts、運営無料店舗submissions)の中に、
// 同じ名前で100m以内のものがあるかを調べる。読むだけで、何も書き換えない。
async function findStrongDuplicates(database, candidate, uid) {
  const normalizedName = normalizeStoreNameForMatching(candidate.storeName);

  if (normalizedName === "") {
    return [];
  }

  const matches = [];
  const isStrongMatch = function(name, latitude, longitude) {
    return (
      typeof latitude === "number" &&
      typeof longitude === "number" &&
      normalizeStoreNameForMatching(name) === normalizedName &&
      computeTownNowDistanceKm(candidate.latitude, candidate.longitude, latitude, longitude) <=
        STORE_DUPLICATE_RADIUS_KM
    );
  };

  const storeAccountsSnapshot = await database.collection(STORE_ACCOUNTS_COLLECTION).get();

  storeAccountsSnapshot.docs.forEach(function(documentSnapshot) {
    const data = documentSnapshot.data() || {};

    if (isStrongMatch(data.storeName, data.latitude, data.longitude)) {
      matches.push({
        source: "storeAccounts",
        id: documentSnapshot.id,
        sameOwner:
          data.createdByType === "storeUser" &&
          data.createdByUid === uid &&
          data.registrationStatus !== "rejected"
      });
    }
  });

  const freeListingsSnapshot = await database
    .collection("submissions")
    .where("isPermanentAd", "==", true)
    .get();

  freeListingsSnapshot.docs.forEach(function(documentSnapshot) {
    const data = documentSnapshot.data() || {};

    if (isStrongMatch(data.shopName, data.latitude, data.longitude)) {
      matches.push({ source: "submissions", id: documentSnapshot.id, sameOwner: false });
    }
  });

  return matches;
}

async function countRecentRegistrationsByUser(database, uid) {
  const snapshot = await database
    .collection(STORE_MEMBERS_COLLECTION)
    .where("uid", "==", uid)
    .get();

  const since = Date.now() - STORE_RAPID_REGISTRATION_WINDOW_MS;

  return snapshot.docs.filter(function(documentSnapshot) {
    const data = documentSnapshot.data() || {};

    return (
      data.role === "owner" &&
      data.createdAt &&
      typeof data.createdAt.toMillis === "function" &&
      data.createdAt.toMillis() >= since
    );
  }).length;
}


// mode: storeRegistrationPreview (POST、メール確認済み店舗アカウント)
// { countryCode, address } → 所在地の確認結果だけを返す。何も保存しない。
export async function handleStoreRegistrationPreview(request, response, deps) {
  try {
    const actor = await requireVerifiedStoreUser(request, response, deps);

    if (!actor) {
      return;
    }

    const input = readLocationInput(deps.readRequestBody(request));

    if (!input.ok) {
      return sendError(response, 400, "invalid_input", { field: input.field });
    }

    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const allowed = await deps.claimRateLimit(
      database,
      STORE_REGISTRATION_RATE_LIMITS_COLLECTION,
      deps.computeRateLimitIdentifier("storeRegistrationPreview", actor.uid),
      STORE_REGISTRATION_PREVIEW_COOLDOWN_MS
    );

    if (!allowed) {
      return sendError(response, 429, "rate_limited");
    }

    const location = await geocodeStoreAddressInCountry(input.address, input.countryCode, deps);

    if (!location.ok) {
      return sendError(response, location.reason === "geocoding_unavailable" ? 503 : 400, location.reason);
    }

    return response.status(200).json({
      success: true,
      location: buildPublicLocation(location)
    });
  } catch (error) {
    console.error("セルフ店舗登録：所在地確認エラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}


// mode: storeSelfRegister (POST、メール確認済み店舗アカウント)
// { storeName, categoryCode, countryCode, address, sourceLanguage, planConsentVersion }
// 所在地はクライアントの値を信用せず、サーバーで改めてGeocodingして確定する。
// 2026-11-18 代表決定(STEP 58の変更)｜新規登録では契約を作らない(下書きの店舗だけを作る)。
// 契約は公開の申込みの時に storeCustomPlanSubscribe で別に作る。
export async function handleStoreSelfRegister(request, response, deps) {
  try {
    const actor = await requireVerifiedStoreUser(request, response, deps);

    if (!actor) {
      return;
    }

    const input = readStoreRegistrationInput(deps.readRequestBody(request));

    if (!input.ok) {
      return sendError(response, 400, "invalid_input", { field: input.field });
    }

    const database = deps.getFirestore(deps.getFirebaseAdminApp());

    // STEP 47-B｜退会を受け付けたアカウントは、新しい店舗を登録できない(保存のトランザクションでも確かめる)。
    if (await readAccountDeletion(database, actor.uid)) {
      return sendError(response, 409, "account_deleting");
    }

    // 2026-11-18 代表決定(STEP 58の変更)｜新規登録は月額100円の契約と切り離す。カード登録・料金への
    // 同意・契約は、公開の申込みの時に storeCustomPlanSubscribe で行う。ここでは下書きの店舗だけを作る。

    const allowed = await deps.claimRateLimit(
      database,
      STORE_REGISTRATION_RATE_LIMITS_COLLECTION,
      deps.computeRateLimitIdentifier("storeSelfRegister", actor.uid),
      STORE_REGISTRATION_COOLDOWN_MS
    );

    if (!allowed) {
      return sendError(response, 429, "rate_limited");
    }

    // mobile(住所なし)は Geocoding せず、活動エリア(都道府県・市区町村)だけを持つ。
    // 座標は持たない(公開条件の location は store-profile.js 側でエリアで代替判定する)。
    let location = null;

    if (input.locationMode === "mobile") {
      location = {
        formattedAddress: "",
        latitude: null,
        longitude: null,
        countryCode: input.countryCode,
        prefecture: input.activityPrefecture,
        city: input.activityCity,
        regionKey: buildImadakeRegionKey(input.countryCode, input.activityPrefecture)
      };
    } else {
      location = await geocodeStoreAddressInCountry(input.address, input.countryCode, deps);

      if (!location.ok) {
        return sendError(response, location.reason === "geocoding_unavailable" ? 503 : 400, location.reason);
      }
    }

    const duplicates = await findStrongDuplicates(
      database,
      {
        storeName: input.storeName,
        latitude: location.latitude,
        longitude: location.longitude
      },
      actor.uid
    );

    if (duplicates.some(function(match) { return match.sameOwner; })) {
      return sendError(response, 409, "already_registered");
    }

    // STEP 42-D｜重複の候補・短時間の大量登録は記録(reviewFlags・duplicateCandidates)として残し、運営の承認待ちにはしない。
    const reviewFlags = [];

    if (duplicates.length > 0) {
      reviewFlags.push("possible_duplicate");
    }

    if (
      (await countRecentRegistrationsByUser(database, actor.uid)) >= STORE_RAPID_REGISTRATION_LIMIT
    ) {
      reviewFlags.push("rapid_registrations");
    }

    const registrationStatus = "active";
    const storeRef = database.collection(STORE_ACCOUNTS_COLLECTION).doc();
    const storeId = storeRef.id;
    const memberRef = database.collection(STORE_MEMBERS_COLLECTION).doc(storeId + "_" + actor.uid);
    const profileRef = database.collection(STORE_PROFILES_COLLECTION).doc(storeId);

    let deletionStarted = false;
    let plan = null;
    const nowMillis = typeof deps.now === "function" ? deps.now() : Date.now();

    await database.runTransaction(async function(transaction) {
      const existing = await Promise.all([
        transaction.get(storeRef),
        transaction.get(memberRef),
        transaction.get(profileRef)
      ]);

      if (existing.some(function(snapshot) { return snapshot.exists; })) {
        throw new Error("store_id_collision");
      }

      // STEP 47-B｜退会の受付と同時の登録でも、店舗を作らない(退会の記録と同じトランザクションで確かめる)。
      deletionStarted = Boolean(await readAccountDeletion(database, actor.uid, transaction));

      if (deletionStarted) {
        return;
      }

      // 管理情報。tokenHashは作らない(旧store token経路では操作できない)。
      const locationFields = {
        address: input.address,
        locationMode: input.locationMode,
        locationFormattedAddress: location.formattedAddress,
        countryCode: location.countryCode,
        prefecture: location.prefecture,
        city: location.city,
        regionKey: location.regionKey,
        locationSource: input.locationMode === "mobile" ? "storeSelfActivityArea" : "storeSelfGeocode",
        locationUpdatedAt: FieldValue.serverTimestamp()
      };

      if (input.locationMode !== "mobile") {
        locationFields.latitude = location.latitude;
        locationFields.longitude = location.longitude;
        locationFields.geohash = encodeTownNowGeohash(location.latitude, location.longitude);
      }

      transaction.set(storeRef, Object.assign({
        storeName: input.storeName,
        enabled: true,
        createdByType: "storeUser",
        createdByUid: actor.uid,
        registrationStatus: registrationStatus,
        reviewFlags: reviewFlags,
        duplicateCandidates: duplicates.map(function(match) {
          return { source: match.source, id: match.id };
        }),
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      }, locationFields));

      transaction.set(memberRef, {
        storeId: storeId,
        uid: actor.uid,
        role: "owner",
        status: "active",
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      });

      // 常設の公開情報の最低限のdraft。まだ旅行者へは公開しない(2Dで公開)。
      transaction.set(profileRef, {
        storeId: storeId,
        status: "draft",
        storeName: input.storeName,
        categoryCode: input.categoryCode,
        sourceLanguage: input.sourceLanguage,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      });
    });

    if (deletionStarted) {
      return sendError(response, 409, "account_deleting");
    }

    return response.status(200).json({
      success: true,
      storeId: storeId,
      registrationStatus: registrationStatus,
      plan: plan
    });
  } catch (error) {
    console.error("セルフ店舗登録：登録エラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}


// mode: storeMyStores (POST、ログイン済み店舗アカウント)
// 自分がメンバーになっている店舗の概要を返す(複数店舗を前提にした形)。
// STEP 57｜一か所から確認できるよう、固定の公開 URL(storePageUrl)・旅行者に公開されているか(publiclyVisible)・
// 月額100円プランの状態(planState)を足す。契約の情報は owner の店舗だけ。読み取りに失敗した項目は null(一覧は止めない)。
// 契約の記録はこのファイルでは読まない(deps.readStorePlanSummary＝store-profile.js の readStorePlanSummaryForList)。
export async function handleStoreMyStores(request, response, deps) {
  try {
    const result = await deps.resolveStoreUserActor(request);

    if (!result.ok) {
      return sendError(response, result.status, result.status === 401 ? "login_required" : "store_account_required");
    }

    const uid = result.actor.uid;
    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const membersSnapshot = await database
      .collection(STORE_MEMBERS_COLLECTION)
      .where("uid", "==", uid)
      .get();

    const memberships = membersSnapshot.docs
      .map(function(documentSnapshot) {
        return documentSnapshot.data() || {};
      })
      .filter(function(member) {
        return member.status === "active" && typeof member.storeId === "string";
      });

    const stores = await Promise.all(
      memberships.map(async function(member) {
        const snapshots = await Promise.all([
          database.collection(STORE_ACCOUNTS_COLLECTION).doc(member.storeId).get(),
          database.collection(STORE_PROFILES_COLLECTION).doc(member.storeId).get()
        ]);

        if (!snapshots[0].exists) {
          return null;
        }

        const account = snapshots[0].data() || {};
        const profile = snapshots[1].exists ? snapshots[1].data() || {} : {};
        let planSummary = { planState: null, planAccessUntilMillis: 0, planKind: null };
        let publiclyVisible = null;

        if (member.role === "owner" && typeof deps.readStorePlanSummary === "function") {
          try {
            planSummary = await deps.readStorePlanSummary(database, member.storeId);
          } catch (planError) {
            planSummary = { planState: null, planAccessUntilMillis: 0, planKind: null };
          }
        }

        if (typeof deps.isStorePubliclyVisible === "function") {
          try {
            publiclyVisible = (await deps.isStorePubliclyVisible(database, member.storeId)) === true;
          } catch (visibleError) {
            publiclyVisible = null;
          }
        }

        return {
          storeId: member.storeId,
          role: member.role,
          storeName: typeof account.storeName === "string" ? account.storeName : "",
          categoryCode: typeof profile.categoryCode === "string" ? profile.categoryCode : "",
          registrationStatus:
            account.enabled !== true && account.registrationStatus === "active"
              ? "suspended"
              : account.registrationStatus || "active",
          profileStatus: typeof profile.status === "string" ? profile.status : "draft",
          countryCode: account.countryCode || "",
          locationMode: account.locationMode === "mobile" ? "mobile" : "fixed",
          prefecture: account.prefecture || "",
          city: account.city || "",
          formattedAddress: account.locationFormattedAddress || account.address || "",
          storePageUrl: "https://machinau.jp/shop/" + encodeURIComponent(member.storeId),
          publiclyVisible: publiclyVisible,
          planState: planSummary.planState,
          planAccessUntilMillis: planSummary.planAccessUntilMillis,
          planKind: planSummary.planKind || "self",
          createdAtMillis:
            account.createdAt && typeof account.createdAt.toMillis === "function"
              ? account.createdAt.toMillis()
              : 0
        };
      })
    );

    return response.status(200).json({
      success: true,
      managedPlanSignupAvailable:
        STORE_MANAGED_PLAN_SIGNUP_ENABLED === true ||
        (typeof deps.isStoreCustomPlanTrialEnabled === "function" && deps.isStoreCustomPlanTrialEnabled() === true),
      stores: stores
        .filter(Boolean)
        .sort(function(first, second) {
          return first.createdAtMillis - second.createdAtMillis;
        })
    });
  } catch (error) {
    console.error("セルフ店舗登録：店舗一覧エラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}


// ===== STEP 56｜店舗・施設名と所在地の変更(店主本人) =====
// mode: storeIdentityUpdate (POST、メール確認済み店舗アカウントの有効な owner、編集できる店舗だけ)
// { storeId, storeName, address, activityPrefecture?, activityCity? }
// ・住所なし(mobile)の店舗は、住所が空で activityPrefecture/activityCity が来たら活動エリアの変更として扱う。
// ・国は登録の時のまま(変えない)。住所は登録と同じく、サーバーで改めて Geocoding して確定する
//   (クライアントの座標・地名は使わない)。住所が変わらなければ所在地は今のまま。
// ・重複の疑いは登録と同じ判定で作り直す(自分の店舗は除く)。同じ店主の別の店舗と同じ名前で100m以内は 409。
//   運営無料掲載との重複の疑いは記録に残り、紐付いていない時は旅行者への公開の条件を満たさない(登録と同じ)。
// ・店舗 ID(固定の公開ページ /shop/{storeId})は変わらない。契約・請求・紐付け(storeListingLinks)・
//   運営無料掲載(submissions)は書き換えない。
// ・変更の前後は storeIdentityEvents に追記する(消さない。サーバーだけが書く)。
const STORE_IDENTITY_EVENTS_COLLECTION = "storeIdentityEvents";
const STORE_IDENTITY_UPDATE_COOLDOWN_MS = 10 * 1000;

function readStoreIdentityInput(body) {
  const storeId = readTrimmedString(body.storeId);

  if (storeId === "" || storeId.length > 100 || !/^[A-Za-z0-9_-]+$/.test(storeId)) {
    return { ok: false, field: "storeId" };
  }

  const storeName = readSingleLineText(body.storeName, STORE_NAME_MAX_LENGTH);

  if (storeName === null || storeName === "") {
    return { ok: false, field: "storeName" };
  }

  const address = readSingleLineText(body.address, STORE_ADDRESS_MAX_LENGTH);

  // 住所なし(mobile)登録の店舗は、店名だけの変更を住所空欄のまま通すため、ここでは
  // 空を許す。固定店舗で空が来た場合は、呼び出し側が店舗の状態を見て拒否する。
  if (address === null) {
    return { ok: false, field: "address" };
  }

  // 2026-11-23｜住所なし(mobile)店舗の活動エリア変更用に、登録と同じ項目を任意で受ける。
  // 使うかどうかは呼び出し側が店舗の状態(mobile・住所が空)で決める。読めない値は空として扱う。
  const activityPrefecture = readSingleLineText(body.activityPrefecture, 20);
  const activityCity = readSingleLineText(body.activityCity, 60);

  return {
    ok: true,
    storeId: storeId,
    storeName: storeName,
    address: address,
    activityPrefecture: activityPrefecture || "",
    activityCity: activityCity || ""
  };
}

function isActiveStoreOwner(memberData, uid, storeId) {
  return (
    !!memberData &&
    memberData.uid === uid &&
    memberData.storeId === storeId &&
    memberData.role === "owner" &&
    memberData.status === "active"
  );
}

function isEditableStoreAccount(accountData) {
  return !!accountData && accountData.registrationStatus === "active" && accountData.enabled === true;
}

function readStoredText(value) {
  return typeof value === "string" ? value : "";
}

export async function handleStoreIdentityUpdate(request, response, deps) {
  try {
    const actor = await requireVerifiedStoreUser(request, response, deps);

    if (!actor) {
      return;
    }

    const input = readStoreIdentityInput(deps.readRequestBody(request));

    if (!input.ok) {
      return sendError(response, 400, "invalid_input", { field: input.field });
    }

    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const storeRef = database.collection(STORE_ACCOUNTS_COLLECTION).doc(input.storeId);
    const memberRef = database.collection(STORE_MEMBERS_COLLECTION).doc(input.storeId + "_" + actor.uid);
    const profileRef = database.collection(STORE_PROFILES_COLLECTION).doc(input.storeId);
    const preSnapshots = await Promise.all([memberRef.get(), storeRef.get()]);

    // 他人の店舗・存在しない店舗は区別せず同じ応答にする(存在の有無を漏らさない)。
    if (!preSnapshots[0].exists || !isActiveStoreOwner(preSnapshots[0].data(), actor.uid, input.storeId) || !preSnapshots[1].exists) {
      return sendError(response, 404, "store_not_found");
    }

    const before = preSnapshots[1].data() || {};

    if (!isEditableStoreAccount(before)) {
      return sendError(response, 403, "store_not_editable");
    }

    // 固定店舗は住所を空にできない(住所なしへの変更は v1 では作らない)。
    // 住所なし(mobile)の店舗は、住所を入れて送れば固定店舗へ移行する。
    if (input.address === "" && before.locationMode !== "mobile") {
      return sendError(response, 400, "invalid_input", { field: "address" });
    }

    // 2026-11-18 代表決定(STEP 58の変更)｜店舗・施設名と所在地の変更にも契約は要らない。

    if (await readAccountDeletion(database, actor.uid)) {
      return sendError(response, 409, "account_deleting");
    }

    const nameChanged = input.storeName !== readStoredText(before.storeName);
    const addressChanged = input.address !== readStoredText(before.address);

    // 2026-11-23｜住所なし(mobile)の店舗は、住所を空のまま活動エリア(都道府県・市区町村)を
    // 送れば、エリアだけを変更できる(登録時と同じ市区町村マスタで確かめる。座標は持たない)。
    // 住所を入れて送れば、従来通り Geocoding して固定店舗へ移行する(下の addressChanged の経路)。
    let activityArea = null;

    if (before.locationMode === "mobile" && input.address === "" && (input.activityPrefecture !== "" || input.activityCity !== "")) {
      const cities = input.activityPrefecture ? JAPAN_MUNICIPALITIES_BY_PREFECTURE[input.activityPrefecture] : null;

      if (!input.activityPrefecture || !input.activityCity || !Array.isArray(cities) || !cities.includes(input.activityCity)) {
        return sendError(response, 400, "invalid_input", { field: "activityArea" });
      }

      activityArea = { prefecture: input.activityPrefecture, city: input.activityCity };
    }

    const areaChanged = !!activityArea && (activityArea.prefecture !== readStoredText(before.prefecture) || activityArea.city !== readStoredText(before.city));

    if (!nameChanged && !addressChanged && !areaChanged) {
      return response.status(200).json({ success: true, changed: false });
    }

    const allowed = await deps.claimRateLimit(
      database,
      STORE_REGISTRATION_RATE_LIMITS_COLLECTION,
      deps.computeRateLimitIdentifier("storeIdentityUpdate", actor.uid),
      STORE_IDENTITY_UPDATE_COOLDOWN_MS
    );

    if (!allowed) {
      return sendError(response, 429, "rate_limited");
    }

    let location = null;

    if (addressChanged) {
      const countryCode = readCountryCode(before.countryCode);

      if (countryCode === "") {
        return sendError(response, 409, "store_country_missing");
      }

      location = await geocodeStoreAddressInCountry(input.address, countryCode, deps);

      if (!location.ok) {
        return sendError(response, location.reason === "geocoding_unavailable" ? 503 : 400, location.reason);
      }
    }

    const duplicates = (await findStrongDuplicates(
      database,
      {
        storeName: input.storeName,
        latitude: location ? location.latitude : before.latitude,
        longitude: location ? location.longitude : before.longitude
      },
      actor.uid
    )).filter(function(match) {
      return !(match.source === "storeAccounts" && match.id === input.storeId);
    });

    if (duplicates.some(function(match) { return match.sameOwner; })) {
      return sendError(response, 409, "already_registered");
    }

    let outcome = null;

    await database.runTransaction(async function(transaction) {
      const snapshots = await Promise.all([
        transaction.get(memberRef),
        transaction.get(storeRef),
        transaction.get(profileRef)
      ]);

      if (!snapshots[0].exists || !isActiveStoreOwner(snapshots[0].data(), actor.uid, input.storeId) || !snapshots[1].exists) {
        outcome = { status: 404, reason: "store_not_found" };
        return;
      }

      const current = snapshots[1].data() || {};

      if (!isEditableStoreAccount(current)) {
        outcome = { status: 403, reason: "store_not_editable" };
        return;
      }

      // 退会の受付と同時の変更でも書き込まない(退会の記録と同じトランザクションで確かめる)。
      if (await readAccountDeletion(database, actor.uid, transaction)) {
        outcome = { status: 409, reason: "account_deleting" };
        return;
      }

      // 事前に読んだ後に別の操作で店名・住所が変わっていたら上書きしない(画面で読み直してもらう)。
      if (readStoredText(current.storeName) !== readStoredText(before.storeName) || readStoredText(current.address) !== readStoredText(before.address)) {
        outcome = { status: 409, reason: "identity_conflict" };
        return;
      }

      // 活動エリアの変更も、事前に読んだ後に別の操作で変わっていたら上書きしない。
      if (areaChanged && (readStoredText(current.prefecture) !== readStoredText(before.prefecture) || readStoredText(current.city) !== readStoredText(before.city))) {
        outcome = { status: 409, reason: "identity_conflict" };
        return;
      }

      const reviewFlags = Array.isArray(current.reviewFlags) ? current.reviewFlags.slice() : [];

      if (duplicates.length > 0 && !reviewFlags.includes("possible_duplicate")) {
        reviewFlags.push("possible_duplicate");
      }

      const update = {
        storeName: input.storeName,
        reviewFlags: reviewFlags,
        duplicateCandidates: duplicates.map(function(match) {
          return { source: match.source, id: match.id };
        }),
        updatedAt: FieldValue.serverTimestamp()
      };

      if (location) {
        Object.assign(update, {
          address: input.address,
          // 住所を設定したら固定店舗に戻る(今だけ投稿の場所も正式所在地に戻る)。
          locationMode: "fixed",
          locationFormattedAddress: location.formattedAddress,
          latitude: location.latitude,
          longitude: location.longitude,
          countryCode: location.countryCode,
          prefecture: location.prefecture,
          city: location.city,
          regionKey: location.regionKey,
          geohash: encodeTownNowGeohash(location.latitude, location.longitude),
          locationSource: "storeSelfGeocode",
          locationUpdatedAt: FieldValue.serverTimestamp()
        });
      }

      if (!location && areaChanged) {
        // 活動エリアの変更。locationMode は mobile のまま、座標は持たない(登録時と同じ形)。
        Object.assign(update, {
          prefecture: activityArea.prefecture,
          city: activityArea.city,
          regionKey: buildImadakeRegionKey(readCountryCode(current.countryCode) || "JP", activityArea.prefecture),
          locationSource: "storeSelfActivityArea",
          locationUpdatedAt: FieldValue.serverTimestamp()
        });
      }

      transaction.update(storeRef, update);

      if (snapshots[2].exists && nameChanged) {
        transaction.update(profileRef, { storeName: input.storeName, updatedAt: FieldValue.serverTimestamp() });
      }

      transaction.set(database.collection(STORE_IDENTITY_EVENTS_COLLECTION).doc(), {
        storeId: input.storeId,
        uid: actor.uid,
        before: {
          storeName: readStoredText(current.storeName),
          address: readStoredText(current.address),
          formattedAddress: readStoredText(current.locationFormattedAddress),
          prefecture: readStoredText(current.prefecture),
          city: readStoredText(current.city)
        },
        after: {
          storeName: input.storeName,
          address: location ? input.address : readStoredText(current.address),
          formattedAddress: location ? location.formattedAddress : readStoredText(current.locationFormattedAddress),
          prefecture: location ? location.prefecture : (areaChanged ? activityArea.prefecture : readStoredText(current.prefecture)),
          city: location ? location.city : (areaChanged ? activityArea.city : readStoredText(current.city))
        },
        nameChanged: nameChanged,
        addressChanged: !!location,
        areaChanged: areaChanged,
        duplicateCandidateCount: duplicates.length,
        createdAt: FieldValue.serverTimestamp()
      });

      outcome = { status: 200 };
    });

    if (!outcome || outcome.status !== 200) {
      return sendError(response, outcome ? outcome.status : 500, outcome ? outcome.reason : "server_error");
    }

    return response.status(200).json({
      success: true,
      changed: true,
      storeName: input.storeName,
      location: location
        ? buildPublicLocation(location)
        : areaChanged
          ? {
            formattedAddress: "",
            countryCode: readStoredText(before.countryCode),
            prefecture: activityArea.prefecture,
            city: activityArea.city,
            regionKey: buildImadakeRegionKey(readCountryCode(before.countryCode) || "JP", activityArea.prefecture),
            locationMode: "mobile"
          }
          : {
            formattedAddress: readStoredText(before.locationFormattedAddress) || readStoredText(before.address),
            countryCode: readStoredText(before.countryCode),
            prefecture: readStoredText(before.prefecture),
            city: readStoredText(before.city)
          },
      possibleDuplicate: duplicates.length > 0
    });
  } catch (error) {
    console.error("店舗・施設名と所在地の変更：エラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}
