import {
  FieldValue,
  Timestamp
} from "firebase-admin/firestore";

import {
  requireAdminOrEditor
} from "./moderate-submission.js";

// STEP 40-A｜常設店舗広告の営業時間・定休日(api/admin-post.jsと同じ解析処理)。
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


const FIELD_MAX_LENGTHS = {
  title: 50,
  content: 300,
  address: 120,
  websiteUrl: 300,
  area: 80,

  // 店舗投稿の安全化＋運営店舗属性 共通化｜api/admin-post.jsのshopName上限
  // (post.html(一般の店舗投稿)のshopName入力maxlength="60"と同じ)と揃える。
  shopName: 60
};


// 店舗投稿の安全化＋運営店舗属性 共通化｜api/admin-post.js・api/edit-ad.js・
// app.js(shop側)と同じ許容値。この3種類以外の値は除外する。
const ALLOWED_PAYMENT_METHOD_VALUES = [
  "cash",
  "card",
  "qr"
];

// 形態タグ(businessFormCodes)｜有料店舗と同じ4種。
const ALLOWED_BUSINESS_FORM_VALUES = [
  "mobile_vendor",
  "event_booth",
  "visiting_service",
  "street_spot"
];


const MAX_IMAGE_COUNT = 5;

const MAX_EXPIRES_AT_DAYS = 90;


// isExistingPermanentAdは、編集対象のドキュメントが既にisPermanentAd:true
// である場合にのみtrueを渡す(リクエストボディ側からこの値を切り替えることは
// できない設計。通常投稿↔常設広告のトグル機能は今回の実装範囲外)。
function validatePostFields(
  requestBody,
  isExistingPermanentAd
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

  // Ver1.8 Phase2 STEP7-G2A｜api/admin-post.jsのarea仕様と揃える
  // (文字列化・trimのみ、長さ制限のみで形式は問わない、空文字も許可)。
  // 新しい地域辞書・正規化ルールは作らない。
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

  // 常設店舗広告(isExistingPermanentAd:true)はexpiresAtを持たないため、
  // このブロック自体を丸ごとスキップする(通常のadmin投稿の編集挙動は
  // 一切変更しない)。
  let expiresAtDate = null;

  if (!isExistingPermanentAd) {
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

  // 常設店舗広告(isExistingPermanentAd:true)の編集時だけ、店舗名の入力を
  // 検証・保存対象にする。isExistingPermanentAdは呼び出し元がFirestoreの
  // 既存ドキュメント自身の値から判定した結果であり、リクエストボディの
  // 値では左右されない(このファイル冒頭のコメント参照)。通常のadmin投稿の
  // 編集ではshopNameを検証せず、保存対象にも含めない(挙動は変更しない)。
  let shopName = "";

  if (isExistingPermanentAd) {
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

  // 店舗投稿の安全化＋運営店舗属性 共通化｜api/admin-post.jsのvalidatePostFields()
  // と同じ解析ロジック(このファイルはvalidatePostFields()を共有せず独自に
  // 持っているため、両方に同じ処理を追加する)。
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

  // STEP 40-A｜営業時間・定休日は、既存ドキュメントが常設店舗広告のときだけ解析する。
  const permanentAdHours =
    isExistingPermanentAd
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
    shopName: shopName,
    takeout: takeout,
    paymentMethods: paymentMethods,
    businessFormCodes: businessFormCodes,
    permanentAdHours: permanentAdHours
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

  // 運営投稿担当(Editor)権限 Phase1｜api/moderate-submission.jsの
  // requireAdminOrEditor()を再利用する(edit-ad.jsの既存実例と同じ方法)。
  // 誰が編集できるか(Editorは自分が作成した投稿だけ)は、この先で
  // currentData.operatorUidと突き合わせて別途判定する。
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

    const documentId =
      typeof requestBody.documentId === "string"
        ? requestBody.documentId.trim()
        : "";

    if (documentId === "") {
      return response.status(400).json({
        success: false,
        message:
          "documentIdを指定してください。"
      });
    }

    const database =
      authResult.database;

    const documentReference =
      database
        .collection(
          "submissions"
        )
        .doc(
          documentId
        );

    const documentSnapshot =
      await documentReference.get();

    if (
      !documentSnapshot.exists
    ) {
      return response.status(404).json({
        success: false,
        message:
          "対象の投稿が見つかりませんでした。"
      });
    }

    const currentData =
      documentSnapshot.data() ||
      {};

    // 常設店舗広告(isPermanentAd:true)はpostTypeを設定しない設計のため、
    // 通常のpostType==="admin"チェックに加えてこちらも許可する。
    const isExistingPermanentAd =
      currentData.isPermanentAd === true;

    if (
      currentData.postType !== "admin" &&
      !isExistingPermanentAd
    ) {
      return response.status(403).json({
        success: false,
        message:
          "この投稿は編集できません。"
      });
    }

    // 運営投稿担当(Editor)権限 Phase1｜常設店舗広告は代表(Admin)専用の
    // まま(api/admin-post.jsの作成時制限と揃える)。通常の地域情報は、
    // Editorであれば「自分が作成したものだけ」編集を許可する
    // (currentData.operatorUidは作成時にapi/admin-post.jsが記録する
    // 内部用フィールド。これより前に作成された既存投稿にはこの値が
    // 無いため、Editorはそれらを編集できない=安全側のデフォルト拒否)。
    if (
      authResult.actor.type !== "admin"
    ) {
      if (isExistingPermanentAd) {
        return response.status(403).json({
          success: false,
          message:
            "常設店舗広告の編集は管理者のみ利用できます。"
        });
      }

      if (
        currentData.operatorUid !==
        authResult.actor.uid
      ) {
        return response.status(403).json({
          success: false,
          message:
            "この投稿はご自身が作成したものではないため編集できません。"
        });
      }
    }

    let postFields;

    try {
      postFields =
        validatePostFields(
          requestBody,
          isExistingPermanentAd
        );
    } catch (validationError) {
      return response.status(400).json({
        success: false,
        message:
          validationError.message
      });
    }

    const updateData = {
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

      takeout:
        postFields.takeout,

      paymentMethods:
        postFields.paymentMethods,

      businessFormCodes:
        postFields.businessFormCodes,

      updatedAt:
        FieldValue.serverTimestamp()
    };

    if (!isExistingPermanentAd) {
      updateData.expiresAt =
        Timestamp.fromDate(
          postFields.expiresAtDate
        );
    }

    // shopNameは、Firestoreの既存ドキュメント自身がisPermanentAd:trueで
    // あるとサーバー側で確認できた場合だけ更新対象にする(リクエストボディの
    // 値では判断しない)。通常のadmin投稿の編集ではshopNameフィールド自体を
    // updateDataに含めないため、従来どおり一切変更されない。
    if (isExistingPermanentAd) {
      updateData.shopName =
        postFields.shopName;

      // STEP 40-A｜営業時間・定休日も、既存ドキュメントが常設店舗広告のときだけ更新する
      // (通常の運営投稿の編集ではこれらのフィールドを一切書かない)。
      updateData.businessStartTime =
        postFields.permanentAdHours.businessStartTime;
      updateData.businessEndTime =
        postFields.permanentAdHours.businessEndTime;
      updateData.closedDays =
        postFields.permanentAdHours.closedDays;
      updateData.irregularClosed =
        postFields.permanentAdHours.irregularClosed;
      // 16項目⑥｜電話番号(任意)。
      updateData.permanentAdPhone =
        postFields.permanentAdHours.permanentAdPhone;
    }

    await documentReference.update(
      updateData
    );

    return response.status(200).json({
      success: true,
      message:
        "運営情報を更新しました。"
    });
  } catch (error) {
    console.error(
      "運営情報の更新エラー：",
      error
    );

    return response.status(500).json({
      success: false,
      message:
        "投稿内容の更新に失敗しました。時間をおいて、もう一度お試しください。"
    });
  }
}
