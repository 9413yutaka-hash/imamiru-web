// ==========================================================================
// 正式店舗参加基盤 Phase 2B｜店舗自身による常設店舗情報の作成・編集(サーバー側)
// ==========================================================================
// セルフ登録した店舗(Phase 2A)の owner が、storeProfiles/{storeId} の基本項目を
// 自分で入力・保存する。保存では status を変えない(公開・非公開は Phase 2D の
// storeProfilePublish / storeProfileUnpublish だけが変える)。店名・所在地は表示のみで、
// ここでは変更しない。
//
// 編集できるのは次をすべて満たす場合だけ(すべてサーバー側で判定する)：
//   ・ログイン済み・メール確認済みの店舗アカウント
//   ・storeMembers/{storeId}_{uid} が role:"owner" かつ status:"active"
//   ・storeAccounts/{storeId} が registrationStatus:"active" かつ enabled:true
// storeAccounts・submissions・TOPの公開一覧には一切書き込まない。
// Firestore Rulesの変更は不要(storeProfilesはPhase 2Aで直接read/write拒否済み)。
// このファイルはVercel Functionではない(api/moderate-submission.jsから呼ばれる)。

import {
  FieldValue
} from "firebase-admin/firestore";

import {
  validateImadakeUrl,
  validateImadakePhone
} from "./imadake.js";

import {
  STORE_CATEGORY_CODES,
  requireVerifiedStoreUser
} from "./store-self-service.js";

import {
  ACCOUNT_BILLING_COLLECTION,
  isStoreOnboardingOpen,
  readStripeCardSetupConfig
} from "./store-billing.js";

// 2026-12-16 代表決定｜無料オーナーカードの本人確認はクレジットカード登録
// (今だけ投稿と同じカード判定を共用する。カード番号は扱わない)。
import {
  evaluateImadakeBillingCard
} from "./imadake-card-requirement.js";

// STEP 50-B｜店舗カードの公開条件(月額契約の利用権)。STEP 44 の判定をそのまま使う。
import {
  evaluateStoreCustomPlanAccess,
  normalizeStoreCustomPlanKind
} from "./store-custom-plan-billing.js";

const STORE_ACCOUNTS_COLLECTION = "storeAccounts";
const STORE_MEMBERS_COLLECTION = "storeMembers";
const STORE_PROFILES_COLLECTION = "storeProfiles";
// Phase 2D｜公開条件の重複候補の判定でだけ読む(オーナー化 MVP-1 の紐付け)。
const STORE_LISTING_LINKS_COLLECTION = "storeListingLinks";
// Phase 2Aと同じ連打防止用collectionを使う(新しいRulesを増やさない)。
const STORE_RATE_LIMITS_COLLECTION = "storeRegistrationRateLimits";

export const STORE_DESCRIPTION_MAX_LENGTH = 1000;
export const STORE_HOURS_NOTE_MAX_LENGTH = 100;
export const STORE_SOCIAL_LINKS_MAX = 3;
export const STORE_HOURS_RANGES_PER_DAY_MAX = 2;
// 全点検No.16(2026-12-24代表承認)｜臨時休業・臨時営業時間。店主が日付を指定する任意項目で、
// 最大20件・1年先まで。過ぎた日付(前日より前)は保存時に落とす。前日分は日跨ぎ営業の
// 判定に使うため残す。文章項目ではないためModeration・翻訳の対象にしない。
export const STORE_SPECIAL_HOURS_MAX = 20;

// 曜日は英語code。保存形式は businessHours.weekly.{mon..sun} = [{open, close}]。
export const STORE_WEEKDAY_CODES = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

// SNSの種類は英語code。URLから種類を自動推測しない(店舗が選んだ値をそのまま保存)。
export const STORE_SOCIAL_TYPES = [
  "instagram",
  "x",
  "facebook",
  "tiktok",
  "youtube",
  "threads",
  "line",
  "other"
];

// 既存の店舗カード(submissions.paymentMethods)と同じ3値。2Dでそのまま使える。
export const STORE_PAYMENT_METHOD_CODES = ["cash", "card", "qr"];

// 2B追加｜設備・サービス(英語code)。「ある」ものだけを保存する(codeなし＝未登録・不明。
// 「なし」とは解釈しない)。カテゴリによって保存できる項目を制限しない。
// 一度使ったcodeは改名・意味変更しない(追加のみ)。画面はstoreProfileGetの応答に
// 含まれるこの一覧から選択肢を作る(サーバーと画面の許可codeを一致させるため)。
export const STORE_FEATURE_CODES = [
  "parking",
  "free_wifi",
  "power_outlets",
  "wheelchair_accessible",
  "kid_friendly",
  "pet_friendly",
  "dine_in",
  "takeout",
  "delivery",
  "store_pickup",
  "tax_free",
  "parking_free",
  "parking_paid",
  "barrier_free",
  "no_smoking",
  "smoking",
  "table_seats",
  "counter_seats",
  "terrace_seats",
  "tatami_seats",
  "private_room",
  "kids_menu",
  "baby_chair",
  "diaper_changing",
  "reservations_ok",
  "private_rental",
  "english_menu",
  "allergy_friendly",
  // 2026-12-10追加｜宿泊向けの設備・サービス(codeは追加のみ・改名しない)。
  "shared_kitchen",
  "laundry",
  "shared_bath",
  "meals_available",
  "shuttle_service",
  "long_stay",
  "women_only",
  // 2026-12-26追加(全点検No.21)｜条件検索の仕組み用。旅行者向け検索画面はまだ出さない。
  // 「英語対応・中国語対応」は対応言語(supportedLanguageCodes / STORE_LANGUAGE_CODES)が
  // 既にあるため、ここには重複して作らない。任意項目で、付けなくても今まで通り。
  "rain_ok",
  "solo_friendly"
];

// 2026-12-10追加｜宿泊施設のタイプ(カテゴリ「宿泊」の時だけ意味を持つ単一選択)。
// ドミトリー・ホテル/旅館・民泊・一棟貸し・ゲストハウス・ルームシェア等。
// codeは追加のみ・改名しない。
export const STORE_LODGING_TYPE_CODES = [
  "dormitory",
  "hotel_ryokan",
  "minpaku",
  "whole_house",
  "guesthouse",
  "room_share",
  "condominium",
  "cottage",
  "container_house",
  "other"
];

// 2026-12-13追加｜作品ジャンル(カテゴリ「ハンドメイド・工房」の時だけ意味を持つ複数選択)。
// 紅型・ミンサーは dyeing_weaving、シーグラス雑貨は shell_seaglass。codeは追加のみ・改名しない。
export const STORE_HANDMADE_GENRE_CODES = [
  "pottery",
  "dyeing_weaving",
  "glass",
  "woodwork",
  "leather",
  "accessory",
  "shell_seaglass",
  "basketry",
  "paper",
  "metalwork",
  "other"
];

// 2026-12-13追加｜工房の有無項目は三値(""=未設定 / "available"=あり / "unavailable"=なし)。
// 未設定は表示せず、「なし」は明示された時だけ表示する(未入力の店を「体験なし」と断定しない)。
export const STORE_HANDMADE_AVAILABILITY_CODES = ["available", "unavailable"];
export const STORE_HANDMADE_RESERVATION_CODES = ["required", "recommended", "not_required"];

// 2026-12-13追加｜カテゴリ別細分化(全カテゴリ)。有無項目は三値(""=未設定 /
// "available"=あり・できる / "unavailable"=なし・できない)。未設定は表示せず、
// 「なし」は明示された時だけ表示する。予約の要否は required / recommended /
// not_required。天候は weather_dependent(天候により中止の場合あり) /
// rain_or_shine(雨天でも実施)。codeは追加のみ・改名しない。
export const STORE_CATEGORY_AVAILABILITY_CODES = ["available", "unavailable"];
export const STORE_CATEGORY_RESERVATION_CODES = ["required", "recommended", "not_required"];
export const STORE_SIGHTSEEING_WEATHER_CODES = ["weather_dependent", "rain_or_shine"];

// 取扱ジャンル(カテゴリ「ショッピング」の時だけ意味を持つ複数選択)。
export const STORE_SHOPPING_GENRE_CODES = [
  "souvenirs",
  "local_food",
  "sweets",
  "liquor",
  "apparel",
  "accessories",
  "general_goods",
  "cosmetics",
  "crafts",
  "sports_outdoor",
  "books_music",
  "other"
];

// 体験ジャンル(カテゴリ「観光・体験」の時だけ意味を持つ複数選択)。
export const STORE_SIGHTSEEING_GENRE_CODES = [
  "diving",
  "snorkeling",
  "sup",
  "kayak",
  "fishing",
  "cruise",
  "whale_watching",
  "guided_tour",
  "cultural_experience",
  "nature_tour",
  "rental",
  "other"
];

// 業態(カテゴリ「ナイトスポット」の時だけ意味を持つ複数選択)。
export const STORE_NIGHTLIFE_TYPE_CODES = [
  "bar",
  "izakaya",
  "dining_bar",
  "music_bar",
  "live_house",
  "club",
  "pub",
  "other"
];

// 施術ジャンル(カテゴリ「美容・リラクゼーション」の時だけ意味を持つ複数選択)。
export const STORE_BEAUTY_GENRE_CODES = [
  "hair_salon",
  "barber",
  "esthetic",
  "massage",
  "seitai",
  "nail",
  "eyelash",
  "spa",
  "other"
];

// 2026-12-13追加｜指導ジャンル・対象者・指導形式(カテゴリ「フィットネス・
// 運動指導」の時だけ意味を持つ。ジャンルと対象者は複数選択、形式は単一選択)。
// codeは追加のみ・改名しない。
export const STORE_FITNESS_GENRE_CODES = [
  "strength_training",
  "yoga",
  "pilates",
  "stretching",
  "dance",
  "boxing",
  "kickboxing",
  "martial_arts",
  "sports_lesson",
  "other"
];
export const STORE_FITNESS_AUDIENCE_CODES = [
  "beginners",
  "women",
  "men",
  "seniors",
  "children",
  "athletes"
];
export const STORE_FITNESS_FORMAT_CODES = ["one_on_one", "group", "both"];

// 2026-12-13追加｜サービスジャンル・対応動物(カテゴリ「ペットサービス」の時だけ
// 意味を持つ複数選択)。動物病院は医療のため含めない。codeは追加のみ・改名しない。
export const STORE_PET_GENRE_CODES = [
  "trimming",
  "pet_hotel",
  "day_care",
  "pet_sitting",
  "training",
  "pickup",
  "other"
];
export const STORE_PET_ANIMAL_CODES = [
  "dog",
  "cat",
  "small_animals",
  "birds",
  "other"
];

// 2026-12-13追加｜写真・撮影／習い事・教室／レンタルのジャンル等(該当カテゴリの
// 時だけ意味を持つ。ジャンル・対象年齢は複数選択、納品形式・指導形式は単一選択)。
// codeは追加のみ・改名しない。
export const STORE_PHOTO_GENRE_CODES = [
  "family",
  "wedding",
  "ceremony",
  "product_store",
  "event",
  "id_photo",
  "other"
];
export const STORE_PHOTO_DELIVERY_CODES = ["data", "print", "both"];
export const STORE_LESSON_GENRE_CODES = [
  "music",
  "language",
  "calligraphy",
  "abacus",
  "cooking",
  "cram_school",
  "programming",
  "other"
];
export const STORE_LESSON_AUDIENCE_CODES = [
  "children",
  "adults",
  "seniors",
  "beginners"
];
export const STORE_LESSON_FORMAT_CODES = ["one_on_one", "group", "both"];
export const STORE_RENTAL_GENRE_CODES = [
  "car",
  "bike_bicycle",
  "costume_kimono",
  "camping_gear",
  "rental_space",
  "other"
];

// 2026-12-21追加｜占い・ヒーリングのジャンル・対応形式(カテゴリ「占い・ヒーリング」の
// 時だけ意味を持つ複数選択)。ジャンルは全10グループ98項目で、選択は上限10個
// (全部チェック防止。サーバーでも検証する)。codeは追加のみ・改名しない。
// 住所・電話を載せない設定は三値(""=未設定 / "available"=載せない /
// "unavailable"=そのまま表示)。未設定の既存店の表示は変えない。
export const STORE_SPIRITUAL_GENRE_MAX = 10;
export const STORE_SPIRITUAL_GENRE_CODES = [
  "tarot",
  "intuitive_tarot",
  "oracle_card",
  "lenormand",
  "angel_card",
  "geomancy",
  "rune",
  "dowsing",
  "iching",
  "qimen",
  "liuren",
  "dream",
  "four_pillars",
  "sanmeigaku",
  "western_astrology",
  "vedic_astrology",
  "ziwei",
  "nine_star",
  "six_star",
  "shukuyo",
  "numerology",
  "maya_calendar",
  "animal_fortune",
  "blood_type_birthday",
  "name_fortune",
  "direction_fortune",
  "palmistry",
  "physiognomy",
  "body_reading",
  "feng_shui",
  "seal_reading",
  "handwriting",
  "voice_reading",
  "clairvoyance",
  "remote_viewing",
  "clairaudience",
  "channeling",
  "guardian_spirit",
  "higher_self",
  "past_life",
  "soul_mission",
  "aura_reading",
  "psychic_reading",
  "akashic",
  "ancestor_message",
  "mediumship",
  "animal_communication",
  "space_clearing",
  "spirit_cleansing",
  "prayer_ritual",
  "love_prayer",
  "power_stone",
  "amulet",
  "yuta",
  "noro",
  "misa",
  "ancestor_worship",
  "traditional_ritual",
  "shamanism",
  "reiki",
  "remote_healing",
  "chakra",
  "aura_healing",
  "crystal_healing",
  "angel_healing",
  "theta_healing",
  "access_bars",
  "emotion_code",
  "pranic_healing",
  "quantum_touch",
  "qigong_healing",
  "sound_healing",
  "aroma_healing",
  "flower_essence",
  "color_therapy",
  "hypnotherapy",
  "past_life_therapy",
  "inner_child",
  "subconscious",
  "nlp",
  "eft",
  "meditation",
  "breathing",
  "self_hypnosis",
  "spiritual_counseling",
  "relationship_counseling",
  "life_counseling",
  "psychological_counseling",
  "coaching",
  "listening",
  "fortune_lesson",
  "tarot_lesson",
  "astrology_lesson",
  "reiki_attunement",
  "healing_lesson",
  "meditation_workshop",
  "certification_lesson",
  "other"
];
export const STORE_SPIRITUAL_FORMAT_CODES = ["in_person", "visiting_event", "phone", "online", "line_chat", "email_report", "remote_healing"];

// 2026-11-21追加｜形態タグ(軸2：どう営業しているか)。カテゴリー(業種)とも
// 設備・サービス(featureCodes)とも別の軸。「ある」ものだけを保存する(codeなし＝
// 固定店舗などの通常形態・未登録)。一度使ったcodeは改名・意味変更しない(追加のみ)。
// 画面はstoreProfileGetの応答に含まれるこの一覧から選択肢を作る。
export const STORE_BUSINESS_FORM_CODES = [
  "mobile_vendor",
  "event_booth",
  "visiting_service",
  "street_spot"
];

// 2B追加｜対応言語(BCP 47)。設備・サービスとは別項目。将来は一覧へ追加するだけで増やせる。
export const STORE_LANGUAGE_CODES = ["ja", "en", "zh-Hans", "zh-Hant", "ko", "th", "vi", "fr", "es", "de"];

const STORE_PROFILE_UPDATE_COOLDOWN_MS = 3 * 1000;

// Phase 2C｜常設店舗の写真。最大10枚、配列の順＝表示順、photos[0]がメイン写真。
// 店舗写真はCloudinaryの店舗専用フォルダー machinau_store_profiles/{storeId} にだけ
// 置く(署名発行時にサーバーがowner確認後に指定する)。保存時は、自店舗フォルダーの
// 画像以外を受け付けない(運営無料掲載・今だけ投稿・他店舗・外部URLの画像は不可)。
export const STORE_PHOTOS_MAX = 10;
export const STORE_PHOTO_FOLDER_ROOT = "machinau_store_profiles";
const STORE_PHOTO_CLOUDINARY_PREFIX = "https://res.cloudinary.com/cdhyctnp/image/upload/";
// 写真のModerationは1枚1リクエスト(複数画像は too_many_images になる)。同時実行数だけ制限する。
const STORE_PHOTO_MODERATION_CONCURRENCY = 3;

export function buildStorePhotoFolder(storeId) {
  return STORE_PHOTO_FOLDER_ROOT + "/" + storeId;
}

// 削除してよい画像か(店舗写真フォルダーの画像だけ)。削除処理側でも同じ確認を重ねる。
export function isStorePhotoPublicId(publicId, storeId) {
  return (
    typeof publicId === "string" &&
    typeof storeId === "string" &&
    /^[A-Za-z0-9_-]{1,100}$/.test(storeId) &&
    new RegExp("^" + STORE_PHOTO_FOLDER_ROOT + "/" + storeId + "/[A-Za-z0-9_-]{1,100}$").test(publicId)
  );
}

// photos: undefined/null は「送られてこなかった」(=保存済みの写真を変えない)。
// それ以外は [{url, publicId}] で最大10枚。URLはpublicIdから決まる形
// (https://res.cloudinary.com/cdhyctnp/image/upload/v{版}/{publicId}.{webp|jpg|jpeg|png})と
// 完全一致しなければ受け付けない(URLとpublicIdを別々の画像にすり替えられないように)。
function readStorePhotos(value, storeId) {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (!Array.isArray(value) || value.length > STORE_PHOTOS_MAX) {
    return null;
  }

  const photos = [];
  const seen = new Set();

  for (const item of value) {
    const publicId = item && typeof item.publicId === "string" ? item.publicId : "";
    const url = item && typeof item.url === "string" ? item.url : "";

    if (!isStorePhotoPublicId(publicId, storeId) || seen.has(publicId)) {
      return null;
    }

    const expected = new RegExp(
      "^" + STORE_PHOTO_CLOUDINARY_PREFIX.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&") +
      "v\\d{1,12}/" + publicId + "\\.(webp|jpg|jpeg|png)$"
    );

    if (!expected.test(url)) {
      return null;
    }

    seen.add(publicId);
    photos.push({ url: url, publicId: publicId });
  }

  return photos;
}

// 店舗写真の署名発行と保存で共通に使う、編集できる店舗かの確認(Phase 2Bと同じ条件)。
// 他人の店舗・存在しない店舗は区別せず store_not_found を返す。
export async function checkStoreProfileEditor(database, storeId, uid) {
  const snapshots = await Promise.all([
    database.collection(STORE_MEMBERS_COLLECTION).doc(storeId + "_" + uid).get(),
    database.collection(STORE_ACCOUNTS_COLLECTION).doc(storeId).get()
  ]);

  if (!snapshots[0].exists || !isActiveOwner(snapshots[0].data(), uid, storeId) || !snapshots[1].exists) {
    return { ok: false, status: 404, reason: "store_not_found" };
  }

  if (!isEditableStore(snapshots[1].data())) {
    return { ok: false, status: 403, reason: "store_not_editable" };
  }

  return { ok: true };
}

// 旧STEP 58｜写真の署名発行・保存に契約を求める確認。2026-11-18の代表決定(STEP 58の変更)で
// 呼び出し側は checkStoreProfileEditor(店主本人だけ)に切り替えた。公開の条件としての契約は残る。
export async function checkStoreProfilePaidEditor(database, storeId, uid, nowMillis) {
  const editor = await checkStoreProfileEditor(database, storeId, uid);

  if (!editor.ok) {
    return editor;
  }

  if (!(await readStoreCardPlanActive(database, storeId, nowMillis))) {
    return { ok: false, status: 403, reason: "plan_required" };
  }

  return { ok: true };
}

// 新しく追加された写真だけをModerationにかける。OpenAI Moderationは1回のリクエストに
// 画像を複数入れると 400 invalid_request_error / too_many_images を返すため
// (2026-10-10 Preview実測)、写真は必ず1枚ずつ別のリクエストで確認する。
// 同時に送るのは最大3件。1枚でもflaggedなら true、1件でもエラーなら例外(fail closed)。
async function moderateNewPhotos(photos, deps) {
  let nextIndex = 0;
  let flagged = false;
  let firstError = null;

  async function worker() {
    while (nextIndex < photos.length && !firstError) {
      const photo = photos[nextIndex];
      nextIndex += 1;

      try {
        const results = await deps.callOpenAiModeration(
          deps.buildModerationInput({ imageUrls: [photo.url] })
        );

        if (!Array.isArray(results) || results.length === 0) {
          throw new Error("moderation response was empty");
        }

        if (!results.every(function(result) { return result && result.flagged === false; })) {
          flagged = true;
        }
      } catch (error) {
        if (!firstError) {
          firstError = error;
        }
      }
    }
  }

  const workers = [];

  for (let index = 0; index < Math.min(STORE_PHOTO_MODERATION_CONCURRENCY, photos.length); index += 1) {
    workers.push(worker());
  }

  await Promise.all(workers);

  if (firstError) {
    throw firstError;
  }

  return flagged;
}

// 原因調査用(Phase 2C Preview)｜Moderation失敗のログ用の要約。
// 数値のHTTP status、OpenAIのerror.type/error.code(呼び出し側で英数字の短い
// 識別子に限定済み)、エラーの区分、確認しようとした画像の枚数だけを含める。
function describeModerationErrorForLog(error, imageCount) {
  return JSON.stringify({
    kind:
      error && error.name === "AbortError" ? "timeout"
        : error && error.isHttpError ? "http_error"
          : error && error.isJsonError ? "invalid_response"
            : error && error.isMissingApiKey ? "missing_api_key"
              : "other",
    httpStatus: error && Number.isInteger(error.httpStatus) ? error.httpStatus : null,
    openAiErrorType: error && typeof error.openAiErrorType === "string" ? error.openAiErrorType : "",
    openAiErrorCode: error && typeof error.openAiErrorCode === "string" ? error.openAiErrorCode : "",
    imageCount: imageCount
  });
}

function readStoredPhotos(profileData) {
  return profileData && Array.isArray(profileData.photos) ? profileData.photos : [];
}

// Cloudinary上の実体削除。保存の成否には影響させず、失敗はサーバーログへ残す。
// 削除対象は呼び出し元で「この店舗フォルダーの画像」に限定済み。ここでも再確認する。
async function deleteStorePhotos(storeId, publicIds, deps, context) {
  const targets = publicIds.filter(function(publicId) {
    return isStorePhotoPublicId(publicId, storeId);
  });

  if (targets.length === 0) {
    return { requested: 0, failed: 0 };
  }

  let failed = 0;

  try {
    const results = await deps.destroyStorePhotoImages(targets);

    results.forEach(function(result) {
      if (!result.ok) {
        failed += 1;
        console.error(
          "店舗写真：Cloudinary削除失敗：",
          JSON.stringify({ storeId: storeId, publicId: result.publicId, context: context, detail: result.detail })
        );
      }
    });
  } catch (error) {
    failed = targets.length;
    console.error(
      "店舗写真：Cloudinary削除エラー：",
      JSON.stringify({ storeId: storeId, publicIds: targets, context: context, detail: error && error.message })
    );
  }

  return { requested: targets.length, failed: failed };
}


function sendError(response, status, reason, extra) {
  return response.status(status).json(
    Object.assign({ success: false, reason: reason }, extra || {})
  );
}

function readTrimmedString(value) {
  return typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "";
}

function countCharacters(text) {
  return Array.from(text).length;
}

// 改行(複数行)を許す文章。上限超過・改行とタブ以外の制御文字はnull(=不正)。
export function readMultilineText(value, maxLength) {
  if (value !== undefined && value !== null && typeof value !== "string") {
    return null;
  }

  const text = readTrimmedString(value);

  if (
    countCharacters(text) > maxLength ||
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)
  ) {
    return null;
  }

  return text;
}

export function readSingleLineText(value, maxLength) {
  const text = readMultilineText(value, maxLength);

  return text === null || text.includes("\n") ? null : text;
}

// "HH:MM" → 分。closeだけ "24:00"(=その日の終わり)を許す。
function readTimeMinutes(value, allowEndOfDay) {
  if (typeof value !== "string" || !/^\d{2}:\d{2}$/.test(value)) {
    return null;
  }

  const hours = Number(value.slice(0, 2));
  const minutes = Number(value.slice(3));

  if (minutes > 59) {
    return null;
  }

  if (hours === 24 && minutes === 0 && allowEndOfDay) {
    return 1440;
  }

  return hours <= 23 ? hours * 60 + minutes : null;
}

// 営業時間。null(=未設定)または { weekly: {mon..sun: [{open, close}]}, note }。
// 1日の区間は最大2つ。空配列はその曜日が定休日。close < open は日跨ぎ(翌日のclose
// まで)。同じ日の2区間は時刻順・重ならないこと、日跨ぎできるのはその日の最後の区間だけ。
// 1日分の時間帯(最大2・時刻順・重なりなし・日跨ぎは最後の帯だけ)を検証して正規化する。
// 不正なら null。空配列は「その日は休み」としてそのまま通す(呼び出し側で要否を決める)。
function readDayRanges(ranges) {
  if (!Array.isArray(ranges) || ranges.length > STORE_HOURS_RANGES_PER_DAY_MAX) {
    return null;
  }

  const normalized = [];
  let previousEnd = -1;

  for (let index = 0; index < ranges.length; index += 1) {
    const range = ranges[index] || {};
    const open = readTimeMinutes(range.open, false);
    const close = readTimeMinutes(range.close, true);

    if (open === null || close === null || open === close) {
      return null;
    }

    const overnight = close < open;

    if (open < previousEnd || (overnight && index !== ranges.length - 1)) {
      return null;
    }

    previousEnd = overnight ? close + 1440 : close;
    normalized.push({ open: range.open, close: range.close });
  }

  return normalized;
}

function readBusinessHours(value) {
  if (value === null || value === undefined) {
    return { ok: true, businessHours: null };
  }

  if (typeof value !== "object" || Array.isArray(value) || !value.weekly || typeof value.weekly !== "object") {
    return { ok: false, field: "businessHours" };
  }

  const weekly = {};

  for (const day of STORE_WEEKDAY_CODES) {
    const normalized = readDayRanges(value.weekly[day]);

    if (normalized === null) {
      return { ok: false, field: "businessHours." + day };
    }

    weekly[day] = normalized;
  }

  const note = readSingleLineText(value.note, STORE_HOURS_NOTE_MAX_LENGTH);

  if (note === null) {
    return { ok: false, field: "businessHours.note" };
  }

  return { ok: true, businessHours: { weekly: weekly, note: note } };
}

// 日本時間の暦日(YYYY-MM-DD)。店舗の公開は日本の店舗だけのため、判定はすべて日本時間。
function readJstDateString(nowMillis) {
  const shifted = new Date(nowMillis + 9 * 60 * 60 * 1000);
  const pad = function(number) { return String(number).padStart(2, "0"); };

  return shifted.getUTCFullYear() + "-" + pad(shifted.getUTCMonth() + 1) + "-" + pad(shifted.getUTCDate());
}

function shiftDateString(dateString, days) {
  const parts = dateString.split("-").map(Number);
  const shifted = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
  const pad = function(number) { return String(number).padStart(2, "0"); };

  return shifted.getUTCFullYear() + "-" + pad(shifted.getUTCMonth() + 1) + "-" + pad(shifted.getUTCDate());
}

// 実在する暦日かどうか(2026-02-30 のような日付は不正)。
function isRealDateString(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  return shiftDateString(value, 0) === value;
}

// 1年先の上限日(うるう年の2月29日は翌年の2月28日まで)。
function readSpecialHoursMaxDate(todayString) {
  const parts = todayString.split("-").map(Number);
  const nextYear = parts[0] + 1;
  const lastDay = new Date(Date.UTC(nextYear, parts[1], 0)).getUTCDate();
  const pad = function(number) { return String(number).padStart(2, "0"); };

  return nextYear + "-" + pad(parts[1]) + "-" + pad(Math.min(parts[2], lastDay));
}

// 臨時設定1件の検証・正規化。不正なら null。
// { date, type: "closed" } または { date, type: "hours", ranges: [{open, close}] }(1〜2帯)。
function readSpecialHoursEntry(entry) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry) || !isRealDateString(entry.date)) {
    return null;
  }

  if (entry.type === "closed") {
    return { date: entry.date, type: "closed" };
  }

  if (entry.type === "hours") {
    const ranges = readDayRanges(entry.ranges);

    if (ranges === null || ranges.length === 0) {
      return null;
    }

    return { date: entry.date, type: "hours", ranges: ranges };
  }

  return null;
}

// 全点検No.16｜臨時休業・臨時営業時間の入力検証。
// 送られてこなければ undefined(=保存済みの値を変えない。shopUrlと同じ古い画面対策)。
// 1日1件・最大20件・1年先まで。前日より前の日付は保存時に落とす(エラーにしない)。
export function readSpecialHours(value, nowMillis) {
  if (value === undefined || value === null) {
    return { ok: true, specialHours: undefined };
  }

  if (!Array.isArray(value)) {
    return { ok: false, field: "specialHours" };
  }

  const today = readJstDateString(Number.isFinite(nowMillis) ? nowMillis : Date.now());
  const keepFrom = shiftDateString(today, -1);
  const maxDate = readSpecialHoursMaxDate(today);
  const entries = [];
  const seenDates = new Set();

  for (const item of value) {
    const entry = readSpecialHoursEntry(item);

    if (entry === null || entry.date > maxDate) {
      return { ok: false, field: "specialHours" };
    }

    if (entry.date < keepFrom) {
      continue;
    }

    if (seenDates.has(entry.date)) {
      return { ok: false, field: "specialHours" };
    }

    seenDates.add(entry.date);
    entries.push(entry);
  }

  if (entries.length > STORE_SPECIAL_HOURS_MAX) {
    return { ok: false, field: "specialHours" };
  }

  entries.sort(function(first, second) {
    return first.date < second.date ? -1 : first.date > second.date ? 1 : 0;
  });

  return { ok: true, specialHours: entries };
}

// 公開・編集画面へ返す臨時設定の整形。妥当な件だけを返し、不正な件・期限切れ
// (前日より前)・1年より先は落とす。1件が壊れていても店全体は止めない。
export function readPublicSpecialHours(value, nowMillis) {
  if (!Array.isArray(value)) {
    return [];
  }

  const today = readJstDateString(Number.isFinite(nowMillis) ? nowMillis : Date.now());
  const keepFrom = shiftDateString(today, -1);
  const maxDate = readSpecialHoursMaxDate(today);
  const entries = [];
  const seenDates = new Set();

  for (const item of value) {
    const entry = readSpecialHoursEntry(item);

    if (
      entry === null ||
      entry.date < keepFrom ||
      entry.date > maxDate ||
      seenDates.has(entry.date)
    ) {
      continue;
    }

    seenDates.add(entry.date);
    entries.push(entry);
  }

  entries.sort(function(first, second) {
    return first.date < second.date ? -1 : first.date > second.date ? 1 : 0;
  });

  return entries.slice(0, STORE_SPECIAL_HOURS_MAX);
}

function readSocialLinks(value) {
  if (value === undefined || value === null) {
    return { ok: true, socialLinks: [] };
  }

  if (!Array.isArray(value) || value.length > STORE_SOCIAL_LINKS_MAX) {
    return { ok: false, field: "socialLinks" };
  }

  const socialLinks = [];

  for (const item of value) {
    const type = item && typeof item.type === "string" ? item.type : "";
    const url = validateImadakeUrl(item && item.url);

    if (!STORE_SOCIAL_TYPES.includes(type) || url === null || url === "") {
      return { ok: false, field: "socialLinks" };
    }

    socialLinks.push({ type: type, url: url });
  }

  return { ok: true, socialLinks: socialLinks };
}

function readPaymentMethodCodes(value) {
  if (value === undefined || value === null) {
    return [];
  }

  if (
    !Array.isArray(value) ||
    value.some(function(code) { return !STORE_PAYMENT_METHOD_CODES.includes(code); })
  ) {
    return null;
  }

  // 重複を除き、定義順に並べる。
  return STORE_PAYMENT_METHOD_CODES.filter(function(code) {
    return value.includes(code);
  });
}

// 許可された一覧のcodeだけを受け付け、重複を除いて一覧の順に並べる。
// undefined/null は「送られてこなかった」(=保存済みの値を変えない)としてundefinedを返す。
// 新項目を知らない古い画面から保存されても、既存の値を消さないため。
function readOptionalCodeList(value, allowedCodes) {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (
    !Array.isArray(value) ||
    value.some(function(code) { return !allowedCodes.includes(code); })
  ) {
    return null;
  }

  return allowedCodes.filter(function(code) {
    return value.includes(code);
  });
}

// クライアントから受け取ってよい項目だけを読む。status・storeName・所在地・
// revision等の値は、送られてきても使わない。
export function validateStoreProfileInput(body, nowMillis) {
  const categoryCode = typeof body.categoryCode === "string" ? body.categoryCode : "";

  if (!STORE_CATEGORY_CODES.includes(categoryCode)) {
    return { ok: false, field: "categoryCode" };
  }

  const description = readMultilineText(body.description, STORE_DESCRIPTION_MAX_LENGTH);

  if (description === null) {
    return { ok: false, field: "description" };
  }

  const hours = readBusinessHours(body.businessHours);

  if (!hours.ok) {
    return hours;
  }

  const phone = validateImadakePhone(body.phone);

  if (phone === null) {
    return { ok: false, field: "phone" };
  }

  const websiteUrl = validateImadakeUrl(body.websiteUrl);

  if (websiteUrl === null) {
    return { ok: false, field: "websiteUrl" };
  }

  const reservationUrl = validateImadakeUrl(body.reservationUrl);

  if (reservationUrl === null) {
    return { ok: false, field: "reservationUrl" };
  }

  // 2026-12-13追加｜外部ショップ(BASE・minne・自店のネットショップ等)への購入ボタン。
  // 全カテゴリ共通・任意。送られてこなければ保存済みの値を変えない(古い画面対策)。
  const shopUrl = body.shopUrl === undefined || body.shopUrl === null
    ? undefined
    : validateImadakeUrl(body.shopUrl);

  if (shopUrl === null) {
    return { ok: false, field: "shopUrl" };
  }

  // 全点検No.16追加｜臨時休業・臨時営業時間。送られてこなければ保存済みの値を変えない。
  const special = readSpecialHours(body.specialHours, nowMillis);

  if (!special.ok) {
    return special;
  }

  const social = readSocialLinks(body.socialLinks);

  if (!social.ok) {
    return social;
  }

  const paymentMethodCodes = readPaymentMethodCodes(body.paymentMethodCodes);

  if (paymentMethodCodes === null) {
    return { ok: false, field: "paymentMethodCodes" };
  }

  const featureCodes = readOptionalCodeList(body.featureCodes, STORE_FEATURE_CODES);

  if (featureCodes === null) {
    return { ok: false, field: "featureCodes" };
  }

  const businessFormCodes = readOptionalCodeList(body.businessFormCodes, STORE_BUSINESS_FORM_CODES);

  if (businessFormCodes === null) {
    return { ok: false, field: "businessFormCodes" };
  }

  const supportedLanguageCodes = readOptionalCodeList(body.supportedLanguageCodes, STORE_LANGUAGE_CODES);

  if (supportedLanguageCodes === null) {
    return { ok: false, field: "supportedLanguageCodes" };
  }

  // 2026-12-10追加｜宿泊の情報(カテゴリ「宿泊」の時だけ店舗ページに出す。それ以外の
  // カテゴリでも値は保存するが表示しない)。送られてこなければ未設定として扱う。
  const lodging = readLodgingFields(body);

  if (!lodging.ok) {
    return lodging;
  }

  // 2026-12-13追加｜工房の情報(カテゴリ「ハンドメイド・工房」の時だけ店舗ページに出す。
  // それ以外のカテゴリでも値は保存するが表示しない)。送られてこなければ未設定として扱う。
  const handmade = readHandmadeFields(body);

  if (!handmade.ok) {
    return handmade;
  }

  // 2026-12-13追加｜カテゴリ別細分化(全カテゴリ。表示は店舗ページ側で該当カテゴリの
  // 時だけ。それ以外のカテゴリでも値は保存するが表示しない)。
  const gourmet = readGourmetFields(body);

  if (!gourmet.ok) {
    return gourmet;
  }

  const cafe = readCafeFields(body);

  if (!cafe.ok) {
    return cafe;
  }

  const shopping = readShoppingFields(body);

  if (!shopping.ok) {
    return shopping;
  }

  const sightseeing = readSightseeingFields(body);

  if (!sightseeing.ok) {
    return sightseeing;
  }

  const nightlife = readNightlifeFields(body);

  if (!nightlife.ok) {
    return nightlife;
  }

  const beauty = readBeautyFields(body);

  if (!beauty.ok) {
    return beauty;
  }

  const fitness = readFitnessFields(body);

  if (!fitness.ok) {
    return fitness;
  }

  const pet = readPetFields(body);

  if (!pet.ok) {
    return pet;
  }

  const photo = readPhotoFields(body);

  if (!photo.ok) {
    return photo;
  }

  const lesson = readLessonFields(body);

  if (!lesson.ok) {
    return lesson;
  }

  const rental = readRentalFields(body);

  if (!rental.ok) {
    return rental;
  }

  const spiritual = readSpiritualFields(body);

  if (!spiritual.ok) {
    return spiritual;
  }

  const other = readOtherFields(body);

  if (!other.ok) {
    return other;
  }


  // 送られてこなかった項目は保存対象に含めない(保存はmergeのため既存値が残る)。
  const optionalFields = {};

  if (featureCodes !== undefined) {
    optionalFields.featureCodes = featureCodes;
  }

  if (businessFormCodes !== undefined) {
    optionalFields.businessFormCodes = businessFormCodes;
  }

  if (supportedLanguageCodes !== undefined) {
    optionalFields.supportedLanguageCodes = supportedLanguageCodes;
  }

  if (shopUrl !== undefined) {
    optionalFields.shopUrl = shopUrl;
  }

  if (special.specialHours !== undefined) {
    optionalFields.specialHours = special.specialHours;
  }

  return {
    ok: true,
    fields: Object.assign({
      categoryCode: categoryCode,
      description: description,
      businessHours: hours.businessHours,
      phone: phone,
      websiteUrl: websiteUrl,
      reservationUrl: reservationUrl,
      socialLinks: social.socialLinks,
      paymentMethodCodes: paymentMethodCodes,
      lodgingTypeCode: lodging.lodgingTypeCode,
      lodgingPriceFromJpy: lodging.lodgingPriceFromJpy,
      lodgingCapacity: lodging.lodgingCapacity,
      lodgingCheckIn: lodging.lodgingCheckIn,
      lodgingCheckOut: lodging.lodgingCheckOut,
      lodgingLicenseNumber: lodging.lodgingLicenseNumber,
      handmadeGenreCodes: handmade.handmadeGenreCodes,
      handmadePriceFromJpy: handmade.handmadePriceFromJpy,
      handmadeWorkshopCode: handmade.handmadeWorkshopCode,
      handmadeWorkshopPriceJpy: handmade.handmadeWorkshopPriceJpy,
      handmadeWorkshopDurationMinutes: handmade.handmadeWorkshopDurationMinutes,
      handmadeWorkshopReservationCode: handmade.handmadeWorkshopReservationCode,
      handmadeCustomOrderCode: handmade.handmadeCustomOrderCode,
      handmadeNameEngravingCode: handmade.handmadeNameEngravingCode,
      handmadeShippingCode: handmade.handmadeShippingCode,
      handmadeOverseasShippingCode: handmade.handmadeOverseasShippingCode,
      gourmetBudgetFromJpy: gourmet.gourmetBudgetFromJpy,
      gourmetReservationCode: gourmet.gourmetReservationCode,
      cafeBudgetFromJpy: cafe.cafeBudgetFromJpy,
      cafeLongStayCode: cafe.cafeLongStayCode,
      shoppingGenreCodes: shopping.shoppingGenreCodes,
      shoppingPriceFromJpy: shopping.shoppingPriceFromJpy,
      shoppingShippingCode: shopping.shoppingShippingCode,
      shoppingOverseasShippingCode: shopping.shoppingOverseasShippingCode,
      shoppingGiftWrappingCode: shopping.shoppingGiftWrappingCode,
      sightseeingGenreCodes: sightseeing.sightseeingGenreCodes,
      sightseeingPriceFromJpy: sightseeing.sightseeingPriceFromJpy,
      sightseeingDurationMinutes: sightseeing.sightseeingDurationMinutes,
      sightseeingMeetingPlace: sightseeing.sightseeingMeetingPlace,
      sightseeingPickupCode: sightseeing.sightseeingPickupCode,
      sightseeingMinAge: sightseeing.sightseeingMinAge,
      sightseeingReservationCode: sightseeing.sightseeingReservationCode,
      sightseeingWeatherCode: sightseeing.sightseeingWeatherCode,
      nightlifeTypeCodes: nightlife.nightlifeTypeCodes,
      nightlifeChargeFromJpy: nightlife.nightlifeChargeFromJpy,
      nightlifeKaraokeCode: nightlife.nightlifeKaraokeCode,
      nightlifeLiveCode: nightlife.nightlifeLiveCode,
      nightlifeLateNightUntil: nightlife.nightlifeLateNightUntil,
      beautyGenreCodes: beauty.beautyGenreCodes,
      beautyPriceFromJpy: beauty.beautyPriceFromJpy,
      beautyDurationMinutes: beauty.beautyDurationMinutes,
      beautyReservationCode: beauty.beautyReservationCode,
      beautyNominationCode: beauty.beautyNominationCode,
      fitnessGenreCodes: fitness.fitnessGenreCodes,
      fitnessPriceFromJpy: fitness.fitnessPriceFromJpy,
      fitnessTrialCode: fitness.fitnessTrialCode,
      fitnessFormatCode: fitness.fitnessFormatCode,
      fitnessVisitingCode: fitness.fitnessVisitingCode,
      fitnessAudienceCodes: fitness.fitnessAudienceCodes,
      fitnessReservationCode: fitness.fitnessReservationCode,
      petGenreCodes: pet.petGenreCodes,
      petPriceFromJpy: pet.petPriceFromJpy,
      petAnimalCodes: pet.petAnimalCodes,
      petPickupCode: pet.petPickupCode,
      petReservationCode: pet.petReservationCode,
      petLicenseNumber: pet.petLicenseNumber,
      photoGenreCodes: photo.photoGenreCodes,
      photoPriceFromJpy: photo.photoPriceFromJpy,
      photoVisitingCode: photo.photoVisitingCode,
      photoDeliveryCode: photo.photoDeliveryCode,
      photoReservationCode: photo.photoReservationCode,
      lessonGenreCodes: lesson.lessonGenreCodes,
      lessonMonthlyFeeFromJpy: lesson.lessonMonthlyFeeFromJpy,
      lessonAudienceCodes: lesson.lessonAudienceCodes,
      lessonTrialCode: lesson.lessonTrialCode,
      lessonFormatCode: lesson.lessonFormatCode,
      lessonReservationCode: lesson.lessonReservationCode,
      rentalGenreCodes: rental.rentalGenreCodes,
      rentalPriceFromJpy: rental.rentalPriceFromJpy,
      rentalSameDayCode: rental.rentalSameDayCode,
      rentalDeliveryCode: rental.rentalDeliveryCode,
      rentalReservationCode: rental.rentalReservationCode,
      rentalLicenseNumber: rental.rentalLicenseNumber,
      spiritualGenreCodes: spiritual.spiritualGenreCodes,
      spiritualGenreOtherText: spiritual.spiritualGenreOtherText,
      spiritualFormatCodes: spiritual.spiritualFormatCodes,
      spiritualPriceFromJpy: spiritual.spiritualPriceFromJpy,
      spiritualReservationCode: spiritual.spiritualReservationCode,
      spiritualHideAddressCode: spiritual.spiritualHideAddressCode,
      spiritualHidePhoneCode: spiritual.spiritualHidePhoneCode,
      otherPriceFromJpy: other.otherPriceFromJpy,
      otherReservationCode: other.otherReservationCode
    }, optionalFields)
  };
}

// 宿泊の情報の読み取り。未設定は typeCode ""・数値 null・時刻 ""・番号 ""。
// 形が違うもの(範囲外の数値・時刻でない文字列・長い番号)は { ok:false, field }。
function readLodgingFields(body) {
  const typeCode = body.lodgingTypeCode === undefined || body.lodgingTypeCode === null ? "" : body.lodgingTypeCode;

  if (typeof typeCode !== "string" || (typeCode !== "" && !STORE_LODGING_TYPE_CODES.includes(typeCode))) {
    return { ok: false, field: "lodgingTypeCode" };
  }

  const price = body.lodgingPriceFromJpy;

  if (price !== undefined && price !== null && price !== "" && (!Number.isInteger(price) || price < 1 || price > 1000000)) {
    return { ok: false, field: "lodgingPriceFromJpy" };
  }

  const capacity = body.lodgingCapacity;

  if (capacity !== undefined && capacity !== null && capacity !== "" && (!Number.isInteger(capacity) || capacity < 1 || capacity > 1000)) {
    return { ok: false, field: "lodgingCapacity" };
  }

  const checkIn = body.lodgingCheckIn === undefined || body.lodgingCheckIn === null ? "" : body.lodgingCheckIn;
  const checkOut = body.lodgingCheckOut === undefined || body.lodgingCheckOut === null ? "" : body.lodgingCheckOut;

  if (typeof checkIn !== "string" || (checkIn !== "" && readTimeMinutes(checkIn, false) === null)) {
    return { ok: false, field: "lodgingCheckIn" };
  }

  if (typeof checkOut !== "string" || (checkOut !== "" && readTimeMinutes(checkOut, false) === null)) {
    return { ok: false, field: "lodgingCheckOut" };
  }

  const licenseNumber = readSingleLineText(body.lodgingLicenseNumber === undefined ? "" : body.lodgingLicenseNumber, 60);

  if (licenseNumber === null) {
    return { ok: false, field: "lodgingLicenseNumber" };
  }

  return {
    ok: true,
    lodgingTypeCode: typeCode,
    lodgingPriceFromJpy: price === undefined || price === "" ? null : price,
    lodgingCapacity: capacity === undefined || capacity === "" ? null : capacity,
    lodgingCheckIn: checkIn,
    lodgingCheckOut: checkOut,
    lodgingLicenseNumber: licenseNumber
  };
}

// 工房の情報の読み取り。未設定はジャンル []・数値 null・三値 ""。
// 形が違うもの(許可外コード・範囲外の数値)は { ok:false, field }。
function readHandmadeFields(body) {
  const genreValue = body.handmadeGenreCodes === "" ? [] : body.handmadeGenreCodes;
  const genreCodes = readOptionalCodeList(genreValue, STORE_HANDMADE_GENRE_CODES);

  if (genreCodes === null) {
    return { ok: false, field: "handmadeGenreCodes" };
  }

  const price = body.handmadePriceFromJpy;

  if (price !== undefined && price !== null && price !== "" && (!Number.isInteger(price) || price < 1 || price > 1000000)) {
    return { ok: false, field: "handmadePriceFromJpy" };
  }

  const workshopCode = readHandmadeAvailabilityCode(body.handmadeWorkshopCode);

  if (workshopCode === null) {
    return { ok: false, field: "handmadeWorkshopCode" };
  }

  const workshopPrice = body.handmadeWorkshopPriceJpy;

  if (workshopPrice !== undefined && workshopPrice !== null && workshopPrice !== "" && (!Number.isInteger(workshopPrice) || workshopPrice < 1 || workshopPrice > 1000000)) {
    return { ok: false, field: "handmadeWorkshopPriceJpy" };
  }

  const duration = body.handmadeWorkshopDurationMinutes;

  if (duration !== undefined && duration !== null && duration !== "" && (!Number.isInteger(duration) || duration < 5 || duration > 480)) {
    return { ok: false, field: "handmadeWorkshopDurationMinutes" };
  }

  const reservationCode = body.handmadeWorkshopReservationCode === undefined || body.handmadeWorkshopReservationCode === null
    ? ""
    : body.handmadeWorkshopReservationCode;

  if (typeof reservationCode !== "string" || (reservationCode !== "" && !STORE_HANDMADE_RESERVATION_CODES.includes(reservationCode))) {
    return { ok: false, field: "handmadeWorkshopReservationCode" };
  }

  const customOrderCode = readHandmadeAvailabilityCode(body.handmadeCustomOrderCode);

  if (customOrderCode === null) {
    return { ok: false, field: "handmadeCustomOrderCode" };
  }

  const nameEngravingCode = readHandmadeAvailabilityCode(body.handmadeNameEngravingCode);

  if (nameEngravingCode === null) {
    return { ok: false, field: "handmadeNameEngravingCode" };
  }

  const shippingCode = readHandmadeAvailabilityCode(body.handmadeShippingCode);

  if (shippingCode === null) {
    return { ok: false, field: "handmadeShippingCode" };
  }

  const overseasShippingCode = readHandmadeAvailabilityCode(body.handmadeOverseasShippingCode);

  if (overseasShippingCode === null) {
    return { ok: false, field: "handmadeOverseasShippingCode" };
  }

  return {
    ok: true,
    handmadeGenreCodes: genreCodes === undefined ? [] : genreCodes,
    handmadePriceFromJpy: price === undefined || price === "" ? null : price,
    handmadeWorkshopCode: workshopCode,
    handmadeWorkshopPriceJpy: workshopPrice === undefined || workshopPrice === "" ? null : workshopPrice,
    handmadeWorkshopDurationMinutes: duration === undefined || duration === "" ? null : duration,
    handmadeWorkshopReservationCode: reservationCode,
    handmadeCustomOrderCode: customOrderCode,
    handmadeNameEngravingCode: nameEngravingCode,
    handmadeShippingCode: shippingCode,
    handmadeOverseasShippingCode: overseasShippingCode
  };
}

// 三値コード(""=未設定 / available / unavailable)。未送信・null は ""、許可外は null。
function readHandmadeAvailabilityCode(value) {
  const code = value === undefined || value === null ? "" : value;

  return typeof code === "string" && (code === "" || STORE_HANDMADE_AVAILABILITY_CODES.includes(code))
    ? code
    : null;
}

// カテゴリ別細分化の読み取り部品。未設定は数値 null・ジャンル []・三値 ""・
// テキスト/時刻 ""。形が違うものは { ok:false, field }。
function readOptionalIntegerInRange(value, min, max) {
  if (value === undefined || value === null || value === "") {
    return { ok: true, value: null };
  }

  return Number.isInteger(value) && value >= min && value <= max
    ? { ok: true, value: value }
    : { ok: false };
}

function readCategoryCode(value, allowedCodes) {
  const code = value === undefined || value === null ? "" : value;

  return typeof code === "string" && (code === "" || allowedCodes.includes(code))
    ? code
    : null;
}

function readCategoryAvailabilityCode(value) {
  return readCategoryCode(value, STORE_CATEGORY_AVAILABILITY_CODES);
}

function readCategoryGenreCodes(value, allowedCodes) {
  const codes = readOptionalCodeList(value === "" ? [] : value, allowedCodes);

  return codes === null
    ? { ok: false }
    : { ok: true, value: codes === undefined ? [] : codes };
}

// グルメの情報の読み取り。
function readGourmetFields(body) {
  const gourmetBudgetFromJpy = readOptionalIntegerInRange(body.gourmetBudgetFromJpy, 1, 1000000);

  if (!gourmetBudgetFromJpy.ok) {
    return { ok: false, field: "gourmetBudgetFromJpy" };
  }

  const gourmetReservationCode = readCategoryAvailabilityCode(body.gourmetReservationCode);

  if (gourmetReservationCode === null) {
    return { ok: false, field: "gourmetReservationCode" };
  }

  return {
    ok: true,
    gourmetBudgetFromJpy: gourmetBudgetFromJpy.value,
    gourmetReservationCode: gourmetReservationCode
  };
}

// カフェ・スイーツの情報の読み取り。
function readCafeFields(body) {
  const cafeBudgetFromJpy = readOptionalIntegerInRange(body.cafeBudgetFromJpy, 1, 1000000);

  if (!cafeBudgetFromJpy.ok) {
    return { ok: false, field: "cafeBudgetFromJpy" };
  }

  const cafeLongStayCode = readCategoryAvailabilityCode(body.cafeLongStayCode);

  if (cafeLongStayCode === null) {
    return { ok: false, field: "cafeLongStayCode" };
  }

  return {
    ok: true,
    cafeBudgetFromJpy: cafeBudgetFromJpy.value,
    cafeLongStayCode: cafeLongStayCode
  };
}

// ショッピングの情報の読み取り。
function readShoppingFields(body) {
  const shoppingGenreCodes = readCategoryGenreCodes(body.shoppingGenreCodes, STORE_SHOPPING_GENRE_CODES);

  if (!shoppingGenreCodes.ok) {
    return { ok: false, field: "shoppingGenreCodes" };
  }

  const shoppingPriceFromJpy = readOptionalIntegerInRange(body.shoppingPriceFromJpy, 1, 1000000);

  if (!shoppingPriceFromJpy.ok) {
    return { ok: false, field: "shoppingPriceFromJpy" };
  }

  const shoppingShippingCode = readCategoryAvailabilityCode(body.shoppingShippingCode);

  if (shoppingShippingCode === null) {
    return { ok: false, field: "shoppingShippingCode" };
  }

  const shoppingOverseasShippingCode = readCategoryAvailabilityCode(body.shoppingOverseasShippingCode);

  if (shoppingOverseasShippingCode === null) {
    return { ok: false, field: "shoppingOverseasShippingCode" };
  }

  const shoppingGiftWrappingCode = readCategoryAvailabilityCode(body.shoppingGiftWrappingCode);

  if (shoppingGiftWrappingCode === null) {
    return { ok: false, field: "shoppingGiftWrappingCode" };
  }

  return {
    ok: true,
    shoppingGenreCodes: shoppingGenreCodes.value,
    shoppingPriceFromJpy: shoppingPriceFromJpy.value,
    shoppingShippingCode: shoppingShippingCode,
    shoppingOverseasShippingCode: shoppingOverseasShippingCode,
    shoppingGiftWrappingCode: shoppingGiftWrappingCode
  };
}

// 観光・体験の情報の読み取り。
function readSightseeingFields(body) {
  const sightseeingGenreCodes = readCategoryGenreCodes(body.sightseeingGenreCodes, STORE_SIGHTSEEING_GENRE_CODES);

  if (!sightseeingGenreCodes.ok) {
    return { ok: false, field: "sightseeingGenreCodes" };
  }

  const sightseeingPriceFromJpy = readOptionalIntegerInRange(body.sightseeingPriceFromJpy, 1, 1000000);

  if (!sightseeingPriceFromJpy.ok) {
    return { ok: false, field: "sightseeingPriceFromJpy" };
  }

  const sightseeingDurationMinutes = readOptionalIntegerInRange(body.sightseeingDurationMinutes, 5, 1440);

  if (!sightseeingDurationMinutes.ok) {
    return { ok: false, field: "sightseeingDurationMinutes" };
  }

  const sightseeingMeetingPlace = readSingleLineText(body.sightseeingMeetingPlace === undefined ? "" : body.sightseeingMeetingPlace, 100);

  if (sightseeingMeetingPlace === null) {
    return { ok: false, field: "sightseeingMeetingPlace" };
  }

  const sightseeingPickupCode = readCategoryAvailabilityCode(body.sightseeingPickupCode);

  if (sightseeingPickupCode === null) {
    return { ok: false, field: "sightseeingPickupCode" };
  }

  const sightseeingMinAge = readOptionalIntegerInRange(body.sightseeingMinAge, 0, 100);

  if (!sightseeingMinAge.ok) {
    return { ok: false, field: "sightseeingMinAge" };
  }

  const sightseeingReservationCode = readCategoryCode(body.sightseeingReservationCode, STORE_CATEGORY_RESERVATION_CODES);

  if (sightseeingReservationCode === null) {
    return { ok: false, field: "sightseeingReservationCode" };
  }

  const sightseeingWeatherCode = readCategoryCode(body.sightseeingWeatherCode, STORE_SIGHTSEEING_WEATHER_CODES);

  if (sightseeingWeatherCode === null) {
    return { ok: false, field: "sightseeingWeatherCode" };
  }

  return {
    ok: true,
    sightseeingGenreCodes: sightseeingGenreCodes.value,
    sightseeingPriceFromJpy: sightseeingPriceFromJpy.value,
    sightseeingDurationMinutes: sightseeingDurationMinutes.value,
    sightseeingMeetingPlace: sightseeingMeetingPlace,
    sightseeingPickupCode: sightseeingPickupCode,
    sightseeingMinAge: sightseeingMinAge.value,
    sightseeingReservationCode: sightseeingReservationCode,
    sightseeingWeatherCode: sightseeingWeatherCode
  };
}

// ナイトスポットの情報の読み取り。
function readNightlifeFields(body) {
  const nightlifeTypeCodes = readCategoryGenreCodes(body.nightlifeTypeCodes, STORE_NIGHTLIFE_TYPE_CODES);

  if (!nightlifeTypeCodes.ok) {
    return { ok: false, field: "nightlifeTypeCodes" };
  }

  const nightlifeChargeFromJpy = readOptionalIntegerInRange(body.nightlifeChargeFromJpy, 1, 1000000);

  if (!nightlifeChargeFromJpy.ok) {
    return { ok: false, field: "nightlifeChargeFromJpy" };
  }

  const nightlifeKaraokeCode = readCategoryAvailabilityCode(body.nightlifeKaraokeCode);

  if (nightlifeKaraokeCode === null) {
    return { ok: false, field: "nightlifeKaraokeCode" };
  }

  const nightlifeLiveCode = readCategoryAvailabilityCode(body.nightlifeLiveCode);

  if (nightlifeLiveCode === null) {
    return { ok: false, field: "nightlifeLiveCode" };
  }

  const nightlifeLateNightUntil = body.nightlifeLateNightUntil === undefined || body.nightlifeLateNightUntil === null ? "" : body.nightlifeLateNightUntil;

  if (typeof nightlifeLateNightUntil !== "string" || (nightlifeLateNightUntil !== "" && readTimeMinutes(nightlifeLateNightUntil, true) === null)) {
    return { ok: false, field: "nightlifeLateNightUntil" };
  }

  return {
    ok: true,
    nightlifeTypeCodes: nightlifeTypeCodes.value,
    nightlifeChargeFromJpy: nightlifeChargeFromJpy.value,
    nightlifeKaraokeCode: nightlifeKaraokeCode,
    nightlifeLiveCode: nightlifeLiveCode,
    nightlifeLateNightUntil: nightlifeLateNightUntil
  };
}

// 美容・リラクゼーションの情報の読み取り。
function readBeautyFields(body) {
  const beautyGenreCodes = readCategoryGenreCodes(body.beautyGenreCodes, STORE_BEAUTY_GENRE_CODES);

  if (!beautyGenreCodes.ok) {
    return { ok: false, field: "beautyGenreCodes" };
  }

  const beautyPriceFromJpy = readOptionalIntegerInRange(body.beautyPriceFromJpy, 1, 1000000);

  if (!beautyPriceFromJpy.ok) {
    return { ok: false, field: "beautyPriceFromJpy" };
  }

  const beautyDurationMinutes = readOptionalIntegerInRange(body.beautyDurationMinutes, 5, 480);

  if (!beautyDurationMinutes.ok) {
    return { ok: false, field: "beautyDurationMinutes" };
  }

  const beautyReservationCode = readCategoryCode(body.beautyReservationCode, STORE_CATEGORY_RESERVATION_CODES);

  if (beautyReservationCode === null) {
    return { ok: false, field: "beautyReservationCode" };
  }

  const beautyNominationCode = readCategoryAvailabilityCode(body.beautyNominationCode);

  if (beautyNominationCode === null) {
    return { ok: false, field: "beautyNominationCode" };
  }

  return {
    ok: true,
    beautyGenreCodes: beautyGenreCodes.value,
    beautyPriceFromJpy: beautyPriceFromJpy.value,
    beautyDurationMinutes: beautyDurationMinutes.value,
    beautyReservationCode: beautyReservationCode,
    beautyNominationCode: beautyNominationCode
  };
}

// フィットネス・運動指導の情報の読み取り。
function readFitnessFields(body) {
  const fitnessGenreCodes = readCategoryGenreCodes(body.fitnessGenreCodes, STORE_FITNESS_GENRE_CODES);

  if (!fitnessGenreCodes.ok) {
    return { ok: false, field: "fitnessGenreCodes" };
  }

  const fitnessPriceFromJpy = readOptionalIntegerInRange(body.fitnessPriceFromJpy, 1, 1000000);

  if (!fitnessPriceFromJpy.ok) {
    return { ok: false, field: "fitnessPriceFromJpy" };
  }

  const fitnessTrialCode = readCategoryAvailabilityCode(body.fitnessTrialCode);

  if (fitnessTrialCode === null) {
    return { ok: false, field: "fitnessTrialCode" };
  }

  const fitnessFormatCode = readCategoryCode(body.fitnessFormatCode, STORE_FITNESS_FORMAT_CODES);

  if (fitnessFormatCode === null) {
    return { ok: false, field: "fitnessFormatCode" };
  }

  const fitnessVisitingCode = readCategoryAvailabilityCode(body.fitnessVisitingCode);

  if (fitnessVisitingCode === null) {
    return { ok: false, field: "fitnessVisitingCode" };
  }

  const fitnessAudienceCodes = readCategoryGenreCodes(body.fitnessAudienceCodes, STORE_FITNESS_AUDIENCE_CODES);

  if (!fitnessAudienceCodes.ok) {
    return { ok: false, field: "fitnessAudienceCodes" };
  }

  const fitnessReservationCode = readCategoryCode(body.fitnessReservationCode, STORE_CATEGORY_RESERVATION_CODES);

  if (fitnessReservationCode === null) {
    return { ok: false, field: "fitnessReservationCode" };
  }

  return {
    ok: true,
    fitnessGenreCodes: fitnessGenreCodes.value,
    fitnessPriceFromJpy: fitnessPriceFromJpy.value,
    fitnessTrialCode: fitnessTrialCode,
    fitnessFormatCode: fitnessFormatCode,
    fitnessVisitingCode: fitnessVisitingCode,
    fitnessAudienceCodes: fitnessAudienceCodes.value,
    fitnessReservationCode: fitnessReservationCode
  };
}

// ペットサービスの情報の読み取り。登録番号は宿泊の届出番号と同じ扱い
// (任意・1行・60文字まで。Moderation対象外、表示時にエスケープ)。
function readPetFields(body) {
  const petGenreCodes = readCategoryGenreCodes(body.petGenreCodes, STORE_PET_GENRE_CODES);

  if (!petGenreCodes.ok) {
    return { ok: false, field: "petGenreCodes" };
  }

  const petPriceFromJpy = readOptionalIntegerInRange(body.petPriceFromJpy, 1, 1000000);

  if (!petPriceFromJpy.ok) {
    return { ok: false, field: "petPriceFromJpy" };
  }

  const petAnimalCodes = readCategoryGenreCodes(body.petAnimalCodes, STORE_PET_ANIMAL_CODES);

  if (!petAnimalCodes.ok) {
    return { ok: false, field: "petAnimalCodes" };
  }

  const petPickupCode = readCategoryAvailabilityCode(body.petPickupCode);

  if (petPickupCode === null) {
    return { ok: false, field: "petPickupCode" };
  }

  const petReservationCode = readCategoryCode(body.petReservationCode, STORE_CATEGORY_RESERVATION_CODES);

  if (petReservationCode === null) {
    return { ok: false, field: "petReservationCode" };
  }

  const petLicenseNumber = readSingleLineText(body.petLicenseNumber === undefined ? "" : body.petLicenseNumber, 60);

  if (petLicenseNumber === null) {
    return { ok: false, field: "petLicenseNumber" };
  }

  return {
    ok: true,
    petGenreCodes: petGenreCodes.value,
    petPriceFromJpy: petPriceFromJpy.value,
    petAnimalCodes: petAnimalCodes.value,
    petPickupCode: petPickupCode,
    petReservationCode: petReservationCode,
    petLicenseNumber: petLicenseNumber
  };
}

// 写真・撮影の情報の読み取り。
function readPhotoFields(body) {
  const photoGenreCodes = readCategoryGenreCodes(body.photoGenreCodes, STORE_PHOTO_GENRE_CODES);

  if (!photoGenreCodes.ok) {
    return { ok: false, field: "photoGenreCodes" };
  }

  const photoPriceFromJpy = readOptionalIntegerInRange(body.photoPriceFromJpy, 1, 1000000);

  if (!photoPriceFromJpy.ok) {
    return { ok: false, field: "photoPriceFromJpy" };
  }

  const photoVisitingCode = readCategoryAvailabilityCode(body.photoVisitingCode);

  if (photoVisitingCode === null) {
    return { ok: false, field: "photoVisitingCode" };
  }

  const photoDeliveryCode = readCategoryCode(body.photoDeliveryCode, STORE_PHOTO_DELIVERY_CODES);

  if (photoDeliveryCode === null) {
    return { ok: false, field: "photoDeliveryCode" };
  }

  const photoReservationCode = readCategoryCode(body.photoReservationCode, STORE_CATEGORY_RESERVATION_CODES);

  if (photoReservationCode === null) {
    return { ok: false, field: "photoReservationCode" };
  }

  return {
    ok: true,
    photoGenreCodes: photoGenreCodes.value,
    photoPriceFromJpy: photoPriceFromJpy.value,
    photoVisitingCode: photoVisitingCode,
    photoDeliveryCode: photoDeliveryCode,
    photoReservationCode: photoReservationCode
  };
}

// 習い事・教室の情報の読み取り。
function readLessonFields(body) {
  const lessonGenreCodes = readCategoryGenreCodes(body.lessonGenreCodes, STORE_LESSON_GENRE_CODES);

  if (!lessonGenreCodes.ok) {
    return { ok: false, field: "lessonGenreCodes" };
  }

  const lessonMonthlyFeeFromJpy = readOptionalIntegerInRange(body.lessonMonthlyFeeFromJpy, 1, 1000000);

  if (!lessonMonthlyFeeFromJpy.ok) {
    return { ok: false, field: "lessonMonthlyFeeFromJpy" };
  }

  const lessonAudienceCodes = readCategoryGenreCodes(body.lessonAudienceCodes, STORE_LESSON_AUDIENCE_CODES);

  if (!lessonAudienceCodes.ok) {
    return { ok: false, field: "lessonAudienceCodes" };
  }

  const lessonTrialCode = readCategoryAvailabilityCode(body.lessonTrialCode);

  if (lessonTrialCode === null) {
    return { ok: false, field: "lessonTrialCode" };
  }

  const lessonFormatCode = readCategoryCode(body.lessonFormatCode, STORE_LESSON_FORMAT_CODES);

  if (lessonFormatCode === null) {
    return { ok: false, field: "lessonFormatCode" };
  }

  const lessonReservationCode = readCategoryCode(body.lessonReservationCode, STORE_CATEGORY_RESERVATION_CODES);

  if (lessonReservationCode === null) {
    return { ok: false, field: "lessonReservationCode" };
  }

  return {
    ok: true,
    lessonGenreCodes: lessonGenreCodes.value,
    lessonMonthlyFeeFromJpy: lessonMonthlyFeeFromJpy.value,
    lessonAudienceCodes: lessonAudienceCodes.value,
    lessonTrialCode: lessonTrialCode,
    lessonFormatCode: lessonFormatCode,
    lessonReservationCode: lessonReservationCode
  };
}

// レンタルの情報の読み取り。許可・登録番号は宿泊の届出番号と同じ扱い
// (1行テキスト・任意・表示時エスケープ)。
function readRentalFields(body) {
  const rentalGenreCodes = readCategoryGenreCodes(body.rentalGenreCodes, STORE_RENTAL_GENRE_CODES);

  if (!rentalGenreCodes.ok) {
    return { ok: false, field: "rentalGenreCodes" };
  }

  const rentalPriceFromJpy = readOptionalIntegerInRange(body.rentalPriceFromJpy, 1, 1000000);

  if (!rentalPriceFromJpy.ok) {
    return { ok: false, field: "rentalPriceFromJpy" };
  }

  const rentalSameDayCode = readCategoryAvailabilityCode(body.rentalSameDayCode);

  if (rentalSameDayCode === null) {
    return { ok: false, field: "rentalSameDayCode" };
  }

  const rentalDeliveryCode = readCategoryAvailabilityCode(body.rentalDeliveryCode);

  if (rentalDeliveryCode === null) {
    return { ok: false, field: "rentalDeliveryCode" };
  }

  const rentalReservationCode = readCategoryCode(body.rentalReservationCode, STORE_CATEGORY_RESERVATION_CODES);

  if (rentalReservationCode === null) {
    return { ok: false, field: "rentalReservationCode" };
  }

  const rentalLicenseNumber = readSingleLineText(body.rentalLicenseNumber === undefined ? "" : body.rentalLicenseNumber, 60);

  if (rentalLicenseNumber === null) {
    return { ok: false, field: "rentalLicenseNumber" };
  }

  return {
    ok: true,
    rentalGenreCodes: rentalGenreCodes.value,
    rentalPriceFromJpy: rentalPriceFromJpy.value,
    rentalSameDayCode: rentalSameDayCode,
    rentalDeliveryCode: rentalDeliveryCode,
    rentalReservationCode: rentalReservationCode,
    rentalLicenseNumber: rentalLicenseNumber
  };
}

// 占い・ヒーリングの情報の読み取り。ジャンルは上限10個(超過は不正)。
// 「その他」の自由入力は短文(60文字まで・1行)で、紹介文等と同じく
// Moderation対象テキストに含める(buildProfileModerationText)。
// 住所・電話を載せない設定は三値(""=未設定 / "available"=載せない /
// "unavailable"=そのまま表示)。登録時の住所必須は変えない(表示だけ切り替える)。
function readSpiritualFields(body) {
  const spiritualGenreCodes = readCategoryGenreCodes(body.spiritualGenreCodes, STORE_SPIRITUAL_GENRE_CODES);

  if (!spiritualGenreCodes.ok || spiritualGenreCodes.value.length > STORE_SPIRITUAL_GENRE_MAX) {
    return { ok: false, field: "spiritualGenreCodes" };
  }

  const spiritualGenreOtherText = readSingleLineText(
    body.spiritualGenreOtherText === undefined ? "" : body.spiritualGenreOtherText, 60);

  if (spiritualGenreOtherText === null) {
    return { ok: false, field: "spiritualGenreOtherText" };
  }

  const spiritualFormatCodes = readCategoryGenreCodes(body.spiritualFormatCodes, STORE_SPIRITUAL_FORMAT_CODES);

  if (!spiritualFormatCodes.ok) {
    return { ok: false, field: "spiritualFormatCodes" };
  }

  const spiritualPriceFromJpy = readOptionalIntegerInRange(body.spiritualPriceFromJpy, 1, 1000000);

  if (!spiritualPriceFromJpy.ok) {
    return { ok: false, field: "spiritualPriceFromJpy" };
  }

  const spiritualReservationCode = readCategoryCode(body.spiritualReservationCode, STORE_CATEGORY_RESERVATION_CODES);

  if (spiritualReservationCode === null) {
    return { ok: false, field: "spiritualReservationCode" };
  }

  const spiritualHideAddressCode = readCategoryAvailabilityCode(body.spiritualHideAddressCode);

  if (spiritualHideAddressCode === null) {
    return { ok: false, field: "spiritualHideAddressCode" };
  }

  const spiritualHidePhoneCode = readCategoryAvailabilityCode(body.spiritualHidePhoneCode);

  if (spiritualHidePhoneCode === null) {
    return { ok: false, field: "spiritualHidePhoneCode" };
  }

  return {
    ok: true,
    spiritualGenreCodes: spiritualGenreCodes.value,
    spiritualGenreOtherText: spiritualGenreOtherText,
    spiritualFormatCodes: spiritualFormatCodes.value,
    spiritualPriceFromJpy: spiritualPriceFromJpy.value,
    spiritualReservationCode: spiritualReservationCode,
    spiritualHideAddressCode: spiritualHideAddressCode,
    spiritualHidePhoneCode: spiritualHidePhoneCode
  };
}

// その他の情報の読み取り。
function readOtherFields(body) {
  const otherPriceFromJpy = readOptionalIntegerInRange(body.otherPriceFromJpy, 1, 1000000);

  if (!otherPriceFromJpy.ok) {
    return { ok: false, field: "otherPriceFromJpy" };
  }

  const otherReservationCode = readCategoryAvailabilityCode(body.otherReservationCode);

  if (otherReservationCode === null) {
    return { ok: false, field: "otherReservationCode" };
  }

  return {
    ok: true,
    otherPriceFromJpy: otherPriceFromJpy.value,
    otherReservationCode: otherReservationCode
  };
}

function readStoreId(body) {
  const storeId = typeof body.storeId === "string" ? body.storeId.trim() : "";

  return storeId !== "" && storeId.length <= 100 && /^[A-Za-z0-9_-]+$/.test(storeId)
    ? storeId
    : "";
}

export function isActiveOwner(memberData, uid, storeId) {
  return (
    !!memberData &&
    memberData.uid === uid &&
    memberData.storeId === storeId &&
    memberData.role === "owner" &&
    memberData.status === "active"
  );
}

export function isEditableStore(accountData) {
  return (
    !!accountData &&
    accountData.registrationStatus === "active" &&
    accountData.enabled === true
  );
}

function readRegistrationStatusForDisplay(accountData) {
  if (accountData.enabled !== true && accountData.registrationStatus === "active") {
    return "suspended";
  }

  return typeof accountData.registrationStatus === "string" ? accountData.registrationStatus : "active";
}

function readRevision(profileData) {
  return profileData && Number.isInteger(profileData.revision) ? profileData.revision : 0;
}

function buildProfileResponse(profileData) {
  const data = profileData || {};

  return {
    status: typeof data.status === "string" ? data.status : "draft",
    revision: readRevision(data),
    categoryCode: typeof data.categoryCode === "string" ? data.categoryCode : "",
    sourceLanguage: typeof data.sourceLanguage === "string" ? data.sourceLanguage : "ja",
    description: typeof data.description === "string" ? data.description : "",
    businessHours: data.businessHours && typeof data.businessHours === "object" ? data.businessHours : null,
    specialHours: readPublicSpecialHours(data.specialHours),
    phone: typeof data.phone === "string" ? data.phone : "",
    websiteUrl: typeof data.websiteUrl === "string" ? data.websiteUrl : "",
    reservationUrl: typeof data.reservationUrl === "string" ? data.reservationUrl : "",
    shopUrl: typeof data.shopUrl === "string" ? data.shopUrl : "",
    socialLinks: Array.isArray(data.socialLinks) ? data.socialLinks : [],
    paymentMethodCodes: Array.isArray(data.paymentMethodCodes) ? data.paymentMethodCodes : [],
    featureCodes: Array.isArray(data.featureCodes) ? data.featureCodes : [],
    lodgingTypeCode: typeof data.lodgingTypeCode === "string" ? data.lodgingTypeCode : "",
    lodgingPriceFromJpy: Number.isInteger(data.lodgingPriceFromJpy) ? data.lodgingPriceFromJpy : null,
    lodgingCapacity: Number.isInteger(data.lodgingCapacity) ? data.lodgingCapacity : null,
    lodgingCheckIn: typeof data.lodgingCheckIn === "string" ? data.lodgingCheckIn : "",
    lodgingCheckOut: typeof data.lodgingCheckOut === "string" ? data.lodgingCheckOut : "",
    lodgingLicenseNumber: typeof data.lodgingLicenseNumber === "string" ? data.lodgingLicenseNumber : "",
    handmadeGenreCodes: Array.isArray(data.handmadeGenreCodes) ? data.handmadeGenreCodes : [],
    handmadePriceFromJpy: Number.isInteger(data.handmadePriceFromJpy) ? data.handmadePriceFromJpy : null,
    handmadeWorkshopCode: typeof data.handmadeWorkshopCode === "string" ? data.handmadeWorkshopCode : "",
    handmadeWorkshopPriceJpy: Number.isInteger(data.handmadeWorkshopPriceJpy) ? data.handmadeWorkshopPriceJpy : null,
    handmadeWorkshopDurationMinutes: Number.isInteger(data.handmadeWorkshopDurationMinutes) ? data.handmadeWorkshopDurationMinutes : null,
    handmadeWorkshopReservationCode: typeof data.handmadeWorkshopReservationCode === "string" ? data.handmadeWorkshopReservationCode : "",
    handmadeCustomOrderCode: typeof data.handmadeCustomOrderCode === "string" ? data.handmadeCustomOrderCode : "",
    handmadeNameEngravingCode: typeof data.handmadeNameEngravingCode === "string" ? data.handmadeNameEngravingCode : "",
    handmadeShippingCode: typeof data.handmadeShippingCode === "string" ? data.handmadeShippingCode : "",
    handmadeOverseasShippingCode: typeof data.handmadeOverseasShippingCode === "string" ? data.handmadeOverseasShippingCode : "",
    gourmetBudgetFromJpy: Number.isInteger(data.gourmetBudgetFromJpy) ? data.gourmetBudgetFromJpy : null,
    gourmetReservationCode: typeof data.gourmetReservationCode === "string" ? data.gourmetReservationCode : "",
    cafeBudgetFromJpy: Number.isInteger(data.cafeBudgetFromJpy) ? data.cafeBudgetFromJpy : null,
    cafeLongStayCode: typeof data.cafeLongStayCode === "string" ? data.cafeLongStayCode : "",
    shoppingGenreCodes: Array.isArray(data.shoppingGenreCodes) ? data.shoppingGenreCodes : [],
    shoppingPriceFromJpy: Number.isInteger(data.shoppingPriceFromJpy) ? data.shoppingPriceFromJpy : null,
    shoppingShippingCode: typeof data.shoppingShippingCode === "string" ? data.shoppingShippingCode : "",
    shoppingOverseasShippingCode: typeof data.shoppingOverseasShippingCode === "string" ? data.shoppingOverseasShippingCode : "",
    shoppingGiftWrappingCode: typeof data.shoppingGiftWrappingCode === "string" ? data.shoppingGiftWrappingCode : "",
    sightseeingGenreCodes: Array.isArray(data.sightseeingGenreCodes) ? data.sightseeingGenreCodes : [],
    sightseeingPriceFromJpy: Number.isInteger(data.sightseeingPriceFromJpy) ? data.sightseeingPriceFromJpy : null,
    sightseeingDurationMinutes: Number.isInteger(data.sightseeingDurationMinutes) ? data.sightseeingDurationMinutes : null,
    sightseeingMeetingPlace: typeof data.sightseeingMeetingPlace === "string" ? data.sightseeingMeetingPlace : "",
    sightseeingPickupCode: typeof data.sightseeingPickupCode === "string" ? data.sightseeingPickupCode : "",
    sightseeingMinAge: Number.isInteger(data.sightseeingMinAge) ? data.sightseeingMinAge : null,
    sightseeingReservationCode: typeof data.sightseeingReservationCode === "string" ? data.sightseeingReservationCode : "",
    sightseeingWeatherCode: typeof data.sightseeingWeatherCode === "string" ? data.sightseeingWeatherCode : "",
    nightlifeTypeCodes: Array.isArray(data.nightlifeTypeCodes) ? data.nightlifeTypeCodes : [],
    nightlifeChargeFromJpy: Number.isInteger(data.nightlifeChargeFromJpy) ? data.nightlifeChargeFromJpy : null,
    nightlifeKaraokeCode: typeof data.nightlifeKaraokeCode === "string" ? data.nightlifeKaraokeCode : "",
    nightlifeLiveCode: typeof data.nightlifeLiveCode === "string" ? data.nightlifeLiveCode : "",
    nightlifeLateNightUntil: typeof data.nightlifeLateNightUntil === "string" ? data.nightlifeLateNightUntil : "",
    beautyGenreCodes: Array.isArray(data.beautyGenreCodes) ? data.beautyGenreCodes : [],
    beautyPriceFromJpy: Number.isInteger(data.beautyPriceFromJpy) ? data.beautyPriceFromJpy : null,
    beautyDurationMinutes: Number.isInteger(data.beautyDurationMinutes) ? data.beautyDurationMinutes : null,
    beautyReservationCode: typeof data.beautyReservationCode === "string" ? data.beautyReservationCode : "",
    beautyNominationCode: typeof data.beautyNominationCode === "string" ? data.beautyNominationCode : "",
    fitnessGenreCodes: Array.isArray(data.fitnessGenreCodes) ? data.fitnessGenreCodes : [],
    fitnessPriceFromJpy: Number.isInteger(data.fitnessPriceFromJpy) ? data.fitnessPriceFromJpy : null,
    fitnessTrialCode: typeof data.fitnessTrialCode === "string" ? data.fitnessTrialCode : "",
    fitnessFormatCode: typeof data.fitnessFormatCode === "string" ? data.fitnessFormatCode : "",
    fitnessVisitingCode: typeof data.fitnessVisitingCode === "string" ? data.fitnessVisitingCode : "",
    fitnessAudienceCodes: Array.isArray(data.fitnessAudienceCodes) ? data.fitnessAudienceCodes : [],
    fitnessReservationCode: typeof data.fitnessReservationCode === "string" ? data.fitnessReservationCode : "",
    petGenreCodes: Array.isArray(data.petGenreCodes) ? data.petGenreCodes : [],
    petPriceFromJpy: Number.isInteger(data.petPriceFromJpy) ? data.petPriceFromJpy : null,
    petAnimalCodes: Array.isArray(data.petAnimalCodes) ? data.petAnimalCodes : [],
    petPickupCode: typeof data.petPickupCode === "string" ? data.petPickupCode : "",
    petReservationCode: typeof data.petReservationCode === "string" ? data.petReservationCode : "",
    petLicenseNumber: typeof data.petLicenseNumber === "string" ? data.petLicenseNumber : "",
    photoGenreCodes: Array.isArray(data.photoGenreCodes) ? data.photoGenreCodes : [],
    photoPriceFromJpy: Number.isInteger(data.photoPriceFromJpy) ? data.photoPriceFromJpy : null,
    photoVisitingCode: typeof data.photoVisitingCode === "string" ? data.photoVisitingCode : "",
    photoDeliveryCode: typeof data.photoDeliveryCode === "string" ? data.photoDeliveryCode : "",
    photoReservationCode: typeof data.photoReservationCode === "string" ? data.photoReservationCode : "",
    lessonGenreCodes: Array.isArray(data.lessonGenreCodes) ? data.lessonGenreCodes : [],
    lessonMonthlyFeeFromJpy: Number.isInteger(data.lessonMonthlyFeeFromJpy) ? data.lessonMonthlyFeeFromJpy : null,
    lessonAudienceCodes: Array.isArray(data.lessonAudienceCodes) ? data.lessonAudienceCodes : [],
    lessonTrialCode: typeof data.lessonTrialCode === "string" ? data.lessonTrialCode : "",
    lessonFormatCode: typeof data.lessonFormatCode === "string" ? data.lessonFormatCode : "",
    lessonReservationCode: typeof data.lessonReservationCode === "string" ? data.lessonReservationCode : "",
    rentalGenreCodes: Array.isArray(data.rentalGenreCodes) ? data.rentalGenreCodes : [],
    rentalPriceFromJpy: Number.isInteger(data.rentalPriceFromJpy) ? data.rentalPriceFromJpy : null,
    rentalSameDayCode: typeof data.rentalSameDayCode === "string" ? data.rentalSameDayCode : "",
    rentalDeliveryCode: typeof data.rentalDeliveryCode === "string" ? data.rentalDeliveryCode : "",
    rentalReservationCode: typeof data.rentalReservationCode === "string" ? data.rentalReservationCode : "",
    rentalLicenseNumber: typeof data.rentalLicenseNumber === "string" ? data.rentalLicenseNumber : "",
    spiritualGenreCodes: Array.isArray(data.spiritualGenreCodes) ? data.spiritualGenreCodes : [],
    spiritualGenreOtherText: typeof data.spiritualGenreOtherText === "string" ? data.spiritualGenreOtherText : "",
    spiritualFormatCodes: Array.isArray(data.spiritualFormatCodes) ? data.spiritualFormatCodes : [],
    spiritualPriceFromJpy: Number.isInteger(data.spiritualPriceFromJpy) ? data.spiritualPriceFromJpy : null,
    spiritualReservationCode: typeof data.spiritualReservationCode === "string" ? data.spiritualReservationCode : "",
    spiritualHideAddressCode: typeof data.spiritualHideAddressCode === "string" ? data.spiritualHideAddressCode : "",
    spiritualHidePhoneCode: typeof data.spiritualHidePhoneCode === "string" ? data.spiritualHidePhoneCode : "",
    otherPriceFromJpy: Number.isInteger(data.otherPriceFromJpy) ? data.otherPriceFromJpy : null,
    otherReservationCode: typeof data.otherReservationCode === "string" ? data.otherReservationCode : "",
    businessFormCodes: Array.isArray(data.businessFormCodes) ? data.businessFormCodes : [],
    supportedLanguageCodes: Array.isArray(data.supportedLanguageCodes) ? data.supportedLanguageCodes : [],
    photos: readStoredPhotos(data).map(function(photo) {
      return { url: photo.url, publicId: photo.publicId };
    }),
    updatedAtMillis:
      data.updatedAt && typeof data.updatedAt.toMillis === "function" ? data.updatedAt.toMillis() : 0
  };
}

// 保存時のModeration対象の文章(紹介文＋営業時間の補足＋占い・ヒーリングの
// 「その他」自由入力)。保存済みの moderatedText と同じ組み立て方で比べるため、
// 保存処理と公開条件の確認の両方でこの関数を使う。自由入力が未設定の既存店は
// 組み立て結果が従来と同一になる(空文字は filter で落ちる)。
function buildProfileModerationText(description, businessHours, spiritualGenreOtherText) {
  return [
    description,
    businessHours && typeof businessHours === "object" ? businessHours.note : "",
    typeof spiritualGenreOtherText === "string" ? spiritualGenreOtherText : ""
  ]
    .filter(Boolean)
    .join("\n");
}

async function callTextModeration(storeName, text, deps) {
  const results = await deps.callOpenAiModeration(
    deps.buildModerationInput({ shopName: storeName, title: "", content: text })
  );

  if (!Array.isArray(results) || results.length === 0) {
    throw new Error("moderation response was empty");
  }

  return !results.every(function(result) { return result && result.flagged === false; });
}

// 紹介文・営業時間の補足をModerationにかける。flagged → 保存しない、
// Moderationが使えない → 例外(呼び出し元は保存せず503)。
async function moderateProfileText(storeName, fields, deps) {
  const text = buildProfileModerationText(fields.description, fields.businessHours, fields.spiritualGenreOtherText);

  if (text === "") {
    return { flagged: false, text: "" };
  }

  return {
    flagged: await callTextModeration(storeName, text, deps),
    text: text
  };
}


// ===== Phase 2D｜旅行者への公開・非公開 =====
// storeProfiles.status は "draft"(非公開) と "published"(公開) の2つだけ。
// 公開中でも、下の公開条件を1つでも満たさなくなった店舗は旅行者に表示しない
// (表示側でも同じ関数で毎回確認する。条件を直せば、操作なしで表示に戻る)。

// 初回リリースで旅行者に公開できる国。タイムゾーン・海外住所・地域検索を整えたら、
// ここに国codeを足すだけで広げられる(国ごとの分岐はここ以外に作らない)。
export const STORE_PUBLISH_COUNTRY_CODES = ["JP"];

// 公開条件(画面の確認リストもこの順で表示する)。
export const STORE_PUBLISH_CONDITION_CODES = [
  "photo",
  "description",
  "moderation",
  "owner",
  "store_active",
  "location",
  "country",
  "duplicates",
  // STEP 50-B(代表決定 2026-10-31)｜店主が管理する店舗カードは、月額100円の店舗カード契約の
  // 利用権がある間だけ公開する(運営による無料掲載 submissions には適用しない)。
  "plan"
];

const STORE_CUSTOM_PLANS_COLLECTION = "storeCustomPlans";

// STEP 50-B｜店舗カード契約(storeCustomPlans/{storeId})の利用権があり、契約者が今もその店舗の
// 有効な owner の時だけ true。契約が無い・読めない時は true にしない(読み取りの失敗は呼び出し側へ投げる)。
export async function readStoreCardPlanActive(database, storeId, nowMillis, transaction) {
  const planRef = database.collection(STORE_CUSTOM_PLANS_COLLECTION).doc(storeId);
  const planSnapshot = transaction ? await transaction.get(planRef) : await planRef.get();
  const plan = planSnapshot.exists ? planSnapshot.data() || {} : null;

  if (!plan || !evaluateStoreCustomPlanAccess(plan, nowMillis)) {
    return false;
  }

  const holderUid = typeof plan.ownerUid === "string" ? plan.ownerUid : "";

  if (holderUid === "") {
    return false;
  }

  const holderRef = database.collection(STORE_MEMBERS_COLLECTION).doc(storeId + "_" + holderUid);
  const holderSnapshot = transaction ? await transaction.get(holderRef) : await holderRef.get();

  return holderSnapshot.exists && isActiveOwner(holderSnapshot.data(), holderUid, storeId);
}

// ===== 2026-12-16 代表決定｜無料オーナーカード =====
// 今の店舗セルフ運用に「無料公開」という状態を1つ足す(3つ目の商品にしない)。
// 無料公開の条件：無料カードへの明示同意(証跡を storeProfiles に保存)＋
// 同意した店主本人のクレジットカード登録(本人確認。無料の間は一切課金しない)。
// 有料店舗カードとの差：写真は旅行者表示で3枚まで、専用アドレス(/shop/{storeId})なし
// (モーダル表示のみ)、今だけ投稿なし、カスタマイズ・外部ショップ購入ボタン・
// マチナウ内決済なし。有料移行は既存の契約申込み(明示同意)で行う。
export const FREE_OWNER_CARD_CONSENT_VERSION = "free-owner-card-2026-12-16";
export const STORE_FREE_PHOTOS_MAX = 3;

// 同意の証跡が記録されているか(版は問わない。版が上がっても公開中の無料カードは
// そのまま表示し、次に無料公開を操作する時に新しい版への同意を求める)。
export function readFreeCardConsent(profile) {
  const data = profile || {};
  const version = typeof data.freeCardConsentVersion === "string" ? data.freeCardConsentVersion : "";
  const uid = typeof data.freeCardConsentUid === "string" ? data.freeCardConsentUid : "";

  return version !== "" && uid !== "" ? { version: version, uid: uid } : null;
}

// 無料公開が今も有効か：同意の証跡があり、同意した本人が今も有効な owner で、
// その本人のカード登録が有効(期限切れ・取り外し待ち等でない)時だけ true。
// カードが失効すると旅行者表示から自動的に消え、カードを直せば戻る(有料契約と同じ扱い)。
export async function readStoreFreeCardActive(database, storeId, profile, transaction) {
  const consent = readFreeCardConsent(profile);

  if (!consent) {
    return false;
  }

  const config = readStripeCardSetupConfig(process.env);

  if (!config.ok) {
    return false;
  }

  const memberRef = database.collection(STORE_MEMBERS_COLLECTION).doc(storeId + "_" + consent.uid);
  const billingRef = database.collection(ACCOUNT_BILLING_COLLECTION).doc(consent.uid);
  const snapshots = transaction
    ? await Promise.all([transaction.get(memberRef), transaction.get(billingRef)])
    : await Promise.all([memberRef.get(), billingRef.get()]);

  if (!snapshots[0].exists || !isActiveOwner(snapshots[0].data(), consent.uid, storeId)) {
    return false;
  }

  const card = evaluateImadakeBillingCard(
    snapshots[1].exists ? snapshots[1].data() || {} : null,
    consent.uid,
    config.mode,
    Date.now()
  );

  return card.ok === true;
}

// 操作する本人のカード登録が有効か(無料公開の直前確認用)。
export async function checkOwnerCardForFreeCard(database, uid) {
  const config = readStripeCardSetupConfig(process.env);

  if (!config.ok) {
    return { ok: false, reason: "card_billing_unavailable" };
  }

  const snapshot = await database.collection(ACCOUNT_BILLING_COLLECTION).doc(uid).get();

  return evaluateImadakeBillingCard(snapshot.exists ? snapshot.data() || {} : null, uid, config.mode, Date.now());
}

// STEP 57｜店舗アカウント画面の店舗一覧に出す月額100円プランの状態(画面の案内用。申込・解約・公開の可否の
// 最終判定は各操作のサーバー側)。active：契約中／canceling：解約済み(accessUntil まで利用できる)／
// unpaid：未払いで停止中／none：契約なし・終了。
export function summarizeStorePlanForList(plan, nowMillis) {
  if (!plan) {
    return { planState: "none", planAccessUntilMillis: 0, planKind: "self" };
  }

  const planKind = normalizeStoreCustomPlanKind(plan.planKind);

  if (plan.paymentStatus === "suspended") {
    return { planState: "unpaid", planAccessUntilMillis: 0, planKind: planKind };
  }

  if (evaluateStoreCustomPlanAccess(plan, nowMillis)) {
    return plan.status === "canceling"
      ? {
        planState: "canceling",
        planAccessUntilMillis: plan.accessUntil && typeof plan.accessUntil.toMillis === "function" ? plan.accessUntil.toMillis() : 0,
        planKind: planKind
      }
      : { planState: "active", planAccessUntilMillis: 0, planKind: planKind };
  }

  return { planState: "none", planAccessUntilMillis: 0, planKind: planKind };
}

export async function readStorePlanSummaryForList(database, storeId, nowMillis) {
  const snapshot = await database.collection(STORE_CUSTOM_PLANS_COLLECTION).doc(storeId).get();

  return summarizeStorePlanForList(snapshot.exists ? snapshot.data() || {} : null, nowMillis);
}

// 公開条件の判定に使う紐付け(storeListingLinks)。重複候補のうち運営無料掲載
// (source:"submissions")は、その無料掲載がこの店舗へ有効に紐付いていれば解決済みとする。
// それ以外(他の店舗アカウントとの重複など)は今のデータでは解決済みと判定できないため、
// 安全側で未解決のままにする。
async function readResolvedDuplicateListingIds(database, storeId, account, transaction) {
  const candidates = Array.isArray(account && account.duplicateCandidates) ? account.duplicateCandidates : [];
  const listingIds = candidates
    .filter(function(candidate) {
      return candidate && candidate.source === "submissions" && typeof candidate.id === "string" && candidate.id !== "";
    })
    .map(function(candidate) { return candidate.id; });

  const resolved = new Set();

  for (const listingId of listingIds) {
    const linkRef = database.collection(STORE_LISTING_LINKS_COLLECTION).doc(listingId);
    const snapshot = transaction ? await transaction.get(linkRef) : await linkRef.get();
    const link = snapshot.exists ? snapshot.data() || {} : null;

    if (link && link.status === "active" && link.storeId === storeId) {
      resolved.add(listingId);
    }
  }

  return resolved;
}

function hasValidCoordinates(account) {
  return (
    typeof account.latitude === "number" &&
    typeof account.longitude === "number" &&
    Number.isFinite(account.latitude) &&
    Number.isFinite(account.longitude) &&
    Math.abs(account.latitude) <= 90 &&
    Math.abs(account.longitude) <= 180
  );
}

// 2026-11-22 代表決定｜住所なし(locationMode: "mobile")の店舗は、座標の代わりに
// 主な活動エリア(都道府県・市区町村)が入っていれば所在地の条件を満たす。
function hasMobileActivityArea(account) {
  return (
    !!account &&
    account.locationMode === "mobile" &&
    typeof account.prefecture === "string" &&
    account.prefecture !== "" &&
    typeof account.city === "string" &&
    account.city !== ""
  );
}

// 公開条件をすべて確認し、満たしていない条件codeの一覧を返す(空なら公開できる)。
// ownerActive：操作する本人が有効なownerか(公開・非公開の操作時に確認する)。
// planActive：店舗カード契約の利用権があるか(readStoreCardPlanActive の結果。渡されなければ未契約)。
export function evaluateStorePublishConditions(input) {
  const account = input.account || {};
  const profile = input.profile || {};
  const resolvedListingIds = input.resolvedListingIds || new Set();
  const description = typeof profile.description === "string" ? profile.description.trim() : "";
  // 写真は公開時に再確認しない。Phase 2Cの保存時Moderationを通過した写真だけを数える。
  const passedPhotos = readStoredPhotos(profile).filter(function(photo) {
    return !!photo && typeof photo.url === "string" && photo.url !== "" && photo.moderationStatus === "passed";
  });
  const candidates = Array.isArray(account.duplicateCandidates) ? account.duplicateCandidates : [];

  const met = {
    photo: passedPhotos.length > 0,
    description: description !== "",
    moderation:
      profile.moderationStatus === "passed" &&
      typeof profile.moderatedText === "string" &&
      profile.moderatedText === buildProfileModerationText(profile.description, profile.businessHours, profile.spiritualGenreOtherText),
    owner: input.ownerActive === true,
    store_active: isEditableStore(account),
    location: hasValidCoordinates(account) || hasMobileActivityArea(account),
    country: STORE_PUBLISH_COUNTRY_CODES.includes(account.countryCode),
    duplicates: candidates.every(function(candidate) {
      return !!candidate && candidate.source === "submissions" && resolvedListingIds.has(candidate.id);
    }),
    // 2026-12-16｜公開の資格は「有料契約」か「無料オーナーカード(同意＋カード登録)」の
    // どちらか。条件codeは従来どおり "plan" のまま(画面の確認リストの並びを変えない)。
    plan: input.planActive === true || input.freeCardActive === true
  };

  return STORE_PUBLISH_CONDITION_CODES.filter(function(code) {
    return met[code] !== true;
  });
}

function millisOf(value) {
  return value && typeof value.toMillis === "function" ? value.toMillis() : 0;
}

// 画面用の公開状態。status は保存されている値、missing は今満たしていない条件。
// planTier：有料契約中は "paid"、無料オーナーカードで公開できる状態は "free"、
// どちらでもなければ "none"(画面の案内用。最終判定は公開操作のサーバー側)。
function buildPublicationResponse(profile, missing, tier) {
  const data = profile || {};
  const info = tier || {};

  return {
    status: data.status === "published" ? "published" : "draft",
    missing: missing,
    conditionCodes: STORE_PUBLISH_CONDITION_CODES,
    publishedAtMillis: millisOf(data.publishedAt),
    planTier: info.planActive === true ? "paid" : info.freeCardActive === true ? "free" : "none",
    freeCardConsentVersion: FREE_OWNER_CARD_CONSENT_VERSION,
    freeCardConsented: readFreeCardConsent(data) !== null,
    cardRegistered: info.cardRegistered === true
  };
}

async function readPublicationForOwner(database, storeId, account, profile, actorUid) {
  const resolvedListingIds = await readResolvedDuplicateListingIds(database, storeId, account, null);
  let planActive = false;
  let freeCardActive = false;
  let cardRegistered = false;

  try {
    planActive = await readStoreCardPlanActive(database, storeId, Date.now(), null);
  } catch (planError) {
    console.error("常設店舗の公開状態：契約の読み取りエラー：", planError && planError.message);
  }

  if (!planActive) {
    try {
      freeCardActive = await readStoreFreeCardActive(database, storeId, profile, null);
    } catch (freeError) {
      console.error("常設店舗の公開状態：無料カードの読み取りエラー：", freeError && freeError.message);
    }
  }

  if (typeof actorUid === "string" && actorUid !== "") {
    try {
      cardRegistered = (await checkOwnerCardForFreeCard(database, actorUid)).ok === true;
    } catch (cardError) {
      console.error("常設店舗の公開状態：カードの読み取りエラー：", cardError && cardError.message);
    }
  }

  return buildPublicationResponse(profile, evaluateStorePublishConditions({
    account: account,
    profile: profile,
    ownerActive: true,
    planActive: planActive,
    freeCardActive: freeCardActive,
    resolvedListingIds: resolvedListingIds
  }), { planActive: planActive, freeCardActive: freeCardActive, cardRegistered: cardRegistered });
}


// mode: storeProfileGet (POST、メール確認済み店舗アカウントの owner)
// 編集画面用に、常設店舗情報(draft)と表示専用の店名・所在地・登録状態を返す。
// 編集不可の店舗(運営確認中・却下・停止中)も、owner なら閲覧はできる(editable:false)。
export async function handleStoreProfileGet(request, response, deps) {
  try {
    const actor = await requireVerifiedStoreUser(request, response, deps);

    if (!actor) {
      return;
    }

    const storeId = readStoreId(deps.readRequestBody(request));

    if (storeId === "") {
      return sendError(response, 400, "invalid_input", { field: "storeId" });
    }

    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const snapshots = await Promise.all([
      database.collection(STORE_MEMBERS_COLLECTION).doc(storeId + "_" + actor.uid).get(),
      database.collection(STORE_ACCOUNTS_COLLECTION).doc(storeId).get(),
      database.collection(STORE_PROFILES_COLLECTION).doc(storeId).get()
    ]);

    // 他人の店舗・存在しない店舗は区別せず同じ応答にする(存在有無を漏らさない)。
    if (!snapshots[0].exists || !isActiveOwner(snapshots[0].data(), actor.uid, storeId) || !snapshots[1].exists) {
      return sendError(response, 404, "store_not_found");
    }

    const account = snapshots[1].data() || {};
    const profileData = snapshots[2].exists ? snapshots[2].data() || {} : {};
    const publication = await readPublicationForOwner(database, storeId, account, profileData, actor.uid);
    // 2026-11-18 代表決定(STEP 58の変更)｜編集できるのは店舗が利用できる時だけ(契約は公開の条件)。
    // planRequired は互換のため残し、常に false(編集に契約は要らない)。
    const storeEditable = isEditableStore(account);

    return response.status(200).json({
      success: true,
      storeId: storeId,
      storeName: typeof account.storeName === "string" ? account.storeName : "",
      registrationStatus: readRegistrationStatusForDisplay(account),
      editable: storeEditable,
      planRequired: false,
      location: {
        countryCode: account.countryCode || "",
        locationMode: account.locationMode === "mobile" ? "mobile" : "fixed",
        prefecture: account.prefecture || "",
        city: account.city || "",
        formattedAddress: account.locationFormattedAddress || account.address || "",
        // STEP 56｜店主が入力した住所(店舗・施設名と所在地の変更の入力欄の初期値。旅行者には返さない)。
        address: typeof account.address === "string" ? account.address : ""
      },
      // STEP 56｜店舗ごとの固定の公開ページ(店舗 ID から作る。旅行者に表示されるのは公開中の時だけ)。
      storePageUrl: "https://machinau.jp/shop/" + encodeURIComponent(storeId),
      profile: buildProfileResponse(snapshots[2].exists ? snapshots[2].data() : null),
      // Phase 2D｜旅行者への公開状態と、満たしていない公開条件。
      publication: publication,
      // 編集画面はこの一覧から選択肢を作る(許可codeをサーバーと一致させる)。
      options: {
        featureCodes: STORE_FEATURE_CODES,
        businessFormCodes: STORE_BUSINESS_FORM_CODES,
        supportedLanguageCodes: STORE_LANGUAGE_CODES,
        lodgingTypeCodes: STORE_LODGING_TYPE_CODES,
        handmadeGenreCodes: STORE_HANDMADE_GENRE_CODES,
        shoppingGenreCodes: STORE_SHOPPING_GENRE_CODES,
        sightseeingGenreCodes: STORE_SIGHTSEEING_GENRE_CODES,
        nightlifeTypeCodes: STORE_NIGHTLIFE_TYPE_CODES,
        beautyGenreCodes: STORE_BEAUTY_GENRE_CODES,
        fitnessGenreCodes: STORE_FITNESS_GENRE_CODES,
        fitnessAudienceCodes: STORE_FITNESS_AUDIENCE_CODES,
        petGenreCodes: STORE_PET_GENRE_CODES,
        petAnimalCodes: STORE_PET_ANIMAL_CODES,
        photoGenreCodes: STORE_PHOTO_GENRE_CODES,
        lessonGenreCodes: STORE_LESSON_GENRE_CODES,
        lessonAudienceCodes: STORE_LESSON_AUDIENCE_CODES,
        rentalGenreCodes: STORE_RENTAL_GENRE_CODES,
        spiritualGenreCodes: STORE_SPIRITUAL_GENRE_CODES,
        spiritualFormatCodes: STORE_SPIRITUAL_FORMAT_CODES,
        spiritualGenreMax: STORE_SPIRITUAL_GENRE_MAX,
        photosMax: STORE_PHOTOS_MAX
      }
    });
  } catch (error) {
    console.error("常設店舗情報：取得エラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}


// mode: storeProfileUpdate (POST、メール確認済み店舗アカウントの owner、編集可能な店舗・STEP 58｜月額100円の契約が有効な時だけ)
// { storeId, expectedRevision, categoryCode, description, businessHours, phone,
//   websiteUrl, reservationUrl, socialLinks, paymentMethodCodes }
// expectedRevisionが保存済みのrevisionと違う場合は上書きせず409(revision_conflict)。
export async function handleStoreProfileUpdate(request, response, deps) {
  try {
    const actor = await requireVerifiedStoreUser(request, response, deps);

    if (!actor) {
      return;
    }

    const body = deps.readRequestBody(request);
    const storeId = readStoreId(body);

    if (storeId === "") {
      return sendError(response, 400, "invalid_input", { field: "storeId" });
    }

    if (!Number.isInteger(body.expectedRevision) || body.expectedRevision < 0) {
      return sendError(response, 400, "invalid_input", { field: "expectedRevision" });
    }

    const input = validateStoreProfileInput(body);

    if (!input.ok) {
      return sendError(response, 400, "invalid_input", { field: input.field });
    }

    // Phase 2C｜写真。送られてこなければ保存済みの写真を変えない(undefined)。
    const photosInput = readStorePhotos(body.photos, storeId);

    if (photosInput === null) {
      return sendError(response, 400, "invalid_input", { field: "photos" });
    }

    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const memberRef = database.collection(STORE_MEMBERS_COLLECTION).doc(storeId + "_" + actor.uid);
    const accountRef = database.collection(STORE_ACCOUNTS_COLLECTION).doc(storeId);
    const profileRef = database.collection(STORE_PROFILES_COLLECTION).doc(storeId);

    // Moderation(外部API)の前に、権限と編集可否を確認しておく(無駄な呼び出しを防ぐ)。
    const preSnapshots = await Promise.all([memberRef.get(), accountRef.get(), profileRef.get()]);

    if (!preSnapshots[0].exists || !isActiveOwner(preSnapshots[0].data(), actor.uid, storeId) || !preSnapshots[1].exists) {
      return sendError(response, 404, "store_not_found");
    }

    const accountBefore = preSnapshots[1].data() || {};

    if (!isEditableStore(accountBefore)) {
      return sendError(response, 403, "store_not_editable", {
        registrationStatus: readRegistrationStatusForDisplay(accountBefore)
      });
    }

    // 2026-11-18 代表決定(STEP 58の変更)｜保存・編集に契約は要らない(店主本人であることだけ確かめる)。

    const profileBefore = preSnapshots[2].exists ? preSnapshots[2].data() || {} : {};

    if (readRevision(profileBefore) !== body.expectedRevision) {
      return sendError(response, 409, "revision_conflict", { currentRevision: readRevision(profileBefore) });
    }

    const allowed = await deps.claimRateLimit(
      database,
      STORE_RATE_LIMITS_COLLECTION,
      deps.computeRateLimitIdentifier("storeProfileUpdate", actor.uid),
      STORE_PROFILE_UPDATE_COOLDOWN_MS
    );

    if (!allowed) {
      return sendError(response, 429, "rate_limited");
    }

    // 文章が前回の確認済みの内容から変わった時だけModerationを呼ぶ。
    const moderationTextBefore =
      typeof profileBefore.moderatedText === "string" ? profileBefore.moderatedText : null;
    const nextText = buildProfileModerationText(input.fields.description, input.fields.businessHours, input.fields.spiritualGenreOtherText);
    let moderationUpdate = {};

    if (nextText !== moderationTextBefore) {
      let moderation;

      try {
        moderation = await moderateProfileText(accountBefore.storeName || "", input.fields, deps);
      } catch (moderationError) {
        console.error(
          "常設店舗情報：Moderationエラー：",
          deps.classifyModerationError(moderationError)
        );
        return sendError(response, 503, "safety_check_unavailable");
      }

      if (moderation.flagged) {
        return sendError(response, 400, "content_not_allowed");
      }

      moderationUpdate = {
        moderationStatus: "passed",
        moderatedText: moderation.text,
        moderationCheckedAt: FieldValue.serverTimestamp()
      };
    }

    // Phase 2C｜新しく追加された写真だけをModerationにかける(確認済みの写真は、
    // 並べ替え・削除だけの保存では再確認しない)。
    let photosUpdate = {};

    if (photosInput !== undefined) {
      const storedPhotos = readStoredPhotos(profileBefore);
      const storedById = new Map(storedPhotos.map(function(photo) { return [photo.publicId, photo]; }));
      const newPhotos = photosInput.filter(function(photo) { return !storedById.has(photo.publicId); });

      if (newPhotos.length > 0) {
        let flagged;

        try {
          flagged = await moderateNewPhotos(newPhotos, deps);
        } catch (moderationError) {
          console.error(
            "店舗写真：Moderationエラー：",
            deps.classifyModerationError(moderationError)
          );
          // 原因調査用(Phase 2C Preview)｜HTTP statusと安全な識別子だけを残す
          // (画像URL・エラー本文・秘密値・個人情報は出さない)。
          console.error(
            "店舗写真：Moderationエラー詳細：",
            describeModerationErrorForLog(moderationError, newPhotos.length)
          );
          // 写真は店舗専用フォルダーに残る(再保存時にアップロードし直さずに使えるよう削除しない)。
          return sendError(response, 503, "safety_check_unavailable");
        }

        if (flagged) {
          // 掲載できない可能性がある写真は保存せず、今回新しく上げた写真の実体を削除する
          // (どれもこの店舗の専用フォルダーの、まだ保存されていない写真)。
          await deleteStorePhotos(
            storeId,
            newPhotos.map(function(photo) { return photo.publicId; }),
            deps,
            "moderation_rejected"
          );
          return sendError(response, 400, "photo_not_allowed");
        }
      }

      photosUpdate = {
        photos: photosInput.map(function(photo) {
          const stored = storedById.get(photo.publicId);

          return {
            url: photo.url,
            publicId: photo.publicId,
            moderationStatus: stored && stored.moderationStatus ? stored.moderationStatus : "passed"
          };
        })
      };
    }

    let outcome = null;
    let previousPhotos = [];
    let savedAccount = null;
    let savedProfile = null;

    await database.runTransaction(async function(transaction) {
      const snapshots = await Promise.all([
        transaction.get(memberRef),
        transaction.get(accountRef),
        transaction.get(profileRef)
      ]);

      if (!snapshots[0].exists || !isActiveOwner(snapshots[0].data(), actor.uid, storeId) || !snapshots[1].exists) {
        outcome = { status: 404, reason: "store_not_found" };
        return;
      }

      if (!isEditableStore(snapshots[1].data())) {
        outcome = { status: 403, reason: "store_not_editable" };
        return;
      }

      const profileData = snapshots[2].exists ? snapshots[2].data() || {} : {};
      const currentRevision = readRevision(profileData);

      if (currentRevision !== body.expectedRevision) {
        outcome = { status: 409, reason: "revision_conflict", currentRevision: currentRevision };
        return;
      }

      const nextRevision = currentRevision + 1;
      previousPhotos = readStoredPhotos(profileData);

      // statusは保存済みの値をそのまま引き継ぐ(公開中の店舗は公開中のまま、内容だけ更新する。
      // 公開・非公開は storeProfilePublish / storeProfileUnpublish だけが変える)。
      // storeId・店名・所在地は書き換えない。
      savedAccount = snapshots[1].data() || {};
      savedProfile = Object.assign({}, profileData, input.fields, moderationUpdate, photosUpdate);
      transaction.set(
        profileRef,
        Object.assign(
          {
            storeId: storeId,
            status: typeof profileData.status === "string" ? profileData.status : "draft",
            revision: nextRevision,
            updatedByUid: actor.uid,
            updatedAt: FieldValue.serverTimestamp()
          },
          input.fields,
          moderationUpdate,
          photosUpdate
        ),
        { merge: true }
      );

      outcome = { status: 200, revision: nextRevision };
    });

    if (outcome.status !== 200) {
      return sendError(response, outcome.status, outcome.reason,
        outcome.currentRevision !== undefined ? { currentRevision: outcome.currentRevision } : undefined);
    }

    // Phase 2C｜保存が成功した後に、外した写真の実体をCloudinaryから削除する。
    // 対象は「保存前にこの店舗の写真として登録されていて、今回外された、
    // この店舗の専用フォルダーの画像」だけ。失敗しても保存は巻き戻さない(ログに残す)。
    let photoCleanup = { requested: 0, failed: 0 };

    if (photosUpdate.photos) {
      const keptIds = new Set(photosUpdate.photos.map(function(photo) { return photo.publicId; }));
      const removedIds = previousPhotos
        .map(function(photo) { return photo.publicId; })
        .filter(function(publicId) { return !keptIds.has(publicId); });

      photoCleanup = await deleteStorePhotos(storeId, removedIds, deps, "removed_from_profile");
    }

    // 保存後の公開状態(公開中の店舗が条件を満たさなくなった場合も、画面で分かるようにする)。
    const publication = await readPublicationForOwner(database, storeId, savedAccount, savedProfile, actor.uid);

    return response.status(200).json({
      success: true,
      revision: outcome.revision,
      photos: photosUpdate.photos
        ? photosUpdate.photos.map(function(photo) { return { url: photo.url, publicId: photo.publicId }; })
        : undefined,
      photoCleanup: photoCleanup,
      status: publication.status,
      publication: publication
    });
  } catch (error) {
    console.error("常設店舗情報：保存エラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}


// mode: storeProfilePublish (POST、メール確認済み店舗アカウントの owner)
// { storeId, expectedRevision }
// 画面の判定は信用せず、サーバーで公開条件をすべて確認し直す。条件を満たしていれば、
// 店名＋紹介文をModerationにかけ(写真は保存時の確認結果を使い、再確認しない)、
// 通過した場合だけ status を "published" にする。内容(revision)は変えない。
export async function handleStoreProfilePublish(request, response, deps) {
  try {
    const actor = await requireVerifiedStoreUser(request, response, deps);

    if (!actor) {
      return;
    }

    const body = deps.readRequestBody(request);
    const storeId = readStoreId(body);

    if (storeId === "") {
      return sendError(response, 400, "invalid_input", { field: "storeId" });
    }

    if (!Number.isInteger(body.expectedRevision) || body.expectedRevision < 0) {
      return sendError(response, 400, "invalid_input", { field: "expectedRevision" });
    }

    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const memberRef = database.collection(STORE_MEMBERS_COLLECTION).doc(storeId + "_" + actor.uid);
    const accountRef = database.collection(STORE_ACCOUNTS_COLLECTION).doc(storeId);
    const profileRef = database.collection(STORE_PROFILES_COLLECTION).doc(storeId);

    const preSnapshots = await Promise.all([memberRef.get(), accountRef.get(), profileRef.get()]);

    // 他人の店舗・存在しない店舗は区別せず同じ応答にする(保存・取得と同じ)。
    if (!preSnapshots[0].exists || !isActiveOwner(preSnapshots[0].data(), actor.uid, storeId) || !preSnapshots[1].exists) {
      return sendError(response, 404, "store_not_found");
    }

    const accountBefore = preSnapshots[1].data() || {};
    const profileBefore = preSnapshots[2].exists ? preSnapshots[2].data() || {} : {};

    // 画面に表示していた内容(revision)と保存済みの内容が違えば公開しない。
    if (readRevision(profileBefore) !== body.expectedRevision) {
      return sendError(response, 409, "revision_conflict", { currentRevision: readRevision(profileBefore) });
    }

    // 2026-12-16｜無料オーナーカードで公開する場合：この操作で無料カードへの同意
    // (freeCardConsentVersion が現行版)を取り、本人のカード登録を確認する。
    // 既に同意の証跡がある店舗は、同意し直しなしで無料公開できる(カードは毎回確認)。
    const planActiveBefore = await readStoreCardPlanActive(database, storeId, Date.now(), null);
    const freeConsentGiven = body.freeCardConsentVersion === FREE_OWNER_CARD_CONSENT_VERSION;
    let freeCardActiveBefore = false;

    if (!planActiveBefore) {
      const consentProfile = freeConsentGiven
        ? Object.assign({}, profileBefore, {
          freeCardConsentVersion: FREE_OWNER_CARD_CONSENT_VERSION,
          freeCardConsentUid: actor.uid
        })
        : profileBefore;
      freeCardActiveBefore = await readStoreFreeCardActive(database, storeId, consentProfile, null);
    }

    const missingBefore = evaluateStorePublishConditions({
      account: accountBefore,
      profile: profileBefore,
      ownerActive: true,
      planActive: planActiveBefore,
      freeCardActive: freeCardActiveBefore,
      resolvedListingIds: await readResolvedDuplicateListingIds(database, storeId, accountBefore, null)
    });

    if (missingBefore.length > 0) {
      return sendError(response, 409, "publish_conditions_not_met", {
        missing: missingBefore,
        // 画面が「無料カードの同意とカード登録で公開できる」と案内するための印。
        freeCardAvailable: !planActiveBefore,
        freeCardConsentVersion: FREE_OWNER_CARD_CONSENT_VERSION
      });
    }

    const allowed = await deps.claimRateLimit(
      database,
      STORE_RATE_LIMITS_COLLECTION,
      deps.computeRateLimitIdentifier("storeProfilePublish", actor.uid),
      STORE_PROFILE_UPDATE_COOLDOWN_MS
    );

    if (!allowed) {
      return sendError(response, 429, "rate_limited");
    }

    // 公開時の確認：旅行者に見せる店名と紹介文。セルフ登録時の店名はまだ確認していないため、
    // 保存時の確認(moderatedTextとの一致)とは別に、ここで1回だけ確認する(文章のみ・画像なし)。
    let flagged;

    try {
      flagged = await callTextModeration(
        typeof accountBefore.storeName === "string" ? accountBefore.storeName : "",
        typeof profileBefore.description === "string" ? profileBefore.description : "",
        deps
      );
    } catch (moderationError) {
      console.error(
        "常設店舗の公開：Moderationエラー：",
        deps.classifyModerationError(moderationError)
      );
      return sendError(response, 503, "safety_check_unavailable");
    }

    if (flagged) {
      return sendError(response, 400, "content_not_allowed");
    }

    let outcome = null;

    await database.runTransaction(async function(transaction) {
      const snapshots = await Promise.all([
        transaction.get(memberRef),
        transaction.get(accountRef),
        transaction.get(profileRef)
      ]);

      if (!snapshots[0].exists || !snapshots[1].exists) {
        outcome = { status: 404, reason: "store_not_found" };
        return;
      }

      const account = snapshots[1].data() || {};
      const profile = snapshots[2].exists ? snapshots[2].data() || {} : {};

      // Moderation中に内容が保存し直された場合は、確認した内容と違うので公開しない。
      if (readRevision(profile) !== body.expectedRevision) {
        outcome = { status: 409, reason: "revision_conflict", currentRevision: readRevision(profile) };
        return;
      }

      // 店名が確認中に変わった場合も、確認した店名と違うので公開しない。
      if (account.storeName !== accountBefore.storeName) {
        outcome = { status: 409, reason: "revision_conflict", currentRevision: readRevision(profile) };
        return;
      }

      const planActive = await readStoreCardPlanActive(database, storeId, Date.now(), transaction);
      const consentProfile = freeConsentGiven
        ? Object.assign({}, profile, {
          freeCardConsentVersion: FREE_OWNER_CARD_CONSENT_VERSION,
          freeCardConsentUid: actor.uid
        })
        : profile;
      const freeCardActive = planActive
        ? false
        : await readStoreFreeCardActive(database, storeId, consentProfile, transaction);

      const missing = evaluateStorePublishConditions({
        account: account,
        profile: profile,
        ownerActive: isActiveOwner(snapshots[0].data(), actor.uid, storeId),
        planActive: planActive,
        freeCardActive: freeCardActive,
        resolvedListingIds: await readResolvedDuplicateListingIds(database, storeId, account, transaction)
      });

      if (missing.length > 0) {
        outcome = { status: 409, reason: "publish_conditions_not_met", missing: missing };
        return;
      }

      const publishUpdate = {};

      if (profile.status !== "published") {
        publishUpdate.status = "published";
        publishUpdate.publishedAt = FieldValue.serverTimestamp();
        publishUpdate.publishedByUid = actor.uid;
      }

      // 無料公開の同意の証跡(有料契約での公開では書かない)。
      if (!planActive && freeConsentGiven) {
        publishUpdate.freeCardConsentVersion = FREE_OWNER_CARD_CONSENT_VERSION;
        publishUpdate.freeCardConsentUid = actor.uid;
        publishUpdate.freeCardConsentedAt = FieldValue.serverTimestamp();
      }

      if (Object.keys(publishUpdate).length > 0) {
        transaction.update(profileRef, publishUpdate);
      }

      outcome = { status: 200 };
    });

    if (outcome.status !== 200) {
      const extra = {};

      if (outcome.currentRevision !== undefined) {
        extra.currentRevision = outcome.currentRevision;
      }

      if (outcome.missing) {
        extra.missing = outcome.missing;
      }

      return sendError(response, outcome.status, outcome.reason, extra);
    }

    const profileAfter = await profileRef.get();

    return response.status(200).json({
      success: true,
      status: "published",
      publication: await readPublicationForOwner(
        database,
        storeId,
        accountBefore,
        profileAfter.exists ? profileAfter.data() || {} : {},
        actor.uid
      )
    });
  } catch (error) {
    console.error("常設店舗の公開：エラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}


// mode: storeProfileUnpublish (POST、メール確認済み店舗アカウントの owner)
// { storeId }
// status を "draft" に戻す。店舗が運営確認中・停止中でも、owner本人なら非公開にはできる。
// 内容(revision)は変えない。
export async function handleStoreProfileUnpublish(request, response, deps) {
  try {
    const actor = await requireVerifiedStoreUser(request, response, deps);

    if (!actor) {
      return;
    }

    const storeId = readStoreId(deps.readRequestBody(request));

    if (storeId === "") {
      return sendError(response, 400, "invalid_input", { field: "storeId" });
    }

    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const memberRef = database.collection(STORE_MEMBERS_COLLECTION).doc(storeId + "_" + actor.uid);
    const accountRef = database.collection(STORE_ACCOUNTS_COLLECTION).doc(storeId);
    const profileRef = database.collection(STORE_PROFILES_COLLECTION).doc(storeId);

    let outcome = null;
    let account = {};

    await database.runTransaction(async function(transaction) {
      const snapshots = await Promise.all([
        transaction.get(memberRef),
        transaction.get(accountRef),
        transaction.get(profileRef)
      ]);

      if (!snapshots[0].exists || !isActiveOwner(snapshots[0].data(), actor.uid, storeId) || !snapshots[1].exists) {
        outcome = { status: 404, reason: "store_not_found" };
        return;
      }

      account = snapshots[1].data() || {};
      const profile = snapshots[2].exists ? snapshots[2].data() || {} : null;

      if (profile && profile.status === "published") {
        transaction.update(profileRef, {
          status: "draft",
          unpublishedAt: FieldValue.serverTimestamp(),
          unpublishedByUid: actor.uid
        });
      }

      outcome = { status: 200 };
    });

    if (outcome.status !== 200) {
      return sendError(response, outcome.status, outcome.reason);
    }

    const profileAfter = await profileRef.get();

    return response.status(200).json({
      success: true,
      status: "draft",
      publication: await readPublicationForOwner(
        database,
        storeId,
        account,
        profileAfter.exists ? profileAfter.data() || {} : {},
        actor.uid
      )
    });
  } catch (error) {
    console.error("常設店舗の非公開：エラー：", error && error.message);
    return sendError(response, 500, "server_error");
  }
}


// ===== Phase 2D STEP 3｜旅行者向けの正式店舗プロフィール一覧(読み取り専用) =====
// GET /api/moderate-submission?mode=publicStoreProfiles (認証不要、CDN共有キャッシュ対象)
// 既存の公開submissions一覧とは別のmodeで、互いに影響しない(こちらが失敗しても、
// 無料掲載の一覧はこれまでどおり返る)。submissionsは読まず、書き込みも一切しない。
//
// 返すのは、status:"published" で、返す直前の確認でも公開条件をすべて満たす店舗だけ
// (公開中のままでも、条件を満たさなくなった店舗は返さない)。owner条件は公開操作をする
// 本人の確認のため、ここでは対象外(運営による停止は store_active で反映される)。
//
// suppressedListingIds：有効な紐付け(storeListingLinks)があり、紐付け先の正式店舗を
// 今回返している場合だけ、その運営無料掲載の submission ID を入れる。画面側で同じ店舗が
// 2枚並ばないようにするための情報(STEP 3では画面からはまだ使わない)。
//
// claimedListingIds(STEP 42-G)：有効な紐付け(storeListingLinks status active)がある運営無料掲載の
// submission ID すべて(紐付け先の店舗が公開前でも入れる)。旅行者向け詳細の「このお店の方へ」の入口を、
// 引き継ぎ済みの掲載で出さないために使う。掲載IDだけで、紐付け先の店舗ID・店主・申請・カードの情報は返さない。
// 引き継ぎの可否はこれまでどおりサーバー(引き継ぎの処理)が決める(画面の表示は根拠にしない)。
//
// listingClaimOpen(STEP 43-N C案)：店舗の新規登録・引き継ぎを一般に開いているか(isStoreOnboardingOpen)。
// 本番カード登録の先行テストの間(Production・スイッチ false)は false で、旅行者向け詳細の入口を出さない。

// STEP 47-B ③｜店主の退会で非公開にした運営掲載の紐付けの印(storeListingLinks.listingHiddenReason)。
// suppressedListingIds には、紐付け先の店舗が公開されていなくても入れる。
export const LISTING_HIDDEN_BY_OWNER_ACCOUNT_DELETION = "owner_account_deleted";

export const PUBLIC_STORE_ID_PREFIX = "sp_";
export const PUBLIC_STORE_LISTING_TYPE = "store_profile";

function readPublicText(value) {
  return typeof value === "string" ? value : "";
}

function readPublicCodes(value, allowedCodes) {
  return Array.isArray(value)
    ? allowedCodes.filter(function(code) { return value.includes(code); })
    : [];
}


// カテゴリ別細分化の公開整形。保存済みの値も表示前に範囲・許可codeを確かめる。
function readPublicIntegerInRange(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max ? value : null;
}

function readPublicCategoryCode(value, allowedCodes) {
  return allowedCodes.includes(value) ? value : "";
}

// 旅行者向けの公開日時(一覧の並び順に使う。Phase 2D STEP 4A 本部決定で公開項目に追加)。
// 値が無い・壊れている場合は null(その店舗だけ並び順の手がかりが無い扱い。一覧全体は止めない)。
function readPublicIsoDate(value) {
  try {
    const millis = value && typeof value.toMillis === "function" ? value.toMillis() : NaN;

    return Number.isFinite(millis) && millis > 0 ? new Date(millis).toISOString() : null;
  } catch (error) {
    return null;
  }
}

function readPublicBusinessHours(value) {
  if (!value || typeof value !== "object" || !value.weekly || typeof value.weekly !== "object") {
    return null;
  }

  const weekly = {};

  STORE_WEEKDAY_CODES.forEach(function(day) {
    const ranges = Array.isArray(value.weekly[day]) ? value.weekly[day] : [];

    weekly[day] = ranges
      .filter(function(range) {
        return range && typeof range.open === "string" && typeof range.close === "string";
      })
      .map(function(range) {
        return { open: range.open, close: range.close };
      });
  });

  return { weekly: weekly, note: readPublicText(value.note) };
}

// 旅行者に返す項目の許可リスト(allowlist)。ここに書いた項目以外は一切返さない。
// 返さないもの：uid・メール・メンバー/権限・duplicateCandidates・Moderationの記録・
// 写真のpublicId・公開/非公開の監査記録(publishedAt・updatedAt以外。publishedByUid・unpublished*等)・
// revision・登録経緯(createdBy*/source*)・
// 店舗が入力した住所文字列(address)・geohash等の管理用項目。
// 電話・予約・SNS・対応言語は一覧・共有のプレビューには出さない。STEP 57 で、店舗ごとの公開ページ
// (/shop/{storeId})だけに buildPublicStoreContact の形で出す(readPublicStoreProfileForShare の includeContact)。
// linkedListingIds(有効な紐付けの無料掲載ID)は STEP 4C-2 で追加(お気に入りの別名用)。
// 紐付けのclaimId・運営者・申請者などの情報は返さない。
function buildPublicStoreProfile(storeId, account, profile, linkedListingIds, planTier) {
  // 2026-12-21追加｜占い・ヒーリングの住所・電話を載せない設定(案1：登録時の住所は
  // 必須のまま、旅行者表示だけ切り替える)。hideAddress="available" の時は、住所を
  // 都道府県＋市区町村までに切り、座標を返さない(地図・距離・ピンの対象にならない。
  // 住所なし(mobile)店舗と同じ扱い)。未設定・"unavailable" の既存店は表示不変。
  // カテゴリを変えた後も、本人の「載せない」意思を優先して抑制を続ける。
  const hideAddress = profile.spiritualHideAddressCode === "available";
  const hidePhone = profile.spiritualHidePhoneCode === "available";
  const spiritualGenreCodes = readPublicCodes(profile.spiritualGenreCodes, STORE_SPIRITUAL_GENRE_CODES)
    .slice(0, STORE_SPIRITUAL_GENRE_MAX);
  const store = {
    id: PUBLIC_STORE_ID_PREFIX + storeId,
    listingType: PUBLIC_STORE_LISTING_TYPE,
    storeName: readPublicText(account.storeName),
    categoryCode: STORE_CATEGORY_CODES.includes(profile.categoryCode) ? profile.categoryCode : "other",
    description: readPublicText(profile.description).trim(),
    sourceLanguage: readPublicText(profile.sourceLanguage),
    photos: readStoredPhotos(profile)
      .filter(function(photo) {
        return (
          !!photo &&
          photo.moderationStatus === "passed" &&
          typeof photo.url === "string" &&
          photo.url.indexOf(STORE_PHOTO_CLOUDINARY_PREFIX) === 0
        );
      })
      .map(function(photo) {
        return { url: photo.url };
      }),
    location: {
      countryCode: readPublicText(account.countryCode),
      prefecture: readPublicText(account.prefecture),
      city: readPublicText(account.city),
      // 住所なし(mobile)の店舗は、表示用の住所として活動エリア(都道府県＋市区町村)を返す
      // (カードの住所行と地域検索の判定がこの文字列を使うため)。
      formattedAddress:
        account.locationMode === "mobile" || hideAddress
          ? readPublicText(account.prefecture) + readPublicText(account.city)
          : readPublicText(account.locationFormattedAddress),
      locationMode: account.locationMode === "mobile" ? "mobile" : "fixed",
      // 住所を載せない設定の印(店舗ページの構造化データで番地相当を出さないため)。
      addressHidden: hideAddress,
      latitude: hideAddress ? null : account.latitude,
      longitude: hideAddress ? null : account.longitude
    },
    businessHours: readPublicBusinessHours(profile.businessHours),
    // 全点検No.16｜臨時休業・臨時営業時間は営業時間と同じ基本情報として、無料・有料どちらにも返す。
    specialHours: readPublicSpecialHours(profile.specialHours),
    // 2026-12-10追加｜宿泊の情報(表示は店舗ページ側でカテゴリ「宿泊」の時だけ)。
    lodging: {
      typeCode: STORE_LODGING_TYPE_CODES.includes(profile.lodgingTypeCode) ? profile.lodgingTypeCode : "",
      priceFromJpy: Number.isInteger(profile.lodgingPriceFromJpy) && profile.lodgingPriceFromJpy > 0 ? profile.lodgingPriceFromJpy : null,
      capacity: Number.isInteger(profile.lodgingCapacity) && profile.lodgingCapacity > 0 ? profile.lodgingCapacity : null,
      checkIn: typeof profile.lodgingCheckIn === "string" && readTimeMinutes(profile.lodgingCheckIn, false) !== null ? profile.lodgingCheckIn : "",
      checkOut: typeof profile.lodgingCheckOut === "string" && readTimeMinutes(profile.lodgingCheckOut, false) !== null ? profile.lodgingCheckOut : "",
      licenseNumber: readPublicText(profile.lodgingLicenseNumber)
    },
    // 2026-12-13追加｜工房の情報(表示は店舗ページ側でカテゴリ「ハンドメイド・工房」の時だけ)。
    handmade: {
      genreCodes: readPublicCodes(profile.handmadeGenreCodes, STORE_HANDMADE_GENRE_CODES),
      priceFromJpy: Number.isInteger(profile.handmadePriceFromJpy) && profile.handmadePriceFromJpy > 0 ? profile.handmadePriceFromJpy : null,
      workshopCode: STORE_HANDMADE_AVAILABILITY_CODES.includes(profile.handmadeWorkshopCode) ? profile.handmadeWorkshopCode : "",
      workshopPriceJpy: Number.isInteger(profile.handmadeWorkshopPriceJpy) && profile.handmadeWorkshopPriceJpy > 0 ? profile.handmadeWorkshopPriceJpy : null,
      workshopDurationMinutes: Number.isInteger(profile.handmadeWorkshopDurationMinutes) && profile.handmadeWorkshopDurationMinutes >= 5 && profile.handmadeWorkshopDurationMinutes <= 480 ? profile.handmadeWorkshopDurationMinutes : null,
      workshopReservationCode: STORE_HANDMADE_RESERVATION_CODES.includes(profile.handmadeWorkshopReservationCode) ? profile.handmadeWorkshopReservationCode : "",
      customOrderCode: STORE_HANDMADE_AVAILABILITY_CODES.includes(profile.handmadeCustomOrderCode) ? profile.handmadeCustomOrderCode : "",
      nameEngravingCode: STORE_HANDMADE_AVAILABILITY_CODES.includes(profile.handmadeNameEngravingCode) ? profile.handmadeNameEngravingCode : "",
      shippingCode: STORE_HANDMADE_AVAILABILITY_CODES.includes(profile.handmadeShippingCode) ? profile.handmadeShippingCode : "",
      overseasShippingCode: STORE_HANDMADE_AVAILABILITY_CODES.includes(profile.handmadeOverseasShippingCode) ? profile.handmadeOverseasShippingCode : ""
    },
    // 2026-12-13追加｜カテゴリ別細分化(表示は店舗ページ側で該当カテゴリの時だけ)。
    gourmet: {
      budgetFromJpy: readPublicIntegerInRange(profile.gourmetBudgetFromJpy, 1, 1000000),
      reservationCode: readPublicCategoryCode(profile.gourmetReservationCode, STORE_CATEGORY_AVAILABILITY_CODES)
    },
    cafe: {
      budgetFromJpy: readPublicIntegerInRange(profile.cafeBudgetFromJpy, 1, 1000000),
      longStayCode: readPublicCategoryCode(profile.cafeLongStayCode, STORE_CATEGORY_AVAILABILITY_CODES)
    },
    shopping: {
      genreCodes: readPublicCodes(profile.shoppingGenreCodes, STORE_SHOPPING_GENRE_CODES),
      priceFromJpy: readPublicIntegerInRange(profile.shoppingPriceFromJpy, 1, 1000000),
      shippingCode: readPublicCategoryCode(profile.shoppingShippingCode, STORE_CATEGORY_AVAILABILITY_CODES),
      overseasShippingCode: readPublicCategoryCode(profile.shoppingOverseasShippingCode, STORE_CATEGORY_AVAILABILITY_CODES),
      giftWrappingCode: readPublicCategoryCode(profile.shoppingGiftWrappingCode, STORE_CATEGORY_AVAILABILITY_CODES)
    },
    sightseeing: {
      genreCodes: readPublicCodes(profile.sightseeingGenreCodes, STORE_SIGHTSEEING_GENRE_CODES),
      priceFromJpy: readPublicIntegerInRange(profile.sightseeingPriceFromJpy, 1, 1000000),
      durationMinutes: readPublicIntegerInRange(profile.sightseeingDurationMinutes, 5, 1440),
      meetingPlace: readPublicText(profile.sightseeingMeetingPlace),
      pickupCode: readPublicCategoryCode(profile.sightseeingPickupCode, STORE_CATEGORY_AVAILABILITY_CODES),
      minAge: readPublicIntegerInRange(profile.sightseeingMinAge, 0, 100),
      reservationCode: readPublicCategoryCode(profile.sightseeingReservationCode, STORE_CATEGORY_RESERVATION_CODES),
      weatherCode: readPublicCategoryCode(profile.sightseeingWeatherCode, STORE_SIGHTSEEING_WEATHER_CODES)
    },
    nightlife: {
      typeCodes: readPublicCodes(profile.nightlifeTypeCodes, STORE_NIGHTLIFE_TYPE_CODES),
      chargeFromJpy: readPublicIntegerInRange(profile.nightlifeChargeFromJpy, 1, 1000000),
      karaokeCode: readPublicCategoryCode(profile.nightlifeKaraokeCode, STORE_CATEGORY_AVAILABILITY_CODES),
      liveCode: readPublicCategoryCode(profile.nightlifeLiveCode, STORE_CATEGORY_AVAILABILITY_CODES),
      lateNightUntil: typeof profile.nightlifeLateNightUntil === "string" && readTimeMinutes(profile.nightlifeLateNightUntil, true) !== null ? profile.nightlifeLateNightUntil : ""
    },
    beauty: {
      genreCodes: readPublicCodes(profile.beautyGenreCodes, STORE_BEAUTY_GENRE_CODES),
      priceFromJpy: readPublicIntegerInRange(profile.beautyPriceFromJpy, 1, 1000000),
      durationMinutes: readPublicIntegerInRange(profile.beautyDurationMinutes, 5, 480),
      reservationCode: readPublicCategoryCode(profile.beautyReservationCode, STORE_CATEGORY_RESERVATION_CODES),
      nominationCode: readPublicCategoryCode(profile.beautyNominationCode, STORE_CATEGORY_AVAILABILITY_CODES)
    },
    fitness: {
      genreCodes: readPublicCodes(profile.fitnessGenreCodes, STORE_FITNESS_GENRE_CODES),
      priceFromJpy: readPublicIntegerInRange(profile.fitnessPriceFromJpy, 1, 1000000),
      trialCode: readPublicCategoryCode(profile.fitnessTrialCode, STORE_CATEGORY_AVAILABILITY_CODES),
      formatCode: readPublicCategoryCode(profile.fitnessFormatCode, STORE_FITNESS_FORMAT_CODES),
      visitingCode: readPublicCategoryCode(profile.fitnessVisitingCode, STORE_CATEGORY_AVAILABILITY_CODES),
      audienceCodes: readPublicCodes(profile.fitnessAudienceCodes, STORE_FITNESS_AUDIENCE_CODES),
      reservationCode: readPublicCategoryCode(profile.fitnessReservationCode, STORE_CATEGORY_RESERVATION_CODES)
    },
    pet: {
      genreCodes: readPublicCodes(profile.petGenreCodes, STORE_PET_GENRE_CODES),
      priceFromJpy: readPublicIntegerInRange(profile.petPriceFromJpy, 1, 1000000),
      animalCodes: readPublicCodes(profile.petAnimalCodes, STORE_PET_ANIMAL_CODES),
      pickupCode: readPublicCategoryCode(profile.petPickupCode, STORE_CATEGORY_AVAILABILITY_CODES),
      reservationCode: readPublicCategoryCode(profile.petReservationCode, STORE_CATEGORY_RESERVATION_CODES),
      licenseNumber: readPublicText(profile.petLicenseNumber)
    },
    photo: {
      genreCodes: readPublicCodes(profile.photoGenreCodes, STORE_PHOTO_GENRE_CODES),
      priceFromJpy: readPublicIntegerInRange(profile.photoPriceFromJpy, 1, 1000000),
      visitingCode: readPublicCategoryCode(profile.photoVisitingCode, STORE_CATEGORY_AVAILABILITY_CODES),
      deliveryCode: readPublicCategoryCode(profile.photoDeliveryCode, STORE_PHOTO_DELIVERY_CODES),
      reservationCode: readPublicCategoryCode(profile.photoReservationCode, STORE_CATEGORY_RESERVATION_CODES)
    },
    lessons: {
      genreCodes: readPublicCodes(profile.lessonGenreCodes, STORE_LESSON_GENRE_CODES),
      monthlyFeeFromJpy: readPublicIntegerInRange(profile.lessonMonthlyFeeFromJpy, 1, 1000000),
      audienceCodes: readPublicCodes(profile.lessonAudienceCodes, STORE_LESSON_AUDIENCE_CODES),
      trialCode: readPublicCategoryCode(profile.lessonTrialCode, STORE_CATEGORY_AVAILABILITY_CODES),
      formatCode: readPublicCategoryCode(profile.lessonFormatCode, STORE_LESSON_FORMAT_CODES),
      reservationCode: readPublicCategoryCode(profile.lessonReservationCode, STORE_CATEGORY_RESERVATION_CODES)
    },
    rental: {
      genreCodes: readPublicCodes(profile.rentalGenreCodes, STORE_RENTAL_GENRE_CODES),
      priceFromJpy: readPublicIntegerInRange(profile.rentalPriceFromJpy, 1, 1000000),
      sameDayCode: readPublicCategoryCode(profile.rentalSameDayCode, STORE_CATEGORY_AVAILABILITY_CODES),
      deliveryCode: readPublicCategoryCode(profile.rentalDeliveryCode, STORE_CATEGORY_AVAILABILITY_CODES),
      reservationCode: readPublicCategoryCode(profile.rentalReservationCode, STORE_CATEGORY_RESERVATION_CODES),
      licenseNumber: readPublicText(profile.rentalLicenseNumber)
    },
    // 2026-12-21追加｜占い・ヒーリングの情報(表示は店舗ページ側で該当カテゴリの時だけ)。
    // 「その他」自由入力は、「その他」を選んでいる時だけ返す。
    spiritual: {
      genreCodes: spiritualGenreCodes,
      genreOtherText: spiritualGenreCodes.includes("other") ? readPublicText(profile.spiritualGenreOtherText) : "",
      formatCodes: readPublicCodes(profile.spiritualFormatCodes, STORE_SPIRITUAL_FORMAT_CODES),
      priceFromJpy: readPublicIntegerInRange(profile.spiritualPriceFromJpy, 1, 1000000),
      reservationCode: readPublicCategoryCode(profile.spiritualReservationCode, STORE_CATEGORY_RESERVATION_CODES),
      hideAddressCode: readPublicCategoryCode(profile.spiritualHideAddressCode, STORE_CATEGORY_AVAILABILITY_CODES),
      hidePhoneCode: readPublicCategoryCode(profile.spiritualHidePhoneCode, STORE_CATEGORY_AVAILABILITY_CODES)
    },
    other: {
      priceFromJpy: readPublicIntegerInRange(profile.otherPriceFromJpy, 1, 1000000),
      reservationCode: readPublicCategoryCode(profile.otherReservationCode, STORE_CATEGORY_AVAILABILITY_CODES)
    },
    websiteUrl: readPublicText(profile.websiteUrl),
    paymentMethodCodes: readPublicCodes(profile.paymentMethodCodes, STORE_PAYMENT_METHOD_CODES),
    featureCodes: readPublicCodes(profile.featureCodes, STORE_FEATURE_CODES),
    businessFormCodes: readPublicCodes(profile.businessFormCodes, STORE_BUSINESS_FORM_CODES),
    publishedAt: readPublicIsoDate(profile.publishedAt),
    // 全点検No.18｜店主が最後に保存した時刻(鮮度表示用)。公開時刻と新しい方を使う。
    updatedAt: readPublicIsoDate(profile.updatedAt),
    // STEP 44-A｜月額100円カスタマイズの有料の内容は、一覧の取得の最後に利用権限がある店舗だけ
    // custom として付ける(store-custom-profile.js の buildPublicStoreCustomProfile の許可リスト)。
    // Phase 2D STEP 4C-2｜この正式店舗に有効(active)に紐付いている運営無料掲載のsubmission ID。
    // suppressedListingIdsと同じ判定から作る(この店舗を返す時だけ、その店舗の分だけ)。
    // 無料掲載時代のお気に入りを正式店舗へ引き継ぐための別名(alias)にだけ使う。
    linkedListingIds: (linkedListingIds || []).slice().sort(),
    // 2026-12-16｜"paid" は専用ページへ、"free"(無料オーナーカード)はモーダル表示のみ。
    planTier: planTier === "free" ? "free" : "paid"
  };

  if (planTier === "free") {
    // 無料オーナーカードは基本情報(店名・住所・営業時間・電話番号)まで。
    // 電話番号は無料カードのモーダル表示用にだけ返す(有料は店舗ページの contact で出す)。
    store.phone = hidePhone
      ? ""
      : typeof validateImadakePhone(profile.phone) === "string"
        ? validateImadakePhone(profile.phone)
        : "";
    // 写真は3枚まで。業種別の詳しい項目・Webサイト・設備等は有料カードの内容として出さない。
    store.photos = store.photos.slice(0, STORE_FREE_PHOTOS_MAX);
    store.websiteUrl = "";
    store.featureCodes = [];
    store.paymentMethodCodes = [];
    ["lodging", "handmade", "gourmet", "cafe", "shopping", "sightseeing", "nightlife",
      "beauty", "fitness", "pet", "photo", "lessons", "rental", "spiritual", "other"].forEach(function(key) {
      Object.keys(store[key]).forEach(function(field) {
        store[key][field] = Array.isArray(store[key][field]) ? [] : typeof store[key][field] === "string" ? "" : null;
      });
    });
  }

  return store;
}

// STEP 57｜店舗ページだけに出す連絡先・対応言語(店主が公開用に入力した項目)。保存済みの値も、表示の前に
// 保存の時と同じ検証をやり直す(電話は数字・+・-・括弧・空白で9〜15桁、URL は http/https で認証情報なし)。
// 通らない値・知らない SNS の種類は出さない。URL は引用符・山括弧・バックスラッシュを含むものも出さない(HTML の属性に入れるため)。
function readPublicContactUrl(value) {
  const url = validateImadakeUrl(value);

  return typeof url === "string" && !/["'<>\\]/.test(url) ? url : "";
}

export function buildPublicStoreContact(profile) {
  const source = profile || {};
  // 占い・ヒーリングの「電話番号は載せない」設定時は、店舗ページにも電話を出さない。
  const phone = source.spiritualHidePhoneCode === "available" ? "" : validateImadakePhone(source.phone);
  const reservationUrl = readPublicContactUrl(source.reservationUrl);
  const shopUrl = readPublicContactUrl(source.shopUrl);
  const socialLinks = (Array.isArray(source.socialLinks) ? source.socialLinks : [])
    .slice(0, STORE_SOCIAL_LINKS_MAX)
    .map(function(link) {
      const type = link && typeof link.type === "string" ? link.type : "";
      const url = readPublicContactUrl(link && link.url);

      return STORE_SOCIAL_TYPES.includes(type) && url !== ""
        ? { type: type, url: url }
        : null;
    })
    .filter(Boolean);

  return {
    phone: typeof phone === "string" ? phone : "",
    reservationUrl: reservationUrl,
    shopUrl: shopUrl,
    socialLinks: socialLinks,
    supportedLanguageCodes: readPublicCodes(source.supportedLanguageCodes, STORE_LANGUAGE_CODES)
  };
}

// STEP 48-B｜共有リンクのプレビュー(OGP)用に、1店舗だけを旅行者向け一覧と同じ条件で読む。
// 一覧に出る店舗(status:"published" かつ公開条件をすべて満たす)だけを、一覧と同じ許可リストの形で返す。
// それ以外(下書き・非公開・停止・条件不足・存在しない)は null。書き込みはしない。
// 紐付けは一覧と同じ query(status == "active")を読み、この店舗の分だけ使う(新しい index は不要)。
// STEP 57｜options.includeContact が true の時だけ、店舗ページ用の contact(buildPublicStoreContact)を付ける。
export async function readPublicStoreProfileForShare(database, storeId, options) {
  if (typeof storeId !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(storeId)) {
    return null;
  }

  const snapshots = await Promise.all([
    database.collection(STORE_PROFILES_COLLECTION).doc(storeId).get(),
    database.collection(STORE_ACCOUNTS_COLLECTION).doc(storeId).get(),
    database.collection(STORE_LISTING_LINKS_COLLECTION).where("status", "==", "active").get()
  ]);
  const profile = snapshots[0].exists ? snapshots[0].data() || {} : null;
  const account = snapshots[1].exists ? snapshots[1].data() || {} : null;

  if (!profile || !account || profile.status !== "published") {
    return null;
  }

  const linkedListingIds = snapshots[2].docs
    .filter(function(documentSnapshot) {
      const link = documentSnapshot.data() || {};
      return link.status === "active" && link.storeId === storeId;
    })
    .map(function(documentSnapshot) {
      return documentSnapshot.id;
    });

  let planActive = false;
  let freeCardActive = false;

  try {
    planActive = await readStoreCardPlanActive(database, storeId, Date.now(), null);
    if (!planActive) {
      freeCardActive = await readStoreFreeCardActive(database, storeId, profile, null);
    }
  } catch (planError) {
    return null;
  }

  const missing = evaluateStorePublishConditions({
    account: account,
    profile: profile,
    ownerActive: true,
    planActive: planActive,
    freeCardActive: freeCardActive,
    resolvedListingIds: new Set(linkedListingIds)
  });

  if (missing.length > 0) {
    return null;
  }

  const store = buildPublicStoreProfile(storeId, account, profile, linkedListingIds, planActive ? "paid" : "free");

  if (options && options.includeContact === true) {
    store.contact = buildPublicStoreContact(profile);
  }

  // 2026-11-08｜店舗ページの英語表示用：保存済みの紹介文の訳(G案の storeProfileTranslationGet が保存したもの)。
  // 読むだけで、ここから翻訳を頼むことはない。原文との一致は店舗ページの側で確かめる。
  if (options && Array.isArray(options.includeDescriptionTranslations)) {
    store.descriptionTranslations = {};

    options.includeDescriptionTranslations.forEach(function(language) {
      const entry =
        profile.translations &&
        profile.translations[language] &&
        profile.translations[language].description;

      if (entry && typeof entry === "object" && entry.status === "ready" && typeof entry.description === "string") {
        store.descriptionTranslations[language] = { sourceHash: entry.sourceHash, description: entry.description };
      }
    });
  }

  // 2026-12-21｜店舗ページのストーリー・営業時間注記の表示用：保存済みの訳
  // (storeProfileTranslationGet が translations.{language}.story / .hoursNote に保存したもの)。
  // 読むだけで、ここから翻訳を頼むことはない。原文との一致は店舗ページの側で確かめる。
  if (options && Array.isArray(options.includeTextTranslations)) {
    store.storyTranslations = {};
    store.hoursNoteTranslations = {};

    options.includeTextTranslations.forEach(function(language) {
      const entries = profile.translations && profile.translations[language];

      if (!entries || typeof entries !== "object") {
        return;
      }

      if (entries.story && typeof entries.story === "object" && entries.story.status === "ready" && typeof entries.story.text === "string") {
        store.storyTranslations[language] = { sourceHash: entries.story.sourceHash, text: entries.story.text };
      }

      if (entries.hoursNote && typeof entries.hoursNote === "object" && entries.hoursNote.status === "ready" && typeof entries.hoursNote.text === "string") {
        store.hoursNoteTranslations[language] = { sourceHash: entries.hoursNote.sourceHash, text: entries.hoursNote.text };
      }
    });
  }

  // 2026-11-21｜店舗ページのメニュー併記用：保存済みのメニュー一式の訳(storeProfileTranslationGet が保存したもの)。
  // 読むだけで、ここから翻訳を頼むことはない。項目との対応は店舗ページの側で原文ハッシュで確かめる。
  if (options && Array.isArray(options.includeMenuTranslations)) {
    store.menuTranslations = {};

    options.includeMenuTranslations.forEach(function(language) {
      const entry =
        profile.translations &&
        profile.translations[language] &&
        profile.translations[language].menuItems;

      if (entry && typeof entry === "object" && entry.status === "ready" && Array.isArray(entry.items)) {
        store.menuTranslations[language] = entry.items;
      }
    });
  }

  return store;
}

// STEP 56｜旅行者向けの正式店舗の一覧(公開中で公開条件をすべて満たす店舗だけ)を作る。
// 一覧の API(publicStoreProfiles)・店舗ページの sitemap が同じ判定を使う(読み取りだけ)。
// deps.readPublicStoreCustomProfiles があれば、利用権限がある店舗に有料の内容(custom)を付ける。
export async function collectPublicStoreProfiles(database, deps) {
  const snapshots = await Promise.all([
    database.collection(STORE_PROFILES_COLLECTION).where("status", "==", "published").get(),
    database.collection(STORE_LISTING_LINKS_COLLECTION).where("status", "==", "active").get()
  ]);
  const profileDocs = snapshots[0].docs;

  // storeId → 有効に紐付いている運営無料掲載のsubmission ID(文書ID)
  const linkedListingIdsByStore = new Map();
  const claimedListingIds = new Set();
  const withdrawnListingIds = new Set();

  snapshots[1].docs.forEach(function(documentSnapshot) {
    const link = documentSnapshot.data() || {};

    if (link.status !== "active" || typeof link.storeId !== "string" || link.storeId === "") {
      return;
    }

    claimedListingIds.add(documentSnapshot.id);

    // STEP 47-B ③｜引き継いだ店主が退会した運営掲載は、紐付け先の店舗が公開されていなくても外す
    // (運営の確認なしに無料掲載へ自動で戻さない。再掲載は運営が紐付けを解除した時)。
    if (link.listingHiddenReason === LISTING_HIDDEN_BY_OWNER_ACCOUNT_DELETION) {
      withdrawnListingIds.add(documentSnapshot.id);
    }

    if (!linkedListingIdsByStore.has(link.storeId)) {
      linkedListingIdsByStore.set(link.storeId, []);
    }

    linkedListingIdsByStore.get(link.storeId).push(documentSnapshot.id);
  });

  const accountSnapshots = await Promise.all(profileDocs.map(function(documentSnapshot) {
    return database.collection(STORE_ACCOUNTS_COLLECTION).doc(documentSnapshot.id).get();
  }));

  // STEP 50-B｜店舗カード契約の利用権。読めなかった店舗は契約なしとして扱う(その店舗だけ返さない)。
  const listNowMillis = Date.now();
  const planActiveByIndex = await Promise.all(profileDocs.map(function(documentSnapshot) {
    return readStoreCardPlanActive(database, documentSnapshot.id, listNowMillis, null).catch(function(planError) {
      console.error("旅行者向け店舗一覧：契約の読み取りを飛ばしました：", documentSnapshot.id, planError && planError.message);
      return false;
    });
  }));

  // 2026-12-16｜無料オーナーカード(同意＋カード登録)で公開中の店舗も一覧に出す。
  const freeCardActiveByIndex = await Promise.all(profileDocs.map(function(documentSnapshot, index) {
    if (planActiveByIndex[index] === true) {
      return Promise.resolve(false);
    }
    return readStoreFreeCardActive(database, documentSnapshot.id, documentSnapshot.data() || {}, null).catch(function(freeError) {
      console.error("旅行者向け店舗一覧：無料カードの読み取りを飛ばしました：", documentSnapshot.id, freeError && freeError.message);
      return false;
    });
  }));

  const stores = [];
  const suppressedListingIds = new Set();

  profileDocs.forEach(function(documentSnapshot, index) {
    const storeId = documentSnapshot.id;

    // 1店舗のデータが壊れていても、他の店舗の表示は止めない(その店舗だけ返さない)。
    try {
      const profile = documentSnapshot.data() || {};
      const accountSnapshot = accountSnapshots[index];

      if (profile.status !== "published" || !accountSnapshot.exists) {
        return;
      }

      const account = accountSnapshot.data() || {};
      const linkedListingIds = linkedListingIdsByStore.get(storeId) || [];
      const missing = evaluateStorePublishConditions({
        account: account,
        profile: profile,
        ownerActive: true,
        planActive: planActiveByIndex[index] === true,
        freeCardActive: freeCardActiveByIndex[index] === true,
        resolvedListingIds: new Set(linkedListingIds)
      });

      if (missing.length > 0) {
        return;
      }

      stores.push(buildPublicStoreProfile(storeId, account, profile, linkedListingIds, planActiveByIndex[index] === true ? "paid" : "free"));
      linkedListingIds.forEach(function(listingId) {
        suppressedListingIds.add(listingId);
      });
    } catch (storeError) {
      console.error("旅行者向け店舗一覧：店舗の読み取りを飛ばしました：", storeId, storeError && storeError.message);
    }
  });

  // STEP 44-A｜月額100円カスタマイズの有料の内容(利用権限がある店舗だけ)。読み取りに失敗しても、
  // 無料の店舗情報の一覧はこれまでどおり返す(有料の内容を付けないだけ)。
  if (typeof deps.readPublicStoreCustomProfiles === "function" && stores.length > 0) {
    try {
      const customByStore = await deps.readPublicStoreCustomProfiles(
        database,
        stores.map(function(store) { return store.id.slice(PUBLIC_STORE_ID_PREFIX.length); })
      );

      stores.forEach(function(store) {
        const custom = customByStore.get(store.id.slice(PUBLIC_STORE_ID_PREFIX.length));

        if (custom) {
          store.custom = custom;
        }
      });
    } catch (customError) {
      console.error("旅行者向け店舗一覧：カスタマイズの読み取りエラー：", customError && customError.message);
    }
  }

  stores.sort(function(a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });

  withdrawnListingIds.forEach(function(listingId) {
    suppressedListingIds.add(listingId);
  });

  return {
    stores: stores,
    suppressedListingIds: Array.from(suppressedListingIds).sort(),
    claimedListingIds: Array.from(claimedListingIds).sort(),
    // STEP 47-B ③｜店主の退会で非公開にした運営掲載(お気に入り表示でも外すため、suppressedListingIds とは別にも返す)。
    withdrawnListingIds: Array.from(withdrawnListingIds).sort()
  };
}

export async function handlePublicStoreProfilesList(request, response, deps) {
  try {
    const database = deps.getFirestore(deps.getFirebaseAdminApp());
    const collected = await collectPublicStoreProfiles(database, deps);

    // 成功時だけ、既存の公開submissions一覧と同じCDN共有キャッシュにする
    // (失敗時は呼び出し元で設定済みの no-store のまま)。
    response.setHeader("Cache-Control", deps.publicListCacheControl);

    return response.status(200).json(Object.assign({ success: true }, collected, {
      listingClaimOpen: isStoreOnboardingOpen((deps && deps.env) || process.env)
    }));
  } catch (error) {
    console.error("旅行者向け店舗一覧：取得エラー：", error && error.message);
    return response.status(500).json({
      success: false,
      message: "店舗情報を取得できませんでした。時間をおいて、もう一度お試しください。"
    });
  }
}
