import {
  FieldValue,
  Timestamp
} from "firebase-admin/firestore";

import {
  createHash
} from "node:crypto";

import {
  requireAdminOrEditor
} from "./moderate-submission.js";

// STEP 40-A｜常設店舗広告の営業時間・定休日(api/admin-submission-update.jsと同じ解析処理)。
import {
  readPermanentAdHours
} from "./_lib/permanent-ad-hours.js";


function readRequestBody(
  request
) {
  if (
    request.body &&
    typeof request.body === "object"
  ) {
    return request.body;
  }

  if (
    typeof request.body === "string"
  ) {
    try {
      return JSON.parse(
        request.body
      );
    } catch (error) {
      return {};
    }
  }

  return {};
}


const ALLOWED_CATEGORIES = [
  "お知らせ",
  "イベント",
  "観光・体験",
  "グルメ",
  "カフェ・スイーツ",
  "ショッピング",
  "ハンドメイド・工房",
  "ナイトスポット",
  "美容・リラクゼーション",
  "宿泊",
  "パワースポット"
];


// authorTypeが省略された場合は従来どおり"admin"として扱う(既存のadmin-post.html
// からの呼び出しは常に省略するため、挙動は現在と完全に同じ)。AIテスト投稿の
// ためだけに"ai"も明示的に指定できるようにするが、値はこの2つだけに限定する。
const ALLOWED_AUTHOR_TYPES = [
  "admin",
  "ai"
];

// 店舗投稿の安全化＋運営店舗属性 共通化｜api/edit-ad.js・app.js(shop側)と
// 同じ許容値。この3種類以外の値はvalidatePostFields()で除外する。
const ALLOWED_PAYMENT_METHOD_VALUES = [
  "cash",
  "card",
  "qr"
];

// 形態タグ(businessFormCodes)｜有料店舗(store-profile.jsの
// STORE_BUSINESS_FORM_CODES)と同じ4種。無料掲載でも同じフィールド名・
// 同じ値で保存する。
const ALLOWED_BUSINESS_FORM_VALUES = [
  "mobile_vendor",
  "event_booth",
  "visiting_service",
  "street_spot"
];

// 運営管理型・常設店舗広告(isPermanentAd:true)専用のauthorType識別値。
// 既存の"admin"/"ai"とは異なる値にすることで、🔥(admin+admin)・
// ⚡(admin+ai)のいずれの選定条件にも一致させない(postTypeを未設定のまま
// にする設計と合わせて、既存の選定ロジックを一切変更せずに除外できる)。
const PERMANENT_AD_AUTHOR_TYPE =
  "shopAd";

// aiSourcesコレクションのsourceType(ai-sources.htmlのALLOWED_SOURCE_TYPESと
// 同一の6値)をそのまま再利用する。新しい分類値は作らない。
const ALLOWED_SOURCE_TYPES = [
  "行政",
  "観光施設",
  "イベント",
  "交通",
  "防災・気象",
  "その他"
];


const FIELD_MAX_LENGTHS = {
  title: 50,
  content: 300,
  address: 120,
  websiteUrl: 300,
  area: 80,
  sourceId: 128,
  sourceArticleUrl: 300,

  // 店舗投稿の安全化＋運営店舗属性 共通化｜post.html(一般の店舗投稿)の
  // shopName入力(maxlength="60")と同じ上限に揃える。
  shopName: 60
};


// Ver1.8 Phase2 STEP7-D｜sourceId/sourceArticleUrlはクライアント(ai-editor.html
// 経由)から届く値であり、投稿本体とは無関係な付随的な重複防止用の識別情報に
// すぎない。そのため、想定外の値が来た場合は投稿全体を失敗させず「元記事と
// 紐付けない(空文字として扱う)」という安全側にフォールバックする。
// aiSourcesのdocumentIdは常に英数字・ハイフン・アンダースコアのみのため、
// それ以外の文字が混入した値はFirestoreドキュメントパスとして使わない。
function sanitizeOptionalSourceId(
  rawValue
) {
  const value =
    String(
      rawValue || ""
    )
      .trim();

  if (value === "") {
    return "";
  }

  if (
    value.length >
    FIELD_MAX_LENGTHS.sourceId
  ) {
    return "";
  }

  if (
    !/^[A-Za-z0-9_-]+$/.test(
      value
    )
  ) {
    return "";
  }

  return value;
}


function sanitizeOptionalSourceArticleUrl(
  rawValue
) {
  const value =
    String(
      rawValue || ""
    )
      .trim();

  if (value === "") {
    return "";
  }

  if (
    value.length >
    FIELD_MAX_LENGTHS.sourceArticleUrl
  ) {
    return "";
  }

  if (
    !/^https?:\/\//.test(
      value
    )
  ) {
    return "";
  }

  return value;
}


const MAX_IMAGE_COUNT = 5;

const MAX_EXPIRES_AT_DAYS = 90;


// Ver1.8 Phase2 STEP7-D｜以下3つは api/admin-source-collect.js の同名関数・
// 定数と挙動を完全一致させるための複製(このファイルからはimportしない、
// 既存の各api/*.jsファイルがgetFirebaseAdminApp()等を個別に複製している
// 方針に合わせる)。aiCollectedArticlesのdocumentId計算式
// (sourceId + "_" + computeNormalizedUrlHash(normalizeArticleUrl(url)))
// が食い違うと、存在するはずの元記事を取り違えてしまうため、変更する際は
// 両ファイルを必ず同時に確認すること。
const TRACKING_QUERY_PARAM_NAMES = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content"
];


function normalizeArticleUrl(
  rawUrl
) {
  const originalUrl =
    String(
      rawUrl || ""
    )
      .trim();

  let parsedUrl;

  try {
    parsedUrl =
      new URL(
        originalUrl
      );
  } catch (error) {
    return originalUrl;
  }

  parsedUrl.hostname =
    parsedUrl.hostname.toLowerCase();

  parsedUrl.hash =
    "";

  TRACKING_QUERY_PARAM_NAMES.forEach(
    function(paramName) {
      parsedUrl.searchParams.delete(
        paramName
      );
    }
  );

  let pathname =
    parsedUrl.pathname;

  if (
    pathname.length > 1 &&
    pathname.endsWith("/")
  ) {
    pathname =
      pathname.slice(
        0,
        -1
      );
  }

  parsedUrl.pathname =
    pathname;

  return parsedUrl.toString();
}


function computeNormalizedUrlHash(
  normalizedUrl
) {
  return createHash("sha256")
    .update(
      normalizedUrl,
      "utf8"
    )
    .digest("hex");
}


const AI_COLLECTED_ARTICLES_COLLECTION =
  "aiCollectedArticles";

const PROCESSING_STATUS_DISCOVERED =
  "DISCOVERED";

const PROCESSING_STATUS_PROCESSING =
  "PROCESSING";

const PROCESSING_STATUS_DONE =
  "DONE";


// 元記事(aiCollectedArticles)を「人間が確認のうえ公開済み」としてマークする。
// submissionsへの新規作成が成功した後にだけ呼び出すこと(呼び出し側で保証)。
// このマーク処理自体が失敗しても、既に成功している投稿処理には一切影響
// させない(呼び出し側でtry/catchすること)。
//
// 安全のための分岐：
// ・ドキュメントが存在しない(RSS由来でない通常のadmin投稿、または該当記事が
// 　まだ収集されていない場合) → 何もしない
// ・processingStatusがDISCOVERED/PROCESSING以外(既にDONE/ERROR/SKIPPED) →
// 　上書きしない(自動投稿側の処理結果や、既存のマーク済み状態を壊さない)
async function markCollectedArticleAsManuallyPublished(
  database,
  sourceId,
  sourceArticleUrl,
  submissionId
) {
  const normalizedUrl =
    normalizeArticleUrl(
      sourceArticleUrl
    );

  const normalizedUrlHash =
    computeNormalizedUrlHash(
      normalizedUrl
    );

  const articleDocumentId =
    sourceId +
    "_" +
    normalizedUrlHash;

  const articleRef =
    database
      .collection(
        AI_COLLECTED_ARTICLES_COLLECTION
      )
      .doc(
        articleDocumentId
      );

  await database.runTransaction(
    async function(transaction) {
      const snapshot =
        await transaction.get(
          articleRef
        );

      if (!snapshot.exists) {
        return;
      }

      const data =
        snapshot.data() ||
        {};

      if (
        data.processingStatus !== PROCESSING_STATUS_DISCOVERED &&
        data.processingStatus !== PROCESSING_STATUS_PROCESSING
      ) {
        return;
      }

      transaction.update(
        articleRef,
        {
          processingStatus:
            PROCESSING_STATUS_DONE,

          processingError:
            "",

          postedSubmissionId:
            submissionId,

          postedVia:
            "manual"
        }
      );
    }
  );
}


function validatePostFields(
  requestBody
) {
  const title =
    String(
      requestBody.title || ""
    )
      .trim();

  if (title === "") {
    throw new Error(
      "情報タイトルを入力してください。"
    );
  }

  if (
    title.length >
    FIELD_MAX_LENGTHS.title
  ) {
    throw new Error(
      "情報タイトルが長すぎます。"
    );
  }

  const category =
    String(
      requestBody.category || ""
    )
      .trim();

  if (
    !ALLOWED_CATEGORIES.includes(
      category
    )
  ) {
    throw new Error(
      "カテゴリーを選択してください。"
    );
  }

  const content =
    String(
      requestBody.content || ""
    )
      .trim();

  if (content === "") {
    throw new Error(
      "内容を入力してください。"
    );
  }

  if (
    content.length >
    FIELD_MAX_LENGTHS.content
  ) {
    throw new Error(
      "内容が長すぎます。"
    );
  }

  const address =
    String(
      requestBody.address || ""
    )
      .trim();

  if (
    address.length >
    FIELD_MAX_LENGTHS.address
  ) {
    throw new Error(
      "住所・場所が長すぎます。"
    );
  }

  const websiteUrl =
    String(
      requestBody.websiteUrl || ""
    )
      .trim();

  if (
    websiteUrl.length >
    FIELD_MAX_LENGTHS.websiteUrl
  ) {
    throw new Error(
      "情報元ページのアドレスが長すぎます。"
    );
  }

  if (
    websiteUrl !== "" &&
    !/^https?:\/\//.test(
      websiteUrl
    )
  ) {
    throw new Error(
      "ページのアドレスは「https://」または「http://」から始まる形で貼り付けてください。"
    );
  }

  const area =
    String(
      requestBody.area || ""
    )
      .trim();

  if (
    area.length >
    FIELD_MAX_LENGTHS.area
  ) {
    throw new Error(
      "対象地域が長すぎます。"
    );
  }

  let latitude = null;

  if (
    requestBody.latitude !== null &&
    requestBody.latitude !== undefined &&
    requestBody.latitude !== ""
  ) {
    const parsedLatitude =
      Number(
        requestBody.latitude
      );

    if (
      !Number.isFinite(
        parsedLatitude
      ) ||
      parsedLatitude < -90 ||
      parsedLatitude > 90
    ) {
      throw new Error(
        "緯度の値が正しくありません。"
      );
    }

    latitude = parsedLatitude;
  }

  let longitude = null;

  if (
    requestBody.longitude !== null &&
    requestBody.longitude !== undefined &&
    requestBody.longitude !== ""
  ) {
    const parsedLongitude =
      Number(
        requestBody.longitude
      );

    if (
      !Number.isFinite(
        parsedLongitude
      ) ||
      parsedLongitude < -180 ||
      parsedLongitude > 180
    ) {
      throw new Error(
        "経度の値が正しくありません。"
      );
    }

    longitude = parsedLongitude;
  }

  const imageUrls =
    Array.isArray(
      requestBody.imageUrls
    )
      ? requestBody.imageUrls
      : [];

  if (
    imageUrls.length >
    MAX_IMAGE_COUNT
  ) {
    throw new Error(
      "写真は最大5枚までです。"
    );
  }

  imageUrls.forEach(
    function(imageUrl) {
      if (
        typeof imageUrl !== "string" ||
        !imageUrl.startsWith(
          "https://"
        )
      ) {
        throw new Error(
          "写真のアドレスが正しくありません。"
        );
      }
    }
  );

  // 運営管理型・常設店舗広告(isPermanentAd:true)は、90日上限の自動終了日時
  // 指定を持たない(運営が任意のタイミングで手動終了する)ため、この場合だけ
  // 掲載終了日時の必須チェック・90日上限チェックを丸ごとスキップする。
  // isPermanentAdが指定されない(false/未指定)既存の通常運営投稿の挙動は
  // 一切変更しない。
  const isPermanentAd =
    requestBody.isPermanentAd === true;

  let expiresAtDate = null;

  if (!isPermanentAd) {
    const expiresAtRawValue =
      requestBody.expiresAt;

    if (
      !expiresAtRawValue ||
      typeof expiresAtRawValue !== "string"
    ) {
      throw new Error(
        "掲載終了日時を指定してください。"
      );
    }

    expiresAtDate =
      new Date(
        expiresAtRawValue
      );

    if (
      Number.isNaN(
        expiresAtDate.getTime()
      )
    ) {
      throw new Error(
        "掲載終了日時を正しく指定してください。"
      );
    }

    const nowMilliseconds =
      Date.now();

    if (
      expiresAtDate.getTime() <=
      nowMilliseconds
    ) {
      throw new Error(
        "掲載終了日時は現在より未来の日時を指定してください。"
      );
    }

    const maxExpiresAtMilliseconds =
      nowMilliseconds +
      MAX_EXPIRES_AT_DAYS *
        24 *
        60 *
        60 *
        1000;

    if (
      expiresAtDate.getTime() >
      maxExpiresAtMilliseconds
    ) {
      throw new Error(
        "掲載終了日時は90日以内で指定してください。"
      );
    }
  }

  // 運営管理型・常設店舗広告(isPermanentAd:true)は、店舗カード本文の
  // 見出しに実際の店舗名を表示する必要があるため、この場合だけshopNameを
  // 必須にする。通常のお知らせ投稿(isPermanentAdがfalse/未指定)は、従来
  // どおり発信元表示に固定の「マチナウ運営」を使うため、ここでは検証しない
  // (isPermanentAdが指定されない既存の通常運営投稿の挙動は一切変更しない)。
  let shopName = "";

  if (isPermanentAd) {
    shopName =
      String(
        requestBody.shopName || ""
      )
        .trim();

    if (shopName === "") {
      throw new Error(
        "常設店舗広告では店舗名を入力してください。"
      );
    }

    if (
      shopName.length >
      FIELD_MAX_LENGTHS.shopName
    ) {
      throw new Error(
        "店舗名が長すぎます。"
      );
    }
  }

  // 常設店舗広告のauthorTypeはクライアント入力に依存させず、サーバー側で
  // 固定値(PERMANENT_AD_AUTHOR_TYPE)にする(ALLOWED_AUTHOR_TYPESのチェックも
  // 経由しない、既存の"admin"/"ai"とは独立した専用の識別値のため)。
  const authorTypeRaw =
    String(
      requestBody.authorType || ""
    )
      .trim();

  const authorType =
    isPermanentAd
      ? PERMANENT_AD_AUTHOR_TYPE
      : authorTypeRaw === ""
        ? "admin"
        : authorTypeRaw;

  if (
    !isPermanentAd &&
    !ALLOWED_AUTHOR_TYPES.includes(
      authorType
    )
  ) {
    throw new Error(
      "authorTypeの値が正しくありません。"
    );
  }

  const sourceType =
    String(
      requestBody.sourceType || ""
    )
      .trim();

  if (
    sourceType !== "" &&
    !ALLOWED_SOURCE_TYPES.includes(
      sourceType
    )
  ) {
    throw new Error(
      "sourceTypeの値が正しくありません。"
    );
  }

  // 店舗投稿の安全化＋運営店舗属性 共通化｜post.html(一般の店舗投稿)の
  // takeout/paymentMethodsと完全に同じ保存形式にする。値はoptionalで、
  // 未指定/不正値でも例外にせず安全側(false/空配列)へフォールドする
  // (既存のadmin投稿・isPermanentAd投稿にこれらのフィールドが無くても
  // 壊れないようにするため)。
  const takeout =
    requestBody.takeout === true;

  const paymentMethods =
    Array.isArray(
      requestBody.paymentMethods
    )
      ? requestBody.paymentMethods.filter(
          function(value) {
            return ALLOWED_PAYMENT_METHOD_VALUES.includes(
              value
            );
          }
        )
      : [];

  const businessFormCodes =
    Array.isArray(
      requestBody.businessFormCodes
    )
      ? requestBody.businessFormCodes.filter(
          function(value) {
            return ALLOWED_BUSINESS_FORM_VALUES.includes(
              value
            );
          }
        )
      : [];

  // STEP 40-A｜営業時間・定休日は常設店舗広告のときだけ解析・保存する(通常の運営投稿では読まない)。
  const permanentAdHours =
    isPermanentAd
      ? readPermanentAdHours(requestBody)
      : null;

  return {
    title: title,
    category: category,
    content: content,
    address: address,
    websiteUrl: websiteUrl,
    area: area,
    latitude: latitude,
    longitude: longitude,
    imageUrls: imageUrls,
    expiresAtDate: expiresAtDate,
    isPermanentAd: isPermanentAd,
    permanentAdHours: permanentAdHours,
    shopName: shopName,
    authorType: authorType,
    sourceType: sourceType,
    takeout: takeout,
    paymentMethods: paymentMethods,
    businessFormCodes: businessFormCodes,
    sourceId:
      sanitizeOptionalSourceId(
        requestBody.sourceId
      ),
    sourceArticleUrl:
      sanitizeOptionalSourceArticleUrl(
        requestBody.sourceArticleUrl
      )
  };
}


export default async function handler(
  request,
  response
) {
  response.setHeader(
    "Cache-Control",
    "no-store"
  );

  if (
    request.method !== "POST"
  ) {
    response.setHeader(
      "Allow",
      "POST"
    );

    return response.status(405).json({
      success: false,
      message:
        "POSTのみ利用できます。"
    });
  }

  // 運営投稿担当(Editor)権限 Phase1｜このFunction内で認可ロジックを複製
  // せず、api/moderate-submission.jsのrequireAdminOrEditor()をそのまま
  // 再利用する(edit-ad.jsが既に同ファイルから関数をimportしている
  // 既存の実例と同じ方法。新しいVercel Functionは追加していない)。
  // 代表(Admin)・Editorのどちらも地域情報の新規投稿が可能。
  const authResult =
    await requireAdminOrEditor(
      request
    );

  if (!authResult.ok) {
    return response.status(authResult.status).json({
      success: false,
      message:
        authResult.message
    });
  }

  try {
    const requestBody =
      readRequestBody(
        request
      );

    let postFields;

    try {
      postFields =
        validatePostFields(
          requestBody
        );
    } catch (validationError) {
      return response.status(400).json({
        success: false,
        message:
          validationError.message
      });
    }

    // 運営投稿担当(Editor)権限 Phase1｜常設店舗広告(isPermanentAd:true)は
    // 自動終了日時を持たず、店舗と結んだ特別な広告契約に関わる性質のため、
    // Editorには許可せず代表(Admin)専用のまま維持する(仕様書に明示は
    // 無いが、最小権限の原則を優先した判断)。通常の地域情報(期限あり)は
    // 従来通りEditorも投稿可能。
    if (
      postFields.isPermanentAd &&
      authResult.actor.type !== "admin"
    ) {
      return response.status(403).json({
        success: false,
        message:
          "常設店舗広告の投稿は管理者のみ利用できます。"
      });
    }

    const database =
      authResult.database;

    const submissionData = {
      // 運営管理型・常設店舗広告(isPermanentAd:true)は実際の店舗名を、
      // それ以外の通常お知らせ投稿は従来どおり固定の発信元表示を保存する。
      shopName:
        postFields.isPermanentAd
          ? postFields.shopName
          : "マチナウ運営",

      title:
        postFields.title,

      category:
        postFields.category,

      content:
        postFields.content,

      address:
        postFields.address,

      latitude:
        postFields.latitude,

      longitude:
        postFields.longitude,

      imageUrls:
        postFields.imageUrls,

      websiteUrl:
        postFields.websiteUrl,

      area:
        postFields.area,

      status:
        "approved",

      authorType:
        postFields.authorType,

      // 店舗投稿の安全化＋運営店舗属性 共通化｜一般の店舗投稿(post.html)と
      // 完全に同じフィールド名・保存形式。
      takeout:
        postFields.takeout,

      paymentMethods:
        postFields.paymentMethods,

      businessFormCodes:
        postFields.businessFormCodes,

      sourceLabel:
        "マチナウ運営より",

      // 運営投稿担当(Editor)権限 Phase1｜内部用の作成者記録(公開画面には
      // 一切表示しない)。api/admin-submission-update.jsが、Editorは
      // 自分が作成した投稿だけ編集できる、という判定にこの値を使う。
      operatorUid:
        authResult.actor.uid,

      operatorEmail:
        authResult.actor.email,

      operatorRole:
        authResult.actor.type,

      createdAt:
        FieldValue.serverTimestamp(),

      updatedAt:
        FieldValue.serverTimestamp()
    };

    // sourceTypeが指定されなかった通常の運営投稿では、このフィールド自体を
    // 書き込まない(既存投稿と同じデータ形を維持し、後方互換性を最大化する)。
    if (postFields.sourceType !== "") {
      submissionData.sourceType =
        postFields.sourceType;
    }

    if (postFields.isPermanentAd) {
      // 常設店舗広告：postTypeは設定しない(未設定のまま=読み取り時に"shop"
      // 扱いとなり、店舗一覧・✨の一般枠には表示され、🔥・⚡・✨の
      // official_today枠(いずれもpostType==="admin"が条件)には一致しない)。
      // expiresAtも保存しない(Firestoreの不等号クエリの仕様により、
      // フィールド自体が無い文書は対象外となるため、既存の期限管理クエリや
      // api/expire.jsの自動終了クエリの対象に一切含まれない)。
      submissionData.isPermanentAd =
        true;

      // STEP 40-A｜営業時間(既存の businessStartTime / businessEndTime を再利用)・定休日・不定休。
      submissionData.businessStartTime =
        postFields.permanentAdHours.businessStartTime;
      submissionData.businessEndTime =
        postFields.permanentAdHours.businessEndTime;
      submissionData.closedDays =
        postFields.permanentAdHours.closedDays;
      submissionData.irregularClosed =
        postFields.permanentAdHours.irregularClosed;
      // 16項目⑥｜電話番号(任意)。
      submissionData.permanentAdPhone =
        postFields.permanentAdHours.permanentAdPhone;
    } else {
      submissionData.postType =
        "admin";

      submissionData.expiresAt =
        Timestamp.fromDate(
          postFields.expiresAtDate
        );
    }

    const documentReference =
      await database
        .collection(
          "submissions"
        )
        .add(
          submissionData
        );

    // Ver1.8 Phase2 STEP7-D｜submissionsへの公開保存が成功した後にだけ実行する
    // (公開保存より前に元記事をDONE化してはいけない)。sourceId/sourceArticleUrl
    // が両方とも空文字の場合(通常のadmin投稿、またはRSS由来でない投稿)は
    // 呼び出さない。このマーク処理自体が失敗しても、投稿は既に成功している
    // ため、代表への応答には一切影響させない(エラーはログにのみ残す)。
    if (
      postFields.sourceId !== "" &&
      postFields.sourceArticleUrl !== ""
    ) {
      try {
        await markCollectedArticleAsManuallyPublished(
          database,
          postFields.sourceId,
          postFields.sourceArticleUrl,
          documentReference.id
        );
      } catch (markError) {
        console.error(
          "元記事の公開済みマークに失敗しました：",
          markError
        );
      }
    }

    return response.status(200).json({
      success: true,
      message:
        "地域情報を公開しました。",
      documentId:
        documentReference.id
    });
  } catch (error) {
    console.error(
      "地域情報の投稿エラー：",
      error
    );

    return response.status(500).json({
      success: false,
      message:
        "投稿の保存に失敗しました。時間をおいて、もう一度お試しください。"
    });
  }
}
