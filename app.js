let shops = [];

// 初回の掲載データが届くまでは true にしない。読み込み中の描画で
// 「ありません」と断定しないために使う(2026-11-17 初回訪問者調査の指摘)。
let shopListingsLoaded = false;

let userLatitude = null;
let userLongitude = null;
let userAreaName = null;
// 現在地の地域階層(都道府県・市区町村)。住所なし店舗を「現在地の街が活動エリアと
// 同じなら近く一覧に出す」判定に使う。applyUserLocation の階層解決で入る。
let currentUserLocationHierarchy = null;
let selectedCategory = "すべて";
// 2026-11-21追加｜形態タグ(軸2)の絞り込み。カテゴリーとは別の軸で、同時に有効なのは
// カテゴリーか形態のどちらか1つだけ(チップを押した方に切り替わる)。
let selectedBusinessForm = null;

// TOP店舗カード(最大6件・横スクロール)か、見つける全件表示(1列リッチカード)かを
// 切り替えるフラグ。selectCategory()等では変更しない(切替はもっと見る/
// bottom-navigation「見つける」/「ホーム」からのみ)。
let isShowingAllShopCards = false;

// 地域から探す｜選択中の市区町村(詳細はisShopInSelectedShopRegion()付近)。
let selectedShopRegion = null;

// 多言語化 Phase B｜renderShops()が直近に実際へ描画した店舗IDの一覧
// (見えている店舗だけを翻訳対象にするため)。
let lastRenderedShopCardIds = [];

// Phase 2D STEP 4A｜一覧カード専用の正式店舗(詳細はrenderShops()直前の説明)。
// APIから取得できた正式店舗(生データ)と、一覧から外す無料掲載ID。失敗時は必ず空。
let storeProfileListStores = [];
let storeProfileSuppressedListingIds = new Set();
// STEP 42-G｜引き継ぎ済み(有効な紐付けあり)の運営掲載ID。詳細の「このお店の方へ」の入口を出さないためだけに使う。
let storeProfileClaimedListingIds = new Set();
// STEP 47-B ③｜店主の退会で非公開にした運営掲載ID(お気に入り表示でも出さない)。
let storeProfileWithdrawnListingIds = new Set();
// STEP 43-N C案｜店舗の新規登録・引き継ぎが一般に開いているか(publicStoreProfiles の listingClaimOpen)。
// 取得できない・値が無い時は開いていない扱い(入口を出さない)。
let storeListingClaimOpen = false;
let storeProfileListFetchSequence = 0;
// 無料掲載が一度でも一覧に表示されたか(読み込み中の表示を正式店舗の到着で上書きしないため)。
let hasAppliedSubmissionsForStoreProfiles = false;
// STEP 48｜正式店舗の取得が一度でも終わったか(成功・失敗どちらも)。共有リンク(?shop=)の店舗を、
// 一覧と同じ条件(引き継ぎで外した無料掲載を出さない)で開くために待つ。
let storeProfileListFetchSettled = false;

// 2026-11-07 G案｜店主の店舗カードの紹介文の自動翻訳の状態(処理は requestStoreProfileTranslationsIfNeeded)。
// サーバー(storeProfileTranslationGet)は en / zh-TW / ko に対応する。2026-12-21まで画面が en だけを
// 頼んでいたため、繁體中文の訳が生成されず店舗ページでも日本語のままだった。
const STORE_PROFILE_TRANSLATION_LANGUAGES =
  ["en", "zh-TW", "ko"];

const STORE_PROFILE_TRANSLATION_MAX_STORES_PER_REQUEST =
  10;

// 生成中・後回し(pending)の店舗を頼み直すまでの待ち時間(サーバーの連打制限5秒より長く)と回数。
const STORE_PROFILE_TRANSLATION_RETRY_DELAY_MS =
  6000;

const STORE_PROFILE_TRANSLATION_MAX_RETRIES =
  3;

// 取得した訳。{ "sp_...": { en: { source: 訳した時の原文, description: 訳 } } }
const storeProfileDescriptionTranslations =
  {};

// 取得したメニューの訳。{ "sp_...": { en: [{ sourceName, sourceDescription, name, description }] } }
// 紹介文と同じ要求(storeProfileTranslationGet)で届く。モーダルのメニュー併記にだけ使う。
const storeMenuTranslations =
  {};

// 取得したストーリー・営業時間注記の訳(2026-12-21追加)。紹介文と同じ要求で届く。
// { "sp_...": { en: { source: 訳した時の原文, text: 訳 } } }
const storeStoryTranslations =
  {};

const storeHoursNoteTranslations =
  {};

// 頼んだ店舗("language:sp_...")。同じ店舗を何度も頼まない。
const storeProfileTranslationRequestedKeys =
  new Set();

// 頼み直した回数("language:sp_..." → 回数)。
const storeProfileTranslationRetryCounts =
  new Map();

let storeProfileTranslationInFlight =
  false;

// 2026-12-21 外部レビュー指摘｜英語・繁體中文のカードで紹介文の訳が届くまで
// 原文(日本語)が一瞬見えるのを防ぐため、訳が無い間は「読み込んでいます…」を出す。
// 翻訳取得に失敗した店舗("language:firestoreId")はここに入れ、原文表示に戻す
// (Loadingのまま止まらないようにする)。
const shopDescriptionTranslationFailedKeys =
  new Set();

// 頼み直しを一度した店舗(失敗が続いても繰り返し頼まない)。
const shopDescriptionTranslationRetriedKeys =
  new Set();


// ---- Ver1.7｜多言語化の器(固定UI文言専用) ----
// ここで扱うのは画面の固定UI文言(見出し・ボタン・カテゴリー表示ラベル等)だけ。
// category / area / sourceType / postType / authorType / selectedCategory と
// いった内部判定用の値、およびFirestore由来の投稿本文(title/content/
// shopName等)には一切触れない。翻訳データそのものはtranslations.js
// (MACHINAU_TRANSLATIONS / MACHINAU_SUPPORTED_LANGUAGES / MACHINAU_DEFAULT_LANGUAGE /
// getMachinauTranslation())側に定義されており、app.jsより先に読み込まれる。

const MACHINAU_LANGUAGE_STORAGE_KEY = "machinauLanguage";

// localStorageの値が未保存・不正・利用不可な場合は必ずMACHINAU_DEFAULT_LANGUAGEへ
// フォールバックする(空表示・エラーを避ける)。
function getCurrentMachinauLanguage() {
  if (typeof resolveMachinauLanguage === "function") {
    return resolveMachinauLanguage();
  }
  return MACHINAU_DEFAULT_LANGUAGE;
}

// 2026-12-21 外部レビュー指摘｜見出し等へ埋め込む地名を表示言語に合わせる。
// 正式名(台帳キー・URL・完全一致解決用)は変えず、表示の時だけ変換する。
// 変換表は japan-place-names-i18n.js(読み込めない環境では日本語のまま)。
function formatPlaceNameForCurrentLanguage(name, prefectureName) {
  if (typeof formatMachinauPlaceNameForLanguage !== "function") {
    return name;
  }
  return formatMachinauPlaceNameForLanguage(
    name,
    getCurrentMachinauLanguage(),
    prefectureName
  );
}

function saveMachinauLanguage(language) {
  try {
    localStorage.setItem(MACHINAU_LANGUAGE_STORAGE_KEY, language);
  } catch (error) {
    // localStorageが使えない環境でも、表示切替自体は継続する。
  }
}

// #locationButton・#locationHeadingはgetLocation()(本体は変更しない)が
// GPS成功時に文言を直接書き換えるため、data-i18n属性の一括置換だけでは
// 正しい状態を追従できない。userLatitudeの有無で現在の状態を判定し、
// ここでだけ個別に文言を決める(getLocation()本体には一切触れない)。
// 現在地ファーストUX STEP2｜取得後は見出しも切り替えるため、対象へ
// #locationHeadingを追加した(#locationMessageはgetLocation()が
// sorting→successの遷移メッセージを自分で管理しているため対象外のまま)。
function updateLocationButtonLanguage(language) {
  const locationButton = document.getElementById("locationButton");
  const locationHeading = document.getElementById("locationHeading");

  const isLocationAcquired =
    userLatitude !== null;

  if (locationButton) {
    const buttonTranslationKey =
      isLocationAcquired
        ? "location_button_update"
        : "location_button_get";

    const translatedButtonText =
      getMachinauTranslation(buttonTranslationKey, language);

    if (translatedButtonText) {
      locationButton.textContent = translatedButtonText;
    }
  }

  if (locationHeading) {
    const headingTranslationKey =
      isLocationAcquired
        ? "location_heading_after"
        : "location_heading";

    const translatedHeadingText =
      getMachinauTranslation(headingTranslationKey, language);

    if (translatedHeadingText) {
      locationHeading.textContent = translatedHeadingText;
    }
  }
}

// 広告枠のエリア名｜広告枠は「広域エリアごとに3枠」が商品の形(2026-11-19
// 代表決定・世界規模)。エリアは行政レベル1(日本は都道府県、海外は州・省
// など)で、無い国では国名を使う。見る人の現在地のエリアが分かる場合は、
// 募集文面のエリア名をそのエリアに差し替える。分からない時と沖縄県の時は、
// 既定文言(沖縄県)のまま。言語切替時は applyMachinauLanguage() の
// 一括置換の直後に呼び直して追従する(updateLocationButtonLanguage
// と同じ考え方)。
let adSlotCurrentAreaName = "";

// 現在地(GPS・復元)で分かったエリア。地域から探すで街を選んでいる間は
// 選んだ街のエリアが優先し、現在地に戻すとこちらへ戻る。
let adSlotGpsAreaName = "";

// 表示中のエリア(選んだ街があればその都道府県、無ければ現在地のエリア)に
// 合わせて、広告枠のエリア名を決め直して文面へ反映する。
function refreshAdSlotAreaTexts() {
  adSlotCurrentAreaName =
    (selectedShopRegion && selectedShopRegion.prefectureName) ||
    adSlotGpsAreaName ||
    "";

  updateAdSlotAreaTexts(
    getCurrentMachinauLanguage()
  );
}

function updateAdSlotAreaTexts(language) {
  const areaName = adSlotCurrentAreaName;
  const displayAreaName =
    typeof formatMachinauPlaceNameForLanguage === "function"
      ? formatMachinauPlaceNameForLanguage(areaName, language)
      : areaName;

  // 広告専用フォームへ表示中のエリアを引き継ぐ(掲載希望エリアの初期値になる)。
  const adButtonElement =
    document.querySelector(
      '#adSlotBody .ad-slot-button'
    );

  if (adButtonElement) {
    adButtonElement.href = areaName
      ? "ad-contact.html?area=" + encodeURIComponent(areaName)
      : "ad-contact.html";
  }

  if (!areaName || areaName === "沖縄県") {
    return;
  }

  const headingElement =
    document.getElementById("adSlotHeading");

  const audienceElement =
    document.querySelector(
      '#adSlotBody [data-i18n="ad_slot_recruit_text_audience"]'
    );

  if (language === "en") {
    if (headingElement) {
      headingElement.textContent =
        "Only 3 slots for all of " + displayAreaName + ". First come, first served.";
    }

    if (audienceElement) {
      audienceElement.textContent =
        "This ad slot appears on Machinau's top page for " + displayAreaName + ".";
    }
  } else if (language === "zh-TW") {
    if (headingElement) {
      headingElement.textContent =
        displayAreaName + "全區僅有3個名額。先到先得。";
    }

    if (audienceElement) {
      audienceElement.textContent =
        "這個廣告版位會顯示在" + displayAreaName + "的 Machinau 首頁。";
    }
  } else if (language === "ko") {
    if (headingElement) {
      headingElement.textContent =
        displayAreaName + " 전체에서 단 3개 자리만 있습니다. 선착순입니다.";
    }

    if (audienceElement) {
      audienceElement.textContent =
        "이 광고 자리는 " + displayAreaName + "의 Machinau 첫 페이지에 표시됩니다.";
    }
  } else {
    if (headingElement) {
      headingElement.textContent =
        areaName + "内、3枠だけ。先着順です。";
    }

    if (audienceElement) {
      audienceElement.textContent =
        "この広告枠は、" + areaName + "のマチナウのトップページに出ます。";
    }
  }
}

function updateLanguageSwitcherUi(language) {
  const switcherButtons =
    document.querySelectorAll(
      "#languageSwitcher .language-switch-button"
    );

  switcherButtons.forEach(function (button) {
    const isActive =
      button.getAttribute("data-language") === language;

    button.style.background = isActive ? "var(--white)" : "transparent";
    button.style.color = isActive ? "var(--blue)" : "var(--subtext)";
    button.style.boxShadow =
      isActive ? "0 2px 6px rgba(20, 52, 82, 0.12)" : "none";
  });
}

// 固定UI文言(data-i18n属性を持つ要素)だけを選択言語へ差し替える。
// Firestore由来の投稿本文・category等の内部値には一切触れない。
// GPS状態・スクロール位置・カテゴリー選択状態は変更しない(何も再取得・
// 再描画しないため自然に維持される)。
// 全点検No.19｜トップのtitle/meta/canonical/ogを表示言語へ付け替える。
// ?lang=付きで開かれた場合はindex.html head内の早期スクリプトが先に付け替え済みで、
// ここは保存済み選択・ブラウザ言語・画面上の言語切替でも同じ形に揃えるためのもの。
// 文言はtranslations.jsのtop_page_title / top_meta_descriptionが正本。
// canonicalは各言語版が自分自身を指す形(hreflangの対応付けと一致させる)。
function updateTopPageMetaForLanguage(language) {
  const title = getMachinauTranslation("top_page_title", language);
  const description = getMachinauTranslation("top_meta_description", language);
  if (!title || !description) {
    return;
  }
  const urlByLanguage = {
    ja: "https://machinau.jp/",
    en: "https://machinau.jp/?lang=en",
    "zh-TW": "https://machinau.jp/?lang=zh-TW",
    ko: "https://machinau.jp/?lang=ko"
  };
  const localeByLanguage = {
    ja: "ja_JP",
    en: "en_US",
    "zh-TW": "zh_TW",
    ko: "ko_KR"
  };
  const locale = localeByLanguage[language] || localeByLanguage.ja;

  // canonical/og:urlは表示言語ではなくURLの?lang=で決める。
  // ?lang=が無い「/」は保存済み選択・ブラウザ言語で英・繁表示になっても
  // ja版(hreflangのja/x-default)自身であり、canonicalが別URLを指すと
  // 自己参照でなくなってhreflang注釈が無視され得るため。
  // 言語切替ボタンはURLへ?lang=を付け替えるので切替後は一致する。
  let urlLanguage = "ja";
  try {
    const raw = String(
      new URLSearchParams(window.location.search).get("lang") || ""
    ).toLowerCase();
    if (raw.indexOf("zh") === 0) {
      urlLanguage = "zh-TW";
    } else if (raw.indexOf("ko") === 0) {
      urlLanguage = "ko";
    } else if (raw.indexOf("en") === 0) {
      urlLanguage = "en";
    }
  } catch (error) {}
  const url = urlByLanguage[urlLanguage];

  document.title = title;

  const setMetaContent = function (selector, value) {
    const element = document.querySelector(selector);
    if (element) {
      element.setAttribute("content", value);
    }
  };
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[property="og:url"]', url);
  setMetaContent('meta[property="og:locale"]', locale);

  const alternateLocales = Object.keys(localeByLanguage)
    .filter(function (key) { return key !== language; })
    .map(function (key) { return localeByLanguage[key]; });
  document
    .querySelectorAll('meta[property="og:locale:alternate"]')
    .forEach(function (element, index) {
      if (alternateLocales[index]) {
        element.setAttribute("content", alternateLocales[index]);
      }
    });

  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) {
    canonical.setAttribute("href", url);
  }
}

function applyMachinauLanguage(language) {
  document.documentElement.lang = language;
  updateTopPageMetaForLanguage(language);

  document.querySelectorAll("[data-i18n]").forEach(function (element) {
    const key = element.getAttribute("data-i18n");
    const translatedText = getMachinauTranslation(key, language);

    if (translatedText) {
      element.innerHTML = translatedText;
    }
  });

  // innerHTML一括置換と同じ考え方をaria-label属性にも適用する(工程2)。
  // 対象はdata-i18n-aria-label属性を持つ要素のみで、既存のdata-i18n(innerHTML)
  // の挙動には一切影響しない。
  document.querySelectorAll("[data-i18n-aria-label]").forEach(function (element) {
    const key = element.getAttribute("data-i18n-aria-label");
    const translatedText = getMachinauTranslation(key, language);

    if (translatedText) {
      element.setAttribute("aria-label", translatedText);
    }
  });

  // トップ画面再設計 STEP4｜上記aria-label方式と全く同じ考え方をimgの
  // alt属性にも適用する。対象はdata-i18n-alt属性を持つ要素のみで、
  // 既存のdata-i18n(innerHTML)・data-i18n-aria-labelの挙動には一切
  // 影響しない(オープニングのバナー画像alt文言を多言語化するために追加、
  // 画像内日本語だけに意味を依存させない構造にする本部指示に対応)。
  document.querySelectorAll("[data-i18n-alt]").forEach(function (element) {
    const key = element.getAttribute("data-i18n-alt");
    const translatedText = getMachinauTranslation(key, language);

    if (translatedText) {
      element.setAttribute("alt", translatedText);
    }
  });

  // 街の掲示板 Phase10｜上記aria-label/alt方式と全く同じ考え方をinput要素の
  // placeholder属性にも適用する。対象はdata-i18n-placeholder属性を持つ
  // 要素のみで、既存のdata-i18n(innerHTML)・data-i18n-aria-label・
  // data-i18n-altの挙動には一切影響しない(全国街名検索フォームの入力欄
  // placeholderを多言語化するために追加)。
  document.querySelectorAll("[data-i18n-placeholder]").forEach(function (element) {
    const key = element.getAttribute("data-i18n-placeholder");
    const translatedText = getMachinauTranslation(key, language);

    if (translatedText) {
      element.setAttribute("placeholder", translatedText);
    }
  });

  updateLocationButtonLanguage(language);
  updateAdSlotAreaTexts(language);
  updateLanguageSwitcherUi(language);

  // 今日のフィード(03)は data-i18n の対象外の動的描画のため、言語切替に合わせて描き直す。
  if (typeof queueTodayFeedRender === "function") {
    queueTodayFeedRender();
  }
}

// 言語切替のためだけにFirestore再取得を発生させないよう、既にメモリ上にある
// shops配列のcategoryText(表示用ラベル)だけを現在言語で再計算する。
// shop.category(内部値・フィルタ条件で使用)は一切変更しない。
// getCategoryDisplay()・renderShops()自体も変更しない(既存関数の再利用のみ)。
// 2026-12-21 外部レビュー指摘｜categoryTextは表示言語で計算した文字列のため、
// セッションキャッシュ等から復元した店舗では前の言語のまま残り得る。
// 表示のたびに内部値(shop.category)から現在言語で再計算する。
function recalculateShopCategoryTextForCurrentLanguage(shop) {
  if (!shop || typeof shop.category !== "string") {
    return;
  }
  shop.categoryText = getCategoryDisplay(shop.category).categoryText;
  if (shop.isTimeMessageFallback) {
    shop.timeMessage = getMachinauTranslation(
      "shop_time_message_fallback",
      getCurrentMachinauLanguage()
    );
  }
}

function refreshShopCategoryTextForCurrentLanguage() {
  shops.forEach(function (shop) {
    recalculateShopCategoryTextForCurrentLanguage(shop);

  });

  renderShops();
}

// 地域おすすめの見出し(📍 {地域}のおすすめ)だけを、Firestore再取得なしで
// 現在言語へ再計算する。currentRegionRecommendationAreaNameは
// showRegionRecommendationsForArea()が既に保持している値をそのまま使う
// (地域名自体・showRegionRecommendationsForArea()本体には一切触れない)。
function refreshRegionRecommendationHeadingForCurrentLanguage() {
  const regionRecommendationHeading =
    document.getElementById(
      "regionRecommendationHeading"
    );

  if (
    !regionRecommendationHeading ||
    typeof currentRegionRecommendationAreaName !== "string" ||
    currentRegionRecommendationAreaName === ""
  ) {
    return;
  }

  regionRecommendationHeading.textContent =
    getMachinauTranslation(
      "region_recommendation_heading_dynamic",
      getCurrentMachinauLanguage()
    ).replace(
      "{AREA}",
      formatPlaceNameForCurrentLanguage(currentRegionRecommendationAreaName)
    );
}

function switchMachinauLanguage(language) {
  if (!MACHINAU_SUPPORTED_LANGUAGES.includes(language)) {
    return;
  }

  saveMachinauLanguage(language);
  try {
    const url = new URL(window.location.href);
    if (language === MACHINAU_DEFAULT_LANGUAGE) { url.searchParams.delete("lang"); }
    else { url.searchParams.set("lang", language); }
    window.history.replaceState(null, "", url.toString());
  } catch (error) {}
  applyMachinauLanguage(language);

  // shops配列のcategoryText再計算(内部でrenderShops()を呼ぶため、
  // renderShops()経由で✨⚡🔥も既存ロジックのまま再評価・再描画される)。
  refreshShopCategoryTextForCurrentLanguage();

  // サイト全体改善 G｜共有された旅のリストを表示中なら、説明と種類の名前を今の言語で組み直す。
  const sharedTripSectionElement =
    document.getElementById("sharedTripSection");
  if (sharedTripSectionElement && !sharedTripSectionElement.hidden) {
    renderSharedTrip();
  }

  // 地域おすすめはrenderShops()の対象外の独立セクションのため、
  // 別途Firestore再取得なしで再描画する(regionRecommendationArticlesは
  // 既に取得済みの配列をそのまま使う)。同じセクションに街の掲示板を
  // 表示中は、旧おすすめ(0件)の描画がセクションごと非表示にしてしまう
  // ため実行しない(掲示板の文言は下のrefreshCommunityBoardTexts
  // ForCurrentLanguage()が組み立て直す)。
  if (communityBoardDisplayedAreaName === "") {
    renderRegionRecommendationCards();
  }
  refreshRegionRecommendationHeadingForCurrentLanguage();

  // TOP下部の導線整理｜掲示板表示中は、見出し(📌 ○○の掲示板)と
  // 投稿リンク(○○について投稿する)を現在の言語で組み立て直す。
  refreshCommunityBoardTextsForCurrentLanguage();

  // 街の今スレッドの選んだ街の注記も、覚えている正式名から今の言語で描き直す。
  if (typeof setTownNowThreadsAreaNote === "function") {
    setTownNowThreadsAreaNote(
      lastTownNowThreadsAreaNoteRegionName
    );
  }

  // 初心回帰後の新トップ体験 Phase1｜「近くの『今』」パネル・街情報ボタンの
  // 一覧内テキストは、data-i18n属性ではなくbuildAwarenessNoticeText()等が
  // 都度組み立てる文字列のため、applyMachinauLanguage()のdata-i18n一括置換
  // だけでは切り替わらない。地域おすすめと同じ理由・同じパターンで、
  // Firestore再取得なしに既存shops配列から再描画するだけ(新しいAPI呼び出し
  // は発生しない)。
  renderAwarenessNotices();

  renderAreaInfoButtons();

  // 多言語化 Phase A｜regionTodayInfoはFirestore由来の動的コンテンツ
  // (日本語原文そのもの)のため、他の項目と違って既に取得済みのデータを
  // 再描画するだけでは正しい言語にならない。既存APIへ選択言語を伝えて
  // 再取得する(サーバー側の翻訳キャッシュがあればOpenAI再実行は発生しない)。
  refreshRegionTodayInfoForCurrentLanguage();

  // 多言語化 Phase C｜「この街の情報」もFirestore由来の動的コンテンツ
  // (Terraが生成した日本語原文)のため、regionTodayInfoと同じ理由で
  // 既存APIへ選択言語を伝えて再取得する(表示済みの場合のみ、未表示なら
  // 何もしない)。
  refreshCityInfoForCurrentLanguage();

  // 多言語化 最終Phase(マチナウ読み物)｜新しいFirestore取得は発生させず、
  // 既に取得済みのlastLoadedDynamicColumnArticlesを現在言語で再描画する
  // だけ(まだ一度も読み込まれていない場合は関数内で自然に何もしない)。
  renderDynamicColumnEntries();

  // 旅の保存箱 Phase 1a｜保存箱を開いたまま言語を切り替えた時も、保存した
  // お店・施設の一覧(0件の案内・ボタン文言)を現在言語で描き直す(取得済みデータのみ)。
  renderFavoriteList();

  // 今だけ投稿 STEP 2｜独立枠と開いている詳細の固定文言を現在言語で描き直す(再取得しない)。
  renderImadakeSection();
  renderImadakeDetail();
}

function initializeMachinauLanguageSwitcher() {
  applyMachinauLanguage(getCurrentMachinauLanguage());

  const switcherButtons =
    document.querySelectorAll(
      "#languageSwitcher .language-switch-button"
    );

  switcherButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      switchMachinauLanguage(button.getAttribute("data-language"));
    });
  });
}

function loadFavoriteShopIdsFromStorage() {
  let rawFavoriteShopIds = null;

  try {
    rawFavoriteShopIds =
      localStorage.getItem(
        "machinauFavoriteShopIds"
      );

    if (!rawFavoriteShopIds) {
      const rawLegacyFavoriteShopIds =
        localStorage.getItem(
          "imamiruFavoriteShopIds"
        );

      if (rawLegacyFavoriteShopIds) {
        try {
          localStorage.setItem(
            "machinauFavoriteShopIds",
            rawLegacyFavoriteShopIds
          );
        } catch (error) {
          // 新キーへの移行に失敗しても、今回の読み込みは旧データで継続する
        }

        rawFavoriteShopIds = rawLegacyFavoriteShopIds;
      }
    }
  } catch (error) {
    rawFavoriteShopIds = null;
  }

  try {
    const parsedFavoriteShopIds =
      JSON.parse(
        rawFavoriteShopIds || "[]"
      );

    return Array.isArray(parsedFavoriteShopIds)
      ? parsedFavoriteShopIds
      : [];
  } catch (error) {
    return [];
  }
}

const favoriteShopIds =
  new Set(
    loadFavoriteShopIdsFromStorage()
  );

let currentModalImages = [];
let currentModalImageIndex = 0;
let modalTouchStartX = null;
let modalTouchEndX = null;

// Ver1.8 Phase2 STEP5-D｜通報機能用。現在開いているモーダルの投稿IDと、
// 一般投稿(postType!=="admin")かどうかを保持する。admin投稿は通報対象外。
let currentModalReportShopId = null;
let currentModalReportIsGeneralPost = false;
let hasSubmittedReportThisModalSession = false;
let modalSlideChanging = false;

let googleMapInstance = null;
let shopMarkers = [];
let shopInfoWindow = null;
let currentLocationMarker = null;

let toiletMarkers = [];
let lastToiletSearchLatitude = null;
let lastToiletSearchLongitude = null;
let lastToiletSearchAt = 0;
let lastToiletPlaces = [];

let expiryDisplayRefreshTimerId = null;

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// 広告実証前 GA4最低限行動計測｜index.htmlに既存のgtag.js(Measurement ID
// G-PGM7GNVQX8、新規読み込みなし)をそのまま利用する。既存のcolumn_entry_click
// 等と同じ考え方(machinau.jp/imamiru-web.vercel.app限定、gtag未ロード時は
// 何もしない)を踏襲し、Analytics送信の失敗・未ロードがGPS・地域検索・
// 掲示板・店舗表示等の本体機能に一切影響しないようにする。
function sendMachinauAnalyticsEvent(
  eventName,
  eventParams
) {
  try {
    if (
      typeof gtag !== "function" ||
      (
        location.hostname !== "machinau.jp" &&
        location.hostname !== "imamiru-web.vercel.app"
      )
    ) {
      return;
    }

    gtag(
      "event",
      eventName,
      eventParams || {}
    );
  } catch (error) {
    // Analytics送信の失敗が本体機能に影響しないようにする(意図的に握りつぶす)。
  }
}

function degreesToRadians(degrees) {
  return degrees * Math.PI / 180;
}

function calculateDistance(
  latitude1,
  longitude1,
  latitude2,
  longitude2
) {
  const earthRadiusKm = 6371;

  const latitudeDifference =
    degreesToRadians(
      latitude2 - latitude1
    );

  const longitudeDifference =
    degreesToRadians(
      longitude2 - longitude1
    );

  const firstLatitude =
    degreesToRadians(latitude1);

  const secondLatitude =
    degreesToRadians(latitude2);

  const calculation =
    Math.sin(
      latitudeDifference / 2
    ) ** 2 +
    Math.cos(firstLatitude) *
    Math.cos(secondLatitude) *
    Math.sin(
      longitudeDifference / 2
    ) ** 2;

  const angle =
    2 *
    Math.atan2(
      Math.sqrt(calculation),
      Math.sqrt(1 - calculation)
    );

  return earthRadiusKm * angle;
}

function formatDistance(distanceKm) {
  if (
    distanceKm === null ||
    !Number.isFinite(distanceKm)
  ) {
    // 距離が無い時はボタンの文言(現在地を取得する)を流用しない。押せるものと
    // 誤解されるため、状態を表す言葉にする(2026-11-15 運営決定)。
    return getMachinauTranslation(
      "shop_distance_unknown",
      getCurrentMachinauLanguage()
    );
  }

  if (distanceKm < 1) {
    return (
      Math.round(
        distanceKm * 1000
      ) + "m"
    );
  }

  return (
    distanceKm.toFixed(1) +
    "km"
  );
}

function estimateWalkingTime(
  distanceKm
) {
  if (
    distanceKm === null ||
    !Number.isFinite(distanceKm)
  ) {
    return getMachinauTranslation(
      "shop_walking_distance_unknown",
      getCurrentMachinauLanguage()
    );
  }

  const walkingMinutes =
    Math.max(
      1,
      Math.round(
        distanceKm / 0.08
      )
    );

  if (walkingMinutes >= 120) {
    return getMachinauTranslation(
      "shop_walking_car_recommended",
      getCurrentMachinauLanguage()
    );
  }

  return getMachinauTranslation(
    "shop_walking_minutes",
    getCurrentMachinauLanguage()
  ).replace(
    "{N}",
    walkingMinutes
  );
}

function createGoogleMapUrl(
  latitude,
  longitude,
  address,
  shopName
) {
  let destination = "";

  if (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude)
  ) {
    destination =
      latitude + "," + longitude;
  } else if (address) {
    destination =
      address;
  } else {
    return "";
  }

  return (
    "https://www.google.com/maps/dir/" +
    "?api=1" +
    "&destination=" +
    encodeURIComponent(destination) +
    "&travelmode=walking"
  );
}
 

// getCategoryDisplay()のcategoryText表示ラベルだけをtranslations.jsの
// 辞書キーへ対応させるための表(内部category値そのものは変更しない)。
// カフェ/居酒屋は旧カテゴリーのエイリアスのため、現行カテゴリーと同じ
// キーへ揃えている。
const CATEGORY_TRANSLATION_KEYS_BY_INTERNAL_CATEGORY = {
  グルメ: "category_gourmet",
  カフェ: "category_cafe_sweets",
  "カフェ・スイーツ": "category_cafe_sweets",
  ショッピング: "category_shopping",
  "ハンドメイド・工房": "category_handmade",
  イベント: "category_event",
  "観光・体験": "category_sightseeing",
  ナイトスポット: "category_nightlife",
  居酒屋: "category_nightlife",
  "美容・リラクゼーション": "category_beauty",
  "フィットネス・運動指導": "category_fitness",
  "ペットサービス": "category_pet_service",
  "写真・撮影": "category_photo",
  "習い事・教室": "category_lessons",
  レンタル: "category_rental",
  "占い・ヒーリング": "category_spiritual",
  宿泊: "category_lodging",
  パワースポット: "category_power_spot",
  お知らせ: "category_notice"
};

function getCategoryDisplay(
  category
) {
  const categorySettings = {
    グルメ: {
      categoryText:
        "グルメ",

      emoji:
        "🍜",

      visualClass:
        "visual-food"
    },

    "カフェ・スイーツ": {
      categoryText:
        "カフェ・スイーツ",

      emoji:
        "🥭",

      visualClass:
        "visual-cafe"
    },

    ショッピング: {
      categoryText:
        "ショッピング・お土産",

      emoji:
        "🛍️",

      visualClass:
        "visual-shopping"
    },

    "ハンドメイド・工房": {
      categoryText:
        "ハンドメイド・工房",

      emoji:
        "🧶",

      visualClass:
        "visual-handmade"
    },

    イベント: {
      categoryText:
        "イベント・体験",

      emoji:
        "🎵",

      visualClass:
        "visual-event"
    },

    "観光・体験": {
      categoryText:
        "観光・体験",

      emoji:
        "🏝️",

      visualClass:
        "visual-sightseeing"
    },

    ナイトスポット: {
      categoryText:
        "ナイトスポット・夜の沖縄",

      emoji:
        "🌃",

      visualClass:
        "visual-bar"
    },

    "美容・リラクゼーション": {
      categoryText:
        "美容・リラクゼーション",

      emoji:
        "💆",

      visualClass:
        "visual-beauty"
    },

    "フィットネス・運動指導": {
      categoryText:
        "フィットネス・運動指導",

      emoji:
        "🏋️",

      visualClass:
        "visual-fitness"
    },

    "ペットサービス": {
      categoryText:
        "ペットサービス",

      emoji:
        "🐾",

      visualClass:
        "visual-pet"
    },

    "写真・撮影": {
      categoryText:
        "写真・撮影",

      emoji:
        "📷",

      visualClass:
        "visual-photo"
    },

    "習い事・教室": {
      categoryText:
        "習い事・教室",

      emoji:
        "🎹",

      visualClass:
        "visual-lessons"
    },

    "レンタル": {
      categoryText:
        "レンタル",

      emoji:
        "🚗",

      visualClass:
        "visual-rental"
    },

    "占い・ヒーリング": {
      categoryText:
        "占い・ヒーリング",

      emoji:
        "🔮",

      visualClass:
        "visual-spiritual"
    },

    宿泊: {
      categoryText:
        "宿泊",

      emoji:
        "🏨",

      visualClass:
        "visual-stay"
    },

    パワースポット: {
      categoryText:
        "パワースポット",

      emoji:
        "⛩️",

      visualClass:
        "visual-sightseeing"
    },

    カフェ: {
      categoryText:
        "カフェ・スイーツ",

      emoji:
        "🥭",

      visualClass:
        "visual-cafe"
    },

    居酒屋: {
      categoryText:
        "ナイトスポット・夜の沖縄",

      emoji:
        "🌃",

      visualClass:
        "visual-bar"
    },

    お知らせ: {
      categoryText:
        "お知らせ",

      emoji:
        "📢",

      visualClass:
        "visual-official"
    }
  };

  const baseDisplay =
    categorySettings[category] ||
    {
      categoryText:
        category ||
        "沖縄の今",

      emoji:
        "🌺",

      visualClass:
        "visual-event"
    };

  // 表示ラベル(categoryText)だけを選択言語の辞書で差し替える。内部の
  // category値・emoji・visualClassには一切触れない(translations.js未読込・
  // 未対応カテゴリーの場合は何もせず日本語のまま返す)。
  // 選択言語が日本語(正本)の場合は、既存のcategoryText(「ショッピング・お土産」等の
  // 詳しい表記)をそのまま使い続けるため上書きしない。翻訳辞書のja値は
  // カテゴリーボタン等の短いラベル用であり、この長い表記とは別物のため。
  const translationKey =
    CATEGORY_TRANSLATION_KEYS_BY_INTERNAL_CATEGORY[category];

  if (
    translationKey &&
    typeof getMachinauTranslation === "function" &&
    typeof getCurrentMachinauLanguage === "function" &&
    getCurrentMachinauLanguage() !== MACHINAU_DEFAULT_LANGUAGE
  ) {
    const translatedCategoryText =
      getMachinauTranslation(
        translationKey,
        getCurrentMachinauLanguage()
      );

    if (translatedCategoryText) {
      return Object.assign(
        {},
        baseDisplay,
        { categoryText: translatedCategoryText }
      );
    }
  }

  return baseDisplay;
}

function getDateValue(
  timestamp
) {
  if (!timestamp) {
    return 0;
  }

  if (
    typeof timestamp.toMillis ===
    "function"
  ) {
    return timestamp.toMillis();
  }

  if (
    timestamp.seconds !==
    undefined
  ) {
    return (
      Number(timestamp.seconds) *
      1000
    );
  }

  const parsedDate =
    new Date(timestamp);

  if (
    Number.isNaN(
      parsedDate.getTime()
    )
  ) {
    return 0;
  }

  return parsedDate.getTime();
}

const JST_OFFSET_MILLISECONDS =
  9 * 60 * 60 * 1000;

function getJstEndOfTodayMilliseconds(
  nowMilliseconds
) {
  const jstShiftedMilliseconds =
    nowMilliseconds +
    JST_OFFSET_MILLISECONDS;

  const jstShiftedDate =
    new Date(
      jstShiftedMilliseconds
    );

  const jstEndOfDayShiftedMilliseconds =
    Date.UTC(
      jstShiftedDate.getUTCFullYear(),
      jstShiftedDate.getUTCMonth(),
      jstShiftedDate.getUTCDate(),
      23,
      59,
      59,
      999
    );

  return (
    jstEndOfDayShiftedMilliseconds -
    JST_OFFSET_MILLISECONDS
  );
}

function getExpiryDisplayText(
  shop
) {
  const expiryMilliseconds =
    getDateValue(
      shop.expiresAt
    );

  const nowMilliseconds =
    Date.now();

  const remainingMilliseconds =
    expiryMilliseconds -
    nowMilliseconds;

  // サイト全体改善 第5弾｜期限の無い掲載(常設の掲載など)・期限を過ぎた掲載には、時間の表示を出さない
  // (以前は作成日に関係なく「新着」と出ていた)。表示するのは、実際の掲載期限までの残り時間だけ。
  if (
    expiryMilliseconds <= 0 ||
    remainingMilliseconds <= 0
  ) {
    return "";
  }

  if (
    remainingMilliseconds <
    60 * 60 * 1000
  ) {
    const remainingMinutesTotal =
      Math.max(
        1,
        Math.ceil(
          remainingMilliseconds /
            60000
        )
      );

    return getMachinauTranslation(
      "shop_expiry_minutes_left",
      getCurrentMachinauLanguage()
    ).replace(
      "{N}",
      remainingMinutesTotal
    );
  }

  // 翌日まで続く掲載を「今日だけ」と言わないよう、残りの時間(切り捨て)で伝える。
  if (
    remainingMilliseconds <=
    24 * 60 * 60 * 1000
  ) {
    return getMachinauTranslation(
      "shop_expiry_hours_left",
      getCurrentMachinauLanguage()
    ).replace(
      "{N}",
      Math.max(
        1,
        Math.floor(
          remainingMilliseconds /
            (60 * 60 * 1000)
        )
      )
    );
  }

  return "";
}

function getJstMinutesSinceMidnight(
  nowMilliseconds
) {
  const jstShiftedMilliseconds =
    nowMilliseconds +
    JST_OFFSET_MILLISECONDS;

  const jstShiftedDate =
    new Date(
      jstShiftedMilliseconds
    );

  return (
    jstShiftedDate.getUTCHours() *
      60 +
    jstShiftedDate.getUTCMinutes()
  );
}

function parseTimeStringToMinutes(
  timeString
) {
  if (
    typeof timeString !== "string"
  ) {
    return null;
  }

  const match =
    timeString.match(
      /^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/
    );

  if (!match) {
    return null;
  }

  return (
    Number(match[1]) * 60 +
    Number(match[2])
  );
}

// 店舗カードの写真に重ねる小さなタグ(見せ方だけ・2026-11-17 代表提案)。
// ・距離が分かる時:「あと◯km」
// ・現在地が未取得の時:距離系のタグは出さない(2026-12-22 外部レビュー指摘。
//   全カードに「現在地未取得」が並んでうるさいため)
// 地域から探す表示中は、距離で探していないため距離系のタグは出さない
// (カード内の距離チップを出さない既存の扱いにそろえる)。
// ※「今日やってる」タグは2026-11-19に代表指示で廃止。登録データが実態と
// 　違うと「やってる」と言い切ってしまうリスクが大きいため出さない。
function getShopPhotoTagsHtml(
  shop
) {
  const language =
    getCurrentMachinauLanguage();

  const tagTexts = [];

  if (!selectedShopRegion) {
    if (
      typeof shop.distanceKm === "number" &&
      Number.isFinite(shop.distanceKm)
    ) {
      tagTexts.push(
        getMachinauTranslation(
          "shop_photo_tag_distance",
          language
        ).replace(
          "{distance}",
          formatDistance(shop.distanceKm)
        )
      );
    }
  }

  if (tagTexts.length === 0) {
    return "";
  }

  return `<div class="shop-photo-tags">${tagTexts
    .map(function(tagText) {
      return `<span class="shop-photo-tag">${escapeHtml(tagText)}</span>`;
    })
    .join("")}</div>`;
}

// サイト全体改善 第5弾(代表指示：今営業していると確かめられない店舗に「営業中」と出さない)｜
// 投稿の営業時間には定休日・臨時休業の情報が無く、今営業しているかを確かめられない。そのため
// 営業中・営業時間外・「掲載中」の状態と、閉店まで・本日の営業終了の案内(この結果から決まる)は出さない。
// 店舗が入力した営業時間は、従来どおり詳細の時間の案内(getBusinessHoursDisplayText)に出る。
// 時刻による判定(getBusinessStatusFromHours)は、根拠のある営業状態を扱えるようになった時のために残す。
function getBusinessStatus(
  shop
) {
  return {
    text: "",
    isOpen: null
  };
}

// 全点検No.16(2026-12-24代表承認)｜店主が管理する店舗(無料オーナーカード＋有料店舗カード)
// だけの営業時間判定。登録済みの曜日別営業時間と、店主が入れた臨時休業・臨時営業時間から
// 「営業時間内／本日は○時から／次は○時から／本日の営業時間は終了／本日は定休日／
// 本日は臨時休業」を出す。「営業中」とは言い切らない(臨時休業の入れ忘れがあっても
// 嘘にならない言い方)。運営の無料掲載と一般投稿には付けない(getBusinessStatusの
// 停止状態は変えない)。判定は表示専用で、並び順・15km・現在地ボタンには使わない。
// 時刻はすべて日本時間。開店ちょうどは営業時間内、閉店ちょうどは終了。
// 不正な値が混ざっていたら判定を出さない(null=従来表示のまま)。
const STORE_HOURS_WEEKDAY_CODES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function readStoreHoursTimeMinutes(value, allowEndOfDay) {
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

// 1日分の時間帯(最大2・時刻順・重なりなし・日跨ぎは最後の帯だけ)。不正なら null。
function readStoreDayRanges(ranges) {
  if (!Array.isArray(ranges) || ranges.length > 2) {
    return null;
  }
  const normalized = [];
  let previousEnd = -1;
  for (let index = 0; index < ranges.length; index += 1) {
    const range = ranges[index] || {};
    const open = readStoreHoursTimeMinutes(range.open, false);
    const close = readStoreHoursTimeMinutes(range.close, true);
    if (open === null || close === null || open === close) {
      return null;
    }
    const overnight = close < open;
    if (open < previousEnd || (overnight && index !== ranges.length - 1)) {
      return null;
    }
    previousEnd = overnight ? close + 1440 : close;
    normalized.push({ open: range.open, close: range.close, openMinutes: open, closeMinutes: close });
  }
  return normalized;
}

function isStoreRealDateString(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parts = value.split("-").map(Number);
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return date.getUTCFullYear() === parts[0] && date.getUTCMonth() === parts[1] - 1 && date.getUTCDate() === parts[2];
}

// 臨時設定を日付→件の対応表にする。不正な件は落とし、同じ日付は最初の件を使う。
function readStoreSpecialHoursByDate(specialHours) {
  const byDate = {};
  if (specialHours === undefined || specialHours === null) {
    return byDate;
  }
  if (!Array.isArray(specialHours)) {
    return null;
  }
  for (const entry of specialHours) {
    if (!entry || typeof entry !== "object" || !isStoreRealDateString(entry.date) || byDate[entry.date]) {
      continue;
    }
    if (entry.type === "closed") {
      byDate[entry.date] = { date: entry.date, type: "closed", ranges: [] };
    } else if (entry.type === "hours") {
      const ranges = readStoreDayRanges(entry.ranges);
      if (ranges !== null && ranges.length > 0) {
        byDate[entry.date] = { date: entry.date, type: "hours", ranges: ranges };
      }
    }
  }
  return byDate;
}

function formatStoreJstDateString(shiftedDate) {
  const pad = function(number) { return String(number).padStart(2, "0"); };
  return shiftedDate.getUTCFullYear() + "-" + pad(shiftedDate.getUTCMonth() + 1) + "-" + pad(shiftedDate.getUTCDate());
}

// 判定本体。戻り値は null(判定なし)か
// { state, time, special, fromYesterday }。
// state: within / before / between / ended / closed_day / special_closed
// time: within は閉店時刻、before・between は開店時刻。
// special: 今日の臨時設定 "closed" / "hours" / null。
function getStoreBusinessStatus(businessHours, specialHours, nowMillis) {
  if (!businessHours || typeof businessHours !== "object" || !businessHours.weekly || typeof businessHours.weekly !== "object") {
    return null;
  }
  const weekly = {};
  for (const day of ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]) {
    const ranges = readStoreDayRanges(businessHours.weekly[day]);
    if (ranges === null) {
      return null;
    }
    weekly[day] = ranges;
  }
  const specialByDate = readStoreSpecialHoursByDate(specialHours);
  if (specialByDate === null) {
    return null;
  }

  const now = Number.isFinite(nowMillis) ? nowMillis : Date.now();
  const shifted = new Date(now + JST_OFFSET_MILLISECONDS);
  const todayString = formatStoreJstDateString(shifted);
  const yesterdayString = formatStoreJstDateString(new Date(shifted.getTime() - 86400000));
  const todayCode = STORE_HOURS_WEEKDAY_CODES[shifted.getUTCDay()];
  const yesterdayCode = STORE_HOURS_WEEKDAY_CODES[new Date(shifted.getTime() - 86400000).getUTCDay()];
  const nowMinutes = shifted.getUTCHours() * 60 + shifted.getUTCMinutes();

  const todaySpecial = specialByDate[todayString] || null;
  const yesterdaySpecial = specialByDate[yesterdayString] || null;
  const todayRanges = todaySpecial ? todaySpecial.ranges : weekly[todayCode];
  const yesterdayRanges = yesterdaySpecial ? yesterdaySpecial.ranges : weekly[yesterdayCode];
  const special = todaySpecial ? todaySpecial.type : null;

  // 前日に始まった日跨ぎ営業(例:金曜18:00–02:00は土曜2時まで)。今日の臨時休業は
  // 「その日に始まる営業」を休みにするもので、前日からの営業はそのまま続く。
  for (const range of yesterdayRanges) {
    if (range.closeMinutes < range.openMinutes && nowMinutes < range.closeMinutes) {
      return { state: "within", time: range.close, special: special, fromYesterday: true, closeNextDay: true };
    }
  }

  for (const range of todayRanges) {
    const endMinutes = range.closeMinutes < range.openMinutes ? range.closeMinutes + 1440 : range.closeMinutes;
    if (nowMinutes >= range.openMinutes && nowMinutes < endMinutes) {
      return { state: "within", time: range.close, special: special, fromYesterday: false, closeNextDay: range.closeMinutes < range.openMinutes };
    }
  }

  if (special === "closed") {
    return { state: "special_closed", time: "", special: special, fromYesterday: false, closeNextDay: false };
  }
  if (todayRanges.length === 0) {
    return { state: "closed_day", time: "", special: special, fromYesterday: false, closeNextDay: false };
  }
  if (nowMinutes < todayRanges[0].openMinutes) {
    return { state: "before", time: todayRanges[0].open, special: special, fromYesterday: false, closeNextDay: false };
  }
  for (const range of todayRanges) {
    if (nowMinutes < range.openMinutes) {
      return { state: "between", time: range.open, special: special, fromYesterday: false, closeNextDay: false };
    }
  }
  return { state: "ended", time: "", special: special, fromYesterday: false, closeNextDay: false };
}

// 一覧カードのチップ文言。
function getStoreBusinessStatusChipText(status, language) {
  if (!status) {
    return "";
  }
  const keyByState = {
    within: "shop_hours_status_within",
    before: "shop_hours_status_before",
    between: "shop_hours_status_next",
    ended: "shop_hours_status_ended",
    closed_day: "shop_hours_status_closed_day",
    special_closed: "shop_hours_status_special_closed"
  };
  const key = keyByState[status.state];
  if (!key) {
    return "";
  }
  const text = getMachinauTranslation(key, language).replace("{TIME}", status.time || "");
  return status.state === "within" ? "🟢 " + text : text;
}

// 詳細(無料モーダル)の判定行。臨時営業時間の日はその旨を添える。
function getStoreBusinessStatusDetailText(status, language) {
  if (!status) {
    return "";
  }
  let text = "";
  if (status.state === "within") {
    text = getMachinauTranslation(
      status.closeNextDay ? "shop_hours_status_within_detail" : "shop_hours_status_within_detail_today",
      language
    ).replace("{TIME}", status.time || "");
  } else {
    const keyByState = {
      before: "shop_hours_status_before_detail",
      between: "shop_hours_status_next_detail",
      ended: "shop_hours_status_ended_detail",
      closed_day: "shop_hours_status_closed_day_detail",
      special_closed: "shop_hours_status_special_closed_detail"
    };
    const key = keyByState[status.state];
    if (!key) {
      return "";
    }
    text = getMachinauTranslation(key, language).replace("{TIME}", status.time || "");
  }
  if (status.special === "hours") {
    text += "（" + getMachinauTranslation("shop_hours_status_special_hours_note", language) + "）";
  }
  return text;
}

function getBusinessStatusFromHours(
  shop
) {
  if (shop.isOpen24Hours === true) {
    return {
      text: getMachinauTranslation(
        "shop_status_open",
        getCurrentMachinauLanguage()
      ),
      isOpen: true
    };
  }

  const businessStartTime =
    shop.businessStartTime || "";

  const businessEndTime =
    shop.businessEndTime || "";

  if (
    businessStartTime === "" &&
    businessEndTime === ""
  ) {
    return {
      text: getMachinauTranslation(
        "shop_status_listed",
        getCurrentMachinauLanguage()
      ),
      isOpen: null
    };
  }

  const startMinutes =
    parseTimeStringToMinutes(
      businessStartTime
    );

  const endMinutes =
    parseTimeStringToMinutes(
      businessEndTime
    );

  if (
    startMinutes === null ||
    endMinutes === null
  ) {
    return {
      text: getMachinauTranslation(
        "shop_status_listed",
        getCurrentMachinauLanguage()
      ),
      isOpen: null
    };
  }

  if (startMinutes === endMinutes) {
    return {
      text: getMachinauTranslation(
        "shop_status_open",
        getCurrentMachinauLanguage()
      ),
      isOpen: true
    };
  }

  const nowMinutes =
    getJstMinutesSinceMidnight(
      Date.now()
    );

  let isOpen;

  if (startMinutes < endMinutes) {
    isOpen =
      nowMinutes >= startMinutes &&
      nowMinutes < endMinutes;
  } else {
    isOpen =
      nowMinutes >= startMinutes ||
      nowMinutes < endMinutes;
  }

  return {
    text:
      isOpen ?
        getMachinauTranslation(
          "shop_status_open",
          getCurrentMachinauLanguage()
        ) :
        getMachinauTranslation(
          "shop_status_closed",
          getCurrentMachinauLanguage()
        ),

    isOpen: isOpen
  };
}

function getBusinessClosingText(
  shop
) {
  if (!shop) {
    return "";
  }

  if (shop.isOpen24Hours === true) {
    return "";
  }

  const businessStatus =
    getBusinessStatus(shop);

  if (businessStatus.isOpen !== true) {
    return "";
  }

  const startMinutes =
    parseTimeStringToMinutes(
      shop.businessStartTime || ""
    );

  const endMinutes =
    parseTimeStringToMinutes(
      shop.businessEndTime || ""
    );

  if (
    startMinutes === null ||
    endMinutes === null
  ) {
    return "";
  }

  if (startMinutes === endMinutes) {
    return "";
  }

  const nowMinutes =
    getJstMinutesSinceMidnight(
      Date.now()
    );

  let remainingMinutes;

  if (startMinutes < endMinutes) {
    remainingMinutes =
      endMinutes -
      nowMinutes;
  } else if (
    nowMinutes >= startMinutes
  ) {
    remainingMinutes =
      (1440 - nowMinutes) +
      endMinutes;
  } else {
    remainingMinutes =
      endMinutes -
      nowMinutes;
  }

  if (remainingMinutes <= 0) {
    return "";
  }

  if (remainingMinutes < 60) {
    const remainingMinutesTotal =
      Math.max(
        1,
        Math.ceil(
          remainingMinutes
        )
      );

    return getMachinauTranslation(
      "shop_closing_minutes",
      getCurrentMachinauLanguage()
    ).replace(
      "{N}",
      remainingMinutesTotal
    );
  }

  const remainingHoursTotal =
    Math.max(
      1,
      Math.ceil(
        remainingMinutes / 60
      )
    );

  return getMachinauTranslation(
    "shop_closing_hours",
    getCurrentMachinauLanguage()
  ).replace(
    "{N}",
    remainingHoursTotal
  );
}

function getBusinessRemainingMinutes(
  shop
) {
  if (!shop) {
    return null;
  }

  if (shop.isOpen24Hours === true) {
    return null;
  }

  const businessStatus =
    getBusinessStatus(shop);

  if (businessStatus.isOpen !== true) {
    return null;
  }

  const startMinutes =
    parseTimeStringToMinutes(
      shop.businessStartTime || ""
    );

  const endMinutes =
    parseTimeStringToMinutes(
      shop.businessEndTime || ""
    );

  if (
    startMinutes === null ||
    endMinutes === null
  ) {
    return null;
  }

  if (startMinutes === endMinutes) {
    return null;
  }

  const nowMinutes =
    getJstMinutesSinceMidnight(
      Date.now()
    );

  let remainingMinutes;

  if (startMinutes < endMinutes) {
    remainingMinutes =
      endMinutes -
      nowMinutes;
  } else if (
    nowMinutes >= startMinutes
  ) {
    remainingMinutes =
      (1440 - nowMinutes) +
      endMinutes;
  } else {
    remainingMinutes =
      endMinutes -
      nowMinutes;
  }

  if (remainingMinutes <= 0) {
    return null;
  }

  return remainingMinutes;
}

function getBusinessClosedMessage(
  shop
) {
  if (!shop) {
    return "";
  }

  if (shop.isOpen24Hours === true) {
    return "";
  }

  const businessStartTime =
    shop.businessStartTime || "";

  const businessEndTime =
    shop.businessEndTime || "";

  if (
    businessStartTime === "" &&
    businessEndTime === ""
  ) {
    return "";
  }

  const startMinutes =
    parseTimeStringToMinutes(
      businessStartTime
    );

  const endMinutes =
    parseTimeStringToMinutes(
      businessEndTime
    );

  if (
    startMinutes === null ||
    endMinutes === null
  ) {
    return "";
  }

  if (startMinutes === endMinutes) {
    return "";
  }

  const businessStatus =
    getBusinessStatus(shop);

  if (businessStatus.isOpen !== false) {
    return "";
  }

  const nowMinutes =
    getJstMinutesSinceMidnight(
      Date.now()
    );

  if (startMinutes < endMinutes) {
    if (nowMinutes < startMinutes) {
      return getMachinauTranslation(
        "shop_opens_today_at",
        getCurrentMachinauLanguage()
      ).replace(
        "{START}",
        businessStartTime
      );
    }

    if (nowMinutes >= endMinutes) {
      return getMachinauTranslation(
        "shop_closed_today",
        getCurrentMachinauLanguage()
      );
    }

    return "";
  }

  if (
    endMinutes <= nowMinutes &&
    nowMinutes < startMinutes
  ) {
    return getMachinauTranslation(
      "shop_closed_today",
      getCurrentMachinauLanguage()
    );
  }

  return "";
}

// STEP 40-A｜常設店舗広告の営業時間・定休日(admin-post.htmlで運営が入力、任意)。
// 保存形式は businessStartTime / businessEndTime("HH:MM")・closedDays(mon..sun)・irregularClosed。
// 不正な値・未設定は表示しない。
const PERMANENT_AD_CLOSED_DAY_CODES =
  ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function readPermanentAdHoursForDisplay(
  data
) {
  const readTime = function(value) {
    const text = typeof value === "string" ? value.trim() : "";
    return /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(text) ? text : "";
  };

  let startTime = readTime(data.businessStartTime);
  let endTime = readTime(data.businessEndTime);

  if (startTime === "" || endTime === "" || startTime === endTime) {
    startTime = "";
    endTime = "";
  }

  const closedDays =
    Array.isArray(data.closedDays)
      ? PERMANENT_AD_CLOSED_DAY_CODES.filter(function(code) {
          return data.closedDays.includes(code);
        })
      : [];

  // 16項目⑥｜電話番号。保存の時と同じ条件をもう一度確かめ、通らない値は出さない。
  const phoneText =
    typeof data.permanentAdPhone === "string" ? data.permanentAdPhone.trim() : "";
  const phoneDigitCount =
    phoneText.replace(/[^0-9]/g, "").length;
  const phone =
    phoneText.length <= 20 && /^\+?[0-9()\-\s]+$/.test(phoneText) && phoneDigitCount >= 9 && phoneDigitCount <= 15
      ? phoneText
      : "";

  return {
    startTime: startTime,
    endTime: endTime,
    closedDays: closedDays,
    irregularClosed: data.irregularClosed === true,
    phone: phone
  };
}

// 詳細に出す行(営業時間・定休日)。どちらも未設定なら空配列(何も表示しない)。
function getPermanentAdHoursDisplayLines(
  shop
) {
  const hours =
    shop && shop.permanentAdHours;

  if (!hours) {
    return [];
  }

  const language =
    getCurrentMachinauLanguage();

  const lines =
    [];

  if (hours.startTime !== "" && hours.endTime !== "") {
    lines.push(
      getMachinauTranslation(
        hours.endTime < hours.startTime
          ? "shop_hours_range_overnight"
          : "shop_hours_range",
        language
      )
        .replace("{START}", hours.startTime)
        .replace("{END}", hours.endTime)
    );
  }

  const dayNames =
    hours.closedDays.map(function(code) {
      return getMachinauTranslation("shop_closed_day_" + code, language);
    });

  if (dayNames.length > 0 || hours.irregularClosed) {
    const daysText =
      dayNames.join(getMachinauTranslation("shop_closed_days_separator", language));

    const value =
      dayNames.length > 0 && hours.irregularClosed
        ? getMachinauTranslation("shop_closed_days_with_irregular", language).replace("{DAYS}", daysText)
        : dayNames.length > 0
          ? daysText
          : getMachinauTranslation("shop_closed_irregular", language);

    lines.push(
      getMachinauTranslation("shop_closed_days", language).replace("{DAYS}", value)
    );
  }

  return lines;
}

function getBusinessHoursDisplayText(
  shop
) {
  if (!shop) {
    return "";
  }

  if (shop.isOpen24Hours === true) {
    return getMachinauTranslation(
      "shop_hours_24",
      getCurrentMachinauLanguage()
    );
  }

  const businessStartTime =
    shop.businessStartTime || "";

  const businessEndTime =
    shop.businessEndTime || "";

  if (
    businessStartTime === "" ||
    businessEndTime === ""
  ) {
    return "";
  }

  const startMinutes =
    parseTimeStringToMinutes(
      businessStartTime
    );

  const endMinutes =
    parseTimeStringToMinutes(
      businessEndTime
    );

  if (
    startMinutes === null ||
    endMinutes === null
  ) {
    return "";
  }

  if (startMinutes === endMinutes) {
    return getMachinauTranslation(
      "shop_hours_24",
      getCurrentMachinauLanguage()
    );
  }

  return getMachinauTranslation(
    "shop_hours_range",
    getCurrentMachinauLanguage()
  )
    .replace(
      "{START}",
      businessStartTime
    )
    .replace(
      "{END}",
      businessEndTime
    );
}

function startExpiryDisplayRefreshTimer() {
  if (
    expiryDisplayRefreshTimerId !==
    null
  ) {
    return;
  }

  expiryDisplayRefreshTimerId =
    window.setInterval(
      function() {
        renderShops();
      },
      60000
    );
}

function getFirstText(
  values,
  fallbackText
) {
  for (
    let index = 0;
    index < values.length;
    index += 1
  ) {
    const value =
      values[index];

    if (
      typeof value ===
        "string" &&
      value.trim() !== ""
    ) {
      return value.trim();
    }
  }

  return fallbackText;
}

function getNumberValue(
  value
) {
  if (
    typeof value ===
      "number" &&
    Number.isFinite(value)
  ) {
    return value;
  }

  if (
    typeof value ===
      "string" &&
    value.trim() !== ""
  ) {
    const convertedNumber =
      Number(value);

    if (
      Number.isFinite(
        convertedNumber
      )
    ) {
      return convertedNumber;
    }
  }

  return null;
}

// 画像UX改善Phase2｜Firestoreに保存済みのsecure_urlそのものは書き換えず、
// 表示のたびにCloudinaryの配信用変換(f_auto/q_auto/w_.../c_limit)を
// 差し込んだURLを生成するだけの共通ヘルパー。Cloudinary以外の画像URL
// (将来別サービス・外部URLの可能性)はres.cloudinary.com上の
// "/image/upload/"を含むURLかどうかで判定し、該当しなければ元のURLの
// まま返す(壊さない)。c_limitは元画像より大きくアップスケールしない
// ためのCloudinary標準の指定で、追加の契約・有料機能は不要。
function buildOptimizedImageUrl(
  url,
  options
) {
  if (
    typeof url !== "string" ||
    url === ""
  ) {
    return url;
  }

  const uploadMarker =
    "/image/upload/";

  const uploadIndex =
    url.indexOf(
      uploadMarker
    );

  const isCloudinaryDeliveryUrl =
    url.includes(
      "res.cloudinary.com"
    ) &&
    uploadIndex !== -1;

  if (!isCloudinaryDeliveryUrl) {
    return url;
  }

  const width =
    options &&
    Number.isFinite(
      options.width
    ) &&
    options.width > 0
      ? Math.round(
          options.width
        )
      : null;

  const transformationParts =
    [
      "f_auto",
      "q_auto",
      "c_limit"
    ];

  if (width) {
    transformationParts.push(
      "w_" + width
    );
  }

  const insertPosition =
    uploadIndex +
    uploadMarker.length;

  return (
    url.slice(
      0,
      insertPosition
    ) +
    transformationParts.join(
      ","
    ) +
    "/" +
    url.slice(
      insertPosition
    )
  );
}

// 画像UX改善Phase2｜表示場所ごとに必要十分な配信幅(px、Retina考慮済みの
// 実配信px数)。値を大きくし過ぎると転送量が増え、小さ過ぎると
// 高解像度端末でぼやけるため、実際の表示サイズを基準に選定。
const OPTIMIZED_IMAGE_WIDTH_CARD = 360;
const OPTIMIZED_IMAGE_WIDTH_MODAL = 1000;
const OPTIMIZED_IMAGE_WIDTH_REGION_RECOMMENDATION = 700;
const OPTIMIZED_IMAGE_WIDTH_FAVORITE_LIST = 400;

// 画像UX改善Phase2｜画像URLが壊れている場合に、壊れた画像アイコンを
// そのまま見せないための共通フォールバック。既存の壊れ方に応じた
// 個別fallbackが無かったため、ニュートラルなプレースホルダー画像
// (外部通信を伴わないdata URI)へ差し替えるだけの安全な処理にする。
const BROKEN_IMAGE_PLACEHOLDER_DATA_URL =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240">' +
      '<rect width="240" height="240" fill="#e9f1f5"/>' +
      '<text x="120" y="136" font-size="64" text-anchor="middle" fill="#0788c9" font-family="sans-serif">🌺</text>' +
    "</svg>"
  );

function handleBrokenImage(
  imageElement
) {
  if (!imageElement) {
    return;
  }

  imageElement.onerror =
    null;

  imageElement.src =
    BROKEN_IMAGE_PLACEHOLDER_DATA_URL;
}

function getSafeImageUrl(
  value
) {
  if (
    typeof value !==
      "string" ||
    value.trim() === ""
  ) {
    return "";
  }

  const imageUrl =
    value.trim();

  if (
    !imageUrl.startsWith(
      "https://"
    )
  ) {
    return "";
  }

  return imageUrl;
}

function getSafeWebsiteUrl(
  value
) {
  if (
    typeof value !==
      "string" ||
    value.trim() === ""
  ) {
    return "";
  }

  const websiteUrl =
    value.trim();

  if (
    !/^https?:\/\//.test(
      websiteUrl
    )
  ) {
    return "";
  }

  return websiteUrl;
}

function getSubmissionImageUrls(
  data
) {
  const imageUrls = [];

  if (
    Array.isArray(
      data.imageUrls
    )
  ) {
    data.imageUrls.forEach(
      function(imageUrl) {
        const safeImageUrl =
          getSafeImageUrl(
            imageUrl
          );

        if (safeImageUrl) {
          imageUrls.push(
            safeImageUrl
          );
        }
      }
    );
  }

  if (
    Array.isArray(
      data.images
    )
  ) {
    data.images.forEach(
      function(imageData) {
        const safeImageUrl =
          getSafeImageUrl(
            imageData &&
            imageData.url
          );

        if (safeImageUrl) {
          imageUrls.push(
            safeImageUrl
          );
        }
      }
    );
  }

  return Array.from(
    new Set(
      imageUrls
    )
  ).slice(
    0,
    5
  );
}

function getCardVisualHtml(
  shop,
  isAboveFold
) {
  const firstImageUrl =
    shop.imageUrls &&
    shop.imageUrls.length > 0
      ? shop.imageUrls[0]
      : "";

  if (!firstImageUrl) {
    return `
      <span class="shop-emoji">
        ${escapeHtml(
          shop.emoji
        )}
      </span>
    `;
  }

  // 画像UX改善Phase2｜above-the-fold(初期表示で見える先頭カード)だけ
  // eager+fetchpriority=highにし、残りは既存通りlazyのまま
  // (全カードをeagerにすると逆に初期表示が遅くなるため使い過ぎない)。
  const loadingAttributeHtml =
    isAboveFold
      ? 'loading="eager" fetchpriority="high"'
      : 'loading="lazy"';

  return `
    <img
      src="${escapeHtml(
        buildOptimizedImageUrl(
          firstImageUrl,
          { width: OPTIMIZED_IMAGE_WIDTH_CARD }
        )
      )}"
      alt="${getMachinauTranslation(
        "shop_image_alt",
        getCurrentMachinauLanguage()
      ).replace(
        "{SHOP_NAME}",
        escapeHtml(shop.name)
      )}"
      ${loadingAttributeHtml}
      onerror="handleBrokenImage(this)"
      style="
        position: absolute;
        inset: 0;
        z-index: 1;
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      "
    >
  `;
}

// api/edit-ad.js の ALLOWED_PAYMENT_METHOD_VALUES と同じ許容値。
// この3種類以外の値はconvertSubmissionToShop()で読み取り時に除外する。
const ALLOWED_PAYMENT_METHOD_VALUES = [
  "cash",
  "card",
  "qr"
];

function convertSubmissionToShop(
  documentSnapshot,
  index
) {
  const data =
    documentSnapshot.data() ||
    {};

  const category =
    getFirstText(
      [
        data.category,
        data.genre
      ],
      "グルメ"
    );

  const categoryDisplay =
    getCategoryDisplay(
      category
    );

  const shopName =
    getFirstText(
      [
        data.shopName,
        data.storeName,
        data.name,
        data.businessName
      ],
      getMachinauTranslation(
        "shop_name_fallback",
        getCurrentMachinauLanguage()
      )
    );

  const title =
    getFirstText(
      [
        data.title,
        data.adTitle,
        data.headline
      ],
      getMachinauTranslation(
        "shop_title_fallback",
        getCurrentMachinauLanguage()
      )
    );

  const content =
    getFirstText(
      [
        data.content,
        data.message,
        data.description,
        data.details
      ],
      getMachinauTranslation(
        "shop_content_fallback",
        getCurrentMachinauLanguage()
      )
    );

  const address =
    getFirstText(
      [
        data.address,
        data.shopAddress,
        data.location
      ],
      ""
    );

  const latitude =
    getNumberValue(
      data.latitude
    );

  const longitude =
    getNumberValue(
      data.longitude
    );

  // 多言語化 Phase B｜timeMessageが投稿者入力(data.timeMessage等)から来て
  // いるか、翻訳キー由来のfallback文言かを記録する。fallbackの場合だけ
  // 言語切替時に再計算できるようにするため(投稿者の自由入力本文は
  // ここでは書き換えない、AI翻訳の対象は別途shop.messageで扱う)。
  const hasRealTimeMessage =
    [
      data.timeMessage,
      data.period,
      data.eventTime,
      data.openingHours
    ].some(
      function(value) {
        return (
          typeof value === "string" &&
          value.trim() !== ""
        );
      }
    );

  const timeMessage =
    hasRealTimeMessage
      ? getFirstText(
          [
            data.timeMessage,
            data.period,
            data.eventTime,
            data.openingHours
          ],
          ""
        )
      : getMachinauTranslation(
          "shop_time_message_fallback",
          getCurrentMachinauLanguage()
        );

  return {
    id:
      index + 1,

    firestoreId:
      documentSnapshot.id,

    name:
      shopName,

    title:
      title,

    category:
      category,

    categoryText:
      categoryDisplay
        .categoryText,

    emoji:
      categoryDisplay
        .emoji,

    visualClass:
      categoryDisplay
        .visualClass,

    status:
      "掲載中",

    badge:
      title,

    message:
      content,

    timeMessage:
      timeMessage,

    // 多言語化 Phase B｜言語切替時にtimeMessageを再計算してよいかの判定用。
    isTimeMessageFallback:
      !hasRealTimeMessage,

    // 多言語化 Phase B｜shop.message(説明文)のAI翻訳結果を言語コードごとに
    // 保持するキャッシュ({en:"...", ...}のように増やせる構造)。
    // fetchShopTranslationsForVisibleShops()が取得後に書き込む。
    translatedMessages:
      {},

    // 多言語化 Phase D｜shop.title(街を見るAI由来の見出し)のAI翻訳結果を
    // 言語コードごとに保持するキャッシュ。translatedMessagesとは完全に
    // 独立したフィールド・独立したFirestore側sourceHashで管理する
    // (title/messageのどちらか一方だけが変わっても、もう一方の既存
    // キャッシュを無効化しないため)。地域のおすすめ(街を見るAI由来の
    // アイテム)のtitle表示にのみ使う。
    translatedTitles:
      {},

    address:
      address,

    latitude:
      latitude,

    longitude:
      longitude,

    websiteUrl:
      getSafeWebsiteUrl(
        data.websiteUrl
      ),

    imageUrls:
      getSubmissionImageUrls(
        data
      ),

    createdAt:
      data.createdAt ||
      data.submittedAt ||
      data.updatedAt ||
      null,

    expiresAt:
      data.expiresAt ||
      null,

    // STEP 40-A｜常設店舗広告(isPermanentAd:true)の営業時間は permanentAdHours だけに入れ、
    // ここ(営業状態・閉店までの表示に使う項目)には入れない。カードの「掲載中」の表示は従来のまま
    // 変えない(定休日・不定休を考えずに「営業中」と出さないため)。営業時間・定休日は詳細にだけ出す。
    businessStartTime:
      data.isPermanentAd !== true &&
      typeof data.businessStartTime ===
      "string"
        ? data.businessStartTime.trim()
        : "",

    businessEndTime:
      data.isPermanentAd !== true &&
      typeof data.businessEndTime ===
      "string"
        ? data.businessEndTime.trim()
        : "",

    permanentAdHours:
      data.isPermanentAd === true
        ? readPermanentAdHoursForDisplay(
            data
          )
        : null,

    isOpen24Hours:
      Boolean(
        data.isOpen24Hours
      ),

    takeout:
      Boolean(
        data.takeout
      ),

    paymentMethods:
      Array.isArray(
        data.paymentMethods
      )
        ? data.paymentMethods.filter(
            function(value) {
              return ALLOWED_PAYMENT_METHOD_VALUES.includes(
                value
              );
            }
          )
        : [],

    businessFormCodes:
      Array.isArray(
        data.businessFormCodes
      )
        ? data.businessFormCodes.filter(
            function(value) {
              return [
                "mobile_vendor",
                "event_booth",
                "visiting_service",
                "street_spot"
              ].includes(value);
            }
          )
        : [],

    postType:
      typeof data.postType === "string" &&
      data.postType.trim() !== ""
        ? data.postType.trim()
        : "shop",

    // 街の発見の分離｜post.html?mode=streetの投稿("street")を店舗カードから
    // 外し、専用セクション(renderStreetDiscoverySection())へ出すための識別値。
    submissionType:
      typeof data.submissionType === "string"
        ? data.submissionType.trim()
        : "",

    sourceLabel:
      typeof data.sourceLabel === "string"
        ? data.sourceLabel.trim()
        : "",

    area:
      typeof data.area === "string"
        ? data.area.trim()
        : "",

    authorType:
      typeof data.authorType === "string"
        ? data.authorType.trim()
        : "",

    sourceType:
      typeof data.sourceType === "string"
        ? data.sourceType.trim()
        : "",

    // 情報源の信用区分 Phase1｜submissions.sourceTrust("official"/
    // "self_reported"/"third_party"、または未設定を表す空文字)をそのまま
    // 通す。authorType(誰がマチナウ上で投稿を作成したか)とは別軸のため、
    // 意味を混同しない。値の厳格な検証はapi/moderate-submission.jsの
    // sanitizeAiConciergeCandidate()側で行う。
    sourceTrust:
      typeof data.sourceTrust === "string"
        ? data.sourceTrust.trim()
        : "",

    isPermanentAd:
      data.isPermanentAd === true,

    // 発信元表示Phase1｜api/moderate-submission.jsのhandleShopSubmissionCreateRequest()
    // だけがサーバー側で設定する値("verified_shop")をそのまま通す。
    // submissionType/storeId単独では発信元表示を判定しない(本部指示)。
    publisherType:
      typeof data.publisherType === "string"
        ? data.publisherType.trim()
        : ""
  };
}

// shop.paymentMethods(convertSubmissionToShop()で許容値だけに絞り込み済み)から
// カード・詳細モーダル共通の表示用バッジ文言を組み立てる。
// paymentMethodsが空の場合は何も返さない(支払い情報なしとして扱う)。
// cashのみが選ばれている場合だけ「現金のみ」を返し、
// card/qrのいずれかと併用されている場合は「現金のみ」を出さない。
function getPaymentBadgeTexts(
  shop
) {
  if (
    !Array.isArray(
      shop.paymentMethods
    ) ||
    shop.paymentMethods.length === 0
  ) {
    return [];
  }

  const hasCash =
    shop.paymentMethods.includes(
      "cash"
    );

  const hasCard =
    shop.paymentMethods.includes(
      "card"
    );

  const hasQr =
    shop.paymentMethods.includes(
      "qr"
    );

  const badgeTexts =
    [];

  if (hasCard) {
    badgeTexts.push(
      getMachinauTranslation(
        "shop_payment_card",
        getCurrentMachinauLanguage()
      )
    );
  }

  if (hasQr) {
    badgeTexts.push(
      getMachinauTranslation(
        "shop_payment_qr",
        getCurrentMachinauLanguage()
      )
    );
  }

  if (
    hasCash &&
    !hasCard &&
    !hasQr
  ) {
    badgeTexts.push(
      getMachinauTranslation(
        "shop_payment_cash_only",
        getCurrentMachinauLanguage()
      )
    );
  }

  return badgeTexts;
}

const CATEGORY_FILTER_ALIASES = {
  "カフェ・スイーツ": [
    "カフェ・スイーツ",
    "カフェ"
  ],

  ナイトスポット: [
    "ナイトスポット",
    "居酒屋"
  ]
};

function shopMatchesSelectedCategory(
  shop,
  selectedCategoryValue
) {
  const aliasGroup =
    CATEGORY_FILTER_ALIASES[
      selectedCategoryValue
    ];

  if (aliasGroup) {
    return aliasGroup.includes(
      shop.category
    );
  }

  return (
    shop.category ===
    selectedCategoryValue
  );
}

const AI_AUTO_POST_WIDE_AREA_NAME =
  "沖縄県全域";

// AI自動投稿(postType==="admin")だけを対象に、現在地の地域(userAreaName)との
// 一致度で優先順位を返す。AI自動投稿以外、またはuserAreaName未確定の場合は
// 常に同じ値(2)を返し、既存の並び順(createdAt降順)を変えない。
function getAiAreaPriorityRank(
  shop
) {
  if (
    shop.postType !== "admin" ||
    userAreaName === null ||
    userAreaName === ""
  ) {
    return 2;
  }

  if (shop.area === userAreaName) {
    return 0;
  }

  if (shop.area === AI_AUTO_POST_WIDE_AREA_NAME) {
    return 1;
  }

  return 2;
}


function getVisibleShops() {
  let visibleShops =
    shops.filter(
      function(shop) {
        if (selectedBusinessForm) {
          return (
            Array.isArray(shop.businessFormCodes) &&
            shop.businessFormCodes.includes(selectedBusinessForm)
          );
        }

        return (
          selectedCategory === "すべて" ||
selectedCategory === "お気に入り" ||
shopMatchesSelectedCategory(
  shop,
  selectedCategory
)
        );
      }
    );
if (selectedCategory === "お気に入り") {
    visibleShops = visibleShops.filter(function (shop) {
        return favoriteShopIds.has(shop.firestoreId);
    });
}
  visibleShops =
    visibleShops.map(
      function(shop) {
        let distanceKm =
          null;

        if (
          userLatitude !== null &&
          userLongitude !== null &&
          Number.isFinite(
            shop.latitude
          ) &&
          Number.isFinite(
            shop.longitude
          )
        ) {
          distanceKm =
            calculateDistance(
              userLatitude,
              userLongitude,
              shop.latitude,
              shop.longitude
            );
        }

        return {
          ...shop,

          distanceKm:
            distanceKm
        };
      }
    );

  if (
    userLatitude !== null &&
    userLongitude !== null
  ) {
    visibleShops.sort(
      function(
        firstShop,
        secondShop
      ) {
        if (
          firstShop.distanceKm ===
            null &&
          secondShop.distanceKm ===
            null
        ) {
          const firstAreaPriorityRank =
            getAiAreaPriorityRank(
              firstShop
            );

          const secondAreaPriorityRank =
            getAiAreaPriorityRank(
              secondShop
            );

          if (
            firstAreaPriorityRank !==
            secondAreaPriorityRank
          ) {
            return (
              firstAreaPriorityRank -
              secondAreaPriorityRank
            );
          }

          return compareShopsForStableTie(
            firstShop,
            secondShop
          );
        }

        if (
          firstShop.distanceKm ===
          null
        ) {
          return 1;
        }

        if (
          secondShop.distanceKm ===
          null
        ) {
          return -1;
        }

        return (
          firstShop.distanceKm -
            secondShop.distanceKm ||
          compareShopsForStableTie(
            firstShop,
            secondShop
          )
        );
      }
    );
  }

  return visibleShops;
}

// TOP・街ページ統合改善｜距離(または新しさ)が同じ店舗同士の並びを、読み込みのたびに変えない補助の順。
// 新しい順 → ID の順。距離順・15km の判定そのものは変えない(距離が違えば常に距離が優先)。
function compareShopsForStableTie(
  firstShop,
  secondShop
) {
  const dateDifference =
    getDateValue(
      secondShop.createdAt
    ) -
    getDateValue(
      firstShop.createdAt
    );

  if (dateDifference) {
    return dateDifference;
  }

  const firstId =
    String(firstShop.firestoreId || "");

  const secondId =
    String(secondShop.firestoreId || "");

  return firstId < secondId
    ? -1
    : firstId > secondId
      ? 1
      : 0;
}

// 2026-10-14 本部指示(代表承認)｜TOPヒーロー直下の実投稿写真枠(#heroPhotoWrapper)を撤去した
// ため、その候補選定(selectHeroPhotoCandidate)・表示(updateHeroPhoto)・1秒ごとの変化確認は削除した。

function renderLoading() {
  const shopsList =
    document.getElementById(
      "shopsList"
    );

  if (!shopsList) {
    return;
  }

  shopsList.innerHTML = `
    <div class="sample-notice">
      ${getMachinauTranslation(
        "shops_loading",
        getCurrentMachinauLanguage()
      )}
    </div>
  `;
}

function renderLoadError(
  errorMessage
) {
  const shopsList =
    document.getElementById(
      "shopsList"
    );

  if (!shopsList) {
    return;
  }

  shopsList.innerHTML = `
    <div class="sample-notice">
      ${getMachinauTranslation(
        "shop_load_error",
        getCurrentMachinauLanguage()
      )}
      ${
        errorMessage
          ? `
            <br>

            <small>
              ${escapeHtml(
                errorMessage
              )}
            </small>
          `
          : ""
      }
    </div>
  `;
}

function getMapButtonHtml(
  shop
) {
  const mapUrl =
    createGoogleMapUrl(
      shop.latitude,
      shop.longitude,
      shop.address,
      shop.name
    );

  if (mapUrl === "") {
    return "";
  }

  return `
    <a
      class="
        shop-button
        map-button
      "
      href="${mapUrl}"
      target="_blank"
      rel="noopener noreferrer"
    >
      ${getMachinauTranslation(
        "shop_map_button",
        getCurrentMachinauLanguage()
      )}
    </a>
  `;
}

function getSourceLinkButtonHtml(
  shop
) {
  if (
    shop.postType !== "admin" ||
    shop.websiteUrl === ""
  ) {
    return "";
  }

  return `
    <a
      class="
        shop-button
        source-link-button
      "
      href="${shop.websiteUrl}"
      target="_blank"
      rel="noopener noreferrer"
    >
      ${getMachinauTranslation(
        "shop_source_link_button",
        getCurrentMachinauLanguage()
      )}
    </a>
  `;
}

// admin-source-collect.jsのDRAFT_LIFELINE_KEYWORDS/DRAFT_TRANSPORT_KEYWORDS/
// DRAFT_EMERGENCY_KEYWORDSと同期が必要（この3配列は同じ内容を維持すること）
const FLASH_BANNER_LIFELINE_KEYWORDS = ["節水", "断水", "停電"];

const FLASH_BANNER_TRANSPORT_KEYWORDS = [
  "交通", "通行止め", "交通規制", "欠航", "運休"
];

const FLASH_BANNER_EMERGENCY_KEYWORDS = [
  "避難", "警報", "台風", "津波", "大雨", "熱中症"
];

function shopMatchesFlashBannerKeywords(
  shop
) {
  const combinedText =
    (shop.title || "") +
    " " +
    (shop.message || "");

  return (
    FLASH_BANNER_LIFELINE_KEYWORDS.some(
      function(keyword) {
        return combinedText.includes(keyword);
      }
    ) ||
    FLASH_BANNER_TRANSPORT_KEYWORDS.some(
      function(keyword) {
        return combinedText.includes(keyword);
      }
    ) ||
    FLASH_BANNER_EMERGENCY_KEYWORDS.some(
      function(keyword) {
        return combinedText.includes(keyword);
      }
    )
  );
}

function updateFlashBanner() {
  const flashBannerSection =
    document.getElementById(
      "flashBannerSection"
    );

  const flashBannerTitle =
    document.getElementById(
      "flashBannerTitle"
    );

  const flashBannerMessage =
    document.getElementById(
      "flashBannerMessage"
    );

  const flashBannerDetailButton =
    document.getElementById(
      "flashBannerDetailButton"
    );

  if (
    !flashBannerSection ||
    !flashBannerTitle ||
    !flashBannerMessage ||
    !flashBannerDetailButton
  ) {
    return;
  }

  const matchingShops =
    shops.filter(
      shopMatchesFlashBannerKeywords
    );

  // 全点検No.12｜該当が無い時は枠を隠し、約束だけの文言を残さない。
  if (matchingShops.length === 0) {
    flashBannerSection.hidden =
      true;

    flashBannerTitle.textContent =
      "";

    flashBannerMessage.textContent =
      "";

    flashBannerDetailButton.style.display =
      "none";

    flashBannerDetailButton.onclick =
      null;

    return;
  }

  const sortedMatchingShops =
    matchingShops
      .slice()
      .sort(
        function(shopA, shopB) {
          return (
            getDateValue(
              shopB.createdAt
            ) -
            getDateValue(
              shopA.createdAt
            )
          );
        }
      );

  const featuredShop =
    sortedMatchingShops[0];

  flashBannerSection.hidden =
    false;

  flashBannerTitle.textContent =
    getMachinauTranslation(
      "flash_banner_breaking_prefix",
      getCurrentMachinauLanguage()
    ) +
    featuredShop.title;

  flashBannerMessage.textContent =
    featuredShop.message;

  flashBannerDetailButton.style.display =
    "";

  flashBannerDetailButton.onclick =
    function() {
      openShopModal(
        featuredShop.firestoreId,
        "important"
      );
    };
}

// 「今、近くで楽しめる場所」の対象範囲(現在地からの半径、km)。
const NEARBY_SHOP_CARD_RADIUS_KM =
  15;

function isShopWithinNearbyCardRadius(
  shop
) {
  if (
    userLatitude === null ||
    userLongitude === null
  ) {
    return true;
  }

  return (
    typeof shop.distanceKm === "number" &&
    Number.isFinite(
      shop.distanceKm
    ) &&
    shop.distanceKm <=
      NEARBY_SHOP_CARD_RADIUS_KM
  );
}

// 地域から探す｜「これから行く街」の店舗・施設表示。nullの間は従来どおり
// 現在地15km(isShopWithinNearbyCardRadius)で絞り、地域検索で市区町村を
// 選んだ間だけ{prefectureName, municipalityName}を持ち、店舗カードの対象を
// その市区町村へ切り替える(現在地・15km・距離計算自体には一切触れない)。
// municipalityNameはjapan-municipalities.jsの正式名(例："港区"
// "名古屋市港区""大阪市北区""八重瀬町")だけが入る。
// (変数selectedShopRegionはファイル先頭、isShowingAllShopCardsの隣で宣言)

// 住所(submissions.address)が「都道府県＋市区町村」で始まるかで判定する。
// 都道府県まで一致させるため、東京都港区と愛知県名古屋市港区のような
// 同名の区を混同しない(市区町村名だけの部分一致はしない)。住所先頭の
// 「日本、」「〒123-4567」と空白は無視し、町村の前の郡名
// (例：沖縄県島尻郡八重瀬町)は読み飛ばす。都道府県を含まない住所は
// 判定できないため対象外にする(推測しない)。外部APIは呼ばない。
// STEP 53｜都道府県を書かずに市区町村から始まる住所(例：「那覇市 …」)は、
// その市・町・村の名前が全国で選択中の都道府県にしか無い時だけ一致とする
// (japan-municipalities.js の正式名で確かめる。同名の市町村がほかの都道府県に
// ある時と、政令指定都市の区と同じ名前になり得る「区」は推測せず対象外)。
function isShopInSelectedShopRegion(
  shop,
  region
) {
  if (
    !region ||
    typeof shop.address !== "string"
  ) {
    return false;
  }

  const normalizedAddress =
    shop.address
      .replace(/\s+/g, "")
      .replace(/^日本[、,]?/, "")
      .replace(/^〒?[0-9０-９]{3}[-－−ー‐]?[0-9０-９]{4}/, "");

  if (
    normalizedAddress.startsWith(
      region.prefectureName
    )
  ) {
    return doesAddressStartWithMunicipality(
      normalizedAddress.slice(
        region.prefectureName.length
      ),
      region.municipalityName
    );
  }

  if (
    doesAddressStartWithAnyPrefecture(
      normalizedAddress
    ) ||
    !isMunicipalityNameOnlyInPrefecture(
      region.municipalityName,
      region.prefectureName
    )
  ) {
    return false;
  }

  return doesAddressStartWithMunicipality(
    normalizedAddress,
    region.municipalityName
  );
}

// 住所(都道府県の後ろ、または都道府県の無い住所)が市区町村名で始まるか。
// 郡は町村にしか付かないため、町・村を選んだ場合だけ郡名を読み飛ばす。
function doesAddressStartWithMunicipality(
  addressText,
  municipalityName
) {
  if (
    addressText.startsWith(
      municipalityName
    )
  ) {
    return true;
  }

  if (!/[町村]$/.test(municipalityName)) {
    return false;
  }

  const countyMatch =
    addressText.match(
      /^[^市区町村郡]+郡/
    );

  return (
    countyMatch !== null &&
    addressText
      .slice(countyMatch[0].length)
      .startsWith(
        municipalityName
      )
  );
}

function getJapanMunicipalitiesByPrefecture() {
  return typeof JAPAN_MUNICIPALITIES_BY_PREFECTURE !== "undefined" &&
    JAPAN_MUNICIPALITIES_BY_PREFECTURE
    ? JAPAN_MUNICIPALITIES_BY_PREFECTURE
    : null;
}

// 住所がいずれかの都道府県名で始まるか(都道府県が書かれた住所は、
// 選択中の都道府県と一致した時だけ上の判定を使う)。
function doesAddressStartWithAnyPrefecture(
  addressText
) {
  const municipalitiesByPrefecture =
    getJapanMunicipalitiesByPrefecture();

  if (!municipalitiesByPrefecture) {
    return /^.{2,3}[都道府県]/.test(addressText);
  }

  return Object.keys(
    municipalitiesByPrefecture
  ).some(
    function(prefectureName) {
      return addressText.startsWith(
        prefectureName
      );
    }
  );
}

// 市・町・村の名前が、全国の市区町村データのうち選択中の都道府県にだけ
// あるか。データが読めない時・「区」の時は false(推測しない)。
function isMunicipalityNameOnlyInPrefecture(
  municipalityName,
  prefectureName
) {
  const municipalitiesByPrefecture =
    getJapanMunicipalitiesByPrefecture();

  if (
    !municipalitiesByPrefecture ||
    !/[市町村]$/.test(municipalityName)
  ) {
    return false;
  }

  const prefecturesWithName =
    Object.keys(
      municipalitiesByPrefecture
    ).filter(
      function(candidatePrefectureName) {
        const names =
          municipalitiesByPrefecture[candidatePrefectureName];

        return (
          Array.isArray(names) &&
          names.indexOf(
            municipalityName
          ) !== -1
        );
      }
    );

  return (
    prefecturesWithName.length === 1 &&
    prefecturesWithName[0] === prefectureName
  );
}

// 店舗カードの対象(店舗・施設のみ、admin・街の発見を除く)が選択中の
// 市区町村に何件あるか(カテゴリー絞り込み前)。0件表示の判定に使う。
function countShopsInSelectedShopRegion() {
  return shops.filter(
    function(shop) {
      return (
        shop.postType !== "admin" &&
        shop.submissionType !== "street" &&
        isShopInSelectedShopRegion(
          shop,
          selectedShopRegion
        )
      );
    }
  ).length;
}

// 選んだ街をURLに持たせる(2026-11-15 運営決定)。再読み込みで選択が消えず、
// 街のURLをそのまま共有できるようにする。履歴は増やさない(replaceState)。
function syncShopRegionUrl() {
  try {
    const url =
      new URL(window.location.href);

    if (selectedShopRegion) {
      url.searchParams.set(
        "pref",
        selectedShopRegion.prefectureName
      );

      url.searchParams.set(
        "city",
        selectedShopRegion.municipalityName
      );
    } else {
      url.searchParams.delete("pref");

      url.searchParams.delete("city");
    }

    window.history.replaceState(
      null,
      "",
      url.toString()
    );
  } catch (error) {
    // URLの同期に失敗しても、街の選択そのものは続ける。
  }
}

function setSelectedShopRegion(
  prefectureName,
  municipalityName
) {
  selectedShopRegion =
    {
      prefectureName: prefectureName,
      municipalityName: municipalityName
    };

  isShowingAllShopCards =
    false;

  renderShops();

  syncShopRegionUrl();

  // 広告枠のエリア名も、選んだ街のエリアに合わせる。
  refreshAdSlotAreaTexts();
}

// 地域検索をやめて現在地(15km)側の表示へ戻す。地域検索中でなければ
// 何もしない(現在地側の「もっと見る」状態を不要に変えない)。
function clearSelectedShopRegion() {
  if (selectedShopRegion === null) {
    return;
  }

  selectedShopRegion =
    null;

  isShowingAllShopCards =
    false;

  renderShops();

  syncShopRegionUrl();

  // 広告枠のエリア名も、現在地のエリアに戻す。
  refreshAdSlotAreaTexts();

  // TOP・街ページ統合改善｜選んだ街のスレッドを出していたら、現在地の近くのスレッドへ戻す。
  restoreTownNowThreadsAfterRegionView();
}

// 店舗セクションの見出し・並び順ラベル・地域検索バーを状態に合わせる。
// 見出しは地域名を含むため、地域検索中はdata-i18nを外して
// applyMachinauLanguage()の一括置換で既定文言へ戻らないようにする
// (言語切替時はrenderShops()がこの関数を通して組み立て直す)。
function updateShopsSectionRegionUi() {
  const currentLanguage =
    getCurrentMachinauLanguage();

  const shopsHeadingElement =
    document.getElementById(
      "shopsHeading"
    );

  const shopsOrderLabelElement =
    document.getElementById(
      "shopsOrderLabel"
    );

  const shopsRegionBarElement =
    document.getElementById(
      "shopsRegionBar"
    );

  if (shopsHeadingElement) {
    if (selectedShopRegion) {
      shopsHeadingElement.removeAttribute(
        "data-i18n"
      );

      shopsHeadingElement.textContent =
        getMachinauTranslation(
          "shops_region_heading",
          currentLanguage
        ).replace(
          "{AREA}",
          formatPlaceNameForCurrentLanguage(
            selectedShopRegion.municipalityName,
            selectedShopRegion.prefectureName
          )
        );
    } else {
      // 2026-12-22 外部レビュー指摘｜現在地未取得の時は「近く」と言えないため、
      // 「沖縄で楽しめる場所」に切り替える。現在地取得後は従来の見出しに戻す。
      const shopsHeadingKey =
        isMachinauLocationAcquired()
          ? "shops_heading"
          : "shops_heading_no_location";

      shopsHeadingElement.setAttribute(
        "data-i18n",
        shopsHeadingKey
      );

      shopsHeadingElement.textContent =
        getMachinauTranslation(
          shopsHeadingKey,
          currentLanguage
        );
    }
  }

  if (shopsOrderLabelElement) {
    // TOP・街ページ統合改善｜表示と実際の並びを一致させる：地域の選択中・現在地なしは新しい順
    // (mergeStoreProfilesIntoShopCardList の並べ替え)、現在地ありは距離順(15km)。
    const orderLabelKey =
      selectedShopRegion
        ? "shops_region_order"
        : isMachinauLocationAcquired()
          ? "shops_current_location_order"
          : "shops_newest_order";

    shopsOrderLabelElement.setAttribute(
      "data-i18n",
      orderLabelKey
    );

    shopsOrderLabelElement.textContent =
      getMachinauTranslation(
        orderLabelKey,
        currentLanguage
      );
  }

  if (shopsRegionBarElement) {
    shopsRegionBarElement.style.display =
      selectedShopRegion
        ? ""
        : "none";
  }
}

// STEP 49-A｜選択中の市区町村の街の発見(期限内)を新しい順に返す。座標の有無は
// 問わず、距離は現在地と投稿の座標が両方ある時だけ計算する(無ければnull)。
function getStreetDiscoveryItemsInSelectedRegion(
  nowMilliseconds,
  hasUserLocation
) {
  return shops
    .filter(
      function(shop) {
        return (
          shop.submissionType === "street" &&
          getDateValue(
            shop.expiresAt
          ) > nowMilliseconds &&
          isShopInSelectedShopRegion(
            shop,
            selectedShopRegion
          )
        );
      }
    )
    .sort(
      function(first, second) {
        return (
          getDateValue(
            second.createdAt
          ) -
          getDateValue(
            first.createdAt
          )
        );
      }
    )
    .map(
      function(shop) {
        return {
          shop: shop,
          distanceKm:
            hasUserLocation &&
            Number.isFinite(
              shop.latitude
            ) &&
            Number.isFinite(
              shop.longitude
            )
              ? calculateDistance(
                  userLatitude,
                  userLongitude,
                  shop.latitude,
                  shop.longitude
                )
              : null
        };
      }
    );
}

// 街の発見の選んだ街の注記(街の今スレッドの setTownNowThreadsAreaNote と同じ形)。
// 現在地の時は隠す。街の名前は日本語の正式名のまま、前後の文だけ翻訳する。
function setStreetDiscoveryAreaNote(
  regionName
) {
  const note =
    document.getElementById(
      "streetDiscoveryAreaNote"
    );

  if (!note) {
    return;
  }

  lastTownNowThreadsAreaNoteRegionName =
    typeof regionName === "string"
      ? regionName
      : "";

  if (
    typeof regionName !== "string" ||
    regionName === ""
  ) {
    note.hidden =
      true;
    note.innerHTML =
      "";
    return;
  }

  const language =
    getCurrentMachinauLanguage();

  note.innerHTML =
    '<span data-i18n="street_discovery_area_note_prefix">' +
    escapeHtml(
      getMachinauTranslation(
        "street_discovery_area_note_prefix",
        language
      )
    ) +
    "</span><strong>" +
    escapeHtml(
      formatPlaceNameForCurrentLanguage(regionName)
    ) +
    '</strong><span data-i18n="street_discovery_area_note_suffix">' +
    escapeHtml(
      getMachinauTranslation(
        "street_discovery_area_note_suffix",
        language
      )
    ) +
    "</span>";

  note.hidden =
    false;
}

// 街の発見の分離｜street投稿(承認済み・期限内のものだけがshopsに入る)を、
// 「マチナウ読みもの」直前の専用セクションへ出す。現在地が分かるまでは
// 何も出さず(全国の投稿を無差別に並べない)、分かった後は座標があり
// 現在地から15km以内(境界を含む)の投稿だけを近い順に並べる。店舗カテゴリ・
// お気に入り(selectedCategory)には依存しない。店舗と誤解される表示
// (掲載中・営業状態・お気に入り・店舗詳細モーダル)は付けない。
// STEP 49-A｜地域から探すで市区町村を選んでいる間だけ、店舗カードと同じ
// isShopInSelectedShopRegion()(住所の「都道府県＋市区町村」)で絞り、新しい順に
// 並べる(現在地が無くても表示する。距離は現在地と座標がある時だけ添える)。
// 住所で市区町村が判定できない投稿は推測で割り当てず対象外にする。
// 市区町村を選んでいない間の現在地15kmの判定は従来のまま。
function renderStreetDiscoverySection() {
  const section =
    document.getElementById(
      "streetDiscoverySection"
    );

  const list =
    document.getElementById(
      "streetDiscoveryList"
    );

  if (
    !section ||
    !list
  ) {
    return;
  }

  const hasUserLocation =
    userLatitude !== null &&
    userLongitude !== null;

  if (
    !selectedShopRegion &&
    !hasUserLocation
  ) {
    list.innerHTML =
      "";

    section.style.display =
      "none";

    // 今日のフィード(03)用保持も空に戻す。
    latestStreetDiscoveryItems =
      [];
    queueTodayFeedRender();

    return;
  }

  const nowMilliseconds =
    Date.now();

  const nearbyStreetItems =
    selectedShopRegion
      ? getStreetDiscoveryItemsInSelectedRegion(
          nowMilliseconds,
          hasUserLocation
        )
      : shops
      .filter(
        function(shop) {
          return (
            shop.submissionType === "street" &&
            getDateValue(
              shop.expiresAt
            ) > nowMilliseconds &&
            Number.isFinite(
              shop.latitude
            ) &&
            Number.isFinite(
              shop.longitude
            )
          );
        }
      )
      .map(
        function(shop) {
          return {
            shop: shop,
            distanceKm:
              calculateDistance(
                userLatitude,
                userLongitude,
                shop.latitude,
                shop.longitude
              )
          };
        }
      )
      .filter(
        function(item) {
          return (
            Number.isFinite(
              item.distanceKm
            ) &&
            item.distanceKm <=
              NEARBY_SHOP_CARD_RADIUS_KM
          );
        }
      )
      .sort(
        function(first, second) {
          return first.distanceKm - second.distanceKm;
        }
      );

  // 今日のフィード(03)用に、街の発見セクションと同じ抽出結果を保持する。
  latestStreetDiscoveryItems =
    nearbyStreetItems;
  queueTodayFeedRender();

  // 選んだ街の注記(街の今スレッドと同じ形)。現在地の時は出さない。
  setStreetDiscoveryAreaNote(
    selectedShopRegion
      ? selectedShopRegion.municipalityName
      : ""
  );

  const currentLanguage =
    getCurrentMachinauLanguage();

  if (nearbyStreetItems.length === 0 && !isShopsLoadedForMachinauSuggestion) {
    list.innerHTML =
      '<p class="region-recommendation-empty-message" role="status">' +
      escapeHtml(getMachinauTranslation("feed_day_loading", currentLanguage)) +
      "</p>";
    section.style.display = "";
    return;
  }

  if (nearbyStreetItems.length === 0) {
    // 投稿が無くても枠は出す(街の今スレッドと同じ)。文言も同じ形にする。
    const emptyKey =
      selectedShopRegion
        ? "street_discovery_empty_region"
        : "street_discovery_empty";

    list.innerHTML =
      '<div class="empty-discovery">' +
      '<p class="empty-discovery-heading" data-i18n="empty_discovery_heading">' +
      escapeHtml(getMachinauTranslation("empty_discovery_heading", currentLanguage)) +
      '</p><p class="empty-discovery-text" data-i18n="' + emptyKey + '">' +
      escapeHtml(getMachinauTranslation(emptyKey, currentLanguage)) +
      '</p><a class="empty-discovery-button" href="post.html?mode=street" data-i18n="empty_discovery_button">' +
      escapeHtml(getMachinauTranslation("empty_discovery_button", currentLanguage)) +
      "</a></div>";

    section.style.display =
      "";

    return;
  }

  list.innerHTML =
    nearbyStreetItems
      .map(
        function(item) {
          const shop =
            item.shop;

          const firstImageUrl =
            Array.isArray(shop.imageUrls) &&
            shop.imageUrls.length > 0
              ? getSafeImageUrl(
                  shop.imageUrls[0]
                )
              : "";

          const imageHtml =
            firstImageUrl !== ""
              ? '<img class="street-discovery-image" src="' +
                escapeHtml(
                  buildOptimizedImageUrl(
                    firstImageUrl,
                    { width: OPTIMIZED_IMAGE_WIDTH_CARD }
                  )
                ) +
                '" alt="" loading="lazy" onerror="handleBrokenImage(this)">'
              : "";

          const placeParts =
            [];

          if (
            typeof shop.address === "string" &&
            shop.address !== ""
          ) {
            placeParts.push(
              formatPlaceNameForCurrentLanguage(
                shop.address
              )
            );
          }

          if (
            Number.isFinite(
              item.distanceKm
            )
          ) {
            placeParts.push(
              formatDistance(
                item.distanceKm
              )
            );
          }

          // 2026-12-21 外部レビュー指摘｜街の発見の題名・本文は翻訳しないため、
          // 日本語以外では原文であることを一言添える(掲示板と同じ注記)。
          const originalNoteHtml =
            currentLanguage !== "ja"
              ? '<p class="street-discovery-original-note" data-i18n="community_board_original_japanese">' +
                escapeHtml(
                  getMachinauTranslation(
                    "community_board_original_japanese",
                    currentLanguage
                  )
                ) +
                "</p>"
              : "";

          return (
            '<article class="street-discovery-card">' +
              imageHtml +
              '<div class="street-discovery-body">' +
                '<p class="street-discovery-source">' +
                  escapeHtml(
                    getMachinauTranslation(
                      "shop_user_post_badge",
                      currentLanguage
                    )
                  ) +
                '</p>' +
                originalNoteHtml +
                '<h3 class="street-discovery-title">' +
                  escapeHtml(
                    shop.title
                  ) +
                '</h3>' +
                (
                  typeof shop.message === "string" &&
                  shop.message !== ""
                    ? '<p class="street-discovery-text">' +
                      escapeHtml(
                        shop.message
                      ) +
                      '</p>'
                    : ""
                ) +
                '<p class="street-discovery-meta">' +
                  '📍 ' +
                  escapeHtml(
                    placeParts.join(" ・ ")
                  ) +
                  '　' +
                  escapeHtml(
                    getExpiryDisplayText(
                      shop
                    )
                  ) +
                '</p>' +
              '</div>' +
            '</article>'
          );
        }
      )
      .join("");

  section.style.display =
    "";
}

// ==========================================================================
// Phase 2D STEP 4A｜店主が管理する正式店舗を「今、近くで楽しめる場所」の一覧カードへ統合
// ==========================================================================
// ・正式店舗は GET ?mode=publicStoreProfiles から取り、shops(無料掲載等)には混ぜない。
//   一覧カードの対象を作る renderShops() の中で合流させる(getVisibleShops() は変えない。
//   詳細は STEP 4B、地図は STEP 4C-1、お気に入りは STEP 4C-2 で対応。ヒーロー・AI系は対象外)。
// ・suppressedListingIds(オーナー化で正式店舗に引き継がれた無料掲載)は、正式店舗APIの
//   取得に成功した時だけ一覧から外す。APIが失敗・異常・時間切れなら、正式店舗0件・抑制0件
//   (=今までの無料掲載の表示そのまま)。
// ・STEP 4C-2｜「お気に入り」表示中も正式店舗を合流させる。お気に入り判定は sp_{storeId} か
//   linkedListingIds(引き継がれた旧無料掲載のID)。無料掲載を外すのは、表示できる正式店舗へ
//   引き継がれていることが確認できる時だけ(getStoreProfileSuppressedIdsForCurrentView)。

const STORE_PROFILE_LIST_LISTING_TYPE = "store_profile";
const STORE_PROFILE_LIST_FETCH_TIMEOUT_MS = 8000;

// 正式店舗のcategoryCode → TOPの内部カテゴリー(カテゴリー絞り込み・表示ラベルを既存と共通にする)。
// "other" はTOPのカテゴリーに無いため、どのカテゴリーにも一致させない(「すべて」でだけ表示)。
const STORE_PROFILE_CATEGORY_TO_INTERNAL = {
  gourmet: "グルメ",
  cafe_sweets: "カフェ・スイーツ",
  shopping: "ショッピング",
  handmade: "ハンドメイド・工房",
  sightseeing_experience: "観光・体験",
  nightlife: "ナイトスポット",
  beauty_relaxation: "美容・リラクゼーション",
  fitness: "フィットネス・運動指導",
  pet_service: "ペットサービス",
  photo: "写真・撮影",
  lessons: "習い事・教室",
  rental: "レンタル",
  spiritual: "占い・ヒーリング",
  lodging: "宿泊"
};

// 状態(storeProfileListStores等)はファイル先頭の変数宣言の並びにある。

function resetStoreProfileListState() {
  storeProfileListStores = [];
  storeProfileSuppressedListingIds = new Set();
  storeProfileClaimedListingIds = new Set();
  storeProfileWithdrawnListingIds = new Set();
  storeListingClaimOpen = false;
}

async function loadStoreProfilesForShopList() {
  const sequence =
    ++storeProfileListFetchSequence;
  const controller =
    typeof AbortController === "function"
      ? new AbortController()
      : null;
  const timeoutId =
    controller
      ? window.setTimeout(function() {
          controller.abort();
        }, STORE_PROFILE_LIST_FETCH_TIMEOUT_MS)
      : null;

  let nextStores = [];
  let nextSuppressedIds = [];
  let nextClaimedIds = [];
  let nextClaimOpen = false;
  let nextWithdrawnIds = [];

  try {
    const response =
      await fetch(
        "/api/moderate-submission?mode=publicStoreProfiles",
        controller ? { method: "GET", signal: controller.signal } : { method: "GET" }
      );
    const data =
      await response.json();

    if (
      response.ok &&
      data &&
      data.success === true &&
      Array.isArray(data.stores) &&
      Array.isArray(data.suppressedListingIds)
    ) {
      nextStores = data.stores;
      nextSuppressedIds = data.suppressedListingIds.filter(function(id) {
        return typeof id === "string" && id !== "";
      });
      nextClaimedIds = Array.isArray(data.claimedListingIds)
        ? data.claimedListingIds.filter(function(id) {
            return typeof id === "string" && id !== "";
          })
        : [];
      nextClaimOpen = data.listingClaimOpen === true;
      nextWithdrawnIds = Array.isArray(data.withdrawnListingIds)
        ? data.withdrawnListingIds.filter(function(id) {
            return typeof id === "string" && id !== "";
          })
        : [];
    }
  } catch (error) {
    console.warn("正式店舗の一覧を取得できませんでした(無料掲載はそのまま表示します)：", error && error.name);
  } finally {
    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
    }
  }

  // 後から始まった取得があれば、古い結果は使わない。
  if (sequence !== storeProfileListFetchSequence) {
    return;
  }

  storeProfileListStores = nextStores;
  storeProfileSuppressedListingIds = new Set(nextSuppressedIds);
  storeProfileClaimedListingIds = new Set(nextClaimedIds);
  storeProfileWithdrawnListingIds = new Set(nextWithdrawnIds);
  storeListingClaimOpen = nextClaimOpen;
  storeProfileListFetchSettled = true;

  if (hasAppliedSubmissionsForStoreProfiles) {
    renderShops();
    // Phase 2D STEP 4C-2｜マイページのお気に入り一覧も、正式店舗の到着に合わせて描き直す。
    renderFavoriteList();
  }

  // STEP 48｜共有リンクの店舗を待っていれば開く(無料掲載の読み込みも済んでいる時だけ)。
  tryOpenPendingSharedShop();
}

// 住所表示用：Googleの住所の先頭の「日本、」と郵便番号を除く(地域検索の正規化と同じ考え方)。
function formatStoreProfileListAddress(formattedAddress) {
  return String(formattedAddress || "")
    .trim()
    .replace(/^日本[、,]\s*/, "")
    .replace(/^〒?[0-9０-９]{3}[-－−ー‐]?[0-9０-９]{4}\s*/, "");
}

// Phase 2D STEP 4B｜設備code(サーバーのSTORE_FEATURE_CODESと同じ並び・同じcode)。
// 表示名は既存の store_feature_* 翻訳(JA/EN)を使う。
const STORE_PROFILE_FEATURE_CODES = [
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
  "shared_kitchen",
  "laundry",
  "shared_bath",
  "meals_available",
  "shuttle_service",
  "long_stay",
  "women_only",
  // 2026-12-26追加(全点検No.21)｜条件検索の仕組み用。検索画面はまだ出さない。
  "rain_ok",
  "solo_friendly"
];

// 対応言語code(サーバーのSTORE_LANGUAGE_CODESと同じ並び・同じcode)。
// 「英語対応」等の条件は設備codeではなくこちらで判定する(重複した軸を作らない)。
const STORE_PROFILE_LANGUAGE_CODES = ["ja", "en", "zh-Hans", "zh-Hant", "ko", "th", "vi", "fr", "es", "de"];

// 全点検No.21｜条件検索の判定だけ(画面には配線しない。店・投稿が増えてから検索UIを足す)。
// conditionCodes は設備code(例 "rain_ok")と対応言語("lang:en" の形)の混在可。
// 全ての条件を満たす時だけ true。条件が空なら true(絞り込みなし)。
// 知らないcodeが混ざっていたら false(その条件を満たす店は無い扱い)。
function storeMatchesConditionCodes(shop, conditionCodes) {
  const conditions = Array.isArray(conditionCodes) ? conditionCodes : [];
  const featureCodes =
    shop && Array.isArray(shop.featureCodes) ? shop.featureCodes : [];
  const languageCodes =
    shop && Array.isArray(shop.supportedLanguageCodes)
      ? shop.supportedLanguageCodes
      : [];

  return conditions.every(function(condition) {
    if (typeof condition !== "string" || condition === "") {
      return false;
    }
    if (condition.indexOf("lang:") === 0) {
      const languageCode = condition.slice("lang:".length);
      return (
        STORE_PROFILE_LANGUAGE_CODES.includes(languageCode) &&
        languageCodes.includes(languageCode)
      );
    }
    return (
      STORE_PROFILE_FEATURE_CODES.includes(condition) &&
      featureCodes.includes(condition)
    );
  });
}

// 2026-11-21追加｜形態タグcode(サーバーのSTORE_BUSINESS_FORM_CODESと同じ並び・同じcode)。
// 表示名は store_business_form_* 翻訳を使う。
const STORE_PROFILE_BUSINESS_FORM_CODES = [
  "mobile_vendor",
  "event_booth",
  "visiting_service",
  "street_spot"
];

// 正式店舗カードの写真左上の形態の印(付けている店舗だけ・最初の1つ)。
// 印が無い店舗では、.shop-badges の並びを保つため空の span を返す。
function getStoreBusinessFormBadgeHtml(shop, language) {
  const codes = Array.isArray(shop.businessFormCodes) ? shop.businessFormCodes : [];
  const code = codes.find(function(candidate) {
    return STORE_PROFILE_BUSINESS_FORM_CODES.includes(candidate);
  });

  if (!code) {
    return "<span></span>";
  }

  return `<span class="business-form-badge">${escapeHtml(
    getMachinauTranslation("store_business_form_" + code, language)
  )}</span>`;
}

// 詳細の設備表示(テイクアウトは別の行で出すため除く)。
function getStoreProfileFeatureTexts(shop) {
  const language =
    getCurrentMachinauLanguage();

  return (Array.isArray(shop.featureCodes) ? shop.featureCodes : [])
    .filter(function(code) {
      return code !== "takeout" && STORE_PROFILE_FEATURE_CODES.includes(code);
    })
    .map(function(code) {
      return getMachinauTranslation("store_feature_" + code, language);
    })
    .filter(function(text) {
      return typeof text === "string" && text !== "";
    });
}

// 詳細を開く時、shopsに無いsp_のIDだけを、取得済みの正式店舗から探す(無ければnull)。
function findStoreProfileListShopForModal(firestoreId) {
  if (typeof firestoreId !== "string" || firestoreId.indexOf("sp_") !== 0) {
    return null;
  }

  for (const store of storeProfileListStores) {
    if (store && store.id === firestoreId) {
      return buildStoreProfileListShop(store);
    }
  }

  return null;
}

// APIの正式店舗1件を、一覧カード用の形にする(submissionの形には寄せない)。
// 表示に必要な値が欠けている店舗は null(その1件だけ表示しない)。
function buildStoreProfileListShop(store) {
  if (
    !store ||
    typeof store.id !== "string" ||
    store.id.indexOf("sp_") !== 0 ||
    typeof store.storeName !== "string" ||
    store.storeName.trim() === "" ||
    !store.location
  ) {
    return null;
  }

  // 座標がある店舗はそのまま。住所なし(活動エリアのみ)の店舗は、都道府県・市区町村が
  // あれば一覧に出す(座標は null。距離・現在地15km・地図ピンの対象にはならない)。
  const hasCoordinates =
    Number.isFinite(store.location.latitude) &&
    Number.isFinite(store.location.longitude);
  const hasActivityArea =
    typeof store.location.prefecture === "string" &&
    store.location.prefecture !== "" &&
    typeof store.location.city === "string" &&
    store.location.city !== "";

  if (!hasCoordinates && !hasActivityArea) {
    return null;
  }

  const internalCategory =
    STORE_PROFILE_CATEGORY_TO_INTERNAL[store.categoryCode] || "";
  const categoryDisplay =
    internalCategory !== ""
      ? getCategoryDisplay(internalCategory)
      : {
          categoryText: getMachinauTranslation(
            "store_account_category_other",
            getCurrentMachinauLanguage()
          ),
          emoji: "🏪",
          visualClass: "visual-event"
        };
  const featureCodes =
    Array.isArray(store.featureCodes) ? store.featureCodes : [];

  return {
    listingType: STORE_PROFILE_LIST_LISTING_TYPE,
    // 2026-12-16｜無料オーナーカードはモーダル表示のみ(専用アドレスなし)。
    planTier: store.planTier === "free" ? "free" : "paid",
    phone: typeof store.phone === "string" ? store.phone : "",
    businessHours: store.businessHours && typeof store.businessHours === "object" ? store.businessHours : null,
    specialHours: Array.isArray(store.specialHours) ? store.specialHours : [],
    firestoreId: store.id,
    name: store.storeName,
    category: internalCategory,
    categoryText: categoryDisplay.categoryText,
    emoji: categoryDisplay.emoji,
    visualClass: categoryDisplay.visualClass,
    message: typeof store.description === "string" ? store.description : "",
    sourceLanguage: typeof store.sourceLanguage === "string" ? store.sourceLanguage : "",
    // 2026-11-07 G案｜紹介文の訳(取得済みで、今の原文と同じ原文から作った訳だけ)。
    // カード・詳細は無料掲載と同じく translatedMessages を読む(無い時は原文)。
    translatedMessages: getStoreProfileTranslatedMessages(store),
    imageUrls: Array.isArray(store.photos)
      ? store.photos
          .map(function(photo) { return photo && typeof photo.url === "string" ? photo.url : ""; })
          .filter(function(url) { return url !== ""; })
      : [],
    latitude: hasCoordinates ? store.location.latitude : null,
    longitude: hasCoordinates ? store.location.longitude : null,
    businessFormCodes: Array.isArray(store.businessFormCodes)
      ? store.businessFormCodes.filter(function(code) {
          return STORE_PROFILE_BUSINESS_FORM_CODES.includes(code);
        })
      : [],
    address: formatStoreProfileListAddress(store.location.formattedAddress),
    locationPrefecture: typeof store.location.prefecture === "string" ? store.location.prefecture : "",
    locationCity: typeof store.location.city === "string" ? store.location.city : "",
    // 無料掲載の shop.area と同じ意味(市区町村名)。カードの市町村表示・地域判定の共通部品が読む。
    area: typeof store.location.city === "string" ? store.location.city : "",
    paymentMethods: Array.isArray(store.paymentMethodCodes)
      ? store.paymentMethodCodes.filter(function(value) {
          return ALLOWED_PAYMENT_METHOD_VALUES.includes(value);
        })
      : [],
    takeout: featureCodes.includes("takeout"),
    // Phase 2D STEP 4C-2｜有効に紐付いた無料掲載のsubmission ID(お気に入りの別名)。
    linkedListingIds: Array.isArray(store.linkedListingIds)
      ? store.linkedListingIds.filter(function(id) {
          return typeof id === "string" && id !== "";
        })
      : [],
    // Phase 2D STEP 4B｜詳細用。Webサイトはhttp/httpsだけ(getSafeWebsiteUrl)、設備は許可codeだけ。
    websiteUrl: getSafeWebsiteUrl(store.websiteUrl),
    featureCodes: STORE_PROFILE_FEATURE_CODES.filter(function(code) {
      return featureCodes.includes(code);
    }),
    // 全点検No.21｜条件判定(storeMatchesConditionCodes)用。表示には使わない。
    supportedLanguageCodes: Array.isArray(store.supportedLanguageCodes)
      ? STORE_PROFILE_LANGUAGE_CODES.filter(function(code) {
          return store.supportedLanguageCodes.includes(code);
        })
      : [],
    // 並び順(新しい順)だけに使う。無い・壊れている場合は0扱い(最後)。
    createdAt: typeof store.publishedAt === "string" ? store.publishedAt : null,
    // 全点検No.18｜鮮度表示用。店主の保存時刻(公開時刻・メニュー保存時刻と新しい方を使う)。
    profileUpdatedAt: typeof store.updatedAt === "string" ? store.updatedAt : null,
    // STEP 44-A｜月額100円カスタマイズの有料の内容(サーバーが利用権限を確認した店舗だけに付く)。
    // 詳細表示に使う(鮮度表示だけは保存時刻を一覧カードにも使う)。地図・お気に入り・並び順・15kmの判定には使わない。
    custom: readStoreProfileCustom(store.custom),
    distanceKm: null
  };
}

// STEP 44-A｜有料の内容を、表示してよい形だけに整える(無い・壊れている時は null)。
// 写真はマチナウのCloudinaryの画像だけ、リンクは https だけ(サーバーと同じ条件を画面でも重ねる)。
const STORE_PROFILE_CUSTOM_LINK_TYPES = [
  "instagram",
  "website",
  "reservation",
  "x",
  "facebook",
  "tiktok",
  "youtube",
  "line",
  "other"
];

const STORE_PROFILE_CUSTOM_PHOTO_PREFIX =
  "https://res.cloudinary.com/cdhyctnp/image/upload/";

// アレルギー表示(特定原材料8品目)。サーバーの STORE_CUSTOM_ALLERGEN_CODES と一致させる。
const STORE_PROFILE_CUSTOM_ALLERGEN_CODES = [
  "shrimp",
  "crab",
  "walnut",
  "wheat",
  "buckwheat",
  "egg",
  "milk",
  "peanut"
];

function readStoreProfileCustom(custom) {
  if (!custom || typeof custom !== "object") {
    return null;
  }

  const readText = function(value) {
    return typeof value === "string" ? value.trim() : "";
  };

  const menuItems = (Array.isArray(custom.menuItems) ? custom.menuItems : [])
    .map(function(item) {
      const photoUrl = item ? readText(item.photoUrl) : "";

      return {
        name: item ? readText(item.name) : "",
        description: item ? readText(item.description) : "",
        priceText: item ? readText(item.priceText) : "",
        photoUrl: photoUrl.indexOf(STORE_PROFILE_CUSTOM_PHOTO_PREFIX) === 0 ? photoUrl : "",
        allergens: (item && Array.isArray(item.allergens) ? item.allergens : [])
          .filter(function(code) { return STORE_PROFILE_CUSTOM_ALLERGEN_CODES.includes(code); })
      };
    })
    .filter(function(item) { return item.name !== ""; });

  const links = (Array.isArray(custom.links) ? custom.links : [])
    .map(function(link) {
      return {
        type: link && STORE_PROFILE_CUSTOM_LINK_TYPES.includes(link.type) ? link.type : "",
        label: link ? readText(link.label) : "",
        url: link ? readText(link.url) : ""
      };
    })
    .filter(function(link) {
      return link.type !== "" && /^https:\/\/[^\s]+$/.test(link.url);
    });

  const story = readText(custom.story);

  if (menuItems.length === 0 && links.length === 0 && story === "") {
    return null;
  }

  return {
    menuItems: menuItems,
    links: links,
    story: story,
    // 全点検No.18｜鮮度表示用(公開中のメニュー・ストーリーの保存時刻)。
    updatedAt: typeof custom.updatedAt === "string" ? custom.updatedAt : null
  };
}

// 価格の表示整形：数字だけ（または数字の範囲）なら桁区切りと通貨記号を付ける。
// 「500円」「時価」のように文字が含まれる場合は、店主の入力をそのまま出す。
function formatShopMenuPriceText(priceText, language) {
  const raw = typeof priceText === "string" ? priceText.trim() : "";
  if (raw === "") {
    return "";
  }
  const normalized = raw
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/，/g, ",")
    .replace(/　/g, " ");
  const parts = normalized.split(/\s*(?:〜|～|~|–|-)\s*/);
  if (parts.length > 2) {
    return raw;
  }
  const numbers = [];
  for (const part of parts) {
    const digits = part.replace(/[,\s]/g, "");
    if (!/^\d+$/.test(digits)) {
      return raw;
    }
    numbers.push(Number(digits).toLocaleString("en-US"));
  }
  const joined = numbers.join(language === "en" ? "–" : "〜");
  return language === "ja" ? joined + "円" : "¥" + joined;
}

// 詳細表示の有料の内容(HTML)。登録の無い欄は見出しも出さない。文字はすべてエスケープする。
// modal-message は white-space: pre-line のため、タグの間に改行を入れない。
// menuTranslationItems は表示言語のメニューの訳(無ければ null)。日本語は主役のまま、
// 原文(名前・説明)が一致する項目にだけ訳を下へ併記する(置き換えない)。
function buildStoreProfileCustomHtml(custom, language, menuTranslationItems, storyTranslationText) {
  if (!custom) {
    return "";
  }

  const parts = [];

  if (custom.story !== "") {
    parts.push(
      '<section class="shop-custom-section">' +
        '<h3 class="shop-custom-heading">' + escapeHtml(getMachinauTranslation("shop_custom_story_heading", language)) + "</h3>" +
        '<p class="shop-custom-text">' + escapeHtml(
          typeof storyTranslationText === "string" && storyTranslationText !== ""
            ? storyTranslationText
            : custom.story
        ) + "</p>" +
      "</section>"
    );
  }

  if (custom.menuItems.length > 0) {
    const anyAllergens = custom.menuItems.some(function(item) { return item.allergens.length > 0; });
    parts.push(
      '<section class="shop-custom-section">' +
        '<h3 class="shop-custom-heading">' + escapeHtml(getMachinauTranslation("shop_custom_menu_heading", language)) + "</h3>" +
        '<ul class="shop-custom-menu">' +
        custom.menuItems.map(function(item, itemIndex) {
          const translatedMenuItem =
            language !== "ja" && Array.isArray(menuTranslationItems)
              ? menuTranslationItems.find(function(entry) {
                  return (
                    entry &&
                    entry.sourceName === item.name &&
                    entry.sourceDescription === item.description &&
                    typeof entry.name === "string" &&
                    entry.name !== ""
                  );
                })
              : null;
          return (
            '<li class="shop-custom-menu-item' + (item.photoUrl !== "" ? " has-photo" : "") + '">' +
              (item.photoUrl !== ""
                ? '<img class="shop-custom-menu-photo" src="' + escapeHtml(item.photoUrl) + '" alt="" loading="lazy">'
                : "") +
              '<div class="shop-custom-menu-body">' +
                '<div class="shop-custom-menu-head">' +
                  '<span class="shop-custom-menu-name">' + escapeHtml(item.name) + "</span>" +
                  (item.priceText !== "" ? '<span class="shop-custom-menu-price">' + escapeHtml(formatShopMenuPriceText(item.priceText, language)) + "</span>" : "") +
                "</div>" +
                (item.description !== "" ? '<p class="shop-custom-text">' + escapeHtml(item.description) + "</p>" : "") +
                (item.allergens.length > 0
                  ? '<div class="shop-custom-allergens"><p class="shop-custom-allergens-label">' + escapeHtml(getMachinauTranslation("shop_custom_allergens_heading", language)) + '</p><div class="shop-custom-allergen-chips">' +
                    item.allergens.map(function(code) {
                      return '<span class="shop-custom-allergen-chip">' + escapeHtml(getMachinauTranslation("shop_allergen_" + code, language)) + "</span>";
                    }).join("") +
                    "</div></div>"
                  : "") +
                (translatedMenuItem
                  ? '<div class="shop-custom-menu-tr"><p class="shop-custom-menu-tr-name">' + escapeHtml(translatedMenuItem.name) + "</p>" +
                    (typeof translatedMenuItem.description === "string" && translatedMenuItem.description !== ""
                      ? '<p class="shop-custom-menu-tr-desc">' + escapeHtml(translatedMenuItem.description) + "</p>"
                      : "") +
                    "</div>"
                  : "") +
              "</div>" +
            "</li>"
          );
        }).join("") +
        "</ul>" +
        (anyAllergens ? '<p class="shop-custom-allergy-note">' + escapeHtml(getMachinauTranslation("shop_custom_allergy_note", language)) + "</p>" : "") +
      "</section>"
    );
  }

  if (custom.links.length > 0) {
    parts.push(
      '<section class="shop-custom-section">' +
        '<h3 class="shop-custom-heading">' + escapeHtml(getMachinauTranslation("shop_custom_links_heading", language)) + "</h3>" +
        '<div class="shop-custom-links">' +
        custom.links.map(function(link) {
          const label = link.label !== ""
            ? link.label
            : getMachinauTranslation("store_custom_link_type_" + link.type, language);

          return (
            '<a class="shop-custom-link" href="' + escapeHtml(link.url) + '" target="_blank" rel="noopener noreferrer nofollow">' +
              escapeHtml(label) +
            "</a>"
          );
        }).join("") +
        "</div>" +
      "</section>"
    );
  }

  return parts.length > 0 ? '<div class="shop-custom">' + parts.join("") + "</div>" : "";
}

// 地域検索：正式店舗は住所の文字列ではなく、整理済みの都道府県・市区町村で完全一致させる
// (cityは地域検索の市区町村名と同じ形：政令市は「名古屋市港区」、町村は郡名なし)。
function isStoreProfileListShopInSelectedRegion(shop, region) {
  return (
    !!region &&
    shop.locationPrefecture !== "" &&
    shop.locationPrefecture === region.prefectureName &&
    shop.locationCity === region.municipalityName
  );
}

// 並び替え専用：その店が指定の都道府県・市区町村にあるかの判定（正式店舗は
// locationPrefecture/locationCity、無料掲載は住所の先頭か area で見る）。
function isShopInTownForSort(shop, prefecture, city) {
  if (typeof shop.locationCity === "string" && shop.locationCity !== "") {
    return shop.locationPrefecture === prefecture && shop.locationCity === city;
  }

  if (
    typeof shop.address === "string" &&
    shop.address.startsWith(prefecture + city)
  ) {
    return true;
  }

  return shop.area === city;
}

// 住所なし(座標なし)の正式店舗を、現在地の市区町村が活動エリアと一致する時に
// 「近く」の一覧にも出すための判定。座標のある店舗は距離判定に任せる。
function isStoreProfileListShopInCurrentArea(shop) {
  if (Number.isFinite(shop.latitude) && Number.isFinite(shop.longitude)) {
    return false;
  }

  const hierarchy = currentUserLocationHierarchy;

  if (!hierarchy || hierarchy.countryCode !== "JP") {
    return false;
  }

  const city = findOfficialMunicipalityName(hierarchy.prefecture, hierarchy.city);

  return (
    city !== "" &&
    shop.locationPrefecture === hierarchy.prefecture &&
    shop.locationCity === city
  );
}

// 今の表示条件(カテゴリー・地域検索/現在地15km)に合う正式店舗(距離つき)。
// Phase 2D STEP 4C-2｜正式店舗のお気に入り判定。sp_{storeId} か、その店舗に有効に紐付いた
// 旧無料掲載のsubmission ID(linkedListingIds)のどれかが保存されていればお気に入り。
// (無料掲載時代にハートを付けた人は、正式店舗になってもハートONのまま見える。)
function isStoreProfileShopFavorite(shop) {
  return (
    favoriteShopIds.has(shop.firestoreId) ||
    (shop.linkedListingIds || []).some(function(id) {
      return favoriteShopIds.has(id);
    })
  );
}

// 今の表示で外す無料掲載のID。通常は suppressedListingIds のとおり。「お気に入り」表示中だけは、
// 返ってきた正式店舗のうち表示できるもの(buildStoreProfileListShopがnullでない)の
// linkedListingIds(別名)で引き継がれていることが確認できるIDに限る
// (引き継ぎ先が確認できない時に、お気に入りの無料掲載を消さないため)。
function getStoreProfileSuppressedIdsForCurrentView() {
  if (selectedCategory !== "お気に入り") {
    return storeProfileSuppressedListingIds;
  }

  // STEP 47-B ③｜店主の退会で非公開にした掲載は、お気に入り表示でも外す。
  const aliased = new Set(storeProfileWithdrawnListingIds);

  storeProfileListStores.map(buildStoreProfileListShop).forEach(function(shop) {
    (shop ? shop.linkedListingIds : []).forEach(function(id) {
      if (storeProfileSuppressedListingIds.has(id)) {
        aliased.add(id);
      }
    });
  });

  return aliased;
}

// 正式店舗のカテゴリー判定(一覧・地図・お気に入り一覧で共通)。「お気に入り」は上の判定。
function storeProfileShopMatchesSelectedCategory(shop) {
  if (selectedCategory === "お気に入り") {
    return isStoreProfileShopFavorite(shop);
  }

  return (
    selectedCategory === "すべて" ||
    shopMatchesSelectedCategory(shop, selectedCategory)
  );
}

function getStoreProfileListShopsForCurrentView() {
  return storeProfileListStores
    .map(buildStoreProfileListShop)
    .filter(function(shop) {
      return shop !== null;
    })
    .map(function(shop) {
      if (
        userLatitude !== null &&
        userLongitude !== null &&
        Number.isFinite(shop.latitude) &&
        Number.isFinite(shop.longitude)
      ) {
        shop.distanceKm = calculateDistance(
          userLatitude,
          userLongitude,
          shop.latitude,
          shop.longitude
        );
      }
      return shop;
    })
    .filter(function(shop) {
      return (
        storeProfileShopMatchesSelectedCategory(shop) &&
        (selectedShopRegion
          ? isStoreProfileListShopInSelectedRegion(shop, selectedShopRegion)
          : isShopWithinNearbyCardRadius(shop) ||
            isStoreProfileListShopInCurrentArea(shop))
      );
    });
}

// 一覧カードの対象(無料掲載等)に正式店舗を合流させる。正式店舗APIの結果が無い時は、
// 受け取った一覧をそのまま返す(今までと完全に同じ)。「お気に入り」表示中も STEP 4C-2 から
// 同じ考え方で合流させる(お気に入りの正式店舗を出し、引き継がれた無料掲載は重ねて出さない)。
function mergeStoreProfilesIntoShopCardList(cardShops) {
  const storeProfileShops =
    getStoreProfileListShopsForCurrentView();
  const suppressedIds =
    getStoreProfileSuppressedIdsForCurrentView();

  if (
    storeProfileShops.length === 0 &&
    suppressedIds.size === 0
  ) {
    return cardShops;
  }

  const merged =
    cardShops
      .filter(function(shop) {
        return !suppressedIds.has(shop.firestoreId);
      })
      .concat(storeProfileShops);

  if (userLatitude !== null && userLongitude !== null) {
    // 距離順(getVisibleShops()と同じ考え方。安定ソートなので、距離が同じ・距離なし同士は
    // 既存の並びを保つ)。地域検索中はこの後、既存処理で新しい順に並べ直される。
    // 住所なし店舗(現在地の街=活動エリアで合流したもの)は表示上の距離を持たないが、
    // 並び替え専用の距離として「同じ街の座標あり店舗の一番遠い店の直後」を与え、
    // 街の外の店より後ろ・街の中の店の並びの末尾に差し込む。同じ街に座標あり店舗が
    // 無い時は先頭(同じ街の店は上の方に出す)。
    const sortDistanceByShop =
      new Map();

    const hierarchy =
      currentUserLocationHierarchy;

    const currentCity =
      hierarchy && hierarchy.countryCode === "JP"
        ? findOfficialMunicipalityName(hierarchy.prefecture, hierarchy.city)
        : "";

    let townMaxDistanceKm =
      null;

    if (currentCity !== "") {
      merged.forEach(function(shop) {
        if (
          typeof shop.distanceKm === "number" &&
          Number.isFinite(shop.distanceKm) &&
          isShopInTownForSort(shop, hierarchy.prefecture, currentCity)
        ) {
          townMaxDistanceKm =
            townMaxDistanceKm === null
              ? shop.distanceKm
              : Math.max(townMaxDistanceKm, shop.distanceKm);
        }
      });
    }

    merged.forEach(function(shop) {
      if (typeof shop.distanceKm === "number" && Number.isFinite(shop.distanceKm)) {
        sortDistanceByShop.set(shop, shop.distanceKm);
      } else if (currentCity !== "" && isStoreProfileListShopInCurrentArea(shop)) {
        sortDistanceByShop.set(
          shop,
          townMaxDistanceKm === null ? 0 : townMaxDistanceKm + 0.001
        );
      }
    });

    merged.sort(function(firstShop, secondShop) {
      const firstDistance = sortDistanceByShop.get(firstShop);
      const secondDistance = sortDistanceByShop.get(secondShop);
      const firstHasDistance = typeof firstDistance === "number" && Number.isFinite(firstDistance);
      const secondHasDistance = typeof secondDistance === "number" && Number.isFinite(secondDistance);

      if (!firstHasDistance && !secondHasDistance) {
        return 0;
      }
      if (!firstHasDistance) {
        return 1;
      }
      if (!secondHasDistance) {
        return -1;
      }
      // 距離が同じ時は新しい順 → ID の順(読み込みのたびに入れ替わらない)。
      return firstDistance - secondDistance || compareShopsForStableTie(firstShop, secondShop);
    });
  } else if (!selectedShopRegion) {
    // 現在地なし：既存どおり新しい順(同じ日時は ID の順)。
    merged.sort(compareShopsForStableTie);
  }

  return merged;
}

// Phase 2D STEP 4C-1｜地図のピンの対象に正式店舗を合流させる(updateShopMarkers専用)。
// 地図は既存どおり「カテゴリーで絞った店舗のうち座標があるもの」で、15km・地域検索の
// 制限は無料掲載にも正式店舗にもかけない(正式店舗だけ別ルールにしない)。
// 正式店舗APIの取得に成功した時だけ suppressedListingIds の無料掲載ピンを外し、
// 返ってきた正式店舗のピンを出す。失敗・異常・時間切れの時は、受け取った一覧をそのまま返す
// (今までの地図と同じ)。「お気に入り」表示中も STEP 4C-2 から同じ考え方で合流させる。
function mergeStoreProfilesIntoMapShops(mapShops) {
  const storeProfileShops =
    storeProfileListStores
      .map(buildStoreProfileListShop)
      .filter(function(shop) {
        return (
          shop !== null &&
          storeProfileShopMatchesSelectedCategory(shop)
        );
      });

  const suppressedIds =
    getStoreProfileSuppressedIdsForCurrentView();

  if (
    storeProfileShops.length === 0 &&
    suppressedIds.size === 0
  ) {
    return mapShops;
  }

  return mapShops
    .filter(function(shop) {
      return !suppressedIds.has(shop.firestoreId);
    })
    .concat(storeProfileShops);
}

// 選択中の市区町村にある正式店舗の数(カテゴリー絞り込み前)。「この地域には…」の0件判定用。
function countStoreProfileListShopsInSelectedRegion() {
  if (!selectedShopRegion) {
    return 0;
  }

  return storeProfileListStores
    .map(buildStoreProfileListShop)
    .filter(function(shop) {
      return shop !== null && isStoreProfileListShopInSelectedRegion(shop, selectedShopRegion);
    }).length;
}

// サイト全体改善 第5弾｜TOPカードの短い紹介。紹介文(表示中の言語)の最初の段落を、途中の改行をつないで
// 先頭の「📢」等の記号を除き、最初の一文(。！？!? または ". " まで)だけを使う(長さはCSSで2行までに
// 収める。全文は詳細・店舗ページで読める)。文章を作り足したり要約したりしない。紹介文が無ければ何も出さない。
function getShopCardSummaryHtml(
  message
) {
  const firstParagraph =
    String(message || "")
      .replace(/\r\n?/g, "\n")
      .split(/\n\s*\n/)
      .map(function(paragraph) {
        return paragraph
          .split("\n")
          .map(function(line) {
            return line.trim();
          })
          .filter(function(line) {
            return line !== "";
          })
          .reduce(function(joined, line) {
            if (joined === "") {
              return line;
            }
            // 英数字どうしの改行だけ空白でつなぐ(日本語の途中の改行は詰める)。
            return /[A-Za-z0-9,.]$/.test(joined) && /^[A-Za-z0-9]/.test(line)
              ? joined + " " + line
              : joined + line;
          }, "")
          .replace(/^[\s\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F]+/u, "")
          .trim();
      })
      .find(function(paragraph) {
        return paragraph !== "";
      }) || "";

  const sentenceMatch =
    firstParagraph.match(/^.+?(?:[。！？!?]|\.(?=\s|$))/u);

  const summary =
    sentenceMatch ? sentenceMatch[0] : firstParagraph;

  return summary === ""
    ? ""
    : `<p class="shop-summary">${escapeHtml(summary)}</p>`;
}

// 正式店舗カード(STEP 4A)。本部決定：「店舗が管理」＋写真・店名・カテゴリー・紹介文・
// 距離/徒歩(既存条件)・テイクアウト/支払い・住所・Googleマップ(外部リンク)だけ。
// ⚡見出し・🆕新着・営業中/閉店まで・時間文言・お気に入りは出さない(お気に入り・地図は
// STEP 4C)。カード本体と「詳細を見る」は STEP 4B から詳細表示(openShopModal)へつなぐ。
// 本文は店舗が保存した原文のまま。
// TOP・街ページ統合改善｜正式店舗のカードの鮮度の表示は、根拠がある時だけ：取得済みの近くの今だけ投稿のうち、
// 同じ店舗(カードの ID sp_{storeId} と投稿の storeId が一致)・期限内の投稿がある時だけ「今だけ投稿あり・◯時間前」
// (公開日時 publishedAt から)。無料掲載・投稿の無い店舗には何も出さない。今だけ投稿の CV・課金・表示条件には触れない。
// 16項目⑨｜正式店舗(sp_{storeId})の、取得済みの近くの今だけ投稿のうち期限内で最新のもの(無ければ null)。
// 無料掲載(sp_ でない)には紐付けない。今だけ投稿の一覧・CV・課金の判定には触れない(読むだけ)。
function findLatestActiveStoreImadakePost(shop) {
  let nearbyPosts =
    null;

  try {
    // 一覧の描画が今だけ投稿の状態の初期化より先に走った時も、例外を出さず何も出さない。
    nearbyPosts =
      imadakeNearbyPosts;
  } catch (error) {
    return null;
  }

  if (
    !shop ||
    typeof shop.firestoreId !== "string" ||
    shop.firestoreId.indexOf("sp_") !== 0 ||
    !Array.isArray(nearbyPosts)
  ) {
    return null;
  }

  const storeId =
    shop.firestoreId.slice(3);
  const now =
    Date.now();
  let latestPost =
    null;
  let latestPublishedAt =
    0;

  nearbyPosts.forEach(function(post) {
    if (!post || post.storeId !== storeId) {
      return;
    }
    const expiresAt =
      Date.parse(post.expiresAt || "");
    const publishedAt =
      Date.parse(post.publishedAt || "");
    if (
      Number.isFinite(expiresAt) &&
      expiresAt > now &&
      Number.isFinite(publishedAt) &&
      publishedAt <= now &&
      publishedAt > latestPublishedAt
    ) {
      latestPublishedAt =
        publishedAt;
      latestPost =
        post;
    }
  });

  return latestPost;
}

// 16項目⑨｜店舗の詳細から、TOP の今だけ投稿の枠のその投稿のカードへ移る(カードが無ければ枠へ)。
function scrollToImadakeCardFromShopModal(postId) {
  closeShopModal();

  const cards =
    Array.prototype.slice.call(
      document.querySelectorAll("#imadakeCardList .imadake-card[data-imadake-post-id]")
    );
  const card =
    cards.find(function(element) {
      return element.getAttribute("data-imadake-post-id") === postId;
    }) || document.getElementById("imadakeSection");

  if (!card) {
    return;
  }

  card.scrollIntoView({ behavior: "smooth", block: "center" });
  card.classList.add("imadake-card-highlight");
  setTimeout(function() {
    card.classList.remove("imadake-card-highlight");
  }, 2400);
}

// 全点検No.18｜鮮度の証明。店主が管理する店舗(無料オーナーカード＋有料店舗カード)だけに、
// 店主の最後の保存・公開・メニュー保存のうち一番新しい時刻から「○時間前に店主が更新」を出す。
// 運営の無料掲載・一般投稿・街の発見には付けない(No.16の営業時間判定と同じ線引き)。
// 表示は30日以内だけ。それより古い更新を晒すと店主を辱める形になり、鮮度の証明にもならない
// ため出さない(月額の周期=1か月以内に手入れした店だけが証明できる形)。
// 時刻が無い・壊れている・未来すぎる場合は出さない。並び順・15km・現在地ボタンには使わない。
const STORE_FRESHNESS_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

function getStoreFreshnessText(shop, language, nowMillis) {
  if (!shop || shop.listingType !== STORE_PROFILE_LIST_LISTING_TYPE) {
    return "";
  }
  const candidates = [
    shop.profileUpdatedAt,
    shop.createdAt,
    shop.custom && typeof shop.custom === "object" ? shop.custom.updatedAt : null
  ]
    .map(function(value) { return typeof value === "string" ? Date.parse(value) : NaN; })
    .filter(function(value) { return Number.isFinite(value) && value > 0; });
  if (candidates.length === 0) {
    return "";
  }
  const now = Number.isFinite(nowMillis) ? nowMillis : Date.now();
  const ageMs = now - Math.max.apply(null, candidates);
  // 端末の時計ずれで少し未来に見える分だけ許し、それ以上未来なら出さない。
  if (ageMs < -60 * 60 * 1000 || ageMs > STORE_FRESHNESS_MAX_AGE_MS) {
    return "";
  }
  const age = Math.max(0, ageMs);
  if (age < 60 * 60 * 1000) {
    return getMachinauTranslation("shop_freshness_within_hour", language);
  }
  if (age < 24 * 60 * 60 * 1000) {
    return getMachinauTranslation("shop_freshness_hours", language)
      .replace("{N}", String(Math.floor(age / (60 * 60 * 1000))));
  }
  const days = Math.floor(age / (24 * 60 * 60 * 1000));
  return days === 1
    ? getMachinauTranslation("shop_freshness_day", language)
    : getMachinauTranslation("shop_freshness_days", language).replace("{N}", String(days));
}

function getStoreImadakeChipHtml(shop, language) {
  const latestPost =
    findLatestActiveStoreImadakePost(shop);

  if (!latestPost) {
    return "";
  }

  const now =
    Date.now();
  const latestPublishedAt =
    Date.parse(latestPost.publishedAt);

  const minutesAgo =
    Math.floor((now - latestPublishedAt) / 60000);
  const agoText =
    minutesAgo < 1
      ? getMachinauTranslation("shop_time_ago_now", language)
      : minutesAgo < 60
        ? getMachinauTranslation("shop_time_ago_minutes", language).replace("{N}", String(minutesAgo))
        : getMachinauTranslation("shop_time_ago_hours", language).replace("{N}", String(Math.floor(minutesAgo / 60)));

  return `<span class="info-chip info-chip-time info-chip-imadake">${escapeHtml(
    getMachinauTranslation("shop_imadake_chip", language).replace("{AGO}", agoText)
  )}</span>`;
}

// 一覧の差別化(2026-11-15 代表決定)｜有料の内容(STEP 44-Aでは詳細だけに
// 使っていた)を、カードにも1行だけ出す。メニューの最初の1品だけを
// 「メニュー・商品：品名 価格」の形で出す(全文・写真は詳細と店舗ページで)。
function getStoreProfileMenuHighlightHtml(shop, language) {
  if (
    !shop.custom ||
    !Array.isArray(shop.custom.menuItems) ||
    shop.custom.menuItems.length === 0
  ) {
    return "";
  }

  const firstItem =
    shop.custom.menuItems[0];

  const pricePart =
    firstItem.priceText
      ? " " +
        escapeHtml(
          formatShopMenuPriceText(firstItem.priceText, language)
        )
      : "";

  return `<p class="shop-menu-highlight">🍽 ${escapeHtml(
    getMachinauTranslation(
      "shop_custom_menu_heading",
      language
    )
  )}：${escapeHtml(firstItem.name)}${pricePart}</p>`;
}

function buildStoreProfileShopCardHtml(shop, shopCardIndex) {
  const language =
    getCurrentMachinauLanguage();
  // 全点検No.18｜今だけ投稿チップが出ている時は時刻チップを重ねない。
  const imadakeChipHtml = getStoreImadakeChipHtml(shop, language);
  const freshnessText = imadakeChipHtml === "" ? getStoreFreshnessText(shop, language, Date.now()) : "";

  // SEO改善(2026-12-11代表承認)｜正式店舗カードは店舗ページへの通常の
  // リンク(a要素)を持つ。カード全体を覆うリンク(stretched link)で、
  // Googlebotが /shop/{storeId} を発見できるようにする。お気に入り・
  // 地図・詳細ボタンはリンクより手前に置き、従来どおり押せる。
  // 無料掲載カードはこの関数を通らないため、リンクは付かない。
  // 無料オーナーカード(planTier==="free")は専用ページが無く /shop/{id} が
  // 404になるため、カード本体・「今の情報を見る」ともモーダルを開く
  // (storePagePathも空になるので全面リンク・詳細リンクは付かない)。
  const isFreeOwnerCard = shop.planTier === "free";
  const displayMessage = getShopCardDisplayMessage(shop, language);
  const descriptionPending = isShopDescriptionTranslationPending(shop, language);
  const storePagePath =
    !isFreeOwnerCard &&
    typeof shop.firestoreId === "string" &&
    shop.firestoreId.indexOf("sp_") === 0 &&
    shop.firestoreId.length > 3
      ? buildStorePagePathForLanguage(shop.firestoreId.slice(3), language)
      : "";

  return `
    <article
      class="shop-card store-profile-card"
      data-shop-id="${escapeHtml(shop.firestoreId)}"
      data-listing-type="${STORE_PROFILE_LIST_LISTING_TYPE}"
      onclick="
        if (
          event.target.closest(
            'button, a'
          )
        ) {
          return;
        }

        ${isFreeOwnerCard
          ? `openShopModal('${escapeHtml(shop.firestoreId)}', 'card');`
          : `openStoreProfilePage('${escapeHtml(shop.firestoreId)}');`}
      "
    >
      ${
        storePagePath
          ? `<a class="store-profile-card-link" href="${escapeHtml(storePagePath)}" aria-label="${escapeHtml(shop.name)}" onclick="sendStoreProfileShopViewEvent('${escapeHtml(shop.firestoreId)}')"></a>`
          : ""
      }
      <div class="shop-visual ${escapeHtml(shop.visualClass)}">
        <div class="shop-badges">
          ${getStoreBusinessFormBadgeHtml(shop, language)}
          <button
            class="favorite-button ${isStoreProfileShopFavorite(shop) ? "active" : ""}"
            type="button"
            aria-label="${getMachinauTranslation("shop_favorite_aria_label", language)}"
            onclick="event.stopPropagation(); toggleFavorite('${escapeHtml(shop.firestoreId)}');"
          >
            ${isStoreProfileShopFavorite(shop) ? "♥" : "♡"}
          </button>
        </div>
        ${getShopPhotoTagsHtml(shop)}
        ${getCardVisualHtml(shop, shopCardIndex < 2)}
      </div>
      <div class="shop-body">
        <h3 class="shop-name">${escapeHtml(shop.name)}</h3>
        ${descriptionPending ? "" : getShopCardSummaryHtml(displayMessage)}
        <div class="shop-category">
          <span class="category-label ${escapeHtml(shop.visualClass)}">${escapeHtml(shop.categoryText)}</span>
        </div>
        <div class="user-post-badge-row">
          <span class="user-post-badge store-managed-badge">${escapeHtml(getMachinauTranslation("shop_store_managed_badge", language))}</span>
          ${isFreeOwnerCard
            ? `<span class="user-post-badge store-page-badge">${escapeHtml(getMachinauTranslation("shop_free_owner_card_badge", language))}</span>`
            : `<span class="user-post-badge store-page-badge">${escapeHtml(getMachinauTranslation("shop_store_page_badge", language))}</span>`}
        </div>
        <p class="shop-description">${escapeHtml(displayMessage)}</p>
        <div class="shop-info-row">
          ${
            shop.locationCity
              ? `<span class="info-chip info-chip-area">📍 ${escapeHtml(formatPlaceNameForCurrentLanguage(shop.locationCity, shop.locationPrefecture))}</span>`
              : ""
          }
          ${
            // 2026-12-22 外部レビュー指摘｜現在地未取得(距離不明)の時は
            // 距離・徒歩のチップごと隠す(「現在地未取得」「距離を確認」を並べない)。
            selectedShopRegion ||
            !Number.isFinite(shop.distanceKm)
              ? ""
              : `
                <span class="info-chip info-chip-distance">📍 ${formatDistance(shop.distanceKm)}</span>
                <span class="info-chip">🚶 ${estimateWalkingTime(shop.distanceKm)}</span>
              `
          }
          ${
            // 全点検No.16｜店主管理店舗だけの営業時間判定チップ(表示専用)。
            (function() {
              const statusText = getStoreBusinessStatusChipText(
                getStoreBusinessStatus(shop.businessHours, shop.specialHours, Date.now()),
                language
              );
              return statusText
                ? `<span class="info-chip info-chip-hours-status">${escapeHtml(statusText)}</span>`
                : "";
            })()
          }
          ${imadakeChipHtml}
          ${
            freshnessText
              ? `<span class="info-chip info-chip-time info-chip-freshness">${escapeHtml(freshnessText)}</span>`
              : ""
          }
          ${
            shop.takeout === true
              ? `<span class="info-chip">${getMachinauTranslation("shop_takeout_ok", language)}</span>`
              : ""
          }
          ${getPaymentBadgeTexts(shop)
            .map(function(paymentBadgeText) {
              return `<span class="info-chip">${paymentBadgeText}</span>`;
            })
            .join("")}
          ${getStoreProfileFeatureTexts(shop)
            .slice(0, 3)
            .map(function(featureText) {
              return `<span class="info-chip">${escapeHtml(featureText)}</span>`;
            })
            .join("")}
        </div>
        ${getStoreProfileMenuHighlightHtml(shop, language)}
        ${
          shop.address
            ? `<div class="time-limit">📍 ${getShopAddressHtml(shop.address)}</div>`
            : ""
        }
        <div class="shop-actions">
          ${
            storePagePath
              ? `<a
            class="shop-button detail-button"
            href="${escapeHtml(storePagePath)}"
            onclick="sendStoreProfileShopViewEvent('${escapeHtml(shop.firestoreId)}')"
          >
            ${getMachinauTranslation("shop_detail_button", language)}
          </a>`
              : `<button
            class="shop-button detail-button"
            type="button"
            onclick="${isFreeOwnerCard
              ? `openShopModal('${escapeHtml(shop.firestoreId)}', 'card')`
              : `openStoreProfilePage('${escapeHtml(shop.firestoreId)}')`}"
          >
            ${getMachinauTranslation("shop_detail_button", language)}
          </button>`
          }
          ${getMapButtonHtml(shop)}
        </div>
      </div>
    </article>
  `;
}

function renderShops() {
  // 表示直前にも再計算し、どの経路で届いた店舗でもジャンル表示を現在言語に揃える。
  if (Array.isArray(shops)) {
    shops.forEach(recalculateShopCategoryTextForCurrentLanguage);
  }

  const shopsList =
    document.getElementById(
      "shopsList"
    );

  if (!shopsList) {
    return;
  }

  const visibleShops =
    getVisibleShops();

  updateShopMarkers();

  updateFlashBanner();

  updateUnifiedImportantInfo();

  // ✨あなたへの提案は60秒更新・カテゴリー切替・お気に入り切替・ホーム復帰の
  // いずれでもrenderShops()経由で再評価する。selectTravelerSuggestionCandidate()
  // 自体はselectedCategoryに依存しないため、カテゴリー切替等で候補が
  // 変わることはない(依存関係を持たないだけで、無条件に再評価しても安全)。
  updateTravelerSuggestionCard();

  // 🔥今日のマチナウもFirestore読込後・60秒更新・GPS/地域確定後のいずれでも
  // renderShops()経由で再評価する(新しいタイマーは作らない)。
  updateTodayMachinauCard();

  // 街の発見の分離｜street投稿は店舗カードではなく専用セクションへ出す
  // (地図・提案等、店舗カード以外の既存の扱いは変えない)。
  renderStreetDiscoverySection();

  // 店舗カード描画専用の配列。getVisibleShops()自体・updateShopMarkers()・
  // updateFlashBanner()・updateUnifiedImportantInfo()はすべてvisibleShops
  // (またはgetVisibleShops()の独自呼び出し)を無変更のまま使い続けるため、
  // この配列を絞り込んでもMap・提案・重要情報には一切影響しない。
  // postType==="admin"(AI自動投稿・運営手動投稿・authorTypeなしの旧admin投稿を
  // 含む全て)を店舗一覧から除外する(TOP・見つける全件表示のどちらでも)。
  // 「今、近くで楽しめる場所」は、現在地が分かっている場合は現在地から
  // 半径15km以内(境界ちょうどを含む)の店舗・施設だけを対象にする(正式仕様)。
  // 距離はgetVisibleShops()が計算済みのdistanceKmをそのまま使い、座標が無く
  // 距離が分からない店舗は15km以内と確認できないため対象外とする。件数の
  // 上限は設けない(通常6件、「もっと見る」で15km以内を全件)。現在地が
  // まだ分からない間は従来どおり全店舗を対象にする。
  // 地域から探す｜市区町村を選んでいる間だけ、15kmの代わりにその市区町村で
  // 絞り、現在地からの距離ではなく新しい順(createdAt降順)に並べる。
  // Phase 2D STEP 4A｜一覧カードの対象にだけ正式店舗を合流させ、正式店舗APIの取得に
  // 成功した時だけ、正式店舗へ引き継がれた無料掲載を外す(mergeStoreProfilesIntoShopCardList)。
  const adminExcludedShops = mergeStoreProfilesIntoShopCardList(
    visibleShops
      .filter(
        function(shop) {
          return (
            shop.postType !==
              "admin" &&
            shop.submissionType !==
              "street" &&
            (
              selectedShopRegion
                ? isShopInSelectedShopRegion(
                    shop,
                    selectedShopRegion
                  )
                : isShopWithinNearbyCardRadius(
                    shop
                  )
            )
          );
        }
      )
  );

  if (selectedShopRegion) {
    adminExcludedShops.sort(
      function(firstShop, secondShop) {
        return (
          getDateValue(
            secondShop.createdAt
          ) -
          getDateValue(
            firstShop.createdAt
          )
        );
      }
    );
  }

  updateShopsSectionRegionUi();

  // isShowingAllShopCardsがfalseならTOP用に先頭6件だけ、
  // trueなら見つける全件表示としてadminExcludedShopsをそのまま使う。
  const topShopCardCandidates =
    isShowingAllShopCards
      ? adminExcludedShops
      : adminExcludedShops.slice(
          0,
          6
        );

  // 多言語化 Phase B｜実際に画面へ描画される店舗IDだけを覚えておく
  // (fetchShopTranslationsForVisibleShops()が「今表示されている店舗」
  // だけを対象に翻訳を取得するため。見えていない店舗まで一気に翻訳しない)。
  lastRenderedShopCardIds =
    topShopCardCandidates.map(
      function(shop) {
        return shop.firestoreId;
      }
    );

  const shopsSectionElement =
    document.getElementById(
      "shopsSection"
    );

  if (shopsSectionElement) {
    shopsSectionElement.classList.toggle(
      "shops-show-all",
      isShowingAllShopCards
    );
  }

  const shopMoreButton =
    document.getElementById(
      "shopMoreButton"
    );

  // 7件以上ある間は、通常表示では「もっと見る」、全件表示では「閉じる」を出す。
  // 言語切替(data-i18nの一括置換)でも正しい文言になるよう、文字を直接
  // 固定せず参照する翻訳キーを状態に合わせて切り替える。
  if (shopMoreButton) {
    const shopMoreButtonTranslationKey =
      isShowingAllShopCards
        ? "close_button"
        : "more_button";

    shopMoreButton.setAttribute(
      "data-i18n",
      shopMoreButtonTranslationKey
    );

    shopMoreButton.textContent =
      getMachinauTranslation(
        shopMoreButtonTranslationKey,
        getCurrentMachinauLanguage()
      );

    shopMoreButton.style.display =
      adminExcludedShops.length > 6
        ? ""
        : "none";
  }

  if (
    topShopCardCandidates.length ===
    0
  ) {
    // 読み込み中は「ありません」と出さず、読み込み中とだけ出す。
    if (!shopListingsLoaded) {
      shopsList.innerHTML = `
      <div class="sample-notice">
        ${getMachinauTranslation(
          "shops_loading",
          getCurrentMachinauLanguage()
        )}
      </div>
    `;

      return;
    }

    // サイト全体改善 A｜現在地から15km以内に1件も無い時(カテゴリー「すべて」)は、カテゴリーの
    // 問題ではないため距離の案内と「地域から探す」への導線を出す(15km・距離順の判定は変えない)。
    const nearbyEmpty =
      !selectedShopRegion &&
      selectedCategory === "すべて" &&
      userLatitude !== null;
    shopsList.innerHTML = `
      <div class="sample-notice">
        ${getMachinauTranslation(
          selectedShopRegion &&
            countShopsInSelectedShopRegion() +
              countStoreProfileListShopsInSelectedRegion() === 0
            ? "shops_region_empty"
            : nearbyEmpty
              ? "shops_nearby_empty"
              : "shop_empty_category_notice",
          getCurrentMachinauLanguage()
        )}
        ${nearbyEmpty
          ? `<button type="button" class="shops-empty-area-button" onclick="openAreaSearchFromShopsEmpty()">${escapeHtml(getMachinauTranslation("shops_nearby_empty_area_button", getCurrentMachinauLanguage()))}</button>`
          : ""}
      </div>
    `;

    return;
  }

  const shopCardsHtml =
    topShopCardCandidates
      .map(
        function(shop, shopCardIndex) {
          // Phase 2D STEP 4A｜正式店舗は専用カード(無料掲載のカードは下で従来どおり)。
          if (shop.listingType === STORE_PROFILE_LIST_LISTING_TYPE) {
            return buildStoreProfileShopCardHtml(shop, shopCardIndex);
          }

          const isFavorite =
            favoriteShopIds.has(
              shop.firestoreId
            );

          // 多言語化 Phase B｜翻訳キャッシュ(shop.translatedMessages)が
          // あればそれを表示し、無ければ原文(日本語)のまま表示する。
          // 翻訳の取得はfetchShopTranslationsForVisibleShops()が別途行う。
          const currentCardLanguage =
            getCurrentMachinauLanguage();

          const displayMessage =
            getShopCardDisplayMessage(shop, currentCardLanguage);
          const descriptionPending =
            isShopDescriptionTranslationPending(shop, currentCardLanguage);

          const expiryDisplayText =
            getExpiryDisplayText(
              shop
            );

          const isAdminPost =
            shop.postType ===
            "admin";

          const businessStatus =
            isAdminPost
              ? { text: "", isOpen: null }
              : getBusinessStatus(
                  shop
                );

          const businessStatusColor =
            businessStatus.isOpen ===
            false
              ? "#d9534f"
              : "var(--green)";

          const businessClosingText =
            isAdminPost
              ? ""
              : getBusinessClosingText(
                  shop
                );

          const businessRemainingMinutes =
            isAdminPost
              ? null
              : getBusinessRemainingMinutes(
                  shop
                );

          let businessClosingChipStyle =
            "";

          if (
            businessRemainingMinutes !==
              null &&
            businessRemainingMinutes <=
              30
          ) {
            businessClosingChipStyle =
              "color: #d9534f; " +
              "border-color: rgba(217, 83, 79, 0.3); " +
              "background: rgba(217, 83, 79, 0.08);";
          } else if (
            businessRemainingMinutes !==
              null &&
            businessRemainingMinutes <=
              120
          ) {
            businessClosingChipStyle =
              "color: #e67e22; " +
              "border-color: rgba(230, 126, 34, 0.3); " +
              "background: rgba(230, 126, 34, 0.08);";
          }

          const businessClosedMessage =
            isAdminPost
              ? ""
              : getBusinessClosedMessage(
                  shop
                );

          return `
            <article
              class="shop-card ${
                isAdminPost
                  ? "admin-post-card"
                  : ""
              }"
              data-shop-id="${escapeHtml(
                shop.firestoreId
              )}"
              onclick="
                if (
                  event.target.closest(
                    'button, a'
                  )
                ) {
                  return;
                }
                openShopModal(
                  '${escapeHtml(
                    shop.firestoreId
                  )}',
                  '${isShowingAllShopCards ? "full_list" : "card"}'
                )
              "
            >

              <div
                class="
                  shop-visual
                  ${escapeHtml(
                    shop.visualClass
                  )}
                "
              >

                <div class="shop-badges">

                  <span></span>

                  <button
                    class="
                      favorite-button
                      ${
                        isFavorite
                          ? "active"
                          : ""
                      }
                    "
                    type="button"
                    aria-label="${getMachinauTranslation(
                      "shop_favorite_aria_label",
                      getCurrentMachinauLanguage()
                    )}"
                    onclick="
                      event.stopPropagation();
                      toggleFavorite(
                        '${escapeHtml(
                          shop.firestoreId
                        )}'
                      )
                    "
                  >
                    ${
                      isFavorite
                        ? "♥"
                        : "♡"
                    }
                  </button>

                </div>

                ${getShopPhotoTagsHtml(
                  shop
                )}

                ${getCardVisualHtml(
                  shop,
                  shopCardIndex < 2
                )}

              </div>

              <div class="shop-body">

                <h3 class="shop-name">
                  ${escapeHtml(
                    shop.name
                  )}
                </h3>

                ${
                  // 2026-11-08 TOP店舗カードの刷新｜見出し(⚡見出し)は写真の上から店名の下の1行へ(絵文字なし)。
                  // 2026-12-21 外部レビュー指摘｜運営掲載は title に市区町村名だけが
                  // 入っており、店名の下に日本語地名のまま出ていた。地名は下の
                  // info-row のチップ(正式店舗カードと同じ位置・表示言語変換)に
                  // 一本化し、見出しとしては出さない。
                  typeof shop.badge === "string" &&
                  shop.badge.trim() !== "" &&
                  shop.badge.trim() !== (typeof shop.area === "string" ? shop.area.trim() : "")
                    ? `<p class="shop-headline">${escapeHtml(shop.badge)}</p>`
                    : ""
                }

                ${
                  // サイト全体改善 第5弾｜紹介文の最初の一文を短い紹介として出す(2行まで)。
                  // 訳の取得中は短い紹介を出さず、本文側の「読み込んでいます…」だけにする。
                  descriptionPending ? "" : getShopCardSummaryHtml(displayMessage)
                }

                <div class="shop-category">

                  <span class="category-label ${escapeHtml(shop.visualClass)}">
                    ${escapeHtml(
                      shop.categoryText
                    )}
                  </span>

                  ${
                    isAdminPost
                      ? `
                        <span class="admin-post-badge">
                          ${getMachinauTranslation(
                            "shop_admin_badge",
                            getCurrentMachinauLanguage()
                          )}
                        </span>
                      `
                      : businessStatus.text
                        ? `
                          <span
                            class="open-status"
                            style="color: ${businessStatusColor};"
                          >
                            ●
                            ${escapeHtml(
                              businessStatus.text
                            )}
                          </span>
                        `
                        : ""
                  }

                </div>

                ${
                  isAdminPost
                    ? ""
                    : shop.isPermanentAd
                      ? // 一覧の差別化(2026-11-15 代表決定)｜無料の常設掲載の印は「店舗広告」ではなく運営掲載の印(shop_admin_badge)にそろえる。「広告」と読める印は、専用ページのある有料店舗の「専用ページあり」に役割を移した。
                        `
                        <div class="user-post-badge-row">
                          <span class="user-post-badge">
                            ${getMachinauTranslation(
                              "shop_admin_badge",
                              getCurrentMachinauLanguage()
                            )}
                          </span>
                        </div>
                      `
                      : shop.publisherType === "verified_shop"
                        ? `
                          <div class="user-post-badge-row">
                            <span class="user-post-badge">
                              ${getMachinauTranslation(
                                "shop_verified_badge",
                                getCurrentMachinauLanguage()
                              )}
                            </span>
                          </div>
                        `
                        : `
                      <div class="user-post-badge-row">
                        <span class="user-post-badge">
                          ${getMachinauTranslation(
                            "shop_user_post_badge",
                            getCurrentMachinauLanguage()
                          )}
                        </span>
                      </div>
                    `
                }

                <p class="shop-description">
                  ${escapeHtml(
                    displayMessage
                  )}
                </p>

                <div class="shop-info-row">

                  ${
                    // 2026-12-21 外部レビュー指摘｜地名は正式店舗カードと同じ
                    // info-row のチップで、表示言語に変換して出す(位置を揃える)。
                    typeof shop.area === "string" && shop.area.trim() !== ""
                      ? `<span class="info-chip info-chip-area">📍 ${escapeHtml(formatPlaceNameForCurrentLanguage(shop.area.trim()))}</span>`
                      : ""
                  }

                  ${
                    // サイト全体改善 第5弾｜実際の掲載期限がある時だけ残り時間を出す(期限の無い掲載に「新着」と出さない)。
                    expiryDisplayText
                      ? `<span class="info-chip info-chip-time">${escapeHtml(expiryDisplayText)}</span>`
                      : ""
                  }

                  ${
                    // 地域から探す｜選んだ街の表示中は現在地からの距離で
                    // 探していないため、距離・徒歩時間は出さない。
                    // 現在地未取得(距離不明)の時も距離系チップごと隠す
                    // (2026-12-22 外部レビュー指摘)。
                    selectedShopRegion ||
                    !Number.isFinite(shop.distanceKm)
                      ? ""
                      : `
                  <span class="info-chip info-chip-distance">
                    📍
                    ${formatDistance(
                      shop.distanceKm
                    )}
                  </span>

                  <span class="info-chip">
                    🚶
                    ${estimateWalkingTime(
                      shop.distanceKm
                    )}
                  </span>
                      `
                  }

                  ${
                    businessClosingText
                      ? `
                        <span
                          class="info-chip"
                          style="${businessClosingChipStyle}"
                        >
                          ${escapeHtml(
                            businessClosingText
                          )}
                        </span>
                      `
                      : ""
                  }

                  ${
                    shop.takeout === true
                      ? `
                        <span class="info-chip">
                          ${getMachinauTranslation(
                            "shop_takeout_ok",
                            getCurrentMachinauLanguage()
                          )}
                        </span>
                      `
                      : ""
                  }

                  ${getPaymentBadgeTexts(
                    shop
                  )
                    .map(
                      function(paymentBadgeText) {
                        return `
                          <span class="info-chip">
                            ${paymentBadgeText}
                          </span>
                        `;
                      }
                    )
                    .join("")}

                </div>

                ${
                  shop.address
                    ? `
                      <div class="time-limit">
                        📍
                        ${getShopAddressHtml(
                          shop.address
                        )}
                      </div>
                    `
                    : ""
                }

                ${
                  isAdminPost
                    ? ""
                    : `
                      <div class="time-limit">
                        ${escapeHtml(
                          shop.timeMessage
                        )}
                      </div>
                    `
                }

                ${
                  businessClosedMessage
                    ? `
                      <div class="time-limit">
                        ${escapeHtml(
                          businessClosedMessage
                        )}
                      </div>
                    `
                    : ""
                }

                <div class="shop-actions">

                  <button
                    class="
                      shop-button
                      detail-button
                    "
                    type="button"
                    onclick="
                      openShopModal(
                        '${escapeHtml(
                          shop.firestoreId
                        )}',
                        '${isShowingAllShopCards ? "full_list" : "card"}'
                      )
                    "
                  >
                    ${getMachinauTranslation(
                      "shop_detail_button",
                      getCurrentMachinauLanguage()
                    )}
                  </button>

                  ${getMapButtonHtml(
                    shop
                  )}

                  ${getSourceLinkButtonHtml(
                    shop
                  )}

                </div>

              </div>

            </article>
          `;
        }
      )
      .join("");

  // 画像UX改善Phase2｜カテゴリー切替・お気に入り切替・60秒ごとの
  // 期限表示更新タイマー(startExpiryDisplayRefreshTimer)等、renderShops()は
  // 高頻度に呼ばれるが、その都度shopsList.innerHTMLを丸ごと作り直すと、
  // 内容が変わっていない店舗カードの<img>まで毎回作り直され、
  // 同じ写真が一瞬ちらつく原因になる。内容(HTML)が前回と一致する
  // カードはDOMノードをそのまま使い回すことで、無駄な再描画を減らす
  // (GPS取得直後の距離順並び替えは、GPS成功時のコールバック側で
  // 別途「並び替え中」の遷移を挟んでおり、そちらで対応済み)。
  renderShopCardsHtmlIntoList(
    shopsList,
    shopCardsHtml
  );

  // 多言語化 Phase B｜日本語以外が選択されている場合だけ、今回描画した
  // 店舗のうち未翻訳のものをまとめて1回のリクエストで取得する
  // (既に翻訳済み・取得中のものは内部でスキップされ、重複実行しない)。
  refreshShopTranslationsIfNeeded();
}

// renderShops()専用。data-shop-id属性を持つ新しいHTML文字列を、
// 前回描画時と内容が一致するカードは既存DOMノードを再利用しながら
// 反映する。data-shop-id属性が無いノードは常に新規ノードを使う
// (フォールバック、既存の描画結果を壊さない)。
let lastRenderedShopCardHtmlById =
  new Map();

function renderShopCardsHtmlIntoList(
  container,
  cardsHtml
) {
  const temporaryContainer =
    document.createElement(
      "div"
    );

  temporaryContainer.innerHTML =
    cardsHtml;

  const existingNodesByShopId =
    new Map();

  Array.prototype.forEach.call(
    container.children,
    function(existingNode) {
      const shopId =
        existingNode.getAttribute &&
        existingNode.getAttribute(
          "data-shop-id"
        );

      if (shopId) {
        existingNodesByShopId.set(
          shopId,
          existingNode
        );
      }
    }
  );

  const fragment =
    document.createDocumentFragment();

  const nextRenderedHtmlById =
    new Map();

  // temporaryContainer.childrenはライブなコレクションで、newNodeをfragmentへ
  // 移すたびに要素が減り、次のカードが飛ばされてしまう(6件中3件しか描画
  // されない等)。ループ前に配列へコピーして全カードを確実に処理する。
  Array.from(
    temporaryContainer.children
  ).forEach(
    function(newNode) {
      const shopId =
        newNode.getAttribute(
          "data-shop-id"
        );

      const newNodeHtml =
        newNode.outerHTML;

      if (shopId) {
        nextRenderedHtmlById.set(
          shopId,
          newNodeHtml
        );
      }

      const existingNode =
        shopId
          ? existingNodesByShopId.get(
              shopId
            )
          : null;

      const previousNodeHtml =
        shopId
          ? lastRenderedShopCardHtmlById.get(
              shopId
            )
          : null;

      if (
        existingNode &&
        previousNodeHtml ===
          newNodeHtml
      ) {
        fragment.appendChild(
          existingNode
        );
      } else {
        fragment.appendChild(
          newNode
        );
      }
    }
  );

  container.replaceChildren(
    fragment
  );

  lastRenderedShopCardHtmlById =
    nextRenderedHtmlById;
}

function renderFavoriteList() {
  const favoriteList =
    document.getElementById("favoriteList");

  if (!favoriteList) {
    return;
  }

  // Phase 2D STEP 4C-2｜お気に入りの正式店舗(sp_ または linkedListingIds で判定)を合流させる。
  // 正式店舗APIの取得に成功し、その無料掲載が正式店舗へ引き継がれている(suppressedListingIds)時は、
  // 無料掲載の位置に正式店舗を出し、無料掲載は重ねて出さない。APIが失敗・正式店舗が返らない時は
  // 今までどおり無料掲載だけ(保存済みの旧submission IDで戻る)。
  const favoriteStoreProfileShops =
    storeProfileListStores
      .map(buildStoreProfileListShop)
      .filter(function (shop) {
        return shop !== null && isStoreProfileShopFavorite(shop);
      });
  const placedStoreProfileIds = new Set();
  const favoriteShops = [];

  shops.forEach(function (shop) {
    if (!favoriteShopIds.has(shop.firestoreId)) {
      return;
    }

    if (!storeProfileSuppressedListingIds.has(shop.firestoreId)) {
      favoriteShops.push(shop);
      return;
    }

    const replacement = favoriteStoreProfileShops.find(function (storeProfileShop) {
      return (storeProfileShop.linkedListingIds || []).includes(shop.firestoreId);
    });

    if (!replacement) {
      // 引き継ぎ先の正式店舗が確認できない時は、お気に入りの無料掲載を消さずに出す。
      // STEP 47-B ③｜ただし店主の退会で非公開にした掲載は出さない(運営の確認なしに自動で戻さない)。
      if (!storeProfileWithdrawnListingIds.has(shop.firestoreId)) {
        favoriteShops.push(shop);
      }
      return;
    }

    if (!placedStoreProfileIds.has(replacement.firestoreId)) {
      placedStoreProfileIds.add(replacement.firestoreId);
      favoriteShops.push(replacement);
    }
  });

  favoriteStoreProfileShops.forEach(function (storeProfileShop) {
    if (!placedStoreProfileIds.has(storeProfileShop.firestoreId)) {
      placedStoreProfileIds.add(storeProfileShop.firestoreId);
      favoriteShops.push(storeProfileShop);
    }
  });

  travelBoxShareShopIds =
    favoriteShops.map(function (shop) {
      return String(shop.firestoreId || "");
    });
  updateTravelBoxShareLimit();
  if (favoriteShops.length === 0) {
    favoriteList.innerHTML =
      "<p>" +
      getMachinauTranslation(
        "mypage_favorite_empty",
        getCurrentMachinauLanguage()
      ) +
      "</p>";
    return;
  }

  favoriteList.innerHTML =
    favoriteShops
      .map(function (shop) {
        const firstImageUrl =
          shop.imageUrls &&
          shop.imageUrls.length > 0
            ? shop.imageUrls[0]
            : "";

        const visualHtml = firstImageUrl
          ? `
            <img
              src="${escapeHtml(
                buildOptimizedImageUrl(
                  firstImageUrl,
                  { width: OPTIMIZED_IMAGE_WIDTH_FAVORITE_LIST }
                )
              )}"
              alt="${getMachinauTranslation(
                "shop_image_alt",
                getCurrentMachinauLanguage()
              ).replace(
                "{SHOP_NAME}",
                escapeHtml(shop.name)
              )}"
              loading="lazy"
              onerror="handleBrokenImage(this)"
              style="
                width: 100%;
                height: 100%;
                object-fit: cover;
              "
            >
          `
          : `
            <span class="shop-emoji">🌺</span>
          `;

        return `
          <div class="favorite-list-item">
            <div
              class="favorite-list-visual"
              style="
                position: relative;
                width: 100%;
                aspect-ratio: 4 / 3;
                overflow: hidden;
                display: flex;
                align-items: center;
                justify-content: center;
              "
            >
              ${visualHtml}
            </div>
            <strong>${escapeHtml(shop.name)}</strong>
            <p>${escapeHtml(
              // Phase 2D STEP 4C-2｜正式店舗には無料掲載の見出し(title)が無いため「店舗が管理」。
              shop.listingType === STORE_PROFILE_LIST_LISTING_TYPE
                ? getMachinauTranslation("shop_store_managed_badge", getCurrentMachinauLanguage())
                : shop.title
            )}</p>
            <div class="shop-actions">
              <button
                class="shop-button detail-button"
                type="button"
                onclick="
                  openShopModal(
                    '${escapeHtml(shop.firestoreId)}',
                    'favorite'
                  )
                "
              >
                ${getMachinauTranslation(
                  "shop_detail_button",
                  getCurrentMachinauLanguage()
                )}
              </button>
            </div>
          </div>
        `;
      })
      .join("");
}
function selectCategory(
  category,
  button
) {
  selectedCategory =
    category;
  selectedBusinessForm =
    null;

  document
    .querySelectorAll(
      ".category-button"
    )
    .forEach(
      function(
        categoryButton
      ) {
        categoryButton
          .classList
          .remove(
            "active"
          );
      }
    );

  if (button) {
    button
      .classList
      .add(
        "active"
      );
  }

  renderShops();
}

// 2026-11-21追加｜形態タグのチップ。カテゴリーの絞り込みを解除して形態で絞る
// (カテゴリーに戻る時はカテゴリーか「すべて」のチップを押す)。
function selectBusinessForm(
  code,
  button
) {
  if (
    !STORE_PROFILE_BUSINESS_FORM_CODES.includes(
      code
    )
  ) {
    return;
  }

  selectedBusinessForm =
    code;
  selectedCategory =
    "すべて";

  document
    .querySelectorAll(
      ".category-button"
    )
    .forEach(
      function(
        categoryButton
      ) {
        categoryButton
          .classList
          .remove(
            "active"
          );
      }
    );

  if (button) {
    button
      .classList
      .add(
        "active"
      );
  }

  renderShops();
}

function toggleFavorite(
  firestoreId
) {
  // Phase 2D STEP 4C-2｜正式店舗のハートは、sp_{storeId}と、その店舗に有効に紐付いた旧無料掲載の
  // submission ID(linkedListingIds)をまとめて保存/削除する(正式店舗が後で非公開になっても、
  // 旧無料掲載のお気に入りとして戻れるように)。保存内容を変えるのは利用者が押した時だけ。
  const storeProfileShop =
    findStoreProfileListShopForModal(
      firestoreId
    );

  if (storeProfileShop) {
    const ids =
      [storeProfileShop.firestoreId].concat(
        storeProfileShop.linkedListingIds || []
      );
    const turnOff =
      isStoreProfileShopFavorite(
        storeProfileShop
      );

    ids.forEach(function(id) {
      if (turnOff) {
        favoriteShopIds.delete(id);
      } else {
        favoriteShopIds.add(id);
      }
    });
    sendMachinauAnalyticsEvent(
      turnOff ? "favorite_remove" : "favorite_add",
      { content_type: "shop", listing_type: "store_profile", shop_id: firestoreId }
    );

    localStorage.setItem(
      "machinauFavoriteShopIds",
      JSON.stringify(
        Array.from(
          favoriteShopIds
        )
      )
    );

    renderShops();
    renderFavoriteList();
    return;
  }

  const favoriteTurnOff =
    favoriteShopIds.has(
      firestoreId
    );
  if (favoriteTurnOff) {
    favoriteShopIds.delete(
      firestoreId
    );
  } else {
    favoriteShopIds.add(
      firestoreId
    );
  }
  sendMachinauAnalyticsEvent(
    favoriteTurnOff ? "favorite_remove" : "favorite_add",
    { content_type: "shop", listing_type: "free_listing", shop_id: firestoreId }
  );
localStorage.setItem(
  "machinauFavoriteShopIds",
  JSON.stringify(
    Array.from(
      favoriteShopIds
    )
  )
);
  renderShops();
}

function removeModalSlider() {
  const oldSlider =
    document.getElementById(
      "machinauModalSlider"
    );

  if (oldSlider) {
    oldSlider.remove();
  }

  const modalEmoji =
    document.getElementById(
      "modalEmoji"
    );

  if (modalEmoji) {
    modalEmoji.style.display =
      "";
  }

  currentModalImages =
    [];

  currentModalImageIndex =
    0;

  modalTouchStartX =
    null;

  modalTouchEndX =
    null;

  modalSlideChanging =
    false;
}

function createSliderButton(
  buttonText,
  ariaLabel,
  side
) {
  const button =
    document.createElement(
      "button"
    );

  button.type =
    "button";

  button.textContent =
    buttonText;

  button.setAttribute(
    "aria-label",
    ariaLabel
  );

  button.style.position =
    "absolute";

  button.style.top =
    "50%";

  button.style[side] =
    "12px";

  button.style.zIndex =
    "8";

  button.style.width =
    "42px";

  button.style.height =
    "42px";

  button.style.display =
    "grid";

  button.style.placeItems =
    "center";

  button.style.padding =
    "0";

  button.style.border =
    "none";

  button.style.borderRadius =
    "50%";

  button.style.background =
    "rgba(7, 26, 51, 0.72)";

  button.style.color =
    "#ffffff";

  button.style.fontSize =
    "22px";

  button.style.fontWeight =
    "900";

  button.style.cursor =
    "pointer";

  button.style.transform =
    "translateY(-50%)";

  button.style.boxShadow =
    "0 6px 18px rgba(0, 0, 0, 0.2)";

  button.style.transition =
    "transform 0.2s, background 0.2s";

  button.addEventListener(
    "mouseenter",
    function() {
      button.style.background =
        "rgba(7, 26, 51, 0.92)";
    }
  );

  button.addEventListener(
    "mouseleave",
    function() {
      button.style.background =
        "rgba(7, 26, 51, 0.72)";
    }
  );

  return button;
}

function createModalSlider() {
  const modalVisual =
    document.getElementById(
      "modalVisual"
    );

  const modalEmoji =
    document.getElementById(
      "modalEmoji"
    );

  if (
    !modalVisual ||
    !modalEmoji ||
    currentModalImages.length ===
      0
  ) {
    return;
  }


  modalEmoji.style.display =
    "none";

  modalVisual.style.position =
    "relative";

  modalVisual.style.overflow =
    "hidden";

  modalVisual.style.backgroundImage =
    "none";

  modalVisual.style.touchAction =
    "pan-y";

  currentModalImageIndex =
    0;

  const slider =
    document.createElement(
      "div"
    );

  slider.id =
    "machinauModalSlider";

  slider.style.position =
    "absolute";

  slider.style.inset =
    "0";

  slider.style.zIndex =
    "4";

  slider.style.overflow =
    "hidden";

  slider.style.background =
    "#e9f1f5";

  const image =
    document.createElement(
      "img"
    );

  image.id =
    "machinauModalSlideImage";

  image.alt =
    getMachinauTranslation(
      "modal_slider_image_alt",
      getCurrentMachinauLanguage()
    );

  image.draggable =
    false;

  image.style.position =
    "absolute";

  image.style.inset =
    "0";

  image.style.width =
    "100%";

  image.style.height =
    "100%";

  image.style.display =
    "block";

  // 画像UX改善Phase2｜詳細モーダルは「写真全体を見る」ことを優先するため
  // coverからcontainへ変更(.modal-visualの背景色#e9f1f5が余白として
  // 自然に見える。CSS側の高さもmin(58vh,440px)へ拡張済み)。
  image.style.objectFit =
    "contain";

  image.onerror =
    function() {
      handleBrokenImage(
        image
      );
    };

  image.style.userSelect =
    "none";

  image.style.transition =
    "opacity 0.24s ease, transform 0.28s ease";

  slider.appendChild(
    image
  );

  const counter =
    document.createElement(
      "div"
    );

  counter.id =
    "machinauModalImageCounter";

  counter.style.position =
    "absolute";

  counter.style.top =
    "12px";

  counter.style.right =
    "12px";

  counter.style.zIndex =
    "9";

  counter.style.padding =
    "6px 10px";

  counter.style.borderRadius =
    "999px";

  counter.style.background =
    "rgba(7, 26, 51, 0.76)";

  counter.style.color =
    "#ffffff";

  counter.style.fontSize =
    "11px";

  counter.style.fontWeight =
    "900";

  counter.style.pointerEvents =
    "none";

  slider.appendChild(
    counter
  );

  const dots =
    document.createElement(
      "div"
    );

  dots.id =
    "machinauModalSliderDots";

  dots.style.position =
    "absolute";

  dots.style.right =
    "60px";

  dots.style.bottom =
    "13px";

  dots.style.left =
    "60px";

  dots.style.zIndex =
    "9";

  dots.style.display =
    "flex";

  dots.style.alignItems =
    "center";

  dots.style.justifyContent =
    "center";

  dots.style.gap =
    "7px";

  currentModalImages.forEach(
    function(
      imageUrl,
      index
    ) {
      const dot =
        document.createElement(
          "button"
        );

      dot.type =
        "button";

      dot.setAttribute(
        "aria-label",
        getMachinauTranslation(
          "slider_dot_button",
          getCurrentMachinauLanguage()
        ).replace(
          "{N}",
          index + 1
        )
      );

      dot.dataset.index =
        String(index);

      dot.style.width =
        "9px";

      dot.style.height =
        "9px";

      dot.style.padding =
        "0";

      dot.style.border =
        "2px solid rgba(255, 255, 255, 0.95)";

      dot.style.borderRadius =
        "50%";

      dot.style.background =
        index === 0
          ? "#ffffff"
          : "rgba(7, 26, 51, 0.55)";

      dot.style.cursor =
        "pointer";

      dot.style.boxShadow =
        "0 2px 7px rgba(0, 0, 0, 0.22)";

      dot.style.transition =
        "transform 0.2s, background 0.2s";

      dot.addEventListener(
        "click",
        function(event) {
          event.stopPropagation();

          const selectedIndex =
            Number(
              dot.dataset.index
            );

          const direction =
            selectedIndex >
            currentModalImageIndex
              ? 1
              : -1;

          showModalSlide(
            selectedIndex,
            direction
          );
        }
      );

      dots.appendChild(
        dot
      );
    }
  );

  slider.appendChild(
    dots
  );

  if (
    currentModalImages.length >
    1
  ) {
    const previousButton =
      createSliderButton(
        "‹",
        getMachinauTranslation(
          "slider_prev_button",
          getCurrentMachinauLanguage()
        ),
        "left"
      );

    previousButton.id =
      "machinauModalPreviousButton";

    previousButton.addEventListener(
      "click",
      function(event) {
        event.stopPropagation();

        showPreviousModalSlide();
      }
    );

    slider.appendChild(
      previousButton
    );

    const nextButton =
      createSliderButton(
        "›",
        getMachinauTranslation(
          "slider_next_button",
          getCurrentMachinauLanguage()
        ),
        "right"
      );

    nextButton.id =
      "machinauModalNextButton";

    nextButton.addEventListener(
      "click",
      function(event) {
        event.stopPropagation();

        showNextModalSlide();
      }
    );

    slider.appendChild(
      nextButton
    );
  }

  slider.addEventListener(
    "touchstart",
    function(event) {
      if (
        event.touches.length !==
        1
      ) {
        return;
      }

      modalTouchStartX =
        event.touches[0]
          .clientX;

      modalTouchEndX =
        modalTouchStartX;
    },
    {
      passive: true
    }
  );

  slider.addEventListener(
    "touchmove",
    function(event) {
      if (
        event.touches.length !==
        1
      ) {
        return;
      }

      modalTouchEndX =
        event.touches[0]
          .clientX;
    },
    {
      passive: true
    }
  );

  slider.addEventListener(
    "touchend",
    function() {
      handleModalSwipe();
    }
  );

  modalVisual.appendChild(
    slider
  );

  updateModalSliderDisplay();
}

// 画像UX改善Phase2｜次画像/前画像への切替を速くするため、現在表示中の
// 1枚に加えて隣接する最大2枚(次・前)だけをブラウザキャッシュへ
// 先読みする。全件一括プリロードは通信量を無駄に増やすため行わない。
// buildOptimizedImageUrl()で生成するURLは実際に<img>へ設定するURLと
// 完全に一致させ、キャッシュヒットするようにする。
function preloadAdjacentModalImages(
  centerIndex
) {
  const imageCount =
    currentModalImages.length;

  if (imageCount <= 1) {
    return;
  }

  const relativeOffsetsToPreload =
    [1, -1];

  relativeOffsetsToPreload.forEach(
    function(offset) {
      const preloadIndex =
        (
          centerIndex +
          offset +
          imageCount
        ) %
        imageCount;

      const preloadUrl =
        buildOptimizedImageUrl(
          currentModalImages[
            preloadIndex
          ],
          { width: OPTIMIZED_IMAGE_WIDTH_MODAL }
        );

      const preloadImage =
        new Image();

      preloadImage.src =
        preloadUrl;
    }
  );
}

function updateModalSliderDisplay() {
  const image =
    document.getElementById(
      "machinauModalSlideImage"
    );

  const counter =
    document.getElementById(
      "machinauModalImageCounter"
    );

  const dotsContainer =
    document.getElementById(
      "machinauModalSliderDots"
    );

  if (
    !image ||
    currentModalImages.length ===
      0
  ) {
    return;
  }

  image.src =
    buildOptimizedImageUrl(
      currentModalImages[
        currentModalImageIndex
      ],
      { width: OPTIMIZED_IMAGE_WIDTH_MODAL }
    );

  preloadAdjacentModalImages(
    currentModalImageIndex
  );

  if (counter) {
    counter.textContent =
      (
        currentModalImageIndex +
        1
      ) +
      " / " +
      currentModalImages.length;
  }

  if (dotsContainer) {
    const dots =
      dotsContainer.querySelectorAll(
        "button"
      );

    dots.forEach(
      function(
        dot,
        index
      ) {
        const isActive =
          index ===
          currentModalImageIndex;

        dot.style.background =
          isActive
            ? "#ffffff"
            : "rgba(7, 26, 51, 0.55)";

        dot.style.transform =
          isActive
            ? "scale(1.35)"
            : "scale(1)";
      }
    );
  }
}

function showModalSlide(
  nextIndex,
  direction
) {
  if (
    modalSlideChanging ||
    currentModalImages.length ===
      0
  ) {
    return;
  }

  const image =
    document.getElementById(
      "machinauModalSlideImage"
    );

  if (!image) {
    return;
  }

  const normalizedIndex =
    (
      nextIndex +
      currentModalImages.length
    ) %
    currentModalImages.length;

  if (
    normalizedIndex ===
    currentModalImageIndex
  ) {
    return;
  }

  modalSlideChanging =
    true;

  const movementDirection =
    direction >= 0
      ? -1
      : 1;

  image.style.opacity =
    "0";

  image.style.transform =
    "translateX(" +
    movementDirection *
      35 +
    "px)";

  window.setTimeout(
    function() {
      currentModalImageIndex =
        normalizedIndex;

      image.style.transition =
        "none";

      image.style.transform =
        "translateX(" +
        movementDirection *
          -35 +
        "px)";

      // 画像UX改善Phase2｜image.srcの設定はupdateModalSliderDisplay()側
      // (最適化URL生成・プリロードと同じ場所)に一本化し、ここでの
      // 未最適化URLへの二重代入(無駄な読み込み)をなくす。
      updateModalSliderDisplay();

      window.requestAnimationFrame(
        function() {
          window.requestAnimationFrame(
            function() {
              image.style.transition =
                "opacity 0.24s ease, transform 0.28s ease";

              image.style.opacity =
                "1";

              image.style.transform =
                "translateX(0)";
            }
          );
        }
      );

      window.setTimeout(
        function() {
          modalSlideChanging =
            false;
        },
        300
      );
    },
    180
  );
}

function showPreviousModalSlide() {
  if (
    currentModalImages.length <=
    1
  ) {
    return;
  }

  showModalSlide(
    currentModalImageIndex -
      1,
    -1
  );
}

function showNextModalSlide() {
  if (
    currentModalImages.length <=
    1
  ) {
    return;
  }

  showModalSlide(
    currentModalImageIndex +
      1,
    1
  );
}

function handleModalSwipe() {
  if (
    modalTouchStartX ===
      null ||
    modalTouchEndX ===
      null ||
    currentModalImages.length <=
      1
  ) {
    modalTouchStartX =
      null;

    modalTouchEndX =
      null;

    return;
  }

  const swipeDistance =
    modalTouchEndX -
    modalTouchStartX;

  const minimumSwipeDistance =
    45;

  if (
    swipeDistance >
    minimumSwipeDistance
  ) {
    showPreviousModalSlide();
  }

  if (
    swipeDistance <
    -minimumSwipeDistance
  ) {
    showNextModalSlide();
  }

  modalTouchStartX =
    null;

  modalTouchEndX =
    null;
}

function getOrCreateModalWebsiteButton(
  modalMapButtonElement,
  labelTranslationKey
) {
  let modalWebsiteButton =
    document.getElementById(
      "modalWebsiteButton"
    );

  if (
    !modalWebsiteButton &&
    modalMapButtonElement &&
    modalMapButtonElement.parentNode
  ) {
    modalWebsiteButton =
      document.createElement(
        "a"
      );

    modalWebsiteButton.id =
      "modalWebsiteButton";

    modalWebsiteButton.className =
      "modal-map-button";

    modalWebsiteButton.target =
      "_blank";

    modalWebsiteButton.rel =
      "noopener noreferrer";

    modalMapButtonElement.parentNode.insertBefore(
      modalWebsiteButton,
      modalMapButtonElement.nextSibling
    );
  }

  if (modalWebsiteButton) {
    modalWebsiteButton.textContent =
      getMachinauTranslation(
        labelTranslationKey ||
          "modal_website_button",
        getCurrentMachinauLanguage()
      );
  }

  return modalWebsiteButton;
}

// shop_view営業分析強化｜GA4 shop_viewのlisting_type。読み込み済みのshop
// (convertSubmissionToShop()の結果)だけで判定し、Firestoreは追加で読まない。
// サーバーだけが設定する値で確実に分類できる種類だけを返し、それ以外・
// 境界が曖昧なもの(旧データ等)はすべて"other"にする(誤分類しない)。
//   free_listing ：運営無料店舗掲載(isPermanentAd===true かつ authorType==="shopAd")
//   operator_news：運営投稿(postType==="admin" かつ authorType==="admin")
//   ai_news      ：AI由来の運営投稿(postType==="admin" かつ authorType==="ai")
//   shop_post    ：店舗専用URLからの投稿(publisherType==="verified_shop"、サーバー設定)
//   user_post    ：post.htmlからの一般投稿(authorType/publisherType無し・
//                  submissionTypeが"street"または"shop")
function getShopListingTypeForAnalytics(
  shop
) {
  // Phase 2D STEP 4B｜店主が管理する正式店舗(shop_idは sp_{storeId})。
  if (shop.listingType === "store_profile") {
    return "store_profile";
  }

  if (
    shop.isPermanentAd === true &&
    shop.authorType === "shopAd"
  ) {
    return "free_listing";
  }

  if (
    shop.isPermanentAd !== true &&
    shop.postType === "admin"
  ) {
    if (shop.authorType === "admin") {
      return "operator_news";
    }

    if (shop.authorType === "ai") {
      return "ai_news";
    }

    return "other";
  }

  if (
    shop.isPermanentAd !== true &&
    shop.postType !== "admin" &&
    shop.publisherType === "verified_shop"
  ) {
    return "shop_post";
  }

  if (
    shop.isPermanentAd !== true &&
    shop.postType !== "admin" &&
    shop.authorType === "" &&
    shop.publisherType === "" &&
    (
      shop.submissionType === "street" ||
      shop.submissionType === "shop"
    )
  ) {
    return "user_post";
  }

  return "other";
}

// shop_view営業分析強化｜GA4 shop_viewのentry_point(どこから開いたか)。
// 呼び出し元が固定コードを渡す。未指定・想定外の値は"other"。
const SHOP_VIEW_ENTRY_POINTS = [
  "card",
  "full_list",
  "favorite",
  "map",
  "hero_photo",
  "important",
  "today",
  "suggestion",
  "ai_concierge",
  "awareness",
  "area_info"
];

// 有料の正式店舗カードから専用ページへ進む時のGA4 shop_view。モーダル閲覧
// (openShopModal)と同じパラメータ(shop_idは sp_{storeId} のまま、
// listing_type="store_profile"、entry_point="card")で1回だけ送る。
// カード全面リンク・詳細リンク(a要素)のonclickと、カード本体の
// openStoreProfilePage()の両方から呼ばれるが、a要素を押した時はカード本体の
// onclickがclosest('button, a')で戻るため二重にはならない。
function sendStoreProfileShopViewEvent(firestoreId) {
  sendMachinauAnalyticsEvent(
    "shop_view",
    {
      shop_id: firestoreId,
      listing_type: "store_profile",
      entry_point: "card"
    }
  );
}

// 全面調査2026-12-26 指摘1（代表承認）｜有料店舗カードから専用ページへ
// 進む時に、現在の表示言語を引き継ぐ。日本語(ja)は従来どおりクエリ無し
// (正式URLのまま)、英・繁・韓は ?lang= を付ける。読み物カードの
// buildColumnArticleUrlForLanguage() と同じ考え方。共有URL
// (buildMachinauShareUrl)は正式URLのまま変えない。
function buildStorePagePathForLanguage(storeId, language) {
  const basePath =
    "/shop/" + encodeURIComponent(storeId);

  if (
    !language ||
    language === MACHINAU_DEFAULT_LANGUAGE
  ) {
    return basePath;
  }

  return (
    basePath +
    "?lang=" +
    encodeURIComponent(language)
  );
}

// 有料の正式店舗のカードは、モーダルではなく店舗ごとの固定ページ
// (/shop/{storeId})へ進む(共有リンクと同じURL。2026-11-15代表決定：
// 一覧で変わるのは順位ではなく「押した先」)。無料オーナーカード
// (planTier==="free")は専用ページが無く /shop/{id} が404になるため、
// モーダルを開く(shop_viewはopenShopModal側で1回だけ送る)。
// IDが店舗ページの形でない場合は、従来どおりモーダルを開く。
function openStoreProfilePage(firestoreId) {
  if (
    typeof firestoreId === "string" &&
    firestoreId.indexOf("sp_") === 0 &&
    firestoreId.length > 3
  ) {
    const storeProfileShop =
      findStoreProfileListShopForModal(firestoreId);

    if (
      storeProfileShop &&
      storeProfileShop.planTier === "free"
    ) {
      openShopModal(firestoreId, "card");

      return;
    }

    sendStoreProfileShopViewEvent(firestoreId);

    window.location.href =
      buildStorePagePathForLanguage(
        firestoreId.slice(3),
        getCurrentMachinauLanguage()
      );

    return;
  }

  openShopModal(firestoreId, "card");
}

function openShopModal(
  firestoreId,
  entryPoint
) {
  // Phase 2D STEP 4B｜まず従来どおりshops(無料掲載等)から探し、見つからずIDがsp_で
  // 始まる時だけ、取得済みの正式店舗(一覧用データ)から探す。どちらにも無ければ何もしない
  // (GA4も送らない)。
  const selectedShop =
    shops.find(
      function(shop) {
        return (
          shop.firestoreId ===
          firestoreId
        );
      }
    ) ||
    findStoreProfileListShopForModal(
      firestoreId
    );

  if (!selectedShop) {
    return;
  }

  const isStoreProfileShop =
    selectedShop.listingType ===
    STORE_PROFILE_LIST_LISTING_TYPE;

  // 広告実証前 GA4最低限行動計測｜店舗一覧・地図・AIコンシェルジュ提案等、
  // 現行UI上の店舗詳細表示の入口はすべてこの共有関数を呼ぶ設計のため、
  // ここ1箇所に追加するだけで「旅行者が店舗情報を見るために操作した」を
  // 網羅的に計測できる(呼び出し元ごとに個別追加しない)。実在する店舗の
  // Firestore文書ID(個人情報ではない)だけをパラメータとして送る。
  // shop_idの意味(submissionsのdocument ID)は変えない。listing_type・
  // entry_pointは固定の英語コードだけを追加で送る(店名・住所・URL・本文・
  // 位置情報は送らない)。
  sendMachinauAnalyticsEvent(
    "shop_view",
    {
      shop_id: firestoreId,
      listing_type:
        getShopListingTypeForAnalytics(
          selectedShop
        ),
      entry_point:
        SHOP_VIEW_ENTRY_POINTS.includes(
          entryPoint
        )
          ? entryPoint
          : "other"
    }
  );

  const modal =
    document.getElementById(
      "shopModal"
    );

  const modalVisual =
    document.getElementById(
      "modalVisual"
    );

  const modalEmoji =
    document.getElementById(
      "modalEmoji"
    );

  const modalCategory =
    document.getElementById(
      "modalCategory"
    );

  const modalTitle =
    document.getElementById(
      "modalTitle"
    );

  const modalMessage =
    document.getElementById(
      "modalMessage"
    );

  const modalMapButton =
    document.getElementById(
      "modalMapButton"
    );

  if (
    !modal ||
    !modalVisual ||
    !modalEmoji ||
    !modalCategory ||
    !modalTitle ||
    !modalMessage ||
    !modalMapButton
  ) {
    return;
  }

  removeModalSlider();

  modalVisual.className =
    "modal-visual " +
    selectedShop.visualClass;

  modalVisual.style.position =
    "relative";

  modalVisual.style.backgroundImage =
    "";

  modalVisual.style.backgroundSize =
    "";

  modalVisual.style.backgroundPosition =
    "";

  currentModalImages =
    Array.isArray(
      selectedShop.imageUrls
    )
      ? selectedShop.imageUrls
      : [];

  currentModalImageIndex =
    0;

  if (
    currentModalImages.length >
    0
  ) {
    modalEmoji.style.display =
      "none";

    createModalSlider();
  } else {
    modalEmoji.style.display =
      "";

    modalEmoji.textContent =
      selectedShop.emoji;
  }

  const isAdminPost =
    selectedShop.postType ===
    "admin";

  // Ver1.8 Phase2 STEP5-D｜通報導線は一般投稿のみに表示する
  // (admin/AI収集投稿は対象外)。モーダルを開き直すたびに
  // 通報導線の表示状態と理由リストの開閉状態をリセットする。
  currentModalReportShopId =
    selectedShop.firestoreId;

  // Phase 2D STEP 4B｜正式店舗は通報の対象外(reportsはsubmission ID前提のため。別課題)。
  currentModalReportIsGeneralPost =
    !isAdminPost &&
    !isStoreProfileShop;

  hasSubmittedReportThisModalSession =
    false;

  const modalReportSection =
    document.getElementById(
      "modalReportSection"
    );

  const modalReportReasons =
    document.getElementById(
      "modalReportReasons"
    );

  const modalReportStatus =
    document.getElementById(
      "modalReportStatus"
    );

  if (modalReportSection) {
    modalReportSection.style.display =
      currentModalReportIsGeneralPost
        ? ""
        : "none";
  }

  if (modalReportReasons) {
    modalReportReasons.style.display =
      "none";
  }

  if (modalReportStatus) {
    modalReportStatus.textContent =
      "";
  }

  // Phase 2D STEP 4B｜正式店舗は営業状態・営業時間・新着・閉店まで・時間文言を出さない
  // (曜日別営業時間とタイムゾーンへの正しい対応はSTEP 4D)。
  const modalBusinessStatus =
    isAdminPost || isStoreProfileShop
      ? { text: "", isOpen: null }
      : getBusinessStatus(
          selectedShop
        );

  modalCategory.textContent =
    modalBusinessStatus.text
      ? selectedShop.categoryText +
        "・" +
        modalBusinessStatus.text
      : selectedShop.categoryText;

  modalTitle.textContent =
    selectedShop.name;

  const modalCurrentLanguage =
    getCurrentMachinauLanguage();

  // 多言語化 Phase B｜翻訳キャッシュ(shop.translatedMessages)があれば
  // それを表示し、無ければ既存どおり原文(日本語)をそのまま表示する。
  // 翻訳の取得・生成自体はfetchShopTranslationsForVisibleShops()が
  // 別途行う(このモーダル関数は取得済みの結果を読むだけ)。
  const modalDisplayMessage =
    modalCurrentLanguage !== MACHINAU_DEFAULT_LANGUAGE &&
    selectedShop.translatedMessages &&
    typeof selectedShop.translatedMessages[modalCurrentLanguage] === "string" &&
    selectedShop.translatedMessages[modalCurrentLanguage] !== ""
      ? selectedShop.translatedMessages[modalCurrentLanguage]
      : selectedShop.message;

  let modalText =
    "📢 " +
    escapeHtml(
      modalDisplayMessage
    );

  if (
    isStoreProfileShop
  ) {
    // Phase 2D STEP 4B｜正式店舗は「店舗が管理」(「一般投稿」等と表示しない)。
    modalText +=
      "<br><br>" +
      escapeHtml(
        getMachinauTranslation(
          "shop_store_managed_badge",
          modalCurrentLanguage
        )
      );
  } else if (
    selectedShop.sourceLabel
  ) {
    // 多言語化 Phase B｜sourceLabelはFirestoreに常に固定文字列
    // ("マチナウ運営より")として保存された運営情報ラベルであり、AI翻訳
    // すべき自由入力本文ではない。既存の店舗一覧カードと同じ意味の
    // shop_admin_badge翻訳キー(0円の固定UI翻訳)をそのまま使う。
    modalText +=
      "<br><br>" +
      escapeHtml(
        getMachinauTranslation(
          "shop_admin_badge",
          modalCurrentLanguage
        )
      );
  } else if (
    selectedShop.isPermanentAd
  ) {
    // 一覧の差別化(2026-11-15 代表決定)｜カードと同じく、常設掲載の印は
    // 「店舗広告」ではなく運営掲載の印にそろえる。
    modalText +=
      "<br><br>" +
      escapeHtml(
        getMachinauTranslation(
          "shop_admin_badge",
          getCurrentMachinauLanguage()
        )
      );
  } else if (
    selectedShop.publisherType === "verified_shop"
  ) {
    // 発信元表示Phase1｜TOPカード(renderShops())と同じ条件・同じ優先順位
    // (sourceLabel／isPermanentAdの後、一般ユーザー投稿フォールバックの前)
    // で判定する。TOPで「🏪 お店から」なのにモーダルで「マチナウユーザー
    // からの情報」に戻る不整合を作らない(本部指示)。
    modalText +=
      "<br><br>" +
      escapeHtml(
        getMachinauTranslation(
          "shop_verified_badge",
          getCurrentMachinauLanguage()
        )
      );
  } else if (
    !isAdminPost
  ) {
    // Ver1.8 Phase2 STEP5-D｜一般利用者投稿には店舗公式・運営公式と
    // 誤認させないラベルを表示する(sourceLabelがある admin投稿とは
    // 排他的、一般投稿にsourceLabelが設定されることは無いため衝突しない)。
    modalText +=
      "<br><br>" +
      escapeHtml(
        getMachinauTranslation(
          "shop_user_post_badge",
          getCurrentMachinauLanguage()
        )
      );
  }

  if (
    selectedShop.address
  ) {
    modalText +=
      "<br><br>📍 " +
      getShopAddressHtml(
        selectedShop.address
      );
  }

  if (
    selectedShop.takeout === true
  ) {
    modalText +=
      "<br><br>" +
      getMachinauTranslation(
        "shop_takeout_ok",
        getCurrentMachinauLanguage()
      );
  }

  const modalPaymentBadgeTexts =
    getPaymentBadgeTexts(
      selectedShop
    );

  if (modalPaymentBadgeTexts.length > 0) {
    modalText +=
      "<br><br>" +
      modalPaymentBadgeTexts.join(
        "　"
      );
  }

  const modalBusinessFormTexts =
    (Array.isArray(selectedShop.businessFormCodes)
      ? selectedShop.businessFormCodes
      : []
    )
      .filter(function(code) {
        return [
          "mobile_vendor",
          "event_booth",
          "visiting_service",
          "street_spot"
        ].includes(code);
      })
      .map(function(code) {
        return getMachinauTranslation(
          "store_business_form_" + code,
          getCurrentMachinauLanguage()
        );
      });

  if (modalBusinessFormTexts.length > 0) {
    modalText +=
      "<br><br>" +
      escapeHtml(
        getMachinauTranslation(
          "store_profile_business_form_heading",
          getCurrentMachinauLanguage()
        )
      ) +
      "：" +
      escapeHtml(modalBusinessFormTexts.join("・"));
  }

  // Phase 2D STEP 4B｜正式店舗の設備(APIのfeatureCodesのうち許可されたcodeだけ。
  // テイクアウトは上の行で表示済みのため、ここでは重ねて出さない)。
  if (isStoreProfileShop) {
    const modalFeatureTexts =
      getStoreProfileFeatureTexts(
        selectedShop
      );

    if (modalFeatureTexts.length > 0) {
      modalText +=
        "<br><br>" +
        escapeHtml(
          getMachinauTranslation(
            "store_profile_features_heading",
            modalCurrentLanguage
          ) +
          "：" +
          modalFeatureTexts.join(
            modalCurrentLanguage === MACHINAU_DEFAULT_LANGUAGE ? "・" : ", "
          )
        );
    }
  }

  if (
    !isStoreProfileShop &&
    selectedShop.timeMessage
  ) {
    modalText +=
      "<br><br>" +
      escapeHtml(
        selectedShop.timeMessage
      );
  }

  const modalBusinessHoursDisplayText =
    isAdminPost || isStoreProfileShop
      ? ""
      : getBusinessHoursDisplayText(
          selectedShop
        );

  if (modalBusinessHoursDisplayText) {
    modalText +=
      "<br><br>" +
      escapeHtml(
        modalBusinessHoursDisplayText
      );
  }

  // STEP 40-A｜常設店舗広告の営業時間・定休日(未設定なら何も出さない)。
  const modalPermanentAdHoursLines =
    isAdminPost || isStoreProfileShop
      ? []
      : getPermanentAdHoursDisplayLines(
          selectedShop
        );

  // 営業時間・定休日・電話は、紹介文と区切って1つの箱にまとめる
  // (文章が区切りなく続いて読みにくいという 2026-11-17 調査の指摘)。
  const modalPermanentInfoParts = [];

  // 2026-12-16｜無料オーナーカードはモーダルが詳細画面。営業時間(曜日ごと)をここに出す。
  // 全点検No.16｜先頭に今日の判定行(「営業時間内」等の控えた言い方)と注記を出し、
  // 定休日の曜日も「定休日」と出す(以前は行ごと省かれていた)。
  if (isStoreProfileShop && selectedShop.planTier === "free" &&
      selectedShop.businessHours && selectedShop.businessHours.weekly) {
    const freeStatus = getStoreBusinessStatus(
      selectedShop.businessHours,
      selectedShop.specialHours,
      Date.now()
    );
    const freeStatusText = getStoreBusinessStatusDetailText(freeStatus, getCurrentMachinauLanguage());
    if (freeStatusText) {
      modalPermanentInfoParts.push(
        escapeHtml(freeStatusText) + "<br>" +
        escapeHtml(getMachinauTranslation("shop_hours_status_notice", getCurrentMachinauLanguage()))
      );
    }
    const freeHoursLines = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
      .map(function(day) {
        const ranges = Array.isArray(selectedShop.businessHours.weekly[day])
          ? selectedShop.businessHours.weekly[day]
          : [];
        const dayLabel = getMachinauTranslation("shop_closed_day_" + day, getCurrentMachinauLanguage());
        if (ranges.length === 0) {
          // 判定できない壊れたデータでは、定休日と断定せず従来どおり行を省く。
          return freeStatus
            ? dayLabel + " " + getMachinauTranslation("shop_hours_closed_day_label", getCurrentMachinauLanguage())
            : "";
        }
        return dayLabel + " " + ranges.map(function(range) {
          return range.open + "–" + range.close;
        }).join(", ");
      })
      .filter(function(line) { return line !== ""; });
    if (freeHoursLines.length > 0) {
      modalPermanentInfoParts.push(freeHoursLines.map(function(line) {
        return escapeHtml(line);
      }).join("<br>"));
    }
    if (typeof selectedShop.businessHours.note === "string" && selectedShop.businessHours.note !== "") {
      const translatedHoursNote = getStoreProfileTranslatedText(
        storeHoursNoteTranslations,
        selectedShop.firestoreId,
        getCurrentMachinauLanguage(),
        selectedShop.businessHours.note.trim()
      );
      modalPermanentInfoParts.push(escapeHtml(
        translatedHoursNote !== "" ? translatedHoursNote : selectedShop.businessHours.note
      ));
    }
  }

  // 全点検No.18｜店主管理店舗の詳細にも鮮度を1行だけ出す(運営無料掲載には出さない)。
  if (isStoreProfileShop) {
    const modalFreshnessText = getStoreFreshnessText(
      selectedShop,
      getCurrentMachinauLanguage(),
      Date.now()
    );
    if (modalFreshnessText) {
      modalPermanentInfoParts.push(escapeHtml(modalFreshnessText));
    }
  }

  if (modalPermanentAdHoursLines.length > 0) {
    modalPermanentInfoParts.push(
      modalPermanentAdHoursLines
        .map(function(line) {
          return escapeHtml(line);
        })
        .join("<br>")
    );
  }

  // 16項目⑥｜常設店舗広告の電話番号(未設定なら何も出さない)。押すと電話をかけられる。
  const modalPermanentAdPhone =
    isAdminPost
      ? ""
      : isStoreProfileShop
        ? (selectedShop.planTier === "free" && typeof selectedShop.phone === "string" ? selectedShop.phone : "")
        : !selectedShop.permanentAdHours
          ? ""
          : selectedShop.permanentAdHours.phone;

  if (modalPermanentAdPhone) {
    modalPermanentInfoParts.push(
      escapeHtml(
        getMachinauTranslation("shop_phone_label", getCurrentMachinauLanguage())
      ) +
      '<a class="shop-modal-phone-link" href="tel:' +
      escapeHtml(modalPermanentAdPhone.replace(/[^0-9+]/g, "")) +
      '">' +
      escapeHtml(modalPermanentAdPhone) +
      "</a>"
    );
  }

  if (modalPermanentInfoParts.length > 0) {
    modalText +=
      '<br><br><div class="shop-modal-info-box">' +
      modalPermanentInfoParts.join("<br>") +
      "</div>";
  }

  const modalExpiryDisplayText =
    isStoreProfileShop
      ? ""
      : getExpiryDisplayText(
          selectedShop
        );

  if (modalExpiryDisplayText) {
    modalText +=
      "<br><br>" +
      escapeHtml(
        modalExpiryDisplayText
      );
  }

  const modalBusinessClosingText =
    isAdminPost || isStoreProfileShop
      ? ""
      : getBusinessClosingText(
          selectedShop
        );

  if (modalBusinessClosingText) {
    modalText +=
      "<br><br>" +
      escapeHtml(
        modalBusinessClosingText
      );
  }

  const modalBusinessClosedMessage =
    isAdminPost || isStoreProfileShop
      ? ""
      : getBusinessClosedMessage(
          selectedShop
        );

  if (modalBusinessClosedMessage) {
    modalText +=
      "<br><br>" +
      escapeHtml(
        modalBusinessClosedMessage
      );
  }

  // STEP 44-A｜正式店舗の有料の内容(ストーリー・メニュー・追加リンク)。無い店舗は何も足さない。
  if (isStoreProfileShop) {
    modalText +=
      buildStoreProfileCustomHtml(
        selectedShop.custom,
        modalCurrentLanguage,
        storeMenuTranslations[selectedShop.firestoreId]
          ? storeMenuTranslations[selectedShop.firestoreId][modalCurrentLanguage]
          : null,
        getStoreProfileTranslatedText(
          storeStoryTranslations,
          selectedShop.firestoreId,
          modalCurrentLanguage,
          selectedShop.custom ? selectedShop.custom.story : ""
        )
      );
  }

  // 16項目⑨｜正式店舗に期限内の今だけ投稿がある時だけ、TOP の今だけ投稿の枠のその投稿へ移るボタン。
  // 詳細(全文)は開かない＝「続きを見る」の CV・料金台帳はこれまでどおり枠のボタンだけで起きる。
  const modalStoreImadakePost =
    isStoreProfileShop
      ? findLatestActiveStoreImadakePost(selectedShop)
      : null;

  if (modalStoreImadakePost && typeof modalStoreImadakePost.postId === "string") {
    modalText +=
      '<br><br><button type="button" class="secondary-link-button shop-modal-imadake-link" data-imadake-post-id="' +
      escapeHtml(modalStoreImadakePost.postId) +
      '" onclick="scrollToImadakeCardFromShopModal(this.getAttribute(\'data-imadake-post-id\'))">' +
      escapeHtml(
        getMachinauTranslation("shop_modal_imadake_link", modalCurrentLanguage)
      ) +
      "</button>";
  }

  modalMessage.innerHTML =
    modalText;

  // STEP 42-D｜運営が掲載したお店(常設店舗広告)だけ、店主向けの「このお店を管理する」入口を出す。
  // 引き継ぎの条件(アカウント・メール確認・カード登録)はサーバーが確かめる。
  // STEP 42-G｜サーバーの紐付け状態(publicStoreProfiles の claimedListingIds)で引き継ぎ済みの掲載には出さない。
  // 表示を消すだけで、引き継ぎの可否はサーバーが決める(二重引き継ぎは 409 listing_already_linked のまま)。
  // STEP 43-N C案｜一般に開いていない間(本番カード登録の先行テスト中)は出さない(storeListingClaimOpen)。
  const modalClaimLink =
    document.getElementById("modalClaimLink");

  if (modalClaimLink) {
    const claimable =
      !isAdminPost &&
      !isStoreProfileShop &&
      selectedShop.isPermanentAd === true &&
      selectedShop.authorType === "shopAd" &&
      /^[A-Za-z0-9_-]{1,100}$/.test(String(selectedShop.firestoreId || "")) &&
      !storeProfileClaimedListingIds.has(String(selectedShop.firestoreId || "")) &&
      storeListingClaimOpen === true;

    modalClaimLink.style.display =
      claimable ? "block" : "none";

    if (claimable) {
      modalClaimLink.href =
        "store-account.html?claim=" +
        encodeURIComponent(selectedShop.firestoreId) +
        (selectedShop.name
          ? "&claimName=" + encodeURIComponent(selectedShop.name)
          : "");
    }
  }

  const modalMapUrl =
    createGoogleMapUrl(
      selectedShop.latitude,
      selectedShop.longitude,
      selectedShop.address,
      selectedShop.name
    );

  if (modalMapUrl === "") {
    modalMapButton.style.display =
      "none";
  } else {
    modalMapButton.href =
      modalMapUrl;

    modalMapButton.style.display =
      "";
  }

  // 同じwebsiteUrlでも、運営投稿では「情報元ページ」(運営が参照した記事等)、
  // 店舗・一般の投稿では「お店のページ」を意味する。発信元の判定は上の
  // 発信元表示(「🌺 マチナウ運営より」)と同じくsourceLabelの有無を使う
  // (sourceLabelは運営投稿の経路だけが保存する)。URL自体は変えない。
  const modalWebsiteButton =
    getOrCreateModalWebsiteButton(
      modalMapButton,
      selectedShop.sourceLabel
        ? "modal_source_page_button"
        : "modal_website_button"
    );

  if (modalWebsiteButton) {
    if (
      selectedShop.websiteUrl ===
      ""
    ) {
      modalWebsiteButton.style.display =
        "none";
    } else {
      modalWebsiteButton.href =
        selectedShop.websiteUrl;

      modalWebsiteButton.style.display =
        "";
    }
  }

  // STEP 48｜無料店舗(運営掲載の常設店舗広告・店主が管理する正式店舗)の詳細だけにシェアを出す。
  updateShopModalShareArea(
    selectedShop
  );

  modal.classList.add(
    "visible"
  );

  document.body.style.overflow =
    "hidden";
}

function closeShopModal() {
  const modal =
    document.getElementById(
      "shopModal"
    );

  if (!modal) {
    return;
  }

  modal.classList.remove(
    "visible"
  );

  document.body.style.overflow =
    "";

  removeModalSlider();
}

function closeModalOutside(
  event
) {
  if (
    event.target.id ===
    "shopModal"
  ) {
    closeShopModal();
  }
}

// Ver1.8 Phase2 STEP5-D｜通報機能。「気になる情報を報告」を押した時に
// 理由選択を開閉するだけの表示切替。まだFirestoreへは書き込まない。
function toggleModalReportReasons() {
  const modalReportReasons =
    document.getElementById(
      "modalReportReasons"
    );

  if (!modalReportReasons) {
    return;
  }

  modalReportReasons.style.display =
    modalReportReasons.style.display ===
    "none"
      ? "flex"
      : "none";
}

// getAnonymousIdTokenForLocationCollection()と同じ「既にサインイン済みなら
// 使い回す」方針だが、通報にはIDトークン自体は不要でuidのみ使うため、
// signInAnonymously()の完了を待ってauth.currentUserを返す専用関数とする。
function getAnonymousUserForReport() {
  // TOPのログイン維持｜保存済みログインの復元を待ってから判定する共通処理を使う。
  return getSignedInOrAnonymousMachinauUser();
}

// 通報をFirestoreの`reports`コレクションへ保存する。ドキュメントIDを
// "{submissionId}_{uid}"に固定することで、同一匿名ユーザーが同じ投稿を
// 複数回通報してもドキュメントが1件のまま上書きされるだけになり、
// 新しいカウント/重複防止ロジックを追加しなくても「1人1回」を強制できる。
// 通報された投稿自体はここでは一切変更しない(自動非表示・自動削除はしない、
// STEP5-C仕様の「1件の悪意ある通報で正常投稿を消せない設計」を踏襲)。
//
// 【重要・代表への申し送り事項】このコードはFirestoreの`reports`
// コレクションへの新規書き込みを行う。既存の`submissions`コレクションと
// 同様に、Firestore Security Rules側で
// `match /reports/{reportId} { allow create: if request.auth != null; }`
// 相当のルールが無いと、この書き込みは権限エラーで失敗する。このルール
// 追加はFirebase Console側の作業であり、本ラウンドのコード変更には
// 含まれていない(コードからは変更・確認ができないため)。
function submitModalReport(
  reason
) {
  if (
    !currentModalReportShopId ||
    !currentModalReportIsGeneralPost
  ) {
    return;
  }

  const modalReportStatus =
    document.getElementById(
      "modalReportStatus"
    );

  if (
    hasSubmittedReportThisModalSession
  ) {
    if (modalReportStatus) {
      modalReportStatus.textContent =
        getMachinauTranslation(
          "report_already_submitted_message",
          getCurrentMachinauLanguage()
        );
    }

    return;
  }

  if (
    !window.machinauDb ||
    typeof firebase === "undefined"
  ) {
    if (modalReportStatus) {
      modalReportStatus.textContent =
        getMachinauTranslation(
          "report_error_message",
          getCurrentMachinauLanguage()
        );
    }

    return;
  }

  const reportReasonButtons =
    document.querySelectorAll(
      ".modal-report-reason-button"
    );

  // Ver1.8 Phase2 STEP5-D(不具合修正)｜匿名Firebase Authのサインイン
  // 往復に数秒かかり、その間ボタン押下直後は画面上何も変化しないため
  // 「反応していない」ように見えていた(代表実機確認で判明)。クリック
  // 直後に即座に「送信しています…」を表示し、理由ボタンを一時的に
  // 無効化することで、押下が受理されたことを即時に伝える。
  if (modalReportStatus) {
    modalReportStatus.textContent =
      getMachinauTranslation(
        "report_sending_message",
        getCurrentMachinauLanguage()
      );
  }

  reportReasonButtons.forEach(
    function(button) {
      button.disabled =
        true;
    }
  );

  const submissionIdAtSubmitTime =
    currentModalReportShopId;

  getAnonymousUserForReport()
    .then(
      function(user) {
        const reportDocId =
          submissionIdAtSubmitTime +
          "_" +
          user.uid;

        return window.machinauDb
          .collection(
            "reports"
          )
          .doc(
            reportDocId
          )
          .set(
            {
              submissionId:
                submissionIdAtSubmitTime,

              reporterUid:
                user.uid,

              reason:
                reason,

              createdAt:
                firebase.firestore.FieldValue.serverTimestamp()
            }
          );
      }
    )
    .then(
      function() {
        hasSubmittedReportThisModalSession =
          true;

        const modalReportReasons =
          document.getElementById(
            "modalReportReasons"
          );

        if (modalReportReasons) {
          modalReportReasons.style.display =
            "none";
        }

        if (modalReportStatus) {
          modalReportStatus.textContent =
            getMachinauTranslation(
              "report_submitted_message",
              getCurrentMachinauLanguage()
            );
        }
      }
    )
    .catch(
      function(error) {
        console.error(
          "通報の送信に失敗しました：",
          error
        );

        if (modalReportStatus) {
          modalReportStatus.textContent =
            getMachinauTranslation(
              "report_error_message",
              getCurrentMachinauLanguage()
            );
        }

        // 送信に失敗した場合のみ再試行できるようボタンを復帰させる
        // (成功時は理由セクション自体を非表示にするため復帰不要)。
        reportReasonButtons.forEach(
          function(button) {
            button.disabled =
              false;
          }
        );
      }
    );
}

const NAHA_FALLBACK_LATITUDE =
  26.2124;

const NAHA_FALLBACK_LONGITUDE =
  127.6809;

const WEATHER_CACHE_STORAGE_KEY =
  "machinauWeatherCache";

const WEATHER_CACHE_MAX_AGE_MILLISECONDS =
  15 * 60 * 1000;

const WEATHER_CACHE_MAX_COORDINATE_DELTA =
  0.05;

// /api/weather へのリクエストURLを作る直前にのみ使う丸め桁数。
// api/weather.js側のCOORDINATE_ROUNDING_DECIMAL_PLACESと同じ値(2桁)にすることで、
// 近接する生GPS座標が同一のリクエストURLになり、Vercel/CDNの共有キャッシュで
// 同じ地域の複数ユーザーのリクエストを集約できるようにする。
// userLatitude/userLongitude等の元座標そのものは一切変更しない(現在地表示・
// Google Maps・地域判定・距離計算・✨⚡🔥等は引き続き生座標を使用する)。
const WEATHER_REQUEST_COORDINATE_ROUNDING_DECIMAL_PLACES =
  2;


function roundCoordinateForWeatherRequest(value) {
  const roundingFactor =
    Math.pow(
      10,
      WEATHER_REQUEST_COORDINATE_ROUNDING_DECIMAL_PLACES
    );

  return (
    Math.round(
      value * roundingFactor
    ) / roundingFactor
  );
}


function readWeatherCache(latitude, longitude) {
  try {
    const rawCache =
      sessionStorage.getItem(
        WEATHER_CACHE_STORAGE_KEY
      );

    if (!rawCache) {
      return null;
    }

    const parsedCache =
      JSON.parse(
        rawCache
      );

    if (
      !parsedCache ||
      typeof parsedCache !== "object" ||
      typeof parsedCache.fetchedAt !== "number" ||
      typeof parsedCache.latitude !== "number" ||
      typeof parsedCache.longitude !== "number" ||
      !parsedCache.weather
    ) {
      return null;
    }

    if (
      Date.now() - parsedCache.fetchedAt >
      WEATHER_CACHE_MAX_AGE_MILLISECONDS
    ) {
      return null;
    }

    if (
      Math.abs(parsedCache.latitude - latitude) >
        WEATHER_CACHE_MAX_COORDINATE_DELTA ||
      Math.abs(parsedCache.longitude - longitude) >
        WEATHER_CACHE_MAX_COORDINATE_DELTA
    ) {
      return null;
    }

    return parsedCache.weather;
  } catch (error) {
    return null;
  }
}


function writeWeatherCache(latitude, longitude, weather) {
  try {
    sessionStorage.setItem(
      WEATHER_CACHE_STORAGE_KEY,
      JSON.stringify({
        fetchedAt: Date.now(),
        latitude: latitude,
        longitude: longitude,
        weather: weather
      })
    );
  } catch (error) {
    // sessionStorageが利用できない環境でも天候機能自体は継続する
  }
}


// AIコンシェルジュ Phase2｜沖縄本島 北部/中部/南部の代表地点。
// 「市町村ごとの正確な天気」として断定表示するものではなく、AIが
// 「移動する/しない」を判断するための広域の目安として扱う(プロンプト側にも
// 明記)。離島は今回対象外。選定理由(完了報告に記載)：
// 北部＝名護市(本島北部の行政的中心地)、中部＝沖縄市(本島中部の主要都市、
// 名称もそのまま「本島中部側」の目安として分かりやすい)、
// 南部＝那覇市(県庁所在地、本島南部の代表地点として最も自然)。
// 過度な細分化(市町村ごと等)はしない。
const WEATHER_REGIONAL_POINTS =
  [
    { region: "北部", label: "本島北部側", latitude: 26.5911, longitude: 127.9761 },
    { region: "中部", label: "本島中部側", latitude: 26.3344, longitude: 127.8056 },
    { region: "南部", label: "本島南部側", latitude: 26.2124, longitude: 127.6809 }
  ];

// 天気機能撤去｜WeatherAPI.com(/api/weather)への問い合わせは行わない。
// 停止中の旧✨AI提案(attemptAiConciergeSuggestion)からの参照が残るため、
// 関数名だけ残し、常に「地域比較なし」を返す。現在地の天気取得(fetchWeather)は
// 呼び出し元ごと撤去した。
async function fetchRegionalWeatherForAiConcierge() {
  return [];
}


// WeatherAPI.comのcondition.codeに対する簡易な絵文字マッピング。
// 未知のコードは中立の絵文字にフォールバックする(表示が壊れないことを優先)。
function getWeatherConditionEmoji(conditionCode) {
  if (conditionCode === 1000) {
    return "☀️";
  }

  if ([1003, 1006, 1009].includes(conditionCode)) {
    return "☁️";
  }

  if (
    [
      1063, 1150, 1153, 1180, 1183, 1186,
      1189, 1192, 1195, 1240, 1243, 1246
    ].includes(conditionCode)
  ) {
    return "☂";
  }

  if (
    [1087, 1273, 1276, 1279, 1282].includes(
      conditionCode
    )
  ) {
    return "⛈";
  }

  if ([1030, 1135, 1147].includes(conditionCode)) {
    return "🌫";
  }

  return "🌤";
}


// ここでの表示はあくまで旅行者向けの行動判断補助であり、
// 気象庁等が発表する公式警報・避難情報ではない。
// 「警報」「避難指示」等の表現は使用しない。
// 優先順位は健康リスクの大きさを基準にした単純な固定順(熱→UV→雨→風)で、
// 新しいスコアリング体系は作らない。
function buildWeatherAdviceText(weather) {
  const heatIndexForAdvice =
    weather.heatIndexC !== null
      ? weather.heatIndexC
      : weather.temperatureC;

  if (
    heatIndexForAdvice !== null &&
    heatIndexForAdvice >= 35
  ) {
    return getMachinauTranslation(
      "weather_advice_heat",
      getCurrentMachinauLanguage()
    );
  }

  if (
    weather.uvIndex !== null &&
    weather.uvIndex >= 8
  ) {
    return getMachinauTranslation(
      "weather_advice_uv",
      getCurrentMachinauLanguage()
    );
  }

  if (
    weather.chanceOfRain !== null &&
    weather.chanceOfRain >= 50
  ) {
    return getMachinauTranslation(
      "weather_advice_rain",
      getCurrentMachinauLanguage()
    );
  }

  if (
    weather.windKph !== null &&
    weather.windKph >= 20
  ) {
    return getMachinauTranslation(
      "weather_advice_wind",
      getCurrentMachinauLanguage()
    );
  }

  return "";
}


// WeatherAPI.comへのリクエストはapi/weather.js側でlang=ja固定のまま維持する
// (WeatherAPI資金防衛・15分CDN共有キャッシュ・座標2桁正規化・沖縄範囲判定は
// 一切変更しない。言語ごとにWeatherAPIへ別リクエストを送るとCDNキャッシュキーが
// 分裂し、同じ地域の利用者間でのキャッシュ共有が効かなくなり実アクセスが
// 増えるため、そのような設計は採用しない)。
// 日本語以外を選択した場合は、既存のgetWeatherConditionEmoji()と全く同じ
// conditionCode分類を再利用し、天候概況だけをクライアント側で翻訳する。
// これはAPIレスポンスに既に含まれるconditionCodeを再利用するだけであり、
// WeatherAPIへの追加リクエストは一切発生しない。
// getWeatherConditionEmoji()自体は無変更のまま呼び出すだけ。
function getWeatherConditionDisplayText(weather) {
  const language =
    getCurrentMachinauLanguage();

  if (language === MACHINAU_DEFAULT_LANGUAGE) {
    return weather.conditionText || "";
  }

  const emoji =
    getWeatherConditionEmoji(
      weather.conditionCode
    );

  const conditionTranslationKeysByEmoji = {
    "☀️": "weather_condition_sunny",
    "☁️": "weather_condition_cloudy",
    "☂": "weather_condition_rainy",
    "⛈": "weather_condition_stormy",
    "🌫": "weather_condition_foggy"
  };

  const translationKey =
    conditionTranslationKeysByEmoji[emoji] ||
    "weather_condition_fair";

  return getMachinauTranslation(
    translationKey,
    language
  );
}


function updateWeatherDisplay(weather, locationLabelText) {
  const weatherCard =
    document.getElementById("weatherCard");

  const weatherLocationLabel =
    document.getElementById("weatherLocationLabel");

  const weatherSummary =
    document.getElementById("weatherSummary");

  const weatherFeelsLike =
    document.getElementById("weatherFeelsLike");

  const weatherDetails =
    document.getElementById("weatherDetails");

  const weatherAdvice =
    document.getElementById("weatherAdvice");

  if (
    !weatherCard ||
    !weatherLocationLabel ||
    !weatherSummary ||
    !weatherFeelsLike ||
    !weatherDetails ||
    !weatherAdvice
  ) {
    return;
  }

  if (!weather) {
    weatherCard.style.display = "none";
    return;
  }

  weatherLocationLabel.textContent =
    locationLabelText;

  const temperatureText =
    weather.temperatureC !== null
      ? Math.round(weather.temperatureC) + "℃"
      : "--℃";

  weatherSummary.textContent =
    getWeatherConditionEmoji(weather.conditionCode) +
    " " +
    getWeatherConditionDisplayText(weather) +
    "　" +
    temperatureText;

  weatherFeelsLike.textContent =
    weather.feelsLikeC !== null
      ? getMachinauTranslation(
          "weather_feels_like_prefix",
          getCurrentMachinauLanguage()
        ) + Math.round(weather.feelsLikeC) + "℃"
      : "";

  const detailParts = [];

  if (weather.chanceOfRain !== null) {
    detailParts.push(
      getMachinauTranslation(
        "weather_rain_chance_prefix",
        getCurrentMachinauLanguage()
      ) + weather.chanceOfRain + "%"
    );
  }

  if (weather.windKph !== null) {
    detailParts.push(
      "🌬 " + Math.round(weather.windKph) + "km/h"
    );
  }

  if (weather.uvIndex !== null) {
    detailParts.push(
      "UV " + weather.uvIndex
    );
  }

  weatherDetails.textContent =
    detailParts.join("　");

  const adviceText =
    buildWeatherAdviceText(weather);

  if (adviceText) {
    weatherAdvice.textContent = adviceText;
    weatherAdvice.style.display = "";
  } else {
    weatherAdvice.textContent = "";
    weatherAdvice.style.display = "none";
  }

  weatherCard.style.display = "";
}


// 緯度・経度から市区町村名(locality)を取得する。
// Geocoderが使えない/結果0件/localityが見つからない/APIエラーの
// いずれの場合もrejectせずnullでresolveし、呼び出し側の既存処理を止めない。
// Ver1.8 Phase1(実機不具合調査・修正)｜実スマホ(モバイルUA・低速回線相当)での
// 実機検証で、Google Maps APIキーのreferrer制限(RefererNotAllowedMapError)発生時に
// geocoder.geocode()のコールバックが一度も呼ばれず、resolveAreaNameFromCoordinates()の
// Promiseが無期限にハングすることを確認した(デスクトップ環境では同エラーでも
// 数秒以内にコールバックが呼ばれていたため、これまでの調査では再現しなかった)。
// これによりisAreaNameResolvedForMachinauSuggestionが永久にfalseのままとなり、
// ✨カードがGPS前プレースホルダーに固着する。
const AREA_NAME_RESOLUTION_TIMEOUT_MS =
  6000;

function resolveAreaNameFromCoordinates(latitude, longitude) {
  return new Promise(async function(resolve) {
    // 現在地がGoogle Maps読み込み完了より先に返った場合でも地域解決できるよう、
    // resolveGooglePlaceIdForPrefectureAndAreaName()と同じく読み込み完了を待つ
    // (ensureGoogleMapsLoaded()は失敗時も例外を投げず必ずresolveする)。
    await ensureGoogleMapsLoaded();

    if (
      typeof google === "undefined" ||
      !google.maps ||
      !google.maps.Geocoder
    ) {
      resolve(null);
      return;
    }

    // geocode()のコールバックが一定時間内に呼ばれなければnullで確定させる。
    // Promiseは最初のresolve()以降は無視される仕様のため、後から本物の
    // コールバックが届いても安全(二重解決にはならない)。
    const timeoutId =
      setTimeout(
        function() {
          resolve(null);
        },
        AREA_NAME_RESOLUTION_TIMEOUT_MS
      );

    try {
      const geocoder =
        new google.maps.Geocoder();

      geocoder.geocode(
        {
          location: {
            lat: latitude,
            lng: longitude
          }
        },
        function(results, status) {
          clearTimeout(
            timeoutId
          );

          if (
            status !== "OK" ||
            !Array.isArray(results) ||
            results.length === 0
          ) {
            resolve(null);
            return;
          }

          const localityResult =
            results.find(function(result) {
              return (
                Array.isArray(result.address_components) &&
                result.address_components.some(function(component) {
                  return (
                    Array.isArray(component.types) &&
                    component.types.includes("locality")
                  );
                })
              );
            });

          if (!localityResult) {
            resolve(null);
            return;
          }

          const localityComponent =
            localityResult.address_components.find(function(component) {
              return (
                Array.isArray(component.types) &&
                component.types.includes("locality")
              );
            });

          resolve(
            localityComponent &&
            typeof localityComponent.long_name === "string"
              ? localityComponent.long_name
              : null
          );
        }
      );
    } catch (error) {
      clearTimeout(
        timeoutId
      );

      resolve(null);
    }
  });
}


// Ver1.8 Phase2(マチナウ読み物・地域連動基盤)｜resolveAreaNameFromCoordinates()
// (既存、localityのみ取得、userAreaName/getSuggestionAreaPriorityRank()等
// 沖縄専用の既存ロジックが広く依存しているため一切変更しない)とは完全に
// 独立した、読み物の地域マッチング専用の新しい関数。同じGeocoder結果から
// country(shortName、ロケール非依存のISOコード)・prefecture
// (administrative_area_level_1のlongName)・city(localityのlongName)の
// 3階層を取り出す。既存のuserAreaName・地域優先度判定・AIコンシェルジュ・
// 常設広告判定等、他のどの機能にも一切使わない(読み物一覧の取得だけに使う)。
//
// 広域region×localDate共有AI地域情報 Phase1｜既存の戻り値(country/
// prefecture/city)・既存呼び出し元(loadDynamicColumnEntries())は一切
// 変更せず、後方互換のまま以下を追加する(同じ1回のGeocoderレスポンスを
// 再利用するだけで、新しいReverse Geocoding呼び出しは増やさない)。
// - countryCode：countryと同じ値(短縮名)。新機能側の呼び名を明確にするため
// - countryName：countryのlong_name(表示用)
// - regionKey：address_componentsのplace_idではなく、results配列の中で
//   types自体がadministrative_area_level_1を含む「result本体」の
//   place_id(Production実測で取得可能と確認済み、言語非依存の安定識別子)
// - regionName：prefectureと同じ値(表示用、新機能側の呼び名を明確にするため)
// - municipality：cityと同じ値(新機能側の呼び名を明確にするため)
function resolveLocationHierarchyFromCoordinates(
  latitude,
  longitude
) {
  return new Promise(
    async function(resolve) {
      // 現在地がGoogle Maps読み込み完了より先に返った場合でも地域解決できるよう、
      // resolveGooglePlaceIdForPrefectureAndAreaName()と同じく読み込み完了を待つ。
      await ensureGoogleMapsLoaded();

      if (
        typeof google === "undefined" ||
        !google.maps ||
        !google.maps.Geocoder
      ) {
        resolve(
          {
            country: "",
            prefecture: "",
            city: "",
            countryCode: "",
            countryName: "",
            regionKey: "",
            regionName: "",
            municipality: "",
            municipalityPlaceId: "",
            communityBoardPlaceId: "",
            communityBoardRegionName: ""
          }
        );
        return;
      }

      const timeoutId =
        setTimeout(
          function() {
            resolve(
              {
                country: "",
                prefecture: "",
                city: "",
                countryCode: "",
                countryName: "",
                regionKey: "",
                regionName: "",
                municipality: "",
                municipalityPlaceId: "",

                // 街の掲示板 Phase11｜政令指定都市の区(横浜市中区/大阪市北区等)を
                // GPS現在地からも正しい「街」として掲示板に接続するための、
                // 掲示板専用の新フィールド。既存のcity/municipality/
                // municipalityPlaceId(loadDynamicColumnEntries()・
                // triggerRegionTodayInfo()が使用中、無変更)には一切触れず、
                // 追加するだけ。失敗時は空文字のまま(既存の空状態と同じ)。
                communityBoardPlaceId: "",
                communityBoardRegionName: ""
              }
            );
          },
          AREA_NAME_RESOLUTION_TIMEOUT_MS
        );

      function findComponent(
        addressComponents,
        typeName
      ) {
        if (
          !Array.isArray(
            addressComponents
          )
        ) {
          return null;
        }

        return (
          addressComponents.find(
            function(component) {
              return (
                Array.isArray(
                  component.types
                ) &&
                component.types.includes(
                  typeName
                )
              );
            }
          ) ||
          null
        );
      }

      try {
        const geocoder =
          new google.maps.Geocoder();

        geocoder.geocode(
          {
            location: {
              lat: latitude,
              lng: longitude
            }
          },
          function(results, status) {
            clearTimeout(
              timeoutId
            );

            if (
              status !== "OK" ||
              !Array.isArray(results) ||
              results.length === 0
            ) {
              resolve(
                {
                  country: "",
                  prefecture: "",
                  city: "",
                  countryCode: "",
                  countryName: "",
                  regionKey: "",
                  regionName: "",
                  municipality: "",
                  municipalityPlaceId: "",
                  communityBoardPlaceId: "",
                  communityBoardRegionName: ""
                }
              );
              return;
            }

            let countryValue =
              "";

            let countryNameValue =
              "";

            let prefectureValue =
              "";

            let cityValue =
              "";

            let regionKeyValue =
              "";

            let municipalityPlaceIdValue =
              "";

            // 街の掲示板 Phase11｜政令指定都市の区(横浜市中区/大阪市北区等)を
            // Reverse Geocodeから正しく識別するための追加変数。Phase11実測で、
            // Reverse Geocodeのresults配列には「区」自身を表す
            // sublocality_level_1型resultと、「市」を表すlocality型result
            // (municipalityPlaceIdValueが既に採用しているもの)が両方
            // 同時に含まれることを確認した。既存のcityValue・
            // municipalityPlaceIdValueの決定方法は一切変更しない。
            let sublocalityLevel1PlaceIdValue =
              "";

            let sublocalityLevel1RegionNameValue =
              "";

            results.forEach(
              function(result) {
                const components =
                  result.address_components;

                if (
                  countryValue === ""
                ) {
                  const countryComponent =
                    findComponent(
                      components,
                      "country"
                    );

                  if (
                    countryComponent &&
                    typeof countryComponent.short_name === "string"
                  ) {
                    countryValue =
                      countryComponent.short_name;
                  }

                  if (
                    countryComponent &&
                    typeof countryComponent.long_name === "string"
                  ) {
                    countryNameValue =
                      countryComponent.long_name;
                  }
                }

                if (
                  prefectureValue === ""
                ) {
                  const prefectureComponent =
                    findComponent(
                      components,
                      "administrative_area_level_1"
                    );

                  if (
                    prefectureComponent &&
                    typeof prefectureComponent.long_name === "string"
                  ) {
                    prefectureValue =
                      prefectureComponent.long_name;
                  }
                }

                if (
                  cityValue === ""
                ) {
                  const cityComponent =
                    findComponent(
                      components,
                      "locality"
                    );

                  if (
                    cityComponent &&
                    typeof cityComponent.long_name === "string"
                  ) {
                    cityValue =
                      cityComponent.long_name;
                  }
                }

                // regionKeyはaddress_components内のplace_idではなく、
                // result自身がadministrative_area_level_1を表す場合の
                // result.place_id(言語非依存でProduction実測済み)を使う。
                if (
                  regionKeyValue === "" &&
                  Array.isArray(
                    result.types
                  ) &&
                  result.types.includes(
                    "administrative_area_level_1"
                  ) &&
                  typeof result.place_id === "string" &&
                  result.place_id !== ""
                ) {
                  regionKeyValue =
                    result.place_id;
                }

                // 街の掲示板 Phase3｜同じ考え方で、市区町村(locality)を
                // 表すresult自身のplace_idも追加で取り出す(Phase0で実機
                // 確認済みの手法)。既存のregionKeyValue(都道府県レベル)・
                // cityValue(locality長い表示名)には一切触れず、新しい
                // フィールドとして追加するだけ(既存呼び出し元
                // loadDynamicColumnEntries()・triggerRegionTodayInfo()の
                // 既存挙動には影響しない)。
                if (
                  municipalityPlaceIdValue === "" &&
                  Array.isArray(
                    result.types
                  ) &&
                  result.types.includes(
                    "locality"
                  ) &&
                  typeof result.place_id === "string" &&
                  result.place_id !== ""
                ) {
                  municipalityPlaceIdValue =
                    result.place_id;
                }

                // 街の掲示板 Phase11｜Phase10-A/Phase11実測(横浜市中区・
                // 大阪市北区)で確認済みの通り、区自身を表すresultは
                // types.includes("sublocality_level_1")かつpolitical、
                // その同じresultのaddress_components内に親市(locality)と
                // 区自身(sublocality_level_1)の両方が存在する。この2つを
                // 連結してregionNameとする(Phase10の遠隔検索と同じ考え方)。
                // 東京23区(渋谷区/墨田区で実測確認済み)はsublocality_level_1
                // 型resultを持たないため、この分岐には入らずlocalityのまま
                // (無理にsublocality扱いへ変更しない、本部指示)。
                if (
                  sublocalityLevel1PlaceIdValue === "" &&
                  Array.isArray(
                    result.types
                  ) &&
                  result.types.includes(
                    "sublocality_level_1"
                  ) &&
                  typeof result.place_id === "string" &&
                  result.place_id !== ""
                ) {
                  const parentCityComponent =
                    findComponent(
                      result.address_components,
                      "locality"
                    );

                  const wardComponent =
                    findComponent(
                      result.address_components,
                      "sublocality_level_1"
                    );

                  if (
                    parentCityComponent &&
                    typeof parentCityComponent.long_name === "string" &&
                    wardComponent &&
                    typeof wardComponent.long_name === "string"
                  ) {
                    sublocalityLevel1PlaceIdValue =
                      result.place_id;

                    sublocalityLevel1RegionNameValue =
                      parentCityComponent.long_name +
                      wardComponent.long_name;
                  }
                }
              }
            );

            // 街の掲示板 Phase11｜区自身を安全に識別できた場合(横浜市中区・
            // 大阪市北区等)はその区のgooglePlaceId/regionNameを、それ以外
            // (渋谷区・八重瀬町・札幌市等、東京23区含む)は既存のlocality
            // ベースの値(municipalityPlaceIdValue/cityValue)をそのまま
            // 掲示板専用フィールドに使う。city/municipality/
            // municipalityPlaceId自体は一切変更しない。
            const communityBoardPlaceIdValue =
              sublocalityLevel1PlaceIdValue !== ""
                ? sublocalityLevel1PlaceIdValue
                : municipalityPlaceIdValue;

            const communityBoardRegionNameValue =
              sublocalityLevel1PlaceIdValue !== ""
                ? sublocalityLevel1RegionNameValue
                : cityValue;

            resolve(
              {
                country: countryValue,
                prefecture: prefectureValue,
                city: cityValue,
                countryCode: countryValue,
                countryName: countryNameValue,
                regionKey: regionKeyValue,
                regionName: prefectureValue,
                municipality: cityValue,
                municipalityPlaceId: municipalityPlaceIdValue,
                communityBoardPlaceId: communityBoardPlaceIdValue,
                communityBoardRegionName: communityBoardRegionNameValue
              }
            );
          }
        );
      } catch (error) {
        clearTimeout(
          timeoutId
        );

        resolve(
          {
            country: "",
            prefecture: "",
            city: "",
            countryCode: "",
            countryName: "",
            regionKey: "",
            regionName: "",
            municipality: "",
            municipalityPlaceId: "",
            communityBoardPlaceId: "",
            communityBoardRegionName: ""
          }
        );
      }
    }
  );
}


// GPS取得1回ごとに増分するセッションID。古いGPS取得の非同期結果が
// 後から届いても、今のGPS取得と無関係な提案生成を行わないためのガード。
let machinauSuggestionGpsSessionId =
  0;

// 既存fetchWeather()の結果を再利用するための一時保持(再取得はしない)
let latestWeatherForMachinauSuggestion =
  null;

// 既存resolveAreaNameFromCoordinates()が完了したかどうか(成功/失敗を問わない)
let isAreaNameResolvedForMachinauSuggestion =
  false;

// loadApprovedSubmissions()によるshops読み込みが完了したかどうか
// (0件で完了した場合もtrue。読み込み中はfalseのまま)
let isShopsLoadedForMachinauSuggestion =
  false;

// 同じGPSセッションで提案を二重生成しないためのガード
let generatedMachinauSuggestionGpsSessionId =
  null;

// Ver1.8 Phase1｜AIコンシェルジュの状態。GPSセッションが変わる、または
// ページを開き直すとリセットされる(sessionStorageキャッシュとは別に、
// 現在の画面表示用に保持する一時状態)。
// status: "idle" | "loading" | "success" | "unavailable"
// gpsSessionIdがmachinauSuggestionGpsSessionIdと一致する間だけ有効とみなす。
let aiConciergeState =
  {
    gpsSessionId: null,
    status: "idle",
    suggestionsByLanguage: {}
  };


// 「マチナウからの提案」専用の広域グループ判定に使う41市町村→8広域グループ
// 対応表。api/admin-source-collect.js の OKINAWA_MUNICIPALITY_TO_REGION_NAME
// と内容を完全に一致させること。記事単位area判定用のOKINAWA_MUNICIPALITY_NAMES
// (サーバー側、変更禁止)とは別物で、クライアント・サーバー間でコードを
// 共有する仕組みがないため、同じ内容をこちらにも複製している。
const OKINAWA_MUNICIPALITY_TO_REGION_NAME = {
  // 沖縄本島南部
  "那覇市": "沖縄本島南部",
  "糸満市": "沖縄本島南部",
  "豊見城市": "沖縄本島南部",
  "南城市": "沖縄本島南部",
  "与那原町": "沖縄本島南部",
  "南風原町": "沖縄本島南部",
  "八重瀬町": "沖縄本島南部",

  // 沖縄本島中部
  "宜野湾市": "沖縄本島中部",
  "浦添市": "沖縄本島中部",
  "沖縄市": "沖縄本島中部",
  "うるま市": "沖縄本島中部",
  "嘉手納町": "沖縄本島中部",
  "北谷町": "沖縄本島中部",
  "西原町": "沖縄本島中部",
  "読谷村": "沖縄本島中部",
  "北中城村": "沖縄本島中部",
  "中城村": "沖縄本島中部",

  // 沖縄本島北部
  "名護市": "沖縄本島北部",
  "本部町": "沖縄本島北部",
  "金武町": "沖縄本島北部",
  "国頭村": "沖縄本島北部",
  "大宜味村": "沖縄本島北部",
  "東村": "沖縄本島北部",
  "今帰仁村": "沖縄本島北部",
  "恩納村": "沖縄本島北部",
  "宜野座村": "沖縄本島北部",
  "伊江村": "沖縄本島北部",

  // 慶良間
  "渡嘉敷村": "慶良間",
  "座間味村": "慶良間",

  // 久米島
  "久米島町": "久米島",

  // 宮古
  "宮古島市": "宮古",
  "多良間村": "宮古",

  // 八重山
  "石垣市": "八重山",
  "竹富町": "八重山",
  "与那国町": "八重山",

  // その他離島
  "粟国村": "その他離島",
  "渡名喜村": "その他離島",
  "南大東村": "その他離島",
  "北大東村": "その他離島",
  "伊平屋村": "その他離島",
  "伊是名村": "その他離島"
};


// 「マチナウからの提案」専用の地域優先度判定。既存のgetAiAreaPriorityRank()
// (無変更、意味も変えない)とは完全に独立した新しい関数で、
// selectSuggestionCandidate()だけが使う。getVisibleShops()・通常カード一覧の
// 並び順には一切使わない。
// 0:市町村完全一致 1:userAreaNameが属する広域グループ 2:沖縄県全域
// 3:それ以外(空欄・未設定を含む)
// userAreaNameがnull/空文字の場合は誤って広域一致させないよう常に3を返す。
function getSuggestionAreaPriorityRank(
  shop
) {
  if (
    shop.postType !== "admin" ||
    userAreaName === null ||
    userAreaName === ""
  ) {
    return 3;
  }

  if (shop.area === userAreaName) {
    return 0;
  }

  const regionNameForUserArea =
    OKINAWA_MUNICIPALITY_TO_REGION_NAME[
      userAreaName
    ];

  if (
    typeof regionNameForUserArea === "string" &&
    shop.area === regionNameForUserArea
  ) {
    return 1;
  }

  if (shop.area === AI_AUTO_POST_WIDE_AREA_NAME) {
    return 2;
  }

  return 3;
}


// 「マチナウからの提案」の通常候補内で、同一の地域優先度
// (getSuggestionAreaPriorityRank)を持つ候補同士だけを並べ替えるための
// カテゴリー優先度。0:イベント 1:観光・体験 2:その他
// 地域優先度より上位のキーとしては絶対に使わない(第2ソートキー専用)。
function getSuggestionCategoryPriorityRank(
  shop
) {
  if (shop.category === "イベント") {
    return 0;
  }

  if (shop.category === "観光・体験") {
    return 1;
  }

  return 2;
}


// getVisibleShops()・shopMatchesFlashBannerKeywords()は一切変更せず、
// その結果を読むだけで「マチナウからの提案」の対象を選ぶ。
// 安全・交通・ライフライン該当の投稿があっても、現在地と無関係な地域
// (getSuggestionAreaPriorityRankが3を返す投稿)は安全最優先候補にしない。
function selectSuggestionCandidate() {
  const adminShops =
    getVisibleShops().filter(
      function(shop) {
        return shop.postType === "admin";
      }
    );

  if (adminShops.length === 0) {
    return null;
  }

  const nearbyAdminShops =
    adminShops
      .filter(
        function(shop) {
          return (
            getSuggestionAreaPriorityRank(
              shop
            ) <= 2
          );
        }
      )
      .sort(
        function(firstShop, secondShop) {
          return (
            getSuggestionAreaPriorityRank(
              firstShop
            ) -
            getSuggestionAreaPriorityRank(
              secondShop
            )
          );
        }
      );

  const safetyShop =
    nearbyAdminShops.find(
      function(shop) {
        return shopMatchesFlashBannerKeywords(
          shop
        );
      }
    );

  if (safetyShop) {
    return {
      shop: safetyShop,
      isSafety: true
    };
  }

  // 安全情報が無い場合だけ、category が「イベント」「観光・体験」の
  // 投稿だけをホワイトリストとして通常候補にする(「お知らせ」は対象外)。
  // 同じ地域優先度の中ではイベント→観光・体験の順に並べ替える。
  // nearbyAdminShops自体(地域優先度の並び)は変更しない。
  const normalCandidates =
    nearbyAdminShops
      .filter(
        function(shop) {
          return (
            shop.category === "イベント" ||
            shop.category === "観光・体験"
          );
        }
      )
      .sort(
        function(firstShop, secondShop) {
          const areaPriorityDifference =
            getSuggestionAreaPriorityRank(
              firstShop
            ) -
            getSuggestionAreaPriorityRank(
              secondShop
            );

          if (areaPriorityDifference !== 0) {
            return areaPriorityDifference;
          }

          return (
            getSuggestionCategoryPriorityRank(
              firstShop
            ) -
            getSuggestionCategoryPriorityRank(
              secondShop
            )
          );
        }
      );

  if (normalCandidates.length === 0) {
    return null;
  }

  return {
    shop: normalCandidates[0],
    isSafety: false
  };
}


// Ver1.8 Phase2 STEP4-D｜常設店舗広告(isPermanentAd:true)が✨の一般候補に
// なれるかを判定する専用関数。postType!=="admin"のため既存の
// getSuggestionAreaPriorityRank()(admin専用ゲート)は使わず、この関数だけで
// 独立して判定する。新しい地域判定体系は作らず、既存のuserAreaName解決結果
// (resolveAreaNameFromCoordinates()、Google Geocoderのlocality名)と
// shop.area(convertSubmissionToShop()で既にtrim済み)を、既存の
// getSuggestionAreaPriorityRank()と同じ「文字列の完全一致」だけで比較する。
// admin投稿のlatitude/longitudeは店舗所在地を保証しない(運営担当者が
// 投稿作成時にいた場所になり得る)ため、意図的に緯度経度・距離計算は
// 一切使わない。areaが空、または広域を示す特別値
// AI_AUTO_POST_WIDE_AREA_NAME("沖縄県全域")の場合は、単一店舗の常設広告としては
// 現在地との関連を確認できないため、安全側(候補外)に倒す。
function isPermanentAdRelevantToUserArea(shop) {
  if (
    typeof userAreaName !== "string" ||
    userAreaName === ""
  ) {
    return false;
  }

  if (
    typeof shop.area !== "string" ||
    shop.area === ""
  ) {
    return false;
  }

  if (shop.area === AI_AUTO_POST_WIDE_AREA_NAME) {
    return false;
  }

  return shop.area === userAreaName;
}

// ✨「あなたへの提案」専用の候補選定。selectSuggestionCandidate()本体には
// 一切触れず、店舗一覧のselectedCategoryにも依存しない(getVisibleShops()
// ではなくグローバルshops配列全体を対象にするため、カテゴリー切替・
// お気に入り切替の影響を受けない)。既存のgetSuggestionAreaPriorityRank()・
// getSuggestionCategoryPriorityRank()・shopMatchesFlashBannerKeywords()・
// getDateValue()はいずれも無変更のまま呼び出すだけ。
// 緊急・防災・ライフライン・交通障害(shopMatchesFlashBannerKeywords()一致)は
// 明示的に除外し、この枠では扱わない(将来「今、知っておきたいこと」へ集約)。
// authorType==="admin"(運営手動投稿)も明示的に除外する(🔥今日のマチナウ専用
// にするため、selectTodayMachinauCandidate()との重複を防ぐ)。ただし
// authorType===""(旧admin投稿、authorType未設定)は後方互換のため
// 自動除外しない。
// Ver1.8 Phase2 STEP4-D｜上記の公式イベント/観光候補が1件も無い場合に限り、
// 常設店舗広告(isPermanentAd:true かつisPermanentAdRelevantToUserArea()が
// true)をフォールバック候補にする。公式候補が既にある場合は常設広告を
// 一切見ない(常設広告が公式候補を押し退けることはない)。
function selectTravelerSuggestionCandidate() {
  const candidates =
    shops
      .filter(function(shop) {
        return (
          shop.postType === "admin" &&
          shop.authorType !== "admin" &&
          getSuggestionAreaPriorityRank(shop) <= 2 &&
          (
            shop.category === "イベント" ||
            shop.category === "観光・体験"
          ) &&
          shopMatchesFlashBannerKeywords(shop) === false
        );
      })
      .sort(function(firstShop, secondShop) {
        const areaPriorityDifference =
          getSuggestionAreaPriorityRank(firstShop) -
          getSuggestionAreaPriorityRank(secondShop);

        if (areaPriorityDifference !== 0) {
          return areaPriorityDifference;
        }

        const categoryPriorityDifference =
          getSuggestionCategoryPriorityRank(firstShop) -
          getSuggestionCategoryPriorityRank(secondShop);

        if (categoryPriorityDifference !== 0) {
          return categoryPriorityDifference;
        }

        return (
          getDateValue(secondShop.createdAt) -
          getDateValue(firstShop.createdAt)
        );
      });

  if (candidates.length > 0) {
    return candidates[0];
  }

  const permanentAdCandidates =
    shops
      .filter(function(shop) {
        return (
          shop.isPermanentAd === true &&
          isPermanentAdRelevantToUserArea(shop)
        );
      })
      .sort(function(firstShop, secondShop) {
        return (
          getDateValue(secondShop.createdAt) -
          getDateValue(firstShop.createdAt)
        );
      });

  if (permanentAdCandidates.length === 0) {
    return null;
  }

  return permanentAdCandidates[0];
}


// Ver1.8 Phase1｜AIコンシェルジュへ渡す候補一覧。selectTravelerSuggestionCandidate()
// と全く同じ絞り込み条件・並び順を使うが、先頭1件だけでなく最大
// AI_CONCIERGE_MAX_CANDIDATES件を返す点だけが異なる。selectTravelerSuggestionCandidate()
// 自体は無変更のまま保持し、フォールバック用の候補選定として引き続き使う。
const AI_CONCIERGE_MAX_CANDIDATES =
  5;

// Ver1.8 Phase1(実機不具合調査・修正)｜クライアントから/api/moderate-submission
// (mode=aiConcierge)へのfetch()には元々タイムアウトが無く、実ブラウザでの
// 検証で、接続が途中で切れる状況下ではfetch()が拒否されるまで15秒以上かかる
// ことを確認した(サーバー側のAI_CONCIERGE_TIMEOUT_MS=8000より大幅に長い)。
// その間aiConciergeState.statusは"loading"のまま固着し、✨カードが
// 「AIが今のあなたに合う提案を考えています…」表示から進まなくなる。
// サーバー側の時間予算(8秒)に余裕を持たせた値でクライアント側にも
// タイムアウトを設け、必ずunavailable状態へ遷移してフォールバック
// 表示へ進めるようにする。
const AI_CONCIERGE_CLIENT_FETCH_TIMEOUT_MS =
  12000;

// Ver1.8 Phase1(重要情報優先の確認・修正)｜"factual_info"候補にのみ付与する
// 短い事実要約(shop.messageの先頭のみ)の最大文字数。全文送信は行わず、
// トークン増加を抑えるため短く保つ。
const AI_CONCIERGE_FACT_SUMMARY_MAX_LENGTH =
  80;

// AIコンシェルジュ Phase2｜api/moderate-submission.jsのAI_CONCIERGE_FIELD_
// MAX_LENGTHSと同じ値(サーバー側で再度クリップされるための安全網であり、
// ここでの値はネットワーク送信量を抑えるための1次的な切り詰め)。
const AI_CONCIERGE_CONTENT_EXCERPT_MAX_LENGTH =
  180;

const AI_CONCIERGE_LOCATION_LABEL_MAX_LENGTH =
  60;

// Ver1.8 Phase2 STEP4-D｜selectTravelerSuggestionCandidate()と同じ思想で、
// 公式のイベント/観光候補を優先し、その件数がAI_CONCIERGE_MAX_CANDIDATESに
// 満たない場合だけ、残り枠を常設店舗広告(isPermanentAdRelevantToUserArea()が
// trueのもの)で埋める。公式候補を後ろへ押し出すことはなく、常時
// 常設広告だけでAIコンシェルジュ候補を占有することもない。
function selectAiConciergeCandidates() {
  const officialCandidates = shops
    .filter(function(shop) {
      return (
        shop.postType === "admin" &&
        shop.authorType !== "admin" &&
        getSuggestionAreaPriorityRank(shop) <= 2 &&
        (
          shop.category === "イベント" ||
          shop.category === "観光・体験"
        ) &&
        shopMatchesFlashBannerKeywords(shop) === false
      );
    })
    .sort(function(firstShop, secondShop) {
      const areaPriorityDifference =
        getSuggestionAreaPriorityRank(firstShop) -
        getSuggestionAreaPriorityRank(secondShop);

      if (areaPriorityDifference !== 0) {
        return areaPriorityDifference;
      }

      const categoryPriorityDifference =
        getSuggestionCategoryPriorityRank(firstShop) -
        getSuggestionCategoryPriorityRank(secondShop);

      if (categoryPriorityDifference !== 0) {
        return categoryPriorityDifference;
      }

      return (
        getDateValue(secondShop.createdAt) -
        getDateValue(firstShop.createdAt)
      );
    });

  if (officialCandidates.length >= AI_CONCIERGE_MAX_CANDIDATES) {
    return officialCandidates.slice(0, AI_CONCIERGE_MAX_CANDIDATES);
  }

  const permanentAdCandidates = shops
    .filter(function(shop) {
      return (
        shop.isPermanentAd === true &&
        isPermanentAdRelevantToUserArea(shop)
      );
    })
    .sort(function(firstShop, secondShop) {
      return (
        getDateValue(secondShop.createdAt) -
        getDateValue(firstShop.createdAt)
      );
    });

  return officialCandidates
    .concat(permanentAdCandidates)
    .slice(0, AI_CONCIERGE_MAX_CANDIDATES);
}


// Ver1.8 Phase1(設計修正)｜以下4つは、それぞれ⚡🔥の既存候補選定関数
// (selectFactualImportantInfoCandidate()・selectTodayMachinauCandidate())と
// 全く同じ絞り込み条件・並び順を使うが、先頭1件だけでなく複数件を返す点だけが
// 異なる。selectFactualImportantInfoCandidate()・selectTodayMachinauCandidate()
// 自体は無変更のまま保持し、⚡🔥表示用の候補選定として引き続き使う。

// Ver1.8 Phase1(重要情報優先の確認・修正)｜AIコンシェルジュの候補プール
//構築にのみ使う「重要情報」判定。既存のFLASH_BANNER_*_KEYWORDS・
// FACTUAL_IMPORTANT_INFO_SOURCE_TYPESはadmin-source-collect.jsの
// DRAFT_*_KEYWORDSと同期が必要な既存資産のため変更しない。実際の⚡カード
// 表示(selectFactualImportantInfoCandidate())にも一切影響しない。
// 台風・警報等の既存キーワードに加え、休園・臨時休業等の閉鎖・臨時変更を
// 示す語も対象に含め、情報源sourceTypeも「観光施設」(施設公式発表)を
// 追加で許容する(ジャングリア沖縄等の公式発表が「観光施設」区分で
// 登録される可能性があるため)。
// Ver1.8 Phase1(GPSボタン不具合修正)｜AI_CONCIERGE_IMPORTANT_SOURCE_TYPESは
// FACTUAL_IMPORTANT_INFO_SOURCE_TYPES(このファイル下方で定義)を参照するため、
// 定義前参照(TDZ)を避けるためFACTUAL_IMPORTANT_INFO_SOURCE_TYPESの定義直後に
// 移設している(このファイル下方を参照)。

const AI_CONCIERGE_CLOSURE_KEYWORDS =
  [
    "休園", "休館", "臨時休業", "閉園", "閉館",
    "営業時間変更", "時間変更", "中止", "延期"
  ];

function matchesAiConciergeImportantKeywords(
  shop
) {
  const combinedText =
    (shop.title || "") +
    " " +
    (shop.message || "");

  return (
    FLASH_BANNER_EMERGENCY_KEYWORDS.some(
      function(keyword) {
        return combinedText.includes(keyword);
      }
    ) ||
    FLASH_BANNER_LIFELINE_KEYWORDS.some(
      function(keyword) {
        return combinedText.includes(keyword);
      }
    ) ||
    FLASH_BANNER_TRANSPORT_KEYWORDS.some(
      function(keyword) {
        return combinedText.includes(keyword);
      }
    ) ||
    AI_CONCIERGE_CLOSURE_KEYWORDS.some(
      function(keyword) {
        return combinedText.includes(keyword);
      }
    )
  );
}

function selectFactualImportantInfoCandidatesForAiConcierge() {
  return shops
    .filter(function(shop) {
      if (shop.postType !== "admin") {
        return false;
      }

      if (shop.authorType !== "ai") {
        return false;
      }

      if (
        AI_CONCIERGE_IMPORTANT_SOURCE_TYPES.includes(
          shop.sourceType
        ) === false
      ) {
        return false;
      }

      // Ver1.8 Phase1(重要情報優先の確認・修正)｜AIコンシェルジュ候補プールでは
      // 「重要情報」であることを示すキーワードに一致した場合のみ対象とする
      // (地域優先度によるフォールバック採用はしない。台風・警報・休園等は
      // 地域が多少ずれていても優先して検討させたいため)。
      return matchesAiConciergeImportantKeywords(
        shop
      );
    })
    .sort(function(firstShop, secondShop) {
      const areaPriorityDifference =
        getSuggestionAreaPriorityRank(firstShop) -
        getSuggestionAreaPriorityRank(secondShop);

      if (areaPriorityDifference !== 0) {
        return areaPriorityDifference;
      }

      return (
        getDateValue(secondShop.createdAt) -
        getDateValue(firstShop.createdAt)
      );
    });
}


// マチナウAI一本化「お知らせ」接続｜街を見るAIが収集・投稿まで成功させた
// authorType:"ai"かつcategory:"お知らせ"(resolveDraftCategory()の既定/
// 安全キーワード一致カテゴリー、api/admin-source-collect.js参照)は、
// 従来この関数の対象外だったため、重要安全情報(factual_info)以外は
// buildAiConciergeCandidatePool()のどのsourceTypeにも該当せず、マチナウAI
// へ一切届いていなかった。既存のadmin投稿(shop.authorType==="admin")の
// 条件は変更せず、この1条件だけを additional で許可する(既存経路は無変更)。
function selectTodayMachinauCandidatesForAiConcierge() {
  return shops
    .filter(function(shop) {
      return (
        shop.postType === "admin" &&
        (
          shop.authorType === "admin" ||
          (
            shop.authorType === "ai" &&
            shop.category === "お知らせ"
          )
        ) &&
        getSuggestionAreaPriorityRank(shop) <= 2
      );
    })
    .sort(function(firstShop, secondShop) {
      const areaPriorityDifference =
        getSuggestionAreaPriorityRank(firstShop) -
        getSuggestionAreaPriorityRank(secondShop);

      if (areaPriorityDifference !== 0) {
        return areaPriorityDifference;
      }

      return (
        getDateValue(secondShop.createdAt) -
        getDateValue(firstShop.createdAt)
      );
    });
}


// 一般店舗・施設用。getSuggestionAreaPriorityRank()はpostType!=="admin"の
// shopには常に3(最低)を返す設計(admin/AIコンテンツ専用の地域優先度判定)
// のため、一般店舗の絞り込みには使えない。post.html経由の投稿はarea
// フィールドを持たないことが多いため、既存calculateDistance()による
// 距離順ソートのみを用いる(新しいスコアリングは作らない)。緯度経度が
// 双方とも取得できない店舗は「明らかに無関係かどうか判定できない」ため
// 候補に含めない。
function selectGeneralShopCandidatesForAiConcierge() {
  if (
    !Number.isFinite(userLatitude) ||
    !Number.isFinite(userLongitude)
  ) {
    return [];
  }

  return shops
    .filter(function(shop) {
      return (
        shop.postType !== "admin" &&
        Number.isFinite(shop.latitude) &&
        Number.isFinite(shop.longitude)
      );
    })
    .sort(function(firstShop, secondShop) {
      return (
        calculateDistance(
          userLatitude,
          userLongitude,
          firstShop.latitude,
          firstShop.longitude
        ) -
        calculateDistance(
          userLatitude,
          userLongitude,
          secondShop.latitude,
          secondShop.longitude
        )
      );
    });
}


// 地域おすすめ用。showRegionRecommendationsForArea()が既にisPublished・
// targetAreas(userAreaName一致)で絞り込み済みのregionRecommendationArticles
// をそのまま使う(追加のFirestore読み取り・追加フィルタは行わない)。
function selectRegionRecommendationCandidatesForAiConcierge() {
  return Array.isArray(regionRecommendationArticles)
    ? regionRecommendationArticles
    : [];
}


// Ver1.8 Phase1(設計修正)｜候補1件(shop)をAIコンシェルジュ用の共通形式へ
// 変換する。sourceTypeはAIへの説明用ラベルであり、内部の3枠分離条件には
// 一切使わない(条件は各select...ForAiConcierge()側で既に確定済み)。
function buildAiConciergeCandidateFromShop(
  shop,
  sourceType
) {
  const distanceKm =
    Number.isFinite(userLatitude) &&
    Number.isFinite(userLongitude) &&
    Number.isFinite(shop.latitude) &&
    Number.isFinite(shop.longitude)
      ? calculateDistance(
          userLatitude,
          userLongitude,
          shop.latitude,
          shop.longitude
        )
      : null;

  let availabilityHint =
    "";

  if (shop.isOpen24Hours) {
    availabilityHint =
      "24時間";
  } else if (
    shop.businessStartTime &&
    shop.businessEndTime
  ) {
    availabilityHint =
      shop.businessStartTime +
      "〜" +
      shop.businessEndTime;
  }

  // Ver1.8 Phase1(重要情報優先の確認・修正)｜title/category/availabilityHintだけ
  // では「休園」等の事実が欠落し得るため、"factual_info"(重要情報)候補に限り、
  // 既存shop.message(本文、追加のFirestore取得なし)の先頭のみを短い事実要約
  // として付与する。本文全文は送らず、他のsourceType(shop/traveler_suggestion等、
  // 通常は件数も多い)には付けないことでトークン増加を抑える。
  const factSummary =
    sourceType === "factual_info" &&
    typeof shop.message === "string"
      ? shop.message
          .trim()
          .slice(0, AI_CONCIERGE_FACT_SUMMARY_MAX_LENGTH)
      : "";

  // AIコンシェルジュ Phase2｜候補の「事実落ち」対策。既存のshop.message
  // (本文)・shop.address(場所)・shop.websiteUrl(情報元)・shop.expiresAt
  // (有効期限)は、いずれもconvertSubmissionToShop()が既に持っている
  // 実在のフィールドで、新しいデータは作らない。factSummaryとは異なり
  // sourceTypeを問わず付与する(factSummaryはfactual_info専用のまま
  // 無変更で残す)。
  const contentExcerpt =
    typeof shop.message === "string"
      ? shop.message
          .trim()
          .slice(0, AI_CONCIERGE_CONTENT_EXCERPT_MAX_LENGTH)
      : "";

  const locationLabel =
    typeof shop.address === "string"
      ? shop.address
          .trim()
          .slice(0, AI_CONCIERGE_LOCATION_LABEL_MAX_LENGTH)
      : "";

  const sourceUrl =
    typeof shop.websiteUrl === "string"
      ? shop.websiteUrl
      : "";

  return {
    id: "shop:" + shop.firestoreId,
    sourceType: sourceType,
    title: shop.title,
    category: shop.category,
    area: shop.area,
    distanceKm:
      distanceKm !== null
        ? Math.round(distanceKm * 10) / 10
        : null,
    availabilityHint: availabilityHint,
    factSummary: factSummary,
    shopName:
      typeof shop.name === "string"
        ? shop.name
        : "",
    contentExcerpt: contentExcerpt,
    locationLabel: locationLabel,
    validUntilHint:
      buildAiConciergeValidUntilHint(
        shop.expiresAt
      ),
    sourceUrl: sourceUrl,

    // マチナウAI一本化「お知らせ」接続｜新しいFirestoreフィールドは作らず、
    // 既存のshop.authorType(submissionsに既に保存済み)をそのまま
    // candidateへ通す。Terra側でadmin(運営が直接投稿)とai(街を見るAIが
    // 自動収集)を区別できるようにするためだけの追加(buildAiConcierge
    // ChatInstructions()参照)。
    authorType:
      typeof shop.authorType === "string"
        ? shop.authorType
        : "",

    // 情報源の信用区分 Phase1｜新しいFirestoreフィールドは作らず、既存の
    // shop.sourceTrust(convertSubmissionToShop()が既にsubmissions.
    // sourceTrustから通してきた値)をそのままcandidateへ渡す。authorTypeとは
    // 別軸。値の厳格な検証はapi/moderate-submission.jsのsanitizeAiConcierge
    // Candidate()側で行う(未知の値はそこで空文字に落ちる)。
    sourceTrust:
      typeof shop.sourceTrust === "string"
        ? shop.sourceTrust
        : ""
  };
}


// AIコンシェルジュ Phase2｜期限切れの除外自体は既存の候補選定ロジック
// (getVisibleShops()等、この関数より前の段階)で完了済み。ここで作るのは
// 「あとどれくらい有効か」という付随ヒントのみで、AI自身に有効/無効の
// 判定をさせるためのものではない(プロンプト側にも明記)。既存の
// getDateValue()をそのまま再利用し、新しい日付解析ロジックは作らない。
function buildAiConciergeValidUntilHint(
  expiresAt
) {
  const expiresAtMillis =
    getDateValue(
      expiresAt
    );

  if (expiresAtMillis === 0) {
    return "";
  }

  const remainingMillis =
    expiresAtMillis -
    Date.now();

  if (remainingMillis <= 0) {
    return "";
  }

  const remainingHours =
    remainingMillis /
    (60 * 60 * 1000);

  if (remainingHours < 24) {
    return (
      "あと約" +
      Math.max(1, Math.round(remainingHours)) +
      "時間"
    );
  }

  return (
    "あと約" +
    Math.round(remainingHours / 24) +
    "日"
  );
}


// 地域おすすめ1件をAIコンシェルジュ用の共通形式へ変換する。idが
// 取得できない記事(showRegionRecommendationsForArea()の変更前に
// 取得された等)はnullを返し、呼び出し元で除外する。
function buildAiConciergeCandidateFromRegionArticle(
  article
) {
  if (
    !article ||
    typeof article.id !== "string" ||
    article.id === ""
  ) {
    return null;
  }

  // AIコンシェルジュ Phase2｜地域おすすめにはexpiresAt相当のフィールドが
  // 存在しない(既存調査で確認済み)ため、validUntilHintは付与しない
  // (存在しないフィールドを推測で作らない)。content/websiteUrlは
  // Firestoreの実フィールド(admin-region-picks.htmlが保存)であり、
  // showRegionRecommendationsForArea()が取得したarticleに既に含まれている。
  const contentExcerpt =
    typeof article.content === "string"
      ? article.content
          .trim()
          .slice(0, AI_CONCIERGE_CONTENT_EXCERPT_MAX_LENGTH)
      : "";

  const sourceUrl =
    typeof article.websiteUrl === "string"
      ? article.websiteUrl
      : "";

  return {
    id: "region:" + article.id,
    sourceType: "region_recommendation",
    title:
      typeof article.title === "string"
        ? article.title
        : "",
    category: "",
    area:
      typeof article.regionName === "string"
        ? article.regionName
        : "",
    distanceKm: null,
    availabilityHint: "",
    contentExcerpt: contentExcerpt,
    sourceUrl: sourceUrl
  };
}


// Ver1.8 Phase1(設計修正)｜AIコンシェルジュ専用の候補プール。
// マチナウが既に持っている安全な情報源(⚡→🔥→✨→地域おすすめ→一般店舗の順)
// から、既存の各選定関数(いずれも無変更)をそのまま使って集め、
// 最大AI_CONCIERGE_MAX_CANDIDATES件になった時点で打ち切る。新しい
// スコアリング式は作らず、各情報源が既に持つ並び順(地域優先・緊急度・
// 距離・新しさ)と、この優先順(タプル)だけで絞り込む。IDが重複した場合
// のみ後続を捨てる(実際にはid種別・条件が排他的なため通常は発生しない)。
function buildAiConciergeCandidatePool() {
  const pooledCandidates =
    [];

  const seenCandidateIds =
    {};

  function addCandidateIfRoom(candidate) {
    if (
      !candidate ||
      pooledCandidates.length >= AI_CONCIERGE_MAX_CANDIDATES
    ) {
      return;
    }

    if (seenCandidateIds[candidate.id]) {
      return;
    }

    seenCandidateIds[candidate.id] =
      true;

    pooledCandidates.push(
      candidate
    );
  }

  selectFactualImportantInfoCandidatesForAiConcierge().forEach(
    function(shop) {
      addCandidateIfRoom(
        buildAiConciergeCandidateFromShop(
          shop,
          "factual_info"
        )
      );
    }
  );

  selectTodayMachinauCandidatesForAiConcierge().forEach(
    function(shop) {
      addCandidateIfRoom(
        buildAiConciergeCandidateFromShop(
          shop,
          "official_today"
        )
      );
    }
  );

  selectAiConciergeCandidates().forEach(
    function(shop) {
      addCandidateIfRoom(
        buildAiConciergeCandidateFromShop(
          shop,
          "traveler_suggestion"
        )
      );
    }
  );

  selectRegionRecommendationCandidatesForAiConcierge().forEach(
    function(article) {
      addCandidateIfRoom(
        buildAiConciergeCandidateFromRegionArticle(
          article
        )
      );
    }
  );

  selectGeneralShopCandidatesForAiConcierge().forEach(
    function(shop) {
      addCandidateIfRoom(
        buildAiConciergeCandidateFromShop(
          shop,
          "shop"
        )
      );
    }
  );

  return pooledCandidates;
}


// Ver1.8 Phase1(設計修正)｜AIが返したsuggestedCandidateId(プレフィックス付き)
// から、実在データを解決する。"shop:"はshops配列(Firestore submissions)、
// "region:"はregionRecommendationArticlesを正本とし、いずれも見つからなければ
// nullを返す(呼び出し元が描画を諦めてルールベースへ委ねる)。
function resolveAiConciergeCandidateRealData(
  candidateId
) {
  if (typeof candidateId !== "string") {
    return null;
  }

  if (candidateId.indexOf("shop:") === 0) {
    const firestoreId =
      candidateId.slice("shop:".length);

    const matchedShop =
      shops.find(function(shop) {
        return (
          shop.firestoreId ===
          firestoreId
        );
      });

    if (!matchedShop) {
      return null;
    }

    return {
      title: matchedShop.title,

      openDetail: function() {
        openShopModal(
          matchedShop.firestoreId,
          "ai_concierge"
        );
      }
    };
  }

  if (candidateId.indexOf("region:") === 0) {
    const articleId =
      candidateId.slice("region:".length);

    const matchedArticle =
      Array.isArray(regionRecommendationArticles)
        ? regionRecommendationArticles.find(
            function(article) {
              return (
                article &&
                article.id === articleId
              );
            }
          )
        : null;

    if (!matchedArticle) {
      return null;
    }

    return {
      title:
        typeof matchedArticle.title === "string"
          ? matchedArticle.title
          : "",

      // 地域おすすめには既存の詳細モーダルが無いため、詳細ボタンは
      // 表示しない(新しいモーダルは作らない)。
      openDetail: null
    };
  }

  return null;
}


// getWeatherConditionEmoji()の分類結果と、buildWeatherAdviceText()と同じ
// heatIndexC(なければtemperatureC)の35℃基準を再利用して天候を分類する。
// getWeatherConditionEmoji()・buildWeatherAdviceText()自体は変更しない。
function resolveSuggestionWeatherCategory(weather) {
  // 天気機能撤去｜天気データが無い場合は天候によらない一般的な文言にする。
  if (!weather) {
    return "OTHER";
  }

  const heatIndexForCategory =
    weather.heatIndexC !== null
      ? weather.heatIndexC
      : weather.temperatureC;

  if (
    heatIndexForCategory !== null &&
    heatIndexForCategory >= 35
  ) {
    return "HOT";
  }

  const conditionEmoji =
    getWeatherConditionEmoji(
      weather.conditionCode
    );

  if (
    conditionEmoji === "☂" ||
    conditionEmoji === "⛈"
  ) {
    return "RAIN";
  }

  if (
    conditionEmoji === "☀️" ||
    conditionEmoji === "☁️"
  ) {
    return "SUNNY";
  }

  return "OTHER";
}


function buildSuggestionMessageText(candidate, weather) {
  const shopTitle =
    candidate.shop.title;

  if (candidate.isSafety) {
    return getMachinauTranslation(
      "suggestion_safety",
      getCurrentMachinauLanguage()
    ).replace(
      "{TITLE}",
      shopTitle
    );
  }

  const weatherCategory =
    resolveSuggestionWeatherCategory(
      weather
    );

  if (weatherCategory === "RAIN") {
    return getMachinauTranslation(
      "suggestion_rain",
      getCurrentMachinauLanguage()
    ).replace(
      "{TITLE}",
      shopTitle
    );
  }

  if (weatherCategory === "HOT") {
    return getMachinauTranslation(
      "suggestion_hot",
      getCurrentMachinauLanguage()
    ).replace(
      "{TITLE}",
      shopTitle
    );
  }

  if (weatherCategory === "SUNNY") {
    return getMachinauTranslation(
      "suggestion_sunny",
      getCurrentMachinauLanguage()
    ).replace(
      "{TITLE}",
      shopTitle
    );
  }

  return getMachinauTranslation(
    "suggestion_general",
    getCurrentMachinauLanguage()
  ).replace(
    "{TITLE}",
    shopTitle
  );
}


function updateSuggestionCard(weather) {
  const suggestionCard =
    document.getElementById("suggestionCard");

  const suggestionMessage =
    document.getElementById("suggestionMessage");

  const suggestionDetailButton =
    document.getElementById("suggestionDetailButton");

  if (
    !suggestionCard ||
    !suggestionMessage ||
    !suggestionDetailButton
  ) {
    return;
  }

  const candidate =
    selectSuggestionCandidate();

  if (!candidate) {
    suggestionCard.style.display = "none";
    suggestionDetailButton.style.display = "none";
    suggestionDetailButton.onclick = null;
    return;
  }

  suggestionMessage.textContent =
    buildSuggestionMessageText(
      candidate,
      weather
    );

  suggestionDetailButton.style.display = "";

  suggestionDetailButton.onclick =
    function() {
      openShopModal(
        candidate.shop.firestoreId,
        "suggestion"
      );
    };

  suggestionCard.style.display = "";
}


// ✨「あなたへの提案」専用の薄い更新関数。updateSuggestionCard()本体には
// 一切触れず、#suggestionCardのDOMだけを再利用する。候補選定は
// selectTravelerSuggestionCandidate()(selectedCategoryに非依存)、
// メッセージ生成は既存buildSuggestionMessageText()をそのまま再利用する
// (isSafetyは常にfalseを渡す。selectTravelerSuggestionCandidate()が
// 安全系を候補から除外済みのため)。
// userAreaName未確定(GPS未取得)、または天候未取得の場合は必ず非表示にする。
// 那覇等へのフォールバック表示は行わない。
function updateTravelerSuggestionCard() {
  const suggestionCard =
    document.getElementById("suggestionCard");

  // マチナウAI一本化 Phase1修正｜本カードは廃止済みのため常に非表示にする。
  // 呼び出し元(renderShops()等)がどの経路からこの関数を呼んでも再表示
  // されないよう、関数の先頭でガードする。以下の既存ロジック(ルールベース
  // フォールバック含む)は削除・変更せずそのまま残すが、この時点で
  // returnするため到達しなくなるだけにする。
  if (suggestionCard) {
    suggestionCard.style.display = "none";
  }

  return;

  const suggestionMessage =
    document.getElementById("suggestionMessage");

  const suggestionDetailButton =
    document.getElementById("suggestionDetailButton");

  if (
    !suggestionCard ||
    !suggestionMessage ||
    !suggestionDetailButton
  ) {
    return;
  }

  // Ver1.8｜GPS取得前を独立カードとして見せるための追加専用の要素参照。
  // この先の本物の提案ロジック(selectedShop以降)には一切関与しない。
  const suggestionPlaceholderMain =
    document.getElementById("suggestionPlaceholderMain");

  const suggestionPlaceholderCtaButton =
    document.getElementById("suggestionPlaceholderCtaButton");

  if (suggestionPlaceholderMain) {
    suggestionPlaceholderMain.style.display = "none";
  }

  if (suggestionPlaceholderCtaButton) {
    suggestionPlaceholderCtaButton.style.display = "none";
  }

  // Ver1.8 Phase1(プレースホルダー固着修正)｜GPS未取得かどうかは、既存の
  // userLatitude/userLongitude(getLocation()成功時にのみ設定される、
  // getLocation()自体は無変更)で判定する。userAreaNameは地域名解決
  // (resolveAreaNameFromCoordinates())が失敗した場合に空のまま残り得るが、
  // これはGPS未取得とは別の状態のため、プレースホルダー判定には使わない
  // (地域名がnullでもGPS取得済みならAIコンシェルジュ/フォールバックへ進む)。
  const isGpsAcquiredForSuggestion =
    Number.isFinite(userLatitude) &&
    Number.isFinite(userLongitude);

  // 天気機能撤去｜天気の取得を待たず、GPS取得済みなら提案へ進む。
  if (
    !isGpsAcquiredForSuggestion
  ) {
    // Ver1.8｜GPS未取得時は非表示にせず、マチナウの提案機能そのものを
    // 独立カードとして案内する。GPS取得成功後はこのifを通らなくなり、
    // 既存ロジックがそのまま本来の提案へ置き換える。
    if (suggestionPlaceholderMain) {
      suggestionPlaceholderMain.style.display = "";
    }

    if (suggestionPlaceholderCtaButton) {
      suggestionPlaceholderCtaButton.style.display = "";
    }

    suggestionMessage.textContent =
      getMachinauTranslation(
        "suggestion_placeholder_message",
        getCurrentMachinauLanguage()
      );

    suggestionDetailButton.style.display = "none";
    suggestionDetailButton.onclick = null;
    suggestionCard.style.display = "";
    return;
  }

  // Ver1.8 Phase1｜AIコンシェルジュの状態がこのGPSセッションのものであれば、
  // ルールベースより先に確認する。この先のルールベース処理
  // (selectTravelerSuggestionCandidate()以降)は一切変更しない。AI側が
  // loading/success以外(unavailable・古いセッション・対象言語の結果なし)
  // の場合は、必ずこの先のルールベース処理まで到達してフォールバックする。
  const currentLanguageForAiConcierge =
    getCurrentMachinauLanguage();

  if (
    aiConciergeState.gpsSessionId ===
    machinauSuggestionGpsSessionId
  ) {
    if (aiConciergeState.status === "loading") {
      // AIコンシェルジュ Phase2｜GPS→天気→AI判断という複数ステップの
      // 待機中に「マチナウが今どうするか考えている」ことが伝わるよう、
      // 2段階の文言に分ける(大規模なレイアウト変更は行わず、既存の
      // suggestionMessage 1箇所のテキストだけを差し替える)。
      suggestionMessage.textContent =
        getMachinauTranslation(
          aiConciergeState.loadingPhase === "thinking"
            ? "suggestion_ai_loading"
            : "suggestion_ai_checking",
          currentLanguageForAiConcierge
        );

      suggestionDetailButton.style.display = "none";
      suggestionDetailButton.onclick = null;
      suggestionCard.style.display = "";
      return;
    }

    // Ver1.8 Phase1(設計修正)｜候補プールが0件だった専用状態。
    // GPS取得前のプレースホルダー(userAreaName未確定時の分岐)へは
    // 戻さず、✨カードを維持したまま専用の案内文を表示する。
    // ルールベースへは進まない(候補プールにはselectTravelerSuggestionCandidate()
    // の対象も含まれているため、ここが0件ならルールベースも通常0件になる)。
    if (aiConciergeState.status === "empty") {
      suggestionMessage.textContent =
        getMachinauTranslation(
          "suggestion_no_candidates_message",
          currentLanguageForAiConcierge
        );

      suggestionDetailButton.style.display = "none";
      suggestionDetailButton.onclick = null;
      suggestionCard.style.display = "";
      return;
    }

    if (aiConciergeState.status === "success") {
      const cachedAiSuggestion =
        aiConciergeState.suggestionsByLanguage[
          currentLanguageForAiConcierge
        ];

      if (cachedAiSuggestion) {
        const didRenderAiSuggestion =
          renderAiConciergeSuggestionContent(
            cachedAiSuggestion,
            suggestionMessage,
            suggestionDetailButton
          );

        if (didRenderAiSuggestion) {
          suggestionCard.style.display = "";
          return;
        }
      }
    }
  }

  // Ver1.8 Phase1(カード非表示禁止の修正)｜ここに到達するのは、AI状態が
  // このセッションにまだ紐付いていない・AI応答が失敗/不正だった・言語別
  // キャッシュが無い等、理由を問わずAI経路で描画できなかった場合。
  // 以前はここで既存の狭いselectTravelerSuggestionCandidate()(postType==="admin"
  // かつイベント/観光・体験限定)だけを見てcandidate無しならカードを
  // display:noneにしていたが、AIコンシェルジュの候補プールが一般店舗・
  // 地域おすすめまで広がった現在、この狭いフォールバックだけでは
  // 「候補は実在するのにカードが消える」状態になり得る。
  // selectTravelerSuggestionCandidate()本体・buildSuggestionMessageText()は
  // 一切変更せず、単にこの最終フォールバックでの呼び出しをやめ、AI
  // コンシェルジュ用の候補プール(buildAiConciergeCandidatePool()、
  // factual_info→今日のマチナウ→従来✨候補→地域おすすめ→一般店舗の
  // 優先順、新しいスコアリングは追加しない)の先頭候補を、AI生成文を
  // 使わず安全に表示する。GPS取得後にこの経路でカードを非表示にする
  // ことはない。
  //
  // buildAiConciergeCandidatePool()〜renderAiConciergeFallbackContent()だけを
  // try/catchで保護する。未捕捉のJavaScript例外があった場合でも✨カードを
  // 消さず、内部事情を含まない安全な専用文言(suggestion_fallback_error_message)
  // へ切り替える。catchした例外はconsole.errorへ出力し、障害発生時に原因を
  // 追えるようにする(Secret・Token・座標詳細・個人情報は出さない)。
  try {
    const fallbackCandidates =
      buildAiConciergeCandidatePool();

    if (fallbackCandidates.length === 0) {
      suggestionMessage.textContent =
        getMachinauTranslation(
          "suggestion_no_candidates_message",
          currentLanguageForAiConcierge
        );

      suggestionDetailButton.style.display = "none";
      suggestionDetailButton.onclick = null;
      suggestionCard.style.display = "";
      return;
    }

    const fallbackCandidate =
      fallbackCandidates[0];

    const didRenderFallback =
      renderAiConciergeFallbackContent(
        fallbackCandidate,
        currentLanguageForAiConcierge,
        suggestionMessage,
        suggestionDetailButton
      );

    if (!didRenderFallback) {
      suggestionMessage.textContent =
        getMachinauTranslation(
          "suggestion_no_candidates_message",
          currentLanguageForAiConcierge
        );

      suggestionDetailButton.style.display = "none";
      suggestionDetailButton.onclick = null;
    }

    suggestionCard.style.display = "";
  } catch (fallbackError) {
    console.error(
      "[AIConcierge Debug] fallback exception:",
      fallbackError
    );

    suggestionMessage.textContent =
      getMachinauTranslation(
        "suggestion_fallback_error_message",
        currentLanguageForAiConcierge
      );

    suggestionDetailButton.style.display = "none";
    suggestionDetailButton.onclick = null;
    suggestionCard.style.display = "";
  }
}


// Ver1.8 Phase1｜AIコンシェルジュがcandidates内から選んだIDを、実際の
// shops配列(Firestore実データ)と突き合わせてから描画する。サーバー側の
// 検証済みの上で、クライアント側でも独立して再検証する(Firestore実データを
// 正本とし、候補外・存在しないIDは描画しない)。事実情報(タイトル等)は
// AIの文章ではなくshopデータから取得する。
function renderAiConciergeSuggestionContent(
  aiSuggestion,
  suggestionMessage,
  suggestionDetailButton
) {
  if (
    !aiSuggestion ||
    typeof aiSuggestion.suggestedCandidateId !== "string" ||
    aiSuggestion.suggestedCandidateId === ""
  ) {
    return false;
  }

  const resolvedCandidate =
    resolveAiConciergeCandidateRealData(
      aiSuggestion.suggestedCandidateId
    );

  if (!resolvedCandidate) {
    return false;
  }

  const reasonText =
    typeof aiSuggestion.reasonShort === "string"
      ? aiSuggestion.reasonShort.trim()
      : "";

  if (reasonText === "") {
    return false;
  }

  // AIコンシェルジュ Phase2｜「また開いて」の実装方式(採用案C)。
  // AIには文言そのものを毎回自由生成させず、AIが返す構造化値
  // shouldReopenLater(boolean)だけを見て、実際の文言はUI側の固定翻訳
  // (suggestion_reopen_later_note)で出し分ける。AI応答にこの値が
  // 無い/不正な場合はfalse相当として扱われる(サーバー側で安全に
  // デフォルト化済み)ため、既存のfallback経路が壊れることはない。
  const reopenNoteText =
    aiSuggestion.shouldReopenLater === true
      ? getMachinauTranslation(
          "suggestion_reopen_later_note",
          getCurrentMachinauLanguage()
        )
      : "";

  suggestionMessage.textContent =
    resolvedCandidate.title +
    "\n" +
    reasonText +
    (
      reopenNoteText !== ""
        ? "\n\n" + reopenNoteText
        : ""
    );

  if (
    typeof resolvedCandidate.openDetail === "function"
  ) {
    suggestionDetailButton.style.display = "";
    suggestionDetailButton.onclick = resolvedCandidate.openDetail;
  } else {
    suggestionDetailButton.style.display = "none";
    suggestionDetailButton.onclick = null;
  }

  return true;
}


// Ver1.8 Phase1(カード非表示禁止の修正)｜AI応答が使えない場合の安全な
// フォールバック描画。AI生成文は一切使わず、候補プールが既に持っている
// 事実(title・factSummary)だけで表示する。新しい事実は生成しない・
// 過度な言い換えもしない。
// - sourceType==="factual_info"(重要情報): title + factSummaryをそのまま
//   短く提示する。factSummaryが無ければtitleのみ。
// - それ以外: 既存事実を超えない汎用の案内文(suggestion_fallback_generic_note)
//   をtitleに添える。
function renderAiConciergeFallbackContent(
  candidate,
  language,
  suggestionMessage,
  suggestionDetailButton
) {
  if (
    !candidate ||
    typeof candidate.id !== "string" ||
    candidate.id === ""
  ) {
    return false;
  }

  const resolvedCandidate =
    resolveAiConciergeCandidateRealData(
      candidate.id
    );

  if (!resolvedCandidate) {
    return false;
  }

  const titleText =
    typeof resolvedCandidate.title === "string" &&
    resolvedCandidate.title.trim() !== ""
      ? resolvedCandidate.title.trim()
      : "";

  if (titleText === "") {
    return false;
  }

  let messageText;

  if (candidate.sourceType === "factual_info") {
    const factLine =
      typeof candidate.factSummary === "string" &&
      candidate.factSummary.trim() !== ""
        ? candidate.factSummary.trim()
        : "";

    messageText =
      factLine !== ""
        ? titleText + "\n" + factLine
        : titleText;
  } else {
    messageText =
      titleText +
      "\n" +
      getMachinauTranslation(
        "suggestion_fallback_generic_note",
        language
      );
  }

  suggestionMessage.textContent =
    messageText;

  if (
    typeof resolvedCandidate.openDetail === "function"
  ) {
    suggestionDetailButton.style.display = "";
    suggestionDetailButton.onclick = resolvedCandidate.openDetail;
  } else {
    suggestionDetailButton.style.display = "none";
    suggestionDetailButton.onclick = null;
  }

  return true;
}


// ============================================================
// 会話型マチナウAI Phase1(MVP)
// ============================================================
// 既存の✨単発提案(aiConciergeState/updateTravelerSuggestionCard/
// buildAiConciergeCandidatePool等)には一切手を入れない。候補プールの
// 構築ロジックだけをそのまま再利用し、新しいチャットUI・会話状態を
// 追加するだけにとどめる。

// 最初のAIメッセージは固定UI文言(本部指示)。このためだけにAPIは呼ばない。
const AI_CONCIERGE_CHAT_INITIAL_MESSAGE =
  "今日はどんな予定？";

// サーバー側のAI_CONCIERGE_CHAT_TIMEOUT_MS(20000ms)より長く確保する
// (Web検索を伴うため既存の単発提案より時間がかかる想定)。
const AI_CONCIERGE_CHAT_CLIENT_FETCH_TIMEOUT_MS =
  25000;

// 送信するhistoryの上限(サーバー側AI_CONCIERGE_CHAT_MAX_HISTORY_ITEMSと
// 同じ考え方。直近6往復相当)。無限にmessagesを増やさない。
const AI_CONCIERGE_CHAT_MAX_HISTORY_ITEMS_TO_SEND =
  12;

let aiConciergeChatHistory =
  [
    { role: "assistant", text: AI_CONCIERGE_CHAT_INITIAL_MESSAGE }
  ];

let aiConciergeChatInFlight =
  false;

function renderAiConciergeChatMessages() {
  const messagesContainer =
    document.getElementById(
      "aiConciergeChatMessages"
    );

  if (!messagesContainer) {
    return;
  }

  messagesContainer.innerHTML =
    "";

  aiConciergeChatHistory.forEach(
    function(historyItem) {
      const bubble =
        document.createElement(
          "div"
        );

      bubble.className =
        "ai-concierge-chat-bubble " +
        (
          historyItem.role === "user"
            ? "ai-concierge-chat-bubble-user"
            : "ai-concierge-chat-bubble-assistant"
        );

      bubble.textContent =
        historyItem.text;

      if (
        historyItem.role === "assistant" &&
        typeof historyItem.imageUrl === "string" &&
        historyItem.imageUrl !== ""
      ) {
        const image =
          document.createElement(
            "img"
          );

        image.className =
          "ai-concierge-chat-bubble-image";

        image.src =
          historyItem.imageUrl;

        image.alt =
          "";

        image.loading =
          "lazy";

        bubble.appendChild(
          image
        );
      }

      messagesContainer.appendChild(
        bubble
      );
    }
  );

  messagesContainer.scrollTop =
    messagesContainer.scrollHeight;
}

// AIの返答テキストに、候補プール中の店舗・施設名(shopName優先、無ければ
// title)が実際に含まれているかを調べ、含まれていれば既存のshops配列
// (resolveAiConciergeCandidateRealData()と同じ考え方)から画像を取得する。
// AI自身には画像URLを一切渡さない(トークン節約・存在しないものを
// AIに判断させないため)。一致が無い、または画像が無い場合はnullを返し、
// その場合はテキストだけで正常動作する(本部指示)。
function findAiConciergeChatReferencedImageUrl(
  replyText,
  candidatePool
) {
  if (
    typeof replyText !== "string" ||
    replyText === ""
  ) {
    return null;
  }

  for (
    let candidateIndex = 0;
    candidateIndex < candidatePool.length;
    candidateIndex += 1
  ) {
    const candidate =
      candidatePool[candidateIndex];

    const nameToMatch =
      (
        candidate.shopName ||
        candidate.title ||
        ""
      ).trim();

    if (
      nameToMatch === "" ||
      candidate.id.indexOf("shop:") !== 0
    ) {
      continue;
    }

    if (replyText.indexOf(nameToMatch) === -1) {
      continue;
    }

    const firestoreId =
      candidate.id.slice(
        "shop:".length
      );

    const matchedShop =
      shops.find(
        function(shop) {
          return (
            shop.firestoreId ===
            firestoreId
          );
        }
      );

    if (
      matchedShop &&
      Array.isArray(matchedShop.imageUrls) &&
      matchedShop.imageUrls.length > 0
    ) {
      return matchedShop.imageUrls[0];
    }
  }

  return null;
}

function setAiConciergeChatStatus(
  statusText
) {
  const statusElement =
    document.getElementById(
      "aiConciergeChatStatus"
    );

  if (!statusElement) {
    return;
  }

  if (
    typeof statusText === "string" &&
    statusText !== ""
  ) {
    statusElement.textContent =
      statusText;

    statusElement.style.display =
      "";
  } else {
    statusElement.textContent =
      "";

    statusElement.style.display =
      "none";
  }
}

// 本部方針「1ユーザーメッセージ＝原則1 Responses API call、ページ表示
// だけでは呼ばない」を満たすため、この関数はチャット送信ボタン/フォーム
// 送信からしか呼ばれない(DOMContentLoaded等の自動初期化からは呼ばない)。
async function sendAiConciergeChatMessage(
  userText
) {
  const trimmedUserText =
    typeof userText === "string"
      ? userText.trim()
      : "";

  if (
    trimmedUserText === "" ||
    aiConciergeChatInFlight
  ) {
    return;
  }

  aiConciergeChatInFlight =
    true;

  const sendButton =
    document.getElementById(
      "aiConciergeChatSendButton"
    );

  if (sendButton) {
    sendButton.disabled =
      true;
  }

  aiConciergeChatHistory.push(
    { role: "user", text: trimmedUserText }
  );

  renderAiConciergeChatMessages();

  setAiConciergeChatStatus(
    "調べています…"
  );

  // 既存の候補プール構築(buildAiConciergeCandidatePool())をそのまま
  // 再利用する。街を見るAIの重要情報・今日のマチナウ・イベント/観光・
  // 地域おすすめ・一般店舗投稿が既に同じ枠組みで揃っている。
  const candidatePool =
    buildAiConciergeCandidatePool();

  const historyToSend =
    aiConciergeChatHistory
      .slice(0, aiConciergeChatHistory.length - 1)
      .slice(-AI_CONCIERGE_CHAT_MAX_HISTORY_ITEMS_TO_SEND)
      .map(
        function(historyItem) {
          return {
            role: historyItem.role,
            text: historyItem.text
          };
        }
      );

  const language =
    (
      typeof getCurrentMachinauLanguage === "function" &&
      getCurrentMachinauLanguage() === "en"
    )
      ? "en"
      : "ja";

  const fetchAbortController =
    new AbortController();

  const fetchTimeoutId =
    setTimeout(
      function() {
        fetchAbortController.abort();
      },
      AI_CONCIERGE_CHAT_CLIENT_FETCH_TIMEOUT_MS
    );

  let replyText =
    null;

  try {
    const idToken =
      await getAnonymousIdTokenForLocationCollection();

    const response =
      await fetch(
        "/api/moderate-submission",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + idToken
          },
          signal:
            fetchAbortController.signal,
          body: JSON.stringify({
            mode: "aiConciergeChat",
            language: language,
            currentTime: formatCurrentTimeForAiConcierge(),
            context: {
              area:
                typeof userAreaName === "string"
                  ? userAreaName
                  : "",
              // 天気機能撤去｜天気・時間別予報・地域比較は送らない
              // (サーバー側は未指定を「天気データなし」として扱う)。
              weather: null,
              nextHours: [],
              tomorrowHours: [],
              tomorrowSunset: "",
              tomorrowSunrise: "",
              regionalWeather: []
            },
            candidates: candidatePool,
            history: historyToSend,
            message: trimmedUserText
          })
        }
      );

    const responseData =
      await response.json();

    if (
      response.ok &&
      responseData &&
      responseData.success === true &&
      typeof responseData.reply === "string" &&
      responseData.reply.trim() !== ""
    ) {
      replyText =
        responseData.reply.trim();
    }
  } catch (error) {
    replyText =
      null;
  } finally {
    clearTimeout(
      fetchTimeoutId
    );
  }

  setAiConciergeChatStatus(
    ""
  );

  if (replyText) {
    aiConciergeChatHistory.push(
      {
        role: "assistant",
        text: replyText,
        imageUrl:
          findAiConciergeChatReferencedImageUrl(
            replyText,
            candidatePool
          )
      }
    );
  } else {
    // 本部方針｜OpenAI失敗・Web検索失敗・レスポンス異常等でも、既存TOP・
    // 既存✨(aiConciergeState)には一切触れない。チャット欄だけに簡潔な
    // 再試行案内を表示する。
    aiConciergeChatHistory.push(
      {
        role: "assistant",
        text: "ごめんね、うまく答えられなかったみたい。もう一度送ってみて。"
      }
    );
  }

  renderAiConciergeChatMessages();

  aiConciergeChatInFlight =
    false;

  if (sendButton) {
    sendButton.disabled =
      false;
  }
}

// マチナウAI一本化 Phase1｜第一声はOpenAI/Terraを一切呼ばず、既に取得済みの
// userAreaName・latestWeatherForMachinauSuggestion(いずれも既存のGPS/天気
// 取得処理がそのまま持っている値、追加のAPI呼び出しは発生しない)だけを
// 使ってテンプレートから組み立てる。天気の晴雨判定は既存の
// resolveSuggestionWeatherCategory()をそのまま再利用し、新しい判定ロジック
// は作らない。ユーザーが既に1件でも発言している場合(aiConciergeChatHistory
// の先頭がassistant・件数1件、という初期状態でなくなっている場合)は、
// 進行中の会話を壊さないよう上書きしない。
function updateAiConciergeChatInitialMessage() {
  if (
    !Array.isArray(aiConciergeChatHistory) ||
    aiConciergeChatHistory.length !== 1 ||
    aiConciergeChatHistory[0].role !== "assistant"
  ) {
    return;
  }

  const language =
    getCurrentMachinauLanguage();

  const areaName =
    typeof userAreaName === "string" && userAreaName !== ""
      ? userAreaName
      : "";

  let translationKey;

  if (
    areaName !== "" &&
    latestWeatherForMachinauSuggestion !== null
  ) {
    const weatherCategory =
      resolveSuggestionWeatherCategory(
        latestWeatherForMachinauSuggestion
      );

    translationKey =
      weatherCategory === "RAIN"
        ? "ai_concierge_initial_rain"
        : "ai_concierge_initial_clear";
  } else if (areaName !== "") {
    translationKey =
      "ai_concierge_initial_area_only";
  } else {
    translationKey =
      "ai_concierge_initial_fallback";
  }

  const messageText =
    getMachinauTranslation(
      translationKey,
      language
    ).replace(
      "{AREA}",
      formatPlaceNameForCurrentLanguage(areaName)
    );

  aiConciergeChatHistory[0] =
    { role: "assistant", text: messageText };

  renderAiConciergeChatMessages();
}

function initializeAiConciergeChat() {
  const chatForm =
    document.getElementById(
      "aiConciergeChatForm"
    );

  const chatInput =
    document.getElementById(
      "aiConciergeChatInput"
    );

  if (
    !chatForm ||
    !chatInput
  ) {
    return;
  }

  renderAiConciergeChatMessages();

  // マチナウAI一本化 Phase1｜第一声をOpenAIなしでできる範囲まで具体化する。
  // この時点でuserAreaName/latestWeatherForMachinauSuggestionが未確定
  // (GPS前)でも、updateAiConciergeChatInitialMessage()自身が
  // ai_concierge_initial_fallbackへ安全にフォールバックする。
  updateAiConciergeChatInitialMessage();

  chatForm.addEventListener(
    "submit",
    function(submitEvent) {
      submitEvent.preventDefault();

      const messageToSend =
        chatInput.value;

      chatInput.value =
        "";

      sendAiConciergeChatMessage(
        messageToSend
      );
    }
  );

}


// Ver1.8 Phase1｜AIコンシェルジュの1GPSセッション1回のsessionStorageキャッシュ。
// 既存WEATHER_CACHE_*と同じTTL・座標近似判定パターンを踏襲する
// (WEATHER_CACHE_MAX_COORDINATE_DELTAをそのまま再利用)。言語ごとに結果を
// 分離して保持し、既に取得済みの言語への切り替えではAIを再実行しない。
const AI_CONCIERGE_CACHE_STORAGE_KEY =
  "machinauAiConciergeCache";

// 天気(latestWeatherForMachinauSuggestion、既存15分キャッシュ)がAI判断の
// 主要な入力の1つであるため、同じ15分ウィンドウを踏襲する。
const AI_CONCIERGE_CACHE_MAX_AGE_MILLISECONDS =
  15 * 60 * 1000;

function readAiConciergeCache(
  latitude,
  longitude,
  language
) {
  try {
    const rawCache =
      sessionStorage.getItem(
        AI_CONCIERGE_CACHE_STORAGE_KEY
      );

    if (!rawCache) {
      return null;
    }

    const parsedCache =
      JSON.parse(
        rawCache
      );

    if (
      !parsedCache ||
      typeof parsedCache !== "object" ||
      typeof parsedCache.cachedAt !== "number" ||
      typeof parsedCache.latitude !== "number" ||
      typeof parsedCache.longitude !== "number" ||
      !parsedCache.suggestionsByLanguage ||
      typeof parsedCache.suggestionsByLanguage !== "object"
    ) {
      return null;
    }

    if (
      Date.now() - parsedCache.cachedAt >
      AI_CONCIERGE_CACHE_MAX_AGE_MILLISECONDS
    ) {
      return null;
    }

    if (
      Math.abs(parsedCache.latitude - latitude) >
        WEATHER_CACHE_MAX_COORDINATE_DELTA ||
      Math.abs(parsedCache.longitude - longitude) >
        WEATHER_CACHE_MAX_COORDINATE_DELTA
    ) {
      return null;
    }

    return (
      parsedCache.suggestionsByLanguage[language] ||
      null
    );
  } catch (error) {
    return null;
  }
}


function writeAiConciergeCache(
  latitude,
  longitude,
  language,
  suggestion
) {
  try {
    let existingCache =
      null;

    try {
      const rawExistingCache =
        sessionStorage.getItem(
          AI_CONCIERGE_CACHE_STORAGE_KEY
        );

      if (rawExistingCache) {
        existingCache =
          JSON.parse(
            rawExistingCache
          );
      }
    } catch (readError) {
      existingCache = null;
    }

    const isSameLocationAndFreshCache =
      existingCache &&
      typeof existingCache.cachedAt === "number" &&
      typeof existingCache.latitude === "number" &&
      typeof existingCache.longitude === "number" &&
      existingCache.suggestionsByLanguage &&
      typeof existingCache.suggestionsByLanguage === "object" &&
      (Date.now() - existingCache.cachedAt) <=
        AI_CONCIERGE_CACHE_MAX_AGE_MILLISECONDS &&
      Math.abs(existingCache.latitude - latitude) <=
        WEATHER_CACHE_MAX_COORDINATE_DELTA &&
      Math.abs(existingCache.longitude - longitude) <=
        WEATHER_CACHE_MAX_COORDINATE_DELTA;

    const suggestionsByLanguage =
      isSameLocationAndFreshCache
        ? Object.assign(
            {},
            existingCache.suggestionsByLanguage
          )
        : {};

    suggestionsByLanguage[language] =
      suggestion;

    sessionStorage.setItem(
      AI_CONCIERGE_CACHE_STORAGE_KEY,
      JSON.stringify({
        cachedAt: Date.now(),
        latitude: latitude,
        longitude: longitude,
        suggestionsByLanguage: suggestionsByLanguage
      })
    );
  } catch (error) {
    // sessionStorageが利用できない環境でもAIコンシェルジュ機能自体は継続する
  }
}


// ブラウザのローカル時刻を"HH:MM"形式(24時間表記)で返す。タイムゾーン変換・
// サーバー側時刻取得は行わない(利用者の体感時刻をそのまま使う)。
function formatCurrentTimeForAiConcierge() {
  const now =
    new Date();

  function pad(number) {
    return number < 10 ? "0" + number : String(number);
  }

  return (
    pad(now.getHours()) +
    ":" +
    pad(now.getMinutes())
  );
}


// Ver1.8 Phase1｜AIコンシェルジュ本体。既存のselectTravelerSuggestionCandidate()
// (ルールベース)は一切変更せず、AIが使えない場合の最終フォールバックとして
// updateTravelerSuggestionCard()内にそのまま残る。ここでの役割は、
// (1)候補が無ければ即座にルールベースへ委ねる、(2)ローディング状態を表示する、
// (3)sessionStorageキャッシュを確認する、(4)無ければAPIを呼び、成功なら
// aiConciergeStateへ結果を格納してupdateTravelerSuggestionCard()を再実行する、
// (5)失敗時は必ずstatus="unavailable"にしてルールベースへフォールバックする、
// の5点のみ。
async function attemptAiConciergeSuggestion(
  gpsSessionId
) {
  const candidates =
    buildAiConciergeCandidatePool();

  if (candidates.length === 0) {
    // Ver1.8 Phase1(設計修正)｜候補が1件も無い場合はAI APIを呼ばず、
    // かつGPS取得前のプレースホルダーへも戻さない。専用の
    // status="empty"を使い、updateTravelerSuggestionCard()側で
    // ✨カードを維持したまま専用文言を表示する。
    aiConciergeState =
      {
        gpsSessionId: gpsSessionId,
        status: "empty",
        suggestionsByLanguage: {}
      };

    updateTravelerSuggestionCard();
    return;
  }

  aiConciergeState =
    {
      gpsSessionId: gpsSessionId,
      status: "loading",
      loadingPhase: "checking",
      suggestionsByLanguage: {}
    };

  updateTravelerSuggestionCard();

  const language =
    getCurrentMachinauLanguage();

  const cachedSuggestion =
    readAiConciergeCache(
      userLatitude,
      userLongitude,
      language
    );

  if (cachedSuggestion) {
    aiConciergeState =
      {
        gpsSessionId: gpsSessionId,
        status: "success",
        suggestionsByLanguage: {
          [language]: cachedSuggestion
        }
      };

    updateTravelerSuggestionCard();
    return;
  }

  // AIコンシェルジュ Phase2｜キャッシュに無かった場合(=実際にAIを呼ぶ場合)
  // だけ、本島北中南の地域天気を取得する。キャッシュ命中時はこの取得
  // 自体を行わないため、無駄なAPIコールは発生しない。1地点でも失敗して
  // 良い(fetchRegionalWeatherForAiConcierge()自身が段階的に劣化する)。
  const regionalWeather =
    await fetchRegionalWeatherForAiConcierge();

  if (
    gpsSessionId !==
    machinauSuggestionGpsSessionId
  ) {
    return;
  }

  aiConciergeState =
    {
      gpsSessionId: gpsSessionId,
      status: "loading",
      loadingPhase: "thinking",
      suggestionsByLanguage: {}
    };

  updateTravelerSuggestionCard();

  let responseSuggestion =
    null;

  // Ver1.8 Phase1(実機不具合調査・修正)｜接続が途中で切れる等の実ブラウザ
  // 検証で確認した長時間停止を防ぐためのタイムアウト。AbortControllerの
  // 使い方はサーバー側callOpenAiConcierge()と同じパターンを踏襲する。
  const fetchAbortController =
    new AbortController();

  const fetchTimeoutId =
    setTimeout(
      function() {
        fetchAbortController.abort();
      },
      AI_CONCIERGE_CLIENT_FETCH_TIMEOUT_MS
    );

  try {
    const idToken =
      await getAnonymousIdTokenForLocationCollection();

    const response =
      await fetch(
        "/api/moderate-submission",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + idToken
          },
          signal:
            fetchAbortController.signal,
          body: JSON.stringify({
            mode: "aiConcierge",
            language: language,
            currentTime: formatCurrentTimeForAiConcierge(),
            context: {
              // Ver1.8 Phase1(プレースホルダー固着修正)｜地域名解決に失敗した
              // 場合(userAreaNameがnull)でもAIコンシェルジュ処理は継続するため、
              // nullをそのまま送らず安全な空文字にする。サーバー側は元々
              // 非文字列を空文字として扱う設計のため実質的な挙動は変わらない。
              area:
                typeof userAreaName === "string"
                  ? userAreaName
                  : "",
              weather: {
                temperatureC:
                  latestWeatherForMachinauSuggestion.temperatureC,
                feelsLikeC:
                  latestWeatherForMachinauSuggestion.feelsLikeC,
                chanceOfRain:
                  latestWeatherForMachinauSuggestion.chanceOfRain,
                windKph:
                  latestWeatherForMachinauSuggestion.windKph,
                uvIndex:
                  latestWeatherForMachinauSuggestion.uvIndex,
                conditionText:
                  latestWeatherForMachinauSuggestion.conditionText
              },
              // AIコンシェルジュ Phase2｜api/weather.jsが既存の1回の
              // forecast.json呼び出しから抽出済みの当日時間別予報を
              // そのまま中継する(追加のAPIコールはしていない)。
              nextHours:
                Array.isArray(
                  latestWeatherForMachinauSuggestion.nextHours
                )
                  ? latestWeatherForMachinauSuggestion.nextHours
                  : [],
              // AIコンシェルジュ Phase2｜本島北中南の代表地点(固定座標、
              // 全利用者で/api/weather.jsの共有キャッシュを再利用)。
              regionalWeather:
                regionalWeather
            },
            // Ver1.8 Phase1(設計修正)｜buildAiConciergeCandidatePool()の
            // 各要素は既にAIへ送る最終形(id/sourceType/title/category/
            // area/distanceKm/availabilityHint)になっているため、
            // ここで改めて変換しない。
            candidates: candidates
          })
        }
      );

    const responseData =
      await response.json();

    if (
      response.ok &&
      responseData &&
      responseData.success === true &&
      responseData.suggestion
    ) {
      responseSuggestion =
        responseData.suggestion;
    } else {
      console.log(
        "[AIConcierge Debug] fallback reason=api_response_not_success"
      );
    }
  } catch (error) {
    console.log(
      "[AIConcierge Debug] fallback reason=network_error_or_exception"
    );

    responseSuggestion =
      null;
  } finally {
    clearTimeout(
      fetchTimeoutId
    );
  }

  // 別のGPS取得が既に始まっていれば、古い応答は反映しない
  if (
    gpsSessionId !==
    machinauSuggestionGpsSessionId
  ) {
    return;
  }

  if (responseSuggestion) {
    aiConciergeState =
      {
        gpsSessionId: gpsSessionId,
        status: "success",
        suggestionsByLanguage: {
          [language]: responseSuggestion
        }
      };

    writeAiConciergeCache(
      userLatitude,
      userLongitude,
      language,
      responseSuggestion
    );
  } else {
    aiConciergeState =
      {
        gpsSessionId: gpsSessionId,
        status: "unavailable",
        suggestionsByLanguage: {}
      };
  }

  updateTravelerSuggestionCard();
}


// fetchWeather()・resolveAreaNameFromCoordinates()を再度呼び出さず、
// GPS成功時に既に実行されている既存呼び出しの結果(latestWeatherForMachinauSuggestion・
// isAreaNameResolvedForMachinauSuggestion)と、shops読み込み完了状態
// (isShopsLoadedForMachinauSuggestion)の3条件がそろった時点で、
// 今回のGPS取得(gpsSessionId)についてのみ提案を1回だけ生成する。
function tryGenerateMachinauSuggestion(gpsSessionId) {
  if (gpsSessionId !== machinauSuggestionGpsSessionId) {
    return;
  }

  // 天気機能撤去｜天気の取得は待たない(地域名の確定と店舗の読み込み完了のみ)。
  if (
    !isAreaNameResolvedForMachinauSuggestion ||
    !isShopsLoadedForMachinauSuggestion
  ) {
    return;
  }

  if (
    generatedMachinauSuggestionGpsSessionId ===
    gpsSessionId
  ) {
    return;
  }

  generatedMachinauSuggestionGpsSessionId =
    gpsSessionId;

  // マチナウAI一本化 Phase1｜✨「今どうする？」(旧attemptAiConciergeSuggestion()
  // 経由のgpt-4o-mini自動呼び出し)は「🤖マチナウAI」(aiConciergeChat)へ
  // 一本化したため停止する。#suggestionCard自体もdisplay:noneのため
  // この呼び出し結果を表示する場所が無い。attemptAiConciergeSuggestion()・
  // buildAiConciergeCandidatePool()等の関数本体は削除しない(本部指示：
  // 安全優先、大規模削除・整理はしない)。
  // attemptAiConciergeSuggestion(gpsSessionId);

  updateUnifiedImportantInfo();
}

// loadApprovedSubmissions()がshopsの読み込みに成功した後に呼ぶ。
// shopsの内容やloadApprovedSubmissions()の取得処理自体は変更しない。
function markShopsLoadedForMachinauSuggestion() {
  isShopsLoadedForMachinauSuggestion =
    true;

  tryGenerateMachinauSuggestion(
    machinauSuggestionGpsSessionId
  );
}


// 既にFirebase Anonymous Authenticationでサインイン済みならそのユーザーの
// IDトークンをそのまま使い、未サインインの場合のみsignInAnonymously()を呼ぶ。
// 同じ匿名セッションを使い回すことで、GPS取得のたびに新しい匿名ユーザーを
// 作らないようにする。
function getAnonymousIdTokenForLocationCollection() {
  // TOPのログイン維持｜保存済みログインの復元を待ってから判定する共通処理を使う。
  return getSignedInOrAnonymousMachinauUser().then(
    function(user) {
      return user.getIdToken();
    }
  );
}

// TOPのログイン維持｜Firebase Authenticationはfirebase.auth()を最初に呼んだ時に
// 保存済みのログイン(運営・一般ユーザー・以前の匿名ユーザー)を復元し始めるため、
// 復元前(currentUserが空)にsignInAnonymously()を呼ぶと、復元されたログインが
// 匿名ユーザーで置き換わる。ここでは最初のonAuthStateChanged(=復元完了)を待ってから
// 判定し、ログイン中ならそのユーザーを、誰もいない時だけ匿名ユーザーを返す。
// 同時に複数のAPIから呼ばれても、匿名ログインは1回だけ行う(同じ結果を共有する)。
// 復元の確認に失敗・時間切れ(10秒)の場合は匿名ログインへ切り替えず、エラーにする
// (呼び出し元の既存の失敗時処理に任せる。画面全体は止めない)。
// var：app.jsの読み込み途中に呼ばれても未初期化エラーにならないようにする。
var MACHINAU_AUTH_READY_TIMEOUT_MS =
  10000;

var machinauAuthReadyPromise =
  null;

var machinauAnonymousSignInPromise =
  null;

function waitForMachinauAuthReady() {
  if (machinauAuthReadyPromise) {
    return machinauAuthReadyPromise;
  }

  machinauAuthReadyPromise =
    new Promise(
      function(resolve, reject) {
        let auth;

        try {
          if (
            typeof firebase === "undefined" ||
            !firebase.auth
          ) {
            throw new Error(
              "Firebase Authenticationが利用できません。"
            );
          }

          auth =
            firebase.auth();
        } catch (error) {
          reject(
            error
          );
          return;
        }

        let settled =
          false;
        let unsubscribe =
          null;

        const finish =
          function(error) {
            if (settled) {
              return;
            }

            settled =
              true;
            window.clearTimeout(
              timeoutId
            );

            if (typeof unsubscribe === "function") {
              unsubscribe();
            }

            if (error) {
              reject(
                error
              );
            } else {
              resolve(
                auth
              );
            }
          };

        const timeoutId =
          window.setTimeout(
            function() {
              finish(
                new Error(
                  "ログイン状態の確認が時間内に終わりませんでした。"
                )
              );
            },
            MACHINAU_AUTH_READY_TIMEOUT_MS
          );

        unsubscribe =
          auth.onAuthStateChanged(
            function() {
              finish(
                null
              );
            },
            function(error) {
              finish(
                error ||
                  new Error(
                    "ログイン状態を確認できませんでした。"
                  )
              );
            }
          );

        if (
          settled &&
          typeof unsubscribe === "function"
        ) {
          unsubscribe();
        }
      }
    ).catch(
      function(error) {
        // 次の呼び出しで、もう一度確認からやり直せるようにする。
        machinauAuthReadyPromise =
          null;
        throw error;
      }
    );

  return machinauAuthReadyPromise;
}

function getSignedInOrAnonymousMachinauUser() {
  return waitForMachinauAuthReady().then(
    function(auth) {
      if (auth.currentUser) {
        return auth.currentUser;
      }

      if (!machinauAnonymousSignInPromise) {
        machinauAnonymousSignInPromise =
          auth
            .signInAnonymously()
            .then(
              function(credential) {
                return credential.user;
              }
            )
            .finally(
              function() {
                machinauAnonymousSignInPromise =
                  null;
              }
            );
      }

      return machinauAnonymousSignInPromise;
    }
  );
}

// 「この街の情報」Phase1｜regionProfiles/regionRecommendations/
// regionEditorialのいずれにも依存しない独立機能。GPSでuserAreaNameが
// 確定した時点ではボタンを表示するだけ(showCityInfoSection())で、AIは
// 一切呼ばない(本部指示)。実際に/api/moderate-submission
// (mode:"cityInfoGet")を呼ぶのはボタン押下時(handleCityInfoButtonClick())
// のみ。認証はaiConciergeChatと同じgetAnonymousIdTokenForLocationCollection()
// をそのまま再利用する(新しい認証方式を作らない)。
let cityInfoCurrentAreaName =
  null;

// OpenAI API安全対策 STEP 2-B 修正(2026-11-12・代表決定：全国対応)｜現在地の地域階層(国コード・都道府県)。
// 「この街の情報」の生成は、サーバーで実在の都道府県・市区町村と確かめられた時だけ行う。
// 都道府県は推測しない：地域階層の市区町村名(city)がボタンの地域名と同じ時だけ送る(違えば送らない＝保存済みの表示だけ)。
let cityInfoCurrentLocationHierarchy =
  null;

// サーバーが生成しなかった理由 → 画面の案内(自動で呼び直さない。もう一度押すかは利用者が決める)。
const CITY_INFO_REASON_MESSAGE_KEYS = {
  ai_generation_limited: "city_info_status_limited",
  ai_generation_stopped: "city_info_status_paused",
  ai_generation_in_progress: "city_info_status_preparing",
  unsupported_area: "city_info_status_unsupported"
};

function buildCityInfoLocationPayload(
  areaName
) {
  const hierarchy =
    cityInfoCurrentLocationHierarchy;

  if (
    !hierarchy ||
    typeof hierarchy.countryCode !== "string" ||
    hierarchy.countryCode === "" ||
    typeof hierarchy.city !== "string" ||
    hierarchy.city !== areaName
  ) {
    return {};
  }

  return {
    countryCode: hierarchy.countryCode,
    prefecture:
      typeof hierarchy.prefecture === "string"
        ? hierarchy.prefecture
        : "",

    // STEP 2-B 最終修正｜都道府県の place_id(言語に関係しない)。サーバーが既知の47件と照らして都道府県を確かめる。
    prefecturePlaceId:
      typeof hierarchy.regionKey === "string"
        ? hierarchy.regionKey
        : ""
  };
}

function showCityInfoSection(
  areaName
) {
  const cityInfoSection =
    document.getElementById("cityInfoSection");

  if (!cityInfoSection) {
    return;
  }

  cityInfoCurrentAreaName =
    areaName;

  cityInfoSection.style.display =
    "";

  const cityInfoStatus =
    document.getElementById("cityInfoStatus");

  const cityInfoResult =
    document.getElementById("cityInfoResult");

  const cityInfoButton =
    document.getElementById("cityInfoButton");

  if (cityInfoStatus) {
    cityInfoStatus.textContent =
      "";
  }

  if (cityInfoResult) {
    cityInfoResult.style.display =
      "none";
  }

  if (cityInfoButton) {
    cityInfoButton.disabled =
      false;
  }
}

async function handleCityInfoButtonClick() {
  if (!cityInfoCurrentAreaName) {
    return;
  }

  const cityInfoButton =
    document.getElementById("cityInfoButton");

  const cityInfoStatus =
    document.getElementById("cityInfoStatus");

  const cityInfoResult =
    document.getElementById("cityInfoResult");

  const cityInfoTitle =
    document.getElementById("cityInfoTitle");

  const cityInfoContent =
    document.getElementById("cityInfoContent");

  if (
    !cityInfoButton ||
    !cityInfoStatus ||
    !cityInfoResult ||
    !cityInfoTitle ||
    !cityInfoContent
  ) {
    return;
  }

  cityInfoButton.disabled =
    true;

  cityInfoResult.style.display =
    "none";

  cityInfoStatus.textContent =
    getMachinauTranslation(
      "city_info_status_loading",
      getCurrentMachinauLanguage()
    );

  try {
    const idToken =
      await getAnonymousIdTokenForLocationCollection();

    const response =
      await fetch(
        "/api/moderate-submission",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + idToken
          },

          body: JSON.stringify(
            Object.assign(
              {
                mode: "cityInfoGet",
                targetArea: cityInfoCurrentAreaName,

                // 多言語化 Phase C｜独自の言語状態は作らず、既存の
                // getCurrentMachinauLanguage()をそのまま使う(本部指示)。
                language:
                  getCurrentMachinauLanguage()
              },
              buildCityInfoLocationPayload(
                cityInfoCurrentAreaName
              )
            )
          )
        }
      );

    let responseData =
      null;

    try {
      responseData =
        await response.json();
    } catch (jsonError) {
      throw new Error("応答を読み取れませんでした。");
    }

    // STEP 2-B 修正｜上限・休止・準備中・対象外は、理由ごとの案内を出す(エラーにしない・自動で呼び直さない)。
    if (
      responseData &&
      responseData.success !== true &&
      typeof responseData.reason === "string" &&
      Object.prototype.hasOwnProperty.call(
        CITY_INFO_REASON_MESSAGE_KEYS,
        responseData.reason
      )
    ) {
      cityInfoStatus.textContent =
        getMachinauTranslation(
          CITY_INFO_REASON_MESSAGE_KEYS[responseData.reason],
          getCurrentMachinauLanguage()
        );

      return;
    }

    if (
      !response.ok ||
      !responseData ||
      responseData.success !== true
    ) {
      throw new Error(
        (responseData && responseData.message) ||
          "この街の情報を取得できませんでした。"
      );
    }

    cityInfoStatus.textContent =
      "";

    cityInfoTitle.textContent =
      responseData.title || "";

    cityInfoContent.textContent =
      responseData.content || "";

    cityInfoResult.style.display =
      "";
  } catch (error) {
    console.error(
      "この街の情報の取得に失敗しました",
      error
    );

    cityInfoStatus.textContent =
      getMachinauTranslation(
        "city_info_status_error",
        getCurrentMachinauLanguage()
      );
  } finally {
    cityInfoButton.disabled =
      false;
  }
}

// 多言語化 Phase C｜言語切替のたびに新しい生成は発生させない。既に
// 「この街の情報」を表示済み(cityInfoResultが表示中)の場合だけ、
// handleCityInfoButtonClick()をそのまま再利用して現在言語で再取得する
// (取得先は既存のcityInfoGetそのもの、新しい取得経路は作らない)。
// サーバー側が既にその言語の翻訳キャッシュを持っていれば、OpenAI翻訳APIは
// 呼ばれずFirestoreの保存済み結果がそのまま返る(本部指示：言語切替の
// たびにAI翻訳APIを呼ばない)。まだ一度も「この街の情報」ボタンを押して
// いない場合は何もしない(cityInfoResultセクション自体がまだ表示されて
// いないため、Phase Aのregion TodayInfoと同じ考え方)。
// この街の情報はモーダルではなく常時DOM上に存在するセクションのため、
// handleCityInfoButtonClick()が成功時にcityInfoTitle/cityInfoContentへ
// 直接書き込むだけで画面へ自動反映される(Phase Bの店舗詳細モーダルで
// 判明した「非同期完了後にUIが自動更新されない」問題は、ここでは構造上
// 発生しない)。
function refreshCityInfoForCurrentLanguage() {
  const cityInfoResult =
    document.getElementById("cityInfoResult");

  if (
    !cityInfoResult ||
    cityInfoResult.style.display === "none"
  ) {
    return;
  }

  handleCityInfoButtonClick();
}

const cityInfoButtonElement =
  document.getElementById("cityInfoButton");

if (cityInfoButtonElement) {
  cityInfoButtonElement.addEventListener(
    "click",
    handleCityInfoButtonClick
  );
}

// GPSで地域(areaName)が確定した直後に、その地域のaiSourcesだけを対象に
// 既存の自動AI記者フロー(/api/admin-source-collect)を起動するための
// 補助的なトリガー。位置情報起点収集はあくまで補助処理であり、
// 失敗しても現在地表示・天気・地図・マチナウからの提案など、
// 既存のトップページ機能には一切影響させない(すべてのエラーを握りつぶす)。
function triggerLocationBasedCollection(
  areaName
) {
  getAnonymousIdTokenForLocationCollection()
    .then(
      function(idToken) {
        return fetch(
          "/api/admin-source-collect",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": "Bearer " + idToken
            },
            body: JSON.stringify(
              {
                mode: "locationCollect",
                targetArea: areaName
              }
            )
          }
        );
      }
    )
    .catch(
      function(error) {
        // 位置情報起点収集は補助処理のため、失敗しても
        // 既存のトップページ機能には影響させない
      }
    );
}

// TOP復帰時の現在地自動復元 Phase1｜「現在値ボタン」でGPS取得した現在地を
// 同じタブ内(sessionStorage)にだけ保持し、別ページからTOPへ戻ったときに
// 30分以内ならGPS・Geocoderを使わずに同じ表示へ戻す。Firestore・サーバーへは
// 一切送らない。手動の地域選択(「ほかの地域を見る」)は保存・復元の対象外
// (保存はapplyUserLocation()のGPS取得時だけ行う)。
const SAVED_USER_LOCATION_STORAGE_KEY =
  "machinauTopSavedUserLocation";

const SAVED_USER_LOCATION_MAX_AGE_MILLISECONDS =
  30 * 60 * 1000;

// resolveLocationHierarchyFromCoordinates()が返す地域階層データの項目
// (すべて文字列)。保存時・復元時ともこの項目だけを扱う。
const SAVED_LOCATION_HIERARCHY_KEYS = [
  "country",
  "prefecture",
  "city",
  "countryCode",
  "countryName",
  "regionKey",
  "regionName",
  "municipality",
  "municipalityPlaceId",
  "communityBoardPlaceId",
  "communityBoardRegionName"
];

// TOP初期表示時に読み込んだ復元待ちデータ。店舗データの読み込み完了後に
// 1回だけ適用する(applyPendingRestoredUserLocation())。
let pendingRestoredUserLocation =
  null;

function sanitizeSavedLocationHierarchy(
  locationHierarchy
) {
  if (
    !locationHierarchy ||
    typeof locationHierarchy !== "object"
  ) {
    return null;
  }

  const sanitizedHierarchy =
    {};

  for (const key of SAVED_LOCATION_HIERARCHY_KEYS) {
    if (typeof locationHierarchy[key] !== "string") {
      return null;
    }

    sanitizedHierarchy[key] =
      locationHierarchy[key];
  }

  return sanitizedHierarchy;
}

function writeSavedUserLocation(
  savedUserLocationEntry
) {
  try {
    sessionStorage.setItem(
      SAVED_USER_LOCATION_STORAGE_KEY,
      JSON.stringify(
        savedUserLocationEntry
      )
    );
  } catch (error) {
    // sessionStorageが利用できない環境でも現在地機能自体は継続する
  }
}

function removeSavedUserLocation() {
  try {
    sessionStorage.removeItem(
      SAVED_USER_LOCATION_STORAGE_KEY
    );
  } catch (error) {
    // sessionStorageが利用できない環境でも現在地機能自体は継続する
  }
}

// 保存データを読み、30分以内かつ正しい形式のときだけ復元用データを返す。
// 期限切れ・壊れたデータ・不正値は削除してnullを返す(従来の未取得状態)。
function readSavedUserLocation() {
  let rawSavedUserLocation =
    null;

  try {
    rawSavedUserLocation =
      sessionStorage.getItem(
        SAVED_USER_LOCATION_STORAGE_KEY
      );
  } catch (error) {
    return null;
  }

  if (!rawSavedUserLocation) {
    return null;
  }

  let savedUserLocation =
    null;

  try {
    savedUserLocation =
      JSON.parse(
        rawSavedUserLocation
      );
  } catch (error) {
    removeSavedUserLocation();
    return null;
  }

  const locationHierarchy =
    savedUserLocation &&
    savedUserLocation.locationHierarchy !== null
      ? sanitizeSavedLocationHierarchy(
          savedUserLocation.locationHierarchy
        )
      : null;

  const isValidSavedUserLocation =
    savedUserLocation !== null &&
    typeof savedUserLocation === "object" &&
    Number.isFinite(savedUserLocation.latitude) &&
    Math.abs(savedUserLocation.latitude) <= 90 &&
    Number.isFinite(savedUserLocation.longitude) &&
    Math.abs(savedUserLocation.longitude) <= 180 &&
    Number.isFinite(savedUserLocation.savedAt) &&
    (
      savedUserLocation.areaName === null ||
      (
        typeof savedUserLocation.areaName === "string" &&
        savedUserLocation.areaName.trim() !== ""
      )
    ) &&
    (
      savedUserLocation.locationHierarchy === null ||
      locationHierarchy !== null
    );

  if (!isValidSavedUserLocation) {
    removeSavedUserLocation();
    return null;
  }

  const savedAgeMilliseconds =
    Date.now() -
    savedUserLocation.savedAt;

  if (
    savedAgeMilliseconds < 0 ||
    savedAgeMilliseconds >
      SAVED_USER_LOCATION_MAX_AGE_MILLISECONDS
  ) {
    removeSavedUserLocation();
    return null;
  }

  return {
    latitude: savedUserLocation.latitude,
    longitude: savedUserLocation.longitude,
    areaName: savedUserLocation.areaName,
    locationHierarchy: locationHierarchy
  };
}

// 店舗データの読み込み完了(applyLoadedSubmissions())後に呼ばれる。
// DOMContentLoaded内の他の初期化処理がすべて終わった後に適用するため、
// setTimeoutで次のタスクへ回す。その間に「現在値ボタン」でGPS取得に
// 成功していれば、applyUserLocation()がpendingRestoredUserLocationを
// 破棄しているため、古い保存位置で上書きしない。
function applyPendingRestoredUserLocation() {
  if (!pendingRestoredUserLocation) {
    return;
  }

  window.setTimeout(
    function() {
      const restoredUserLocation =
        pendingRestoredUserLocation;

      pendingRestoredUserLocation =
        null;

      if (!restoredUserLocation) {
        return;
      }

      try {
        applyUserLocation(
          restoredUserLocation.latitude,
          restoredUserLocation.longitude,
          restoredUserLocation
        );
      } catch (error) {
        // 復元に失敗してもTOPの表示自体は止めない(従来の未取得状態のまま)
        console.error(
          "前回の現在地の復元に失敗しました：",
          error
        );
      }

      // 復元を待って一覧の描画を後回しにしたため、復元できなかった時はここで描く。
      if (!isMachinauLocationAcquired()) {
        renderShops();
      }
    },
    0
  );
}


// 店主向け「この街のマチナウ利用状況」(代表決定 2026-11-05・A案 GA4)｜現在地の取得に成功し、市町村が
// 判定できた時だけ、GA4 へ location_area_resolved(都道府県名・市町村名だけ。座標・住所・場所の ID は送らない)を
// 送る。既存の location_button_click(ボタンの操作)・region_search(手動の地域検索)とは別の計測。
// 送らない時：30分以内の現在地の復元(applyUserLocation の復元)／同じタブで同じ市町村を30分以内に送った後
// (「現在地を更新」の連打・自動の再表示で回数が増えないように)／市町村を判定できない時／旅行者が地域の利用統計を
// 拒否した時(この端末の localStorage)／下のスイッチが false の時(プライバシーポリシーの改定の施行まで false)。
// 市町村名は japan-municipalities.js の正式名に合わせる(端末の言語が日本語以外で Geocoder が英語等の名前を
// 返した時だけ、日本語の名前をもう1回だけ問い合わせる)。失敗しても本体の機能には影響しない。
const AREA_USAGE_MEASUREMENT_ENABLED =
  true;

const AREA_USAGE_EVENT_NAME =
  "location_area_resolved";

const AREA_USAGE_LAST_SENT_STORAGE_KEY =
  "machinauAreaUsageLastSent";

const AREA_USAGE_OPT_OUT_STORAGE_KEY =
  "machinauAreaUsageOptOut";

const AREA_USAGE_RESEND_INTERVAL_MILLISECONDS =
  30 * 60 * 1000;

function isAreaUsageMeasurementOptedOut() {
  try {
    return localStorage.getItem(
      AREA_USAGE_OPT_OUT_STORAGE_KEY
    ) === "1";
  } catch (error) {
    return false;
  }
}

function findOfficialMunicipalityName(
  prefecture,
  city
) {
  if (
    typeof JAPAN_MUNICIPALITIES_BY_PREFECTURE === "undefined" ||
    typeof prefecture !== "string" ||
    typeof city !== "string" ||
    !Array.isArray(
      JAPAN_MUNICIPALITIES_BY_PREFECTURE[prefecture]
    )
  ) {
    return "";
  }

  return JAPAN_MUNICIPALITIES_BY_PREFECTURE[prefecture].includes(city)
    ? city
    : "";
}

// 端末の言語が日本語以外で、Geocoder の名前が日本語でない時だけ使う(日本語の名前で1回だけ問い合わせる)。
function resolveJapaneseAreaNamesFromCoordinates(
  latitude,
  longitude
) {
  return new Promise(
    function(resolve) {
      const empty =
        { prefecture: "", city: "" };

      try {
        if (
          typeof google === "undefined" ||
          !google.maps ||
          !google.maps.Geocoder
        ) {
          resolve(empty);
          return;
        }

        const timeoutId =
          setTimeout(
            function() {
              resolve(empty);
            },
            AREA_NAME_RESOLUTION_TIMEOUT_MS
          );

        new google.maps.Geocoder().geocode(
          {
            location: {
              lat: latitude,
              lng: longitude
            },
            language: "ja"
          },
          function(results, status) {
            clearTimeout(
              timeoutId
            );

            if (
              status !== "OK" ||
              !Array.isArray(results)
            ) {
              resolve(empty);
              return;
            }

            for (const result of results) {
              const components =
                Array.isArray(result.address_components)
                  ? result.address_components
                  : [];

              const prefectureComponent =
                components.find(
                  function(component) {
                    return Array.isArray(component.types) &&
                      component.types.includes("administrative_area_level_1");
                  }
                );

              const cityComponent =
                components.find(
                  function(component) {
                    return Array.isArray(component.types) &&
                      component.types.includes("locality");
                  }
                );

              if (prefectureComponent && cityComponent) {
                resolve(
                  {
                    prefecture: String(prefectureComponent.long_name || ""),
                    city: String(cityComponent.long_name || "")
                  }
                );
                return;
              }
            }

            resolve(empty);
          }
        );
      } catch (error) {
        resolve(empty);
      }
    }
  );
}

function wasAreaUsageSentRecently(
  prefecture,
  city
) {
  try {
    const saved =
      JSON.parse(
        sessionStorage.getItem(
          AREA_USAGE_LAST_SENT_STORAGE_KEY
        ) || "null"
      );

    const ageMilliseconds =
      saved && Number.isFinite(saved.sentAt)
        ? Date.now() - saved.sentAt
        : -1;

    return (
      !!saved &&
      saved.prefecture === prefecture &&
      saved.city === city &&
      ageMilliseconds >= 0 &&
      ageMilliseconds < AREA_USAGE_RESEND_INTERVAL_MILLISECONDS
    );
  } catch (error) {
    return false;
  }
}

function rememberAreaUsageSent(
  prefecture,
  city
) {
  try {
    sessionStorage.setItem(
      AREA_USAGE_LAST_SENT_STORAGE_KEY,
      JSON.stringify(
        {
          prefecture: prefecture,
          city: city,
          sentAt: Date.now()
        }
      )
    );
  } catch (error) {
    // 保存できない環境では、30分以内の重複の確認ができないだけで、本体の機能は続く。
  }
}

// 現在地ボタンの下の説明は、計測のスイッチ ON・この端末で停止していない時だけ出す。
function renderAreaUsageLocationNote() {
  try {
    const note =
      document.getElementById(
        "areaUsageLocationNote"
      );

    if (note) {
      note.hidden =
        !AREA_USAGE_MEASUREMENT_ENABLED ||
        isAreaUsageMeasurementOptedOut();
    }
  } catch (error) {
    // 説明の表示に失敗しても本体の機能は続く。
  }
}

document.addEventListener(
  "DOMContentLoaded",
  renderAreaUsageLocationNote
);

// applyUserLocation()の GPS で新しく取得した時だけ呼ぶ(復元の時は呼ばない)。
function recordAreaUsageMeasurement(
  locationHierarchy,
  latitude,
  longitude
) {
  try {
    if (
      !AREA_USAGE_MEASUREMENT_ENABLED ||
      isAreaUsageMeasurementOptedOut() ||
      !locationHierarchy ||
      locationHierarchy.countryCode !== "JP"
    ) {
      return Promise.resolve(false);
    }

    const directCity =
      findOfficialMunicipalityName(
        locationHierarchy.prefecture,
        locationHierarchy.city
      );

    const namesPromise =
      directCity !== ""
        ? Promise.resolve(
            {
              prefecture: locationHierarchy.prefecture,
              city: directCity
            }
          )
        : resolveJapaneseAreaNamesFromCoordinates(
            latitude,
            longitude
          );

    return namesPromise
      .then(
        function(names) {
          const city =
            findOfficialMunicipalityName(
              names.prefecture,
              names.city
            );

          if (
            city === "" ||
            wasAreaUsageSentRecently(
              names.prefecture,
              city
            )
          ) {
            return false;
          }

          rememberAreaUsageSent(
            names.prefecture,
            city
          );

          sendMachinauAnalyticsEvent(
            AREA_USAGE_EVENT_NAME,
            {
              area_prefecture: names.prefecture,
              area_city: city
            }
          );

          return true;
        }
      )
      .catch(
        function() {
          return false;
        }
      );
  } catch (error) {
    return Promise.resolve(false);
  }
}


function getLocation() {
  const locationButton =
    document.getElementById(
      "locationButton"
    );

  const locationMessage =
    document.getElementById(
      "locationMessage"
    );

  const currentMapLink =
    document.getElementById(
      "currentMapLink"
    );

  // 現在地ファーストUX STEP2｜取得前/取得後で見出しを切り替えるための
  // 参照。既存の必須要素チェック(直後のif)には加えない(見出し要素が
  // 万一無くても、既存のGPS取得処理自体は今まで通り動くようにするため)。
  const locationHeading =
    document.getElementById(
      "locationHeading"
    );

  if (
    !locationButton ||
    !locationMessage ||
    !currentMapLink
  ) {
    return;
  }

  if (
    !navigator.geolocation
  ) {
    locationMessage.textContent =
      getMachinauTranslation(
        "location_geolocation_unsupported",
        getCurrentMachinauLanguage()
      );

    // 天気機能撤去｜位置情報が使えない場合の那覇の天気取得は行わない。
    return;
  }

  locationButton.disabled =
    true;

  locationButton.textContent =
    getMachinauTranslation(
      "location_button_checking",
      getCurrentMachinauLanguage()
    );

  locationMessage.textContent =
    getMachinauTranslation(
      "location_message_fetching",
      getCurrentMachinauLanguage()
    );

  navigator.geolocation
    .getCurrentPosition(
      function(position) {
        sendMachinauAnalyticsEvent(
          "location_result",
          { result: "success" }
        );
        // 地域から探す｜取得できた時だけ、選んでいた街をやめて現在地(15km)側へ戻す。
        clearSelectedShopRegion();
        applyUserLocation(
          position.coords.latitude,
          position.coords.longitude,
          null
        );
      },
      function(error) {
        // サイト全体改善 H｜現在地の取得の失敗の理由だけを送る(位置・端末の情報は送らない)。
        sendMachinauAnalyticsEvent(
          "location_result",
          { result: error && error.code === 1 ? "denied" : error && error.code === 2 ? "unavailable" : error && error.code === 3 ? "timeout" : "error" }
        );
        let message =
          getMachinauTranslation(
            "location_error_generic",
            getCurrentMachinauLanguage()
          );

        resetLocationPermissionGuide();

        if (
          error.code === 1
        ) {
         message =
    message +
    "\n\n" +
    getMachinauTranslation(
      "location_error_permission_denied_guide",
      getCurrentMachinauLanguage()
    );
        }

        // 位置情報取得失敗時の離脱防止｜拒否・取得不可・時間切れのどれでも、
        // 既存の設定方法ヘルプへの入口と「地域から探す」への逃げ道を出す
        // (再試行は下で「もう一度試す」に変わる既存の現在地ボタン)。
        showLocationPermissionGuideToggle();
        showLocationFailureActions();

        if (
          error.code === 2
        ) {
          message =
            getMachinauTranslation(
              "location_error_position_unavailable",
              getCurrentMachinauLanguage()
            );
        }

        if (
          error.code === 3
        ) {
          message =
            getMachinauTranslation(
              "location_error_timeout",
              getCurrentMachinauLanguage()
            );
        }

        locationMessage.textContent =
          message;

        locationButton.disabled =
          false;

        locationButton.textContent =
          getMachinauTranslation(
            "location_button_retry",
            getCurrentMachinauLanguage()
          );

        // 天気機能撤去｜位置情報の取得に失敗した場合の那覇の天気取得は行わない。
      },

      {
        enableHighAccuracy:
          true,

        timeout:
          15000,

        maximumAge:
          60000
      }
    );
}

// TOP復帰時の現在地自動復元 Phase1｜getLocation()のGPS取得成功時の処理を
// そのまま切り出した共通関数。GPSで新規取得した場合(restoredLocation:null)と、
// sessionStorageの保存内容から復元した場合(restoredLocation:保存データ)の
// 両方が、同じ表示再構築処理を通る。GPS取得時の処理内容・順序は従来と同じ。
// 復元時だけ次の点が異なる：
// ・Google Geocoderを呼ばず、保存済みのuserAreaName・地域階層データを使う
// ・位置情報起点のAI記事収集(triggerLocationBasedCollection)は再実行しない
// ・sessionStorageへの保存(上書き)はしない
function applyUserLocation(
  latitude,
  longitude,
  restoredLocation
) {
  const isRestoredLocation =
    restoredLocation !== null;

  const locationButton =
    document.getElementById(
      "locationButton"
    );

  const locationMessage =
    document.getElementById(
      "locationMessage"
    );

  const currentMapLink =
    document.getElementById(
      "currentMapLink"
    );

  const locationHeading =
    document.getElementById(
      "locationHeading"
    );

  if (
    !locationButton ||
    !locationMessage ||
    !currentMapLink
  ) {
    return;
  }

  // GPSで新しく取得できた場合は、まだ適用されていない復元待ちデータを
  // 破棄する(古い保存位置で最新のGPS結果を上書きしないため)。
  if (!isRestoredLocation) {
    pendingRestoredUserLocation =
      null;
  }

  userLatitude =
    latitude;

  userLongitude =
    longitude;

  // 今だけ投稿 STEP 2｜現在地が決まった時に、近くの今だけ投稿を取得する
  // (今だけ投稿の独立枠だけを描く。無料店舗一覧・地図には触れない)。
  loadImadakeNearbyPosts(
    latitude,
    longitude
  );

  // GPS取得時だけ、復元用に保存する。地域名・地域階層データは
  // Geocoderの結果が出た時点で、同じGPSセッションの場合だけ追記する。
  const savedUserLocationEntry =
    isRestoredLocation
      ? null
      : {
          latitude: latitude,
          longitude: longitude,
          areaName: null,
          locationHierarchy: null,
          savedAt: Date.now()
        };

  if (savedUserLocationEntry) {
    writeSavedUserLocation(
      savedUserLocationEntry
    );
  }

  resetLocationPermissionGuide();

  currentMapLink.href =
    createGoogleMapUrl(
      userLatitude,
      userLongitude,
      "",
      ""
    );

  currentMapLink.style.display =
    "block";

  locationButton.disabled =
    false;

  locationButton.textContent =
    getMachinauTranslation(
      "location_button_update",
      getCurrentMachinauLanguage()
    );

  // 現在地ファーストUX STEP2｜取得成功と同時に見出しも「取得後」
  // 状態へ切り替える(location_message自体はこの後もsorting→success
  // の遷移を続けるため、ここでは変更しない)。
  if (locationHeading) {
    locationHeading.textContent =
      getMachinauTranslation(
        "location_heading_after",
        getCurrentMachinauLanguage()
      );
  }

  showCurrentLocationMarker(
    userLatitude,
    userLongitude
  );

  // 画像UX改善Phase2｜GPS確定直後にshopsListを距離順で即時全面再描画
  // すると、直前まで見えていた写真が別店舗の写真へ入れ替わったように
  // 見える(距離未確定→確定で並びが変わること自体は正しい挙動)。
  // 「並び替え中」であることを明示する短い遷移を挟むことで、
  // 「原因不明で写真が変わった」という体験を「現在地に合わせて
  // 更新された」という体験に変える。距離順ロジック・再描画方式
  // 自体は変更しない(最も安全で小さい実装、という指示に基づく採用。
  // 完了報告のOption A参照)。
  locationMessage.textContent =
    getMachinauTranslation(
      "location_message_sorting",
      getCurrentMachinauLanguage()
    );

  window.setTimeout(
    function() {
      renderShops();

      locationMessage.textContent =
        getMachinauTranslation(
          "location_message_success",
          getCurrentMachinauLanguage()
        );
    },
    450
  );

  machinauSuggestionGpsSessionId += 1;

  const suggestionGpsSessionId =
    machinauSuggestionGpsSessionId;

  latestWeatherForMachinauSuggestion =
    null;

  isAreaNameResolvedForMachinauSuggestion =
    false;

  // 天気機能撤去｜現在地の取得・復元後に天気を取得しない
  // (latestWeatherForMachinauSuggestionはnullのまま。✨・⚡・AIチャットは
  // 天気なしで動作する)。

  // Ver1.8 Phase2(地域連動基盤)｜resolveAreaNameFromCoordinates()
  // (直下)とは別の独立したGeocoder呼び出し。マチナウ読み物の
  // 地域マッチングだけに使い、userAreaName等の既存状態には一切書き込まない。
  // 失敗してもTOPの他機能に影響しない(loadDynamicColumnEntries()自身が
  // 例外を握りつぶす設計のため、ここでもcatchのみ)。
  // TOP復帰時の現在地自動復元 Phase1｜復元時はGeocoderを呼ばず、保存済みの
  // 地域階層データを使う(保存前に離脱した等で無い場合は、この処理自体を
  // 行わない)。GPS取得時は従来どおりGeocoderで解決する(失敗時も空文字の
  // オブジェクトで解決されるため、nullにはならない)。
  const locationHierarchyPromise =
    isRestoredLocation
      ? Promise.resolve(
          restoredLocation.locationHierarchy
        )
      : resolveLocationHierarchyFromCoordinates(
          userLatitude,
          userLongitude
        );

  locationHierarchyPromise
    .then(
      function(locationHierarchy) {
        // 街の今スレッド Phase 1C-2｜現在地取得・30分復元のどちらでも、
        // 現在地の地域階層が分かった時点で近くのスレッドを読む。地域階層が
        // 無い場合(null)も、座標だけで地点スレッド(5km)は取得できる。
        loadTownNowThreadsForCurrentLocation(
          locationHierarchy
        );

        if (!locationHierarchy) {
          return;
        }

        // 住所なし店舗の「現在地の街＝活動エリア」判定用に保持し、一覧を描き直す。
        currentUserLocationHierarchy =
          locationHierarchy;

        renderShops();

        // STEP 2-B 修正｜「この街の情報」に国コード・都道府県を添えるため(新しい Geocoder の呼び出しはしない)。
        if (
          suggestionGpsSessionId ===
          machinauSuggestionGpsSessionId
        ) {
          cityInfoCurrentLocationHierarchy =
            locationHierarchy;
        }

        // 広告枠のエリア名を、見る人の広域エリアに差し替える(広告枠は
        // エリアごとに3枠のため。行政レベル1が無い国では国名を使う。
        // 新しい Geocoder の呼び出しはしない)。
        const adSlotAreaName =
          locationHierarchy.prefecture ||
          locationHierarchy.countryName ||
          "";

        if (adSlotAreaName) {
          adSlotGpsAreaName = adSlotAreaName;

          refreshAdSlotAreaTexts();
        }

        // 店主向け「この街のマチナウ利用状況」｜GPS で新しく取得した時だけ(30分の復元では送らない)。
        if (!isRestoredLocation) {
          recordAreaUsageMeasurement(
            locationHierarchy,
            latitude,
            longitude
          );
        }

        if (
          savedUserLocationEntry &&
          suggestionGpsSessionId ===
            machinauSuggestionGpsSessionId
        ) {
          savedUserLocationEntry.locationHierarchy =
            sanitizeSavedLocationHierarchy(
              locationHierarchy
            );

          writeSavedUserLocation(
            savedUserLocationEntry
          );
        }

        loadDynamicColumnEntries(
          locationHierarchy
        );

        // 広域region×localDate共有AI地域情報 Phase1｜同じGeocoder
        // 結果をそのまま再利用するだけで、新しいGeocoding呼び出しは
        // 増やさない。失敗してもTOPの他機能には一切影響させない
        // (triggerRegionTodayInfo自身が例外を握りつぶす設計)。
        triggerRegionTodayInfo(
          userLatitude,
          userLongitude,
          locationHierarchy,
          suggestionGpsSessionId
        );

        // 街の掲示板 Phase3｜同じGeocoder結果(locationHierarchy)を
        // そのまま再利用するだけで、新しいGeocoding呼び出しは増やさない。
        // communityBoardPlaceId/communityBoardRegionNameが取得できな
        // かった場合(古いブラウザ・Geocoder失敗等)はloadCommunityBoard
        // ForCurrentArea()内で何もせず終わる(既存のisPermanentAd等、
        // 他の描画処理に影響させない)。
        // 街の掲示板 Phase11｜政令指定都市の区(横浜市中区/大阪市北区等)
        // にいる場合は、既存のmunicipalityPlaceId/municipality(市単位、
        // loadDynamicColumnEntries()・triggerRegionTodayInfo()が引き
        // 続き使用中、無変更)ではなく、区単位のcommunityBoardPlaceId/
        // communityBoardRegionNameを使う(Phase10の遠隔検索「横浜市中区」
        // 選択時と同じgooglePlaceIdへ到達させるため)。
        loadCommunityBoardForCurrentArea(
          locationHierarchy.communityBoardPlaceId,
          locationHierarchy.countryCode,
          locationHierarchy.communityBoardRegionName
        );
      }
    )
    .catch(
      function(error) {
        // 読み物の地域連動表示に失敗しても、TOPの他機能には影響させない
      }
    );

  // TOP復帰時の現在地自動復元 Phase1｜復元時はGeocoderを呼ばず、保存済みの
  // userAreaName(地域名が取れなかった場合はnull)をそのまま使う。
  const areaNamePromise =
    isRestoredLocation
      ? Promise.resolve(
          restoredLocation.areaName
        )
      : resolveAreaNameFromCoordinates(
          userLatitude,
          userLongitude
        );

  areaNamePromise
    .then(function(areaName) {
      if (
        savedUserLocationEntry &&
        suggestionGpsSessionId ===
          machinauSuggestionGpsSessionId
      ) {
        savedUserLocationEntry.areaName =
          areaName || null;

        writeSavedUserLocation(
          savedUserLocationEntry
        );
      }

      if (areaName) {
        userAreaName = areaName;

        renderShops();

        // 初心回帰後の新トップ体験 Phase1｜現在地取得・更新の
        // タイミングでのみ「気づきの一言」を再判定する(移動だけでの
        // 自動更新はしない、60秒タイマー等のrenderShops()呼び出しでは
        // 再描画しない)。新しいFirestore読み取り・API呼び出しは
        // 発生しない(既にロード済みのshops配列から組み立てるのみ)。
        renderAwarenessNotices();

        // 初心回帰後の新トップ体験 Phase1｜街情報ボタンも同じ
        // タイミングでのみ再判定する(新しいFirestore読み取り・
        // API呼び出しは発生しない、既にロード済みのshops配列から
        // 組み立てるのみ)。
        renderAreaInfoButtons();

        // トップ画面整理｜旧「近くの『今』」「気になることを聞く」の
        // 統合案内枠も同じタイミングでのみ表示判定する(新しい
        // Firestore読み取り・API呼び出しは発生しない)。
        renderCityNowGuidance();

        // SNS街巡回(socialPatrol) Phase1｜新しい地域が確定した
        // 時点で、前の地域のSNS巡回結果をいったんクリアしてから
        // (古い地域の話題を新しい地域の下に出し続けない)、新しい
        // 地域について非同期でSNS街巡回を開始する。結果は
        // triggerSocialPatrolForArea()内でgpsSessionIdを確認した
        // 上で反映される。
        currentSocialPatrolFindings =
          [];

        currentSocialPatrolChecked =
          false;

        if (SOCIAL_PATROL_TRAVELER_DISPLAY_ENABLED) {
          triggerSocialPatrolForArea(
            areaName,
            suggestionGpsSessionId
          );
        }

        // TOP復帰時の現在地自動復元 Phase1｜復元時は位置情報起点の
        // AI記事収集を再実行しない(TOPへ戻るたびに収集APIが動くのを防ぐ)。
        if (!isRestoredLocation) {
          triggerLocationBasedCollection(
            areaName
          );
        }

        // 街の掲示板 Phase3｜現在地の主表示をregionRecommendations
        // からcommunityBoardPostsへ切り替えるため、GPS確定時の自動呼び出しを
        // ここでは停止する。loadRegionRecommendations()/
        // showRegionRecommendationsForArea()自体・regionRecommendations
        // コレクション・翻訳キャッシュ・admin-region-picks.html等の
        // 管理機能は一切削除せず残す(「ほかの地域を見る」「現在地の
        // おすすめに戻る」からは引き続き呼ばれる、本部指示)。現在地の
        // 掲示板表示はresolveLocationHierarchyFromCoordinates()の
        // .then()内、loadCommunityBoardForCurrentArea()で行う。
        // loadRegionRecommendations(areaName);

        // 「この街の情報」Phase1｜ここではボタンを表示するだけで、
        // AIは一切呼ばない(本部指示：GPS取得時にはAIを呼ばない)。
        // 実際の生成・取得はshowCityInfoSection()内ではなく、
        // ボタン押下時のhandleCityInfoButtonClick()でのみ行う。
        showCityInfoSection(
          areaName
        );

        // マチナウAI一本化 Phase1｜地域名が確定した時点でも、
        // OpenAIを呼ばずに第一声を更新する(天気未確定なら
        // 「地域名だけ」の文言、天気確定済みなら天気を反映した文言)。
        updateAiConciergeChatInitialMessage();
      }

      if (
        suggestionGpsSessionId ===
        machinauSuggestionGpsSessionId
      ) {
        isAreaNameResolvedForMachinauSuggestion =
          true;

        tryGenerateMachinauSuggestion(
          suggestionGpsSessionId
        );
      }
    })
    .catch(function(error) {
      // Ver1.8 Phase1(診断ログ・実機切り分け用)
      console.log(
        "[AIConcierge Trace] areaRejected sessionMatch=" +
          (suggestionGpsSessionId ===
            machinauSuggestionGpsSessionId)
      );

      // 地域名取得の失敗は既存フローに影響させない
    });
}


// PERMISSION_DENIED時だけ表示する「位置情報を許可する方法を見る」導線。
// GPS取得の成功・失敗ロジック(userLatitude/userLongitude/userAreaName等)
// には一切触れず、案内UIの表示状態だけを管理する。
function resetLocationPermissionGuide() {
  const locationPermissionGuideToggle =
    document.getElementById(
      "locationPermissionGuideToggle"
    );

  const locationPermissionGuide =
    document.getElementById(
      "locationPermissionGuide"
    );

  if (locationPermissionGuideToggle) {
    locationPermissionGuideToggle.style.display =
      "none";

    locationPermissionGuideToggle.textContent =
      getMachinauTranslation(
        "location_permission_toggle_show",
        getCurrentMachinauLanguage()
      );
  }

  if (locationPermissionGuide) {
    locationPermissionGuide.style.display =
      "none";
  }

  const locationFailureActions =
    document.getElementById(
      "locationFailureActions"
    );

  if (locationFailureActions) {
    locationFailureActions.style.display =
      "none";
  }

  setLocationAlternativesExpanded(
    false
  );

  document
    .querySelectorAll(
      ".location-permission-device-panel, .location-permission-os-panel"
    )
    .forEach(
      function(panel) {
        panel.style.display =
          "none";
      }
    );

  document
    .querySelectorAll(
      ".location-permission-device-toggle .location-permission-toggle-icon, .location-permission-os-toggle .location-permission-toggle-icon"
    )
    .forEach(
      function(icon) {
        icon.textContent =
          "▶";
      }
    );
}

// 位置情報取得失敗時の離脱防止｜#locationFailureActions(アプリ内ブラウザの補足・
// 「位置情報なしでも地域から探せる」・地域から探すボタン)を出す。成功時・
// 次の失敗表示の前はresetLocationPermissionGuide()が非表示に戻す。
function showLocationFailureActions() {
  const locationFailureActions =
    document.getElementById(
      "locationFailureActions"
    );

  if (locationFailureActions) {
    locationFailureActions.style.display =
      "";
  }

  setLocationAlternativesExpanded(
    true
  );
}

// TOP・街ページ統合改善｜「位置情報が使えない場合はこちら」の開閉の状態(aria-expanded)。
function setLocationAlternativesExpanded(
  isExpanded
) {
  const toggle =
    document.getElementById(
      "locationAlternativesToggle"
    );

  if (toggle) {
    toggle.setAttribute(
      "aria-expanded",
      isExpanded ? "true" : "false"
    );
  }
}

// 通常時は小さなリンクだけを出し、押した時に代替手段(都道府県・市区町村から／もう一度現在地を取得する／
// 許可し直す方法)を開く。もう一度押すと閉じる。取得の失敗時は getLocation() が同じ枠を開く。
const locationAlternativesToggleElement =
  document.getElementById(
    "locationAlternativesToggle"
  );

if (locationAlternativesToggleElement) {
  locationAlternativesToggleElement.addEventListener(
    "click",
    function() {
      const locationFailureActions =
        document.getElementById(
          "locationFailureActions"
        );

      if (!locationFailureActions) {
        return;
      }

      if (locationFailureActions.style.display !== "none") {
        resetLocationPermissionGuide();
        return;
      }

      showLocationPermissionGuideToggle();
      showLocationFailureActions();
    }
  );
}

// 「もう一度現在地を取得する」は既存の現在地ボタンと同じ処理(押せない間は何もしない)。
const locationRetryButtonElement =
  document.getElementById(
    "locationRetryButton"
  );

if (locationRetryButtonElement) {
  locationRetryButtonElement.addEventListener(
    "click",
    function() {
      const locationButtonElement =
        document.getElementById(
          "locationButton"
        );

      if (
        locationButtonElement &&
        !locationButtonElement.disabled
      ) {
        locationButtonElement.click();
      }
    }
  );
}

// 失敗時の「🗾 地域から探す」はヒーローの既存入口(#heroActionArea)と同じ処理
// (地域選択を開いてスクロール)をそのまま実行する。
const locationFailureAreaButtonElement =
  document.getElementById(
    "locationFailureAreaButton"
  );

if (locationFailureAreaButtonElement) {
  locationFailureAreaButtonElement.addEventListener(
    "click",
    function() {
      const heroActionAreaButtonElement =
        document.getElementById(
          "heroActionArea"
        );

      if (heroActionAreaButtonElement) {
        heroActionAreaButtonElement.click();
      }
    }
  );
}

function showLocationPermissionGuideToggle() {
  const locationPermissionGuideToggle =
    document.getElementById(
      "locationPermissionGuideToggle"
    );

  if (locationPermissionGuideToggle) {
    locationPermissionGuideToggle.style.display =
      "";
  }
}

const locationPermissionGuideToggleElement =
  document.getElementById(
    "locationPermissionGuideToggle"
  );

if (locationPermissionGuideToggleElement) {
  locationPermissionGuideToggleElement.addEventListener(
    "click",
    function() {
      const locationPermissionGuide =
        document.getElementById(
          "locationPermissionGuide"
        );

      if (!locationPermissionGuide) {
        return;
      }

      const isCurrentlyOpen =
        locationPermissionGuide.style.display !==
        "none";

      locationPermissionGuide.style.display =
        isCurrentlyOpen
          ? "none"
          : "";

      locationPermissionGuideToggleElement.textContent =
        isCurrentlyOpen
          ? getMachinauTranslation(
              "location_permission_toggle_show",
              getCurrentMachinauLanguage()
            )
          : getMachinauTranslation(
              "location_permission_toggle_close",
              getCurrentMachinauLanguage()
            );
    }
  );
}

const locationPermissionGuideElement =
  document.getElementById(
    "locationPermissionGuide"
  );

if (locationPermissionGuideElement) {
  locationPermissionGuideElement.addEventListener(
    "click",
    function(event) {
      const toggleButton =
        event.target.closest(
          ".location-permission-device-toggle, .location-permission-os-toggle"
        );

      if (!toggleButton) {
        return;
      }

      const targetId =
        toggleButton.getAttribute(
          "data-target"
        );

      const targetPanel =
        targetId
          ? document.getElementById(
              targetId
            )
          : null;

      if (!targetPanel) {
        return;
      }

      const toggleIcon =
        toggleButton.querySelector(
          ".location-permission-toggle-icon"
        );

      const isCurrentlyOpen =
        targetPanel.style.display !==
        "none";

      targetPanel.style.display =
        isCurrentlyOpen
          ? "none"
          : "";

      if (toggleIcon) {
        toggleIcon.textContent =
          isCurrentlyOpen
            ? "▶"
            : "▼";
      }
    }
  );
}


function scrollToShops() {
  const shopsSection =
    document.getElementById(
      "shopsSection"
    );

  if (!shopsSection) {
    return;
  }

  // 保存箱(マイページ)を開くと店舗欄は隠れる。お店への移動では必ず
  // 表示に戻す(戻れず再読み込みするしかない状態を防ぐ。2026-11-17 調査の指摘)。
  if (shopsSection.style.display === "none") {
    shopsSection.style.display = "block";

    const myPageSection =
      document.getElementById("myPageSection");

    if (myPageSection) {
      myPageSection.style.display = "none";
    }
  }

  shopsSection.scrollIntoView({
    behavior:
      "smooth"
  });
}


// TOPの「もっと見る」・bottom-navigation「見つける」の共通処理。
// scrollToShops()本体は変更せず、最後にそのまま呼び出すだけにする。
function showAllShopCardsAndScrollToShops() {
  isShowingAllShopCards =
    true;

  renderShops();

  scrollToShops();
}

// 店舗一覧内の「もっと見る」ボタン専用。全件表示中は「閉じる」として働き、
// 通常表示(先頭6件)へ戻してから店舗欄の先頭へスクロールする。
// bottom-navigation「見つける」は従来どおりshowAllShopCardsAndScrollToShops()
// を直接呼ぶ(トグルにはしない)。
function toggleShopCardsFromMoreButton() {
  if (!isShowingAllShopCards) {
    showAllShopCardsAndScrollToShops();
    return;
  }

  isShowingAllShopCards =
    false;

  renderShops();

  scrollToShops();
}

const shopMoreButtonElement =
  document.getElementById(
    "shopMoreButton"
  );

if (shopMoreButtonElement) {
  shopMoreButtonElement.addEventListener(
    "click",
    toggleShopCardsFromMoreButton
  );
}

function scrollToTopPage() {
  const shopsSection =
    document.getElementById("shopsSection");

  const myPageSection =
    document.getElementById("myPageSection");

  const mapSection =
    document.querySelector(".map-section");

  if (shopsSection) {
    shopsSection.style.display = "block";
  }

  if (myPageSection) {
    myPageSection.style.display = "none";
  }

  if (mapSection) {
    mapSection.style.display = "block";
  }

  selectedCategory = "すべて";
  isShowingAllShopCards = false;
  renderShops();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

function showMyPage() {
  sendMachinauAnalyticsEvent(
    "travel_box_open"
  );
  const shopsSection =
    document.getElementById("shopsSection");

  const myPageSection =
    document.getElementById("myPageSection");
const mapSection =
  document.querySelector(".map-section");
  if (
    !shopsSection ||
    !myPageSection
  ) {
    return;
  }

  shopsSection.style.display = "none";
  // TOP・街ページ統合改善｜TOPの地図の欄は撤去したため、無い時は何もしない(マイページ・お気に入りを止めない)。
  if (mapSection) {
    mapSection.style.display = "none";
  }
  myPageSection.style.display = "block";

  // 旅の保存箱 Phase 1a｜開いた時点で保存済みのお店・施設を表示する
  // (以前は「お気に入り一覧」ボタンを押すまで隠れていた)。表示・並びは
  // style.cssの.travel-box #favoriteList(インラインのdisplay指定は外す)。
  // 一覧の作り方はrenderFavoriteList()のまま。TOPの選択カテゴリーは変えない。
  const favoriteList =
    document.getElementById("favoriteList");

  if (favoriteList) {
    favoriteList.style.display = "";
  }

  renderFavoriteList();

  // 旅の保存箱 Phase 1b｜保存した読みもの(取得済みの記事一覧から、通信なし)。
  renderSavedArticleList();

  myPageSection.scrollIntoView({
    behavior: "smooth"
  });
}
function showFavoriteList() {
  selectedCategory = "お気に入り";

  const shopsSection =
    document.getElementById("shopsSection");

  const myPageSection =
    document.getElementById("myPageSection");

  const mapSection =
    document.querySelector(".map-section");

  const favoriteList =
    document.getElementById("favoriteList");

  if (
    !shopsSection ||
    !myPageSection
  ) {
    return;
  }

  shopsSection.style.display = "none";
myPageSection.style.display = "block";

  if (mapSection) {
    mapSection.style.display = "none";
  }

  if (favoriteList) {
    favoriteList.style.display = "block";
  }

  renderFavoriteList();

  // 旅の保存箱 Phase 1b｜保存した読みもの(取得済みの記事一覧から、通信なし)。
  renderSavedArticleList();

  myPageSection.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}
function updateTopCounts(
  totalCount
) {
  const countElements =
    document.querySelectorAll(
      ".mini-info-value"
    );

  if (
    countElements.length >=
    1
  ) {
    countElements[0]
      .textContent =
      totalCount +
      "件";
  }

  if (
    countElements.length >=
    2
  ) {
    countElements[1]
      .textContent =
      totalCount +
      "件";
  }
}

function hideSampleNotice() {
  const sampleNotices =
    document.querySelectorAll(
      ".sample-notice"
    );

  sampleNotices.forEach(
    function(notice) {
      const noticeText =
        notice.textContent ||
        "";

      if (
        noticeText.includes(
          "Firebase接続前"
        ) ||
        noticeText.includes(
          "動作確認用サンプル"
        ) ||
        noticeText.includes(
          "Firebase接続の動作確認用サンプル"
        )
      ) {
        notice.style.display =
          "none";
      }
    }
  );
}

function waitForFirebase(
  maximumWaitMilliseconds
) {
  return new Promise(
    function(
      resolve,
      reject
    ) {
      const startedAt =
        Date.now();

      function checkFirebase() {
        if (
          window.machinauDb
        ) {
          resolve(
            window.machinauDb
          );

          return;
        }

        if (
          Date.now() -
            startedAt >=
          maximumWaitMilliseconds
        ) {
          reject(
            new Error(
              getMachinauTranslation(
                "firebase_not_ready_error",
                getCurrentMachinauLanguage()
              )
            )
          );

          return;
        }

        window.setTimeout(
          checkFirebase,
          100
        );
      }

      checkFirebase();
    }
  );
}

const SUBMISSIONS_CACHE_STORAGE_KEY =
  "machinauSubmissionsCache";

// マチナウは「今」の情報が価値のアプリのため、既存のWEATHER_CACHE(15分)より
// 大幅に短いTTLとする。目的は同一タブでの短時間の連続リロード等による
// 無駄なFirestore再読み込みを防ぐことのみ(新しいタブ・新規訪問者には
// sessionStorageの性質上まったく影響しない)。⚡の防災・気象情報等、
// 鮮度が重要な情報を1分以上古いまま表示し続けないよう60秒とする。
const SUBMISSIONS_CACHE_MAX_AGE_MILLISECONDS =
  60 * 1000;


function readSubmissionsCache() {
  try {
    const rawCache =
      sessionStorage.getItem(
        SUBMISSIONS_CACHE_STORAGE_KEY
      );

    if (!rawCache) {
      return null;
    }

    const parsedCache =
      JSON.parse(
        rawCache
      );

    if (
      !parsedCache ||
      typeof parsedCache !== "object" ||
      typeof parsedCache.cachedAt !== "number" ||
      !Array.isArray(parsedCache.shops) ||
      (parsedCache.nearestExpiryTime !== null &&
        typeof parsedCache.nearestExpiryTime !== "number")
    ) {
      return null;
    }

    if (
      Date.now() - parsedCache.cachedAt >
      SUBMISSIONS_CACHE_MAX_AGE_MILLISECONDS
    ) {
      return null;
    }

    return {
      shops:
        parsedCache.shops,
      nearestExpiryTime:
        parsedCache.nearestExpiryTime
    };
  } catch (error) {
    return null;
  }
}


function writeSubmissionsCache(
  shopsToCache,
  nearestExpiryTime
) {
  try {
    sessionStorage.setItem(
      SUBMISSIONS_CACHE_STORAGE_KEY,
      JSON.stringify({
        cachedAt: Date.now(),
        shops: shopsToCache,
        nearestExpiryTime: nearestExpiryTime
      })
    );
  } catch (error) {
    // sessionStorageが利用できない環境でも掲載情報表示自体は継続する
  }
}


// loadApprovedSubmissions()のFirestore取得経路・キャッシュ復元経路の
// 両方から呼ばれる共通の反映処理。shops配列への反映・再描画・期限タイマー
// 設定という既存ロジックを1箇所にまとめ、2つの経路で処理内容が
// ずれないようにする。renderShops()等の既存関数自体は一切変更しない。
function applyLoadedSubmissions(
  loadedShops,
  nearestExpiryTime
) {
  shopListingsLoaded = true;

  shops =
    loadedShops;

  // キャッシュ復元・新規取得のどちらでも、ジャンル表示は現在言語で再計算する
  // (繁體中文で見た後60秒以内に日本語で開き直すとジャンルだけ中国語のまま
  // 残っていた。2026-12-21 外部レビュー指摘)。
  shops.forEach(recalculateShopCategoryTextForCurrentLanguage);

  // Phase 2D STEP 4A｜正式店舗が後から届いた時に一覧を描き直してよい合図。
  hasAppliedSubmissionsForStoreProfiles = true;

  updateTopCounts(
    shops.length
  );

  hideSampleNotice();

  // 全面調査プラン項目19・20｜掲載データの読込完了フラグは描画より先に立てる。
  // 後だと、renderShops()内の街の発見(下部)が「その日の情報を用意しています…」の
  // まま描かれ、次の再描画まで残っていた(2026-12-28実測で約40秒残る形を確認)。
  markShopsLoadedForMachinauSuggestion();

  // TOP・街ページ統合改善｜30分以内の現在地を復元する時は、先に新しい順で描いてから距離順に並べ替わる
  // (開くたびに順番が入れ替わって見える)のを避け、復元後の描画(applyUserLocation)だけにする。
  if (!pendingRestoredUserLocation) {
    renderShops();
  }

  // 旅の保存箱｜保存箱を先に開いていても、届いた無料掲載で保存済み一覧を描き直す(通信なし)。
  renderFavoriteList();

  // TOP復帰時の現在地自動復元 Phase1｜店舗データが揃ってから、保存済みの
  // 現在地を1回だけ適用する(復元待ちデータが無ければ何もしない)。
  applyPendingRestoredUserLocation();

  // STEP 48｜共有リンクの店舗を待っていれば開く(正式店舗の取得も終わっている時だけ)。
  tryOpenPendingSharedShop();

  console.log(
    "✅ 期限内の広告を読み込みました：" +
    shops.length +
    "件"
  );

  if (
    nearestExpiryTime !== null
  ) {
    const millisecondsUntilExpiry =
      Math.max(
        1000,
        nearestExpiryTime -
          Date.now() +
          1000
      );

    window.machinauExpiryTimer =
      window.setTimeout(
        function() {
          console.log(
            "⏰ 掲載期限を確認し直します。"
          );

          closeShopModal();

          loadApprovedSubmissions();
        },
        millisecondsUntilExpiry
      );
  }
}


async function loadApprovedSubmissions() {
  renderLoading();

  // Phase 2D STEP 4A｜正式店舗の一覧を並列で取得する(無料掲載の取得・キャッシュは待たせず、
  // 失敗しても無料掲載の表示には一切影響しない)。
  loadStoreProfilesForShopList();

  if (window.machinauExpiryTimer) {
    window.clearTimeout(
      window.machinauExpiryTimer
    );

    window.machinauExpiryTimer =
      null;
  }

  const cachedSubmissions =
    readSubmissionsCache();

  if (cachedSubmissions) {
    console.log(
      "🗂️ セッションキャッシュから掲載情報を復元しました：" +
      cachedSubmissions.shops.length +
      "件"
    );

    applyLoadedSubmissions(
      cachedSubmissions.shops,
      cachedSubmissions.nearestExpiryTime
    );

    return;
  }

  try {
    // 層3：Firestoreへ直接クエリするのをやめ、Vercel CDN共有キャッシュが
    // 効く公開GETエンドポイント(api/moderate-submission.js、認証不要)経由で
    // 取得する。既存のconvertSubmissionToShop()はdocumentSnapshot.data()・
    // documentSnapshot.idしか参照しないため、その形だけを再現する最小限の
    // ラッパーを都度作って渡す(convertSubmissionToShop自体は無変更)。
    const response =
      await fetch(
        "/api/moderate-submission",
        {
          method: "GET"
        }
      );

    let responseData =
      null;

    try {
      responseData =
        await response.json();
    } catch (jsonError) {
      throw new Error(
        "掲載情報の解析に失敗しました。"
      );
    }

    if (
      !response.ok ||
      !responseData ||
      responseData.success !== true ||
      !Array.isArray(
        responseData.submissions
      )
    ) {
      throw new Error(
        responseData &&
        responseData.message
          ? responseData.message
          : "掲載情報を取得できませんでした。"
      );
    }

    const approvedShops =
      [];

    const currentTime =
      Date.now();

    let nearestExpiryTime =
      null;

    responseData.submissions.forEach(
      function(
        submissionItem
      ) {
        const documentSnapshot =
          {
            id:
              submissionItem &&
              typeof submissionItem.id === "string"
                ? submissionItem.id
                : "",

            data:
              function() {
                return (
                  submissionItem &&
                  submissionItem.fields &&
                  typeof submissionItem.fields === "object"
                )
                  ? submissionItem.fields
                  : {};
              }
          };

        const submissionData =
          documentSnapshot.data() ||
          {};

        const expiryTime =
          getDateValue(
            submissionData.expiresAt
          );

        // 常設店舗広告(isPermanentAd:true)はexpiresAtを保存しないため、
        // expiryTimeが常に0になる。expiryTime > currentTimeだけで判定すると
        // 常設広告が無条件で除外されてしまう(api/moderate-submission.jsは
        // isPermanentAd==trueを別クエリで正しく取得しているにも関わらず)ため、
        // isPermanentAdの場合はexpiresAtの有無に関わらず掲載対象とする。
        const isPermanentAd =
          submissionData.isPermanentAd === true;

        const isStillPublished =
          isPermanentAd ||
          expiryTime > currentTime;

        if (!isStillPublished) {
          return;
        }

        approvedShops.push(
          convertSubmissionToShop(
            documentSnapshot,
            approvedShops.length
          )
        );

        // 常設広告はexpiryTimeが実際の期限ではない(常に0)ため、次回の
        // 期限再確認タイマー(nearestExpiryTime)の算出対象からは除外する。
        // 含めてしまうとnearestExpiryTimeが0に固定され、再取得タイマーが
        // 1秒間隔で回り続けてしまう。
        if (
          !isPermanentAd &&
          (nearestExpiryTime === null ||
            expiryTime < nearestExpiryTime)
        ) {
          nearestExpiryTime =
            expiryTime;
        }
      }
    );

    approvedShops.sort(
      function(
        firstShop,
        secondShop
      ) {
        return (
          getDateValue(
            secondShop.createdAt
          ) -
          getDateValue(
            firstShop.createdAt
          )
        );
      }
    );

    approvedShops.forEach(
      function(
        shop,
        index
      ) {
        shop.id =
          index + 1;
      }
    );

    writeSubmissionsCache(
      approvedShops,
      nearestExpiryTime
    );

    applyLoadedSubmissions(
      approvedShops,
      nearestExpiryTime
    );
  } catch (error) {
    console.error(
      "❌ 掲載情報の読み込みに失敗しました。",
      error
    );

    shopListingsLoaded = true;

    updateTopCounts(
      0
    );

    renderLoadError(
      error &&
      error.message
        ? error.message
        : ""
    );

    // 全面調査プラン項目19・20｜失敗時も読込完了として扱い、街の発見(下部)の
    // 「その日の情報を用意しています…」を空の案内へ切り替える(残り続けない)。
    markShopsLoadedForMachinauSuggestion();
    renderStreetDiscoverySection();
  }
}

document.addEventListener(
  "keydown",
  function(event) {
    if (
      event.key ===
      "Escape"
    ) {
      closeShopModal();
    }

    const modal =
      document.getElementById(
        "shopModal"
      );

    if (
      !modal ||
      !modal.classList.contains(
        "visible"
      )
    ) {
      return;
    }

    if (
      event.key ===
      "ArrowLeft"
    ) {
      showPreviousModalSlide();
    }

    if (
      event.key ===
      "ArrowRight"
    ) {
      showNextModalSlide();
    }
  }
);

document.addEventListener(
  "DOMContentLoaded",
  function() {
    hideSampleNotice();

    // TOP復帰時の現在地自動復元 Phase1｜30分以内の保存位置があれば読み込み、
    // 店舗データの読み込み完了後に適用する(loadApprovedSubmissions()より前に
    // 読む。セッションキャッシュ時は同期的に読み込みが完了するため)。
    pendingRestoredUserLocation =
      readSavedUserLocation();

    loadApprovedSubmissions();

    startExpiryDisplayRefreshTimer();

    initializeMachinauLanguageSwitcher();

    initializeMapLazyLoadObserver();

    loadDynamicColumnEntries();

    initializeAiConciergeChat();

    initializeAwarenessNoticesInteractions();

    initializeAreaInfoInteractions();

    initializeRegionTodayInfoInteractions();
  }
);


// マチナウ読み物投稿機能(Phase1)｜admin-column.html経由でFirestoreへ
// 公開されたマチナウ読み物のカードを、TOPの「マチナウ読みもの」へ動的に
// 表示する(取得に失敗してもcatchのみで他の表示には影響させない)。
// 新しい読み物を追加するたびにindex.htmlを編集する必要をなくすための対応。
// Ver1.8 Phase2(地域連動基盤)｜TOPの表示総数を3件程度に抑える指示のため、
// 動的カードはこの件数までに切り詰める。
const TOP_DYNAMIC_COLUMN_ENTRY_MAX_COUNT =
  3;

// 多言語化 最終Phase(マチナウ読み物)｜loadDynamicColumnEntries()が
// 最後に取得した生データ(日本語原文)を覚えておく。言語切替のたびに
// Firestore再取得しない(renderDynamicColumnEntries()が既存データを
// 現在言語で再描画するだけにするため)。
let lastLoadedDynamicColumnArticles =
  [];

// 旅の保存箱 Phase 1b｜読みもの一覧の取得状態("loading"/"loaded"/"failed")。
// 保存箱の「お気に入り読み物」が、一覧の到着前・取得失敗時の案内を出し分けるために使う。
let dynamicColumnArticlesLoadState =
  "loading";

// 多言語化 最終Phase｜columnArticles由来のsummary(title+description)
// 翻訳キャッシュ。{ [slug]: { [language]: {title, description} } }の形。
let columnArticleSummaryTranslationsCache =
  {};

// 2026-12-22 外部レビュー指摘｜読み物カードも店カードと同じく、訳の取得待ちの
// 間は日本語原文を出さずLoading表示にする。取得に失敗した記事は原文に戻す
// (Loadingのまま止まらないように)。
const columnEntryTranslationFailedKeys =
  new Set();

// TOPカード・記事詳細ページの言語伝達方式(本部指示)：現在言語がSource
// 言語(ja)ならクエリパラメータ無し、それ以外は?lang={language}を付ける。
// REGION_TODAY_INFO_SUPPORTED_LANGUAGESと同じ言語コードをそのまま使う
// (en専用のif分岐を増やさない、サーバー側buildColumnArticleUrlForLanguage()
// と同じ考え方)。
function buildColumnArticleUrlForLanguage(
  slug,
  language
) {
  const basePath =
    "column/" +
    encodeURIComponent(
      slug
    ) +
    ".html";

  if (language === MACHINAU_DEFAULT_LANGUAGE) {
    return basePath;
  }

  return (
    basePath +
    "?lang=" +
    encodeURIComponent(
      language
    )
  );
}

// viewerLocation(country/prefecture/city、いずれも省略可)を渡すと、
// resolveLocationHierarchyFromCoordinates()(このファイル内、既存の
// userAreaName等とは独立)で取得した現在地に関連する読み物を優先表示する。
// 省略時(GPS未取得時等)は単純な新着順にフォールバックする
// (現在地が取得できない場合でも壊れないように)。
// TOP復帰時の現在地自動復元 Phase1｜初期表示時(現在地なし)と現在地の復元時
// (現在地あり)の取得がほぼ同時に走るため、後から開始した取得の結果だけを
// 表示に使う(先に開始した取得の応答が遅れて届いても上書きしない)。
let latestDynamicColumnEntriesRequestId =
  0;

// TOP・街ページ統合改善｜読み物のカードの公開日。サーバーの publishedDate(publishedAt＝初回公開日、記事ページの
// 「公開日」・読み物一覧のカードと同じ日付)だけを使う。無い・形が違う時は日付を出さない(保存・更新の日時で補わない)。
function buildColumnEntryPublishedDateHtml(
  publishedDate,
  language
) {
  const match =
    typeof publishedDate === "string"
      ? publishedDate.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日$/)
      : null;

  if (!match) {
    return "";
  }

  const isoDate =
    match[1] + "-" + match[2].padStart(2, "0") + "-" + match[3].padStart(2, "0");

  let dateText =
    publishedDate;

  if (language !== MACHINAU_DEFAULT_LANGUAGE) {
    try {
      dateText =
        new Intl.DateTimeFormat(
          language === "zh-TW" ? "zh-TW" : language === "ko" ? "ko-KR" : "en-US",
          {
            timeZone: "UTC",
            year: "numeric",
            month: "short",
            day: "numeric"
          }
        ).format(new Date(isoDate + "T00:00:00Z"));
    } catch (error) {
      dateText =
        publishedDate;
    }
  }

  return (
    '<p class="column-entry-date">' +
    escapeHtml(
      getMachinauTranslation(
        "column_entry_published_label",
        language
      )
    ) +
    ' <time datetime="' +
    isoDate +
    '">' +
    escapeHtml(dateText) +
    "</time></p>"
  );
}

async function loadDynamicColumnEntries(
  viewerLocation
) {
  const columnEntryCardList =
    document.getElementById(
      "columnEntryCardList"
    );

  if (!columnEntryCardList) {
    return;
  }

  latestDynamicColumnEntriesRequestId += 1;

  const requestId =
    latestDynamicColumnEntriesRequestId;

  try {
    const searchParams =
      new URLSearchParams(
        {
          mode: "publicListPublishedColumns"
        }
      );

    // 読みもの管理画面改善(2026-10-07)｜読みものは地域を持たない編集
    // コンテンツになったため、TOPでは閲覧者の現在地(viewerLocation)による
    // 地域優先の並べ替えを依頼せず、公開日時(publishedAt)の新しい順だけで
    // 表示する。地域を指定しない新しい記事が、地域付きの既存記事より常に
    // 下に回ってTOPに出なくなるのを防ぐため。viewerLocationは呼び出し元
    // との互換のため引数として受け取るだけで使わない。
    const response =
      await fetch(
        "/api/moderate-submission?" +
          searchParams.toString()
      );

    const responseData =
      await response.json();

    if (
      !response.ok ||
      !responseData ||
      responseData.success !== true ||
      !Array.isArray(
        responseData.articles
      )
    ) {
      markDynamicColumnArticlesLoadFailed(
        requestId
      );
      return;
    }

    if (requestId !== latestDynamicColumnEntriesRequestId) {
      return;
    }

    lastLoadedDynamicColumnArticles =
      responseData.articles;

    dynamicColumnArticlesLoadState =
      "loaded";

    // 保存箱の「お気に入り読み物」もrenderDynamicColumnEntries()の末尾で描き直す。
    renderDynamicColumnEntries();
  } catch (error) {
    console.error(
      "マチナウ読み物の動的一覧取得に失敗しました(既存の表示には影響しません)：",
      error
    );

    markDynamicColumnArticlesLoadFailed(
      requestId
    );
  }
}

// 旅の保存箱 Phase 1b｜最新の取得が失敗し、まだ一度も一覧を受け取っていない時だけ
// 「取得失敗」にする(先に取得済みの一覧があれば、それを使い続ける)。
function markDynamicColumnArticlesLoadFailed(
  requestId
) {
  if (
    requestId !== latestDynamicColumnEntriesRequestId ||
    dynamicColumnArticlesLoadState === "loaded"
  ) {
    return;
  }

  dynamicColumnArticlesLoadState =
    "failed";

  renderSavedArticleList();
}

// 多言語化 最終Phase｜lastLoadedDynamicColumnArticles(取得済みの日本語
// 原文配列)から、現在言語に応じてカードを再描画する。新しいFirestore
// 取得は行わない(loadDynamicColumnEntries()が既に取得済みのデータを
// 使うだけ)。言語切替時にswitchMachinauLanguage()から直接呼ばれる。
function renderDynamicColumnEntries() {
  const columnEntryCardList =
    document.getElementById(
      "columnEntryCardList"
    );

  if (!columnEntryCardList) {
    return;
  }

  // 呼び出しのたびに動的カードを作り直す(GPS取得前のfallback表示を
  // GPS成功後の現在地優先表示へ置き換える、または言語切替時の再描画に
  // 対応するため)。
  columnEntryCardList
    .querySelectorAll(
      "[data-column-entry-dynamic]"
    )
    .forEach(
      function(existingCard) {
        existingCard.remove();
      }
    );

  const currentLanguage =
    getCurrentMachinauLanguage();

  const visibleSlugs =
    [];

  lastLoadedDynamicColumnArticles
    .slice(
      0,
      TOP_DYNAMIC_COLUMN_ENTRY_MAX_COUNT
    )
    .forEach(
      function(article) {
        const slug =
          typeof article.slug === "string"
            ? article.slug
            : "";

        if (slug === "") {
          return;
        }

        visibleSlugs.push(
          slug
        );

        // 多言語化 最終Phase｜翻訳キャッシュ(columnArticleSummaryTranslations
        // Cache)があればそれを表示する。無ければ取得待ちの間はLoading表示にし、
        // 日本語原文は出さない(2026-12-22 外部レビュー指摘、店カードと同じ)。
        // 翻訳の取得はrefreshColumnEntryTranslationsIfNeeded()が別途行う。
        const cachedTranslationsForArticle =
          columnArticleSummaryTranslationsCache[slug];

        const cachedTranslation =
          cachedTranslationsForArticle &&
          cachedTranslationsForArticle[currentLanguage];

        const hasCachedTranslation =
          cachedTranslation &&
          typeof cachedTranslation.title === "string" &&
          cachedTranslation.title !== "" &&
          typeof cachedTranslation.description === "string" &&
          cachedTranslation.description !== "";

        const columnTranslationPending =
          currentLanguage !== MACHINAU_DEFAULT_LANGUAGE &&
          !hasCachedTranslation &&
          !columnEntryTranslationFailedKeys.has(
            currentLanguage + ":" + slug
          );

        const displayTitle =
          columnTranslationPending
            ? getMachinauTranslation(
                "shop_description_loading",
                currentLanguage
              )
            : hasCachedTranslation &&
                currentLanguage !== MACHINAU_DEFAULT_LANGUAGE
              ? cachedTranslation.title
              : article.title;

        const displayDescription =
          columnTranslationPending
            ? ""
            : hasCachedTranslation &&
                currentLanguage !== MACHINAU_DEFAULT_LANGUAGE
              ? cachedTranslation.description
              : article.description;

        const cardElement =
          document.createElement(
            "div"
          );

        cardElement.className =
          "region-recommendation-card";

        cardElement.setAttribute(
          "data-column-entry-dynamic",
          "true"
        );

        // 旅の保存箱 Phase 1b｜♡はタイトルの横の独立したボタン(記事へのリンクの外)に置き、
        // 押しても記事へ移動せず、GA4のcolumn_entry_clickも送らない。
        // トップページ改修(モカ案ブレンド)｜公開APIが返す imageUrl をカード上部に描く
        // (従来はTOPカードだけ画像を描いていなかった)。無い記事は従来どおり文字だけ。
        const columnImageUrl =
          typeof article.imageUrl === "string"
            ? getSafeImageUrl(article.imageUrl)
            : "";

        const columnImageHtml =
          columnImageUrl !== ""
            ? '<div class="column-entry-card-image"><img src="' +
              escapeHtml(
                buildOptimizedImageUrl(
                  columnImageUrl,
                  { width: OPTIMIZED_IMAGE_WIDTH_CARD }
                )
              ) +
              '" alt="" loading="lazy" onerror="handleBrokenImage(this)"></div>'
            : "";

        cardElement.innerHTML = `
          ${columnImageHtml}
          <div class="region-recommendation-card-body">
            <div class="column-entry-card-header">
              <p class="region-recommendation-card-title">
                ${escapeHtml(
                  displayTitle
                )}
              </p>
              ${buildColumnSaveButtonHtml(
                slug,
                currentLanguage
              )}
            </div>
            <p class="region-recommendation-card-content">
              ${escapeHtml(
                displayDescription
              )}
            </p>
            ${buildColumnEntryPublishedDateHtml(
              article.publishedDate,
              currentLanguage
            )}
            <a
              class="region-recommendation-card-link"
              href="${escapeHtml(
                buildColumnArticleUrlForLanguage(
                  slug,
                  currentLanguage
                )
              )}"
              onclick="if (typeof gtag === 'function' && (location.hostname === 'machinau.jp' || location.hostname === 'imamiru-web.vercel.app')) { gtag('event', 'column_entry_click', { article_slug: '${slug}' }); }"
            >${escapeHtml(
              getMachinauTranslation(
                "column_entry_read_more_link",
                currentLanguage
              )
            )}</a>
          </div>
        `;

        columnEntryCardList.appendChild(
          cardElement
        );
      }
    );

  // 旅の保存箱 Phase 1b｜一覧の到着・言語切替・TOPカードの翻訳到着のたびに、
  // 保存箱の「お気に入り読み物」も取得済みデータだけで描き直す(通信なし)。
  renderSavedArticleList();

  // 多言語化 最終Phase｜日本語以外が選択されている場合だけ、今回描画した
  // カードのうち未翻訳のものをまとめて取得する(既に翻訳済み・取得中の
  // ものは内部でスキップされ、重複実行しない)。
  refreshColumnEntryTranslationsIfNeeded(
    visibleSlugs
  );

  // 読み物一覧の「右にまだある」印を、描画後の幅で付け直す。
  updateColumnScrollHint();

  requestAnimationFrame(
    function() {
      updateColumnScrollHint();
    }
  );
}

// ============================================================
// 旅の保存箱 Phase 1b｜マチナウ読みものの記事保存
// ============================================================
// 保存は端末のブラウザ内(localStorage "machinauSavedItems")だけで行い、新しいAPI・
// Firestore読み書き・AI翻訳は呼ばない。表示はloadDynamicColumnEntries()が取得済みの
// 公開記事一覧(lastLoadedDynamicColumnArticles)と照らし合わせるだけで、非公開になった
// 記事は一覧に無いため表示しない(保存IDは残し、再公開されれば元に戻る)。
// 店舗のお気に入り(machinauFavoriteShopIds)とは別のキーで、互いに読み書きしない。
// 保存形式・読み書き・退避・保存/解除の切り替えは、読みもの全文ページと共通の
// saved-items.js(MachinauSavedItems)が持つ。ここは画面の描き方だけを持つ。

// saved-items.js(index.htmlでapp.jsより先に読み込む)。読み込めなかった時はnullで、
// 保存箱の読みものは空・♡は「保存を変更できませんでした」の案内になる(他の機能には影響させない)。
function getMachinauSavedItemsStore() {
  return window.MachinauSavedItems || null;
}

function getSavedColumnArticleItems() {
  const store =
    getMachinauSavedItemsStore();

  return store
    ? store.getItemsOfType(store.TYPE_COLUMN)
    : [];
}

function getSavedColumnArticleSlugSet() {
  const store =
    getMachinauSavedItemsStore();

  return store
    ? store.getIdSetOfType(store.TYPE_COLUMN)
    : new Set();
}

function findLoadedColumnArticleBySlug(
  slug
) {
  return (
    lastLoadedDynamicColumnArticles.find(function(article) {
      return article && article.slug === slug;
    }) || null
  );
}

// 翻訳キャッシュ(TOPカード用に取得済みのもの)があれば使い、無ければ原文を返す。
// 保存箱の表示のためだけに翻訳を取得することはしない。
function getColumnArticleDisplayTitle(
  article,
  language
) {
  const cachedTranslationsForArticle =
    columnArticleSummaryTranslationsCache[article.slug];

  const cachedTranslation =
    cachedTranslationsForArticle &&
    cachedTranslationsForArticle[language];

  if (
    language !== MACHINAU_DEFAULT_LANGUAGE &&
    cachedTranslation &&
    typeof cachedTranslation.title === "string" &&
    cachedTranslation.title !== ""
  ) {
    return cachedTranslation.title;
  }

  return typeof article.title === "string"
    ? article.title
    : "";
}

function buildColumnSaveButtonHtml(
  slug,
  language
) {
  const isSaved =
    getSavedColumnArticleSlugSet().has(slug);

  return `
    <button
      class="column-save-button${isSaved ? " active" : ""}"
      type="button"
      data-column-save-slug="${escapeHtml(slug)}"
      aria-pressed="${isSaved ? "true" : "false"}"
      aria-label="${escapeHtml(
        getMachinauTranslation(
          isSaved
            ? "column_unsave_aria_label"
            : "column_save_aria_label",
          language
        )
      )}"
      onclick="toggleSavedColumnArticleFromButton(this)"
    >${isSaved ? "♥" : "♡"}</button>
  `;
}

// TOPカードの♡の見た目だけを今の保存状態へ合わせる(カードは作り直さない)。
function updateColumnSaveButtons() {
  const savedSlugs =
    getSavedColumnArticleSlugSet();

  const language =
    getCurrentMachinauLanguage();

  document
    .querySelectorAll(
      "[data-column-save-slug]"
    )
    .forEach(function(button) {
      const isSaved =
        savedSlugs.has(
          button.getAttribute(
            "data-column-save-slug"
          )
        );

      button.classList.toggle(
        "active",
        isSaved
      );
      button.setAttribute(
        "aria-pressed",
        isSaved ? "true" : "false"
      );
      button.setAttribute(
        "aria-label",
        getMachinauTranslation(
          isSaved
            ? "column_unsave_aria_label"
            : "column_save_aria_label",
          language
        )
      );
      button.textContent =
        isSaved ? "♥" : "♡";
    });
}

let savedItemsNoticeTimer =
  null;

// 保存できなかった時・上限の時だけ、押した場所の近く(TOPの読みもの／保存箱)に案内を出す。
function showSavedItemsNotice(
  translationKey
) {
  const message =
    getMachinauTranslation(
      translationKey,
      getCurrentMachinauLanguage()
    ).replace(
      "{MAX}",
      String(
        getMachinauSavedItemsStore()
          ? getMachinauSavedItemsStore().MAX_PER_TYPE
          : ""
      )
    );

  ["columnSaveNotice", "savedArticleNotice"].forEach(function(elementId) {
    const noticeElement =
      document.getElementById(elementId);

    if (noticeElement) {
      noticeElement.textContent = message;
      noticeElement.hidden = false;
    }
  });

  if (savedItemsNoticeTimer) {
    clearTimeout(savedItemsNoticeTimer);
  }

  savedItemsNoticeTimer =
    setTimeout(function() {
      ["columnSaveNotice", "savedArticleNotice"].forEach(function(elementId) {
        const noticeElement =
          document.getElementById(elementId);

        if (noticeElement) {
          noticeElement.hidden = true;
          noticeElement.textContent = "";
        }
      });
    }, 6000);
}

function toggleSavedColumnArticleFromButton(
  button
) {
  const slug =
    button &&
    button.getAttribute(
      "data-column-save-slug"
    ) ||
    button &&
    button.getAttribute(
      "data-saved-article-slug"
    ) ||
    "";

  if (slug !== "") {
    toggleSavedColumnArticle(slug);
  }
}

// 保存していなければ保存、保存済みなら解除する。保存に失敗した時は表示を変えずに案内する。
function toggleSavedColumnArticle(
  slug
) {
  const store =
    getMachinauSavedItemsStore();

  const article =
    findLoadedColumnArticleBySlug(slug);

  const result =
    store
      ? store.toggle(
          store.TYPE_COLUMN,
          slug,
          article && typeof article.title === "string"
            ? article.title
            : ""
        )
      : { ok: false, reason: "failed" };

  if (!result.ok) {
    showSavedItemsNotice(
      result.reason === "limit"
        ? "saved_items_limit_reached"
        : "saved_items_save_failed"
    );
    return false;
  }

  updateColumnSaveButtons();
  renderSavedArticleList();
  return true;
}

// 読みもの全文ページで保存・解除してからブラウザの「戻る」でTOPへ戻った時(ページが
// キャッシュから復元される)や、別のタブで保存が変わった時に、TOPの♡と保存箱の
// 「お気に入り読み物」を今の保存状態で描き直す(端末内の保存を読むだけで、通信なし)。
function refreshSavedColumnArticleViews() {
  updateColumnSaveButtons();
  renderSavedArticleList();
}

window.addEventListener(
  "pageshow",
  function(event) {
    if (event.persisted) {
      refreshSavedColumnArticleViews();
    }
  }
);

window.addEventListener(
  "storage",
  function(event) {
    const store =
      getMachinauSavedItemsStore();

    if (
      event.key === null ||
      (store && event.key === store.STORAGE_KEY)
    ) {
      refreshSavedColumnArticleViews();
    }
  }
);

// 保存箱の「お気に入り読み物」。保存の新しい順に、今公開中の記事だけを表示する。
function renderSavedArticleList() {
  const savedArticleList =
    document.getElementById(
      "savedArticleList"
    );

  if (!savedArticleList) {
    return;
  }

  const language =
    getCurrentMachinauLanguage();

  const savedItems =
    getSavedColumnArticleItems()
      .slice()
      .sort(function(firstItem, secondItem) {
        return (
          (Number(secondItem.savedAt) || 0) -
          (Number(firstItem.savedAt) || 0)
        );
      });

  const buildMessageHtml =
    function(translationKey) {
      return (
        "<p>" +
        escapeHtml(
          getMachinauTranslation(
            translationKey,
            language
          )
        ) +
        "</p>"
      );
    };

  if (savedItems.length === 0) {
    savedArticleList.innerHTML =
      buildMessageHtml("travel_box_articles_empty");
    return;
  }

  if (dynamicColumnArticlesLoadState === "loading") {
    savedArticleList.innerHTML =
      buildMessageHtml("travel_box_articles_loading");
    return;
  }

  if (dynamicColumnArticlesLoadState === "failed") {
    savedArticleList.innerHTML =
      buildMessageHtml("travel_box_articles_load_failed");
    return;
  }

  const visibleArticles =
    savedItems
      .map(function(item) {
        return findLoadedColumnArticleBySlug(item.id);
      })
      .filter(function(article) {
        return article !== null;
      });

  if (visibleArticles.length === 0) {
    savedArticleList.innerHTML =
      buildMessageHtml("travel_box_articles_empty");
    return;
  }

  savedArticleList.innerHTML =
    visibleArticles
      .map(function(article) {
        const articleUrl =
          buildColumnArticleUrlForLanguage(
            article.slug,
            language
          );

        const displayTitle =
          getColumnArticleDisplayTitle(
            article,
            language
          );

        const visualHtml =
          typeof article.imageUrl === "string" &&
          article.imageUrl !== ""
            ? `<img
                src="${escapeHtml(
                  buildOptimizedImageUrl(
                    article.imageUrl,
                    { width: OPTIMIZED_IMAGE_WIDTH_FAVORITE_LIST }
                  )
                )}"
                alt=""
                loading="lazy"
                onerror="handleBrokenImage(this)"
              >`
            : `<span class="shop-emoji">📖</span>`;

        return `
          <div class="favorite-list-item saved-article-item">
            <a
              class="saved-article-visual"
              href="${escapeHtml(articleUrl)}"
              tabindex="-1"
              aria-hidden="true"
            >${visualHtml}</a>
            <strong>${escapeHtml(displayTitle)}</strong>
            <div class="shop-actions">
              <a
                class="shop-button detail-button saved-article-read-link"
                href="${escapeHtml(articleUrl)}"
              >${escapeHtml(
                getMachinauTranslation(
                  "column_entry_read_more_link",
                  language
                )
              )}</a>
              <button
                class="shop-button map-button"
                type="button"
                data-saved-article-slug="${escapeHtml(article.slug)}"
                onclick="toggleSavedColumnArticleFromButton(this)"
              >${escapeHtml(
                getMachinauTranslation(
                  "saved_article_remove_button",
                  language
                )
              )}</button>
            </div>
          </div>
        `;
      })
      .join("");
}

// 多言語化 最終Phase｜表示中の読み物カードの未翻訳summaryだけをまとめて
// 取得する(Phase B/Dと同じ「表示分だけbatch」方式)。
let columnEntrySummaryTranslationFetchInFlightKey =
  null;

function refreshColumnEntryTranslationsIfNeeded(
  visibleSlugs
) {
  const language =
    getCurrentMachinauLanguage();

  if (language === MACHINAU_DEFAULT_LANGUAGE) {
    return;
  }

  const slugsNeedingTranslation =
    visibleSlugs.filter(
      function(slug) {
        const cachedTranslationsForArticle =
          columnArticleSummaryTranslationsCache[slug];

        return (
          !(
            cachedTranslationsForArticle &&
            cachedTranslationsForArticle[language]
          ) &&
          !columnEntryTranslationFailedKeys.has(
            language + ":" + slug
          )
        );
      }
    );

  if (slugsNeedingTranslation.length === 0) {
    return;
  }

  const fetchKey =
    language +
    ":" +
    slugsNeedingTranslation
      .slice()
      .sort()
      .join(",");

  if (
    columnEntrySummaryTranslationFetchInFlightKey ===
    fetchKey
  ) {
    return;
  }

  columnEntrySummaryTranslationFetchInFlightKey =
    fetchKey;

  fetchColumnArticleSummaryTranslations(
    slugsNeedingTranslation,
    language
  )
    .then(
      function(translationsBySlug) {
        columnEntrySummaryTranslationFetchInFlightKey =
          null;

        if (!translationsBySlug) {
          slugsNeedingTranslation.forEach(
            function(slug) {
              columnEntryTranslationFailedKeys.add(
                language + ":" + slug
              );
            }
          );

          if (getCurrentMachinauLanguage() === language) {
            renderDynamicColumnEntries();
          }

          return;
        }

        let didUpdateAnyArticle =
          false;

        Object.keys(
          translationsBySlug
        ).forEach(
          function(slug) {
            const translation =
              translationsBySlug[slug];

            if (
              !translation ||
              typeof translation.title !== "string" ||
              typeof translation.description !== "string"
            ) {
              return;
            }

            if (!columnArticleSummaryTranslationsCache[slug]) {
              columnArticleSummaryTranslationsCache[slug] =
                {};
            }

            columnArticleSummaryTranslationsCache[slug][language] =
              translation;

            didUpdateAnyArticle =
              true;
          }
        );

        // 訳が返らなかった記事はLoadingのままにせず原文表示に戻す。
        const slugsWithoutTranslation =
          slugsNeedingTranslation.filter(
            function(slug) {
              const cached =
                columnArticleSummaryTranslationsCache[slug];

              return !(cached && cached[language]);
            }
          );

        slugsWithoutTranslation.forEach(
          function(slug) {
            columnEntryTranslationFailedKeys.add(
              language + ":" + slug
            );
          }
        );

        if (
          didUpdateAnyArticle ||
          slugsWithoutTranslation.length > 0
        ) {
          // Phase B/Dの店舗カード・地域のおすすめと同じ考え方：再描画時に
          // renderDynamicColumnEntries()が末尾で再度この関数を呼ぶが、
          // 取得済みの記事は既にキャッシュを持つため対象から外れ、
          // 無限ループにはならない。
          renderDynamicColumnEntries();
        }
      }
    )
    .catch(
      function(error) {
        columnEntrySummaryTranslationFetchInFlightKey =
          null;

        slugsNeedingTranslation.forEach(
          function(slug) {
            columnEntryTranslationFailedKeys.add(
              language + ":" + slug
            );
          }
        );

        if (getCurrentMachinauLanguage() === language) {
          renderDynamicColumnEntries();
        }
      }
    );
}

async function fetchColumnArticleSummaryTranslations(
  slugs,
  language
) {
  const idToken =
    await getAnonymousIdTokenForLocationCollection();

  const response =
    await fetch(
      "/api/moderate-submission",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + idToken
        },

        body: JSON.stringify({
          mode: "columnArticleTranslationGet",
          firestoreIds: slugs,
          language: language
        })
      }
    );

  let responseData =
    null;

  try {
    responseData =
      await response.json();
  } catch (jsonError) {
    return null;
  }

  if (
    !response.ok ||
    !responseData ||
    responseData.success !== true ||
    !responseData.translations ||
    typeof responseData.translations !== "object"
  ) {
    return null;
  }

  return responseData.translations;
}

// ---- Ver1.7｜Google Maps遅延ロード ----
// ページを開いただけではGoogle Maps JavaScript APIを読み込まず、地図セクションが
// 画面に近づいた時、またはGPS/トイレ検索操作時にだけ初回読み込みする。
// initGoogleMap()本体・updateShopMarkers()・showCurrentLocationMarker()・
// showShopInfoWindow()・getLocation()には一切触れない。

// language=ja&region=JP固定：Geocoderの住所要素(都道府県・市区町村名)を
// ブラウザ言語によらず日本語で受け取るため。指定が無いと英語ブラウザでは
// 「Okinawa」「Onna」のように返り、日本語名との完全一致で地域解決する
// 街の掲示板が開けなくなる(2026-12-21 外部レビュー指摘)。地域名は
// サーバー側の地域台帳のキーにもなるため、言語で表記が割れるのも防ぐ。
const GOOGLE_MAPS_SCRIPT_URL =
  "https://maps.googleapis.com/maps/api/js?key=AIzaSyC7LLuNBYIXKT1YcrIaiuwyFssKQyMMjkU&libraries=places&language=ja&region=JP";

let googleMapsLoadPromise = null;

// 1回だけ読み込む(既に読み込み中/読み込み済みなら同じPromiseを返す＝二重ロード防止)。
// 失敗時も例外を投げず必ずresolveする(onclick属性から await せず呼んでも
// 未処理のPromise拒否でconsoleエラーにならないようにするため)。失敗時は
// googleMapsLoadPromiseをリセットし、次回呼び出しで再試行できるようにする。
function ensureGoogleMapsLoaded() {
  if (googleMapsLoadPromise) {
    return googleMapsLoadPromise;
  }

  if (
    typeof google !== "undefined" &&
    google.maps &&
    google.maps.Map
  ) {
    googleMapsLoadPromise = Promise.resolve(true);
    return googleMapsLoadPromise;
  }

  googleMapsLoadPromise = new Promise(function (resolve) {
    window.__machinauHandleGoogleMapsLoaded = function () {
      try {
        initGoogleMap();

        // GPS取得がGoogle Maps読み込み完了より先に成功していた場合、
        // 現在地マーカーを後追いで表示する(getLocation()本体は変更しない、
        // showCurrentLocationMarker()本体も無変更のまま呼び出すだけ)。
        if (
          userLatitude !== null &&
          userLongitude !== null
        ) {
          showCurrentLocationMarker(
            userLatitude,
            userLongitude
          );
        }
      } catch (error) {
        console.error(
          "Google Mapsの初期化に失敗しました：",
          error
        );
      }

      resolve(true);
    };

    const script = document.createElement("script");

    script.src =
      GOOGLE_MAPS_SCRIPT_URL +
      "&callback=__machinauHandleGoogleMapsLoaded";

    script.async = true;
    script.defer = true;

    script.onerror = function () {
      console.error(
        "Google Maps JavaScript APIの読み込みに失敗しました。"
      );

      googleMapsLoadPromise = null;
      resolve(false);
    };

    document.head.appendChild(script);
  });

  return googleMapsLoadPromise;
}

// 地図セクションがビューポート付近(300px手前)へ近づいたら自動的に読み込む。
// IntersectionObserverが無い古いブラウザでは、フォールバックとして
// ページ読み込みから少し待ってから読み込む(常時即ロードよりは遅延させる)。
function initializeMapLazyLoadObserver() {
  const mapSectionElement =
    document.querySelector(".map-section");

  if (!mapSectionElement) {
    return;
  }

  if (typeof IntersectionObserver === "undefined") {
    window.setTimeout(
      ensureGoogleMapsLoaded,
      2000
    );

    return;
  }

  const observer = new IntersectionObserver(
    function (entries) {
      const isNearViewport =
        entries.some(function (entry) {
          return entry.isIntersecting;
        });

      if (isNearViewport) {
        ensureGoogleMapsLoaded();
        observer.disconnect();
      }
    },
    {
      rootMargin: "300px 0px"
    }
  );

  observer.observe(mapSectionElement);
}

// Googleマップを表示する
function initGoogleMap() {
  const mapElement = document.getElementById("google-map");

  if (!mapElement) {
    return;
  }

  const nahaStation = {
    lat: 26.2124,
    lng: 127.6792
  };

  googleMapInstance = new google.maps.Map(mapElement, {
    center: nahaStation,
    zoom: 13,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: true
  });

  new google.maps.Marker({
    position: nahaStation,
    map: googleMapInstance,
    title: "マチナウ"
  });

  shopInfoWindow =
    new google.maps.InfoWindow();

  updateShopMarkers();
}

window.initGoogleMap = initGoogleMap;


function clearShopMarkers() {
  shopMarkers.forEach(
    function(marker) {
      marker.setMap(null);
    }
  );

  shopMarkers = [];
}


function showShopInfoWindow(
  shop,
  marker
) {
  if (
    !googleMapInstance ||
    !shopInfoWindow
  ) {
    return;
  }

  const infoWindowHtml = `
    <div style="min-width:180px; max-width:220px;">
      <strong style="display:block; margin-bottom:4px;">
        ${escapeHtml(shop.name)}
      </strong>
      <p style="margin:0 0 8px; font-size:13px; color:#444;">
        ${escapeHtml(
          // Phase 2D STEP 4C-1｜正式店舗には無料掲載の見出し(title)が無いため「店舗が管理」を出す。
          shop.listingType === STORE_PROFILE_LIST_LISTING_TYPE
            ? getMachinauTranslation("shop_store_managed_badge", getCurrentMachinauLanguage())
            : shop.title
        )}
      </p>
      <button
        type="button"
        onclick="openShopModal('${escapeHtml(shop.firestoreId)}', 'map')"
        style="
          width:100%;
          padding:6px 10px;
          border:none;
          border-radius:6px;
          background:#0788c9;
          color:#fff;
          font-weight:700;
          cursor:pointer;
        "
      >
        ${getMachinauTranslation(
          "shop_detail_button",
          getCurrentMachinauLanguage()
        )}
      </button>
    </div>
  `;

  shopInfoWindow.setContent(
    infoWindowHtml
  );

  shopInfoWindow.open(
    googleMapInstance,
    marker
  );
}


function updateShopMarkers() {
  try {
    if (!googleMapInstance) {
      return;
    }

    // Phase 2D STEP 4C-1｜getVisibleShops()の意味は変えず、地図のピンを作るここでだけ
    // 正式店舗を合流させ、正式店舗へ引き継がれた無料掲載のピンを外す。
    const visibleShops =
      mergeStoreProfilesIntoMapShops(
        getVisibleShops()
      );

    clearShopMarkers();

    visibleShops.forEach(
      function(shop) {
        if (
          !Number.isFinite(
            shop.latitude
          ) ||
          !Number.isFinite(
            shop.longitude
          )
        ) {
          return;
        }

        const marker =
          new google.maps.Marker({
            position: {
              lat: shop.latitude,
              lng: shop.longitude
            },

            map: googleMapInstance,
            title: shop.name
          });

        marker.addListener(
          "click",
          function() {
            showShopInfoWindow(
              shop,
              marker
            );
          }
        );

        shopMarkers.push(
          marker
        );
      }
    );
  } catch (error) {
    console.error(
      "地図ピンの表示に失敗しました：",
      error
    );
  }
}


function showCurrentLocationMarker(
  latitude,
  longitude
) {
  try {
    if (!googleMapInstance) {
      return;
    }

    const position = {
      lat: latitude,
      lng: longitude
    };

    if (currentLocationMarker) {
      currentLocationMarker.setPosition(
        position
      );
    } else {
      currentLocationMarker =
        new google.maps.Marker({
          position: position,
          map: googleMapInstance,
          title: getMachinauTranslation(
            "current_location_marker_title",
            getCurrentMachinauLanguage()
          ),

          icon: {
            path:
              google.maps.SymbolPath
                .CIRCLE,

            scale: 8,
            fillColor: "#0788c9",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2
          }
        });
    }

    googleMapInstance.setCenter(
      position
    );
  } catch (error) {
    console.error(
      "現在地マーカーの表示に失敗しました：",
      error
    );
  }
}


function clearToiletMarkers() {
  toiletMarkers.forEach(
    function(marker) {
      marker.setMap(null);
    }
  );

  toiletMarkers = [];
}


function showToiletInfoWindow(
  toiletName,
  toiletDistanceKm,
  toiletMapUrl,
  marker
) {
  if (
    !googleMapInstance ||
    !shopInfoWindow
  ) {
    return;
  }

  const infoWindowHtml = `
    <div style="min-width:180px; max-width:220px;">
      <strong style="display:block; margin-bottom:4px;">
        🚻 ${escapeHtml(toiletName)}
      </strong>
      <p style="margin:0 0 8px; font-size:13px; color:#444;">
        ${getMachinauTranslation(
          "toilet_distance_from_current_location_prefix",
          getCurrentMachinauLanguage()
        )}${escapeHtml(formatDistance(toiletDistanceKm))}
      </p>
      ${
        toiletMapUrl
          ? `
            <a
              href="${escapeHtml(toiletMapUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              style="
                display:block;
                text-align:center;
                padding:6px 10px;
                border-radius:6px;
                background:#0788c9;
                color:#fff;
                font-weight:700;
                text-decoration:none;
              "
            >
              ${getMachinauTranslation(
                "toilet_open_in_google_maps",
                getCurrentMachinauLanguage()
              )}
            </a>
          `
          : ""
      }
    </div>
  `;

  shopInfoWindow.setContent(
    infoWindowHtml
  );

  shopInfoWindow.open(
    googleMapInstance,
    marker
  );
}


// 検索結果(Placeの配列)から距離を計算してソートし、
// トイレ専用マーカーとして地図へ描画する。
// 店舗マーカー(shopMarkers)・現在地マーカーには一切触れない。
function renderToiletMarkers(
  toiletPlaces
) {
  const toiletMessage =
    document.getElementById(
      "toiletSearchMessage"
    );

  if (!googleMapInstance) {
    return;
  }

  clearToiletMarkers();

  if (toiletPlaces.length === 0) {
    if (toiletMessage) {
      toiletMessage.textContent =
        getMachinauTranslation(
          "toilet_not_found",
          getCurrentMachinauLanguage()
        );

      toiletMessage.style.display =
        "block";
    }

    return;
  }

  const toiletsWithDistance =
    toiletPlaces
      .filter(
        function(place) {
          return !!place.location;
        }
      )
      .map(
        function(place) {
          const placeLatitude =
            place.location.lat();

          const placeLongitude =
            place.location.lng();

          return {
            place: place,
            latitude: placeLatitude,
            longitude: placeLongitude,

            distanceKm:
              calculateDistance(
                userLatitude,
                userLongitude,
                placeLatitude,
                placeLongitude
              )
          };
        }
      )
      .sort(
        function(firstToilet, secondToilet) {
          return (
            firstToilet.distanceKm -
            secondToilet.distanceKm
          );
        }
      );

  toiletsWithDistance.forEach(
    function(toiletEntry) {
      const toiletName =
        toiletEntry.place.displayName ||
        getMachinauTranslation(
          "toilet_default_name",
          getCurrentMachinauLanguage()
        );

      const toiletMapUrl =
        toiletEntry.place.googleMapsURI ||
        createGoogleMapUrl(
          toiletEntry.latitude,
          toiletEntry.longitude,
          "",
          toiletName
        );

      const marker =
        new google.maps.Marker({
          position: {
            lat: toiletEntry.latitude,
            lng: toiletEntry.longitude
          },

          map: googleMapInstance,
          title: toiletName,

          label: {
            text: "🚻",
            fontSize: "18px"
          }
        });

      marker.addListener(
        "click",
        function() {
          showToiletInfoWindow(
            toiletName,
            toiletEntry.distanceKm,
            toiletMapUrl,
            marker
          );
        }
      );

      toiletMarkers.push(
        marker
      );
    }
  );

  if (toiletMessage) {
    toiletMessage.textContent =
      getMachinauTranslation(
        "toilet_found_count",
        getCurrentMachinauLanguage()
      ).replace(
        "{N}",
        toiletsWithDistance.length
      );

    toiletMessage.style.display =
      "block";
  }
}


// 「🚻 近くのトイレを探す」ボタンから呼び出される。
// ユーザー操作時のみPlaces API (New)のNearby Searchを実行する(自動検索はしない)。
// 直近3分以内・直近検索地点から300m以内の場合はAPIを再呼び出しせず、
// メモリ上に保持したlastToiletPlacesをそのまま再描画する(連打・料金対策)。
async function searchNearbyToilets() {
  const toiletButton =
    document.getElementById(
      "toiletSearchButton"
    );

  const toiletMessage =
    document.getElementById(
      "toiletSearchMessage"
    );

  if (
    !toiletButton ||
    !toiletMessage
  ) {
    return;
  }

  if (
    !Number.isFinite(userLatitude) ||
    !Number.isFinite(userLongitude)
  ) {
    toiletMessage.textContent =
      getMachinauTranslation(
        "toilet_precondition_location",
        getCurrentMachinauLanguage()
      );

    toiletMessage.style.display =
      "block";

    return;
  }

  // Google Mapsが未読込(地図セクション未到達)の場合はここで初回読み込みを待つ。
  // ensureGoogleMapsLoaded()本体は失敗時も例外を投げず必ずresolveするため、
  // このawait自体が失敗することはない(読み込み失敗時はこの後のgoogle参照で
  // 検知され、既存のcatchブロックで案内される)。
  await ensureGoogleMapsLoaded();

  const nowTimestamp =
    Date.now();

  const isCacheStillValid =
    lastToiletSearchAt > 0 &&
    (nowTimestamp - lastToiletSearchAt) < (3 * 60 * 1000) &&
    Number.isFinite(lastToiletSearchLatitude) &&
    Number.isFinite(lastToiletSearchLongitude) &&
    (
      calculateDistance(
        userLatitude,
        userLongitude,
        lastToiletSearchLatitude,
        lastToiletSearchLongitude
      ) * 1000
    ) < 300;

  if (isCacheStillValid) {
    renderToiletMarkers(
      lastToiletPlaces
    );

    return;
  }

  toiletButton.disabled =
    true;

  toiletMessage.textContent =
    getMachinauTranslation(
      "toilet_searching",
      getCurrentMachinauLanguage()
    );

  toiletMessage.style.display =
    "block";

  try {
    const { Place } =
      await google.maps.importLibrary(
        "places"
      );

    const searchRequest = {
      fields: [
        "displayName",
        "location",
        "googleMapsURI"
      ],

      locationRestriction: {
        center: {
          lat: userLatitude,
          lng: userLongitude
        },

        radius: 1000
      },

      includedTypes: [
        "public_bathroom"
      ],

      maxResultCount: 10
    };

    const { places } =
      await Place.searchNearby(
        searchRequest
      );

    const toiletPlaces =
      Array.isArray(places)
        ? places
        : [];

    lastToiletSearchLatitude =
      userLatitude;

    lastToiletSearchLongitude =
      userLongitude;

    lastToiletSearchAt =
      Date.now();

    lastToiletPlaces =
      toiletPlaces;

    renderToiletMarkers(
      toiletPlaces
    );
  } catch (error) {
    console.error(
      "トイレ検索に失敗しました：",
      error
    );

    toiletMessage.textContent =
      getMachinauTranslation(
        "toilet_search_error",
        getCurrentMachinauLanguage()
      );

    toiletMessage.style.display =
      "block";
  } finally {
    toiletButton.disabled =
      false;
  }
}


// 「地域のおすすめ」(regionRecommendations)の取得結果と、
// 「もっと見る」展開状態を保持する。他のどの機能とも共有しない
// このセクション専用の状態。
let regionRecommendationArticles =
  [];

let isRegionRecommendationExpanded =
  false;

const REGION_RECOMMENDATION_INITIAL_COUNT =
  3;

// 多言語化 Phase D｜直近にrenderRegionRecommendationCards()が実際に
// 描画した記事の一覧(regionRecommendations由来・submissions由来の両方を
// 含む)。表示されていない記事まで一気に翻訳しないため。
let lastRenderedRegionRecommendationArticles =
  [];

// 多言語化 Phase D｜regionRecommendations由来の記事のtitle/content翻訳
// キャッシュ。{ [articleId]: { [language]: {title, content} } }の形。
// submissions由来のtitle/contentはこことは別に、Phase Bと共有する
// shop.translatedTitles/translatedMessagesの方を使う(同じ原文を二重に
// キャッシュしない)。
let regionRecommendationTranslationsCache =
  {};


// 1記事分のカードHTMLを組み立てる。画像が無い場合はimg要素自体を出さず、
// websiteUrlが無い/安全でない場合はリンクを出さない(getSafeWebsiteUrl()を再利用)。
// トップカードの本文だけを短文化するための上限。Firestoreへの保存内容
// (article.content、全文)は一切変更しない。表示だけの切り詰め。
const REGION_RECOMMENDATION_CONTENT_PREVIEW_LENGTH =
  150;


function buildRegionRecommendationCardHtml(
  article
) {
  const imageUrls =
    Array.isArray(article.imageUrls)
      ? article.imageUrls
      : [];

  const firstImageUrl =
    imageUrls.length > 0 &&
    typeof imageUrls[0] === "string"
      ? imageUrls[0]
      : "";

  const safeWebsiteUrl =
    getSafeWebsiteUrl(
      article.websiteUrl
    );

  const regionNameLabelHtml =
    typeof article.regionName === "string" &&
    article.regionName.trim() !== ""
      ? `
        <span class="region-recommendation-card-label">
          ${escapeHtml(formatPlaceNameForCurrentLanguage(article.regionName))}
        </span>
      `
      : "";

  const imageHtml =
    firstImageUrl !== ""
      ? `
        <img
          src="${escapeHtml(
            buildOptimizedImageUrl(
              firstImageUrl,
              { width: OPTIMIZED_IMAGE_WIDTH_REGION_RECOMMENDATION }
            )
          )}"
          alt="${escapeHtml(article.title || "")}"
          loading="lazy"
          onerror="handleBrokenImage(this)"
        >
      `
      : "";

  const linkHtml =
    safeWebsiteUrl !== ""
      ? `
        <a
          class="region-recommendation-card-link"
          href="${escapeHtml(safeWebsiteUrl)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          ${getMachinauTranslation(
            "region_recommendation_link_button",
            getCurrentMachinauLanguage()
          )}
        </a>
      `
      : "";

  const fullContent =
    article.content || "";

  const needsReadMore =
    fullContent.length >
    REGION_RECOMMENDATION_CONTENT_PREVIEW_LENGTH;

  const shortContent =
    needsReadMore
      ? fullContent.slice(
          0,
          REGION_RECOMMENDATION_CONTENT_PREVIEW_LENGTH
        ) + "…"
      : fullContent;

  const readMoreButtonHtml =
    needsReadMore
      ? `
        <button
          type="button"
          class="region-recommendation-read-more-button"
        >
          ${getMachinauTranslation(
            "region_recommendation_read_more_button",
            getCurrentMachinauLanguage()
          )}
        </button>
      `
      : "";

  return `
    <div class="region-recommendation-card">
      ${imageHtml}
      <div class="region-recommendation-card-body">
        ${regionNameLabelHtml}
        <p class="region-recommendation-card-title">
          ${escapeHtml(article.title || "")}
        </p>
        <p class="region-recommendation-card-content region-recommendation-card-content-short">
          ${escapeHtml(shortContent)}
        </p>
        <p
          class="region-recommendation-card-content region-recommendation-card-content-full"
          style="display:none;"
        >
          ${escapeHtml(fullContent)}
        </p>
        ${readMoreButtonHtml}
        ${linkHtml}
      </div>
    </div>
  `;
}


// #regionRecommendationList内の「続きを読む」/「折りたたむ」ボタンを
// イベント委譲で処理する。カードはrenderRegionRecommendationCards()の
// たびに再生成されるため、リスト全体に1回だけ登録すれば、
// 再生成後の新しいボタンにも同じリスナーがそのまま効く。
function handleRegionRecommendationReadMoreClick(
  event
) {
  if (
    !event.target.classList ||
    !event.target.classList.contains(
      "region-recommendation-read-more-button"
    )
  ) {
    return;
  }

  const card =
    event.target.closest(
      ".region-recommendation-card"
    );

  if (!card) {
    return;
  }

  const shortContentElement =
    card.querySelector(
      ".region-recommendation-card-content-short"
    );

  const fullContentElement =
    card.querySelector(
      ".region-recommendation-card-content-full"
    );

  if (
    !shortContentElement ||
    !fullContentElement
  ) {
    return;
  }

  const isCurrentlyExpanded =
    fullContentElement.style.display !==
    "none";

  fullContentElement.style.display =
    isCurrentlyExpanded
      ? "none"
      : "";

  shortContentElement.style.display =
    isCurrentlyExpanded
      ? ""
      : "none";

  event.target.textContent =
    isCurrentlyExpanded
      ? getMachinauTranslation(
          "region_recommendation_read_more_button",
          getCurrentMachinauLanguage()
        )
      : getMachinauTranslation(
          "region_recommendation_collapse_button",
          getCurrentMachinauLanguage()
        );
}


// 現在表示中の地域おすすめが、現在地由来(false)か、
// 「ほかの地域を見る」からの手動選択(true)かを保持する。
// userAreaName自体はここでは一切書き換えない。
let currentRegionRecommendationAreaName =
  null;

let isRegionRecommendationManualSelection =
  false;


// regionRecommendationArticles(取得済み配列)から、展開状態に応じて
// 先頭3件だけ、または全件を描画する。追加のFirestore取得は行わない。
// 手動選択で0件の場合だけ「準備中」表示にし、現在地由来の0件は
// Phase Cと同じくセクション自体を非表示にする。
function renderRegionRecommendationCards() {
  const regionRecommendationSection =
    document.getElementById(
      "regionRecommendationSection"
    );

  const regionRecommendationList =
    document.getElementById(
      "regionRecommendationList"
    );

  const regionRecommendationMoreButton =
    document.getElementById(
      "regionRecommendationMoreButton"
    );

  const regionRecommendationBackToCurrentButton =
    document.getElementById(
      "regionRecommendationBackToCurrentButton"
    );

  if (
    !regionRecommendationSection ||
    !regionRecommendationList ||
    !regionRecommendationMoreButton
  ) {
    return;
  }

  if (regionRecommendationBackToCurrentButton) {
    // 2026-12-21 外部レビュー指摘｜現在地が未取得なら戻る先が無いため出さない。
    regionRecommendationBackToCurrentButton.style.display =
      isRegionRecommendationManualSelection &&
      isMachinauLocationAcquired()
        ? ""
        : "none";
  }

  // 旧「地域のおすすめ」表示の間は、掲示板の専用画面への導線は出さない。
  const boardMoreLinkForLegacy =
    document.getElementById(
      "communityBoardMoreLink"
    );

  if (boardMoreLinkForLegacy) {
    boardMoreLinkForLegacy.style.display =
      "none";
  }

  if (regionRecommendationArticles.length === 0) {
    if (!isRegionRecommendationManualSelection) {
      regionRecommendationSection.style.display =
        "none";

      return;
    }

    regionRecommendationList.innerHTML =
      '<p class="region-recommendation-empty-message">' +
      getMachinauTranslation(
        "region_recommendation_empty_manual",
        getCurrentMachinauLanguage()
      ) +
      '</p>';

    regionRecommendationMoreButton.style.display =
      "none";

    regionRecommendationSection.style.display =
      "";

    return;
  }

  const visibleArticles =
    isRegionRecommendationExpanded
      ? regionRecommendationArticles
      : regionRecommendationArticles.slice(
          0,
          REGION_RECOMMENDATION_INITIAL_COUNT
        );

  // 多言語化 Phase D｜翻訳の取得対象を「今回実際に描画する記事だけ」に
  // 絞り込むため、直近の描画対象idを覚えておく(Phase Bのshop-card
  // 一覧と同じ考え方)。
  lastRenderedRegionRecommendationArticles =
    visibleArticles;

  const currentLanguage =
    getCurrentMachinauLanguage();

  regionRecommendationList.innerHTML =
    visibleArticles
      .map(
        function(article) {
          return buildRegionRecommendationCardHtml(
            resolveRegionRecommendationDisplayArticle(
              article,
              currentLanguage
            )
          );
        }
      )
      .join("");

  regionRecommendationMoreButton.style.display =
    !isRegionRecommendationExpanded &&
    regionRecommendationArticles.length >
      REGION_RECOMMENDATION_INITIAL_COUNT
      ? ""
      : "none";

  regionRecommendationSection.style.display =
    "";

  // 多言語化 Phase D｜日本語以外が選択されている場合だけ、今回描画した
  // 記事のうち未翻訳のものをまとめて取得する(既に翻訳済み・取得中のものは
  // 内部でスキップされ、重複実行しない)。
  refreshRegionRecommendationTranslationsIfNeeded();
}

// 多言語化 Phase D｜言語がja以外のとき、article(regionRecommendations
// 由来またはsubmissions由来)を、翻訳が既にキャッシュ済みならその内容へ、
// 無ければ原文のまま差し替えたコピーを返す。元のregionRecommendationArticles
// 配列・shops配列そのものは書き換えない(常に新しいオブジェクトを返す)。
function resolveRegionRecommendationDisplayArticle(
  article,
  language
) {
  if (language === MACHINAU_DEFAULT_LANGUAGE) {
    return article;
  }

  if (article.sourceCollection === "regionRecommendations") {
    const cachedTranslationsForArticle =
      regionRecommendationTranslationsCache[article.id];

    const cachedTranslation =
      cachedTranslationsForArticle &&
      cachedTranslationsForArticle[language];

    if (
      cachedTranslation &&
      typeof cachedTranslation.title === "string" &&
      typeof cachedTranslation.content === "string"
    ) {
      return Object.assign(
        {},
        article,
        {
          title: cachedTranslation.title,
          content: cachedTranslation.content
        }
      );
    }

    return article;
  }

  if (article.sourceCollection === "submissions") {
    const shop =
      shops.find(
        function(candidateShop) {
          return (
            candidateShop.firestoreId ===
            article.id
          );
        }
      );

    if (!shop) {
      return article;
    }

    const translatedTitle =
      shop.translatedTitles &&
      typeof shop.translatedTitles[language] === "string" &&
      shop.translatedTitles[language] !== ""
        ? shop.translatedTitles[language]
        : article.title;

    // 多言語化 Phase D｜このcontentはshop.messageと同一原文のため、
    // Phase Bが既に持っているtranslatedMessagesキャッシュをそのまま
    // 読むだけで、新しい翻訳キャッシュは作らない(本部指示：同じ原文を
    // 別機能でもう一度AI翻訳しない)。
    const translatedContent =
      shop.translatedMessages &&
      typeof shop.translatedMessages[language] === "string" &&
      shop.translatedMessages[language] !== ""
        ? shop.translatedMessages[language]
        : article.content;

    return Object.assign(
      {},
      article,
      {
        title: translatedTitle,
        content: translatedContent
      }
    );
  }

  return article;
}


// 街の掲示板(仮称) Phase3｜既存regionRecommendations(showRegionRecommendations
// ForArea()、この直後の関数)は削除・変更せず、その関数はそのまま残す
// (「ほかの地域を見る」「現在地のおすすめに戻る」からは引き続き呼ばれる、
// 本部指示)。現在地(GPS)から得られた市区町村を旅行者へ表示する主表示だけを、
// この新しい関数群でcommunityBoardPostsベースへ切り替える。
// regionRecommendationSection/regionRecommendationHeading/
// regionRecommendationListという既存のDOM/CSSクラスをそのまま再利用し、
// 新しいデザイン体系は作らない。

// 「現在地のおすすめに戻る」ボタンから、現在地の掲示板を再取得できるよう
// 直近に解決したgooglePlaceId/countryCode/表示名を保持しておく。
let currentCommunityBoardGooglePlaceId =
  "";

let currentCommunityBoardCountryCode =
  "";

let currentCommunityBoardRegionName =
  "";

function escapeHtmlForCommunityBoard(
  text
) {
  return escapeHtml(
    typeof text === "string"
      ? text
      : ""
  );
}

// 街の掲示板 運営限定URL｜サーバーが運営のURL付き投稿と確認した投稿
// (operatorLinksEnabled)だけ、本文中のhttps URLを外部リンクにする。
// URL以外の部分と、条件に合わないURLは従来どおりエスケープした文字のまま。
// 規則はサーバー(api/moderate-submission.js)のCOMMUNITY_BOARD_HTTPS_URL_PATTERNと同じ。
const COMMUNITY_BOARD_TEXT_HTTPS_URL_PATTERN =
  /https:\/\/[A-Za-z0-9\-._~:/?#@!$&*+,;=%]+/g;

function isSafeCommunityBoardTextUrl(
  value
) {
  let parsedUrl;

  try {
    parsedUrl =
      new URL(
        value
      );
  } catch (error) {
    return false;
  }

  return (
    parsedUrl.protocol === "https:" &&
    parsedUrl.username === "" &&
    parsedUrl.password === "" &&
    parsedUrl.hostname.includes(".")
  );
}

function buildCommunityBoardPostTextHtml(
  post
) {
  const text =
    typeof post.text === "string"
      ? post.text
      : "";

  if (post.operatorLinksEnabled !== true) {
    return escapeHtmlForCommunityBoard(
      text
    );
  }

  let html = "";
  let lastIndex = 0;
  let match;

  COMMUNITY_BOARD_TEXT_HTTPS_URL_PATTERN.lastIndex = 0;

  while (
    (match =
      COMMUNITY_BOARD_TEXT_HTTPS_URL_PATTERN.exec(
        text
      )) !== null
  ) {
    const trailing =
      (match[0].match(/[.,!?;:]+$/) || [""])[0];
    const url =
      match[0].slice(
        0,
        match[0].length - trailing.length
      );

    html +=
      escapeHtmlForCommunityBoard(
        text.slice(
          lastIndex,
          match.index
        )
      );

    // TOP・街ページ統合改善｜生の長い URL を本文に出さず、本文の下のリンクのボタン
    // (buildCommunityBoardPostLinksHtml)にまとめる。条件に合わない URL は従来どおり文字のまま。
    html +=
      isSafeCommunityBoardTextUrl(
        url
      )
        ? ""
        : escapeHtmlForCommunityBoard(
            url
          );

    html +=
      escapeHtmlForCommunityBoard(
        trailing
      );

    lastIndex =
      match.index +
      match[0].length;
  }

  return (
    html +
    escapeHtmlForCommunityBoard(
      text.slice(
        lastIndex
      )
    )
  );
}

// TOP・街ページ統合改善｜運営の URL 付き投稿(operatorLinksEnabled)の本文中の https URL を、サイト名を出した
// リンクのボタンにする(同じ URL は1つ)。リンク先の取得・サムネイルの生成はしない(外部への通信なし)。
function buildCommunityBoardPostLinksHtml(
  post
) {
  if (
    post.operatorLinksEnabled !== true ||
    typeof post.text !== "string"
  ) {
    return "";
  }

  const urls =
    [];

  (post.text.match(COMMUNITY_BOARD_TEXT_HTTPS_URL_PATTERN) || []).forEach(
    function(rawUrl) {
      const url =
        rawUrl.replace(/[.,!?;:]+$/, "");

      if (
        isSafeCommunityBoardTextUrl(url) &&
        urls.indexOf(url) === -1
      ) {
        urls.push(url);
      }
    }
  );

  if (urls.length === 0) {
    return "";
  }

  const language =
    getCurrentMachinauLanguage();

  return (
    '<div class="community-board-link-buttons">' +
    urls
      .map(
        function(url) {
          const siteName =
            new URL(url).hostname.replace(/^www\./, "");

          return (
            '<a class="community-board-link-button" href="' +
            escapeHtmlForCommunityBoard(url) +
            '" target="_blank" rel="noopener noreferrer">' +
            escapeHtmlForCommunityBoard(
              getMachinauTranslation(
                "community_board_open_link",
                language
              ).replace(
                "{SITE}",
                siteName
              )
            ) +
            "</a>"
          );
        }
      )
      .join("") +
    "</div>"
  );
}

// TOP・街ページ統合改善｜投稿日(サーバーの createdAt、日本時間の日付)と投稿者の属性。属性は保存された情報だけで
// 決める：運営の投稿(authorType "operator")だけ「運営」。一般の投稿には地元・旅行者の区別が保存されていないため、
// 推測で分類せず何も出さない。
function buildCommunityBoardPostMetaHtml(
  post
) {
  const language =
    getCurrentMachinauLanguage();

  const createdAtMillis =
    typeof post.createdAtMillis === "number" &&
    Number.isFinite(post.createdAtMillis) &&
    post.createdAtMillis > 0
      ? post.createdAtMillis
      : 0;

  let dateHtml =
    "";

  if (createdAtMillis > 0) {
    const date =
      new Date(createdAtMillis);

    let dateText =
      "";

    try {
      dateText =
        new Intl.DateTimeFormat(
          language === "ja" ? "ja-JP" : language === "zh-TW" ? "zh-TW" : language === "ko" ? "ko-KR" : "en-US",
          {
            timeZone: "Asia/Tokyo",
            year: "numeric",
            month: language === "ja" ? "long" : "short",
            day: "numeric"
          }
        ).format(date);
    } catch (error) {
      dateText =
        "";
    }

    if (dateText !== "") {
      dateHtml =
        '<time class="community-board-post-date" datetime="' +
        escapeHtmlForCommunityBoard(date.toISOString()) +
        '">' +
        escapeHtmlForCommunityBoard(dateText) +
        "</time>";
    }
  }

  const authorHtml =
    post.authorType === "operator"
      ? '<span class="community-board-author-badge" data-i18n="community_board_author_operator">' +
        escapeHtmlForCommunityBoard(
          getMachinauTranslation(
            "community_board_author_operator",
            language
          )
        ) +
        "</span>"
      : "";

  if (dateHtml === "" && authorHtml === "") {
    return "";
  }

  return (
    '<p class="community-board-post-meta">' +
    authorHtml +
    dateHtml +
    "</p>"
  );
}

// 街の掲示板 運営専用投稿｜運営投稿の写真(最大3枚)。サーバーで許可した形
// (既存の署名付きアップロード先のCloudinary画像)だけを、既存の最適化URLで表示する。
const COMMUNITY_BOARD_POST_IMAGE_URL_PREFIX =
  "https://res.cloudinary.com/cdhyctnp/image/upload/";

function buildCommunityBoardPostImagesHtml(
  post
) {
  const imageUrls =
    Array.isArray(
      post.imageUrls
    )
      ? post.imageUrls
      : [];

  const safeImageUrls =
    imageUrls
      .map(
        getSafeImageUrl
      )
      .filter(
        function(imageUrl) {
          return (
            imageUrl.indexOf(
              COMMUNITY_BOARD_POST_IMAGE_URL_PREFIX
            ) === 0 &&
            imageUrl.indexOf(
              "/machinau_submissions/"
            ) !== -1 &&
            !/[\s"'<>]/.test(
              imageUrl
            )
          );
        }
      )
      .slice(
        0,
        3
      );

  if (safeImageUrls.length === 0) {
    return "";
  }

  return (
    '<div class="community-board-post-images community-board-post-images-' +
      safeImageUrls.length +
      '">' +
      safeImageUrls
        .map(
          function(imageUrl) {
            return (
              '<img class="community-board-post-image" src="' +
              escapeHtmlForCommunityBoard(
                buildOptimizedImageUrl(
                  imageUrl,
                  { width: OPTIMIZED_IMAGE_WIDTH_REGION_RECOMMENDATION }
                )
              ) +
              '" alt="" loading="lazy" decoding="async">'
            );
          }
        )
        .join("") +
    '</div>'
  );
}

// 運営固定投稿＋外部動画リンク｜サーバーで検証済みのexternalVideoUrlを、
// 念のためここでもhttp/httpsだけに限定してから「🎥 動画を見る」導線にする
// (URLが無い通常投稿には何も足さない)。文言はdata-i18nで言語切替に追従する。
function buildCommunityBoardPostItemHtml(
  post
) {
  const safeVideoUrl =
    getSafeWebsiteUrl(
      post.externalVideoUrl
    );

  const videoLinkHtml =
    safeVideoUrl !== ""
      ? '<a class="community-board-video-link" href="' +
        escapeHtmlForCommunityBoard(
          safeVideoUrl
        ) +
        '" target="_blank" rel="noopener noreferrer" data-i18n="community_board_watch_video">' +
        escapeHtmlForCommunityBoard(
          getMachinauTranslation(
            "community_board_watch_video",
            getCurrentMachinauLanguage()
          )
        ) +
        '</a>'
      : "";

  // 2026-12-21 外部レビュー指摘｜掲示板本文は翻訳しないため、
  // 日本語以外では原文であることを一言添える。
  const originalNoteHtml =
    getCurrentMachinauLanguage() !== "ja"
      ? '<p class="community-board-original-note" data-i18n="community_board_original_japanese">' +
        escapeHtmlForCommunityBoard(
          getMachinauTranslation(
            "community_board_original_japanese",
            getCurrentMachinauLanguage()
          )
        ) +
        "</p>"
      : "";

  return (
    '<div class="community-board-post-item">' +
      buildCommunityBoardPostMetaHtml(
        post
      ) +
      originalNoteHtml +
      '<p class="community-board-post-text">' +
      buildCommunityBoardPostTextHtml(
        post
      ) +
      '</p>' +
      buildCommunityBoardPostLinksHtml(
        post
      ) +
      buildCommunityBoardPostImagesHtml(
        post
      ) +
      videoLinkHtml +
    '</div>'
  );
}

// communityBoardPostCreate/community-board-post.htmlと同じ、既存の匿名
// Firebase Authentication単発ヘルパーをそのまま再利用する(新しい認証方式は
// 作らない)。
// 街の掲示板 Phase5｜戻り値を{posts, imageUrl}へ拡張する(地域代表画像)。
// imageUrlは投稿とは別の「地域」単位の情報のため、posts配列の要素には
// 含めない(サーバー側communityBoardPostsListの設計とも一致)。
async function fetchCommunityBoardPostsForCurrentArea(
  googlePlaceId,
  countryCode
) {
  const emptyResult =
    {
      posts: [],
      imageUrl: ""
    };

  // 街の掲示板 停止防止｜取得できなかった場合は「投稿0件」と区別する(loadFailed)。
  const failedResult =
    {
      posts: [],
      imageUrl: "",
      loadFailed: true
    };

  if (
    googlePlaceId === "" ||
    countryCode === ""
  ) {
    return emptyResult;
  }

  if (
    !window.firebase ||
    !firebase.auth
  ) {
    return failedResult;
  }

  try {
    const idToken =
      await getAnonymousIdTokenForLocationCollection();

    const response =
      await fetch(
        "/api/moderate-submission",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + idToken
          },

          body: JSON.stringify(
            {
              mode: "communityBoardPostsList",
              googlePlaceId: googlePlaceId,
              countryCode: countryCode
            }
          )
        }
      );

    const responseData =
      await response.json();

    if (
      !response.ok ||
      !responseData ||
      responseData.success !== true ||
      !Array.isArray(responseData.posts)
    ) {
      return failedResult;
    }

    return {
      posts: responseData.posts,

      imageUrl:
        typeof responseData.regionImageUrl === "string"
          ? responseData.regionImageUrl
          : ""
    };
  } catch (error) {
    // 掲示板の取得に失敗しても、TOPの他機能には一切影響させない
    // (既存regionRecommendations取得の失敗時と同じ方針)。
    return failedResult;
  }
}

// TOP下部の導線整理｜regionRecommendationSectionに今「街の掲示板」が
// 表示されている場合の地域名(空文字＝掲示板は表示されていない。旧
// 「地域のおすすめ」表示に切り替わった場合もshowRegionRecommendationsForArea()
// が空文字へ戻す)。
let communityBoardDisplayedAreaName =
  "";

// 2026-12-21 外部レビュー指摘｜言語切替時に掲示板の投稿一覧(日付・
// 原文注記)も描き直せるよう、直近の描画内容を覚えておく。
let communityBoardLastRender =
  null;

// 掲示板の読み込みの順番(現在地・地域の選択で共通)。新しい読み込みを始めたら、それより前の応答では描かない。
let communityBoardLoadSequence =
  0;

// 地域を選んだ直後：前の街の投稿・地域の画像を消し、選んだ街の名前で読み込み中の案内を出す。
// この間は掲示板が表示されていない扱い(communityBoardDisplayedAreaName は空)にし、前の街への投稿リンクも隠す。
function showCommunityBoardLoading(
  areaName
) {
  const section =
    document.getElementById(
      "regionRecommendationSection"
    );

  const heading =
    document.getElementById(
      "regionRecommendationHeading"
    );

  const imageBox =
    document.getElementById(
      "communityBoardRegionImageBox"
    );

  const list =
    document.getElementById(
      "regionRecommendationList"
    );

  const postLink =
    document.getElementById(
      "communityBoardPostLink"
    );

  communityBoardDisplayedAreaName =
    "";

  if (heading) {
    heading.textContent =
      typeof areaName === "string" && areaName.trim() !== ""
        ? getMachinauTranslation(
            "community_board_heading_dynamic",
            getCurrentMachinauLanguage()
          ).replace(
            "{AREA}",
            formatPlaceNameForCurrentLanguage(areaName)
          )
        : getMachinauTranslation(
            "hero_board_title",
            getCurrentMachinauLanguage()
          );
  }

  if (imageBox) {
    imageBox.innerHTML =
      "";
  }

  if (list) {
    list.innerHTML =
      '<p class="region-recommendation-empty-message community-board-loading" role="status" data-i18n="community_board_loading">' +
      escapeHtmlForCommunityBoard(
        getMachinauTranslation(
          "community_board_loading",
          getCurrentMachinauLanguage()
        )
      ) +
      "</p>";
  }

  if (postLink) {
    postLink.style.display =
      "none";
  }

  if (section) {
    section.style.display =
      "";
  }
}

// 選んだ地域を確認できなかった時：読み込み中の案内を、理由の分かる案内に替える
// (前の街の投稿は戻さない。見出しだけの空区画にしない。地域の選択はこの枠の中にあるため
// 区画ごと隠すとエラー表示と選び直しまで消えてしまう。誤った街の掲示板は見せない)。
function clearCommunityBoardLoading() {
  const section =
    document.getElementById(
      "regionRecommendationSection"
    );

  const list =
    document.getElementById(
      "regionRecommendationList"
    );

  const heading =
    document.getElementById(
      "regionRecommendationHeading"
    );

  if (list) {
    list.innerHTML =
      '<p class="region-recommendation-empty-message community-board-load-error" data-i18n="community_board_load_error">' +
      escapeHtmlForCommunityBoard(
        getMachinauTranslation(
          "community_board_load_error",
          getCurrentMachinauLanguage()
        )
      ) +
      "</p>";
  }

  if (heading) {
    heading.setAttribute(
      "data-i18n",
      "hero_board_title"
    );

    heading.textContent =
      getMachinauTranslation(
        "hero_board_title",
        getCurrentMachinauLanguage()
      );
  }

  ["communityBoardPostLink", "communityBoardMoreLink"].forEach(function (id) {
    const link = document.getElementById(id);
    if (link) {
      link.style.display = "none";
    }
  });

  if (section) {
    section.style.display = "";
  }
}

// 言語切替時に、掲示板の見出し(📌 ○○の掲示板)と投稿リンク(○○について
// 投稿する)を現在の言語で組み立て直す。見出し要素は静的なdata-i18nを
// 持つため、applyMachinauLanguage()の一括置換で既定の見出しへ戻って
// しまうのを、ここで掲示板の見出しへ戻す。Firestore再取得はしない。
function refreshCommunityBoardTextsForCurrentLanguage() {
  if (communityBoardDisplayedAreaName === "") {
    return;
  }

  // 2026-12-21 外部レビュー指摘｜見出し・投稿リンクだけでなく、
  // 投稿一覧の日付表記と原文注記も今の言語で描き直す(再取得なし)。
  if (communityBoardLastRender) {
    const lastRender =
      communityBoardLastRender;

    renderCommunityBoardForCurrentArea(
      lastRender.regionName,
      lastRender.posts,
      lastRender.isManualSelection,
      lastRender.imageUrl,
      lastRender.remoteRegionInfo,
      lastRender.loadFailed
    );

    return;
  }

  const currentLanguage =
    getCurrentMachinauLanguage();

  const heading =
    document.getElementById(
      "regionRecommendationHeading"
    );

  if (heading) {
    heading.textContent =
      getMachinauTranslation(
        "community_board_heading_dynamic",
        currentLanguage
      ).replace(
        "{AREA}",
        formatPlaceNameForCurrentLanguage(communityBoardDisplayedAreaName)
      );
  }

  const postLink =
    document.getElementById(
      "communityBoardPostLink"
    );

  if (
    postLink &&
    !postLink.hasAttribute("data-i18n") &&
    postLink.style.display !== "none"
  ) {
    postLink.textContent =
      getMachinauTranslation(
        "community_board_post_link_remote",
        currentLanguage
      ).replace(
        "{AREA}",
        formatPlaceNameForCurrentLanguage(communityBoardDisplayedAreaName)
      );
  }
}

// 現在地(GPS)由来の掲示板を、既存regionRecommendationSectionへ描画する。
// 「ほかの地域を見る」経由の表示(showRegionRecommendationsForArea())とは
// 完全に独立した別経路で、互いのDOM書き込みは競合しない
// (呼ばれるタイミングが重ならない：GPS確定時と手動選択時のみ)。
// 街の掲示板 Phase4｜この関数は現在地表示(isManualSelection=false)と、
// 「ほかの地域を見る」からの手動選択表示(isManualSelection=true)の
// 両方から共有で呼ばれる(関数名・既存呼び出し元は変更しない、最小実装)。
// 手動選択時は「戻る」ボタンを表示し、現在地投稿専用の「今いる街について
// 投稿する」リンクは非表示にする(遠隔地投稿はまだ実装しないため、
// 誤解を招くリンクを出さない、本部指示)。
// 街の掲示板 Phase5｜imageUrlは地域代表画像(1地域につき1枚、投稿カードの
// 中には入れない)。空文字/未指定の場合はimg要素自体を生成しない
// (壊れた画像アイコンや空枠を出さない、本部指示)。
// 街の掲示板 Phase6｜remoteRegionInfoは「ほかの地域を見る」経由の場合だけ
// {googlePlaceId, countryCode, administrativeLevel}を渡す(現在地表示では
// 未指定のまま、既存呼び出し元loadCommunityBoardForCurrentArea()は無変更)。
// 投稿リンクの遷移先URLを組み立てるためだけに使い、regionIdの解決自体は
// 引き続きサーバー側(communityBoardPostCreate→resolveOrCreateCommunityBoardRegion())
// が行う。
function renderCommunityBoardForCurrentArea(
  regionName,
  posts,
  isManualSelection,
  imageUrl,
  remoteRegionInfo,
  loadFailed
) {
  const section =
    document.getElementById(
      "regionRecommendationSection"
    );

  const heading =
    document.getElementById(
      "regionRecommendationHeading"
    );

  const imageBox =
    document.getElementById(
      "communityBoardRegionImageBox"
    );

  const list =
    document.getElementById(
      "regionRecommendationList"
    );

  const moreButton =
    document.getElementById(
      "regionRecommendationMoreButton"
    );

  const backButton =
    document.getElementById(
      "regionRecommendationBackToCurrentButton"
    );

  if (
    !section ||
    !heading ||
    !list
  ) {
    return;
  }

  const currentLanguage =
    getCurrentMachinauLanguage();

  heading.textContent =
    typeof regionName === "string" && regionName.trim() !== ""
      ? getMachinauTranslation(
          "community_board_heading_dynamic",
          currentLanguage
        ).replace(
          "{AREA}",
          formatPlaceNameForCurrentLanguage(regionName)
        )
      : getMachinauTranslation(
          "hero_board_title",
          currentLanguage
        );

  if (imageBox) {
    const safeRegionImageUrl =
      getSafeImageUrl(
        imageUrl
      );

    imageBox.innerHTML =
      safeRegionImageUrl !== ""
        ? '<img class="community-board-region-image" src="' +
          escapeHtmlForCommunityBoard(
            buildOptimizedImageUrl(
              safeRegionImageUrl,
              { width: OPTIMIZED_IMAGE_WIDTH_REGION_RECOMMENDATION }
            )
          ) +
          '" alt="" loading="lazy" onerror="handleBrokenImage(this)">'
        : "";
  }

  if (moreButton) {
    // Phase3では上位10件の固定表示のみ(ページネーション未実装)。
    moreButton.style.display =
      "none";
  }

  if (backButton) {
    // 2026-12-21 外部レビュー指摘｜現在地が未取得なら戻る先が無いため出さない。
    backButton.style.display =
      isManualSelection &&
      isMachinauLocationAcquired()
        ? ""
        : "none";
  }

  const postLink =
    document.getElementById(
      "communityBoardPostLink"
    );

  if (postLink) {
    if (
      isManualSelection &&
      remoteRegionInfo &&
      remoteRegionInfo.googlePlaceId
    ) {
      // 街の掲示板 Phase6｜遠隔地表示中は「○○について投稿する」に文言を
      // 差し替え、投稿先地域をURLパラメータで渡す(community-board-post.html
      // 側でこれを読み取り、サーバーへ送るgooglePlaceId/countryCode/
      // regionName/administrativeLevelとして使う。regionId自体はここでは
      // 一切扱わない、サーバー側で毎回解決する、本部指示)。data-i18nを
      // 一時的に外し、静的翻訳の巻き戻りで文言が消えないようにする。
      postLink.removeAttribute(
        "data-i18n"
      );

      postLink.textContent =
        getMachinauTranslation(
          "community_board_post_link_remote",
          currentLanguage
        ).replace(
          "{AREA}",
          formatPlaceNameForCurrentLanguage(regionName)
        );

      const remotePostParams =
        new URLSearchParams(
          {
            googlePlaceId: remoteRegionInfo.googlePlaceId,
            countryCode: remoteRegionInfo.countryCode || "",
            regionName: regionName || "",
            administrativeLevel: remoteRegionInfo.administrativeLevel || ""
          }
        );

      postLink.setAttribute(
        "href",
        "community-board-post.html?" +
          remotePostParams.toString()
      );

      postLink.style.display =
        "";
    } else if (isManualSelection) {
      // 遠隔地の地域解決に失敗した場合は、誤った投稿先を示さないよう
      // リンク自体を出さない(本部指示：投稿先を間違えないUI)。
      postLink.style.display =
        "none";
    } else if (
      typeof regionName === "string" &&
      regionName !== ""
    ) {
      // TOP下部の導線整理｜現在地表示でも見出しと同じ地域名を使い、
      // 「○○について投稿する」と表示する(投稿先は従来どおり現在地の
      // community-board-post.html)。地域名入りの文言は静的なdata-i18nでは
      // 表せないため外し、言語切替時は
      // refreshCommunityBoardTextsForCurrentLanguage()が組み立て直す。
      postLink.removeAttribute(
        "data-i18n"
      );

      postLink.textContent =
        getMachinauTranslation(
          "community_board_post_link_remote",
          currentLanguage
        ).replace(
          "{AREA}",
          formatPlaceNameForCurrentLanguage(regionName)
        );

      postLink.setAttribute(
        "href",
        "community-board-post.html"
      );

      postLink.style.display =
        "";
    } else {
      // 現在地表示で地域名が無い場合だけ、既存Phase3の「今いる街について
      // 投稿する」に戻す(data-i18nを再度付け直し、通常の多言語切り替えに
      // 追従させる)。
      postLink.setAttribute(
        "data-i18n",
        "community_board_post_link"
      );

      postLink.textContent =
        getMachinauTranslation(
          "community_board_post_link",
          currentLanguage
        );

      postLink.setAttribute(
        "href",
        "community-board-post.html"
      );

      postLink.style.display =
        "";
    }
  }

  // 言語切替時に掲示板の見出し・投稿リンクを組み立て直すため、
  // 表示中の掲示板の地域名を覚えておく。
  communityBoardDisplayedAreaName =
    typeof regionName === "string"
      ? regionName
      : "";

  communityBoardLastRender =
    {
      regionName: regionName,
      posts: posts,
      isManualSelection: isManualSelection,
      imageUrl: imageUrl,
      remoteRegionInfo: remoteRegionInfo,
      loadFailed: loadFailed
    };

  if (loadFailed === true) {
    // 街の掲示板 停止防止｜取得エラーは「まだ投稿がありません」と区別して表示する。
    list.innerHTML =
      '<p class="region-recommendation-empty-message community-board-load-error" data-i18n="community_board_load_error">' +
      escapeHtmlForCommunityBoard(
        getMachinauTranslation(
          "community_board_load_error",
          currentLanguage
        )
      ) +
      '</p>';
  } else if (
    !Array.isArray(posts) ||
    posts.length === 0
  ) {
    list.innerHTML =
      '<p class="region-recommendation-empty-message" data-i18n="community_board_empty">' +
      escapeHtmlForCommunityBoard(
        getMachinauTranslation(
          "community_board_empty",
          currentLanguage
        )
      ) +
      '</p>';
  } else {
    // モカ案作り変え第2弾(2026-11-15)｜トップの掲示板は最新3件だけ。
    // 残りは専用画面(board.html)で見せる(下の「もっと見る」導線)。
    // フィード用の保持(latestCommunityBoardPosts)は全件のまま変えない。
    list.innerHTML =
      posts
        .slice(0, 3)
        .map(
          buildCommunityBoardPostItemHtml
        )
        .join("");
  }

  // 掲示板の専用画面への導線｜4件以上ある時だけ出す。地域の受け渡しは
  // 投稿リンクと同じ4フィールド(googlePlaceId/countryCode/regionName/
  // administrativeLevel)。現在地表示の時は保持中の地域情報を使う。
  const boardMoreLink =
    document.getElementById(
      "communityBoardMoreLink"
    );

  if (boardMoreLink) {
    const boardPlaceId =
      (remoteRegionInfo &&
        remoteRegionInfo.googlePlaceId) ||
      currentCommunityBoardGooglePlaceId ||
      "";

    const boardCountryCode =
      (remoteRegionInfo &&
        remoteRegionInfo.countryCode) ||
      currentCommunityBoardCountryCode ||
      "";

    if (
      loadFailed !== true &&
      Array.isArray(posts) &&
      posts.length > 3 &&
      boardPlaceId !== ""
    ) {
      const boardParams =
        new URLSearchParams(
          {
            googlePlaceId: boardPlaceId,
            countryCode: boardCountryCode,
            regionName:
              regionName || "",
            administrativeLevel:
              (remoteRegionInfo &&
                remoteRegionInfo.administrativeLevel) ||
              ""
          }
        );

      boardMoreLink.setAttribute(
        "href",
        "board.html?" +
          boardParams.toString()
      );

      boardMoreLink.style.display =
        "";
    } else {
      boardMoreLink.style.display =
        "none";
    }
  }

  // 今日のフィード(03)用に直近の掲示板取得結果を保持する(描画自体は従来どおり)。
  latestCommunityBoardPosts =
    loadFailed === true || !Array.isArray(posts)
      ? []
      : posts;
  latestCommunityBoardRegionName =
    typeof regionName === "string" ? regionName : "";
  queueTodayFeedRender();

  section.style.display =
    "";
}

// GPS確定時のcommunityBoardPosts取得・描画をまとめる。呼び出し元
// (resolveLocationHierarchyFromCoordinates().then())からgooglePlaceId等が
// 渡された場合だけ実行し、取得できなかった場合はセクション自体に触れない
// (既存のisPermanentAd等、他の描画処理に影響させない)。
async function loadCommunityBoardForCurrentArea(
  googlePlaceId,
  countryCode,
  regionName
) {
  if (
    googlePlaceId === "" ||
    countryCode === "" ||
    regionName === ""
  ) {
    return;
  }

  currentCommunityBoardGooglePlaceId =
    googlePlaceId;

  currentCommunityBoardCountryCode =
    countryCode;

  currentCommunityBoardRegionName =
    regionName;

  const requestSequence =
    ++communityBoardLoadSequence;

  const fetchResult =
    await fetchCommunityBoardPostsForCurrentArea(
      googlePlaceId,
      countryCode
    );

  // 読み込みの間に別の街(地域の選択・現在地の取り直し)へ切り替わっていたら、古い街の結果では描かない。
  if (requestSequence !== communityBoardLoadSequence) {
    return;
  }

  renderCommunityBoardForCurrentArea(
    regionName,
    fetchResult.posts,
    false,
    fetchResult.imageUrl,
    undefined,
    fetchResult.loadFailed === true
  );
}

// ---- 街の今スレッド Phase 1C-2｜TOP一覧＋詳細モーダル(見るだけ) ----
// 通常表示はtownNowThreadsNearbyだけを使う(話題地点から5km以内の地点
// スレッド＋閲覧者と同じ市区町村のスレッドだけがサーバーから返る。遠い人
// には出さない。townNowThreadsListは使わない)。位置は既存のuserLatitude/
// userLongitude・現在地の地域階層(communityBoardPlaceId/countryCode)を
// 再利用し、新しい位置取得処理は作らない。座標はURLへ載せる前に小数点
// 以下3桁(約100m)へ丸める(生GPSをURL・ログへ残さない)。返信投稿・新規
// スレッド投稿はまだ接続しない。Firestoreへは直接読み書きしない。

let townNowThreadsRequestSequence =
  0;

let townNowThreadModalRequestSequence =
  0;

// 街の今スレッド Phase 1C-3｜返信(townNowCommentCreate)。
// 一覧/返信のGETはCDNで30秒共有キャッシュされるため、自分が投稿した直後
// だけは問い合わせURLに一意な値を付けてキャッシュを通さず取り直す
// (Backendは変更しない。距離・公開条件の判定は従来どおりサーバー側)。
const TOWN_NOW_FRESH_FETCH_WINDOW_MILLISECONDS =
  2 * 60 * 1000;

// town-now-post.htmlで新しいスレッドを投稿した時刻(同じタブのみ)。
const TOWN_NOW_JUST_POSTED_STORAGE_KEY =
  "machinauTownNowJustPostedAt";

// Backendの本文上限(既存の本文系上限300文字)と同じ値。
const TOWN_NOW_TEXT_MAX_LENGTH =
  300;

let townNowCurrentModalThreadId =
  "";

let townNowReplySending =
  false;

const townNowRecentReplyAtByThreadId =
  {};

function isTownNowFreshFetchNeeded(
  postedAtMillis
) {
  return (
    typeof postedAtMillis === "number" &&
    Number.isFinite(postedAtMillis) &&
    Date.now() - postedAtMillis >= 0 &&
    Date.now() - postedAtMillis <
      TOWN_NOW_FRESH_FETCH_WINDOW_MILLISECONDS
  );
}

function readTownNowJustPostedAt() {
  try {
    return Number(
      sessionStorage.getItem(
        TOWN_NOW_JUST_POSTED_STORAGE_KEY
      )
    );
  } catch (error) {
    return NaN;
  }
}

function roundTownNowViewerCoordinate(
  value
) {
  return (
    Math.round(
      value * 1000
    ) / 1000
  ).toFixed(3);
}

function formatTownNowTime(
  isoText
) {
  const date =
    new Date(
      isoText
    );

  if (
    typeof isoText !== "string" ||
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "";
  }

  return date.toLocaleTimeString(
    getCurrentMachinauLanguage() === "en"
      ? "en-US"
      : getCurrentMachinauLanguage() === "zh-TW"
        ? "zh-TW"
        : getCurrentMachinauLanguage() === "ko"
          ? "ko-KR"
          : "ja-JP",
    {
      hour: "2-digit",
      minute: "2-digit"
    }
  );
}

function getTownNowTranslation(
  key
) {
  return getMachinauTranslation(
    key,
    getCurrentMachinauLanguage()
  );
}

async function fetchTownNowJson(
  params
) {
  const response =
    await fetch(
      "/api/moderate-submission?" +
        new URLSearchParams(
          params
        ).toString()
    );

  let data =
    null;

  try {
    data =
      await response.json();
  } catch (error) {
    data =
      null;
  }

  return {
    status: response.status,
    data: data
  };
}

async function loadTownNowThreadsForCurrentLocation(
  locationHierarchy
) {
  const section =
    document.getElementById(
      "townNowThreadsSection"
    );

  if (
    !section ||
    typeof userLatitude !== "number" ||
    typeof userLongitude !== "number" ||
    !Number.isFinite(userLatitude) ||
    !Number.isFinite(userLongitude)
  ) {
    return;
  }

  const requestSequence =
    ++townNowThreadsRequestSequence;

  // 現在地の近くのスレッドを表示する(地域の選択の表示から戻る時に同じ地域階層で読み直せるよう覚えておく)。
  townNowThreadsViewMode =
    "nearby";

  lastTownNowLocationHierarchy =
    locationHierarchy || null;

  setTownNowThreadsAreaNote(
    ""
  );

  const params =
    {
      mode: "townNowThreadsNearby",
      latitude:
        roundTownNowViewerCoordinate(
          userLatitude
        ),
      longitude:
        roundTownNowViewerCoordinate(
          userLongitude
        )
    };

  if (
    locationHierarchy &&
    typeof locationHierarchy.communityBoardPlaceId === "string" &&
    locationHierarchy.communityBoardPlaceId !== "" &&
    typeof locationHierarchy.countryCode === "string" &&
    locationHierarchy.countryCode !== ""
  ) {
    params.googlePlaceId =
      locationHierarchy.communityBoardPlaceId;

    params.countryCode =
      locationHierarchy.countryCode;
  }

  // 新しいスレッドを投稿した直後(同じタブ・2分以内)だけキャッシュを通さない。
  if (
    isTownNowFreshFetchNeeded(
      readTownNowJustPostedAt()
    )
  ) {
    params.fresh =
      String(Date.now());
  }

  let result;

  // 近くのスレッド(第三者にも見える通常表示)と、自分が立てた今日の
  // スレッド(本人だけ。距離に関係なく表示)を並行して読む。
  const myThreadsPromise =
    fetchTownNowMyThreads();

  try {
    result =
      await fetchTownNowJson(
        params
      );
  } catch (error) {
    result =
      null;
  }

  const myThreads =
    await myThreadsPromise;

  // 現在地が取り直された後に届いた古い応答は捨てる。
  if (
    requestSequence !==
    townNowThreadsRequestSequence
  ) {
    return;
  }

  const nearbyThreads =
    result &&
    result.status === 200 &&
    result.data &&
    result.data.success === true &&
    Array.isArray(
      result.data.threads
    )
      ? result.data.threads
      : null;

  if (
    nearbyThreads === null &&
    myThreads.length === 0
  ) {
    // 取得に失敗した場合は壊れた欄を見せず、セクションごと出さない。
    section.style.display =
      "none";
    return;
  }

  renderTownNowThreads(
    mergeTownNowThreads(
      nearbyThreads || [],
      myThreads
    )
  );

  section.style.display =
    "";
}

// TOP・街ページ統合改善｜「地域から探す」で選んだ街のスレッド。既存の townNowThreadsList(選んだ市区町村の
// 今日・公開中・期限内のスレッドだけ、新しい順。地域は googlePlaceId＋countryCode からサーバーが既存の地域台帳で
// 引く)を使い、ほかの地域のスレッドは混ぜない。座標は送らない。現在地の時と同じ townNowThreadsRequestSequence で、
// 後から始めた読み込みだけを描く。取得に失敗した時は、壊れた欄や0件と誤解される表示にせず、失敗の案内を出す。
let townNowThreadsViewMode =
  "nearby";

let lastTownNowLocationHierarchy =
  null;

async function loadTownNowThreadsForSelectedArea(
  resolvedRegion
) {
  const section =
    document.getElementById(
      "townNowThreadsSection"
    );

  const list =
    document.getElementById(
      "townNowThreadsList"
    );

  if (
    !section ||
    !list ||
    !resolvedRegion ||
    typeof resolvedRegion.googlePlaceId !== "string" ||
    resolvedRegion.googlePlaceId === "" ||
    typeof resolvedRegion.countryCode !== "string" ||
    resolvedRegion.countryCode === ""
  ) {
    return;
  }

  const requestSequence =
    ++townNowThreadsRequestSequence;

  townNowThreadsViewMode =
    "region";

  setTownNowThreadsAreaNote(
    typeof resolvedRegion.regionName === "string"
      ? resolvedRegion.regionName
      : ""
  );

  list.innerHTML =
    '<p class="town-now-empty" role="status" data-i18n="town_now_loading">' +
    escapeHtml(
      getTownNowTranslation(
        "town_now_loading"
      )
    ) +
    "</p>";

  section.style.display =
    "";

  const params =
    {
      mode: "townNowThreadsList",
      googlePlaceId: resolvedRegion.googlePlaceId,
      countryCode: resolvedRegion.countryCode
    };

  if (
    isTownNowFreshFetchNeeded(
      readTownNowJustPostedAt()
    )
  ) {
    params.fresh =
      String(Date.now());
  }

  let result;

  try {
    result =
      await fetchTownNowJson(
        params
      );
  } catch (error) {
    result =
      null;
  }

  if (
    requestSequence !==
    townNowThreadsRequestSequence
  ) {
    return;
  }

  if (
    !result ||
    result.status !== 200 ||
    !result.data ||
    result.data.success !== true ||
    !Array.isArray(
      result.data.threads
    )
  ) {
    list.innerHTML =
      '<p class="town-now-empty" data-i18n="town_now_list_load_error">' +
      escapeHtml(
        getTownNowTranslation(
          "town_now_list_load_error"
        )
      ) +
      "</p>";
    return;
  }

  renderTownNowThreads(
    result.data.threads.filter(
      function(thread) {
        return (
          thread &&
          typeof thread.threadId === "string" &&
          thread.threadId !== ""
        );
      }
    )
  );
}

// 地域の選択の表示をやめた時(現在地の近くに戻る・現在地を取り直す)：現在地があれば近くのスレッドを読み直し、
// 無ければ欄を隠す(選んだ街のスレッドを現在地の近くのものとして残さない)。
function restoreTownNowThreadsAfterRegionView() {
  if (townNowThreadsViewMode !== "region") {
    return;
  }

  townNowThreadsViewMode =
    "nearby";

  setTownNowThreadsAreaNote(
    ""
  );

  if (isMachinauLocationAcquired()) {
    loadTownNowThreadsForCurrentLocation(
      lastTownNowLocationHierarchy
    );
    return;
  }

  ++townNowThreadsRequestSequence;

  const section =
    document.getElementById(
      "townNowThreadsSection"
    );

  if (section) {
    section.style.display =
      "none";
  }
}

// 選んだ街の名前の注記(現在地の時は隠す)。街の名前は表示言語に合わせて
// 変換し、言語切替時に描き直せるよう正式名を覚えておく。
let lastTownNowThreadsAreaNoteRegionName =
  "";

function setTownNowThreadsAreaNote(
  regionName
) {
  const note =
    document.getElementById(
      "townNowThreadsAreaNote"
    );

  if (!note) {
    return;
  }

  if (
    typeof regionName !== "string" ||
    regionName === ""
  ) {
    note.hidden =
      true;
    note.innerHTML =
      "";
    return;
  }

  const language =
    getCurrentMachinauLanguage();

  note.innerHTML =
    '<span data-i18n="town_now_area_note_prefix">' +
    escapeHtml(
      getMachinauTranslation(
        "town_now_area_note_prefix",
        language
      )
    ) +
    "</span><strong>" +
    escapeHtml(
      formatPlaceNameForCurrentLanguage(
        regionName
      )
    ) +
    '</strong><span data-i18n="town_now_area_note_suffix">' +
    escapeHtml(
      getMachinauTranslation(
        "town_now_area_note_suffix",
        language
      )
    ) +
    "</span>";

  note.hidden =
    false;
}

// 近くのスレッドと自分のスレッドを、同じスレッドが2件にならないよう
// threadIdで統合し、新しい順に並べる。
function mergeTownNowThreads(
  nearbyThreads,
  myThreads
) {
  const threadsById =
    new Map();

  myThreads
    .concat(
      nearbyThreads
    )
    .forEach(
      function(thread) {
        if (
          thread &&
          typeof thread.threadId === "string" &&
          !threadsById.has(
            thread.threadId
          )
        ) {
          threadsById.set(
            thread.threadId,
            thread
          );
        }
      }
    );

  return Array.from(
    threadsById.values()
  ).sort(
    function(a, b) {
      return (
        String(b.createdAt || "").localeCompare(
          String(a.createdAt || "")
        )
      );
    }
  );
}

// 既に匿名ログイン済みの利用者のIDトークンだけを取得する(未ログインの
// 閲覧者のために新しい匿名ユーザーは作らない)。スレッドを立てた本人は
// 投稿時に匿名ログイン済みのため、ここで本人として判定できる。
function getExistingTownNowIdToken() {
  return new Promise(
    function(resolve) {
      if (
        typeof firebase === "undefined" ||
        !firebase.auth
      ) {
        resolve("");
        return;
      }

      const auth =
        firebase.auth();

      const resolveWithUser =
        function(user) {
          if (!user) {
            resolve("");
            return;
          }

          user
            .getIdToken()
            .then(
              resolve,
              function() {
                resolve("");
              }
            );
        };

      if (auth.currentUser) {
        resolveWithUser(
          auth.currentUser
        );
        return;
      }

      let settled =
        false;

      let unsubscribe =
        null;

      const timeoutId =
        window.setTimeout(
          function() {
            if (!settled) {
              settled =
                true;

              if (unsubscribe) {
                unsubscribe();
              }

              resolve("");
            }
          },
          4000
        );

      unsubscribe =
        auth.onAuthStateChanged(
          function(user) {
            if (settled) {
              return;
            }

            settled =
              true;

            window.clearTimeout(
              timeoutId
            );

            window.setTimeout(
              function() {
                if (unsubscribe) {
                  unsubscribe();
                }
              },
              0
            );

            resolveWithUser(
              user
            );
          }
        );
    }
  );
}

// 自分が立てた今日の公開中スレッド(GET mode=townNowMyThreads)。本人判定は
// サーバーがIDトークンで行う。失敗・未ログイン時は空配列(近くのスレッドの
// 表示には影響させない)。利用者ごとの結果のためキャッシュしない。
async function fetchTownNowMyThreads() {
  try {
    const idToken =
      await getExistingTownNowIdToken();

    if (!idToken) {
      return [];
    }

    const response =
      await fetch(
        "/api/moderate-submission?mode=townNowMyThreads",
        {
          headers: {
            "Authorization":
              "Bearer " + idToken
          },
          cache: "no-store"
        }
      );

    if (response.status !== 200) {
      return [];
    }

    const data =
      await response.json();

    return data &&
      data.success === true &&
      Array.isArray(
        data.threads
      )
      ? data.threads
      : [];
  } catch (error) {
    return [];
  }
}

function renderTownNowThreads(
  threads
) {
  const list =
    document.getElementById(
      "townNowThreadsList"
    );

  if (!list) {
    return;
  }

  // 今日のフィード(03)用に直近の取得結果を保持する(描画自体は従来どおり)。
  latestTownNowThreads =
    Array.isArray(threads) ? threads : [];
  queueTodayFeedRender();

  if (threads.length === 0) {
    // 0件でも空白にしない(案内文を出す)。新しいスレッドの入口は
    // トップには置かず、投稿の入口ページ側にある。
    const emptyKey =
      townNowThreadsViewMode === "region"
        ? "town_now_empty_region"
        : "town_now_empty";

    list.innerHTML =
      '<p class="town-now-empty" data-i18n="' +
      emptyKey +
      '">' +
      escapeHtml(
        getTownNowTranslation(
          emptyKey
        )
      ) +
      "</p>";
    return;
  }

  // 表示するのは話題の場所・本文・投稿時刻・「会話を見る」だけ
  // (返信数・座標・内部情報は表示しない)。
  list.innerHTML =
    threads
      .map(
        function(thread) {
          return (
            '<div class="community-board-post-item town-now-thread-item">' +
            '<p class="town-now-thread-meta">' +
            '<span class="town-now-thread-place">' +
            escapeHtml(thread.placeLabel || "") +
            "</span>" +
            " · " +
            escapeHtml(
              formatTownNowTime(
                thread.createdAt
              )
            ) +
            "</p>" +
            '<p class="community-board-post-text">' +
            escapeHtml(thread.text || "") +
            "</p>" +
            '<div class="town-now-thread-open-row">' +
            '<button type="button" class="secondary-link-button" data-town-now-thread-id="' +
            escapeHtml(thread.threadId || "") +
            '" data-i18n="town_now_open_button">' +
            escapeHtml(
              getTownNowTranslation(
                "town_now_open_button"
              )
            ) +
            "</button>" +
            "</div>" +
            "</div>"
          );
        }
      )
      .join("");
}

function setTownNowThreadModalMessage(
  translationKey
) {
  const body =
    document.getElementById(
      "townNowThreadModalBody"
    );

  if (!body) {
    return;
  }

  body.innerHTML =
    '<p class="town-now-empty town-now-modal-thread" data-i18n="' +
    escapeHtml(translationKey) +
    '">' +
    escapeHtml(
      getTownNowTranslation(
        translationKey
      )
    ) +
    "</p>";
}

function renderTownNowThreadModal(
  thread,
  comments
) {
  const body =
    document.getElementById(
      "townNowThreadModalBody"
    );

  if (!body) {
    return;
  }

  const commentsHtml =
    comments.length === 0
      ? '<p class="town-now-empty" id="townNowRepliesEmpty" data-i18n="town_now_replies_empty">' +
        escapeHtml(
          getTownNowTranslation(
            "town_now_replies_empty"
          )
        ) +
        "</p>"
      : comments
          .map(
            buildTownNowCommentHtml
          )
          .join("");

  body.innerHTML =
    '<div class="town-now-modal-thread">' +
    '<p class="town-now-thread-meta">' +
    '<span class="town-now-thread-place">' +
    escapeHtml(thread.placeLabel || "") +
    "</span>" +
    " · " +
    escapeHtml(
      formatTownNowTime(
        thread.createdAt
      )
    ) +
    "</p>" +
    '<p class="community-board-post-text">' +
    escapeHtml(thread.text || "") +
    "</p>" +
    '<h3 class="town-now-modal-replies-heading" data-i18n="town_now_replies_heading">' +
    escapeHtml(
      getTownNowTranslation(
        "town_now_replies_heading"
      )
    ) +
    "</h3>" +
    '<div id="townNowCommentsContainer">' +
    commentsHtml +
    "</div>" +
    "</div>" +
    buildTownNowReplyFormHtml();
}

function buildTownNowCommentHtml(
  comment
) {
  return (
    '<div class="community-board-post-item">' +
    '<p class="town-now-thread-meta">' +
    escapeHtml(
      formatTownNowTime(
        comment.createdAt
      )
    ) +
    "</p>" +
    '<p class="community-board-post-text">' +
    escapeHtml(comment.text || "") +
    "</p>" +
    "</div>"
  );
}

// 返信入力欄(モーダル下部に固定。長い返信一覧でも入力欄まで届く)。
// textareaにはdata-i18nを付けない(言語切替でinnerHTMLが書き換わるため)。
function buildTownNowReplyFormHtml() {
  return (
    '<div class="town-now-reply-form">' +
    '<textarea id="townNowReplyInput" class="town-now-reply-input" maxlength="' +
    TOWN_NOW_TEXT_MAX_LENGTH +
    '" rows="2" placeholder="' +
    escapeHtml(
      getTownNowTranslation(
        "town_now_reply_placeholder"
      )
    ) +
    '" data-i18n-placeholder="town_now_reply_placeholder"></textarea>' +
    '<div class="town-now-reply-actions">' +
    '<span class="town-now-reply-count"><span id="townNowReplyCount">0</span> / ' +
    TOWN_NOW_TEXT_MAX_LENGTH +
    "</span>" +
    '<button type="button" id="townNowReplyButton" class="location-button town-now-reply-button" data-i18n="town_now_reply_button" disabled>' +
    escapeHtml(
      getTownNowTranslation(
        "town_now_reply_button"
      )
    ) +
    "</button>" +
    "</div>" +
    '<p id="townNowReplyMessage" class="town-now-reply-message" role="status" aria-live="polite"></p>' +
    "</div>"
  );
}

function showTownNowReplyMessage(
  translationKey,
  isError
) {
  const message =
    document.getElementById(
      "townNowReplyMessage"
    );

  if (!message) {
    return;
  }

  if (!translationKey) {
    message.textContent =
      "";
    message.removeAttribute(
      "data-i18n"
    );
    return;
  }

  message.setAttribute(
    "data-i18n",
    translationKey
  );

  message.className =
    "town-now-reply-message" +
    (
      isError
        ? " is-error"
        : ""
    );

  message.textContent =
    getTownNowTranslation(
      translationKey
    );
}

function updateTownNowReplyButtonState() {
  const input =
    document.getElementById(
      "townNowReplyInput"
    );

  const button =
    document.getElementById(
      "townNowReplyButton"
    );

  const count =
    document.getElementById(
      "townNowReplyCount"
    );

  if (
    !input ||
    !button
  ) {
    return;
  }

  if (count) {
    count.textContent =
      String(
        input.value.length
      );
  }

  button.disabled =
    townNowReplySending ||
    input.value.trim() === "";
}

// 返信送信(townNowCommentCreate)。親スレッドの公開状態・期限はBackendが
// 保存直前に再確認する(フロントでは安全判定を作らない)。expiresAtは
// Backendが親スレッドからコピーする(フロントでは作らない・送らない)。
async function submitTownNowReply() {
  const input =
    document.getElementById(
      "townNowReplyInput"
    );

  const button =
    document.getElementById(
      "townNowReplyButton"
    );

  const threadId =
    townNowCurrentModalThreadId;

  if (
    townNowReplySending ||
    !input ||
    !button ||
    threadId === ""
  ) {
    return;
  }

  const text =
    input.value.trim();

  if (text === "") {
    return;
  }

  townNowReplySending =
    true;

  input.disabled =
    true;

  updateTownNowReplyButtonState();

  showTownNowReplyMessage(
    "town_now_reply_sending",
    false
  );

  let status =
    0;

  let data =
    null;

  try {
    const idToken =
      await getAnonymousIdTokenForLocationCollection();

    const response =
      await fetch(
        "/api/moderate-submission",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
            "Authorization":
              "Bearer " + idToken
          },
          body:
            JSON.stringify({
              mode: "townNowCommentCreate",
              threadId: threadId,
              text: text
            })
        }
      );

    status =
      response.status;

    try {
      data =
        await response.json();
    } catch (jsonError) {
      data =
        null;
    }
  } catch (error) {
    status =
      0;
  }

  townNowReplySending =
    false;

  // 送信中にモーダルが閉じられた/別のスレッドが開かれた場合は画面を触らない。
  if (
    threadId !==
      townNowCurrentModalThreadId ||
    !document.getElementById(
      "townNowReplyInput"
    )
  ) {
    return;
  }

  input.disabled =
    false;

  if (
    status === 200 &&
    data &&
    data.success === true
  ) {
    input.value =
      "";

    townNowRecentReplyAtByThreadId[threadId] =
      Date.now();

    if (data.status === "visible") {
      // 公開された返信は、その場で一覧の末尾に表示する(30秒キャッシュで
      // 消えて見えないよう、再度開いた時もキャッシュを通さず取り直す)。
      const container =
        document.getElementById(
          "townNowCommentsContainer"
        );

      const empty =
        document.getElementById(
          "townNowRepliesEmpty"
        );

      if (empty) {
        empty.remove();
      }

      if (container) {
        container.insertAdjacentHTML(
          "beforeend",
          buildTownNowCommentHtml({
            text: text,
            createdAt:
              new Date().toISOString()
          })
        );
      }

      showTownNowReplyMessage(
        "",
        false
      );
    } else {
      showTownNowReplyMessage(
        "town_now_reply_pending",
        false
      );
    }

    updateTownNowReplyButtonState();
    return;
  }

  if (status === 404) {
    // 親スレッドが期限切れ・非公開。返信させない。
    setTownNowThreadModalMessage(
      "town_now_thread_ended"
    );
    return;
  }

  showTownNowReplyMessage(
    status === 429
      ? "town_now_reply_rate_limited"
      : status === 400
        ? "town_now_reply_invalid"
        : "town_now_reply_error",
    true
  );

  updateTownNowReplyButtonState();
}

async function openTownNowThreadModal(
  threadId
) {
  const modal =
    document.getElementById(
      "townNowThreadModal"
    );

  if (
    !modal ||
    typeof threadId !== "string" ||
    threadId === ""
  ) {
    return;
  }

  const requestSequence =
    ++townNowThreadModalRequestSequence;

  townNowCurrentModalThreadId =
    threadId;

  setTownNowThreadModalMessage(
    "town_now_modal_loading"
  );

  modal.classList.add(
    "visible"
  );

  document.body.style.overflow =
    "hidden";

  let threadResult;
  let commentsResult;

  try {
    threadResult =
      await fetchTownNowJson(
        {
          mode: "townNowThreadGet",
          threadId: threadId
        }
      );

    if (
      threadResult.status === 200 &&
      threadResult.data &&
      threadResult.data.success === true &&
      threadResult.data.thread
    ) {
      const commentsParams =
        {
          mode: "townNowCommentsList",
          threadId: threadId
        };

      // このスレッドへ自分が返信した直後(2分以内)はキャッシュを通さない。
      if (
        isTownNowFreshFetchNeeded(
          townNowRecentReplyAtByThreadId[threadId]
        )
      ) {
        commentsParams.fresh =
          String(Date.now());
      }

      commentsResult =
        await fetchTownNowJson(
          commentsParams
        );
    }
  } catch (error) {
    threadResult =
      null;
  }

  // 閉じられた/別のスレッドが開かれた後に届いた応答は捨てる。
  if (
    requestSequence !==
      townNowThreadModalRequestSequence ||
    !modal.classList.contains(
      "visible"
    )
  ) {
    return;
  }

  // 期限切れ・非公開(404)は公開終了として扱う(別のスレッドへは移動しない)。
  if (
    (threadResult && threadResult.status === 404) ||
    (commentsResult && commentsResult.status === 404)
  ) {
    setTownNowThreadModalMessage(
      "town_now_thread_ended"
    );
    return;
  }

  if (
    !threadResult ||
    threadResult.status !== 200 ||
    !threadResult.data ||
    !threadResult.data.thread ||
    !commentsResult ||
    commentsResult.status !== 200 ||
    !commentsResult.data ||
    commentsResult.data.success !== true ||
    !Array.isArray(
      commentsResult.data.comments
    )
  ) {
    setTownNowThreadModalMessage(
      "town_now_load_error"
    );
    return;
  }

  renderTownNowThreadModal(
    threadResult.data.thread,
    commentsResult.data.comments
  );
}

function closeTownNowThreadModal() {
  const modal =
    document.getElementById(
      "townNowThreadModal"
    );

  if (!modal) {
    return;
  }

  townNowThreadModalRequestSequence++;

  townNowCurrentModalThreadId =
    "";

  modal.classList.remove(
    "visible"
  );

  document.body.style.overflow =
    "";
}

function closeTownNowThreadModalOutside(
  event
) {
  if (
    event.target.id ===
    "townNowThreadModal"
  ) {
    closeTownNowThreadModal();
  }
}

document.addEventListener(
  "click",
  function(event) {
    const target =
      event.target &&
      typeof event.target.closest === "function"
        ? event.target
        : null;

    if (!target) {
      return;
    }

    if (
      target.closest(
        "#townNowReplyButton"
      )
    ) {
      submitTownNowReply();
      return;
    }

    const button =
      target.closest(
        "[data-town-now-thread-id]"
      );

    if (!button) {
      return;
    }

    openTownNowThreadModal(
      button.getAttribute(
        "data-town-now-thread-id"
      )
    );
  }
);

document.addEventListener(
  "input",
  function(event) {
    if (
      event.target &&
      event.target.id === "townNowReplyInput"
    ) {
      updateTownNowReplyButtonState();
    }
  }
);


// 街の掲示板 Phase4｜「ほかの地域を見る」で選択された市区町村名を、
// 現在地経路(resolveLocationHierarchyFromCoordinates())と全く同じ考え方
// (locality result自身のplace_id)でgooglePlaceIdへ解決する。Phase0で
// Production実機確認済みの順方向Geocoderの使い方(geocode({address:...}))
// をそのまま使い、新しいGoogle APIは追加しない。既存のGPS用関数
// (resolveAreaNameFromCoordinates()等)は一切変更しない、完全に独立した
// 関数。
//
// 沖縄限定の住所補完(", 沖縄県, 日本")は、現在の地域ピッカーUIが
// OKINAWA_MUNICIPALITY_TO_REGION_NAME(沖縄41市町村)のみを選択肢にしている
// ことに合わせた、今回のUI範囲内の一時的な補完。OKINAWA_MUNICIPALITY_TO_
// REGION_NAME自体はcommunityBoardPostsの地域IDには使わず、選択肢生成にしか
// 使わない(本部指示)。将来ピッカーが全国・世界対応になった時点で、この
// 補完文字列の組み立て方だけを見直せばよく、地域ID自体の設計
// (countryCode+googlePlaceId→Machinau regionId)には影響しない。
function resolveGooglePlaceIdForAreaName(
  areaName
) {
  return new Promise(
    function(resolve) {
      if (
        typeof google === "undefined" ||
        !google.maps ||
        !google.maps.Geocoder
      ) {
        resolve(null);
        return;
      }

      const timeoutId =
        setTimeout(
          function() {
            resolve(null);
          },
          AREA_NAME_RESOLUTION_TIMEOUT_MS
        );

      function findComponent(
        addressComponents,
        typeName
      ) {
        if (
          !Array.isArray(
            addressComponents
          )
        ) {
          return null;
        }

        return (
          addressComponents.find(
            function(component) {
              return (
                Array.isArray(
                  component.types
                ) &&
                component.types.includes(
                  typeName
                )
              );
            }
          ) ||
          null
        );
      }

      try {
        const geocoder =
          new google.maps.Geocoder();

        geocoder.geocode(
          {
            address:
              areaName +
              ", 沖縄県, 日本"
          },
          function(results, status) {
            clearTimeout(
              timeoutId
            );

            if (
              status !== "OK" ||
              !Array.isArray(results)
            ) {
              resolve(null);
              return;
            }

            const localityResult =
              results.find(
                function(result) {
                  return (
                    Array.isArray(result.types) &&
                    result.types.includes("locality") &&
                    typeof result.place_id === "string" &&
                    result.place_id !== ""
                  );
                }
              );

            if (!localityResult) {
              resolve(null);
              return;
            }

            const countryComponent =
              findComponent(
                localityResult.address_components,
                "country"
              );

            const localityComponent =
              findComponent(
                localityResult.address_components,
                "locality"
              );

            const countryCode =
              countryComponent &&
              typeof countryComponent.short_name === "string"
                ? countryComponent.short_name
                : "";

            const regionName =
              localityComponent &&
              typeof localityComponent.long_name === "string"
                ? localityComponent.long_name
                : areaName;

            if (countryCode === "") {
              resolve(null);
              return;
            }

            resolve(
              {
                googlePlaceId: localityResult.place_id,
                countryCode: countryCode,
                regionName: regionName,

                // 街の掲示板 Phase6｜このresolveGooglePlaceIdForAreaName()は
                // localityタイプのresultにしかマッチしないため、常に
                // "locality"で確定できる(community-board-post.htmlの
                // 現在地取得処理と同じ既存の考え方をそのまま踏襲、
                // 国・都道府県名の新規ハードコードではない)。
                administrativeLevel: "locality"
              }
            );
          }
        );
      } catch (error) {
        clearTimeout(
          timeoutId
        );

        resolve(null);
      }
    }
  );
}

// 街の掲示板 Phase10｜「ほかの地域を見る」の全国対応(都道府県＋市区町村検索)
// 用の新しい地域解決関数。Phase10-Aで実測した以下の結果を踏まえる：
//   ・渋谷区/墨田区/札幌市/八重瀬町 → locality型resultとして単体で取得できる
//   ・横浜市中区/大阪市北区 → locality型resultは存在せず、
//     sublocality_level_1型resultとしてのみ取得できる(区自身のplace_id)
//   ・都道府県を付けずに「中央区」等を検索すると、Googleが複数候補を
//     返さず1件へ黙って絞り込む場合がある(誤爆リスク実測済み)
// そのため、この関数は必ず「都道府県名＋街名」で検索し、返ってきた
// resultのadministrative_area_level_1が選択都道府県と一致するものだけを
// 候補とする(STEP8)。既存resolveGooglePlaceIdForAreaName()(沖縄県固定、
// locality限定、Phase10時点で唯一の呼び出し元だったloadCommunityBoard
// ForSelectedArea()がこちらの新関数を使うよう切り替わるため未使用になるが、
// 本部指示によりこの関数自体・OKINAWA_MUNICIPALITY_TO_REGION_NAME・
// 「マチナウからの提案」等の既存利用箇所は一切削除しない)とは完全に独立した
// 新規関数として追加する。
function resolveGooglePlaceIdForPrefectureAndAreaName(
  prefectureName,
  areaName
) {
  return new Promise(
    async function(resolve) {
      const safePrefectureName =
        typeof prefectureName === "string"
          ? prefectureName.trim()
          : "";

      const safeAreaName =
        typeof areaName === "string"
          ? areaName.trim()
          : "";

      if (
        safePrefectureName === "" ||
        safeAreaName === ""
      ) {
        resolve(null);
        return;
      }

      // ensureGoogleMapsLoaded()は失敗時も例外を投げず必ずresolveするため、
      // ここでもawaitするだけで安全に使える(既存триggerRegionTodayInfo()等
      // と同じ既存の考え方)。「ほかの地域を見る」はGPS取得より先に押される
      // 場合があり、地図セクションの遅延読み込みが未実行のままの可能性がある。
      await ensureGoogleMapsLoaded();

      if (
        typeof google === "undefined" ||
        !google.maps ||
        !google.maps.Geocoder
      ) {
        resolve(null);
        return;
      }

      const timeoutId =
        setTimeout(
          function() {
            resolve(null);
          },
          AREA_NAME_RESOLUTION_TIMEOUT_MS
        );

      function findComponent(
        addressComponents,
        typeName
      ) {
        if (
          !Array.isArray(
            addressComponents
          )
        ) {
          return null;
        }

        return (
          addressComponents.find(
            function(component) {
              return (
                Array.isArray(
                  component.types
                ) &&
                component.types.includes(
                  typeName
                )
              );
            }
          ) ||
          null
        );
      }

      try {
        const geocoder =
          new google.maps.Geocoder();

        // 街の掲示板 Phase10 STEP4｜検索文字列は「都道府県＋街名＋, 日本」に
        // 固定する(Phase10-Aで確認済みの、都道府県を付けない検索がGoogle側で
        // 黙って1件に絞り込まれてしまうリスクを避けるため)。
        const searchAddress =
          safePrefectureName +
          safeAreaName +
          ", 日本";

        geocoder.geocode(
          {
            address: searchAddress
          },
          function(results, status) {
            clearTimeout(
              timeoutId
            );

            if (
              status !== "OK" ||
              !Array.isArray(results) ||
              results.length === 0
            ) {
              resolve(null);
              return;
            }

            // 街の掲示板 Phase10 STEP8/STEP10｜results[0]を無条件採用せず、
            // country==JP かつ administrative_area_level_1が選択都道府県と
            // 一致するresultだけを候補にする(都道府県整合性確認)。
            const validCandidates =
              results.filter(
                function(result) {
                  const countryComponent =
                    findComponent(
                      result.address_components,
                      "country"
                    );

                  const prefectureComponent =
                    findComponent(
                      result.address_components,
                      "administrative_area_level_1"
                    );

                  const isJapan =
                    countryComponent &&
                    typeof countryComponent.short_name === "string" &&
                    countryComponent.short_name === "JP";

                  const prefectureMatches =
                    prefectureComponent &&
                    typeof prefectureComponent.long_name === "string" &&
                    prefectureComponent.long_name === safePrefectureName;

                  return (
                    isJapan &&
                    prefectureMatches
                  );
                }
              );

            // 街の掲示板 Phase10 STEP5｜locality優先、無ければ
            // sublocality_level_1(Phase10-Aで実測できたのはこの2種類のみ。
            // sublocalityは実データで確認していないため推測で追加しない)。
            const localityCandidate =
              validCandidates.find(
                function(result) {
                  return (
                    Array.isArray(result.types) &&
                    result.types.includes("locality")
                  );
                }
              );

            const subLocalityLevel1Candidate =
              validCandidates.find(
                function(result) {
                  return (
                    Array.isArray(result.types) &&
                    result.types.includes("sublocality_level_1")
                  );
                }
              );

            const level2Candidate =
              validCandidates.find(
                function(result) {
                  if (
                    !Array.isArray(result.types) ||
                    !result.types.includes("administrative_area_level_2")
                  ) {
                    return false;
                  }
                  const level2Component =
                    findComponent(
                      result.address_components,
                      "administrative_area_level_2"
                    );
                  const localityComponent =
                    findComponent(
                      result.address_components,
                      "locality"
                    );
                  return (
                    (level2Component &&
                      level2Component.long_name === safeAreaName) ||
                    (localityComponent &&
                      localityComponent.long_name === safeAreaName)
                  );
                }
              );

            // 町村など、種類(locality等)が想定と違っても、市区町村名が
            // そのまま一致する候補は採用する(恩納村で掲示板が開けない指摘への対応)。
            // 都道府県・国の一致だけでは採用しない。
            const namedCandidate =
              validCandidates.find(
                function(result) {
                  return (
                    Array.isArray(result.address_components) &&
                    result.address_components.some(
                      function(component) {
                        return (
                          component &&
                          component.long_name === safeAreaName &&
                          Array.isArray(component.types) &&
                          !component.types.includes("country") &&
                          !component.types.includes("administrative_area_level_1")
                        );
                      }
                    )
                  );
                }
              );

            const chosenResult =
              namedCandidate ||
              localityCandidate ||
              subLocalityLevel1Candidate ||
              level2Candidate;

            if (
              !chosenResult ||
              typeof chosenResult.place_id !== "string" ||
              chosenResult.place_id === ""
            ) {
              resolve(null);
              return;
            }

            const administrativeLevel =
              localityCandidate
                ? "locality"
                : subLocalityLevel1Candidate
                  ? "sublocality_level_1"
                  : "administrative_area_level_2";

            const countryComponent =
              findComponent(
                chosenResult.address_components,
                "country"
              );

            const countryCode =
              countryComponent &&
              typeof countryComponent.short_name === "string"
                ? countryComponent.short_name
                : "";

            let regionName =
              "";

            if (
              administrativeLevel === "locality" ||
              administrativeLevel === "administrative_area_level_2"
            ) {
              const localityComponent =
                findComponent(
                  chosenResult.address_components,
                  "locality"
                );

              regionName =
                localityComponent &&
                typeof localityComponent.long_name === "string" &&
                localityComponent.long_name !== ""
                  ? localityComponent.long_name
                  : safeAreaName;
            } else {
              // 街の掲示板 Phase10 STEP6｜sublocality_level_1(政令指定都市の
              // 区等)は、同じresult内のlocality(親市名)＋sublocality_level_1
              // (区名)を組み合わせる。Phase10-A実測(横浜市中区/大阪市北区)で、
              // この2つが同一result内の別コンポーネントとして重複なく
              // 存在することを確認済み。
              const parentCityComponent =
                findComponent(
                  chosenResult.address_components,
                  "locality"
                );

              const wardComponent =
                findComponent(
                  chosenResult.address_components,
                  "sublocality_level_1"
                );

              if (
                parentCityComponent &&
                typeof parentCityComponent.long_name === "string" &&
                wardComponent &&
                typeof wardComponent.long_name === "string"
              ) {
                regionName =
                  parentCityComponent.long_name +
                  wardComponent.long_name;
              }
            }

            if (
              countryCode === "" ||
              regionName === ""
            ) {
              resolve(null);
              return;
            }

            // 明日・週末フィードの地域情報取得にも使うため、選んだ結果の
            // 座標も一緒に返す(2026-11-17 追加。従来の利用側は無視する)。
            let resolvedLatitude =
              null;

            let resolvedLongitude =
              null;

            try {
              if (
                chosenResult.geometry &&
                chosenResult.geometry.location &&
                typeof chosenResult.geometry.location.lat === "function" &&
                typeof chosenResult.geometry.location.lng === "function"
              ) {
                resolvedLatitude =
                  chosenResult.geometry.location.lat();

                resolvedLongitude =
                  chosenResult.geometry.location.lng();
              }
            } catch (geometryError) {
              resolvedLatitude =
                null;

              resolvedLongitude =
                null;
            }

            resolve(
              {
                googlePlaceId: chosenResult.place_id,
                countryCode: countryCode,
                regionName: regionName,
                administrativeLevel: administrativeLevel,
                latitude: resolvedLatitude,
                longitude: resolvedLongitude
              }
            );
          }
        );
      } catch (error) {
        clearTimeout(
          timeoutId
        );

        resolve(null);
      }
    }
  );
}

// 「ほかの地域を見る」から選択された地域の掲示板を取得・描画する。
// 街の掲示板 Phase10｜全国対応に伴い、resolveGooglePlaceIdForAreaName()
// (沖縄県固定)からresolveGooglePlaceIdForPrefectureAndAreaName()
// (都道府県＋街名)へ切り替える。また、解決に失敗した場合の挙動も変更する：
// 従来は「まだ投稿がありません」で掲示板を表示する安全側フォールバックだったが、
// 全国自由入力では誤った街の掲示板を開いたと誤解されるリスクがあるため、
// 掲示板側には一切進まず、呼び出し元(検索フォーム)がエラー文言を表示できる
// よう戻り値で成否を返すだけにする(本部指示)。
// TOP・街ページ統合改善｜街を切り替えた瞬間に前の街の掲示板が見えないよう、始めに前の街の表示を消して
// 読み込み中の案内を出す。読み込みの順番が前後しても古い街の結果で上書きしないよう、communityBoardLoadSequence
// (現在地側の読み込みと共通)で最新の読み込みだけを描く(古い結果の時は "stale" を返し、呼び出し元は何もしない)。
// 選んだ街のスレッド(townNowThreadsList)も、ここで同じ街について読み込む。
async function loadCommunityBoardForSelectedArea(
  prefectureName,
  areaName
) {
  const requestSequence =
    ++communityBoardLoadSequence;

  showCommunityBoardLoading(
    areaName
  );

  let resolvedRegion =
    await resolveGooglePlaceIdForPrefectureAndAreaName(
      prefectureName,
      areaName
    );

  // 地域解決の一時的な失敗(Geocoderの混雑等)で掲示板エラーにしないよう、1回だけ再試行する。
  if (!resolvedRegion && requestSequence === communityBoardLoadSequence) {
    await new Promise(function(resolve) { setTimeout(resolve, 800); });
    if (requestSequence === communityBoardLoadSequence) {
      resolvedRegion =
        await resolveGooglePlaceIdForPrefectureAndAreaName(
          prefectureName,
          areaName
        );
    }
  }

  if (requestSequence !== communityBoardLoadSequence) {
    return "stale";
  }

  if (!resolvedRegion) {
    clearCommunityBoardLoading();
    return false;
  }

  // 地域から探す・街のURLでも、現在地と同じ地域情報(今日・明日・週末の
  // フィードの材料)を取得する。以前は現在地の経路でしか取得が始まらず、
  // 街を選んだ場合は明日・週末が「用意しています…」のまま終わらなかった
  // (2026-11-17 代表指摘で判明)。座標が取れた時だけ開始する。
  if (
    typeof resolvedRegion.latitude === "number" &&
    Number.isFinite(resolvedRegion.latitude) &&
    typeof resolvedRegion.longitude === "number" &&
    Number.isFinite(resolvedRegion.longitude)
  ) {
    triggerRegionTodayInfo(
      resolvedRegion.latitude,
      resolvedRegion.longitude,
      {
        countryCode: resolvedRegion.countryCode,
        countryName:
          resolvedRegion.countryCode === "JP" ? "日本" : "",
        regionKey: resolvedRegion.googlePlaceId,
        regionName: prefectureName,
        municipality: areaName
      },
      machinauSuggestionGpsSessionId
    );
  }

  loadTownNowThreadsForSelectedArea(
    resolvedRegion
  );

  let fetchResult =
    await fetchCommunityBoardPostsForCurrentArea(
      resolvedRegion.googlePlaceId,
      resolvedRegion.countryCode
    );

  if (fetchResult.loadFailed === true) {
    await new Promise(function(resolve) { setTimeout(resolve, 800); });
    if (requestSequence === communityBoardLoadSequence) {
      fetchResult =
        await fetchCommunityBoardPostsForCurrentArea(
          resolvedRegion.googlePlaceId,
          resolvedRegion.countryCode
        );
    }
  }

  if (requestSequence !== communityBoardLoadSequence) {
    return "stale";
  }

  renderCommunityBoardForCurrentArea(
    resolvedRegion.regionName,
    fetchResult.posts,
    true,
    fetchResult.imageUrl,
    resolvedRegion,
    fetchResult.loadFailed === true
  );

  return true;
}


// 指定した市町村名(areaName)の地域おすすめを取得・描画する共通処理。
// isManualSelectionは「ほかの地域を見る」からの選択かどうかのフラグで、
// userAreaName自体は一切書き換えない(GPS・地図・距離計算・店舗表示に影響なし)。
// Firestore取得に失敗しても、このセクションの表示を変えるだけで
// 他の機能(天気・地図・提案・ゲリラ情報・店舗カード等)には影響させない。
async function showRegionRecommendationsForArea(
  areaName,
  isManualSelection
) {
  const regionRecommendationHeading =
    document.getElementById(
      "regionRecommendationHeading"
    );

  if (
    !window.machinauDb ||
    typeof areaName !== "string" ||
    areaName === ""
  ) {
    return;
  }

  currentRegionRecommendationAreaName =
    areaName;

  // 旧「地域のおすすめ」表示へ切り替わったので、掲示板の言語切替用の
  // 地域名はクリアする(refreshCommunityBoardTextsForCurrentLanguage()が
  // 見出しを掲示板の文言で上書きしないようにする)。
  communityBoardDisplayedAreaName =
    "";

  isRegionRecommendationManualSelection =
    isManualSelection === true;

  isRegionRecommendationExpanded =
    false;

  if (regionRecommendationHeading) {
    regionRecommendationHeading.textContent =
      getMachinauTranslation(
        "region_recommendation_heading_dynamic",
        getCurrentMachinauLanguage()
      ).replace(
        "{AREA}",
        formatPlaceNameForCurrentLanguage(areaName)
      );
  }

  // 街の情報基盤 Phase1｜街を見るAI由来の「今」は、既に読み込み済みの
  // shops配列から同期的に取り出せるため、Firestore取得(下のtry節)の
  // 成否とは independent に先に計算しておく。regionRecommendationsの
  // 取得が失敗した場合でも、この「今」の情報だけは表示できるようにする
  // (既存機能を壊さない・段階的縮退の原則)。
  const aiAreaInformation =
    selectActiveAiAreaInformation(
      areaName
    );

  try {
    const querySnapshot =
      await window.machinauDb
        .collection("regionRecommendations")
        .where(
          "isPublished",
          "==",
          true
        )
        .where(
          "targetAreas",
          "array-contains",
          areaName
        )
        .orderBy("sortOrder")
        .get();

    const legacyArticles =
      querySnapshot.docs.map(
        function(documentSnapshot) {
          // Ver1.8 Phase1｜AIコンシェルジュが実データへ戻れるよう、
          // 既存のdocumentSnapshot.data()に加えてdocumentSnapshot.idも
          // 保持する(追加フィールドのみ、既存フィールド・呼び出し元の
          // 描画ロジックには一切影響しない)。
          // 多言語化 Phase D｜このアイテムがregionRecommendations由来で
          // あることを示す(submissions由来のAI情報と翻訳キャッシュの
          // 置き場所を区別するため)。
          return Object.assign(
            {
              id: documentSnapshot.id,
              sourceCollection: "regionRecommendations"
            },
            documentSnapshot.data()
          );
        }
      );

    // 街の情報基盤 Phase1｜同じ情報がregionRecommendations(人間が書いた
    // 中長期情報)とAI由来submissionsの両方にある場合の重複表示を避ける。
    // 複雑な判定はせず、websiteUrl完全一致(既存のgetSafeWebsiteUrl()で
    // 正規化済みの値同士の比較)のみで判定する。URLが無い記事同士は
    // 重複判定の対象にしない(誤って別々の情報を同一視しないため)。
    const legacyWebsiteUrls =
      new Set(
        legacyArticles
          .map(
            function(article) {
              return getSafeWebsiteUrl(
                article.websiteUrl
              );
            }
          )
          .filter(
            function(safeUrl) {
              return safeUrl !== "";
            }
          )
      );

    const dedupedAiAreaInformation =
      aiAreaInformation.filter(
        function(article) {
          const safeUrl =
            getSafeWebsiteUrl(
              article.websiteUrl
            );

          return (
            safeUrl === "" ||
            !legacyWebsiteUrls.has(
              safeUrl
            )
          );
        }
      );

    // 「街の今」(AI由来、安全・交通等を優先した並び)を先に、
    // 「中長期の地域情報」(regionRecommendations、既存のsortOrder順)を
    // 後に並べる。ユーザーからはひとつの「今知っておくといいこと」の
    // 一覧として見える(データ源の違いをUI上で分けない)。
    regionRecommendationArticles =
      dedupedAiAreaInformation.concat(
        legacyArticles
      );

    renderRegionRecommendationCards();
  } catch (error) {
    console.error(
      "地域のおすすめの取得に失敗しました：",
      error
    );

    // regionRecommendationsの取得だけが失敗した場合でも、既に計算済みの
    // AI由来の「今」があればそれだけは表示する(空配列に戻して消さない)。
    regionRecommendationArticles =
      aiAreaInformation;

    renderRegionRecommendationCards();
  }
}


// 街の情報基盤 Phase1｜街を見るAIが収集し、現在も有効(status:"approved"
// かつexpiresAt>now、既存のloadApprovedSubmissions()が取得する時点で
// この条件を満たすものしかshopsに入らない)と判定されているAI由来の
// 地域情報を、指定エリアぶんだけ取り出す。新しいFirestoreクエリ・
// 新しいFunctionは使わず、既に読み込み済みのshops配列をJavaScript側で
// 絞り込むだけ。将来マチナウAI自身が「(area)の今を見て」という形で
// 再利用できるよう、UI専用の使い捨て処理にせず独立した関数にする
// (関数名・置き場所は既存のselect...ForAiConcierge()系の命名・構成に合わせた)。
//
// 対象は「街を見るAIが自動収集・自動投稿した情報」のみ(postType:"admin"
// かつauthorType:"ai")。一般の店舗投稿・街の声はここには混ぜない
// (本部指示により今回は対象外、将来別途統合)。
//
// 並び順は、⚡「今知っておきたいこと」で既に使われている
// matchesAiConciergeImportantKeywords()(安全・ライフライン・交通・休業等の
// キーワード判定)をそのまま再利用し、安全・交通等に関わる情報を先に、
// それ以外は新しい順に並べる。同じキーワード判定ロジックを複製しない。
function selectActiveAiAreaInformation(
  areaName
) {
  if (
    typeof areaName !== "string" ||
    areaName === ""
  ) {
    return [];
  }

  return shops
    .filter(
      function(shop) {
        return (
          shop.postType === "admin" &&
          shop.authorType === "ai" &&
          shop.area === areaName
        );
      }
    )
    .sort(
      function(firstShop, secondShop) {
        const firstIsImportant =
          matchesAiConciergeImportantKeywords(
            firstShop
          );

        const secondIsImportant =
          matchesAiConciergeImportantKeywords(
            secondShop
          );

        if (
          firstIsImportant !==
          secondIsImportant
        ) {
          return firstIsImportant
            ? -1
            : 1;
        }

        return (
          getDateValue(
            secondShop.createdAt
          ) -
          getDateValue(
            firstShop.createdAt
          )
        );
      }
    )
    .map(
      function(shop) {
        // buildRegionRecommendationCardHtml()が読む項目(title/content/
        // websiteUrl/imageUrls)だけを持つ、既存regionRecommendations記事と
        // 同じ形のオブジェクトに変換する。regionNameは付けない(市町村名の
        // ラベルは「他の地域を見る」の見出し自体に既に出ているため)。
        return {
          // 初心回帰後の新トップ体験 Phase1｜以前の全配線調査で判明した
          // 不具合修正：idが無いとbuildAiConciergeCandidateFromRegionArticle()
          // のガード(article.idが無ければnullを返す)で弾かれ、街を見るAI
          // 由来のこの情報がregion_recommendation候補としてTerraへ一切
          // 届かなかった。新しいFirestoreフィールドは使わず、既存の
          // shop.firestoreIdをそのままidとして使う(表示用オブジェクトの
          // 他フィールドは無変更)。
          id:
            shop.firestoreId,

          // 多言語化 Phase D｜このアイテムがsubmissions(街を見るAI由来)で
          // あることを示す。翻訳表示時、regionRecommendationsとは別の
          // キャッシュ置き場所(shop.translatedMessages/translatedTitles、
          // Phase Bと共有)を参照するために使う。
          sourceCollection:
            "submissions",

          title:
            shop.title,

          content:
            shop.message,

          websiteUrl:
            shop.websiteUrl,

          imageUrls:
            shop.imageUrls
        };
      }
    );
}


// 初心回帰後の新トップ体験 Phase1｜「聞かせる」のではなく「気づかせる」。
// 会話を介さず、現在地×現在時刻×情報管理室から短い一言で直接届けるための
// 候補集約。新しいFirestore読み取り・新しいOpenAI呼び出しは一切行わず、
// 既にshops配列(getVisibleShops()が期限切れ・未承認を除外済み)から候補を
// 取り出す既存4関数(factual_info/official_today/traveler_suggestion/
// 一般店舗)をそのまま優先順に再利用するだけ。同じ店舗が複数の枠に重複
// 該当する場合はfirestoreId単位で先勝ちにする。regionRecommendation
// (地域のおすすめ)は既存の別セクションで既に表示されているため、今回の
// 「気づきの一言」には二重表示しない。
function selectAwarenessNoticesForCurrentArea() {
  if (
    typeof userAreaName !== "string" ||
    userAreaName === ""
  ) {
    return {
      headlineNotices: [],
      hasGeneralShopInfo: false
    };
  }

  const seenFirestoreIds =
    {};

  const headlineNotices =
    [];

  function addHeadlineNotices(
    shopList,
    kind
  ) {
    shopList.forEach(
      function(shop) {
        if (
          !shop.firestoreId ||
          seenFirestoreIds[shop.firestoreId]
        ) {
          return;
        }

        seenFirestoreIds[shop.firestoreId] =
          true;

        headlineNotices.push(
          {
            kind: kind,
            shop: shop
          }
        );
      }
    );
  }

  // 優先順位：1.知らないと困る(安全) 2.今しかない(お知らせ・イベント)
  // 3.知ってたら得する(街の発見)。一般店舗投稿は個別の一言にはせず、
  // 後述のhasGeneralShopInfoによる要約1行にまとめる(羅列を避けるため)。
  addHeadlineNotices(
    selectFactualImportantInfoCandidatesForAiConcierge(),
    "factual_info"
  );

  addHeadlineNotices(
    selectTodayMachinauCandidatesForAiConcierge(),
    "official_today"
  );

  // 「近くの『今』」Phase1修正｜Production実データ確認により、
  // selectAiConciergeCandidates()が返す候補には、本来のイベント/観光・体験
  // (category==="イベント"|"観光・体験"、街を見るAI由来)に加えて、
  // 「常設店舗広告」(shop.isPermanentAd===true、自動失効しない通常営業の
  // 店舗広告枠、無条件に埋め合わせとして混ざる)も含まれることを確認した。
  // 後者は「今日だけ」の情報ではないため、個別の「今日、○○やってるみたい」
  // という一言にはしない(isPermanentAd===trueを除外する)。この店舗広告は
  // 既にselectGeneralShopCandidatesForAiConcierge()経由でhasGeneralShopInfo
  // (一般店舗の要約導線)側に自然に含まれるため、情報自体は失われない。
  addHeadlineNotices(
    selectAiConciergeCandidates().filter(
      function(shop) {
        return shop.isPermanentAd !== true;
      }
    ),
    "traveler_suggestion"
  );

  const generalShopCandidates =
    selectGeneralShopCandidatesForAiConcierge();

  const streetDiscoveryCandidates =
    generalShopCandidates.filter(
      function(shop) {
        return shop.category === "街の発見";
      }
    );

  addHeadlineNotices(
    streetDiscoveryCandidates,
    "street_discovery"
  );

  const hasGeneralShopInfo =
    generalShopCandidates.some(
      function(shop) {
        return (
          shop.category !== "街の発見" &&
          !seenFirestoreIds[shop.firestoreId]
        );
      }
    );

  return {
    headlineNotices: headlineNotices,
    hasGeneralShopInfo: hasGeneralShopInfo
  };
}


// 種類ごとの短い一言テンプレートへ、実際のタイトルを差し込むだけ
// (OpenAI呼び出しなし、AIが文章を生成するわけではない)。
function buildAwarenessNoticeText(
  notice
) {
  const language =
    getCurrentMachinauLanguage();

  const title =
    typeof notice.shop.title === "string" &&
    notice.shop.title !== ""
      ? notice.shop.title
      : (
          typeof notice.shop.name === "string"
            ? notice.shop.name
            : ""
        );

  const templateKeyByKind =
    {
      factual_info: "awareness_notice_factual_info",
      official_today: "awareness_notice_official_today",
      traveler_suggestion: "awareness_notice_traveler_suggestion",
      street_discovery: "awareness_notice_street_discovery"
    };

  const templateKey =
    templateKeyByKind[notice.kind] ||
    "awareness_notice_official_today";

  return getMachinauTranslation(
    templateKey,
    language
  ).replace(
    "{TITLE}",
    title
  );
}


// 「気づきの一言」パネルの描画。GPSで現在地取得・更新された時にだけ
// getLocation()から呼ばれる(60秒タイマー等での自動再判定はしない)。
// タップ先は既存openShopModal()/scrollToShops()のみで、AIチャットへは
// 一切遷移させない。
// SNS街巡回(socialPatrol) Phase1｜本部指示による最小feature flag。
// 「実装できた」と「Productionで実際にSNSを巡回できた」は別物であり、
// 実地試験で意味のある話題を発見できると確認できるまで、一般旅行者の
// 画面には一切表示しない。falseの間はtriggerSocialPatrolForArea()自体を
// 呼び出さない(サーバー側api/moderate-submission.jsのmode:"socialPatrol"
// 自体は生きたまま、Claude Code側からの直接呼び出しによる実地試験は可能)。
// trueへ切り替えるのは本部の判断のみ。
const SOCIAL_PATROL_TRAVELER_DISPLAY_ENABLED =
  false;

// SNS街巡回(socialPatrol) Phase1｜GPS取得のたびに毎回このセッション内で
// 結果を保持し直す(古いGPSセッションの応答が後から届いても上書きしない
// よう、machinauSuggestionGpsSessionIdと同じ考え方でガードする)。
let currentSocialPatrolFindings =
  [];

let currentSocialPatrolChecked =
  false;

function renderAwarenessNotices() {
  const section =
    document.getElementById(
      "awarenessNoticesSection"
    );

  const list =
    document.getElementById(
      "awarenessNoticesList"
    );

  const emptyMessage =
    document.getElementById(
      "awarenessNoticesEmptyMessage"
    );

  if (
    !section ||
    !list ||
    !emptyMessage
  ) {
    return;
  }

  if (
    typeof userAreaName !== "string" ||
    userAreaName === ""
  ) {
    section.style.display =
      "none";

    return;
  }

  const language =
    getCurrentMachinauLanguage();

  const awarenessResult =
    selectAwarenessNoticesForCurrentArea();

  const itemsHtml =
    [];

  awarenessResult.headlineNotices.forEach(
    function(notice) {
      itemsHtml.push(
        '<button type="button" class="awareness-notice-item" data-action="detail" data-firestore-id="' +
        escapeHtml(notice.shop.firestoreId || "") +
        '">' +
        escapeHtml(
          buildAwarenessNoticeText(
            notice
          )
        ) +
        "</button>"
      );
    }
  );

  if (awarenessResult.hasGeneralShopInfo) {
    itemsHtml.push(
      '<button type="button" class="awareness-notice-item awareness-notice-shop-summary" data-action="scroll-shops">' +
      escapeHtml(
        getMachinauTranslation(
          "awareness_notice_shop_summary",
          language
        )
      ) +
      "</button>"
    );
  }

  // SNS街巡回(socialPatrol) Phase1｜見つかった話題は、SNS投稿本文の転載を
  // しないため既存openShopModal()等のタップ詳細は持たせず、非対話の
  // <p>としてそのまま追加する(タップ先が無いことをボタンにしない見た目で
  // 明示する)。findingsは既にサーバー側sanitizeSocialPatrolFinding()で
  // 検証済みの短文のみ。
  currentSocialPatrolFindings.forEach(
    function(finding) {
      itemsHtml.push(
        '<p class="awareness-notice-item awareness-notice-social">' +
        escapeHtml(finding.summary) +
        "</p>"
      );
    }
  );

  if (itemsHtml.length === 0) {
    list.innerHTML =
      "";

    // SNS巡回が実際に実行され(checked:true)、それでも何も見つからなかった
    // 場合だけ、SNSに言及した空メッセージへ切り替える。巡回が未実行/失敗
    // (checked:false)の場合は、取得していないものを「確認した」と
    // 表現しないため、既存の中立な空メッセージを維持する(本部指示)。
    emptyMessage.textContent =
      getMachinauTranslation(
        currentSocialPatrolChecked
          ? "awareness_notices_empty_social_checked"
          : "awareness_notices_empty",
        language
      );

    emptyMessage.style.display =
      "";

    section.style.display =
      "";

    return;
  }

  emptyMessage.style.display =
    "none";

  list.innerHTML =
    itemsHtml.join("");

  section.style.display =
    "";
}


// awarenessNoticesListへのクリックをイベント委譲で処理する。一覧を
// renderAwarenessNotices()が再描画するたびにリスナーを付け直す必要が
// ないよう、親要素固定のリスナーを1回だけ登録する。
function initializeAwarenessNoticesInteractions() {
  const list =
    document.getElementById(
      "awarenessNoticesList"
    );

  if (!list) {
    return;
  }

  list.addEventListener(
    "click",
    function(clickEvent) {
      const button =
        clickEvent.target.closest(
          ".awareness-notice-item"
        );

      if (!button) {
        return;
      }

      const action =
        button.getAttribute(
          "data-action"
        );

      if (action === "scroll-shops") {
        scrollToShops();

        return;
      }

      if (action === "detail") {
        const firestoreId =
          button.getAttribute(
            "data-firestore-id"
          );

        if (firestoreId) {
          openShopModal(
            firestoreId,
            "awareness"
          );
        }
      }
    }
  );
}


// SNS街巡回(socialPatrol) Phase1｜GPS取得/更新のたびに呼ぶ(移動だけでの
// 自動再取得はしない、既存の「近くの今」パネルと同じトリガー方針)。
// サーバー側(api/moderate-submission.js、mode:"socialPatrol")が地域単位の
// Firestoreキャッシュ(3時間)を持つため、同じ地域への短時間の連続アクセス
// でOpenAI呼び出しが重複することはない。応答が届いた時点でgpsSessionIdが
// 既に古くなっていれば(別の場所へ移動済み)、結果は反映しない。
async function triggerSocialPatrolForArea(
  areaName,
  gpsSessionId
) {
  try {
    const idToken =
      await getAnonymousIdTokenForLocationCollection();

    const response =
      await fetch(
        "/api/moderate-submission",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + idToken
          },

          body: JSON.stringify({
            mode: "socialPatrol",
            targetArea: areaName
          })
        }
      );

    let responseData =
      null;

    try {
      responseData =
        await response.json();
    } catch (jsonError) {
      return;
    }

    if (
      gpsSessionId !==
      machinauSuggestionGpsSessionId
    ) {
      // 応答が届く間に別の場所へ移動済み。古い地域の結果を今の画面へ
      // 反映しない。
      return;
    }

    if (
      !response.ok ||
      !responseData ||
      responseData.success !== true
    ) {
      // 失敗時は「巡回していない」既存の中立表示のまま何もしない
      // (取得できていないものを取得したように見せない)。
      return;
    }

    currentSocialPatrolChecked =
      responseData.checked === true;

    currentSocialPatrolFindings =
      Array.isArray(responseData.findings)
        ? responseData.findings
        : [];

    renderAwarenessNotices();
  } catch (error) {
    // SNS街巡回は補助機能のため、失敗しても「近くの今」の既存表示
    // (街を見るAI・店舗由来)には一切影響させない。
  }
}


// 広域region×localDate共有AI地域情報 Phase1(本番機能)＋Phase1 UI｜
// 「今日、この地域で起きていること」。ここではPhase1で実装済みの
// キャッシュ/Luna調査ロジック(mode:"regionTodayInfoGet"自体)には一切
// 触れず、既に返ってくるfindingsの取得・少数回polling・最小表示だけを
// 行う。既存の店舗・天気・読み物・cityInfo・おすすめ・AIコンシェルジュ等、
// 他のどの既存処理にも一切触れない・依存しない(失敗しても他機能に
// 影響させない設計は既存のtriggerSocialPatrolForArea()と同じ考え方)。
let currentRegionTodayInfoStatus =
  null;

let currentRegionTodayInfoFindings =
  [];

// 明日・週末フィード(2026-11-15 代表決定)｜明日と週末(土・日)の地域情報は
// 日付ごとに分けて保持する。値は { status, findings, localDate }。
// 今日の分は従来の currentRegionTodayInfo* をそのまま使う。
let regionTodayInfoByDay =
  { tomorrow: null, weekendSat: null, weekendSun: null };

let currentRegionTodayInfoMunicipality =
  "";

let isRegionTodayInfoExpanded =
  false;

// status:"generating"のときだけ短時間間隔で少数回だけ再取得する
// (無限pollingは行わない)。Luna生成は最大90秒程度かかり得るため、
// 生成が終わる前に諦めて「まだ届いていません」と誤読させないよう、
// 5秒間隔×20回(追加で最大100秒)まで待つ(2026-11-17 初回訪問者調査の指摘)。
// それでもreadyにならない場合はエラー表示にはせず、空の案内にする。
const REGION_TODAY_INFO_POLL_INTERVAL_MS =
  5000;

const REGION_TODAY_INFO_MAX_POLL_ATTEMPTS =
  20;

async function fetchRegionTodayInfoOnce(
  latitude,
  longitude,
  locationHierarchy,
  day
) {
  const idToken =
    await getAnonymousIdTokenForLocationCollection();

  const response =
    await fetch(
      "/api/moderate-submission",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + idToken
        },

        body: JSON.stringify({
          mode: "regionTodayInfoGet",
          latitude: latitude,
          longitude: longitude,
          countryCode: locationHierarchy.countryCode,
          countryName: locationHierarchy.countryName,
          regionKey: locationHierarchy.regionKey,
          regionName: locationHierarchy.regionName,
          municipality: locationHierarchy.municipality,
          day: typeof day === "string" && day !== "" ? day : "today",

          // 多言語化 Phase A｜独自の言語状態は作らず、既存の
          // getCurrentMachinauLanguage()をそのまま使う(本部指示)。
          language:
            getCurrentMachinauLanguage()
        })
      }
    );

  let responseData =
    null;

  try {
    responseData =
      await response.json();
  } catch (jsonError) {
    responseData =
      null;
  }

  // STEP 2-B 修正｜休止中・1日の上限は、理由だけを返す(画面は短い案内。自動で呼び直さない)。
  if (
    responseData &&
    responseData.success !== true &&
    (
      responseData.reason === "ai_generation_stopped" ||
      responseData.reason === "ai_generation_limited"
    )
  ) {
    return {
      status: "paused",
      reason: responseData.reason
    };
  }

  if (
    !response.ok ||
    !responseData ||
    responseData.success !== true
  ) {
    return null;
  }

  return responseData;
}

function waitForMilliseconds(
  milliseconds
) {
  return new Promise(
    function(resolve) {
      window.setTimeout(
        resolve,
        milliseconds
      );
    }
  );
}

// 多言語化 Phase A｜言語切替時に再取得するため、直近のGPS取得結果を
// 覚えておく(新しいGPS取得は発生させない、既存のuserLatitude/
// userLongitude等とは別に、regionTodayInfo専用の値として保持する)。
let lastRegionTodayInfoLatitude =
  null;

let lastRegionTodayInfoLongitude =
  null;

let lastRegionTodayInfoLocationHierarchy =
  null;

async function triggerRegionTodayInfo(
  latitude,
  longitude,
  locationHierarchy,
  gpsSessionId
) {
  if (
    !locationHierarchy ||
    typeof locationHierarchy.countryCode !== "string" ||
    locationHierarchy.countryCode === "" ||
    typeof locationHierarchy.regionKey !== "string" ||
    locationHierarchy.regionKey === "" ||
    typeof locationHierarchy.regionName !== "string" ||
    locationHierarchy.regionName === ""
  ) {
    // regionKey等が取得できなかった場合は静かに諦める(既存の
    // resolveLocationHierarchyFromCoordinates()の失敗時フォールバックと
    // 同じ考え方)。
    return;
  }

  // 明日・週末フィード｜地域が変わったら、日付ごとの保持と選択中の日付を
  // 初期化する(言語切替の再取得は同じ緯度経度のため、選択は維持される)。
  if (
    lastRegionTodayInfoLatitude !== latitude ||
    lastRegionTodayInfoLongitude !== longitude
  ) {
    regionTodayInfoByDay =
      { tomorrow: null, weekendSat: null, weekendSun: null };

    if (todayFeedDay !== "today") {
      todayFeedDay =
        "today";

      syncTodayFeedDateChips();
    }
  }

  lastRegionTodayInfoLatitude =
    latitude;

  lastRegionTodayInfoLongitude =
    longitude;

  lastRegionTodayInfoLocationHierarchy =
    locationHierarchy;

  currentRegionTodayInfoMunicipality =
    typeof locationHierarchy.municipality === "string"
      ? locationHierarchy.municipality
      : "";

  isRegionTodayInfoExpanded =
    false;

  currentRegionTodayInfoStatus =
    "loading";

  currentRegionTodayInfoFindings =
    [];

  renderRegionTodayInfo();

  try {
    for (
      let attemptIndex = 0;
      attemptIndex < REGION_TODAY_INFO_MAX_POLL_ATTEMPTS;
      attemptIndex += 1
    ) {
      if (
        gpsSessionId !==
        machinauSuggestionGpsSessionId
      ) {
        // 応答を待つ間に別の場所へ移動済み。古い地域の結果を今の画面へ
        // 反映しない。
        return;
      }

      const responseData =
        await fetchRegionTodayInfoOnce(
          latitude,
          longitude,
          locationHierarchy
        );

      if (
        gpsSessionId !==
        machinauSuggestionGpsSessionId
      ) {
        return;
      }

      if (!responseData) {
        currentRegionTodayInfoStatus =
          "error";

        renderRegionTodayInfo();
        renderCityNowGuidance();

        return;
      }

      if (responseData.status === "ready") {
        currentRegionTodayInfoStatus =
          "ready";

        currentRegionTodayInfoFindings =
          Array.isArray(responseData.findings)
            ? responseData.findings
            : [];

        renderRegionTodayInfo();
        renderCityNowGuidance();

        return;
      }

      if (responseData.status === "generating") {
        currentRegionTodayInfoStatus =
          "generating";

        renderRegionTodayInfo();

        if (
          attemptIndex <
          REGION_TODAY_INFO_MAX_POLL_ATTEMPTS - 1
        ) {
          await waitForMilliseconds(
            REGION_TODAY_INFO_POLL_INTERVAL_MS
          );

          continue;
        }

        // 少数回のpollingでもreadyにならなかった場合、エラーを大きく
        // 表示せず、このセクションだけ静かに非表示にする(本部指示)。
        currentRegionTodayInfoStatus =
          "error";

        renderRegionTodayInfo();
        renderCityNowGuidance();

        return;
      }

      // STEP 2-B 修正｜休止中・1日の上限：短い案内を出して終わる(呼び直さない)。
      if (responseData.status === "paused") {
        currentRegionTodayInfoStatus =
          "paused";

        renderRegionTodayInfo();
        renderCityNowGuidance();

        return;
      }

      // status:"error"等の想定外の応答も同様に静かに非表示にする。
      currentRegionTodayInfoStatus =
        "error";

      renderRegionTodayInfo();
      renderCityNowGuidance();

      return;
    }
  } catch (error) {
    // 広域地域情報は補助機能のため、失敗しても既存のTOP画面表示には
    // 一切影響させない。
    currentRegionTodayInfoStatus =
      "error";

    renderRegionTodayInfo();
    renderCityNowGuidance();
  }
}

// 明日・週末フィード｜指定した日付の地域情報を取得し、日付ごとの保持へ
// 入れる。取得の作法(少数回のpolling・失敗しても静かに終わる)は今日の
// triggerRegionTodayInfo と同じ。途中で地域が変わったら結果は捨てる。
async function fetchRegionTodayInfoForDay(day) {
  const latitude =
    lastRegionTodayInfoLatitude;

  const longitude =
    lastRegionTodayInfoLongitude;

  const locationHierarchy =
    lastRegionTodayInfoLocationHierarchy;

  if (
    latitude === null ||
    longitude === null ||
    !locationHierarchy
  ) {
    // 地域がまだ決まっていない時は、その日を「取得できない」として
    // 終える。「読み込み中」のまま残すと、画面が「用意しています…」から
    // 永遠に変わらなくなるため(2026-11-17)。
    regionTodayInfoByDay[day] =
      { status: "error", findings: [], localDate: "" };

    renderTodayFeed();

    return;
  }

  const existing =
    regionTodayInfoByDay[day];

  if (
    existing &&
    existing.status !== "error"
  ) {
    return;
  }

  regionTodayInfoByDay[day] =
    { status: "loading", findings: [], localDate: "" };

  renderTodayFeed();

  try {
    for (
      let attemptIndex = 0;
      attemptIndex < REGION_TODAY_INFO_MAX_POLL_ATTEMPTS;
      attemptIndex += 1
    ) {
      if (
        lastRegionTodayInfoLatitude !== latitude ||
        lastRegionTodayInfoLongitude !== longitude
      ) {
        return;
      }

      const responseData =
        await fetchRegionTodayInfoOnce(
          latitude,
          longitude,
          locationHierarchy,
          day
        );

      if (
        lastRegionTodayInfoLatitude !== latitude ||
        lastRegionTodayInfoLongitude !== longitude
      ) {
        return;
      }

      if (!responseData) {
        regionTodayInfoByDay[day] =
          { status: "error", findings: [], localDate: "" };

        renderTodayFeed();

        return;
      }

      if (responseData.status === "ready") {
        regionTodayInfoByDay[day] =
          {
            status: "ready",
            findings:
              Array.isArray(responseData.findings)
                ? responseData.findings
                : [],
            localDate:
              typeof responseData.localDate === "string"
                ? responseData.localDate
                : ""
          };

        renderTodayFeed();

        return;
      }

      if (responseData.status === "generating") {
        regionTodayInfoByDay[day] =
          { status: "generating", findings: [], localDate: "" };

        renderTodayFeed();

        if (
          attemptIndex <
          REGION_TODAY_INFO_MAX_POLL_ATTEMPTS - 1
        ) {
          await waitForMilliseconds(
            REGION_TODAY_INFO_POLL_INTERVAL_MS
          );

          continue;
        }

        regionTodayInfoByDay[day] =
          { status: "error", findings: [], localDate: "" };

        renderTodayFeed();

        return;
      }

      if (responseData.status === "paused") {
        regionTodayInfoByDay[day] =
          { status: "paused", findings: [], localDate: "" };

        renderTodayFeed();

        return;
      }

      regionTodayInfoByDay[day] =
        { status: "error", findings: [], localDate: "" };

      renderTodayFeed();

      return;
    }
  } catch (error) {
    regionTodayInfoByDay[day] =
      { status: "error", findings: [], localDate: "" };

    renderTodayFeed();
  }
}

// 選んだ見方に必要な日付の地域情報を、まだ無ければ取りに行く。
function ensureRegionTodayInfoForDay(dayKey) {
  if (dayKey === "tomorrow") {
    fetchRegionTodayInfoForDay("tomorrow");
  } else if (dayKey === "weekend") {
    getTodayFeedWeekendDayKeys().forEach(function(day) {
      fetchRegionTodayInfoForDay(day);
    });
  }
}

// 多言語化 Phase A｜言語切替のたびに新しいGPS取得は発生させず、直近の
// 緯度経度・地域階層情報をそのまま使って再取得する。取得先は既存の
// triggerRegionTodayInfo()そのもの(新しい取得経路は作らない)。サーバー側が
// 既にその言語の翻訳キャッシュを持っていれば、OpenAI翻訳APIは呼ばれず
// Firestoreの保存済み結果がそのまま返る(本部指示：言語切替のたびにAI翻訳
// APIを呼ばない)。GPSがまだ一度も成功していない場合は何もしない
// (regionTodayInfoセクション自体がまだ表示されていないため)。
function refreshRegionTodayInfoForCurrentLanguage() {
  if (
    lastRegionTodayInfoLatitude === null ||
    lastRegionTodayInfoLongitude === null ||
    !lastRegionTodayInfoLocationHierarchy
  ) {
    return;
  }

  triggerRegionTodayInfo(
    lastRegionTodayInfoLatitude,
    lastRegionTodayInfoLongitude,
    lastRegionTodayInfoLocationHierarchy,
    machinauSuggestionGpsSessionId
  );
}

// 多言語化 Phase B(店舗情報)｜「今、近くで楽しめる場所」で実際に画面に
// 表示されている店舗の説明文(shop.message)だけを、選択言語がja以外の
// ときだけまとめて1回のリクエストで翻訳取得する。日本語選択時は一切
// 呼び出さない(AI翻訳費0円)。既に翻訳済み・現在取得中の店舗は
// サーバー側で判断されるが、無駄なリクエスト自体を減らすため、
// クライアント側でも「まだ翻訳を持っていない店舗」だけに絞り込む。
// 同じ組み合わせ(言語＋店舗ID集合)を取得中は多重リクエストしない
// (shopTranslationFetchInFlightKeyによる簡易ガード)。
let shopTranslationFetchInFlightKey =
  null;

function refreshShopTranslationsIfNeeded() {
  const language =
    getCurrentMachinauLanguage();

  if (language === MACHINAU_DEFAULT_LANGUAGE) {
    return;
  }

  // 2026-11-07 G案｜店主の店舗カード(sp_)の紹介文は別の翻訳(storeProfileTranslationGet)。
  // 下の無料掲載の翻訳は shops に無い sp_ を対象にしない。
  requestStoreProfileTranslationsIfNeeded();

  const shopIdsNeedingTranslation =
    lastRenderedShopCardIds.filter(
      function(firestoreId) {
        const shop =
          shops.find(
            function(candidateShop) {
              return (
                candidateShop.firestoreId ===
                firestoreId
              );
            }
          );

        return (
          shop &&
          typeof shop.message === "string" &&
          shop.message.trim() !== "" &&
          !shopDescriptionTranslationFailedKeys.has(language + ":" + firestoreId) &&
          !(
            shop.translatedMessages &&
            typeof shop.translatedMessages[language] === "string" &&
            shop.translatedMessages[language] !== ""
          )
        );
      }
    );

  if (shopIdsNeedingTranslation.length === 0) {
    return;
  }

  const fetchKey =
    language +
    ":" +
    shopIdsNeedingTranslation
      .slice()
      .sort()
      .join(",");

  if (
    shopTranslationFetchInFlightKey ===
    fetchKey
  ) {
    // 同じ店舗集合・同じ言語のリクエストが既に進行中。
    return;
  }

  shopTranslationFetchInFlightKey =
    fetchKey;

  fetchShopTranslations(
    shopIdsNeedingTranslation,
    language
  )
    .then(
      function(translationsByShopId) {
        shopTranslationFetchInFlightKey =
          null;

        if (!translationsByShopId) {
          // 失敗：Loadingのまま止めず原文表示に戻す(30秒後に頼み直す)。
          markShopDescriptionTranslationFailed(
            shopIdsNeedingTranslation,
            language,
            true
          );
          renderShops();
          return;
        }

        let didUpdateAnyShop =
          false;

        Object.keys(
          translationsByShopId
        ).forEach(
          function(firestoreId) {
            const shop =
              shops.find(
                function(candidateShop) {
                  return (
                    candidateShop.firestoreId ===
                    firestoreId
                  );
                }
              );

            if (!shop) {
              return;
            }

            if (!shop.translatedMessages) {
              shop.translatedMessages =
                {};
            }

            shop.translatedMessages[language] =
              translationsByShopId[firestoreId];

            didUpdateAnyShop =
              true;
          }
        );

        // 応答に訳が無かった店舗はLoadingのまま止めず原文表示に戻す。
        const missingShopIds =
          shopIdsNeedingTranslation.filter(function(firestoreId) {
            return !(
              typeof translationsByShopId[firestoreId] === "string" &&
              translationsByShopId[firestoreId] !== ""
            );
          });

        if (missingShopIds.length > 0) {
          markShopDescriptionTranslationFailed(missingShopIds, language, true);
        }

        if (didUpdateAnyShop || missingShopIds.length > 0) {
          // 取得済みの翻訳をカード・モーダルへ反映するための再描画。
          // renderShops()は末尾で再度refreshShopTranslationsIfNeeded()を
          // 呼ぶが、今回取得した店舗は既にtranslatedMessagesを持つため、
          // shopIdsNeedingTranslationが空になり、無限ループにはならない。
          renderShops();
        }
      }
    )
    .catch(
      function(error) {
        // 店舗説明の翻訳は補助機能のため、失敗しても既存のTOP画面表示
        // (日本語原文の表示)には一切影響させない。Loadingのまま止めず
        // 原文表示に戻す(30秒後に頼み直す)。
        shopTranslationFetchInFlightKey =
          null;
        markShopDescriptionTranslationFailed(
          shopIdsNeedingTranslation,
          language,
          true
        );
        renderShops();
      }
    );
}

// ---- 2026-11-07 C案｜店舗の住所の案内 ----
// 住所は日本語のまま表示する(翻訳・外部の住所検索はしない)。日本語以外の表示では、
// 日本語の住所だと分かるように案内を添え、住所自体には lang="ja" を付ける。日本語の表示は従来どおり。
function getShopAddressHtml(address) {
  const language =
    getCurrentMachinauLanguage();

  // 日本語以外の表示では、番地の全角数字・全角ハイフンを半角にして読みやすくする
  // (住所の原文自体は変えない。表示だけの正規化)。
  const normalizeAddressDigits = function (text) {
    return String(text)
      .replace(/[０-９]/g, function (ch) {
        return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
      })
      .replace(/[－−]/g, "-");
  };

  if (language === MACHINAU_DEFAULT_LANGUAGE) {
    return escapeHtml(address);
  }

  // 2026-12-21 外部レビュー指摘｜住所が市区町村名だけ(無料掲載等)の場合は
  // 地名として表示言語に変換する。番地入りの住所は日本語表記のまま案内を添える。
  const trimmedAddress =
    typeof address === "string" ? address.trim() : "";
  if (
    trimmedAddress !== "" &&
    trimmedAddress.length <= 12 &&
    !/[0-9０-９\s\-]/.test(trimmedAddress)
  ) {
    const convertedAddress =
      formatPlaceNameForCurrentLanguage(trimmedAddress);
    if (convertedAddress !== trimmedAddress) {
      return escapeHtml(convertedAddress);
    }
  }

  // 2026-12-21 外部レビュー指摘｜「沖縄県那覇市…」のように都道府県・
  // 市区町村で始まる住所は、その部分だけでも表示言語に変換する
  // (番地以降は日本語のまま。変換表に無い地名は推測せず従来表示)。
  const addressPrefixMatch =
    trimmedAddress.match(/^(.{2,4}?[都道府県])?(.{1,8}?[市区町村])(.*)$/);
  if (addressPrefixMatch) {
    const prefecturePart = addressPrefixMatch[1] || "";
    const cityPart = addressPrefixMatch[2] || "";
    const restPart = addressPrefixMatch[3] || "";
    const convertedPrefecture =
      prefecturePart !== ""
        ? formatPlaceNameForCurrentLanguage(prefecturePart)
        : "";
    const convertedCity =
      formatPlaceNameForCurrentLanguage(cityPart, prefecturePart);
    if (
      convertedCity !== cityPart &&
      (prefecturePart === "" || convertedPrefecture !== prefecturePart)
    ) {
      const convertedPrefix =
        language === "en"
          ? [convertedCity, convertedPrefecture].filter(Boolean).join(", ")
          : convertedPrefecture + convertedCity;
      return (
        escapeHtml(convertedPrefix) +
        (restPart !== ""
          ? ' <span lang="ja">' + escapeHtml(normalizeAddressDigits(restPart)) + "</span>"
          : "")
      );
    }
  }

  return (
    '<span class="address-language-note">' +
    escapeHtml(getMachinauTranslation("shop_address_in_japanese_label", language)) +
    '</span><br><span lang="ja">' +
    escapeHtml(normalizeAddressDigits(address)) +
    "</span>"
  );
}

// 表示言語の訳(translatedMessages)があれば訳、無ければ原文。
function getShopDisplayMessage(shop, language) {
  return language !== MACHINAU_DEFAULT_LANGUAGE &&
    shop.translatedMessages &&
    typeof shop.translatedMessages[language] === "string" &&
    shop.translatedMessages[language] !== ""
    ? shop.translatedMessages[language]
    : shop.message;
}

// 2026-12-21 外部レビュー指摘｜カードの紹介文の訳がまだ無く、取得待ちの状態か。
// 取得待ちの間は原文(日本語)を出さず「読み込んでいます…」にする。
// 取得に失敗した店舗・原文の言語と表示言語が同じ店舗は原文のまま。
function isShopDescriptionTranslationPending(shop, language) {
  return (
    language !== MACHINAU_DEFAULT_LANGUAGE &&
    typeof shop.message === "string" &&
    shop.message.trim() !== "" &&
    shop.sourceLanguage !== language &&
    !(
      shop.translatedMessages &&
      typeof shop.translatedMessages[language] === "string" &&
      shop.translatedMessages[language] !== ""
    ) &&
    !shopDescriptionTranslationFailedKeys.has(language + ":" + shop.firestoreId)
  );
}

function getShopCardDisplayMessage(shop, language) {
  return isShopDescriptionTranslationPending(shop, language)
    ? getMachinauTranslation("shop_description_loading", language)
    : getShopDisplayMessage(shop, language);
}

// 翻訳取得に失敗した店舗を記録し、カードを原文表示に戻す。
// 無料掲載は少し後に一度だけ頼み直せるよう、記録は30秒で消す。
function markShopDescriptionTranslationFailed(firestoreIds, language, retryLater) {
  const keys =
    firestoreIds.map(function(firestoreId) {
      return language + ":" + firestoreId;
    });

  keys.forEach(function(key) {
    shopDescriptionTranslationFailedKeys.add(key);
  });

  const retryKeys =
    retryLater
      ? keys.filter(function(key) {
          return !shopDescriptionTranslationRetriedKeys.has(key);
        })
      : [];

  retryKeys.forEach(function(key) {
    shopDescriptionTranslationRetriedKeys.add(key);
  });

  if (retryKeys.length > 0) {
    setTimeout(function() {
      retryKeys.forEach(function(key) {
        shopDescriptionTranslationFailedKeys.delete(key);
      });

      if (getCurrentMachinauLanguage() === language) {
        renderShops();
      }
    }, 30000);
  }
}

// ---- 2026-11-07 G案｜店主の店舗カードの自動翻訳(紹介文・メニュー・ストーリー・営業時間注記) ----
// サーバー(storeProfileTranslationGet)が訳を保存・再利用し、原文が変わった時だけ訳し直す。
// 画面は表示中の店舗だけを頼み、訳が届くまで・失敗した時は原文のまま。
// 店名・住所は訳さない。
// 一覧の原文と同じ原文から作った訳だけを返す(一覧の再取得で紹介文が変わっていたら使わない)。
function getStoreProfileTranslatedMessages(store) {
  const translatedMessages =
    {};
  const entries =
    store && storeProfileDescriptionTranslations[store.id];

  if (!entries || typeof store.description !== "string") {
    return translatedMessages;
  }

  Object.keys(entries).forEach(function(language) {
    const entry =
      entries[language];

    if (
      entry &&
      entry.source === store.description &&
      store.sourceLanguage !== language &&
      typeof entry.description === "string" &&
      entry.description !== ""
    ) {
      translatedMessages[language] =
        entry.description;
    }
  });

  return translatedMessages;
}

// ストーリー・営業時間注記の訳。訳した時の原文と今の原文が一致する時だけ返す。
function getStoreProfileTranslatedText(translationsByStore, publicId, language, sourceText) {
  const entry =
    translationsByStore[publicId] && translationsByStore[publicId][language];

  return entry &&
    entry.source === sourceText &&
    typeof entry.text === "string" &&
    entry.text !== ""
    ? entry.text
    : "";
}

function readStoreProfileStorySource(store) {
  return store && store.custom && typeof store.custom.story === "string"
    ? store.custom.story.trim()
    : "";
}

function readStoreProfileHoursNoteSource(store) {
  return store &&
    store.businessHours &&
    typeof store.businessHours.note === "string"
    ? store.businessHours.note.trim()
    : "";
}

function findStoreProfileListStore(publicId) {
  for (const store of storeProfileListStores) {
    if (store && store.id === publicId) {
      return store;
    }
  }

  return null;
}

// 直近に描画したカードのうち、店主の店舗カードで表示言語の訳がまだ無い店舗だけをまとめて頼む。
function requestStoreProfileTranslationsIfNeeded() {
  const language =
    getCurrentMachinauLanguage();

  if (
    storeProfileTranslationInFlight ||
    !STORE_PROFILE_TRANSLATION_LANGUAGES.includes(language)
  ) {
    return;
  }

  const storeIds =
    lastRenderedShopCardIds
      .filter(function(publicId) {
        if (typeof publicId !== "string" || publicId.indexOf("sp_") !== 0) {
          return false;
        }

        const store =
          findStoreProfileListStore(publicId);

        if (
          store === null ||
          store.sourceLanguage === language ||
          storeProfileTranslationRequestedKeys.has(language + ":" + publicId)
        ) {
          return false;
        }

        const storySource =
          readStoreProfileStorySource(store);
        const hoursNoteSource =
          readStoreProfileHoursNoteSource(store);

        // 紹介文・ストーリー・営業時間注記のどれか1つでも訳が無ければ頼む
        // (同じ要求で全部届く。紹介文の訳だけある店舗のストーリーもこれで生成される)。
        return (
          (typeof store.description === "string" &&
            store.description.trim() !== "" &&
            !getStoreProfileTranslatedMessages(store)[language]) ||
          (storySource !== "" &&
            getStoreProfileTranslatedText(storeStoryTranslations, publicId, language, storySource) === "") ||
          (hoursNoteSource !== "" &&
            getStoreProfileTranslatedText(storeHoursNoteTranslations, publicId, language, hoursNoteSource) === "")
        );
      })
      .slice(0, STORE_PROFILE_TRANSLATION_MAX_STORES_PER_REQUEST);

  if (storeIds.length === 0) {
    return;
  }

  storeIds.forEach(function(publicId) {
    storeProfileTranslationRequestedKeys.add(language + ":" + publicId);
  });

  fetchStoreProfileTranslations(
    storeIds,
    language
  );
}

async function fetchStoreProfileTranslations(
  storeIds,
  language
) {
  storeProfileTranslationInFlight =
    true;

  let responseData =
    null;

  try {
    const idToken =
      await getAnonymousIdTokenForLocationCollection();

    const response =
      await fetch(
        "/api/moderate-submission",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + idToken
          },
          body: JSON.stringify({
            mode: "storeProfileTranslationGet",
            storeIds: storeIds,
            language: language
          })
        }
      );

    responseData =
      response.ok
        ? await response.json()
        : null;
  } catch (error) {
    // 翻訳は補助機能のため、失敗しても原文のまま表示を続ける。
    responseData =
      null;
  }

  storeProfileTranslationInFlight =
    false;

  if (
    !responseData ||
    responseData.success !== true
  ) {
    // 失敗・連打制限：原文のまま。頼み直しはしない。
    // Loadingのまま止めず原文表示に戻す。
    markShopDescriptionTranslationFailed(storeIds, language, false);
    renderShops();
    return;
  }

  const translations =
    responseData.translations && typeof responseData.translations === "object"
      ? responseData.translations
      : {};

  let didUpdate =
    false;

  storeIds.forEach(function(publicId) {
    const description =
      translations[publicId];
    const store =
      findStoreProfileListStore(publicId);

    if (
      store &&
      typeof description === "string" &&
      description !== ""
    ) {
      storeProfileDescriptionTranslations[publicId] =
        Object.assign({}, storeProfileDescriptionTranslations[publicId] || {}, {
          [language]: {
            source: store.description,
            description: description
          }
        });

      didUpdate = true;
    }
  });

  // メニューの訳も同じ応答で届く(モーダルの併記用)。原文の組が一致する項目だけが使われる。
  const menuTranslations =
    responseData.menuTranslations && typeof responseData.menuTranslations === "object"
      ? responseData.menuTranslations
      : {};

  storeIds.forEach(function(publicId) {
    const items =
      menuTranslations[publicId];

    if (Array.isArray(items) && items.length > 0) {
      storeMenuTranslations[publicId] =
        Object.assign({}, storeMenuTranslations[publicId] || {}, {
          [language]: items
        });

      didUpdate = true;
    }
  });

  // ストーリー・営業時間注記の訳も同じ応答で届く。頼んだ時点の原文と組で覚える。
  [
    ["storyTranslations", storeStoryTranslations, readStoreProfileStorySource],
    ["hoursNoteTranslations", storeHoursNoteTranslations, readStoreProfileHoursNoteSource]
  ].forEach(function(fieldConfig) {
    const fieldTranslations =
      responseData[fieldConfig[0]] && typeof responseData[fieldConfig[0]] === "object"
        ? responseData[fieldConfig[0]]
        : {};

    storeIds.forEach(function(publicId) {
      const text =
        fieldTranslations[publicId];
      const store =
        findStoreProfileListStore(publicId);
      const source =
        store ? fieldConfig[2](store) : "";

      if (
        typeof text === "string" &&
        text !== "" &&
        source !== ""
      ) {
        fieldConfig[1][publicId] =
          Object.assign({}, fieldConfig[1][publicId] || {}, {
            [language]: {
              source: source,
              text: text
            }
          });

        didUpdate = true;
      }
    });
  });

  // 生成中・後回しの店舗は、少し後に頼み直す(1店舗あたり最大3回。上限到達の日は頼まない)。
  const pendingStoreIds =
    responseData.limited !== true
      ? Array.from(new Set(
          (Array.isArray(responseData.pending) ? responseData.pending : [])
            .concat(Array.isArray(responseData.menuPending) ? responseData.menuPending : [])
        )).filter(function(publicId) {
          const key =
            language + ":" + publicId;

          return (
            storeIds.includes(publicId) &&
            (storeProfileTranslationRetryCounts.get(key) || 0) < STORE_PROFILE_TRANSLATION_MAX_RETRIES
          );
        })
      : [];

  pendingStoreIds.forEach(function(publicId) {
    const key =
      language + ":" + publicId;

    storeProfileTranslationRetryCounts.set(
      key,
      (storeProfileTranslationRetryCounts.get(key) || 0) + 1
    );
  });

  // 紹介文の訳が届かず、頼み直しもしない店舗はLoadingのまま止めず原文表示に戻す。
  const missingDescriptionStoreIds =
    storeIds.filter(function(publicId) {
      const store =
        findStoreProfileListStore(publicId);

      return (
        store &&
        typeof store.description === "string" &&
        store.description.trim() !== "" &&
        store.sourceLanguage !== language &&
        !pendingStoreIds.includes(publicId) &&
        !(
          storeProfileDescriptionTranslations[publicId] &&
          storeProfileDescriptionTranslations[publicId][language]
        )
      );
    });

  if (missingDescriptionStoreIds.length > 0) {
    markShopDescriptionTranslationFailed(
      missingDescriptionStoreIds,
      language,
      false
    );
  }

  // 訳の差し替え(カード・詳細は描き直しで translatedMessages を読む)。
  // 頼み済みの店舗は二度と頼まないので、描き直しが繰り返しにはならない。
  if (didUpdate || missingDescriptionStoreIds.length > 0) {
    renderShops();
  }

  if (pendingStoreIds.length > 0) {
    setTimeout(function() {
      pendingStoreIds.forEach(function(publicId) {
        storeProfileTranslationRequestedKeys.delete(language + ":" + publicId);
      });

      requestStoreProfileTranslationsIfNeeded();
    }, STORE_PROFILE_TRANSLATION_RETRY_DELAY_MS);
  }
}

async function fetchShopTranslations(
  firestoreIds,
  language
) {
  const idToken =
    await getAnonymousIdTokenForLocationCollection();

  const response =
    await fetch(
      "/api/moderate-submission",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + idToken
        },

        body: JSON.stringify({
          mode: "shopTranslationGet",
          firestoreIds: firestoreIds,
          language: language
        })
      }
    );

  let responseData =
    null;

  try {
    responseData =
      await response.json();
  } catch (jsonError) {
    return null;
  }

  if (
    !response.ok ||
    !responseData ||
    responseData.success !== true ||
    !responseData.translations ||
    typeof responseData.translations !== "object"
  ) {
    return null;
  }

  return responseData.translations;
}

// 多言語化 Phase D｜shopTranslationGetのtitle専用拡張。既存の
// fetchShopTranslations()(message専用、Phase B、無変更)とは別の
// リクエストとして送る(本部指示：titleが無いからといってmessageまで
// 再翻訳させない。逆にmessage取得のためだけにtitleリクエストを送らない)。
async function fetchShopTitleTranslations(
  firestoreIds,
  language
) {
  const idToken =
    await getAnonymousIdTokenForLocationCollection();

  const response =
    await fetch(
      "/api/moderate-submission",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + idToken
        },

        body: JSON.stringify({
          mode: "shopTranslationGet",
          titleFirestoreIds: firestoreIds,
          language: language
        })
      }
    );

  let responseData =
    null;

  try {
    responseData =
      await response.json();
  } catch (jsonError) {
    return null;
  }

  if (
    !response.ok ||
    !responseData ||
    responseData.success !== true ||
    !responseData.titleTranslations ||
    typeof responseData.titleTranslations !== "object"
  ) {
    return null;
  }

  return responseData.titleTranslations;
}

// 多言語化 Phase D｜regionRecommendations由来の記事のtitle/content翻訳を
// 取得する。新しいVercel Functionは作らず、既存/api/moderate-submissionへ
// mode追加で対応する(regionTodayInfoGet/cityInfoGet/shopTranslationGetと
// 同じ構成)。clientはfirestoreId(regionRecommendationsのdocument ID)と
// languageだけを送り、実際のtitle/content原文はサーバー側が
// regionRecommendationsから取得する(クライアント本文は信用しない)。
async function fetchRegionRecommendationTranslations(
  firestoreIds,
  language
) {
  const idToken =
    await getAnonymousIdTokenForLocationCollection();

  const response =
    await fetch(
      "/api/moderate-submission",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + idToken
        },

        body: JSON.stringify({
          mode: "regionRecommendationTranslationGet",
          firestoreIds: firestoreIds,
          language: language
        })
      }
    );

  let responseData =
    null;

  try {
    responseData =
      await response.json();
  } catch (jsonError) {
    return null;
  }

  if (
    !response.ok ||
    !responseData ||
    responseData.success !== true ||
    !responseData.translations ||
    typeof responseData.translations !== "object"
  ) {
    return null;
  }

  return responseData.translations;
}

// 多言語化 Phase D｜「地域のおすすめ」の未翻訳分をまとめて取得する。
// 対象を3系統に分ける：
// 1) regionRecommendations由来のtitle+content(このセクション専用の
//    新しいキャッシュ、regionRecommendationTranslationsCache)。
// 2) submissions由来のtitle(Phase Bのtranslated Messagesとは独立した
//    shop.translatedTitles、shopTranslationGetのtitleFirestoreIds経由)。
// 3) submissions由来のcontent(=shop.message)。Phase Bのtranslated
//    Messagesをそのまま参照するだけで、未取得ならPhase Bと全く同じ
//    fetchShopTranslations()を呼ぶ(新しい翻訳経路を作らない、同じ原文を
//    二重にOpenAIへ送らない)。
// 日本語選択時は何もしない(AI翻訳費0円)。
let regionRecommendationLegacyTranslationFetchInFlightKey =
  null;

let regionRecommendationAiTitleTranslationFetchInFlightKey =
  null;

function refreshRegionRecommendationTranslationsIfNeeded() {
  const language =
    getCurrentMachinauLanguage();

  if (language === MACHINAU_DEFAULT_LANGUAGE) {
    return;
  }

  const legacyArticleIdsNeedingTranslation =
    [];

  const aiArticleIdsNeedingTitleTranslation =
    [];

  const aiArticleIdsNeedingMessageTranslation =
    [];

  lastRenderedRegionRecommendationArticles.forEach(
    function(article) {
      if (article.sourceCollection === "regionRecommendations") {
        const cachedTranslationsForArticle =
          regionRecommendationTranslationsCache[article.id];

        const hasCachedTranslation =
          Boolean(
            cachedTranslationsForArticle &&
            cachedTranslationsForArticle[language]
          );

        if (!hasCachedTranslation) {
          legacyArticleIdsNeedingTranslation.push(
            article.id
          );
        }

        return;
      }

      if (article.sourceCollection === "submissions") {
        const shop =
          shops.find(
            function(candidateShop) {
              return (
                candidateShop.firestoreId ===
                article.id
              );
            }
          );

        if (!shop) {
          return;
        }

        const hasTranslatedTitle =
          shop.translatedTitles &&
          typeof shop.translatedTitles[language] === "string" &&
          shop.translatedTitles[language] !== "";

        if (
          !hasTranslatedTitle &&
          typeof shop.title === "string" &&
          shop.title.trim() !== ""
        ) {
          aiArticleIdsNeedingTitleTranslation.push(
            article.id
          );
        }

        const hasTranslatedMessage =
          shop.translatedMessages &&
          typeof shop.translatedMessages[language] === "string" &&
          shop.translatedMessages[language] !== "";

        if (
          !hasTranslatedMessage &&
          typeof shop.message === "string" &&
          shop.message.trim() !== ""
        ) {
          aiArticleIdsNeedingMessageTranslation.push(
            article.id
          );
        }
      }
    }
  );

  if (legacyArticleIdsNeedingTranslation.length > 0) {
    const fetchKey =
      language +
      ":" +
      legacyArticleIdsNeedingTranslation
        .slice()
        .sort()
        .join(",");

    if (
      regionRecommendationLegacyTranslationFetchInFlightKey !==
      fetchKey
    ) {
      regionRecommendationLegacyTranslationFetchInFlightKey =
        fetchKey;

      fetchRegionRecommendationTranslations(
        legacyArticleIdsNeedingTranslation,
        language
      )
        .then(
          function(translationsByArticleId) {
            regionRecommendationLegacyTranslationFetchInFlightKey =
              null;

            if (!translationsByArticleId) {
              return;
            }

            let didUpdateAnyArticle =
              false;

            Object.keys(
              translationsByArticleId
            ).forEach(
              function(articleId) {
                const translation =
                  translationsByArticleId[articleId];

                if (
                  !translation ||
                  typeof translation.title !== "string" ||
                  typeof translation.content !== "string"
                ) {
                  return;
                }

                if (!regionRecommendationTranslationsCache[articleId]) {
                  regionRecommendationTranslationsCache[articleId] =
                    {};
                }

                regionRecommendationTranslationsCache[articleId][language] =
                  translation;

                didUpdateAnyArticle =
                  true;
              }
            );

            if (didUpdateAnyArticle) {
              // Phase Bの店舗カードと同じ考え方：再描画時にrender...()が
              // 末尾で再度この関数を呼ぶが、取得済みの記事は既に
              // キャッシュを持つため対象から外れ、無限ループにはならない。
              renderRegionRecommendationCards();
            }
          }
        )
        .catch(
          function(error) {
            regionRecommendationLegacyTranslationFetchInFlightKey =
              null;
          }
        );
    }
  }

  if (aiArticleIdsNeedingTitleTranslation.length > 0) {
    const fetchKey =
      language +
      ":" +
      aiArticleIdsNeedingTitleTranslation
        .slice()
        .sort()
        .join(",");

    if (
      regionRecommendationAiTitleTranslationFetchInFlightKey !==
      fetchKey
    ) {
      regionRecommendationAiTitleTranslationFetchInFlightKey =
        fetchKey;

      fetchShopTitleTranslations(
        aiArticleIdsNeedingTitleTranslation,
        language
      )
        .then(
          function(titleTranslationsByShopId) {
            regionRecommendationAiTitleTranslationFetchInFlightKey =
              null;

            if (!titleTranslationsByShopId) {
              return;
            }

            let didUpdateAnyShop =
              false;

            Object.keys(
              titleTranslationsByShopId
            ).forEach(
              function(firestoreId) {
                const shop =
                  shops.find(
                    function(candidateShop) {
                      return (
                        candidateShop.firestoreId ===
                        firestoreId
                      );
                    }
                  );

                if (!shop) {
                  return;
                }

                if (!shop.translatedTitles) {
                  shop.translatedTitles =
                    {};
                }

                shop.translatedTitles[language] =
                  titleTranslationsByShopId[firestoreId];

                didUpdateAnyShop =
                  true;
              }
            );

            if (didUpdateAnyShop) {
              renderRegionRecommendationCards();
            }
          }
        )
        .catch(
          function(error) {
            regionRecommendationAiTitleTranslationFetchInFlightKey =
              null;
          }
        );
    }
  }

  if (aiArticleIdsNeedingMessageTranslation.length > 0) {
    // Phase Bのshop.translatedMessagesをそのまま共有するため、Phase Bの
    // fetchShopTranslations()・shop.translatedMessages書き込みロジックを
    // そのまま再利用する(新しい翻訳経路・新しいキャッシュを作らない)。
    // Phase Bの店舗一覧側のin-flightガード(shopTranslationFetchInFlightKey)
    // とは別のガードを使うが、実際の重複翻訳防止はサーバー側のtransaction
    // lock(claimShopTranslationGeneration)が担うため、ここでの多重リクエスト
    // 自体は安全側(コストは発生しない)。
    fetchShopTranslations(
      aiArticleIdsNeedingMessageTranslation,
      language
    )
      .then(
        function(translationsByShopId) {
          if (!translationsByShopId) {
            return;
          }

          let didUpdateAnyShop =
            false;

          Object.keys(
            translationsByShopId
          ).forEach(
            function(firestoreId) {
              const shop =
                shops.find(
                  function(candidateShop) {
                    return (
                      candidateShop.firestoreId ===
                      firestoreId
                    );
                  }
                );

              if (!shop) {
                return;
              }

              if (!shop.translatedMessages) {
                shop.translatedMessages =
                  {};
              }

              shop.translatedMessages[language] =
                translationsByShopId[firestoreId];

              didUpdateAnyShop =
                true;
            }
          );

          if (didUpdateAnyShop) {
            renderRegionRecommendationCards();
          }
        }
      )
      .catch(
        function(error) {
          // 街の情報の翻訳は補助機能のため、失敗しても既存表示には
          // 一切影響させない。
        }
      );
  }
}

// 件数を含む「もっと見る」ボタン文言。既存の翻訳方式は固定文言のみを
// 対象とするため、件数部分だけは既存の管理画面(例：admin-post.html
// existingImageNote)と同じ「翻訳済みの地の文＋数値の連結」方式で組み立てる。
function buildRegionTodayInfoShowMoreLabel(
  totalCount,
  language
) {
  const baseLabel =
    getMachinauTranslation(
      "region_today_info_show_more",
      language
    );

  return language === "ja"
    ? baseLabel + "（" + totalCount + "件）"
    : baseLabel + " (" + totalCount + ")";
}

// findingのsourceが実際に安全なhttp/httpsのURLである場合だけリンクを
// 出す(既存のgetSafeWebsiteUrl()をそのまま再利用、javascript:/data:等の
// 危険schemeはこの時点で自動的に除外される)。URLではない文字列(情報源の
// 名称のみ等)の場合はリンクを出さない。
function buildRegionTodayInfoCardHtml(
  finding,
  language
) {
  const htmlParts =
    [
      '<article class="region-today-info-card">'
    ];

  if (
    typeof finding.area === "string" &&
    finding.area.trim() !== ""
  ) {
    htmlParts.push(
      '<div class="region-today-info-area">' +
        escapeHtml(finding.area) +
        "</div>"
    );
  }

  if (
    typeof finding.name === "string" &&
    finding.name.trim() !== ""
  ) {
    htmlParts.push(
      '<h3 class="region-today-info-name">' +
        escapeHtml(finding.name) +
        "</h3>"
    );
  }

  const metaValues =
    [
      finding.time,
      finding.place
    ].filter(
      function(value) {
        return (
          typeof value === "string" &&
          value.trim() !== ""
        );
      }
    );

  if (metaValues.length > 0) {
    htmlParts.push(
      '<div class="region-today-info-meta">' +
        escapeHtml(
          metaValues.join(" / ")
        ) +
        "</div>"
    );
  }

  if (
    typeof finding.description === "string" &&
    finding.description.trim() !== ""
  ) {
    htmlParts.push(
      '<p class="region-today-info-description">' +
        escapeHtml(finding.description) +
        "</p>"
    );
  }

  const sourceUrl =
    getSafeWebsiteUrl(
      finding.source
    );

  if (sourceUrl !== "") {
    const linkLabel =
      finding.isOfficial === true
        ? getMachinauTranslation(
            "region_today_info_official_link",
            language
          )
        : getMachinauTranslation(
            "region_today_info_detail_link",
            language
          );

    htmlParts.push(
      '<a class="region-today-info-source-link" href="' +
        escapeHtml(sourceUrl) +
        '" target="_blank" rel="noopener noreferrer">' +
        escapeHtml(linkLabel) +
        "</a>"
    );
  }

  htmlParts.push("</article>");

  return htmlParts.join("");
}

const REGION_TODAY_INFO_INITIAL_VISIBLE_COUNT =
  3;

function renderRegionTodayInfo() {
  // 今日のフィード(03)は currentRegionTodayInfoFindings を直接読むため、再描画だけ予約する。
  queueTodayFeedRender();

  const section =
    document.getElementById(
      "regionTodayInfoSection"
    );

  const loadingElement =
    document.getElementById(
      "regionTodayInfoLoading"
    );

  const listElement =
    document.getElementById(
      "regionTodayInfoList"
    );

  const toggleButton =
    document.getElementById(
      "regionTodayInfoToggleButton"
    );

  if (
    !section ||
    !loadingElement ||
    !listElement ||
    !toggleButton
  ) {
    return;
  }

  if (
    currentRegionTodayInfoStatus === "loading" ||
    currentRegionTodayInfoStatus === "generating" ||
    currentRegionTodayInfoStatus === "paused"
  ) {
    section.style.display =
      "";

    loadingElement.style.display =
      "";

    // STEP 2-B 修正｜休止中・1日の上限の時は、読み込み中の文の代わりに短い案内を出す。
    loadingElement.textContent =
      getMachinauTranslation(
        currentRegionTodayInfoStatus === "paused"
          ? "region_today_info_paused"
          : "region_today_info_loading",
        getCurrentMachinauLanguage()
      );

    listElement.innerHTML =
      "";

    toggleButton.style.display =
      "none";

    return;
  }

  if (currentRegionTodayInfoStatus !== "ready") {
    // null(未取得)・error等はセクションごと静かに非表示にする
    // (本部指示：TOP全体にエラー表示を出さない)。
    section.style.display =
      "none";

    loadingElement.style.display =
      "none";

    listElement.innerHTML =
      "";

    toggleButton.style.display =
      "none";

    return;
  }

  loadingElement.style.display =
    "none";

  const validFindings =
    currentRegionTodayInfoFindings.filter(
      function(finding) {
        return (
          finding &&
          finding.isDateValid === true
        );
      }
    );

  if (validFindings.length === 0) {
    section.style.display =
      "none";

    listElement.innerHTML =
      "";

    toggleButton.style.display =
      "none";

    return;
  }

  // finding.areaと現在地municipalityが完全一致する場合だけ先頭側へ
  // 優先する(本部指示：曖昧な文字列類似判定・距離推測は行わない、
  // 安定ソートで元の順序自体は保つ)。
  const matchedFindings =
    [];

  const otherFindings =
    [];

  validFindings.forEach(
    function(finding) {
      if (
        currentRegionTodayInfoMunicipality !== "" &&
        finding.area ===
          currentRegionTodayInfoMunicipality
      ) {
        matchedFindings.push(
          finding
        );
      } else {
        otherFindings.push(
          finding
        );
      }
    }
  );

  const orderedFindings =
    matchedFindings.concat(
      otherFindings
    );

  const visibleCount =
    isRegionTodayInfoExpanded
      ? orderedFindings.length
      : Math.min(
          REGION_TODAY_INFO_INITIAL_VISIBLE_COUNT,
          orderedFindings.length
        );

  const language =
    getCurrentMachinauLanguage();

  listElement.innerHTML =
    orderedFindings
      .slice(0, visibleCount)
      .map(
        function(finding) {
          return buildRegionTodayInfoCardHtml(
            finding,
            language
          );
        }
      )
      .join("");

  section.style.display =
    "";

  if (
    orderedFindings.length >
    REGION_TODAY_INFO_INITIAL_VISIBLE_COUNT
  ) {
    toggleButton.style.display =
      "";

    toggleButton.textContent =
      isRegionTodayInfoExpanded
        ? getMachinauTranslation(
            "region_today_info_show_less",
            language
          )
        : buildRegionTodayInfoShowMoreLabel(
            orderedFindings.length,
            language
          );
  } else {
    toggleButton.style.display =
      "none";
  }
}

function initializeRegionTodayInfoInteractions() {
  const toggleButton =
    document.getElementById(
      "regionTodayInfoToggleButton"
    );

  if (!toggleButton) {
    return;
  }

  toggleButton.addEventListener(
    "click",
    function() {
      isRegionTodayInfoExpanded =
        !isRegionTodayInfoExpanded;

      renderRegionTodayInfo();
    }
  );
}


// 初心回帰後の新トップ体験 Phase1｜街情報ボタン。マチナウが全情報を旅行者へ
// 押し付けず、興味を持った人だけが自分で開く入口。既存データを無理に
// 3分類(地域・役所/商業施設/観光施設)へ当てはめず、実際にaiSources.
// sourceTypeで確実に区別できる2分類(行政/観光施設)だけを採用した
// (商業施設に相当する既存フィールドは無いため今回は見送り)。対象は
// 街を見るAIが自動収集した情報(authorType:"ai")のみで、既存の
// getSuggestionAreaPriorityRank()による地域絞り込みも他の候補選定と統一する。
function selectAreaInfoBySourceType(
  targetSourceType
) {
  if (
    typeof userAreaName !== "string" ||
    userAreaName === ""
  ) {
    return [];
  }

  return shops
    .filter(
      function(shop) {
        return (
          shop.postType === "admin" &&
          shop.authorType === "ai" &&
          shop.sourceType === targetSourceType &&
          getSuggestionAreaPriorityRank(shop) <= 2
        );
      }
    )
    .sort(
      function(firstShop, secondShop) {
        const areaPriorityDifference =
          getSuggestionAreaPriorityRank(firstShop) -
          getSuggestionAreaPriorityRank(secondShop);

        if (areaPriorityDifference !== 0) {
          return areaPriorityDifference;
        }

        return (
          getDateValue(secondShop.createdAt) -
          getDateValue(firstShop.createdAt)
        );
      }
    );
}


// 1分類ぶんのボタン+一覧を描画する。0件の場合はボタンごと非表示にする
// (情報が存在するように見せないため。既存regionRecommendationSection等の
// 「空なら非表示」という既存の慣習に合わせた)。戻り値はこの分類に表示する
//情報が1件以上あったかどうか。
function renderAreaInfoCategoryButton(
  buttonElementId,
  listElementId,
  targetSourceType
) {
  const button =
    document.getElementById(
      buttonElementId
    );

  const list =
    document.getElementById(
      listElementId
    );

  if (
    !button ||
    !list
  ) {
    return false;
  }

  const candidates =
    selectAreaInfoBySourceType(
      targetSourceType
    );

  if (candidates.length === 0) {
    button.style.display =
      "none";

    list.style.display =
      "none";

    list.innerHTML =
      "";

    return false;
  }

  button.style.display =
    "";

  // 現在地取得のたびに再判定するため、開閉状態は毎回閉じた状態へ戻す。
  list.style.display =
    "none";

  list.innerHTML =
    candidates
      .map(
        function(shop) {
          return (
            '<button type="button" class="awareness-notice-item" data-action="detail" data-firestore-id="' +
            escapeHtml(shop.firestoreId || "") +
            '">' +
            escapeHtml(shop.title || "") +
            "</button>"
          );
        }
      )
      .join("");

  return true;
}


// 街情報ボタン全体の描画。GPSで現在地取得・更新された時にだけ
// getLocation()から呼ばれる(awarenessNoticesと同じタイミング)。
function renderAreaInfoButtons() {
  const section =
    document.getElementById(
      "areaInfoSection"
    );

  if (!section) {
    return;
  }

  if (
    typeof userAreaName !== "string" ||
    userAreaName === ""
  ) {
    section.style.display =
      "none";

    return;
  }

  const hasRoleInfo =
    renderAreaInfoCategoryButton(
      "areaInfoRoleButton",
      "areaInfoRoleList",
      "行政"
    );

  const hasTourismInfo =
    renderAreaInfoCategoryButton(
      "areaInfoTourismButton",
      "areaInfoTourismList",
      "観光施設"
    );

  section.style.display =
    (hasRoleInfo || hasTourismInfo)
      ? ""
      : "none";
}


// トップ画面整理｜旧「近くの『今』」「気になることを聞く」の2枠を統合した
// 案内枠の表示制御。文言自体はdata-i18nの一括置換で言語切替に追従する
// (buildAwarenessNoticeText()のような動的組み立てが無いため、既存の
// renderAwarenessNotices()と違いswitchMachinauLanguage()側の再描画呼び出し
// は不要)。
// 広域region×localDate共有AI地域情報 Phase1 UI｜この帯は元々
// userAreaNameの有無だけで表示していたが、「下をチェック！」の主な誘導先が
// regionTodayInfo(今日、この地域で起きていること)になったため、
// regionTodayInfoが実際にready・かつ表示対象(isDateValid:trueの
// finding)が1件以上あるときだけ表示するよう条件を調整する(本部指示：
// 0件/error時に「届いているよ」と表示したままにしない)。文言自体は
// 変更しない。userAreaName確定直後(regionTodayInfo未確定)の初回呼び出しでは
// 非表示になるが、triggerRegionTodayInfo()側でregionTodayInfoが確定した
// 時点にも本関数を再度呼ぶため、確定後は正しく表示される。
function renderCityNowGuidance() {
  const section =
    document.getElementById(
      "cityNowGuidanceSection"
    );

  if (!section) {
    return;
  }

  const hasAreaName =
    typeof userAreaName === "string" &&
    userAreaName !== "";

  const hasReadyRegionTodayInfo =
    currentRegionTodayInfoStatus === "ready" &&
    Array.isArray(
      currentRegionTodayInfoFindings
    ) &&
    currentRegionTodayInfoFindings.some(
      function(finding) {
        return (
          finding &&
          finding.isDateValid === true
        );
      }
    );

  section.style.display =
    (
      hasAreaName &&
      hasReadyRegionTodayInfo
    )
      ? ""
      : "none";
}


// areaInfoButtonsContainerへのクリックをイベント委譲で処理する。
// カテゴリーボタン押下は対応する一覧の開閉のみ(新しい取得は発生しない、
// 既にrenderAreaInfoButtons()が組み立て済みのHTMLを表示/非表示にするだけ)。
// 一覧内の項目タップは既存openShopModal()による詳細表示のみで、
// AIチャットへは一切遷移させない。
function initializeAreaInfoInteractions() {
  const container =
    document.getElementById(
      "areaInfoButtonsContainer"
    );

  if (!container) {
    return;
  }

  container.addEventListener(
    "click",
    function(clickEvent) {
      const categoryButton =
        clickEvent.target.closest(
          ".area-info-category-button"
        );

      if (categoryButton) {
        const listId =
          categoryButton.getAttribute(
            "data-list-id"
          );

        const list =
          listId
            ? document.getElementById(listId)
            : null;

        if (list) {
          list.style.display =
            list.style.display === "none"
              ? ""
              : "none";
        }

        return;
      }

      const detailButton =
        clickEvent.target.closest(
          ".area-info-category-list .awareness-notice-item"
        );

      if (detailButton) {
        const firestoreId =
          detailButton.getAttribute(
            "data-firestore-id"
          );

        if (firestoreId) {
          openShopModal(
            firestoreId,
            "area_info"
          );
        }
      }
    }
  );
}


// userAreaName確定後にgetLocation()から呼ばれる、現在地由来の表示。
// getLocation()側の呼び出し方(loadRegionRecommendations(areaName))は
// Phase Cから変更しない。
async function loadRegionRecommendations(
  areaName
) {
  await showRegionRecommendationsForArea(
    areaName,
    false
  );
}


// 「ほかの地域を見る」の選択肢を、既存のOKINAWA_MUNICIPALITY_TO_REGION_NAME
// (無変更)から8広域グループの見出し付きで組み立てる。この定数自体は
// 一切書き換えない。
function buildRegionRecommendationAreaPickerHtml() {
  const groupNameToMunicipalities =
    {};

  Object.keys(
    OKINAWA_MUNICIPALITY_TO_REGION_NAME
  ).forEach(
    function(municipalityName) {
      const groupName =
        OKINAWA_MUNICIPALITY_TO_REGION_NAME[
          municipalityName
        ];

      if (!groupNameToMunicipalities[groupName]) {
        groupNameToMunicipalities[groupName] =
          [];
      }

      groupNameToMunicipalities[groupName].push(
        municipalityName
      );
    }
  );

  return Object.keys(groupNameToMunicipalities)
    .map(
      function(groupName) {
        const optionsHtml =
          groupNameToMunicipalities[groupName]
            .map(
              function(municipalityName) {
                return (
                  '<button type="button" class="region-recommendation-area-option" data-area="' +
                  escapeHtml(municipalityName) +
                  '">' +
                  escapeHtml(formatPlaceNameForCurrentLanguage(municipalityName)) +
                  "</button>"
                );
              }
            )
            .join("");

        return (
          '<div class="region-recommendation-area-group-title">' +
          escapeHtml(groupName) +
          "</div>" +
          optionsHtml
        );
      }
    )
    .join("");
}


// 街の掲示板 Phase10｜全国対応の都道府県選択に使う47都道府県の固定配列。
// 全国約1,700自治体マスタは作らず、Firestoreにも保存しない、クライアント
// だけの小さな定数(本部指示)。OKINAWA_MUNICIPALITY_TO_REGION_NAME・
// buildRegionRecommendationAreaPickerHtml()は削除せず、掲示板の地域選択
// UIから使われなくなるだけ(既存Phase4と同じ考え方)。
const JAPAN_PREFECTURES =
  [
    "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県",
    "茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県",
    "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県",
    "静岡県", "愛知県", "三重県", "滋賀県", "京都府", "大阪府", "兵庫県",
    "奈良県", "和歌山県", "鳥取県", "島根県", "岡山県", "広島県", "山口県",
    "徳島県", "香川県", "愛媛県", "高知県", "福岡県", "佐賀県", "長崎県",
    "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県"
  ];

// 街の掲示板 Phase10｜「ほかの地域を見る」の入口を、沖縄41市町村固定ボタン
// (buildRegionRecommendationAreaPickerHtml())から、都道府県選択＋市区町村
// 名入力の全国検索フォームへ差し替える。旅行者にlocality/sublocality_level_1
// 等のGoogle内部の行政レベルを意識させない、シンプルな2項目＋ボタンのみの
// 構成にする(本部指示)。
function buildCommunityBoardAreaSearchFormHtml() {
  const prefectureOptionsHtml =
    JAPAN_PREFECTURES
      .map(
        function(prefectureName) {
          return (
            '<option value="' +
            escapeHtml(prefectureName) +
            '">' +
            escapeHtml(formatPlaceNameForCurrentLanguage(prefectureName)) +
            "</option>"
          );
        }
      )
      .join("");

  return (
    '<div class="community-board-area-search-field">' +
      '<label for="communityBoardPrefectureSelect" data-i18n="community_board_prefecture_label">都道府県</label>' +
      '<select id="communityBoardPrefectureSelect" class="community-board-area-search-select">' +
        '<option value="" data-i18n="community_board_prefecture_placeholder">選択してください</option>' +
        prefectureOptionsHtml +
      "</select>" +
    "</div>" +
    '<div class="community-board-area-search-field">' +
      '<label for="communityBoardAreaNameInput" data-i18n="community_board_area_name_label">市区町村</label>' +
      '<select id="communityBoardAreaNameInput" class="community-board-area-search-select" disabled>' +
        '<option value="" data-i18n="community_board_area_name_select_placeholder_before">先に都道府県を選択してください</option>' +
      "</select>" +
    "</div>" +
    '<button type="button" id="communityBoardAreaSearchButton" class="location-button" data-i18n="community_board_area_search_button">この街を見る</button>' +
      '<p class="community-board-area-search-note" data-i18n="area_search_coverage_note">いま情報が集まっているのは沖縄県です。他の都道府県は、これから広げていきます。</p>' +
    '<p id="communityBoardAreaSearchError" class="community-board-area-search-error" style="display:none;"></p>'
  );
}


const regionRecommendationMoreButtonElement =
  document.getElementById(
    "regionRecommendationMoreButton"
  );

if (regionRecommendationMoreButtonElement) {
  regionRecommendationMoreButtonElement.addEventListener(
    "click",
    function() {
      isRegionRecommendationExpanded =
        true;

      renderRegionRecommendationCards();
    }
  );
}

const regionRecommendationListElement =
  document.getElementById(
    "regionRecommendationList"
  );

if (regionRecommendationListElement) {
  regionRecommendationListElement.addEventListener(
    "click",
    handleRegionRecommendationReadMoreClick
  );
}

const regionRecommendationAreaPickerElement =
  document.getElementById(
    "regionRecommendationAreaPicker"
  );

const regionRecommendationOtherAreaButtonElement =
  document.getElementById(
    "regionRecommendationOtherAreaButton"
  );

const regionRecommendationBackToCurrentButtonElement =
  document.getElementById(
    "regionRecommendationBackToCurrentButton"
  );

if (regionRecommendationAreaPickerElement) {
  // 街の掲示板 Phase10｜沖縄41市町村固定ボタン(buildRegionRecommendation
  // AreaPickerHtml())の代わりに、全国対応の都道府県＋市区町村検索フォームを
  // 描画する。showRegionRecommendationsForArea()・regionRecommendations
  // コレクション・admin-region-picks.html・OKINAWA_MUNICIPALITY_TO_
  // REGION_NAME・buildRegionRecommendationAreaPickerHtml()自体は一切削除
  // せず残す(呼ばれなくなるだけ、本部指示)。
  regionRecommendationAreaPickerElement.innerHTML =
    buildCommunityBoardAreaSearchFormHtml();

  const communityBoardPrefectureSelectElement =
    document.getElementById(
      "communityBoardPrefectureSelect"
    );

  const communityBoardAreaNameInputElement =
    document.getElementById(
      "communityBoardAreaNameInput"
    );

  // 街の掲示板 Phase10-B｜市区町村を自由入力からGeoloniaベースの静的な
  // 全国データ(japan-municitalities.js／JAPAN_MUNICIPALITIES_BY_PREFECTURE)
  // による選択式に変更。都道府県が選ばれるまでは無効化した状態にし、
  // resolveGooglePlaceIdForPrefectureAndAreaName()等の解決ロジックには
  // 一切手を入れない(渡す値が自由入力から選択式の文字列に変わるだけ)。
  function populateCommunityBoardAreaNameOptions(prefectureName) {
    if (!communityBoardAreaNameInputElement) {
      return;
    }

    communityBoardAreaNameInputElement.innerHTML =
      "";

    const municipalityNames =
      (typeof JAPAN_MUNICIPALITIES_BY_PREFECTURE !== "undefined" &&
        JAPAN_MUNICIPALITIES_BY_PREFECTURE[prefectureName]) ||
      null;

    if (!municipalityNames) {
      const placeholderOption =
        document.createElement("option");

      placeholderOption.value =
        "";

      placeholderOption.textContent =
        getMachinauTranslation(
          "community_board_area_name_select_placeholder_before",
          getCurrentMachinauLanguage()
        );

      communityBoardAreaNameInputElement.appendChild(
        placeholderOption
      );

      communityBoardAreaNameInputElement.disabled =
        true;

      return;
    }

    const placeholderOption =
      document.createElement("option");

    placeholderOption.value =
      "";

    placeholderOption.textContent =
      getMachinauTranslation(
        "community_board_area_name_select_placeholder_after",
        getCurrentMachinauLanguage()
      );

    communityBoardAreaNameInputElement.appendChild(
      placeholderOption
    );

    municipalityNames.forEach(
      function(municipalityName) {
        const municipalityOption =
          document.createElement("option");

        municipalityOption.value =
          municipalityName;

        municipalityOption.textContent =
          formatPlaceNameForCurrentLanguage(municipalityName, prefectureName);

        communityBoardAreaNameInputElement.appendChild(
          municipalityOption
        );
      }
    );

    communityBoardAreaNameInputElement.disabled =
      false;
  }

  if (communityBoardPrefectureSelectElement) {
    communityBoardPrefectureSelectElement.addEventListener(
      "change",
      function() {
        populateCommunityBoardAreaNameOptions(
          communityBoardPrefectureSelectElement.value
        );
      }
    );
  }

  const communityBoardAreaSearchButtonElement =
    document.getElementById(
      "communityBoardAreaSearchButton"
    );

  const communityBoardAreaSearchErrorElement =
    document.getElementById(
      "communityBoardAreaSearchError"
    );

  function showCommunityBoardAreaSearchError() {
    if (!communityBoardAreaSearchErrorElement) {
      return;
    }

    communityBoardAreaSearchErrorElement.textContent =
      getMachinauTranslation(
        "community_board_area_search_error",
        getCurrentMachinauLanguage()
      );

    communityBoardAreaSearchErrorElement.style.display =
      "";
  }

  function hideCommunityBoardAreaSearchError() {
    if (!communityBoardAreaSearchErrorElement) {
      return;
    }

    communityBoardAreaSearchErrorElement.style.display =
      "none";
  }

  // 街の掲示板 Phase10 STEP9｜解決に失敗した場合は掲示板API・投稿APIへは
  // 一切進まず、検索フォームの下にエラー文言を表示するだけにする
  // (誤った街の掲示板を開かない、本部指示)。二重送信防止のため、
  // 実行中はボタンを無効化する(community-board-post.htmlの既存submit
  // ボタン無効化と同じ考え方)。
  async function handleCommunityBoardAreaSearchSubmit() {
    if (
      !communityBoardAreaSearchButtonElement ||
      communityBoardAreaSearchButtonElement.disabled
    ) {
      return;
    }

    hideCommunityBoardAreaSearchError();

    const selectedPrefectureName =
      communityBoardPrefectureSelectElement
        ? communityBoardPrefectureSelectElement.value
        : "";

    const enteredAreaName =
      communityBoardAreaNameInputElement
        ? communityBoardAreaNameInputElement.value.trim()
        : "";

    if (
      selectedPrefectureName === "" ||
      enteredAreaName === ""
    ) {
      showCommunityBoardAreaSearchError();
      return;
    }

    // 広告実証前 GA4最低限行動計測｜検索を実行した時点(入力検証を通過し、
    // 実際に地域解決を開始する瞬間)で1回だけ送信する。解決の成否は問わない。
    // 自由記述本文等の大量送信は避け、都道府県名と入力された市区町村名
    // だけを送る。
    sendMachinauAnalyticsEvent(
      "region_search",
      {
        prefecture: selectedPrefectureName,
        search_term: enteredAreaName
      }
    );

    // 地域から探す｜選んだ市区町村の店舗・施設を、既存の店舗カード
    // (#shopsSection)へ出す。読み込み済みのshops配列を絞るだけで、
    // Google等の外部APIは呼ばない(掲示板側の解決とは独立)。
    setSelectedShopRegion(
      selectedPrefectureName,
      enteredAreaName
    );

    communityBoardAreaSearchButtonElement.disabled =
      true;

    const succeeded =
      await loadCommunityBoardForSelectedArea(
        selectedPrefectureName,
        enteredAreaName
      );

    communityBoardAreaSearchButtonElement.disabled =
      false;

    // 読み込みの間に別の街へ切り替わった(古い結果)時は、画面に触れない。
    if (succeeded === "stale") {
      return;
    }

    if (succeeded) {
      regionRecommendationAreaPickerElement.style.display =
        "none";

      // まずその街の店舗・施設を見せる(掲示板はその下に既存どおり表示)。
      // 見出し「○○で楽しめる場所」が固定ヘッダー(.top-bar)に隠れない
      // よう、ヘッダーの高さ分だけ上に余白を取ってスクロールする。
      // TOP・街ページ統合改善｜街のスレッドへの入口(楽しみ方の④・ヒーロー「今いる街の情報」)から
      // 開いた時は、選んだ街のスレッド(#townNowThreadsSection)へ移る。
      // 16項目④｜街の掲示板のカードから開いた時は、選んだ街の掲示板(#regionRecommendationSection)へ移る。
      const scrollTargetIdForRegion =
        pendingAreaSelectionScrollTargetId || "shopsSection";

      pendingAreaSelectionScrollTargetId =
        "";

      const shopsSectionForRegion =
        document.getElementById(
          scrollTargetIdForRegion
        );

      if (shopsSectionForRegion) {
        const topBarElement =
          document.querySelector(
            ".top-bar"
          );

        const topBarHeight =
          topBarElement
            ? topBarElement.offsetHeight
            : 0;

        window.scrollTo(
          {
            top:
              shopsSectionForRegion.getBoundingClientRect().top +
              window.scrollY -
              topBarHeight -
              8,
            behavior: "smooth"
          }
        );
      }
    } else if (
      typeof JAPAN_MUNICIPALITIES_BY_PREFECTURE !== "undefined" &&
      Array.isArray(
        JAPAN_MUNICIPALITIES_BY_PREFECTURE[selectedPrefectureName]
      ) &&
      JAPAN_MUNICIPALITIES_BY_PREFECTURE[selectedPrefectureName].includes(
        enteredAreaName
      )
    ) {
      // 2026-12-21修正｜市区町村は選択肢から選ばれているので「街を確認
      // できませんでした」とは言わない。掲示板側の解決に失敗しても、
      // 選んだ街の店舗・施設は表示済みなので、そちらへ案内する。
      hideCommunityBoardAreaSearchError();
      regionRecommendationAreaPickerElement.style.display =
        "none";
      const shopsSectionForSelectedRegion =
        document.getElementById("shopsSection");
      if (shopsSectionForSelectedRegion) {
        const topBarElementForSelectedRegion =
          document.querySelector(".top-bar");
        const topBarHeightForSelectedRegion =
          topBarElementForSelectedRegion
            ? topBarElementForSelectedRegion.offsetHeight
            : 0;
        window.scrollTo({
          top:
            shopsSectionForSelectedRegion.getBoundingClientRect().top +
            window.scrollY -
            topBarHeightForSelectedRegion -
            8,
          behavior: "smooth"
        });
      }
    } else {
      showCommunityBoardAreaSearchError();

      // 街の掲示板 停止防止｜選んだ地域を確認できなかった時は、掲示板が表示されて
      // いない(投稿先の街が確定していない)限り投稿リンクを出さない
      // (「今いる街について投稿する」から現在地の判定へ進ませない)。
      const communityBoardPostLinkElement =
        document.getElementById(
          "communityBoardPostLink"
        );

      if (
        communityBoardPostLinkElement &&
        communityBoardDisplayedAreaName === ""
      ) {
        communityBoardPostLinkElement.style.display =
          "none";
      }
    }
  }

  if (communityBoardAreaSearchButtonElement) {
    communityBoardAreaSearchButtonElement.addEventListener(
      "click",
      handleCommunityBoardAreaSearchSubmit
    );
  }

  if (communityBoardAreaNameInputElement) {
    communityBoardAreaNameInputElement.addEventListener(
      "keydown",
      function(event) {
        if (event.key === "Enter") {
          event.preventDefault();
          handleCommunityBoardAreaSearchSubmit();
        }
      }
    );
  }
}

// 地域の選択欄を開く時、表示中の地域があれば選択欄に反映する
// (開くたび未選択に戻って見える問題の修正。2026-11-17 初回訪問者調査の指摘)。
function syncAreaSearchFormToSelectedRegion() {
  if (!selectedShopRegion) {
    return;
  }

  const prefectureSelectElement =
    document.getElementById(
      "communityBoardPrefectureSelect"
    );

  const areaSelectElement =
    document.getElementById(
      "communityBoardAreaNameInput"
    );

  if (!prefectureSelectElement || !areaSelectElement) {
    return;
  }

  if (
    prefectureSelectElement.value !==
    selectedShopRegion.prefectureName
  ) {
    prefectureSelectElement.value =
      selectedShopRegion.prefectureName;

    // 市区町村の選択肢は都道府県の change で作り直される。
    prefectureSelectElement.dispatchEvent(
      new Event("change")
    );
  }

  if (
    areaSelectElement.value !==
    selectedShopRegion.municipalityName
  ) {
    areaSelectElement.value =
      selectedShopRegion.municipalityName;
  }
}

if (
  regionRecommendationOtherAreaButtonElement &&
  regionRecommendationAreaPickerElement
) {
  regionRecommendationOtherAreaButtonElement.addEventListener(
    "click",
    function() {
      regionRecommendationAreaPickerElement.style.display =
        regionRecommendationAreaPickerElement.style.display ===
        "none"
          ? "block"
          : "none";

      if (
        regionRecommendationAreaPickerElement.style.display !==
        "none"
      ) {
        syncAreaSearchFormToSelectedRegion();
      }
    }
  );
}

if (regionRecommendationBackToCurrentButtonElement) {
  regionRecommendationBackToCurrentButtonElement.addEventListener(
    "click",
    function() {
      clearSelectedShopRegion();

      // 街の掲示板 Phase3｜「現在地のおすすめに戻る」は、現在地の主表示が
      // 掲示板へ切り替わったことに合わせて、直近に解決済みのgooglePlaceId等
      // (loadCommunityBoardForCurrentArea()が保持)を使って現在地の掲示板へ
      // 戻す。showRegionRecommendationsForArea()自体は変更しない。
      if (
        currentCommunityBoardGooglePlaceId !== ""
      ) {
        // loadCommunityBoardForCurrentArea()は内部でisManualSelection:false
        // を渡すため、「戻る」ボタン・投稿リンクの表示状態も正しく現在地
        // 表示用に戻る。
        loadCommunityBoardForCurrentArea(
          currentCommunityBoardGooglePlaceId,
          currentCommunityBoardCountryCode,
          currentCommunityBoardRegionName
        );
      } else if (
        typeof userAreaName === "string" &&
        userAreaName !== ""
      ) {
        showRegionRecommendationsForArea(
          userAreaName,
          false
        );
      }
    }
  );
}


// TOPヒーロー緊急変更｜新ヒーローの4入口(#heroActionToday/#heroActionNearby/
// #heroActionArea/#heroActionReads)を、既存の各セクション・既存処理へ
// 接続する。新しい機能・新しいGPS/地域選択ロジックは一切作らず、
// 既存の該当要素をsmooth scrollまたはclick代理実行するだけの薄い配線。
// ヒーロー・現在地導線改善｜ボタン名と到着先を一致させる
// (今いる街の情報→#cityInfoSection、近くで楽しめる場所→#shopsSection、
// 地域から探す→地域選択、マチナウ読みもの→#columnEntrySection)。
// 現在地が必要な入口は、未取得ならGPSを勝手に取り直さず現在地ボタンへ
// 案内し、取得済みなら保存・適用済みの現在地のまま目的地へ移動する。
// ヒーロー・現在地導線改善｜現在地取得の唯一の入口。現在地ボタン
// (#locationButton)と画面下部「見つける」([data-location-trigger])の両方が
// この関数を使う(現在地取得ロジック自体はgetLocation()のまま複製しない)。
// inline onclickをやめ、app.js側で登録する。app.jsの準備前に押された
// 場合は、index.html<head>の小さなスクリプトが記録した早押しを、準備完了
// 直後に1回だけ実行する(ReferenceErrorを出さず、早押しも捨てない)。
function machinauStartLocation() {
  // 地域から探す｜現在地を押したら店舗カードを現在地(15km)側へ戻す。
  // 戻すのは取得に成功した時だけ(getLocation() の成功時)。失敗した時は選んでいた街(店舗・スレッド・掲示板)をそのまま残す。
  ensureGoogleMapsLoaded();
  getLocation();

  // 押した反応が目に見えるように、位置情報パネル(ヒーローの現在地カード)へ
  // 移動する(2026-11-15 運営決定)。取得だけが裏で始まると、何も起きていない
  // ように見えるため。
  const locationHeading =
    document.getElementById("locationHeading");

  if (locationHeading) {
    locationHeading.scrollIntoView(
      {
        behavior: "smooth",
        block: "start"
      }
    );
  }
}

document
  .querySelectorAll(
    "[data-location-trigger]"
  )
  .forEach(
    function(element) {
      element.addEventListener(
        "click",
        machinauStartLocation
      );
    }
  );

if (window.machinauPendingLocationRequest) {
  window.machinauPendingLocationRequest =
    false;

  document
    .querySelectorAll(
      "[data-location-trigger][aria-busy]"
    )
    .forEach(
      function(element) {
        element.removeAttribute(
          "aria-busy"
        );
      }
    );

  machinauStartLocation();
}

// 現在地(GPS取得または30分以内の保存位置の復元)が適用済みか。
function isMachinauLocationAcquired() {
  return (
    userLatitude !== null &&
    userLongitude !== null
  );
}

// 現在地が必要な入口を現在地未取得で押した場合は、GPSを裏で勝手に
// 取り直さず、ヒーローの「現在地を取得する」へ案内する。
function guideToMachinauLocationButton() {
  const locationButtonElement =
    document.getElementById(
      "locationButton"
    );

  if (!locationButtonElement) {
    return;
  }

  const locationCardElement =
    locationButtonElement.closest(".location-card") ||
    locationButtonElement;

  locationCardElement.scrollIntoView(
    {
      behavior: "smooth",
      block: "center"
    }
  );

  try {
    locationButtonElement.focus(
      {
        preventScroll: true
      }
    );
  } catch (error) {
    // フォーカスできない環境でも案内(スクロール・強調)は続ける。
  }

  locationButtonElement.classList.remove(
    "location-button-attention"
  );

  // アニメーションをやり直すため、クラスの付け直しを次の描画へ回す。
  window.requestAnimationFrame(
    function() {
      locationButtonElement.classList.add(
        "location-button-attention"
      );
    }
  );

  window.setTimeout(
    function() {
      locationButtonElement.classList.remove(
        "location-button-attention"
      );
    },
    2600
  );
}

let heroActionPendingSectionObserver =
  null;

// 目的のセクションが表示中ならスクロールする。現在地は取得済みだが
// 地域の特定がまだ終わっていない等で非表示の場合は、表示された時点で
// スクロールする(最大20秒)。その間は現在地カード(取得状況の表示)へ
// 移動しておく。GPSは再取得しない。
function scrollToHeroActionSection(
  sectionId
) {
  const targetSection =
    document.getElementById(
      sectionId
    );

  if (!targetSection) {
    return;
  }

  if (heroActionPendingSectionObserver) {
    heroActionPendingSectionObserver.disconnect();
    heroActionPendingSectionObserver =
      null;
  }

  if (targetSection.style.display !== "none") {
    targetSection.scrollIntoView(
      {
        behavior: "smooth",
        block: "start"
      }
    );
    return;
  }

  const locationButtonElement =
    document.getElementById(
      "locationButton"
    );

  if (locationButtonElement) {
    (
      locationButtonElement.closest(".location-card") ||
      locationButtonElement
    ).scrollIntoView(
      {
        behavior: "smooth",
        block: "center"
      }
    );
  }

  const observer =
    new MutationObserver(
      function() {
        if (targetSection.style.display !== "none") {
          targetSection.scrollIntoView(
            {
              behavior: "smooth",
              block: "start"
            }
          );

          observer.disconnect();

          if (heroActionPendingSectionObserver === observer) {
            heroActionPendingSectionObserver =
              null;
          }
        }
      }
    );

  observer.observe(
    targetSection,
    {
      attributes: true,
      attributeFilter: ["style"]
    }
  );

  heroActionPendingSectionObserver =
    observer;

  window.setTimeout(
    function() {
      if (heroActionPendingSectionObserver === observer) {
        observer.disconnect();
        heroActionPendingSectionObserver =
          null;
      }
    },
    20000
  );
}

// TOP・街ページ統合改善｜街のスレッドへの入口(ヒーロー「今いる街の情報」・楽しみ方の④「近くのスレッドを見る」)。
// 現在地があれば近くのスレッド(#townNowThreadsSection)へ。現在地が無い時は、以前は現在地のボタンへ案内する
// だけで先へ進めなかったため、「地域から探す」を開き、街を選んだ後にその街のスレッドへ移る
// (pendingAreaSelectionScrollTargetId を地域の選択の完了時に見る)。GPS は勝手に取り直さない。
// 16項目④｜街の掲示板のカード(現在地なし)からも同じ仕組みで、街を選んだ後にその街の掲示板へ移る。
// 値は移動先の枠の id(""＝従来どおり店舗へ)。
let pendingAreaSelectionScrollTargetId =
  "";

function openTownThreadsEntry() {
  if (isMachinauLocationAcquired()) {
    pendingAreaSelectionScrollTargetId =
      "";

    // 地域を選んで別の街のスレッドを見ている時は、現在地の近くのスレッドに戻す。
    clearSelectedShopRegion();

    scrollToHeroActionSection(
      "townNowThreadsSection"
    );
    return;
  }

  openAreaSelectionThenScrollTo(
    "townNowThreadsSection"
  );
}

// 「地域から探す」を開き、街を選んだ後に targetSectionId の枠へ移る(スレッド・掲示板の入口から使う)。
function openAreaSelectionThenScrollTo(
  targetSectionId
) {
  const areaButtonElement =
    document.getElementById(
      "heroActionArea"
    );

  if (areaButtonElement) {
    // 「地域から探す」のクリック処理(同期)が、どの入口から開かれたかを読み取る。
    openingAreaScrollTargetId =
      targetSectionId;

    try {
      areaButtonElement.click();
    } finally {
      openingAreaScrollTargetId =
        "";
    }
  }
}

let openingAreaScrollTargetId =
  "";

// 1. 今いる街の情報 → 街のスレッド(#townNowThreadsSection)。
const heroActionTodayElement =
  document.getElementById(
    "heroActionToday"
  );

if (heroActionTodayElement) {
  heroActionTodayElement.addEventListener(
    "click",
    openTownThreadsEntry
  );
}

// 街の掲示板のカード → 現在地の掲示板が表示中ならそこへ。表示されていない時(現在地なし)は、掲示板の枠の中の
// 地域の選択を開く(「地域から探す」と同じ処理。community_board_view もそちらで1回だけ送る)。
const heroActionBoardElement =
  document.getElementById(
    "heroActionBoard"
  );

if (heroActionBoardElement) {
  heroActionBoardElement.addEventListener(
    "click",
    function() {
      pendingAreaSelectionScrollTargetId =
        "";

      const boardSection =
        document.getElementById(
          "regionRecommendationSection"
        );

      if (
        boardSection &&
        boardSection.style.display !== "none" &&
        communityBoardDisplayedAreaName !== ""
      ) {
        sendMachinauAnalyticsEvent(
          "community_board_view"
        );

        boardSection.scrollIntoView(
          {
            behavior: "smooth",
            block: "start"
          }
        );
        return;
      }

      // 16項目④｜現在地が無い時は「地域から探す」を開き、街を選んだ後にその街の掲示板へ移る
      // (以前は選んだ後に店舗の一覧へ移り、掲示板へ進めなかった)。
      openAreaSelectionThenScrollTo(
        "regionRecommendationSection"
      );
    }
  );
}

const locationButtonElementForAnalytics =
  document.getElementById(
    "locationButton"
  );

if (locationButtonElementForAnalytics) {
  locationButtonElementForAnalytics.addEventListener(
    "click",
    function() {
      sendMachinauAnalyticsEvent(
        "location_button_click"
      );
    }
  );
}

// 2. 近くで楽しめる場所 → 「今、近くで楽しめる場所」(#shopsSection、
// 15km以内の店舗・施設)。現在地必須。取得済みならGPSを取り直さない。
// サイト全体改善 第5弾｜ヒーローの入口(#heroActionNearby)は外したが、同じ動きを楽しみ方の説明
// (「近くで楽しめる場所を見る」)から使うため、処理を関数にして残す。
function openNearbyShopsEntry() {
  if (!isMachinauLocationAcquired()) {
    guideToMachinauLocationButton();
    return;
  }

  // 「近くで楽しめる場所」は常に現在地側を見せる。
  clearSelectedShopRegion();

  scrollToHeroActionSection(
    "shopsSection"
  );
}

const heroActionNearbyElement =
  document.getElementById(
    "heroActionNearby"
  );

if (heroActionNearbyElement) {
  heroActionNearbyElement.addEventListener(
    "click",
    openNearbyShopsEntry
  );
}

// 地域から探す｜店舗セクションの地域検索バー。「現在地の近くに戻る」は
// 取得済みならGPSを取り直さず現在地側の表示へ戻し、未取得なら既存の
// 現在地ボタンを押す(machinauStartLocation()内で地域検索も解除される)。
// 「ほかの地域を選ぶ」はヒーロー「地域から探す」と同じ地域選択を開く。
const shopsRegionBackButtonElement =
  document.getElementById(
    "shopsRegionBackButton"
  );

if (shopsRegionBackButtonElement) {
  shopsRegionBackButtonElement.addEventListener(
    "click",
    function() {
      if (isMachinauLocationAcquired()) {
        clearSelectedShopRegion();
        scrollToShops();
        return;
      }

      const locationButtonElement =
        document.getElementById(
          "locationButton"
        );

      if (!locationButtonElement) {
        clearSelectedShopRegion();
        return;
      }

      (
        locationButtonElement.closest(".location-card") ||
        locationButtonElement
      ).scrollIntoView(
        {
          behavior: "smooth",
          block: "center"
        }
      );

      if (!locationButtonElement.disabled) {
        locationButtonElement.click();
      }
    }
  );
}

const shopsRegionOtherButtonElement =
  document.getElementById(
    "shopsRegionOtherButton"
  );

if (shopsRegionOtherButtonElement) {
  shopsRegionOtherButtonElement.addEventListener(
    "click",
    function() {
      const heroActionAreaButtonElement =
        document.getElementById(
          "heroActionArea"
        );

      if (heroActionAreaButtonElement) {
        heroActionAreaButtonElement.click();
      }
    }
  );
}

// 今日のフィード未選択時の「街を選ぶ」は、ヒーロー「地域から探す」
// (#heroActionArea)と同じ既存の地域選択を開く(新しい処理は作らない)。
const todayFeedPickTownButtonElement =
  document.getElementById(
    "todayFeedPickTownButton"
  );

if (todayFeedPickTownButtonElement) {
  todayFeedPickTownButtonElement.addEventListener(
    "click",
    function() {
      const heroActionAreaButtonElement =
        document.getElementById(
          "heroActionArea"
        );

      if (heroActionAreaButtonElement) {
        heroActionAreaButtonElement.click();
      }
    }
  );
}

// 3. 地域から探す → 既存の都道府県→市区町村の地域選択
// (#regionRecommendationAreaPicker)。現在地不要。
const heroActionAreaElement =
  document.getElementById(
    "heroActionArea"
  );

if (heroActionAreaElement) {
  heroActionAreaElement.addEventListener(
    "click",
    function() {
      // 街のスレッドの入口(openTownThreadsEntry)・街の掲示板のカードから開いた時だけ、街を選んだ後にその枠へ移る。
      // ほかの入口から開いた時は従来どおり(選んだ後は店舗へ)。
      pendingAreaSelectionScrollTargetId =
        openingAreaScrollTargetId;

      // 広告実証前 GA4最低限行動計測｜掲示板(地域選択)を見る操作として
      // 従来どおり計測する。
      sendMachinauAnalyticsEvent(
        "community_board_view"
      );

      const targetSection =
        document.getElementById(
          "regionRecommendationSection"
        );

      if (!targetSection) {
        return;
      }

      // 地域選択は掲示板セクション内にあり、GPS未取得時はセクションが
      // 非表示のため、ここで可視化する(GPSは起動しない)。
      if (targetSection.style.display === "none") {
        targetSection.style.display =
          "";
      }

      // まだ街が選ばれていない時は、見出しだけの空区画にせず案内を出す
      // (街を選ぶと読み込み中→掲示板の内容に置き換わる)。
      const boardListElement =
        document.getElementById(
          "regionRecommendationList"
        );

      if (
        boardListElement &&
        communityBoardDisplayedAreaName === "" &&
        boardListElement.innerHTML.trim() === ""
      ) {
        boardListElement.innerHTML =
          '<p class="region-recommendation-empty-message" data-i18n="community_board_select_area_guide">' +
          escapeHtml(
            getMachinauTranslation(
              "community_board_select_area_guide",
              getCurrentMachinauLanguage()
            )
          ) +
          "</p>";
      }

      const areaPickerElement =
        document.getElementById(
          "regionRecommendationAreaPicker"
        );

      // 「ほかの地域を見る」は開閉の切替のため、閉じている時だけ押して
      // 開く(2回目に押しても閉じないよう、入口としては常に開いた状態)。
      if (
        areaPickerElement &&
        areaPickerElement.style.display === "none"
      ) {
        const otherAreaButtonElement =
          document.getElementById(
            "regionRecommendationOtherAreaButton"
          );

        if (otherAreaButtonElement) {
          otherAreaButtonElement.click();
        }
      } else {
        syncAreaSearchFormToSelectedRegion();
      }

      (
        areaPickerElement &&
        areaPickerElement.style.display !== "none"
          ? areaPickerElement
          : targetSection
      ).scrollIntoView(
        {
          behavior: "smooth",
          block: "start"
        }
      );
    }
  );
}

const heroActionReadsElement =
  document.getElementById(
    "heroActionReads"
  );

if (heroActionReadsElement) {
  heroActionReadsElement.addEventListener(
    "click",
    function() {
      const targetSection =
        document.getElementById(
          "columnEntrySection"
        );

      if (targetSection) {
        targetSection.scrollIntoView(
          {
            behavior: "smooth",
            block: "start"
          }
        );
      }
    }
  );
}

// マチナウの楽しみ方｜ヒーロー直下の入口(#howToEntryButton)で開く説明
// モーダル(#howToModal)。各ボタンは新しい処理を持たず、既存の現在地ボタン
// (#locationButton)・ヒーロー4入口(#heroActionNearby/#heroActionArea)・
// 既存のセクション移動(scrollToHeroActionSection)へつなぐだけ。
function openHowToModal() {
  const modal =
    document.getElementById(
      "howToModal"
    );

  if (!modal) {
    return;
  }

  modal.classList.add(
    "visible"
  );

  document.body.style.overflow =
    "hidden";

  const modalCard =
    modal.querySelector(
      ".modal-card"
    );

  if (modalCard) {
    modalCard.scrollTop =
      0;
  }

  sendMachinauAnalyticsEvent(
    "how_to_open"
  );
}

function closeHowToModal() {
  const modal =
    document.getElementById(
      "howToModal"
    );

  if (!modal) {
    return;
  }

  modal.classList.remove(
    "visible"
  );

  document.body.style.overflow =
    "";
}

function closeHowToModalOutside(
  event
) {
  if (
    event.target.id ===
    "howToModal"
  ) {
    closeHowToModal();
  }
}

function runHowToAction(
  action
) {
  closeHowToModal();

  if (action === "location") {
    sendMachinauAnalyticsEvent(
      "how_to_location_click"
    );

    // 取得済みならGPSを取り直さず、近くの店舗・施設へ移動する
    // (ヒーロー「近くで楽しめる場所」と同じ扱い)。
    if (isMachinauLocationAcquired()) {
      clearSelectedShopRegion();

      scrollToHeroActionSection(
        "shopsSection"
      );
      return;
    }

    const locationButtonElement =
      document.getElementById(
        "locationButton"
      );

    if (!locationButtonElement) {
      return;
    }

    (
      locationButtonElement.closest(".location-card") ||
      locationButtonElement
    ).scrollIntoView(
      {
        behavior: "smooth",
        block: "center"
      }
    );

    if (!locationButtonElement.disabled) {
      locationButtonElement.click();
    }
    return;
  }

  if (action === "area") {
    sendMachinauAnalyticsEvent(
      "how_to_area_click"
    );

    if (heroActionAreaElement) {
      heroActionAreaElement.click();
    }
    return;
  }

  if (action === "nearby") {
    openNearbyShopsEntry();
    return;
  }

  if (action === "threads") {
    // 現在地が無い時は「地域から探す」→ 選んだ街のスレッドへ(openTownThreadsEntry)。
    openTownThreadsEntry();
  }
}

const howToEntryButtonElement =
  document.getElementById(
    "howToEntryButton"
  );

if (howToEntryButtonElement) {
  howToEntryButtonElement.addEventListener(
    "click",
    openHowToModal
  );
}

document
  .querySelectorAll(
    "#howToModal [data-how-to-action]"
  )
  .forEach(
    function(element) {
      element.addEventListener(
        "click",
        function() {
          runHowToAction(
            element.getAttribute(
              "data-how-to-action"
            )
          );
        }
      );
    }
  );

document.addEventListener(
  "keydown",
  function(event) {
    if (event.key !== "Escape") {
      return;
    }

    const modal =
      document.getElementById(
        "howToModal"
      );

    if (
      modal &&
      modal.classList.contains(
        "visible"
      )
    ) {
      closeHowToModal();
    }
  }
);


// 「⚡ 今、知っておきたいこと」統合表示。
// updateFlashBanner()・shopMatchesFlashBannerKeywords()・
// selectSuggestionCandidate()・updateSuggestionCard()のいずれの本体も
// 変更せず、それぞれが使っている選定条件を読み取り専用で再利用して
// 1件だけを新しい統合カードに表示する薄い調整レイヤー。
// authorTypeの有無は一切条件にしないため、authorTypeが存在しない
// 既存admin投稿もこれまで通り候補になれる(後方互換)。


// updateFlashBanner()内の選定ロジック(matchingShops→createdAt降順→先頭1件)
// と完全に同じ条件・同じ並び順を、DOM書き込みを伴わない形で再計算する。
// shopMatchesFlashBannerKeywords()自体は呼び出すだけで変更しない。
function selectFlashCandidateForUnifiedInfo() {
  const matchingShops =
    shops.filter(
      shopMatchesFlashBannerKeywords
    );

  if (matchingShops.length === 0) {
    return null;
  }

  const sortedMatchingShops =
    matchingShops
      .slice()
      .sort(
        function(shopA, shopB) {
          return (
            getDateValue(
              shopB.createdAt
            ) -
            getDateValue(
              shopA.createdAt
            )
          );
        }
      );

  return sortedMatchingShops[0];
}


// 緊急・安全・ライフライン判定専用。既存のFLASH_BANNER_EMERGENCY_KEYWORDS・
// FLASH_BANNER_LIFELINE_KEYWORDS(いずれも無変更)を再利用するだけで、
// 新しい複雑なキーワード集合は作らない。shopMatchesFlashBannerKeywords()
// 本体には触れない(こちらは判定用の別関数として独立させる)。
function matchesEmergencyOrLifelineKeywords(
  shop
) {
  const combinedText =
    (shop.title || "") +
    " " +
    (shop.message || "");

  return (
    FLASH_BANNER_EMERGENCY_KEYWORDS.some(
      function(keyword) {
        return combinedText.includes(keyword);
      }
    ) ||
    FLASH_BANNER_LIFELINE_KEYWORDS.some(
      function(keyword) {
        return combinedText.includes(keyword);
      }
    )
  );
}


function sortShopsByCreatedAtDescending(
  shopList
) {
  return shopList
    .slice()
    .sort(
      function(shopA, shopB) {
        return (
          getDateValue(
            shopB.createdAt
          ) -
          getDateValue(
            shopA.createdAt
          )
        );
      }
    );
}


// 「⚡ 今、知っておきたいこと」専用の、現在地を考慮したflash候補選定。
// shopMatchesFlashBannerKeywords()・selectFlashCandidateForUnifiedInfo()・
// getSuggestionAreaPriorityRank()本体はいずれも無変更のまま呼び出すだけ。
//
// 1. 緊急・安全・ライフライン候補があれば、地域を問わず新しい順で1件。
// 2. GPS未取得(userAreaNameが未確定)の場合、それ以外(交通等)のflash候補は
//    地域不明のまま無条件表示せず、ここでnullを返す。
// 3. GPS取得後は、それ以外のflash候補のうち
//    getSuggestionAreaPriorityRank(shop) <= 2
//    (同一市町村・同一広域グループ・沖縄県全域)のものだけを対象にし、
//    地域rank→新しさの順で1件選ぶ。地域rank3は除外する。
function selectLocationAwareFlashCandidateForUnifiedInfo() {
  const matchingShops =
    shops.filter(
      shopMatchesFlashBannerKeywords
    );

  if (matchingShops.length === 0) {
    return null;
  }

  const criticalShops =
    matchingShops.filter(
      matchesEmergencyOrLifelineKeywords
    );

  if (criticalShops.length > 0) {
    return sortShopsByCreatedAtDescending(
      criticalShops
    )[0];
  }

  const hasResolvedUserArea =
    typeof userAreaName === "string" &&
    userAreaName !== "";

  if (!hasResolvedUserArea) {
    return null;
  }

  const nearbyOtherShops =
    matchingShops.filter(
      function(shop) {
        return (
          getSuggestionAreaPriorityRank(
            shop
          ) <= 2
        );
      }
    );

  if (nearbyOtherShops.length === 0) {
    return null;
  }

  const sortedNearbyOtherShops =
    nearbyOtherShops
      .slice()
      .sort(
        function(shopA, shopB) {
          const areaPriorityDifference =
            getSuggestionAreaPriorityRank(
              shopA
            ) -
            getSuggestionAreaPriorityRank(
              shopB
            );

          if (areaPriorityDifference !== 0) {
            return areaPriorityDifference;
          }

          return (
            getDateValue(
              shopB.createdAt
            ) -
            getDateValue(
              shopA.createdAt
            )
          );
        }
      );

  return sortedNearbyOtherShops[0];
}


// ⚡「今、知っておきたいこと」STEP2専用の候補選定。✨(あなたへの提案)とは
// 役割を完全に分離し、事実・重大情報だけを対象にする。既存の
// shopMatchesFlashBannerKeywords()・matchesEmergencyOrLifelineKeywords()・
// getSuggestionAreaPriorityRank()・getDateValue()はいずれも無変更のまま
// 呼び出すだけ。将来AI判定(例:recommendedSlot==="important"等)へ置き換える
// 際は、この関数の中身だけを差し替えればよい構造にしている。
//
// 候補条件(すべて満たすもの):
// 1. postType === "admin"
// 2. authorType === "ai"(運営手動投稿はsourceTypeが常に空文字のため対象外。
//    特例は追加しない。運営手動の重大情報の扱いはSTEP3以降で再設計する)
// 3. sourceTypeが"行政"/"交通"/"防災・気象"のいずれか(発信元)
// 4. shopMatchesFlashBannerKeywords(shop) === true(内容。発信元だけでは
//    候補にしない。例:sourceType"行政"の祭り告知は対象外)
// 5. 緊急/ライフライン(matchesEmergencyOrLifelineKeywords)は地域を問わず
//    対象、それ以外の交通系はgetSuggestionAreaPriorityRank(shop) <= 2の
//    ものだけを対象にする
//
// 並び順：緊急/ライフライン優先 → 地域rank → 新しさ
const FACTUAL_IMPORTANT_INFO_SOURCE_TYPES = [
  "行政",
  "交通",
  "防災・気象"
];

// Ver1.8 Phase1(GPSボタン不具合修正)｜AI_CONCIERGE_IMPORTANT_SOURCE_TYPESは
// FACTUAL_IMPORTANT_INFO_SOURCE_TYPESの定義後でないとTDZ(定義前参照)エラーに
// なるため、定義直後に配置している。中身はAIコンシェルジュ候補プール構築
// 専用で、selectFactualImportantInfoCandidate()の判定には使用しない(無変更)。
const AI_CONCIERGE_IMPORTANT_SOURCE_TYPES =
  FACTUAL_IMPORTANT_INFO_SOURCE_TYPES.concat(
    ["観光施設"]
  );

function selectFactualImportantInfoCandidate() {
  const candidates =
    shops
      .filter(function(shop) {
        if (shop.postType !== "admin") {
          return false;
        }

        if (shop.authorType !== "ai") {
          return false;
        }

        if (
          FACTUAL_IMPORTANT_INFO_SOURCE_TYPES.includes(
            shop.sourceType
          ) === false
        ) {
          return false;
        }

        if (shopMatchesFlashBannerKeywords(shop) === false) {
          return false;
        }

        if (matchesEmergencyOrLifelineKeywords(shop)) {
          return true;
        }

        return getSuggestionAreaPriorityRank(shop) <= 2;
      })
      .sort(function(firstShop, secondShop) {
        const importanceDifference =
          Number(matchesEmergencyOrLifelineKeywords(secondShop)) -
          Number(matchesEmergencyOrLifelineKeywords(firstShop));

        if (importanceDifference !== 0) {
          return importanceDifference;
        }

        const areaPriorityDifference =
          getSuggestionAreaPriorityRank(firstShop) -
          getSuggestionAreaPriorityRank(secondShop);

        if (areaPriorityDifference !== 0) {
          return areaPriorityDifference;
        }

        return (
          getDateValue(secondShop.createdAt) -
          getDateValue(firstShop.createdAt)
        );
      });

  if (candidates.length === 0) {
    return null;
  }

  return candidates[0];
}


// ⚡「今、知っておきたいこと」はSTEP2でselectFactualImportantInfoCandidate()
// (事実・重大情報専用)のみを対象にする。selectSuggestionCandidate()への
// フォールバックはSTEP2で廃止した(✨と⚡の役割を完全に分離するため)。
// 該当する事実・重大情報が無ければnullを返し、統合枠自体を非表示にする。
// selectLocationAwareFlashCandidateForUnifiedInfo()・selectSuggestionCandidate()
// 本体はいずれも無変更のまま保持する(未使用)。
function resolveUnifiedImportantInfoCandidate() {
  const factualCandidate =
    selectFactualImportantInfoCandidate();

  if (factualCandidate) {
    return {
      shop: factualCandidate,
      isSafety: true
    };
  }

  return null;
}


// 新しい統合カード専用のラベル判定。既存のFLASH_BANNER_*_KEYWORDS
// (無変更、読み取りのみ)とshop.categoryをそのまま利用し、新しい
// 複雑な分類は作らない。
function getUnifiedImportantInfoLabelText(
  shop
) {
  const combinedText =
    (shop.title || "") +
    " " +
    (shop.message || "");

  const matchesEmergencyOrLifeline =
    FLASH_BANNER_EMERGENCY_KEYWORDS.some(
      function(keyword) {
        return combinedText.includes(keyword);
      }
    ) ||
    FLASH_BANNER_LIFELINE_KEYWORDS.some(
      function(keyword) {
        return combinedText.includes(keyword);
      }
    );

  if (matchesEmergencyOrLifeline) {
    return getMachinauTranslation(
      "unified_info_label_emergency",
      getCurrentMachinauLanguage()
    );
  }

  const matchesTransport =
    FLASH_BANNER_TRANSPORT_KEYWORDS.some(
      function(keyword) {
        return combinedText.includes(keyword);
      }
    );

  if (matchesTransport) {
    return getMachinauTranslation(
      "unified_info_label_transport",
      getCurrentMachinauLanguage()
    );
  }

  if (shop.category === "イベント") {
    return getMachinauTranslation(
      "unified_info_label_event",
      getCurrentMachinauLanguage()
    );
  }

  if (shop.category === "観光・体験") {
    return getMachinauTranslation(
      "unified_info_label_sightseeing",
      getCurrentMachinauLanguage()
    );
  }

  return getMachinauTranslation(
    "unified_info_label_notice",
    getCurrentMachinauLanguage()
  );
}


// GPS取得前・カテゴリー切替・お気に入り操作・提案生成後等、
// renderShops()とtryGenerateMachinauSuggestion()から呼ばれる。
// #suggestionCard・.flash-bannerのDOM/更新処理には一切触れない
// (CSS側で旅行者向け表示だけを止めている)。
function updateUnifiedImportantInfo() {
  const section =
    document.getElementById(
      "unifiedImportantInfoSection"
    );

  const labelElement =
    document.getElementById(
      "unifiedImportantInfoLabel"
    );

  const titleElement =
    document.getElementById(
      "unifiedImportantInfoTitle"
    );

  const contentElement =
    document.getElementById(
      "unifiedImportantInfoContent"
    );

  const areaElement =
    document.getElementById(
      "unifiedImportantInfoArea"
    );

  const detailButton =
    document.getElementById(
      "unifiedImportantInfoDetailButton"
    );

  if (
    !section ||
    !labelElement ||
    !titleElement ||
    !contentElement ||
    !areaElement ||
    !detailButton
  ) {
    return;
  }

  const candidate =
    resolveUnifiedImportantInfoCandidate();

  if (!candidate) {
    section.style.display =
      "none";

    return;
  }

  const candidateShop =
    candidate.shop;

  labelElement.textContent =
    getUnifiedImportantInfoLabelText(
      candidateShop
    );

  section.classList.toggle(
    "unified-important-info-severity-emergency",
    candidate.isSafety === true
  );

  titleElement.textContent =
    candidateShop.title ||
    "";

  contentElement.textContent =
    candidateShop.message ||
    "";

  if (
    typeof candidateShop.area === "string" &&
    candidateShop.area.trim() !== ""
  ) {
    areaElement.textContent =
      "📍 " +
      formatPlaceNameForCurrentLanguage(candidateShop.area.trim());

    areaElement.style.display =
      "";
  } else {
    areaElement.style.display =
      "none";
  }

  detailButton.onclick =
    function() {
      openShopModal(
        candidateShop.firestoreId,
        "important"
      );
    };

  section.style.display =
    "";
}


// 🔥「今日のマチナウ」STEP3専用の候補選定。運営手動投稿
// (postType==="admin" かつ authorType==="admin")だけを対象にし、
// AI自動投稿(authorType==="ai")・一般店舗投稿は一切含めない。
// 既存のgetSuggestionAreaPriorityRank()は無変更のまま呼び出すだけで、
// 新しい地域判定は作らない。rank3(地域外)は候補から除外する。
// GPS未取得(userAreaNameが未確定)の場合、getSuggestionAreaPriorityRank()が
// 常にrank3を返す既存仕様により、この関数自体が自然にnullを返す
// (那覇等へのフォールバックは行わない)。
// 運営が緊急・ライフライン・交通系のキーワードを手動投稿した場合も、
// 現段階では特例を作らずこの関数の候補として扱う(⚡への重複表示はしない、
// ⚡はauthorType==="ai"限定のまま)。
// 並び順：地域rank(0→1→2) → 新しさ。
// 将来AI判定(recommendedSlot/relevanceScore/urgencyScore/areaRelevance等)へ
// 置き換える際は、この関数の中身だけを差し替えればよい構造にしている。
function selectTodayMachinauCandidate() {
  const candidates =
    shops
      .filter(function(shop) {
        return (
          shop.postType === "admin" &&
          shop.authorType === "admin" &&
          getSuggestionAreaPriorityRank(shop) <= 2
        );
      })
      .sort(function(firstShop, secondShop) {
        const areaPriorityDifference =
          getSuggestionAreaPriorityRank(firstShop) -
          getSuggestionAreaPriorityRank(secondShop);

        if (areaPriorityDifference !== 0) {
          return areaPriorityDifference;
        }

        return (
          getDateValue(secondShop.createdAt) -
          getDateValue(firstShop.createdAt)
        );
      });

  if (candidates.length === 0) {
    return null;
  }

  return candidates[0];
}


// 🔥「今日のマチナウ」専用の薄い更新関数。#todayMachinauSectionという
// 専用DOMだけを操作し、✨(#suggestionCard)・⚡(#unifiedImportantInfoSection)
// のDOM・更新関数には一切触れない。候補判定ロジックはここに直書きせず、
// selectTodayMachinauCandidate()に閉じ込める。詳細表示は新しいモーダルを
// 作らず、既存のopenShopModal()をそのまま再利用する。
function updateTodayMachinauCard() {
  const section =
    document.getElementById("todayMachinauSection");

  const titleElement =
    document.getElementById("todayMachinauTitle");

  const contentElement =
    document.getElementById("todayMachinauContent");

  const areaElement =
    document.getElementById("todayMachinauArea");

  const detailButton =
    document.getElementById("todayMachinauDetailButton");

  if (
    !section ||
    !titleElement ||
    !contentElement ||
    !areaElement ||
    !detailButton
  ) {
    return;
  }

  const selectedShop =
    selectTodayMachinauCandidate();

  if (!selectedShop) {
    section.style.display = "none";
    return;
  }

  titleElement.textContent =
    selectedShop.title || "";

  contentElement.textContent =
    selectedShop.message || "";

  if (
    typeof selectedShop.area === "string" &&
    selectedShop.area.trim() !== ""
  ) {
    areaElement.textContent =
      "📍 " + formatPlaceNameForCurrentLanguage(selectedShop.area.trim());

    areaElement.style.display = "";
  } else {
    areaElement.style.display = "none";
  }

  detailButton.onclick =
    function() {
      openShopModal(
        selectedShop.firestoreId,
        "today"
      );
    };

  section.style.display = "";
}

// ============================================================
// 今だけ投稿 STEP 2｜TOPの独立枠(#imadakeSection)と今だけ投稿専用の詳細
// ============================================================
// 現在地が分かった時だけ、近くの今だけ投稿の一覧(GET imadakePostsNearby)を取得し、
// 独立枠に描く。0件・現在地なし・取得失敗の時は枠ごと隠す。詳細は「続きを見る」を
// 押した時だけPOST imadakeDetailOpenで取得する(収益化 STEP 3：サーバーが初回閲覧＝CVを
// 記録してから本文を返す。課金対象外の投稿で取得に失敗した時だけ、従来のGET imadakePostGetへ戻る)。
// 無料店舗一覧(shops・renderShops)・地図・お気に入り・旅の保存箱・既存のGA4とは
// 別の状態・DOMで、互いに読み書きしない。CVの判定・料金はサーバーだけが行う(GA4は分析用)。
// 投稿の見出し・紹介文・本文・店名・価格は、お店が書いた原文のまま表示する
// (将来、カードの翻訳結果はgetImadakeCardDisplayText()で差し替える)。

// 最後に受け取った一覧(期限切れは表示のたびに除く)。
let imadakeNearbyPosts =
  [];

// 一覧の取得の通し番号。現在地が変わった後に古い取得の応答が届いても使わない。
let imadakeNearbyRequestSequence =
  0;

// 最後に取得を始めた現在地(小数点以下3桁に丸めた"緯度,経度")。同じ地点の
// 重複取得をしない。
// サイト全体改善 第5弾｜近くの一覧の取得の状態("idle"|"loading"|"ok"|"error")。取得に成功して0件の時
// だけ「今日の今」の案内を出す(失敗・取得中に「掲載はありません」と言わない)。
let imadakeNearbyLoadState =
  "idle";

let imadakeNearbyLocationKey =
  "";

// 期限切れのカードを外すための見直しタイマー。
let imadakeExpiryCheckTimer =
  null;

const IMADAKE_EXPIRY_CHECK_INTERVAL_MS =
  60 * 1000;

// 詳細の状態：{ postId, state: "loading"|"ready"|"ended"|"error", post }
let imadakeDetailState =
  null;

let imadakeDetailRequestSequence =
  0;

// 収益化 STEP 3｜この旅行者(今の匿名ログインのuid)が閲覧済みの投稿。サーバーのCV記録
// (imadakeDetailOpenの応答、またはimadakeViewedPostsの確認)で確かめた投稿だけを入れる。
// 閲覧済みかどうかは「旅行者uid×投稿ID」で決まり、他の旅行者の閲覧や投稿全体のCV件数は
// 使わない。uidが分からない時は空(初回表示)。posts[postId] = 公開用の詳細(本文を含む)。
let imadakeViewedState = {
  uid: "",
  posts: {}
};

// 閲覧済み確認の通し番号(古い確認の応答を使わない)。
let imadakeViewedCheckSequence =
  0;

// localStorageは補助(どの投稿をサーバーへ確認するかの手がかり)だけに使う。
// { uid, postIds } で、今の匿名uidと一致する時だけ読む。これだけで閲覧済みとは判断しない。
const IMADAKE_VIEWED_STORAGE_KEY =
  "machinau_imadake_viewed_v1";

const IMADAKE_VIEWED_STORAGE_MAX =
  50;

// サーバーへ一度に確認する投稿数の上限(サーバーのIMADAKE_VIEWED_POSTS_LIMITと同じ)。
const IMADAKE_VIEWED_CHECK_LIMIT =
  20;

// 同じページ表示の中でGA4の初回閲覧イベントを重ねて送らないための記録。
const imadakeCvAnalyticsSentPostIds =
  new Set();

const IMADAKE_CATEGORY_EMOJI = {
  restaurant: "🍽️",
  food_shop: "🥡",
  retail: "🛍️",
  event: "🎪",
  other: "⏰"
};

// 閲覧者の現在地は約100m(小数点以下3桁)に丸めて送る(APIの入力条件と同じ)。
function formatImadakeCoordinate(
  value
) {
  return Number(value).toFixed(3);
}

function isImadakePostStillListed(
  post,
  nowMillis
) {
  const expiresAtMillis =
    post && typeof post.expiresAt === "string"
      ? Date.parse(post.expiresAt)
      : NaN;

  return (
    Number.isFinite(expiresAtMillis) &&
    expiresAtMillis > nowMillis
  );
}

async function loadImadakeNearbyPosts(
  latitude,
  longitude
) {
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return;
  }

  const latitudeText =
    formatImadakeCoordinate(latitude);

  const longitudeText =
    formatImadakeCoordinate(longitude);

  const locationKey =
    latitudeText + "," + longitudeText;

  if (locationKey === imadakeNearbyLocationKey) {
    return;
  }

  imadakeNearbyLocationKey =
    locationKey;

  const requestSequence =
    ++imadakeNearbyRequestSequence;

  // 別の地点の投稿を出したままにしない(新しい地点の結果が届くまで枠を隠す)。
  imadakeNearbyPosts =
    [];

  imadakeNearbyLoadState =
    "loading";

  renderImadakeSection();

  let posts =
    [];

  let loadedOk =
    false;

  try {
    const response =
      await fetch(
        "/api/moderate-submission?" +
          new URLSearchParams({
            mode: "imadakePostsNearby",
            latitude: latitudeText,
            longitude: longitudeText
          }).toString()
      );

    const responseData =
      await response.json();

    if (
      response.ok &&
      responseData &&
      responseData.success === true &&
      Array.isArray(responseData.posts)
    ) {
      posts =
        responseData.posts.filter(function(post) {
          return (
            post &&
            typeof post.postId === "string" &&
            post.postId !== ""
          );
        });

      loadedOk =
        true;
    }
  } catch (error) {
    // 今だけ投稿の取得に失敗しても、TOPの他の表示には影響させない(枠は隠したまま)。
    posts =
      [];
  }

  if (requestSequence !== imadakeNearbyRequestSequence) {
    return;
  }

  imadakeNearbyPosts =
    posts;

  imadakeNearbyLoadState =
    loadedOk ? "ok" : "error";

  renderImadakeSection();

  // TOP・街ページ統合改善｜同じ店舗の正式店舗カードに「今だけ投稿あり・◯時間前」を付けるため、
  // 投稿が届いた時だけ一覧を描き直す(0件の時は描き直さない)。
  if (posts.length > 0) {
    renderShops();
  }

  // 収益化 STEP 3｜この旅行者が以前に開いた投稿があれば、サーバー記録で確かめて全文表示にする。
  refreshImadakeViewedPosts();
}

// 今だけ投稿 カード翻訳 STEP 3｜表示言語の訳(タイトル＋紹介文)があり、「原文を見る」中で
// なければ訳を返す。無ければお店が書いた原文を返す(店名・価格等は常に原文)。
const IMADAKE_CARD_TRANSLATION_LANGUAGES =
  ["en", "zh-TW", "ko"];

// 「原文を見る」を押した投稿(言語を切り替えても、押し直すまで原文のまま)。
const imadakeShowOriginalPostIds =
  new Set();

function getImadakeCardTranslation(
  post,
  language
) {
  const entry =
    post &&
    post.sourceLanguage !== language &&
    post.cardTranslations &&
    post.cardTranslations[language];

  return entry &&
    typeof entry.headline === "string" &&
    entry.headline !== ""
    ? entry
    : null;
}

function getImadakeCardDisplayText(
  post,
  language
) {
  const translation =
    getImadakeCardTranslation(
      post,
      language || getCurrentMachinauLanguage()
    );

  if (
    translation &&
    !imadakeShowOriginalPostIds.has(post.postId)
  ) {
    return {
      headline: translation.headline,
      excerpt:
        typeof translation.excerpt === "string"
          ? translation.excerpt
          : "",
      isOriginal: false,
      hasTranslation: true
    };
  }

  return {
    headline:
      typeof post.headline === "string"
        ? post.headline
        : "",
    excerpt:
      typeof post.excerpt === "string"
        ? post.excerpt
        : "",
    isOriginal: true,
    hasTranslation: translation !== null
  };
}

function toggleImadakeCardOriginal(
  postId
) {
  if (imadakeShowOriginalPostIds.has(postId)) {
    imadakeShowOriginalPostIds.delete(postId);
  } else {
    imadakeShowOriginalPostIds.add(postId);
  }

  renderImadakeSection();
}

// 訳を頼んだ投稿("language:postId")。同じ投稿を何度も頼まない。
const imadakeCardTranslationRequestedKeys =
  new Set();

// 生成中(pending)で1回だけ頼み直した投稿。
const imadakeCardTranslationRetriedKeys =
  new Set();

let imadakeCardTranslationInFlight =
  false;

// 生成中の投稿を頼み直すまでの待ち時間(サーバーの連打制限5秒より長くする)。
const IMADAKE_CARD_TRANSLATION_RETRY_DELAY_MS =
  6000;

const IMADAKE_CARD_TRANSLATION_MAX_POSTS_PER_REQUEST =
  10;

// 表示中のカードのうち、表示言語の訳がまだ無い投稿だけをまとめて頼む。訳が届いたら
// タイトルと紹介文だけを差し替える。失敗・上限到達の時は何もしない(原文のまま)。
// 翻訳の要求はCV・課金成果ではない(記録もしない)。
function requestImadakeCardTranslationsIfNeeded(
  visiblePosts
) {
  const language =
    getCurrentMachinauLanguage();

  if (
    imadakeCardTranslationInFlight ||
    !IMADAKE_CARD_TRANSLATION_LANGUAGES.includes(language)
  ) {
    return;
  }

  const postIds =
    visiblePosts
      .filter(function(post) {
        return (
          post.sourceLanguage !== language &&
          !getImadakeCardTranslation(post, language) &&
          !imadakeCardTranslationRequestedKeys.has(language + ":" + post.postId)
        );
      })
      .slice(0, IMADAKE_CARD_TRANSLATION_MAX_POSTS_PER_REQUEST)
      .map(function(post) {
        return post.postId;
      });

  if (postIds.length === 0) {
    return;
  }

  postIds.forEach(function(postId) {
    imadakeCardTranslationRequestedKeys.add(language + ":" + postId);
  });

  fetchImadakeCardTranslations(
    postIds,
    language
  );
}

async function fetchImadakeCardTranslations(
  postIds,
  language
) {
  imadakeCardTranslationInFlight =
    true;

  let responseData =
    null;

  try {
    const idToken =
      await getAnonymousIdTokenForLocationCollection();

    const response =
      await fetch(
        "/api/moderate-submission",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + idToken
          },
          body: JSON.stringify({
            mode: "imadakeCardTranslationGet",
            postIds: postIds,
            language: language
          })
        }
      );

    responseData =
      response.ok
        ? await response.json()
        : null;
  } catch (error) {
    // 翻訳は補助機能のため、失敗しても原文のまま表示を続ける。
    responseData =
      null;
  }

  imadakeCardTranslationInFlight =
    false;

  if (
    !responseData ||
    responseData.success !== true
  ) {
    // 失敗・上限到達・連打制限：原文のまま。頼み直しはしない。翻訳中に現在地が変わって
    // いた時のために描き直し、新しい一覧でまだ頼んでいないカードの分を頼む。
    renderImadakeSection();
    return;
  }

  // 訳は頼んだ言語の分として保存する(表示は描くたびに今の表示言語で選ぶため、頼んだ後に
  // 表示言語が変わっていても、違う言語のカードに訳が出ることは無い)。

  const translations =
    responseData.translations && typeof responseData.translations === "object"
      ? responseData.translations
      : {};

  let didUpdate =
    false;

  // 今の一覧にある投稿にだけ当てはめる(現在地が変わって一覧から外れた投稿には使わない)。
  imadakeNearbyPosts.forEach(function(post) {
    const translation =
      translations[post.postId];

    if (
      translation &&
      typeof translation.headline === "string" &&
      translation.headline !== ""
    ) {
      post.cardTranslations =
        Object.assign({}, post.cardTranslations || {}, {
          [language]: {
            headline: translation.headline,
            excerpt:
              typeof translation.excerpt === "string"
                ? translation.excerpt
                : ""
          }
        });

      didUpdate = true;
    }
  });

  // 別のリクエストが翻訳中だった投稿は、少し後に1回だけ頼み直す(上限到達時は頼まない)。
  const pendingPostIds =
    Array.isArray(responseData.pending) && responseData.limited !== true
      ? responseData.pending.filter(function(postId) {
          return !imadakeCardTranslationRetriedKeys.has(language + ":" + postId);
        })
      : [];

  // 頼み直しの印は待ち時間の後で外す(すぐ外すと直後の描き直しで頼んでしまうため)。
  pendingPostIds.forEach(function(postId) {
    imadakeCardTranslationRetriedKeys.add(language + ":" + postId);
  });

  // 訳の差し替えと、翻訳中に現在地が変わって増えたカードの分の依頼のために描き直す
  // (頼み済みの投稿は二度と頼まないので、繰り返しにはならない)。
  if (
    didUpdate ||
    imadakeNearbyPosts.length > 0
  ) {
    renderImadakeSection();
  }

  if (pendingPostIds.length > 0) {
    setTimeout(function() {
      pendingPostIds.forEach(function(postId) {
        imadakeCardTranslationRequestedKeys.delete(language + ":" + postId);
      });

      renderImadakeSection();
    }, IMADAKE_CARD_TRANSLATION_RETRY_DELAY_MS);
  }
}

function getImadakeLiveStateText(
  liveState,
  language
) {
  if (
    !liveState ||
    typeof liveState.type !== "string" ||
    typeof liveState.status !== "string"
  ) {
    return "";
  }

  const statusText =
    getMachinauTranslation(
      "imadake_live_" + liveState.type + "_" + liveState.status,
      language
    );

  if (!statusText) {
    return "";
  }

  if (
    typeof liveState.quantity === "number" &&
    Number.isFinite(liveState.quantity) &&
    liveState.status !== "sold_out" &&
    liveState.status !== "full"
  ) {
    return (
      statusText +
      "・" +
      getMachinauTranslation(
        "imadake_live_quantity",
        language
      ).replace(
        "{COUNT}",
        String(liveState.quantity)
      )
    );
  }

  return statusText;
}

// 掲載の残り時間(1時間未満は分、それ以上は時間。切り捨て)。
function getImadakeRemainingText(
  expiresAt,
  language,
  nowMillis
) {
  const expiresAtMillis =
    Date.parse(expiresAt);

  if (!Number.isFinite(expiresAtMillis)) {
    return "";
  }

  const remainingMinutes =
    Math.floor((expiresAtMillis - nowMillis) / 60000);

  if (remainingMinutes < 1) {
    return "";
  }

  if (remainingMinutes < 60) {
    return getMachinauTranslation(
      "imadake_expires_in_minutes",
      language
    ).replace(
      "{MINUTES}",
      String(remainingMinutes)
    );
  }

  return getMachinauTranslation(
    "imadake_expires_in_hours",
    language
  ).replace(
    "{HOURS}",
    String(Math.floor(remainingMinutes / 60))
  );
}

function getImadakeAvailableUntilText(
  availableUntil,
  language
) {
  if (
    typeof availableUntil !== "string" ||
    !/^\d{2}:\d{2}$/.test(availableUntil)
  ) {
    return "";
  }

  return getMachinauTranslation(
    "imadake_available_until",
    language
  ).replace(
    "{TIME}",
    availableUntil
  );
}

function getImadakeSourceLanguageAttribute(
  post
) {
  return post && (post.sourceLanguage === "ja" || post.sourceLanguage === "en")
    ? post.sourceLanguage
    : "ja";
}

function buildImadakeCardHtml(
  post,
  language,
  nowMillis
) {
  const text =
    getImadakeCardDisplayText(post, language);

  const sourceLanguage =
    getImadakeSourceLanguageAttribute(post);

  // タイトル・紹介文の言語(訳を表示中は表示言語、原文なら投稿の言語)。
  const textLanguage =
    text.isOriginal
      ? sourceLanguage
      : language;

  // 訳を表示中：「自動翻訳」＋「原文を見る」。原文を表示中で訳がある：「翻訳を見る」。
  // 訳が無い：従来どおり「お店が書いた原文」の注記(投稿の言語と表示言語が違う時)。
  const toggleButtonHtml =
    text.hasTranslation
      ? '<button class="imadake-translation-toggle" type="button" data-imadake-post-id="' +
        escapeHtml(post.postId) +
        '" onclick="toggleImadakeCardOriginal(this.getAttribute(\'data-imadake-post-id\'))">' +
        escapeHtml(
          getMachinauTranslation(
            text.isOriginal
              ? "imadake_show_translation"
              : "imadake_show_original",
            language
          )
        ) +
        "</button>"
      : "";

  const languageNoteHtml =
    !text.isOriginal
      ? '<p class="imadake-original-note">' +
        '<span class="imadake-auto-translated-label">' +
          escapeHtml(getMachinauTranslation("imadake_auto_translated", language)) +
        "</span>" +
        toggleButtonHtml +
        "</p>"
      : sourceLanguage !== language
        ? '<p class="imadake-original-note">' +
          escapeHtml(getMachinauTranslation("imadake_original_language_note", language)) +
          toggleButtonHtml +
          "</p>"
        : "";

  const imageUrl =
    typeof post.imageUrl === "string"
      ? getSafeImageUrl(post.imageUrl)
      : "";

  const visualHtml =
    imageUrl !== ""
      ? '<img src="' +
        escapeHtml(
          buildOptimizedImageUrl(
            imageUrl,
            { width: OPTIMIZED_IMAGE_WIDTH_CARD }
          )
        ) +
        '" alt="" loading="lazy" onerror="handleBrokenImage(this)">'
      : '<span class="imadake-card-emoji" aria-hidden="true">' +
        (IMADAKE_CATEGORY_EMOJI[post.categoryCode] || IMADAKE_CATEGORY_EMOJI.other) +
        "</span>";

  // トップページ改修(モカ案ブレンド)｜「○分前」と「距離」をチップの先頭へ追加する。
  // どちらも公開APIの返却済み項目(publishedAt / distanceKm)だけで作り、
  // 「続きを見る」導線・CV計測の条件には一切触れない(表示の追加のみ)。
  const publishedAgoText =
    formatTodayFeedAgo(
      getDateValue(post.publishedAt),
      language
    );

  const distanceText =
    Number.isFinite(post.distanceKm)
      ? getMachinauTranslation(
          "imadake_distance",
          language
        ).replace(
          "{KM}",
          String(Math.round(post.distanceKm * 10) / 10)
        )
      : "";

  const chips =
    [
      publishedAgoText,
      distanceText,
      getImadakeLiveStateText(post.liveState, language),
      getImadakeAvailableUntilText(post.availableUntil, language),
      getImadakeRemainingText(post.expiresAt, language, nowMillis)
    ].filter(function(chipText) {
      return chipText !== "";
    });

  const excerptText =
    text.excerpt !== ""
      ? text.excerpt + (post.excerptTruncated === true ? "…" : "")
      : "";

  // 収益化 STEP 3｜この旅行者が閲覧済み(サーバー記録で確認済み)の投稿は、「続きを見る」を
  // 出さずに詳細本文を最初から表示する(同じ旅行者・同じ投稿ではCVを追加しない)。
  // 他の旅行者の閲覧は関係しない(未閲覧の旅行者には常に「続きを見る」を出す)。
  const viewedPost =
    getImadakeViewedPost(post.postId);

  if (viewedPost) {
    const bodyText =
      typeof viewedPost.body === "string"
        ? viewedPost.body
        : "";

    const viewedRowsHtml =
      buildImadakeDetailRowsHtml(viewedPost, language, sourceLanguage);

    // 閲覧済みでも、写真と見出しから詳細(全写真)を開き直せるようにする
    // (2026-11-29 代表決定の続き。CVは同じ投稿では追加されない)。
    return (
      '<article class="imadake-card imadake-card-viewed imadake-card-openable" data-imadake-post-id="' + escapeHtml(post.postId) + '">' +
        '<div class="imadake-card-visual" data-imadake-post-id="' + escapeHtml(post.postId) + '" onclick="openImadakeDetail(this.getAttribute(\'data-imadake-post-id\'))">' + visualHtml + "</div>" +
        '<div class="imadake-card-body">' +
          '<div class="imadake-card-meta">' +
            '<span class="imadake-pr-badge">' +
              escapeHtml(getMachinauTranslation("imadake_pr_label", language)) +
            "</span>" +
            '<span class="imadake-card-store" lang="' + sourceLanguage + '">' +
              escapeHtml(post.storeName) +
            "</span>" +
          "</div>" +
          '<p class="imadake-card-title" lang="' + textLanguage + '" data-imadake-post-id="' + escapeHtml(post.postId) + '" onclick="openImadakeDetail(this.getAttribute(\'data-imadake-post-id\'))">' +
            escapeHtml(text.headline) +
          "</p>" +
          (chips.length > 0
            ? '<div class="imadake-card-chips">' +
              chips.map(function(chipText) {
                return '<span class="imadake-chip">' + escapeHtml(chipText) + "</span>";
              }).join("") +
              "</div>"
            : "") +
          languageNoteHtml +
          // 見出しを訳で表示中でも、本文はお店が書いた原文(本文の翻訳は無い)。
          (!text.isOriginal && sourceLanguage !== language
            ? '<p class="imadake-original-note">' +
              escapeHtml(getMachinauTranslation("imadake_original_language_note", language)) +
              "</p>"
            : "") +
          '<p class="imadake-card-fulltext" lang="' + sourceLanguage + '">' +
            escapeHtml(bodyText) +
          "</p>" +
          (viewedRowsHtml !== "" ? '<div class="imadake-detail-rows">' + viewedRowsHtml + "</div>" : "") +
          buildImadakeActionLinksHtml(viewedPost.actionTargets, language) +
        "</div>" +
      "</article>"
    );
  }

  // 写真と見出しも「続きを見る」と同じ詳細を開く(2026-11-29 代表決定)。
  // 開く先・CVの数え方はボタンと完全に同じ(openImadakeDetail経由)。
  return (
    '<article class="imadake-card imadake-card-openable" data-imadake-post-id="' + escapeHtml(post.postId) + '">' +
      '<div class="imadake-card-visual" data-imadake-post-id="' + escapeHtml(post.postId) + '" onclick="openImadakeDetail(this.getAttribute(\'data-imadake-post-id\'))">' + visualHtml + "</div>" +
      '<div class="imadake-card-body">' +
        '<div class="imadake-card-meta">' +
          '<span class="imadake-pr-badge">' +
            escapeHtml(getMachinauTranslation("imadake_pr_label", language)) +
          "</span>" +
          '<span class="imadake-card-store" lang="' + sourceLanguage + '">' +
            escapeHtml(post.storeName) +
          "</span>" +
        "</div>" +
        '<p class="imadake-card-title" lang="' + textLanguage + '" data-imadake-post-id="' + escapeHtml(post.postId) + '" onclick="openImadakeDetail(this.getAttribute(\'data-imadake-post-id\'))">' +
          escapeHtml(text.headline) +
        "</p>" +
        (excerptText !== ""
          ? '<p class="imadake-card-excerpt" lang="' + textLanguage + '">' +
            escapeHtml(excerptText) +
            "</p>"
          : "") +
        (chips.length > 0
          ? '<div class="imadake-card-chips">' +
            chips.map(function(chipText) {
              return '<span class="imadake-chip">' + escapeHtml(chipText) + "</span>";
            }).join("") +
            "</div>"
          : "") +
        languageNoteHtml +
        '<button class="imadake-read-more" type="button" data-imadake-post-id="' +
          escapeHtml(post.postId) +
          '" onclick="openImadakeDetail(this.getAttribute(\'data-imadake-post-id\'))">' +
          escapeHtml(getMachinauTranslation("imadake_read_more", language)) +
        "</button>" +
      "</div>" +
    "</article>"
  );
}

// 独立枠を描く。表示のたびに期限切れを除く(CDNに古い一覧が残っていても、期限切れの
// カードは出さない)。0件なら枠ごと隠す。
function renderImadakeSection() {
  // 今日のフィード(03)は imadakeNearbyPosts を直接読むため、再描画だけ予約する。
  queueTodayFeedRender();

  const section =
    document.getElementById("imadakeSection");

  const cardList =
    document.getElementById("imadakeCardList");

  if (!section || !cardList) {
    return;
  }

  const nowMillis =
    Date.now();

  const language =
    getCurrentMachinauLanguage();

  const visiblePosts =
    imadakeNearbyPosts.filter(function(post) {
      return isImadakePostStillListed(post, nowMillis);
    });

  if (visiblePosts.length === 0) {
    cardList.innerHTML = "";
    section.hidden = true;
    stopImadakeExpiryCheck();
    renderTodayNowEmptySection(imadakeNearbyLoadState === "ok");
    return;
  }

  cardList.innerHTML =
    visiblePosts
      .map(function(post) {
        return buildImadakeCardHtml(post, language, nowMillis);
      })
      .join("");

  const liveCount =
    document.getElementById("imadakeLiveCount");

  if (liveCount) {
    liveCount.textContent =
      getMachinauTranslation("imadake_live_count", language)
        .replace("{count}", String(visiblePosts.length));

    liveCount.hidden = false;
  }

  section.hidden = false;
  renderTodayNowEmptySection(false);
  startImadakeExpiryCheck();

  // 専用一覧ページへの入口。現在地が分かっていれば座標を引き継ぐ(小数点以下3桁)。
  const listLink =
    document.getElementById("imadakeListLink");

  if (listLink) {
    listLink.href =
      typeof userLatitude === "number" && Number.isFinite(userLatitude) &&
      typeof userLongitude === "number" && Number.isFinite(userLongitude)
        ? "imadake-list.html?lat=" + formatImadakeCoordinate(userLatitude) + "&lng=" + formatImadakeCoordinate(userLongitude)
        : "imadake-list.html";
  }

  // 今だけ投稿 カード翻訳 STEP 3｜表示中のカードで訳がまだ無いものだけを頼む。
  requestImadakeCardTranslationsIfNeeded(visiblePosts);
}

// ---- サイト全体改善 第5弾｜今だけ投稿が0件の日の「今日の今」 ----
// 0件の日に出す枠。中身は見出し・案内文と「見つけた「今」を投稿する」ボタンだけ
// (旧来の他枠への移動リンク行は、今だけ投稿と関係がないため置かない)。
function renderTodayNowEmptySection(
  show
) {
  const section =
    document.getElementById("todayNowEmptySection");

  if (!section) {
    return;
  }

  section.hidden = !show;
}

function startImadakeExpiryCheck() {
  if (imadakeExpiryCheckTimer !== null) {
    return;
  }

  imadakeExpiryCheckTimer =
    setInterval(
      renderImadakeSection,
      IMADAKE_EXPIRY_CHECK_INTERVAL_MS
    );
}

function stopImadakeExpiryCheck() {
  if (imadakeExpiryCheckTimer === null) {
    return;
  }

  clearInterval(imadakeExpiryCheckTimer);
  imadakeExpiryCheckTimer = null;
}

// ---- 収益化 STEP 3｜閲覧済み(旅行者uid×投稿)の状態 ----

// 今の旅行者(既定appの匿名ログイン)のuid。分からない時は""(閲覧済みの判断に使わない)。
function getCurrentImadakeTravelerUid() {
  try {
    if (typeof firebase === "undefined" || !firebase.auth) {
      return "";
    }

    const user =
      firebase.auth().currentUser;

    return user && user.isAnonymous && typeof user.uid === "string"
      ? user.uid
      : "";
  } catch (error) {
    return "";
  }
}

// サーバーで閲覧済みと確かめた投稿の詳細。今のuidと一致する時だけ返す。
function getImadakeViewedPost(
  postId
) {
  const uid =
    getCurrentImadakeTravelerUid();

  if (
    uid === "" ||
    imadakeViewedState.uid !== uid ||
    !Object.prototype.hasOwnProperty.call(imadakeViewedState.posts, postId)
  ) {
    return null;
  }

  return imadakeViewedState.posts[postId];
}

function readImadakeViewedStoragePostIds(
  uid
) {
  try {
    const stored =
      JSON.parse(localStorage.getItem(IMADAKE_VIEWED_STORAGE_KEY) || "null");

    return stored &&
      stored.uid === uid &&
      Array.isArray(stored.postIds)
      ? stored.postIds.filter(function(postId) {
          return typeof postId === "string" && postId !== "";
        })
      : [];
  } catch (error) {
    return [];
  }
}

function writeImadakeViewedStoragePostIds(
  uid,
  postIds
) {
  try {
    localStorage.setItem(
      IMADAKE_VIEWED_STORAGE_KEY,
      JSON.stringify({
        uid: uid,
        postIds: postIds.slice(-IMADAKE_VIEWED_STORAGE_MAX)
      })
    );
  } catch (error) {
    // localStorageが使えなくても、サーバー記録での表示は続ける。
  }
}

// サーバーが「この旅行者のCV記録がある」と返した投稿を閲覧済みにする。
function rememberImadakeViewedPost(
  uid,
  post
) {
  if (uid === "" || !post || typeof post.postId !== "string") {
    return;
  }

  if (imadakeViewedState.uid !== uid) {
    imadakeViewedState = { uid: uid, posts: {} };
  }

  imadakeViewedState.posts[post.postId] =
    post;

  const postIds =
    readImadakeViewedStoragePostIds(uid).filter(function(postId) {
      return postId !== post.postId;
    });

  postIds.push(post.postId);

  writeImadakeViewedStoragePostIds(uid, postIds);
}

// 一覧の表示中の投稿のうち、この旅行者が以前に開いた(localStorageの手がかりがある)投稿だけを
// サーバー(POST imadakeViewedPosts)で確かめる。サーバーが記録を返した投稿だけ閲覧済みにし、
// 返さなかった投稿は手がかりから外す。匿名ログインが無い・手がかりが無い時は何もしない
// (初回表示のまま)。旅行者ごとの確認のため、共有キャッシュされる一覧APIとは別の通信。
async function refreshImadakeViewedPosts() {
  const checkSequence =
    ++imadakeViewedCheckSequence;

  try {
    const idToken =
      await getExistingTownNowIdToken();

    const uid =
      getCurrentImadakeTravelerUid();

    if (idToken === "" || uid === "") {
      return;
    }

    const storedPostIds =
      readImadakeViewedStoragePostIds(uid);

    const candidatePostIds =
      imadakeNearbyPosts
        .map(function(post) {
          return post.postId;
        })
        .filter(function(postId) {
          return (
            storedPostIds.indexOf(postId) !== -1 &&
            !(imadakeViewedState.uid === uid && imadakeViewedState.posts[postId])
          );
        })
        .slice(0, IMADAKE_VIEWED_CHECK_LIMIT);

    if (candidatePostIds.length === 0) {
      return;
    }

    const response =
      await fetch(
        "/api/moderate-submission",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + idToken
          },
          body: JSON.stringify({
            mode: "imadakeViewedPosts",
            postIds: candidatePostIds
          })
        }
      );

    const responseData =
      await response.json();

    if (
      checkSequence !== imadakeViewedCheckSequence ||
      getCurrentImadakeTravelerUid() !== uid ||
      !response.ok ||
      !responseData ||
      responseData.success !== true ||
      !Array.isArray(responseData.posts)
    ) {
      return;
    }

    const confirmedPostIds =
      [];

    responseData.posts.forEach(function(post) {
      if (post && typeof post.postId === "string" && candidatePostIds.indexOf(post.postId) !== -1) {
        rememberImadakeViewedPost(uid, post);
        confirmedPostIds.push(post.postId);
      }
    });

    // サーバーに記録が無かった手がかりは消す(localStorageだけで閲覧済みとは扱わない)。
    writeImadakeViewedStoragePostIds(
      uid,
      readImadakeViewedStoragePostIds(uid).filter(function(postId) {
        return (
          candidatePostIds.indexOf(postId) === -1 ||
          confirmedPostIds.indexOf(postId) !== -1
        );
      })
    );

    if (confirmedPostIds.length > 0) {
      renderImadakeSection();
    }
  } catch (error) {
    // 確認できない時は初回表示のまま(開けばサーバーが重複CVにせず本文を返す)。
  }
}

// 同じブラウザでログイン中の店舗アカウント(名前付きapp "machinauStoreAccount"、
// store-account.htmlと同じ)のIDトークン。ログインしていない・確認できない時は""。
// 読むだけで、ここからログイン・ログアウトはしない(旅行者の匿名ログインとは別のapp)。
const IMADAKE_STORE_AUTH_APP_NAME =
  "machinauStoreAccount";

const IMADAKE_STORE_AUTH_WAIT_MS =
  1500;

function getImadakeStoreOwnerIdToken() {
  return new Promise(
    function(resolve) {
      let storeAuth;

      try {
        if (typeof firebase === "undefined" || !firebase.auth || !firebase.apps) {
          resolve("");
          return;
        }

        const defaultApp =
          window.machinauFirebaseApp || firebase.app();

        const storeApp =
          firebase.apps.find(function(app) {
            return app.name === IMADAKE_STORE_AUTH_APP_NAME;
          }) ||
          firebase.initializeApp(defaultApp.options, IMADAKE_STORE_AUTH_APP_NAME);

        storeAuth =
          storeApp.auth();
      } catch (error) {
        resolve("");
        return;
      }

      let settled =
        false;

      let unsubscribe =
        null;

      const finish =
        function(token) {
          if (settled) {
            return;
          }

          settled =
            true;

          window.clearTimeout(timeoutId);

          if (unsubscribe) {
            window.setTimeout(unsubscribe, 0);
          }

          resolve(token);
        };

      const timeoutId =
        window.setTimeout(
          function() {
            finish("");
          },
          IMADAKE_STORE_AUTH_WAIT_MS
        );

      try {
        unsubscribe =
          storeAuth.onAuthStateChanged(
            function(user) {
              if (!user || user.isAnonymous) {
                finish("");
                return;
              }

              user
                .getIdToken()
                .then(
                  finish,
                  function() {
                    finish("");
                  }
                );
            }
          );
      } catch (error) {
        finish("");
      }
    }
  );
}

// GA4：この旅行者の初回閲覧(有効CV)が今回サーバーで記録された時だけ送る。分析用で、
// 料金の根拠にはしない(料金はサーバーの台帳だけ)。
function sendImadakeFirstViewAnalytics(
  post
) {
  if (!post || imadakeCvAnalyticsSentPostIds.has(post.postId)) {
    return;
  }

  imadakeCvAnalyticsSentPostIds.add(post.postId);

  sendMachinauAnalyticsEvent(
    "imadake_first_view",
    {
      post_id: post.postId,
      category_code: post.categoryCode || "",
      ui_language: getCurrentMachinauLanguage()
    }
  );
}

// 詳細を取得する。POST imadakeDetailOpen(サーバーが初回閲覧＝CVを記録してから本文を返す。
// 同じ旅行者の2回目以降・再試行はCVを増やさず本文を返す)。
//   ・匿名ログインできない時はトークン無しで送る(CVは記録しない。課金対象の投稿はサーバーが
//     詳細を返さず retryable を返すため、再試行の表示にする)
//   ・店舗ログイン中なら店舗トークンも送る(本人の閲覧かどうかはサーバーが照合する)
//   ・通信・サーバーの障害時だけ、従来のGET imadakePostGetへ戻る。課金対象の投稿は
//     GETでは本文が返らない(bodyProtected)ため、本文を出さず再試行の表示にする
// 戻り値：{ postId, state, post, viewedChanged }
async function fetchImadakeDetailWithCv(
  postId
) {
  let travelerToken =
    "";

  try {
    travelerToken =
      await getAnonymousIdTokenForLocationCollection();
  } catch (error) {
    travelerToken = "";
  }

  const travelerUid =
    travelerToken !== ""
      ? getCurrentImadakeTravelerUid()
      : "";

  const storeToken =
    await getImadakeStoreOwnerIdToken();

  const headers = {
    "Content-Type": "application/json"
  };

  if (travelerToken !== "") {
    headers.Authorization = "Bearer " + travelerToken;
  }

  if (storeToken !== "") {
    headers["X-Machinau-Store-Authorization"] = "Bearer " + storeToken;
  }

  let response =
    null;

  let responseData =
    null;

  try {
    response =
      await fetch(
        "/api/moderate-submission",
        {
          method: "POST",
          headers: headers,
          body: JSON.stringify({
            mode: "imadakeDetailOpen",
            postId: postId
          })
        }
      );

    try {
      responseData =
        await response.json();
    } catch (jsonError) {
      responseData = null;
    }
  } catch (networkError) {
    response = null;
  }

  if (
    response &&
    response.ok &&
    responseData &&
    responseData.success === true &&
    responseData.post
  ) {
    const cv =
      responseData.cv || {};

    let viewedChanged =
      false;

    // サーバーにこの旅行者の記録がある(今回記録した／既にあった)時だけ閲覧済みにする。
    if (
      travelerUid !== "" &&
      (cv.status === "new" || cv.status === "existing") &&
      getCurrentImadakeTravelerUid() === travelerUid
    ) {
      rememberImadakeViewedPost(travelerUid, responseData.post);
      viewedChanged = true;
    }

    if (cv.status === "new" && cv.counted === true) {
      sendImadakeFirstViewAnalytics(responseData.post);
    }

    return isImadakePostStillListed(responseData.post, Date.now())
      ? { postId: postId, state: "ready", post: responseData.post, viewedChanged: viewedChanged }
      : { postId: postId, state: "ended", post: null, viewedChanged: viewedChanged };
  }

  if (response && response.status === 404) {
    return { postId: postId, state: "ended", post: null, viewedChanged: false };
  }

  // STEP 48-D｜課金対象の投稿でCVの成立を確認できなかった(サーバーが詳細を返さなかった)時は、
  // 再試行の表示にする(GETでも本文は返らないため戻らない)。
  if (responseData && responseData.retryable === true) {
    return { postId: postId, state: "error", post: null, viewedChanged: false };
  }

  return fetchImadakeDetailFromPublicGet(postId);
}

// 障害時の戻り先(課金対象外の投稿だけ本文が返る、従来のGET)。
async function fetchImadakeDetailFromPublicGet(
  postId
) {
  try {
    const response =
      await fetch(
        "/api/moderate-submission?" +
          new URLSearchParams({
            mode: "imadakePostGet",
            postId: postId
          }).toString()
      );

    let responseData =
      null;

    try {
      responseData =
        await response.json();
    } catch (jsonError) {
      responseData = null;
    }

    if (response.status === 404) {
      return { postId: postId, state: "ended", post: null, viewedChanged: false };
    }

    if (
      response.ok &&
      responseData &&
      responseData.success === true &&
      responseData.post &&
      responseData.bodyProtected !== true
    ) {
      // 掲載終了(期限を過ぎていた)なら終了表示。
      return isImadakePostStillListed(responseData.post, Date.now())
        ? { postId: postId, state: "ready", post: responseData.post, viewedChanged: false }
        : { postId: postId, state: "ended", post: null, viewedChanged: false };
    }
  } catch (error) {
    // 下の再試行表示へ。
  }

  return { postId: postId, state: "error", post: null, viewedChanged: false };
}

// 「もう一度読み込む」(詳細の取得に失敗した時)。
function retryImadakeDetail() {
  if (
    imadakeDetailState &&
    imadakeDetailState.state === "error" &&
    typeof imadakeDetailState.postId === "string"
  ) {
    // STEP 48｜共有リンクの紹介の読み込みに失敗した時は、紹介を読み直す(詳細・CVへは進めない)。
    if (imadakeDetailState.shared === true) {
      openImadakeSharedPreview(imadakeDetailState.postId);
      return;
    }

    openImadakeDetail(imadakeDetailState.postId);
  }
}

// ---- 詳細 ----

async function openImadakeDetail(
  postId
) {
  const modal =
    document.getElementById("imadakeDetailModal");

  if (
    !modal ||
    typeof postId !== "string" ||
    postId === ""
  ) {
    return;
  }

  const requestSequence =
    ++imadakeDetailRequestSequence;

  imadakeDetailState = {
    postId: postId,
    state: "loading",
    post: null
  };

  renderImadakeDetail();

  modal.classList.add("visible");
  document.body.style.overflow = "hidden";

  let nextState;

  try {
    nextState =
      await fetchImadakeDetailWithCv(postId);
  } catch (error) {
    nextState = { postId: postId, state: "error", post: null };
  }

  if (requestSequence !== imadakeDetailRequestSequence) {
    // 詳細を閉じた・別の投稿を開いた後でも、閲覧済みになったカードは全文表示に変える。
    if (nextState.viewedChanged) {
      renderImadakeSection();
    }

    return;
  }

  imadakeDetailState = {
    postId: nextState.postId,
    state: nextState.state,
    post: nextState.post
  };

  if (nextState.viewedChanged) {
    // 閲覧済みになったカードは、次から「続きを見る」無しの全文表示(詳細の後ろで描き直す)。
    renderImadakeSection();
  }

  if (nextState.state === "ended") {
    // 一覧からも外す(次の一覧取得まで期限切れ・終了済みのカードを出さない)。
    imadakeNearbyPosts =
      imadakeNearbyPosts.filter(function(post) {
        return post.postId !== postId;
      });

    renderImadakeSection();
  }

  renderImadakeDetail();
}

function buildImadakeDetailRowHtml(
  labelKey,
  valueText,
  language,
  sourceLanguage
) {
  return (
    '<div class="imadake-detail-row">' +
      '<span class="imadake-detail-label">' +
        escapeHtml(getMachinauTranslation(labelKey, language)) +
      "</span>" +
      '<span class="imadake-detail-value"' +
        (sourceLanguage ? ' lang="' + sourceLanguage + '"' : "") +
        ">" +
        escapeHtml(valueText) +
      "</span>" +
    "</div>"
  );
}

function buildImadakeActionLinksHtml(
  actionTargets,
  language
) {
  if (!actionTargets || typeof actionTargets !== "object") {
    return "";
  }

  const links =
    [];

  const phone =
    typeof actionTargets.phone === "string"
      ? actionTargets.phone.replace(/[^0-9+]/g, "")
      : "";

  if (phone !== "") {
    links.push(
      '<a class="imadake-action-link" href="tel:' + escapeHtml(phone) + '">' +
        escapeHtml(getMachinauTranslation("imadake_action_phone", language)) +
      "</a>"
    );
  }

  [
    ["reservationUrl", "imadake_action_reservation"],
    ["orderUrl", "imadake_action_order"],
    ["websiteUrl", "imadake_action_website"],
    ["socialUrl", "imadake_action_social"]
  ].forEach(function(entry) {
    const safeUrl =
      getSafeWebsiteUrl(actionTargets[entry[0]]);

    if (safeUrl !== "") {
      links.push(
        '<a class="imadake-action-link" href="' + escapeHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer">' +
          escapeHtml(getMachinauTranslation(entry[1], language)) +
        "</a>"
      );
    }
  });

  return links.length > 0
    ? '<div class="imadake-action-links">' + links.join("") + "</div>"
    : "";
}

// 詳細の補足行(イベント時間・会場・料金・価格・支払い・場所)。詳細モーダルと閲覧済みカードで共通。
function buildImadakeDetailRowsHtml(
  post,
  language,
  sourceLanguage
) {
  const categoryFields =
    post.categoryFields && typeof post.categoryFields === "object"
      ? post.categoryFields
      : {};

  let rowsHtml =
    "";

  if (
    typeof categoryFields.startTime === "string" &&
    categoryFields.startTime !== ""
  ) {
    rowsHtml +=
      buildImadakeDetailRowHtml(
        "imadake_detail_event_time_label",
        categoryFields.startTime +
          (typeof categoryFields.endTime === "string" && categoryFields.endTime !== ""
            ? "〜" + categoryFields.endTime
            : ""),
        language,
        ""
      );
  }

  if (typeof categoryFields.venue === "string" && categoryFields.venue !== "") {
    rowsHtml += buildImadakeDetailRowHtml("imadake_detail_event_venue_label", categoryFields.venue, language, sourceLanguage);
  }

  if (typeof categoryFields.feeText === "string" && categoryFields.feeText !== "") {
    rowsHtml += buildImadakeDetailRowHtml("imadake_detail_event_fee_label", categoryFields.feeText, language, sourceLanguage);
  }

  if (typeof post.priceText === "string" && post.priceText !== "") {
    rowsHtml += buildImadakeDetailRowHtml("imadake_detail_price_label", post.priceText, language, sourceLanguage);
  }

  const paymentText =
    (Array.isArray(post.paymentMethods) ? post.paymentMethods : [])
      .map(function(code) {
        return getMachinauTranslation("imadake_payment_" + code, language);
      })
      .filter(function(label) {
        return label !== "";
      })
      .join("・");

  if (paymentText !== "") {
    rowsHtml += buildImadakeDetailRowHtml("imadake_detail_payment_label", paymentText, language, "");
  }

  if (typeof post.address === "string" && post.address !== "") {
    rowsHtml += buildImadakeDetailRowHtml("imadake_detail_place_label", post.address, language, sourceLanguage);
  }

  return rowsHtml;
}

// 今だけ投稿の詳細の写真は横スライド。2枚以上ある時は「n / 全部」の
// 印を写真の右下に出し、スライドに合わせて数字を進める。印が無いと
// 写真が何枚あるか・横に送れるかが分からないため(2026-11-29 代表指摘)。
function handleImadakeDetailImagesScroll(
  scroller
) {
  const wrap =
    scroller.parentElement;

  if (!wrap) {
    return;
  }

  const badge =
    wrap.querySelector(".imadake-detail-images-count");

  const firstImage =
    scroller.querySelector("img");

  if (!badge || !firstImage) {
    return;
  }

  const total =
    scroller.querySelectorAll("img").length;

  const step =
    firstImage.offsetWidth + 8;

  if (step <= 0 || total === 0) {
    return;
  }

  let index =
    Math.round(scroller.scrollLeft / step) + 1;

  if (index < 1) {
    index = 1;
  }

  if (index > total) {
    index = total;
  }

  badge.textContent =
    index + " / " + total;
}

function buildImadakeDetailImagesHtml(
  imageUrls
) {
  if (
    !Array.isArray(imageUrls) ||
    imageUrls.length === 0
  ) {
    return "";
  }

  const scrollerHtml =
    '<div class="imadake-detail-images" onscroll="handleImadakeDetailImagesScroll(this)">' +
    imageUrls.map(function(url) {
      return (
        '<img src="' +
        escapeHtml(buildOptimizedImageUrl(url, { width: OPTIMIZED_IMAGE_WIDTH_MODAL })) +
        '" alt="" loading="lazy" onerror="handleBrokenImage(this)">'
      );
    }).join("") +
    "</div>";

  if (imageUrls.length < 2) {
    return scrollerHtml;
  }

  return (
    '<div class="imadake-detail-images-wrap">' +
    scrollerHtml +
    '<span class="imadake-detail-images-count">1 / ' +
    imageUrls.length +
    "</span></div>"
  );
}

function buildImadakeDetailHtml(
  post,
  language
) {
  const sourceLanguage =
    getImadakeSourceLanguageAttribute(post);

  const imageUrls =
    (Array.isArray(post.imageUrls) ? post.imageUrls : [])
      .map(getSafeImageUrl)
      .filter(function(url) {
        return url !== "";
      });

  const imagesHtml =
    buildImadakeDetailImagesHtml(imageUrls);

  const chips =
    [
      getMachinauTranslation("imadake_category_" + post.categoryCode, language),
      getImadakeLiveStateText(post.liveState, language),
      getImadakeAvailableUntilText(post.availableUntil, language),
      getImadakeRemainingText(post.expiresAt, language, Date.now())
    ].filter(function(chipText) {
      return chipText !== "";
    });

  const categoryFields =
    post.categoryFields && typeof post.categoryFields === "object"
      ? post.categoryFields
      : {};

  [
    ["takeout", "imadake_feature_takeout"],
    ["sameDayReservation", "imadake_feature_same_day_reservation"],
    ["holdAvailable", "imadake_feature_hold_available"],
    ["newArrival", "imadake_feature_new_arrival"]
  ].forEach(function(entry) {
    if (categoryFields[entry[0]] === true) {
      chips.push(getMachinauTranslation(entry[1], language));
    }
  });

  const rowsHtml =
    buildImadakeDetailRowsHtml(post, language, sourceLanguage);

  return (
    imagesHtml +
    '<div class="imadake-detail-meta">' +
      '<span class="imadake-pr-badge">' +
        escapeHtml(getMachinauTranslation("imadake_pr_label", language)) +
      "</span>" +
      '<span class="imadake-card-store" lang="' + sourceLanguage + '">' +
        escapeHtml(post.storeName) +
      "</span>" +
    "</div>" +
    '<h3 id="imadakeDetailTitle" class="imadake-detail-title" lang="' + sourceLanguage + '">' +
      escapeHtml(post.headline) +
    "</h3>" +
    (chips.length > 0
      ? '<div class="imadake-card-chips">' +
        chips.map(function(chipText) {
          return '<span class="imadake-chip">' + escapeHtml(chipText) + "</span>";
        }).join("") +
        "</div>"
      : "") +
    (sourceLanguage !== language
      ? '<p class="imadake-original-note">' +
        escapeHtml(getMachinauTranslation("imadake_original_language_note", language)) +
        "</p>"
      : "") +
    '<p class="imadake-detail-text" lang="' + sourceLanguage + '">' +
      escapeHtml(post.body) +
    "</p>" +
    (rowsHtml !== "" ? '<div class="imadake-detail-rows">' + rowsHtml + "</div>" : "") +
    buildImadakeActionLinksHtml(post.actionTargets, language) +
    // STEP 48｜シェア(共有するのは投稿IDのURLだけ。開いた人の詳細は「続きを見る」から)。
    buildMachinauShareAreaHtml("imadake", post.postId, post.headline, language) +
    '<p class="imadake-detail-note">' +
      escapeHtml(getMachinauTranslation("imadake_detail_check_note", language)) +
    "</p>"
  );
}

function renderImadakeDetail() {
  const body =
    document.getElementById("imadakeDetailBody");

  if (!body || !imadakeDetailState) {
    return;
  }

  const language =
    getCurrentMachinauLanguage();

  if (
    imadakeDetailState.state === "ready" &&
    imadakeDetailState.post
  ) {
    body.innerHTML =
      buildImadakeDetailHtml(
        imadakeDetailState.post,
        language
      );
    return;
  }

  // STEP 48｜共有リンクから開いた時の紹介(カードと同じ内容と「続きを見る」。CVは記録しない)。
  if (
    imadakeDetailState.state === "preview" &&
    imadakeDetailState.post
  ) {
    body.innerHTML =
      buildImadakeSharedPreviewHtml(
        imadakeDetailState.post,
        language
      );
    return;
  }

  const messageKey =
    imadakeDetailState.state === "loading"
      ? "imadake_detail_loading"
      : imadakeDetailState.state === "ended"
        ? "imadake_detail_ended"
        : "imadake_detail_error";

  body.innerHTML =
    '<p id="imadakeDetailTitle" class="imadake-detail-message" role="status">' +
      escapeHtml(getMachinauTranslation(messageKey, language)) +
    "</p>" +
    (imadakeDetailState.state === "error"
      ? '<button class="imadake-read-more imadake-detail-retry" type="button" onclick="retryImadakeDetail()">' +
        escapeHtml(getMachinauTranslation("imadake_detail_retry", language)) +
        "</button>"
      : "");
}

function closeImadakeDetail() {
  const modal =
    document.getElementById("imadakeDetailModal");

  if (!modal) {
    return;
  }

  imadakeDetailRequestSequence++;
  imadakeDetailState = null;

  modal.classList.remove("visible");
  document.body.style.overflow = "";
}

function closeImadakeDetailOutside(
  event
) {
  if (event.target.id === "imadakeDetailModal") {
    closeImadakeDetail();
  }
}

document.addEventListener(
  "keydown",
  function(event) {
    const modal =
      document.getElementById("imadakeDetailModal");

    if (
      event.key === "Escape" &&
      modal &&
      modal.classList.contains("visible")
    ) {
      closeImadakeDetail();
    }
  }
);

// ============================================================
// STEP 48｜シェア(今だけ投稿の詳細・無料店舗の詳細)と、共有リンクで開いた時の表示
// ============================================================
// ・共有するURLは正式なドメインの決まった形だけ(位置情報・利用者のID・言語は含めない。
//   PreviewやローカルのURLにもしない)：
//     今だけ投稿 https://machinau.jp/share/imadake/{投稿ID}
//     無料店舗   https://machinau.jp/share/shop/{ID}(運営掲載の常設店舗広告は submission ID)
//     正式店舗   https://machinau.jp/shop/{storeId}(STEP 56：店舗ごとの固定の公開ページ。旧 /share/shop/sp_{storeId} も有効)
//   STEP 48-B｜/share/ はLINE等のプレビュー(OGP)を返すページ(api/_lib/share-preview.js)で、人が開くと
//   すぐ下の直接表示(/?imadake= ・ /?shop=)へ移る。/?imadake= ・ /?shop= を直接開いても同じ表示。
//   読みものの記事は記事ページ(api/moderate-submission.js の buildColumnArticleHtml)が自分のURLを共有する。
// ・Web Share API が使える環境ではそれを使い、使えない・失敗した時はリンクをコピーする。
//   コピーもできない時は、リンクを画面に出して手でコピーしてもらう。
// ・共有リンクで開いた時の公開の条件は今までと同じ：
//   今だけ投稿は公開中・期限内のものだけ(GET imadakePostGet。終わっていれば「掲載は終了しました」)。
//   開いた時はカードと同じ紹介だけを出し、詳細は「続きを見る」を押した時だけ既存の
//   openImadakeDetail(POST imadakeDetailOpen、初回閲覧のCV)で開く(CVの判定・料金台帳は変えない)。
//   店舗は、TOPが読み込んだ公開中の一覧(shops の運営掲載・正式店舗)にある時だけ詳細を開く。
//   引き継ぎで一覧から外した運営掲載は、引き継いだ正式店舗を開く(無ければ開かない)。
//   一覧の15kmの条件(カードの表示範囲)は変えない(お気に入りと同じく、詳細は距離に関係なく開く)。

const MACHINAU_SHARE_ORIGIN =
  "https://machinau.jp";

const MACHINAU_SHARE_ID_PATTERN =
  /^[A-Za-z0-9_-]{1,100}$/;

const MACHINAU_SHARE_KINDS =
  ["imadake", "shop", "post"];

// 完成形 B｜共有できる期限つきの公開投稿の種類(地域情報・運営のお知らせ・店舗の投稿・街で見つけた)。
const MACHINAU_SHAREABLE_POST_TYPES =
  ["ai_news", "operator_news", "shop_post", "user_post"];

const SHARED_LINK_NOTICE_HIDE_MS =
  10000;

// 共有リンク(?shop=)の店舗。無料掲載と正式店舗の両方の読み込みが済むまで待つ。
var pendingSharedShopId =
  "";

// 完成形 B｜共有リンク(?post=)の投稿。公開一覧(submissions)の読み込みが済むまで待つ。
var pendingSharedPostId =
  "";

// 期限つきの公開投稿で、今も期限内のものだけ共有できる(常設店舗広告・正式店舗・その他は対象外)。
function isShareableMachinauPost(
  shop
) {
  return (
    !!shop &&
    shop.isPermanentAd !== true &&
    MACHINAU_SHAREABLE_POST_TYPES.includes(getShopListingTypeForAnalytics(shop)) &&
    getDateValue(shop.expiresAt) > Date.now()
  );
}

// 共有の画面を開いている間に、もう一度押されても重ねて開かない。
var machinauShareInProgress =
  false;

var sharedLinkNoticeTimer =
  null;

function buildMachinauShareUrl(
  kind,
  id
) {
  if (
    !MACHINAU_SHARE_KINDS.includes(kind) ||
    typeof id !== "string" ||
    !MACHINAU_SHARE_ID_PATTERN.test(id)
  ) {
    return "";
  }

  // STEP 56｜店主が管理する正式店舗(sp_{storeId})は、店舗ごとの固定の公開ページを共有する
  // (OGP・検索用の正式な URL。旧い /share/shop/sp_{storeId} も店舗ページへ移る)。
  if (
    kind === "shop" &&
    id.indexOf("sp_") === 0 &&
    id.length > 3
  ) {
    return (
      MACHINAU_SHARE_ORIGIN +
      "/shop/" +
      encodeURIComponent(id.slice(3))
    );
  }

  return (
    MACHINAU_SHARE_ORIGIN +
    "/share/" +
    kind +
    "/" +
    encodeURIComponent(id)
  );
}

function buildMachinauShareAreaHtml(
  kind,
  id,
  title,
  language
) {
  if (buildMachinauShareUrl(kind, id) === "") {
    return "";
  }

  return (
    '<div class="machinau-share">' +
      '<button class="machinau-share-button" type="button"' +
        ' data-share-kind="' + escapeHtml(kind) + '"' +
        ' data-share-id="' + escapeHtml(id) + '"' +
        ' data-share-title="' + escapeHtml(typeof title === "string" ? title : "") + '"' +
        ' onclick="shareMachinauItemFromButton(this)">' +
        escapeHtml(getMachinauTranslation("share_button", language)) +
      "</button>" +
      '<div class="machinau-share-status" role="status" aria-live="polite"></div>' +
    "</div>"
  );
}

// 店舗の詳細(#shopModal)のシェア。無料店舗(運営掲載の常設店舗広告・有料の正式店舗)だけに出す。
// 無料オーナーカード(planTier==="free")は専用ページが無く、共有URLが
// /shop/{id} で404になるため、共有ボタンを出さない。
function updateShopModalShareArea(
  shop
) {
  const area =
    document.getElementById("modalShareArea");

  const button =
    document.getElementById("modalShareButton");

  if (!area || !button) {
    return;
  }

  const listingType =
    getShopListingTypeForAnalytics(shop);

  const shopId =
    String(shop.firestoreId || "");

  const isFreeOwnerCard =
    listingType === "store_profile" &&
    shop.planTier === "free";

  // 完成形 B｜無料店舗は "shop"、期限内の公開投稿は "post"。それ以外(期限切れ・その他)は出さない。
  // 無料オーナーカードも出さない(上のコメント参照)。
  const shareKind =
    isFreeOwnerCard
      ? ""
      : listingType === "free_listing" || listingType === "store_profile"
        ? "shop"
        : isShareableMachinauPost(shop)
          ? "post"
          : "";

  const shareable =
    shareKind !== "" &&
    buildMachinauShareUrl(shareKind, shopId) !== "";

  setMachinauShareStatus(
    area.querySelector(".machinau-share-status"),
    "",
    "",
    getCurrentMachinauLanguage()
  );

  area.style.display =
    shareable ? "" : "none";

  button.setAttribute("data-share-kind", shareable ? shareKind : "shop");
  button.setAttribute("data-share-id", shareable ? shopId : "");
  button.setAttribute("data-share-title", shareable ? String(shop.name || "") : "");
}

async function shareMachinauItemFromButton(
  button
) {
  if (!button || machinauShareInProgress) {
    return;
  }

  const shareKind =
    button.getAttribute("data-share-kind");

  const shareId =
    button.getAttribute("data-share-id");

  const url =
    buildMachinauShareUrl(
      shareKind,
      shareId
    );

  if (url === "") {
    return;
  }

  const status =
    button.parentNode
      ? button.parentNode.querySelector(".machinau-share-status")
      : null;

  machinauShareInProgress = true;
  try {
    const shareResult =
      await shareOrCopyMachinauUrl(
        url,
        button.getAttribute("data-share-title") || "",
        status
      );
    // 店舗の共有だけ shop_id を付ける(今だけ投稿・投稿のIDは店舗IDではない)。
    const shareEventParams = {
      content_type: shareKind || "",
      method: shareResult
    };

    if (shareKind === "shop" && shareId) {
      shareEventParams.shop_id = shareId;
    }

    sendMachinauAnalyticsEvent(
      "share",
      shareEventParams
    );
  } finally {
    machinauShareInProgress = false;
  }
}

// マチナウ自体のシェア(TOP のフッター・旅の保存箱)。共有する URL は常に正式な https://machinau.jp/。
const MACHINAU_SITE_SHARE_URL =
  MACHINAU_SHARE_ORIGIN + "/";

async function shareMachinauSite(
  button
) {
  if (!button || machinauShareInProgress) {
    return;
  }

  const language =
    getCurrentMachinauLanguage();

  const status =
    button.parentNode
      ? button.parentNode.querySelector(".machinau-share-status")
      : null;

  machinauShareInProgress = true;

  try {
    const shareResult =
      await shareOrCopyMachinauUrl(
        MACHINAU_SITE_SHARE_URL,
        getMachinauTranslation("site_share_title", language),
        status,
        getMachinauTranslation("site_share_text", language)
      );
    sendMachinauAnalyticsEvent(
      "share",
      { content_type: "site", method: shareResult }
    );
  } finally {
    machinauShareInProgress = false;
  }
}

// 結果："shared"(共有の画面で送った)・"cancelled"(共有の画面を閉じた)・"copied"・"failed"。
// text(任意)：共有の画面に添える紹介文(マチナウ自体のシェアだけ。URL は url で別に渡す)。
async function shareOrCopyMachinauUrl(
  url,
  title,
  status,
  text
) {
  const language =
    getCurrentMachinauLanguage();

  setMachinauShareStatus(status, "", "", language);

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function"
  ) {
    const shareData = {
      title: title !== "" ? title : document.title,
      url: url
    };

    if (typeof text === "string" && text !== "") {
      shareData.text = text;
    }

    try {
      if (
        typeof navigator.canShare !== "function" ||
        navigator.canShare(shareData)
      ) {
        await navigator.share(shareData);
        return "shared";
      }
    } catch (error) {
      if (error && error.name === "AbortError") {
        return "cancelled";
      }
      // それ以外(許可されない等)はコピーへ。
    }
  }

  let copied =
    false;

  try {
    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function"
    ) {
      await navigator.clipboard.writeText(url);
      copied = true;
    }
  } catch (error) {
    copied = false;
  }

  setMachinauShareStatus(status, copied ? "copied" : "failed", url, language);

  return copied ? "copied" : "failed";
}

function setMachinauShareStatus(
  status,
  result,
  url,
  language
) {
  if (!status) {
    return;
  }

  status.className =
    "machinau-share-status" +
    (result === "copied" ? " is-success" : result === "failed" ? " is-error" : "");

  if (result === "copied") {
    status.textContent =
      getMachinauTranslation("share_copied", language);
    return;
  }

  if (result === "failed") {
    status.innerHTML =
      "<p>" + escapeHtml(getMachinauTranslation("share_copy_failed", language)) + "</p>" +
      '<label class="machinau-share-url-label">' +
        escapeHtml(getMachinauTranslation("share_link_label", language)) +
        '<input class="machinau-share-url" type="text" readonly value="' + escapeHtml(url) + '" onfocus="this.select()">' +
      "</label>";

    const input =
      status.querySelector(".machinau-share-url");

    if (input) {
      try {
        input.focus();
        input.select();
      } catch (error) {
        // 選べなくても、リンクは表示したまま。
      }
    }
    return;
  }

  status.textContent =
    "";
}

// ---- 共有リンクで開いた時：今だけ投稿 ----

// カードの紹介文と同じ作り方(サーバーの buildImadakeCardExcerpt と同じ80文字)。
// STEP 48-B｜課金対象の投稿は公開GETが本文を返さないため、サーバーが作った紹介文(excerpt)を使う。
function buildImadakeSharedExcerpt(
  post
) {
  if (
    typeof post.body !== "string" ||
    post.body.trim() === ""
  ) {
    return typeof post.excerpt === "string" && post.excerpt !== ""
      ? post.excerpt + (post.excerptTruncated === true ? "…" : "")
      : "";
  }

  const characters =
    Array.from(
      post.body.replace(/\s+/g, " ").trim()
    );

  return characters.length > 80
    ? characters.slice(0, 80).join("") + "…"
    : characters.join("");
}

async function openImadakeSharedPreview(
  postId
) {
  const modal =
    document.getElementById("imadakeDetailModal");

  if (
    !modal ||
    typeof postId !== "string" ||
    !MACHINAU_SHARE_ID_PATTERN.test(postId)
  ) {
    return;
  }

  const requestSequence =
    ++imadakeDetailRequestSequence;

  imadakeDetailState = {
    postId: postId,
    state: "loading",
    post: null,
    shared: true
  };

  renderImadakeDetail();

  modal.classList.add("visible");
  document.body.style.overflow = "hidden";

  let nextState =
    "error";

  let nextPost =
    null;

  try {
    // 公開中・期限内の投稿だけを返す認証不要のGET(CVは記録しない)。
    const response =
      await fetch(
        "/api/moderate-submission?" +
          new URLSearchParams({
            mode: "imadakePostGet",
            postId: postId
          }).toString()
      );

    let responseData =
      null;

    try {
      responseData =
        await response.json();
    } catch (jsonError) {
      responseData = null;
    }

    if (response.status === 404) {
      nextState = "ended";
    } else if (
      response.ok &&
      responseData &&
      responseData.success === true &&
      responseData.post &&
      responseData.post.postId === postId
    ) {
      if (isImadakePostStillListed(responseData.post, Date.now())) {
        nextState = "preview";
        nextPost = responseData.post;
      } else {
        nextState = "ended";
      }
    }
  } catch (error) {
    nextState = "error";
  }

  // STEP 48-C｜この旅行者が以前に「続きを見る」を押した投稿(サーバーのCV記録で確認)なら、
  // 一覧のカードと同じく、紹介ではなく詳細をそのまま出す(POST imadakeViewedPosts は読み取りだけ。CVは増えない)。
  if (nextState === "preview") {
    const viewedPost =
      await fetchImadakeViewedPostForSharedLink(postId);

    if (viewedPost) {
      nextState = "ready";
      nextPost = viewedPost;
    }
  }

  if (requestSequence !== imadakeDetailRequestSequence) {
    return;
  }

  imadakeDetailState = {
    postId: postId,
    state: nextState,
    post: nextPost,
    shared: true
  };

  renderImadakeDetail();
}

// 共有リンクの投稿が、この旅行者の閲覧済み(サーバーのCV記録あり)か。閲覧済みならその詳細、違えば null。
// localStorageの手がかりがある投稿だけをサーバーへ確かめる(手がかりだけで閲覧済みとは扱わない)。
async function fetchImadakeViewedPostForSharedLink(
  postId
) {
  try {
    const idToken =
      await getExistingTownNowIdToken();

    const uid =
      getCurrentImadakeTravelerUid();

    if (
      idToken === "" ||
      uid === "" ||
      readImadakeViewedStoragePostIds(uid).indexOf(postId) === -1
    ) {
      return null;
    }

    const response =
      await fetch(
        "/api/moderate-submission",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + idToken
          },
          body: JSON.stringify({
            mode: "imadakeViewedPosts",
            postIds: [postId]
          })
        }
      );

    const responseData =
      await response.json();

    const viewedPost =
      response.ok &&
      responseData &&
      responseData.success === true &&
      Array.isArray(responseData.posts)
        ? responseData.posts.find(function(post) {
            return post && post.postId === postId;
          })
        : null;

    if (!viewedPost || getCurrentImadakeTravelerUid() !== uid) {
      return null;
    }

    rememberImadakeViewedPost(uid, viewedPost);

    return viewedPost;
  } catch (error) {
    // 確かめられない時は紹介のまま(「続きを見る」を押せば、サーバーが重複CVにせず詳細を返す)。
    return null;
  }
}

// 共有リンクの紹介。カードと同じ項目(写真1枚・店名・見出し・紹介文・状態)と「続きを見る」だけで、
// 本文の全文・場所・連絡先は出さない(詳細は「続きを見る」から)。
function buildImadakeSharedPreviewHtml(
  post,
  language
) {
  const sourceLanguage =
    getImadakeSourceLanguageAttribute(post);

  const imageUrl =
    (Array.isArray(post.imageUrls) ? post.imageUrls : [])
      .map(getSafeImageUrl)
      .filter(function(url) {
        return url !== "";
      })[0] || "";

  // STEP 48-C｜保存済みのカード訳(一覧のカードと同じ値)があれば、見出しと紹介文は訳で出す。
  const translation =
    getImadakeCardTranslation(post, language);

  const originalExcerpt =
    buildImadakeSharedExcerpt(post);

  const headlineText =
    translation ? translation.headline : post.headline;

  const excerptText =
    translation && typeof translation.excerpt === "string" && translation.excerpt !== ""
      ? translation.excerpt + (/…$/.test(originalExcerpt) ? "…" : "")
      : originalExcerpt;

  const textLanguage =
    translation ? language : sourceLanguage;

  const chips =
    [
      getMachinauTranslation("imadake_category_" + post.categoryCode, language),
      getImadakeLiveStateText(post.liveState, language),
      getImadakeAvailableUntilText(post.availableUntil, language),
      getImadakeRemainingText(post.expiresAt, language, Date.now())
    ].filter(function(chipText) {
      return chipText !== "";
    });

  return (
    (imageUrl !== ""
      ? '<div class="imadake-detail-images">' +
        '<img src="' +
        escapeHtml(buildOptimizedImageUrl(imageUrl, { width: OPTIMIZED_IMAGE_WIDTH_MODAL })) +
        '" alt="" loading="lazy" onerror="handleBrokenImage(this)">' +
        "</div>"
      : "") +
    '<div class="imadake-detail-meta">' +
      '<span class="imadake-pr-badge">' +
        escapeHtml(getMachinauTranslation("imadake_pr_label", language)) +
      "</span>" +
      '<span class="imadake-card-store" lang="' + sourceLanguage + '">' +
        escapeHtml(post.storeName) +
      "</span>" +
    "</div>" +
    '<h3 id="imadakeDetailTitle" class="imadake-detail-title" lang="' + textLanguage + '">' +
      escapeHtml(headlineText) +
    "</h3>" +
    (chips.length > 0
      ? '<div class="imadake-card-chips">' +
        chips.map(function(chipText) {
          return '<span class="imadake-chip">' + escapeHtml(chipText) + "</span>";
        }).join("") +
        "</div>"
      : "") +
    (translation
      ? '<p class="imadake-original-note">' +
        '<span class="imadake-auto-translated-label">' +
          escapeHtml(getMachinauTranslation("imadake_auto_translated", language)) +
        "</span>" +
        "</p>"
      : sourceLanguage !== language
        ? '<p class="imadake-original-note">' +
          escapeHtml(getMachinauTranslation("imadake_original_language_note", language)) +
          "</p>"
        : "") +
    (excerptText !== ""
      ? '<p class="imadake-detail-text imadake-shared-excerpt" lang="' + textLanguage + '">' +
        escapeHtml(excerptText) +
        "</p>"
      : "") +
    '<button class="imadake-read-more imadake-shared-read-more" type="button" data-imadake-post-id="' +
      escapeHtml(post.postId) +
      '" onclick="openImadakeDetail(this.getAttribute(\'data-imadake-post-id\'))">' +
      escapeHtml(getMachinauTranslation("imadake_read_more", language)) +
    "</button>" +
    buildMachinauShareAreaHtml("imadake", post.postId, post.headline, language)
  );
}

// ---- 共有リンクで開いた時：無料店舗 ----

// 共有された店舗IDを、今の一覧で開いてよいIDにする(開けない時は"")。
function resolveSharedShopId(
  sharedId
) {
  if (sharedId.indexOf("sp_") === 0) {
    return findStoreProfileListShopForModal(sharedId)
      ? sharedId
      : "";
  }

  const shop =
    shops.find(function(candidate) {
      return candidate.firestoreId === sharedId;
    });

  if (!shop || getShopListingTypeForAnalytics(shop) !== "free_listing") {
    return "";
  }

  // 引き継ぎで一覧から外した運営掲載は、引き継いだ(表示できる)正式店舗を開く。
  if (storeProfileSuppressedListingIds.has(sharedId)) {
    const linkedStore =
      storeProfileListStores
        .map(buildStoreProfileListShop)
        .find(function(storeShop) {
          return (
            storeShop !== null &&
            (storeShop.linkedListingIds || []).includes(sharedId)
          );
        });

    return linkedStore
      ? linkedStore.firestoreId
      : "";
  }

  return sharedId;
}

// 完成形 B｜共有リンクの投稿：公開一覧に今もある期限内の投稿だけ開く(無ければ「掲載は終了しました」)。
function tryOpenPendingSharedPost() {
  if (
    pendingSharedPostId === "" ||
    !hasAppliedSubmissionsForStoreProfiles
  ) {
    return;
  }

  const sharedId =
    pendingSharedPostId;

  pendingSharedPostId = "";

  const post =
    shops.find(function(candidate) {
      return candidate.firestoreId === sharedId;
    });

  if (!isShareableMachinauPost(post)) {
    showSharedLinkNotice("share_post_unavailable");
    return;
  }

  openShopModal(sharedId, "other");
}

function tryOpenPendingSharedShop() {
  tryOpenPendingSharedPost();
  tryShowPendingSharedTrip();

  if (
    pendingSharedShopId === "" ||
    !hasAppliedSubmissionsForStoreProfiles ||
    !storeProfileListFetchSettled
  ) {
    return;
  }

  const sharedId =
    pendingSharedShopId;

  pendingSharedShopId = "";

  const openId =
    resolveSharedShopId(sharedId);

  if (openId === "") {
    showSharedLinkNotice("share_shop_unavailable");
    return;
  }

  openShopModal(openId, "other");
}

function showSharedLinkNotice(
  translationKey
) {
  const notice =
    document.getElementById("sharedLinkNotice");

  const text =
    document.getElementById("sharedLinkNoticeText");

  if (!notice || !text) {
    return;
  }

  text.textContent =
    getMachinauTranslation(translationKey, getCurrentMachinauLanguage());

  notice.hidden = false;

  if (sharedLinkNoticeTimer) {
    clearTimeout(sharedLinkNoticeTimer);
  }

  sharedLinkNoticeTimer =
    setTimeout(hideSharedLinkNotice, SHARED_LINK_NOTICE_HIDE_MS);
}

function hideSharedLinkNotice() {
  const notice =
    document.getElementById("sharedLinkNotice");

  if (sharedLinkNoticeTimer) {
    clearTimeout(sharedLinkNoticeTimer);
    sharedLinkNoticeTimer = null;
  }

  if (notice) {
    notice.hidden = true;
  }
}

// 共有リンク(?imadake= または ?shop=)で開いた時。現在地は使わない(現在地が無くても開く)。
// 両方ある時は今だけ投稿を優先する。形の違うIDは何もしない(通常のTOP)。
document.addEventListener(
  "DOMContentLoaded",
  function() {
    let params =
      null;

    try {
      params =
        new URLSearchParams(window.location.search);
    } catch (error) {
      return;
    }

    const sharedImadakeId =
      params.get("imadake");

    const sharedShopId =
      params.get("shop");

    const sharedPostId =
      params.get("post");

    if (
      typeof sharedImadakeId === "string" &&
      MACHINAU_SHARE_ID_PATTERN.test(sharedImadakeId)
    ) {
      openImadakeSharedPreview(sharedImadakeId);
      return;
    }

    // 専用一覧ページ(imadake-list.html)からの導線。紹介ではなく詳細そのものを開き、
    // CVも通常のカードと同じに記録する(openImadakeDetail経由)。
    const imadakePostId =
      params.get("imadakePost");

    if (
      typeof imadakePostId === "string" &&
      MACHINAU_SHARE_ID_PATTERN.test(imadakePostId)
    ) {
      openImadakeDetail(imadakePostId);
      return;
    }

    if (
      typeof sharedShopId === "string" &&
      MACHINAU_SHARE_ID_PATTERN.test(sharedShopId)
    ) {
      pendingSharedShopId = sharedShopId;
      tryOpenPendingSharedShop();
      return;
    }

    // 完成形 B｜期限つきの公開投稿の共有リンク(?post=)。
    if (
      typeof sharedPostId === "string" &&
      MACHINAU_SHARE_ID_PATTERN.test(sharedPostId)
    ) {
      pendingSharedPostId = sharedPostId;
      tryOpenPendingSharedPost();
    }
  }
);

// 街のURL(?pref=都道府県&city=市区町村)からの復元(2026-11-15 運営決定)。
// 街を選ぶと syncShopRegionUrl() がURLに残すので、再読み込みや共有でも
// 選択が消えない。市区町村データに実在する組み合わせだけを受け付ける。
document.addEventListener(
  "DOMContentLoaded",
  function() {
    let params =
      null;

    try {
      params =
        new URLSearchParams(window.location.search);
    } catch (error) {
      return;
    }

    const prefectureName =
      params.get("pref");

    const municipalityName =
      params.get("city");

    if (
      typeof prefectureName !== "string" ||
      prefectureName === "" ||
      typeof municipalityName !== "string" ||
      municipalityName === ""
    ) {
      return;
    }

    if (
      typeof JAPAN_MUNICIPALITIES_BY_PREFECTURE === "undefined" ||
      !JAPAN_MUNICIPALITIES_BY_PREFECTURE
    ) {
      return;
    }

    const municipalities =
      JAPAN_MUNICIPALITIES_BY_PREFECTURE[prefectureName];

    if (
      !Array.isArray(municipalities) ||
      !municipalities.includes(municipalityName)
    ) {
      return;
    }

    setSelectedShopRegion(
      prefectureName,
      municipalityName
    );

    loadCommunityBoardForSelectedArea(
      prefectureName,
      municipalityName
    );

    if (params.get("board") === "1") {
      const section = document.getElementById("regionRecommendationSection");
      if (section) { section.scrollIntoView(); }
    }
  }
);

// サイト全体改善 H｜TOP の「投稿する」と「お店・施設の方へ」の導線を押した時の計測(リンク先・移動は変えない)。
document.addEventListener(
  "click",
  function(event) {
    // 第5弾｜店舗向け案内(shop.html)へのほかの入口(フッター・楽しみ方の説明)も、同じ shop_guide_click で
    // 置き場所(placement)を分けて数える。1回の押下で1件だけ送る。
    const link =
      event.target && event.target.closest
        ? event.target.closest(".contribute-cta-button, .contribute-cta-shop-link, footer a[href=\"shop.html\"], #howToModal a[href=\"shop.html\"]")
        : null;
    if (!link) {
      return;
    }
    if (link.classList.contains("contribute-cta-button")) {
      sendMachinauAnalyticsEvent("contribute_cta_click", { placement: "top_cta" });
      return;
    }
    sendMachinauAnalyticsEvent(
      "shop_guide_click",
      {
        placement:
          link.classList.contains("contribute-cta-shop-link")
            ? "top_cta"
            : link.closest("#howToModal")
              ? "how_to"
              : "footer"
      }
    );
  }
);

// ==========================================================================
// サイト全体改善 G｜旅の保存箱の共有(同行者へ保存したお店・施設を送る)
// ==========================================================================
// 送る URL は https://machinau.jp/?trip={ID}.{ID}...(公開中のお店・施設の ID だけ、最大30件)。
// 位置情報・利用者の ID・保存の日時は含めない。新しい保存先・API・費用はない。
// 受け取った側は、読み込み済みの公開一覧(無料掲載・正式店舗)にあるものだけを出す
// (非公開・掲載終了・形の違う ID は出さない。公開の条件と15kmのルールは変えない)。
const SHARED_TRIP_MAX_IDS =
  30;
var travelBoxShareShopIds =
  [];
var pendingSharedTripIds =
  [];
var sharedTripShopIds =
  [];
function buildTravelBoxTripUrl(
  ids
) {
  const valid =
    ids
      .filter(function(id) {
        return typeof id === "string" && MACHINAU_SHARE_ID_PATTERN.test(id);
      })
      .filter(function(id, index, list) {
        return list.indexOf(id) === index;
      })
      .slice(0, SHARED_TRIP_MAX_IDS);
  if (valid.length === 0) {
    return "";
  }
  return MACHINAU_SHARE_ORIGIN + "/?trip=" + valid.join(".");
}
// 送れる件数(形の正しい ID・重複なし)が30件を超える時だけ、上から30件を送ることを共有ボタンの下に出す。
function updateTravelBoxShareLimit() {
  const limit =
    document.getElementById("travelBoxShareLimit");
  if (!limit) {
    return;
  }
  const count =
    travelBoxShareShopIds
      .filter(function(id) {
        return typeof id === "string" && MACHINAU_SHARE_ID_PATTERN.test(id);
      })
      .filter(function(id, index, list) {
        return list.indexOf(id) === index;
      })
      .length;
  if (count <= SHARED_TRIP_MAX_IDS) {
    limit.hidden = true;
    limit.textContent = "";
    return;
  }
  limit.textContent =
    getMachinauTranslation("travel_box_share_limit", getCurrentMachinauLanguage()).replace("{N}", String(count));
  limit.hidden = false;
}
function readSharedTripIds(
  value
) {
  if (typeof value !== "string" || value === "") {
    return [];
  }
  return value
    .split(".")
    .filter(function(id) {
      return MACHINAU_SHARE_ID_PATTERN.test(id);
    })
    .filter(function(id, index, list) {
      return list.indexOf(id) === index;
    })
    .slice(0, SHARED_TRIP_MAX_IDS);
}
async function shareTravelBoxTrip(
  button
) {
  if (!button || machinauShareInProgress) {
    return;
  }
  const language =
    getCurrentMachinauLanguage();
  const status =
    button.parentNode
      ? button.parentNode.querySelector(".machinau-share-status")
      : null;
  renderFavoriteList();
  const url =
    buildTravelBoxTripUrl(travelBoxShareShopIds);
  if (url === "") {
    if (status) {
      status.className = "machinau-share-status is-error";
      status.textContent = getMachinauTranslation("travel_box_share_empty", language);
    }
    return;
  }
  machinauShareInProgress = true;
  try {
    const shareResult =
      await shareOrCopyMachinauUrl(
        url,
        getMachinauTranslation("travel_box_share_title", language),
        status
      );
    sendMachinauAnalyticsEvent(
      "share",
      { content_type: "trip", method: shareResult }
    );
  } finally {
    machinauShareInProgress = false;
  }
}
// 無料掲載と正式店舗の両方の読み込みが済んでから出す(tryOpenPendingSharedShop から呼ばれる)。
function tryShowPendingSharedTrip() {
  if (
    pendingSharedTripIds.length === 0 ||
    !hasAppliedSubmissionsForStoreProfiles ||
    !storeProfileListFetchSettled
  ) {
    return;
  }
  const ids =
    pendingSharedTripIds;
  pendingSharedTripIds = [];
  sharedTripShopIds =
    ids
      .map(resolveSharedShopId)
      .filter(function(id, index, list) {
        return id !== "" && list.indexOf(id) === index;
      });
  if (sharedTripShopIds.length === 0) {
    showSharedLinkNotice("shared_trip_unavailable");
    return;
  }
  renderSharedTrip();
  sendMachinauAnalyticsEvent(
    "shared_trip_view",
    { item_count: sharedTripShopIds.length }
  );
  const section =
    document.getElementById("sharedTripSection");
  if (section && typeof section.scrollIntoView === "function") {
    section.scrollIntoView({ block: "start" });
  }
}
function findSharedTripShop(
  id
) {
  if (id.indexOf("sp_") === 0) {
    return findStoreProfileListShopForModal(id);
  }
  return shops.find(function(candidate) {
    return candidate.firestoreId === id;
  }) || null;
}
function renderSharedTrip() {
  const section =
    document.getElementById("sharedTripSection");
  const lead =
    document.getElementById("sharedTripLead");
  const list =
    document.getElementById("sharedTripList");
  if (!section || !lead || !list) {
    return;
  }
  const language =
    getCurrentMachinauLanguage();
  const items =
    sharedTripShopIds
      .map(function(id) {
        return { id: id, shop: findSharedTripShop(id) };
      })
      .filter(function(item) {
        return item.shop !== null;
      });
  if (items.length === 0) {
    section.hidden = true;
    return;
  }
  lead.textContent =
    getMachinauTranslation("shared_trip_lead", language).replace("{N}", String(items.length));
  list.innerHTML =
    items
      .map(function(item) {
        const meta =
          [item.shop.categoryText || "", item.shop.area ? formatPlaceNameForCurrentLanguage(item.shop.area, item.shop.locationPrefecture || "") : ""]
            .filter(function(text) {
              return typeof text === "string" && text !== "";
            })
            .join(" ・ ");
        return (
          '<li><button type="button" data-shared-trip-id="' + escapeHtml(item.id) + '">' +
          '<span class="shared-trip-name">' + escapeHtml(item.shop.name || "") + "</span>" +
          (meta !== "" ? '<span class="shared-trip-meta">' + escapeHtml(meta) + "</span>" : "") +
          "</button></li>"
        );
      })
      .join("");
  section.hidden = false;
}
function saveSharedTripToTravelBox() {
  sharedTripShopIds.forEach(function(id) {
    const storeProfileShop =
      id.indexOf("sp_") === 0 ? findStoreProfileListShopForModal(id) : null;
    const ids =
      storeProfileShop
        ? [storeProfileShop.firestoreId].concat(storeProfileShop.linkedListingIds || [])
        : [id];
    ids.forEach(function(saveId) {
      favoriteShopIds.add(saveId);
    });
  });
  try {
    localStorage.setItem(
      "machinauFavoriteShopIds",
      JSON.stringify(Array.from(favoriteShopIds))
    );
  } catch (error) {
    // 保存できない端末(プライベートブラウズ等)でも、画面のお気に入りの表示は続ける。
  }
  renderShops();
  renderFavoriteList();
  sendMachinauAnalyticsEvent(
    "shared_trip_save",
    { item_count: sharedTripShopIds.length }
  );
  const status =
    document.getElementById("sharedTripStatus");
  if (status) {
    status.textContent =
      getMachinauTranslation("shared_trip_saved", getCurrentMachinauLanguage());
  }
}
function closeSharedTrip() {
  const section =
    document.getElementById("sharedTripSection");
  if (section) {
    section.hidden = true;
  }
}
document.addEventListener(
  "click",
  function(event) {
    const button =
      event.target && event.target.closest
        ? event.target.closest("[data-shared-trip-id]")
        : null;
    if (button) {
      openShopModal(button.getAttribute("data-shared-trip-id"), "other");
    }
  }
);
document.addEventListener(
  "DOMContentLoaded",
  function() {
    let params =
      null;
    try {
      params =
        new URLSearchParams(window.location.search);
    } catch (error) {
      return;
    }
    // 他の共有リンク(?imadake=・?shop=・?post=)がある時は、そちらを優先して何もしない。
    if (params.get("imadake") || params.get("shop") || params.get("post")) {
      return;
    }
    pendingSharedTripIds =
      readSharedTripIds(params.get("trip"));
    if (pendingSharedTripIds.length > 0) {
      tryShowPendingSharedTrip();
    }
  }
);

// サイト全体改善 A｜近くにお店・施設が無い時の「地域から探す」(ヒーローの同じボタンと同じ動き)。
function openAreaSearchFromShopsEmpty() {
  const areaButton =
    document.getElementById("heroActionArea");
  if (areaButton) {
    areaButton.click();
  }
}

// サイト全体改善 第3弾｜ヒーローの4入口のクリック数(GA4 hero_action_click {action})。2入口案の判断のための計測。
// 利用者が押した時だけ送る(isTrusted)。ほかの導線(店舗一覧の「ほかの地域を選ぶ」・位置の失敗時・掲載なしの案内)が
// 内部で押す「地域から探す」は数えない。既存のクリック処理(移動・現在地の案内・community_board_view)は変えない。
// TOP・街ページ統合改善｜4つの入口(第3弾と同じ action の値)と街の掲示板のカード(board)を数える。現在地のボタンは
// 既存の location_button_click で数える(同じ押下を hero_action_click でも送ると二重になるため送らない)。
const HERO_ACTION_ANALYTICS_ACTIONS =
  {
    heroActionToday: "today",
    heroActionNearby: "nearby",
    heroActionArea: "area",
    heroActionReads: "reads",
    heroActionBoard: "board"
  };
Object.keys(HERO_ACTION_ANALYTICS_ACTIONS).forEach(function(elementId) {
  const element =
    document.getElementById(elementId);
  if (!element) {
    return;
  }
  element.addEventListener(
    "click",
    function(event) {
      if (!event || event.isTrusted !== true) {
        return;
      }
      sendMachinauAnalyticsEvent(
        "hero_action_click",
        { action: HERO_ACTION_ANALYTICS_ACTIONS[elementId] }
      );
    }
  );
});

// TOP・街ページ統合改善｜街ページの末尾の広告枠(#adSlotSection、地図の欄の跡)。
// 表示のたびに入れ替える自社告知をやめ、横幅いっぱいの「広告主募集中」の1枠に固定した
// (中身は index.html の固定の文言・日英は data-i18n。ここで描き直す処理は無い)。通常の店舗一覧とはデータ・表示・並びを分け、
// 店舗の掲載順位には一切関わらない。
// 2026-11-19 代表決定：この枠は地元の大きな会社向けに都道府県単位で売る枠とし、
// 文言を企業向け(「沖縄県内、3枠だけ。先着順です。」)に変更。最大3社のスライド表示で同業種は1社だけ。
// ボタンは店舗向け案内(shop.html)ではなく広告掲載のお問い合わせへ。地域単位の小枠は作らない。
// 2026-11-21 代表決定：行き先は広告専用フォーム(ad-contact.html)に変更(一般の
// お問い合わせフォームには広告の種別が無かったため)。表示中のエリアは ?area= で引き継ぐ。
// スライド表示・料金・広告の配信・課金の仕組みはまだ無い(広告主が決まった時に作る)。
// 2026-12-23 全点検No.11：募集文言は実態（トップページの1枠）に合わせた。

// ============================================================
// 今日のフィード(03)｜トップページ改修(モカ案ブレンド) 2026-11-14
// ============================================================
// 既存の取得結果(今だけ投稿・今日の地域情報=行事・街の今スレッド・
// 街の掲示板・街の発見)を正規化して1本に混ぜる、表示専用の統合枠。
// 新しい通信は一切せず、各セクションの描画関数が保持した最新結果だけを読む。
// 並び(2026-11-14 代表決定): 距離のあるものは距離順、無いもの(掲示板・
// スレッド・行事)は新しさ順にし、距離組2件ごとに鮮度組1件を差し込んで混ぜる。
// 詳細表示・CV計測・投稿導線は元の各セクションが担うため、この枠のカードは
// 元の枠へのページ内リンクだけを持つ(同じ情報を別経路で開かせない)。
// 掲示板の投稿者属性は、データで判別できる「運営」の時だけ表示する
// (地元/旅行者は保存されていないため推測で出さない)。

var latestTownNowThreads = [];
var latestCommunityBoardPosts = [];
var latestCommunityBoardRegionName = "";
var latestStreetDiscoveryItems = [];

var todayFeedFilter = "all";
var todayFeedKeyword = "";
var todayFeedDay = "today";
var todayFeedRenderTimer = null;

function queueTodayFeedRender() {
  if (todayFeedRenderTimer !== null) {
    clearTimeout(todayFeedRenderTimer);
  }

  todayFeedRenderTimer =
    setTimeout(
      function() {
        todayFeedRenderTimer = null;

        try {
          renderTodayFeed();
        } catch (error) {
          // フィードは付加表示のため、失敗してもTOP全体には影響させない。
        }
      },
      60
    );
}

// 既存の店舗チップ(getStoreImadakeChipHtml)と同じ整形: たった今/{N}分前/{N}時間前。
// 24時間以上前(掲示板など)は日付で出す。
function formatTodayFeedAgo(
  millis,
  language
) {
  if (!Number.isFinite(millis) || millis <= 0) {
    return "";
  }

  const minutesAgo =
    Math.floor((Date.now() - millis) / 60000);

  if (minutesAgo < 1) {
    return getMachinauTranslation("shop_time_ago_now", language);
  }

  if (minutesAgo < 60) {
    return getMachinauTranslation("shop_time_ago_minutes", language)
      .replace("{N}", String(minutesAgo));
  }

  if (minutesAgo < 60 * 24) {
    return getMachinauTranslation("shop_time_ago_hours", language)
      .replace("{N}", String(Math.floor(minutesAgo / 60)));
  }

  try {
    return new Intl.DateTimeFormat(
      language === "ja" ? "ja-JP" : language === "zh-TW" ? "zh-TW" : language === "ko" ? "ko-KR" : "en-US",
      {
        timeZone: "Asia/Tokyo",
        year: "numeric",
        month: language === "ja" ? "long" : "short",
        day: "numeric"
      }
    ).format(new Date(millis));
  } catch (error) {
    return "";
  }
}

// TODAYブロックの日付は実日付(JST)を動的に出す。
function updateTodayFeedDateLabel() {
  const dateElement =
    document.getElementById("todayFeedDate");

  if (!dateElement) {
    return;
  }

  const language =
    getCurrentMachinauLanguage();

  const DAY_MS =
    24 * 60 * 60 * 1000;

  // 選んだ見方の日付を、JST基準で整形する。
  function formatLabel(instant, withMonth) {
    try {
      if (language === "ja") {
        const parts =
          new Intl.DateTimeFormat(
            "ja-JP",
            {
              timeZone: "Asia/Tokyo",
              month: "numeric",
              day: "numeric",
              weekday: "short"
            }
          ).formatToParts(instant);

        let month = "";
        let day = "";
        let weekday = "";

        parts.forEach(function(part) {
          if (part.type === "month") {
            month = part.value;
          } else if (part.type === "day") {
            day = part.value;
          } else if (part.type === "weekday") {
            weekday = part.value;
          }
        });

        return withMonth
          ? month + "月" + day + "日（" + weekday + "）"
          : day + "日（" + weekday + "）";
      }

      return new Intl.DateTimeFormat(
        language === "zh-TW" ? "zh-TW" : language === "ko" ? "ko-KR" : "en-US",
        {
          timeZone: "Asia/Tokyo",
          weekday: "short",
          month: "short",
          day: "numeric"
        }
      ).format(instant);
    } catch (error) {
      const fallback = new Date(instant);
      return (fallback.getMonth() + 1) + "月" + fallback.getDate() + "日";
    }
  }

  const now =
    Date.now();

  if (todayFeedDay === "tomorrow") {
    dateElement.classList.remove("is-weekend");

    dateElement.textContent =
      formatLabel(new Date(now + DAY_MS), true);

    return;
  }

  if (todayFeedDay === "weekend") {
    const range =
      getTodayFeedDayRangeMillis("weekend");

    // 範囲の開始はJSTの0時。表示はその日の昼として整形する。
    // 日曜は範囲が1日だけなので、その日だけを表示する。
    const firstDay =
      new Date(range.start + 12 * 60 * 60 * 1000);

    const secondDay =
      new Date(range.start + DAY_MS + 12 * 60 * 60 * 1000);

    const dayCount =
      Math.round((range.end - range.start) / DAY_MS);

    // 週末は日付が長く、途中で割れてバラバラに見えるため、1日分を
    // ひとかたまり(改行不可)にして、区切りでのみ改行させる。
    // 同じ月なら2日目の月は省く(2026-11-17 代表指摘)。
    dateElement.classList.add("is-weekend");

    const firstLabel =
      formatLabel(firstDay, true);

    let secondLabel =
      formatLabel(secondDay, true);

    if (language === "ja" && dayCount >= 2) {
      const monthOf =
        function(instant) {
          try {
            return new Intl.DateTimeFormat(
              "ja-JP",
              { timeZone: "Asia/Tokyo", month: "numeric" }
            ).format(instant);
          } catch (error) {
            return "";
          }
        };

      if (monthOf(firstDay) === monthOf(secondDay)) {
        secondLabel =
          formatLabel(secondDay, false);
      }
    }

    const wrapDay =
      function(label) {
        return (
          '<span class="today-hero-day">' +
          escapeHtml(label) +
          "</span>"
        );
      };

    dateElement.innerHTML =
      dayCount >= 2
        ? wrapDay(firstLabel) +
          (language === "ja" ? "・" : " · ") +
          wrapDay(secondLabel)
        : wrapDay(firstLabel);

    return;
  }

  dateElement.classList.remove("is-weekend");

  dateElement.textContent =
    formatLabel(new Date(now), true);
}

// 行事(findings)には生成・公開の時刻が無いため、新しさ順の基準として
// 「今日の始まり(JST)」を使う(今日の投稿よりは後ろ、昨日の情報よりは前)。
function getTodayFeedTodayStartMillis() {
  try {
    const nowJst =
      new Date(
        new Date().toLocaleString(
          "en-US",
          { timeZone: "Asia/Tokyo" }
        )
      );

    nowJst.setHours(0, 0, 0, 0);

    return nowJst.getTime();
  } catch (error) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now.getTime();
  }
}

function truncateTodayFeedText(
  text,
  maxLength
) {
  if (typeof text !== "string") {
    return "";
  }

  return text.length > maxLength
    ? text.slice(0, maxLength) + "…"
    : text;
}

// 明日・週末フィード(2026-11-15 代表決定)｜選んだ見方の範囲を、JSTの
// 暦日の0時から24時までとして epoch ミリ秒で返す。週末は「来る土日」
// で、今日が土曜ならその土曜から、日曜なら前日の土曜からにする
// (サーバー側の日付計算と同じ決め方)。
function getTodayFeedDayRangeMillis(dayKey) {
  const DAY_MS =
    24 * 60 * 60 * 1000;

  let todayStart;

  try {
    const todayText =
      new Intl.DateTimeFormat(
        "en-CA",
        {
          timeZone: "Asia/Tokyo",
          year: "numeric",
          month: "2-digit",
          day: "2-digit"
        }
      ).format(new Date());

    todayStart =
      Date.parse(todayText + "T00:00:00+09:00");
  } catch (error) {
    todayStart = NaN;
  }

  if (!Number.isFinite(todayStart)) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    todayStart = now.getTime();
  }

  if (dayKey === "tomorrow") {
    return { start: todayStart + DAY_MS, end: todayStart + 2 * DAY_MS };
  }

  if (dayKey === "weekend") {
    const weekday =
      new Date(todayStart + 9 * 60 * 60 * 1000).getUTCDay();

    // 日曜は週末の残りが今日だけなので、日曜だけを範囲にする
    // (終わった土曜の分を「これから行ける」顔で出さない)。
    if (weekday === 0) {
      return { start: todayStart, end: todayStart + DAY_MS };
    }

    const saturdayOffset =
      6 - weekday;

    return {
      start: todayStart + saturdayOffset * DAY_MS,
      end: todayStart + (saturdayOffset + 2) * DAY_MS
    };
  }

  return { start: todayStart, end: todayStart + DAY_MS };
}

// 今日の曜日(JST、0=日曜)を返す。
function getTodayFeedJstWeekday() {
  const todayStart =
    getTodayFeedDayRangeMillis("today").start;

  return new Date(todayStart + 9 * 60 * 60 * 1000).getUTCDay();
}

// 週末の見方で対象になる日付キーの並び。日曜は日曜だけ。
function getTodayFeedWeekendDayKeys() {
  return getTodayFeedJstWeekday() === 0
    ? ["weekendSun"]
    : ["weekendSat", "weekendSun"];
}

// 選んだ見方のイベントの材料(地域情報の findings)を返す。週末は土曜と
// 日曜の分を合わせ、同じイベントが両日に載る場合は1件にまとめる。
function getTodayFeedEventSource(dayKey) {
  if (dayKey === "tomorrow") {
    const slot =
      regionTodayInfoByDay.tomorrow;

    return {
      ready: !!slot && slot.status === "ready",
      findings: slot ? slot.findings : []
    };
  }

  if (dayKey === "weekend") {
    const findings = [];
    const seen = {};
    let ready = false;

    getTodayFeedWeekendDayKeys().forEach(function(day) {
      const slot =
        regionTodayInfoByDay[day];

      if (slot && slot.status === "ready") {
        ready = true;

        slot.findings.forEach(function(finding) {
          const key =
            (finding.name || "") + "|" +
            (finding.time || "") + "|" +
            (finding.place || "");

          if (!seen[key]) {
            seen[key] = true;
            findings.push(finding);
          }
        });
      }
    });

    return { ready: ready, findings: findings };
  }

  return {
    ready: currentRegionTodayInfoStatus === "ready",
    findings: currentRegionTodayInfoFindings
  };
}

// 選んだ見方の地域情報が、まだ用意の途中かどうか。
function isTodayFeedDayLoading(dayKey) {
  if (dayKey === "tomorrow") {
    const slot =
      regionTodayInfoByDay.tomorrow;

    return !slot || slot.status === "loading" || slot.status === "generating";
  }

  if (dayKey === "weekend") {
    return getTodayFeedWeekendDayKeys().some(function(day) {
      const slot =
        regionTodayInfoByDay[day];

      return !slot || slot.status === "loading" || slot.status === "generating";
    });
  }

  return (
    !isShopsLoadedForMachinauSuggestion ||
    currentRegionTodayInfoStatus === "loading" ||
    currentRegionTodayInfoStatus === "generating"
  );
}

function syncTodayFeedDateChips() {
  const container =
    document.getElementById("todayFeedDateChips");

  if (!container) {
    return;
  }

  container
    .querySelectorAll("[data-feed-day]")
    .forEach(function(button) {
      button.setAttribute(
        "aria-pressed",
        button.getAttribute("data-feed-day") === todayFeedDay
          ? "true"
          : "false"
      );
    });
}

function setTodayFeedDay(dayKey) {
  if (dayKey !== "tomorrow" && dayKey !== "weekend") {
    dayKey = "today";
  }

  todayFeedDay =
    dayKey;

  syncTodayFeedDateChips();
  ensureRegionTodayInfoForDay(dayKey);
  renderTodayFeed();
}

// フィードカードの本文は途中で切らない(2026-11-15 代表決定)。
// 文章の途中で切れるのは失礼にあたるため、全文を表示する。
function buildTodayFeedItems(dayKey) {
  if (dayKey !== "tomorrow" && dayKey !== "weekend") {
    dayKey = "today";
  }

  const language =
    getCurrentMachinauLanguage();

  const nowMillis =
    Date.now();

  const range =
    getTodayFeedDayRangeMillis(dayKey);

  const items =
    [];

  // 今だけ投稿: 距離・公開時刻・状態タグは公開APIの返却済み項目。
  const imadakePosts =
    Array.isArray(imadakeNearbyPosts)
      ? imadakeNearbyPosts
      : [];

  imadakePosts
    .filter(function(post) {
      if (dayKey === "today") {
        return isImadakePostStillListed(post, nowMillis);
      }

      // 明日・週末は、表示期間がその日にかかっているものを出す。
      const publishedMillis =
        getDateValue(post.publishedAt);

      const expiresMillis =
        getDateValue(post.expiresAt);

      return publishedMillis < range.end && expiresMillis > range.start;
    })
    .forEach(function(post) {
      const text =
        getImadakeCardDisplayText(post, language);

      items.push({
        type: "imadake",
        badgeKey: "feed_badge_imadake",
        kindText: getImadakeLiveStateText(post.liveState, language),
        title: text.headline || post.storeName || "",
        storeLine: text.headline ? (post.storeName || "") : "",
        body: text.excerpt || "",
        imageUrl:
          typeof post.imageUrl === "string"
            ? getSafeImageUrl(post.imageUrl)
            : "",
        emoji: IMADAKE_CATEGORY_EMOJI[post.categoryCode] || IMADAKE_CATEGORY_EMOJI.other,
        distanceKm: Number.isFinite(post.distanceKm) ? post.distanceKm : null,
        timeMillis: getDateValue(post.publishedAt),
        expiresText: getImadakeRemainingText(post.expiresAt, language, nowMillis),
        area: "",
        metaText: "",
        isOperator: false,
        postId: post.postId,
        targetId: "imadakeSection"
      });
    });

  // 街の発見: 街の発見セクションと同じ抽出結果(距離計算済み)を保持したもの。
  const discoveryItems =
    Array.isArray(latestStreetDiscoveryItems)
      ? latestStreetDiscoveryItems
      : [];

  discoveryItems.forEach(function(entry) {
    const shop =
      entry.shop || {};

    if (dayKey !== "today") {
      // 明日・週末は、表示期間がその日にかかっているものを出す。
      const createdMillis =
        getDateValue(shop.createdAt);

      const expiresMillis =
        getDateValue(shop.expiresAt);

      if (!(createdMillis < range.end && expiresMillis > range.start)) {
        return;
      }
    }

    const imageUrl =
      Array.isArray(shop.imageUrls) && shop.imageUrls.length > 0
        ? getSafeImageUrl(shop.imageUrls[0])
        : "";

    items.push({
      type: "discovery",
      badgeKey: "feed_badge_discovery",
      kindText: "",
      title: shop.title || "",
      storeLine: "",
      body: typeof shop.message === "string" ? shop.message : "",
      imageUrl: imageUrl,
      emoji: "👀",
      distanceKm: Number.isFinite(entry.distanceKm) ? entry.distanceKm : null,
      timeMillis: getDateValue(shop.createdAt),
      expiresText: "",
      area: typeof shop.address === "string" ? shop.address : "",
      metaText: "",
      isOperator: false,
      isOriginalJapanese: language !== "ja",
      targetId: "streetDiscoverySection"
    });
  });

  // イベント: 選んだ日付の地域情報が「表示可(ready)」の時だけ、その findings を使う。
  const eventSource =
    getTodayFeedEventSource(dayKey);

  if (eventSource.ready) {
    const findings =
      eventSource.findings;

    const todayStartMillis =
      dayKey === "today"
        ? getTodayFeedTodayStartMillis()
        : range.start;

    findings
      .filter(function(finding) {
        return finding && finding.isDateValid === true;
      })
      .forEach(function(finding) {
        const metaValues =
          [finding.time, finding.place].filter(function(value) {
            return typeof value === "string" && value.trim() !== "";
          });

        // 休館・休業・運休などの「お知らせ」はイベントではないので札を分ける。
        // kind は新しい生成分に付く。古い保存分(kind無し)は、名前に休みの
        // 言葉が入っている時だけお知らせとして扱う。
        const isNotice =
          finding.kind === "notice" ||
          (finding.kind !== "event" &&
            /休館|休業|休園|運休/.test(finding.name || ""));

        items.push({
          type: "event",
          badgeKey: isNotice ? "feed_badge_notice" : "feed_badge_event",
          kindText: "",
          title: finding.name || "",
          storeLine: "",
          body: finding.description || "",
          imageUrl: "",
          emoji: isNotice ? "📢" : "🎪",
          distanceKm: null,
          timeMillis: todayStartMillis,
          expiresText: "",
          area: typeof finding.area === "string" ? finding.area : "",
          metaText: metaValues.join(" / "),
          isOperator: false,
          targetId: "regionTodayInfoSection"
        });
      });
  }

  // 街の今スレッド(地元の声): 公開APIは距離を返さないため鮮度組に入る。
  // 地元の声は投稿された日のものなので、明日・週末には出さない。
  const threads =
    dayKey === "today" && Array.isArray(latestTownNowThreads)
      ? latestTownNowThreads
      : [];

  threads.forEach(function(thread) {
    const createdMillis =
      Date.parse(thread.createdAt);

    items.push({
      type: "voice",
      badgeKey: "feed_badge_voice",
      kindText: "",
      title: thread.placeLabel || "",
      storeLine: "",
      body: thread.text || "",
      imageUrl: "",
      emoji: "💬",
      distanceKm: null,
      timeMillis: Number.isFinite(createdMillis) ? createdMillis : 0,
      expiresText: "",
      area: "",
      metaText: "",
      isOperator: false,
      targetId: "townNowThreadsSection"
    });
  });

  // 街の掲示板の投稿はフィードには混ぜない(2026-11-15 代表決定)。
  // 掲示板セクション(と専用画面)に一本化し、同じ投稿が上下に二重で
  // 出るのをやめた。データ保持(latestCommunityBoardPosts)は掲示板側が使う。

  return items;
}

// 決定事項の混合ルール: 距離組は距離順、鮮度組は新しい順に並べ、
// 距離組2件ごとに鮮度組1件を差し込む。どちらかが尽きたら残りを続ける。
function sortTodayFeedItems(
  items
) {
  const withDistance =
    items
      .filter(function(item) {
        return item.distanceKm !== null;
      })
      .sort(function(first, second) {
        return first.distanceKm - second.distanceKm;
      });

  const withoutDistance =
    items
      .filter(function(item) {
        return item.distanceKm === null;
      })
      .sort(function(first, second) {
        return (second.timeMillis || 0) - (first.timeMillis || 0);
      });

  const merged =
    [];

  let distanceIndex = 0;
  let freshnessIndex = 0;

  while (
    distanceIndex < withDistance.length ||
    freshnessIndex < withoutDistance.length
  ) {
    for (
      let count = 0;
      count < 2 && distanceIndex < withDistance.length;
      count++
    ) {
      merged.push(withDistance[distanceIndex]);
      distanceIndex++;
    }

    if (freshnessIndex < withoutDistance.length) {
      merged.push(withoutDistance[freshnessIndex]);
      freshnessIndex++;
    }

    if (distanceIndex >= withDistance.length) {
      while (freshnessIndex < withoutDistance.length) {
        merged.push(withoutDistance[freshnessIndex]);
        freshnessIndex++;
      }
    }
  }

  return merged;
}

// 「詳しく見る」の飛び先が実在し、表示されている時だけリンクを出す
// (2026-11-15 代表決定)。イベントの飛び先だった regionTodayInfoSection は
// モカ案作り変え(PR #17)で無くなっており、押しても飛ばないリンクが
// 残っていた。ティッカーのリンクも同じ判定でそろえる。
function isTodayFeedTargetAvailable(targetId) {
  if (!targetId) {
    return false;
  }

  const element =
    document.getElementById(targetId);

  if (!element || element.hidden) {
    return false;
  }

  return window.getComputedStyle(element).display !== "none";
}

function buildTodayFeedCardHtml(
  item,
  language,
  cardIndex
) {
  // 写真の無い投稿は写真欄自体を出さない(案A・2026-11-15 代表決定)。
  // 絵文字だけが大きな空の箱に浮く見た目をやめ、文字だけのカードにする。
  // バッジ類は写真がある時は写真の上に、無い時は本文の上に並べる。
  const hasImage =
    item.imageUrl !== "";

  const imageHtml =
    hasImage
      ? '<img src="' +
        escapeHtml(
          buildOptimizedImageUrl(
            item.imageUrl,
            { width: OPTIMIZED_IMAGE_WIDTH_CARD }
          )
        ) +
        '" alt="" loading="lazy" onerror="handleBrokenImage(this)">'
      : "";

  const chipsHtml =
    '<span class="feed-badge feed-badge-' + item.type + '">' +
      escapeHtml(
        getMachinauTranslation(item.badgeKey, language)
      ) +
    "</span>" +
    (item.kindText !== ""
      ? '<span class="feed-kind-tag">' +
        escapeHtml(item.kindText) +
        "</span>"
      : "") +
    (item.expiresText !== ""
      ? '<span class="feed-count-chip">' +
        escapeHtml(item.expiresText) +
        "</span>"
      : "");

  const metaParts =
    [];

  if (item.storeLine !== "") {
    metaParts.push(
      '<span class="feed-area">' +
        escapeHtml(item.storeLine) +
        "</span>"
    );
  }

  const agoText =
    item.type !== "event"
      ? formatTodayFeedAgo(item.timeMillis, language)
      : "";

  if (agoText !== "") {
    metaParts.push(
      '<span class="feed-ago">' +
        escapeHtml(agoText) +
        "</span>"
    );
  }

  if (item.distanceKm !== null) {
    metaParts.push(
      '<span class="feed-dist">' +
        escapeHtml(formatDistance(item.distanceKm)) +
        "</span>"
    );
  }

  if (item.area !== "") {
    metaParts.push(
      '<span class="feed-area">' +
        escapeHtml(formatPlaceNameForCurrentLanguage(item.area)) +
        "</span>"
    );
  }

  if (item.metaText !== "") {
    metaParts.push(
      "<span>" +
        escapeHtml(item.metaText) +
        "</span>"
    );
  }

  // 今だけ投稿のフィードカードは、枠へのスクロールではなく詳細を直接開く
  // (2026-11-29 代表決定)。写真・見出し・「続きを見る」から開き、CVの
  // 数え方は下の枠のカードと同じ(詳細を開いた時)。
  const imadakePostId =
    item.type === "imadake" && typeof item.postId === "string"
      ? item.postId
      : "";

  const openImadakeAttrs =
    imadakePostId !== ""
      ? ' data-imadake-post-id="' + escapeHtml(imadakePostId) + '" onclick="openImadakeDetail(this.getAttribute(\'data-imadake-post-id\'))"'
      : "";

  return (
    '<article class="feed-card' + (hasImage ? "" : " feed-card-textonly") + (imadakePostId !== "" ? " feed-card-openable" : "") + '"' + (Number.isInteger(cardIndex) ? ' id="todayFeedCard-' + cardIndex + '"' : "") + ' data-feed-type="' + item.type + '">' +
      (hasImage
        ? '<div class="feed-card-visual"' + openImadakeAttrs + '>' +
            imageHtml +
            chipsHtml +
          "</div>"
        : "") +
      '<div class="feed-card-body">' +
        (hasImage
          ? ""
          : '<div class="feed-card-chips">' + chipsHtml + "</div>") +
        (metaParts.length > 0
          ? '<div class="feed-card-meta">' + metaParts.join("") + "</div>"
          : "") +
        (item.isOriginalJapanese === true
          ? '<p class="feed-original-note" data-i18n="community_board_original_japanese">' +
            escapeHtml(
              getMachinauTranslation(
                "community_board_original_japanese",
                language
              )
            ) +
            "</p>"
          : "") +
        (item.title !== ""
          ? "<h3" + openImadakeAttrs + ">" + escapeHtml(item.title) + "</h3>"
          : "") +
        (item.body !== ""
          ? "<p>" + escapeHtml(item.body) + "</p>"
          : "") +
        (item.isOperator || imadakePostId !== "" || isTodayFeedTargetAvailable(item.targetId)
          ? '<div class="feed-card-foot">' +
              (item.isOperator
                ? '<span class="feed-attr">' +
                  escapeHtml(
                    getMachinauTranslation(
                      "community_board_author_operator",
                      language
                    )
                  ) +
                  "</span>"
                : "") +
              (imadakePostId !== ""
                ? '<button class="feed-read-more" type="button"' + openImadakeAttrs + ">" +
                    escapeHtml(
                      getMachinauTranslation("imadake_read_more", language)
                    ) +
                  "</button>"
                : isTodayFeedTargetAvailable(item.targetId)
                  ? '<a class="feed-detail-link" href="#' + item.targetId + '">' +
                      escapeHtml(
                        getMachinauTranslation("feed_see_source", language)
                      ) +
                    "</a>"
                  : "") +
            "</div>"
          : "") +
      "</div>" +
    "</article>"
  );
}

// ヒーロー下の赤ティッカーも、フィードと同じ実データの見出しから組み立てる。
// データが無い間は丸ごと隠す(サンプル文面は置かない)。
function renderTodayTicker(
  items,
  language
) {
  const ticker =
    document.getElementById("todayTicker");

  const track =
    document.getElementById("todayTickerTrack");

  if (!ticker || !track) {
    return;
  }

  if (!items || items.length === 0) {
    ticker.hidden = true;
    track.innerHTML = "";
    return;
  }

  const spansHtml =
    items
      .slice(0, 5)
      .map(function(item, tickerIndex) {
        const agoText =
          formatTodayFeedAgo(item.timeMillis, language);

        const label =
          item.type === "event" || agoText === ""
            ? getMachinauTranslation("feed_ticker_today", language)
            : agoText;

        const headline =
          item.type === "imadake"
            ? (item.storeLine !== "" ? item.storeLine + " " : "") + item.title
            : (item.title !== "" ? item.title : item.body);

        const tickerInner =
          "<b>" +
          escapeHtml(label) +
          "</b>" +
          escapeHtml(truncateTodayFeedText(headline, 44)) +
          "&nbsp;&nbsp;";

        // ティッカーの見出しは全部リンクにする(2026-11-18 代表決定)。
        // 飛び先は、その投稿のフィードカード(通し番号のid)。
        return (
          "<a href=\"#todayFeedCard-" +
          tickerIndex +
          "\">" +
          tickerInner +
          "</a>"
        );
      })
      .join("");

  // 自動送りのループのため同じ並びを2つ続ける(半分の位置で巻き戻すと
  // 見た目がつながる)。手でスワイプして戻すこともできる。
  track.innerHTML =
    spansHtml + spansHtml;

  ticker.hidden = false;

  startTodayTickerAutoScroll();
}

// ティッカーの見出しを押した時、その投稿のフィードカードへ飛ぶ。
// 別の日を見ている・種類で絞っている・キーワードで絞っている時は、
// 今日・すべて表示に戻してから飛ぶ(押して何も起きない状態を作らない)。
function scrollToTickerFeedCard(targetId) {
  if (!isTodayFeedTargetAvailable(targetId)) {
    let changed =
      false;

    if (todayFeedDay !== "today") {
      setTodayFeedDay("today");

      changed =
        true;
    }

    if (todayFeedFilter !== "all") {
      todayFeedFilter =
        "all";

      const filterChips =
        document.getElementById("todayFeedFilterChips");

      if (filterChips) {
        filterChips
          .querySelectorAll("button")
          .forEach(function(chipButton) {
            chipButton.setAttribute(
              "aria-pressed",
              String(chipButton.getAttribute("data-feed-filter") === "all")
            );
          });
      }

      changed =
        true;
    }

    if (todayFeedKeyword !== "") {
      todayFeedKeyword =
        "";

      changed =
        true;
    }

    if (changed) {
      renderTodayFeed();
    }
  }

  const element =
    document.getElementById(targetId);

  if (element) {
    element.scrollIntoView({ behavior: "smooth", block: "start" });

    return;
  }

  const feedSection =
    document.getElementById("todayFeedSection");

  if (feedSection) {
    feedSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function initTodayTickerNavigation() {
  const ticker =
    document.getElementById("todayTicker");

  if (!ticker || ticker.dataset.navBound === "1") {
    return;
  }

  ticker.dataset.navBound =
    "1";

  ticker.addEventListener(
    "click",
    function(event) {
      const link =
        event.target.closest("a[href^=\"#todayFeedCard-\"]");

      if (!link) {
        return;
      }

      event.preventDefault();

      scrollToTickerFeedCard(
        link.getAttribute("href").slice(1)
      );
    }
  );
}

initTodayTickerNavigation();

let todayTickerRafId = 0;
let todayTickerResumeAt = 0;
let todayTickerStartSerial = 0;

// ティッカーの自動送り：帯は横スクロール可能で、この処理が scrollLeft を
// 少しずつ進める。触っている間と、触り終わってから3秒は止める。
// 「視差効果を減らす」がONの場合は自動で流さない(手でスワイプできる)。
function startTodayTickerAutoScroll() {
  const ticker =
    document.getElementById("todayTicker");

  const track =
    document.getElementById("todayTickerTrack");

  if (!ticker || !track) {
    return;
  }

  if (todayTickerRafId) {
    cancelAnimationFrame(todayTickerRafId);
    todayTickerRafId = 0;
  }

  if (!ticker.dataset.scrollBound) {
    ticker.dataset.scrollBound = "1";

    const pause = function() {
      todayTickerResumeAt = Date.now() + 3000;
    };

    ticker.addEventListener("pointerdown", pause);
    ticker.addEventListener("touchstart", pause, { passive: true });
    ticker.addEventListener("touchend", pause);
    ticker.addEventListener("pointerup", pause);
    ticker.addEventListener("wheel", pause, { passive: true });
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  // 開始の世代を数える。短い間隔で何度も呼ばれた場合(日付切り替え時の
  // 再描画など)、古い開始予約が後から発火して送りループが重なると、
  // その分だけ速くなってしまうため、最新の開始だけを生かす。
  const startSerial =
    ++todayTickerStartSerial;

  requestAnimationFrame(function() {
    if (startSerial !== todayTickerStartSerial) {
      return;
    }

    const half =
      track.scrollWidth / 2;

    if (half <= ticker.clientWidth) {
      return;
    }

    // 先頭(最初の項目のラベル)から始める。途中の位置から始めると
    // 項目の途中から表示されて、切れているように見えるため
    // (2026-11-17 代表指摘)。
    ticker.scrollLeft =
      0;

    let last =
      performance.now();

    const step = function(now) {
      if (startSerial !== todayTickerStartSerial) {
        return;
      }

      const dt =
        Math.min(now - last, 100);

      last = now;

      if (Date.now() >= todayTickerResumeAt && !document.hidden) {
        ticker.scrollLeft +=
          (dt / 1000) * 70;

        if (ticker.scrollLeft >= half) {
          ticker.scrollLeft -= half;
        }
      }

      todayTickerRafId =
        requestAnimationFrame(step);
    };

    todayTickerRafId =
      requestAnimationFrame(step);
  });
}

// 2026-12-21 外部レビュー指摘｜表示範囲の文言を実態に合わせる。
// お店・投稿は現在地15km／選んだ市区町村だが、イベント(地域情報)は
// 県内全域が対象のため、その旨まで書く。
function updateTodayFeedRadiusLabel() {
  const radiusElement =
    document.getElementById("todayFeedRadiusValue");

  if (!radiusElement) {
    return;
  }

  const language =
    getCurrentMachinauLanguage();

  let key =
    "feed_radius_value_none";

  let text =
    "";

  if (selectedShopRegion) {
    key =
      "feed_radius_value_region";

    text =
      getMachinauTranslation(key, language)
        .replace("{AREA}", formatPlaceNameForCurrentLanguage(selectedShopRegion.municipalityName, selectedShopRegion.prefectureName))
        .replace("{PREF}", formatPlaceNameForCurrentLanguage(selectedShopRegion.prefectureName));
  } else if (isMachinauLocationAcquired()) {
    key =
      "feed_radius_value_location";

    text =
      getMachinauTranslation(key, language);
  } else {
    text =
      getMachinauTranslation(key, language);
  }

  radiusElement.setAttribute("data-i18n", key);
  radiusElement.textContent = text;

  // 2026-12-21 外部レビュー指摘｜未選択時は案内文を小さくし、
  // 「現在地を使う／街を選ぶ」を出し、「距離順・新しい順」は隠す。
  // 選択済み(現在地取得・街選択)の表示は従来どおり。
  const isUnselected =
    !selectedShopRegion &&
    !isMachinauLocationAcquired();

  const radiusContainer =
    document.getElementById("todayFeedRadius");

  if (radiusContainer) {
    radiusContainer.classList.toggle(
      "is-unselected",
      isUnselected
    );
  }

  const orderElement =
    document.getElementById("todayFeedOrderNote");

  if (orderElement) {
    orderElement.hidden =
      isUnselected;
  }

  const unselectedActions =
    document.getElementById(
      "todayFeedUnselectedActions"
    );

  if (unselectedActions) {
    unselectedActions.hidden =
      !isUnselected;
  }
}

// 日付カードの写真(2026-12-24 代表決定): 投稿(今だけ・街の発見)の写真から
// ランダムに1枚。表示中は同じ写真を保ち(再描画でちらつかせない)、
// 候補が無くなったら選び直す。投稿写真が無い時はCSSの既定(今の海の写真)。
var todayHeroPhotoUrl = "";
var todayHeroPhotoFailedUrls = {};

function updateTodayHeroPhoto(items) {
  const photoElement =
    document.getElementById("todayHeroPhoto");

  if (!photoElement) {
    return;
  }

  const candidates = [];

  (Array.isArray(items) ? items : []).forEach(function(item) {
    if (
      item &&
      (item.type === "imadake" || item.type === "discovery") &&
      typeof item.imageUrl === "string" &&
      item.imageUrl !== "" &&
      !todayHeroPhotoFailedUrls[item.imageUrl] &&
      candidates.indexOf(item.imageUrl) === -1
    ) {
      candidates.push(item.imageUrl);
    }
  });

  if (candidates.length === 0) {
    todayHeroPhotoUrl = "";
    photoElement.removeAttribute("data-photo-url");
    photoElement.style.backgroundImage = "";
    return;
  }

  if (candidates.indexOf(todayHeroPhotoUrl) === -1) {
    todayHeroPhotoUrl =
      candidates[Math.floor(Math.random() * candidates.length)];
  }

  const chosenUrl = todayHeroPhotoUrl;

  if (photoElement.getAttribute("data-photo-url") === chosenUrl) {
    return;
  }

  // 読み込めた写真だけ差し替える(壊れたURLで真っ暗にしない)。
  const preload = new Image();

  preload.onload = function() {
    if (todayHeroPhotoUrl !== chosenUrl) {
      return;
    }

    photoElement.setAttribute("data-photo-url", chosenUrl);
    photoElement.style.backgroundImage =
      'linear-gradient(180deg, rgba(3, 35, 55, 0.04) 32%, rgba(3, 35, 55, 0.74) 100%), url("' +
      chosenUrl.replace(/\\/g, "\\\\").replace(/"/g, "%22") +
      '")';
  };

  preload.onerror = function() {
    todayHeroPhotoFailedUrls[chosenUrl] = true;

    if (todayHeroPhotoUrl === chosenUrl) {
      todayHeroPhotoUrl = "";
      photoElement.removeAttribute("data-photo-url");
      photoElement.style.backgroundImage = "";
      updateTodayHeroPhoto(items);
    }
  };

  preload.src = chosenUrl;
}

function renderTodayFeed() {
  const list =
    document.getElementById("todayFeedList");

  const emptyElement =
    document.getElementById("todayFeedEmpty");

  if (!list || !emptyElement) {
    return;
  }

  updateTodayFeedDateLabel();
  updateTodayFeedRadiusLabel();

  const language =
    getCurrentMachinauLanguage();

  // 見出しは選んだ日(今日・明日・週末)に合わせる(2026-11-17 調査の指摘)。
  // data-i18n属性も差し替えて、言語切替でもその日の見出しを保つ。
  const feedCopyTitleKey =
    todayFeedDay === "tomorrow"
      ? "feed_tomorrow_copy_title"
      : todayFeedDay === "weekend"
        ? "feed_weekend_copy_title"
        : "feed_today_copy_title";

  [
    document.getElementById("todayFeedHeading"),
    document.querySelector(".today-hero-copy b")
  ].forEach(function(element) {
    if (element) {
      element.textContent =
        getMachinauTranslation(feedCopyTitleKey, language);
      element.setAttribute("data-i18n", feedCopyTitleKey);
    }
  });

  // ヒーロー検索のキーワード絞り込み中は、フィード上部に解除付きのバーを出す
  // (絞り込みが静かに残り続けないようにするため)。
  const keywordBarElement =
    document.getElementById("todayFeedKeywordBar");

  const keywordLabelElement =
    document.getElementById("todayFeedKeywordLabel");

  if (keywordBarElement && keywordLabelElement) {
    if (todayFeedKeyword !== "") {
      keywordLabelElement.textContent =
        getMachinauTranslation("feed_keyword_bar", language)
          .replace("{term}", todayFeedKeyword);

      keywordBarElement.hidden =
        false;
    } else {
      keywordBarElement.hidden =
        true;
    }
  }

  const allItems =
    sortTodayFeedItems(
      buildTodayFeedItems(todayFeedDay)
    ).slice(0, 12);

  // 今だけ投稿があれば、その先頭をフィードの1枚目に固定する
  // (2026-11-29 代表決定)。残りの並びは今までどおり。
  const firstImadakeIndex =
    allItems.findIndex(function(item) {
      return item.type === "imadake";
    });

  if (firstImadakeIndex > 0) {
    const firstImadakeItem =
      allItems.splice(firstImadakeIndex, 1)[0];

    allItems.unshift(firstImadakeItem);
  }

  // ティッカーは見方によらず「今日」の見出しを流す。
  renderTodayTicker(
    todayFeedDay === "today"
      ? allItems
      : sortTodayFeedItems(
          buildTodayFeedItems("today")
        ).slice(0, 12),
    language
  );

  updateTodayHeroPhoto(allItems);

  const visibleItems =
    todayFeedFilter === "all"
      ? allItems
      : allItems.filter(function(item) {
          return item.type === todayFeedFilter;
        });

  // ヒーロー検索のキーワードは、保持済みデータのタイトル・本文・店名・
  // 地域文字列への部分一致で絞る(新しい通信はしない)。
  const keywordFilteredItems =
    todayFeedKeyword === ""
      ? visibleItems
      : visibleItems.filter(function(item) {
          const haystack =
            [
              item.title,
              item.body,
              item.storeLine,
              item.area
            ].join(" ");

          return haystack.indexOf(todayFeedKeyword) !== -1;
        });

  list.innerHTML =
    keywordFilteredItems
      .map(function(item) {
        return buildTodayFeedCardHtml(item, language, allItems.indexOf(item));
      })
      .join("");

  if (keywordFilteredItems.length === 0) {
    const hasLocationContext =
      (userLatitude !== null && userLongitude !== null) ||
      !!selectedShopRegion;

    // 種類で絞っている時は、その種類の案内を出す。同じ文のままだと
    // ボタンが効いていないように見えるため(2026-11-17 代表指摘)。
    const filterEmptyMessageKeys =
      {
        imadake: "feed_empty_filter_imadake",
        event: "feed_empty_filter_event",
        voice: "feed_empty_filter_voice",
        discovery: "feed_empty_filter_discovery"
      };

    const emptyMessageKey =
      todayFeedKeyword !== ""
        ? "feed_empty_keyword"
        : hasLocationContext && isTodayFeedDayLoading(todayFeedDay)
          ? "feed_day_loading"
          : todayFeedFilter !== "all" &&
              hasLocationContext &&
              filterEmptyMessageKeys[todayFeedFilter]
            ? filterEmptyMessageKeys[todayFeedFilter]
            : allItems.length === 0
              ? (todayFeedDay === "tomorrow" && hasLocationContext
                  ? "feed_empty_tomorrow"
                  : todayFeedDay === "weekend" && hasLocationContext
                    ? "feed_empty_weekend"
                    : (hasLocationContext ? "feed_empty_none" : "feed_empty_location"))
              : "feed_empty_filter";

    emptyElement.textContent =
      getMachinauTranslation(
        emptyMessageKey,
        language
      ).replace("{term}", todayFeedKeyword);

    emptyElement.hidden = false;

    const emptyDiscoveryElement =
      document.getElementById("todayFeedEmptyDiscovery");

    if (emptyDiscoveryElement) {
      emptyDiscoveryElement.hidden = !(
        hasLocationContext &&
        !isTodayFeedDayLoading(todayFeedDay) &&
        allItems.length === 0 &&
        todayFeedDay === "today" &&
        todayFeedFilter === "all" &&
        todayFeedKeyword === ""
      );
    }
  } else {
    emptyElement.hidden = true;

    const emptyDiscoveryElement =
      document.getElementById("todayFeedEmptyDiscovery");

    if (emptyDiscoveryElement) {
      emptyDiscoveryElement.hidden = true;
    }
  }
}

function initTodayFeedUi() {
  updateTodayFeedDateLabel();

  // 明日・週末フィード｜日付ボタンの切り替え。
  const dateChipsElement =
    document.getElementById("todayFeedDateChips");

  if (dateChipsElement) {
    dateChipsElement
      .querySelectorAll("[data-feed-day]")
      .forEach(function(button) {
        button.addEventListener("click", function() {
          setTodayFeedDay(
            button.getAttribute("data-feed-day")
          );
        });
      });

    syncTodayFeedDateChips();
  }

  // セクション移動チップ(ピル)は撤去済み(2026-11-15 代表決定・ピルの
  // 一本化)。今だけ投稿への絞り込みは、フィード内の絞り込みチップで行う。

  const filterChips =
    document.getElementById("todayFeedFilterChips");

  if (filterChips) {
    filterChips.addEventListener(
      "click",
      function(event) {
        const button =
          event.target.closest(
            "button[data-feed-filter]"
          );

        if (!button) {
          return;
        }

        todayFeedFilter =
          button.getAttribute("data-feed-filter") || "all";

        filterChips
          .querySelectorAll("button")
          .forEach(function(chipButton) {
            chipButton.setAttribute(
              "aria-pressed",
              String(chipButton === button)
            );
          });

        renderTodayFeed();
      }
    );
  }

  const keywordClearButton =
    document.getElementById("todayFeedKeywordClear");

  if (keywordClearButton) {
    keywordClearButton.addEventListener(
      "click",
      function() {
        todayFeedKeyword =
          "";

        renderTodayFeed();
      }
    );
  }

  renderTodayFeed();
}

initTodayFeedUi();

// お店のカテゴリ行が右に続くことを伝える印(2026-11-15 代表決定)。
// 続きがある間だけ has-more を付け、右端のフェードと › を出す。
function initCategoryScrollHint() {
  const wrap =
    document.querySelector(".category-scroll-wrap");

  const scroller =
    document.querySelector(".category-scroll");

  if (!wrap || !scroller) {
    return;
  }

  const updateCategoryScrollHint =
    function() {
      const hasMore =
        scroller.scrollWidth - scroller.clientWidth - scroller.scrollLeft > 8;

      wrap.classList.toggle("has-more", hasMore);
    };

  scroller.addEventListener("scroll", updateCategoryScrollHint, { passive: true });
  window.addEventListener("resize", updateCategoryScrollHint);

  updateCategoryScrollHint();
}

initCategoryScrollHint();

// 読み物一覧の「右にまだある」印(お店のカテゴリ行と同じ作法)。
// 一覧は後から読み込まれるため、描画のたびにも呼び直す。
function updateColumnScrollHint() {
  const wrap =
    document.querySelector(".column-scroll-wrap");

  const scroller =
    document.getElementById("columnEntryCardList");

  if (!wrap || !scroller) {
    return;
  }

  const hasMore =
    scroller.scrollWidth - scroller.clientWidth - scroller.scrollLeft > 8;

  wrap.classList.toggle("has-more", hasMore);
}

function initColumnScrollHint() {
  const scroller =
    document.getElementById("columnEntryCardList");

  if (!scroller) {
    return;
  }

  scroller.addEventListener("scroll", updateColumnScrollHint, { passive: true });
  window.addEventListener("resize", updateColumnScrollHint);

  updateColumnScrollHint();
}

initColumnScrollHint();

// ヒーローの街の名前のボタンは置かない(2026-11-15 代表決定：
// 「現在地を取得する」を押させることに集中させるため)。
