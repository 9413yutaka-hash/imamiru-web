// ==========================================================================
// STEP 56｜店舗ごとの固定の公開ページ(月額100円の店舗カードの標準の店舗プロフィール)
// ==========================================================================
// 正式な URL：https://machinau.jp/shop/{storeId}
//   vercel.json の rewrite で GET mode=renderStorePage&storeId= がここへ届く(読み取りだけ)。
//   storeId は storeAccounts の文書 ID(登録・引き継ぎの時にサーバーが作る。店名・写真・紹介文を
//   変えても変わらない)。新規登録の店舗も、運営掲載を引き継いだ店舗も同じ形。
//   運営による無料掲載(submissions)にはこのページを作らない(無料掲載の表示は TOP の一覧・共有リンクのまま)。
//
// 表示してよい店舗・項目は、旅行者向けの一覧(publicStoreProfiles)と同じ：
//   公開中(status "published")で公開条件(月額100円の店舗カード契約・店主・写真・紹介文・審査・所在地など)を
//   すべて満たす店舗だけ。項目は store-profile.js の許可リスト(buildPublicStoreProfile)と、
//   利用権限がある店舗の有料の内容(store-custom-profile.js の buildPublicStoreCustomProfile)だけ。
//   STEP 57｜店主が公開用に入力した電話・予約先・SNS・対応言語(buildPublicStoreContact)も、このページだけに出す
//   (登録がある項目だけ。電話は tel: で発信、URL は http/https だけを新しいタブで開く)。
//   店主・契約・請求の情報と、店主が入力した住所の文字列は載せない(一覧と同じ)。
// 全点検No.14(2026-12-24代表承認)｜その店の今だけ投稿(公開中・期限内だけ)を紹介の前に出す。
//   出すのは「続きを見る」前の公開プレビュー(見出し・冒頭80文字・写真1枚・状態・期限・保存済みカード訳)だけで、
//   本文の全文はHTMLに入れない。「続きを見る」は専用一覧ページと同じ /?imadakePost={postId} 遷移で、
//   トップの既存のopenImadakeDetail(POST imadakeDetailOpen)が初回閲覧=CVを記録してから詳細を返す
//   (店主本人の除外・店舗×日100円上限はサーバーの既存判定のまま。課金条件は変えない)。
// それ以外(存在しない・下書き・非公開・契約なし・停止・退会)は、区別せず同じ 404 の終了表示
// (店舗の有無・状態を漏らさない。noindex)。
//
// 検索：公開中の店舗だけ index。title・description・canonical・OGP・構造化データ(LocalBusiness)を店舗ごとに出す。
// 英語・繁體中文の表示(?lang=en / ?lang=zh-TW)は画面の文言はその言語、紹介文・ストーリー・営業時間注記は保存済みの自動翻訳があればその訳(無ければ原文)、メニューは保存済みの訳があれば訳だけ(無ければ原文)で、外国語表示は noindex、
// canonical は日本語のページ。キャッシュは共有リンクと同じく短い(60秒＋60秒)。
// このファイルは Vercel Function ではない(api/moderate-submission.js から呼ばれる)。
// ==========================================================================

import {
  PUBLIC_STORE_ID_PREFIX,
  STORE_WEEKDAY_CODES,
  readPublicStoreProfileForShare
} from "./store-profile.js";

import {
  computeStoreProfileDescriptionHash,
  computeStoreMenuItemSourceHash
} from "./store-profile-translation.js";

import { buildQrCodeSvg } from "./qr-code.js";
import { JAPAN_MUNICIPALITY_ROMAJI_BY_PREFECTURE } from "./japan-municipality-romaji.js";

export const STORE_PAGE_ORIGIN =
  "https://machinau.jp";

export const STORE_PAGE_PATH_PREFIX =
  "/shop/";

export const STORE_PAGE_CACHE_CONTROL =
  "public, max-age=0, s-maxage=60, stale-while-revalidate=60";

const STORE_PAGE_ID_PATTERN =
  /^[A-Za-z0-9_-]{1,100}$/;

const STORE_PAGE_DESCRIPTION_LENGTH =
  120;

const STORE_PAGE_DEFAULT_IMAGE =
  "https://machinau.jp/icon-512.png?v=2";

const STORE_PAGE_IMAGE_PREFIX =
  "https://res.cloudinary.com/";

// 画面の文言(translations.js の同じキーの文言と同じ。試験で一致を確かめる)。
export const STORE_PAGE_LABELS = {
  ja: {
    category: {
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
      lodging: "宿泊",
      other: "その他"
    },
    day: {
      mon: "月曜日",
      tue: "火曜日",
      wed: "水曜日",
      thu: "木曜日",
      fri: "金曜日",
      sat: "土曜日",
      sun: "日曜日"
    },
    closed: "定休日",
    allday: "24時間",
    payment: {
      cash: "現金",
      card: "クレジットカード",
      qr: "QRコード決済"
    },
    feature: {
      parking: "駐車場あり",
      free_wifi: "無料Wi-Fi",
      power_outlets: "電源あり",
      wheelchair_accessible: "車いす対応",
      kid_friendly: "子ども連れ歓迎",
      pet_friendly: "ペット同伴可",
      dine_in: "店内飲食",
      takeout: "テイクアウト",
      delivery: "配送・デリバリー",
      store_pickup: "店頭受取",
      tax_free: "免税対応",
      parking_free: "無料駐車場",
      parking_paid: "有料駐車場",
      barrier_free: "バリアフリー対応",
      no_smoking: "禁煙",
      smoking: "喫煙",
      table_seats: "テーブル席",
      counter_seats: "カウンター席",
      terrace_seats: "テラス席",
      tatami_seats: "畳席",
      private_room: "個室",
      kids_menu: "キッズメニュー",
      baby_chair: "ベビーチェア",
      diaper_changing: "おむつ替えスペース",
      reservations_ok: "予約可",
      private_rental: "貸切可",
      english_menu: "英語メニュー",
      allergy_friendly: "アレルギー対応",
      shared_kitchen: "共用キッチン",
      laundry: "洗濯機あり",
      shared_bath: "共用シャワー・バス",
      meals_available: "食事あり",
      shuttle_service: "送迎あり",
      long_stay: "長期滞在可",
      women_only: "女性専用あり",
      rain_ok: "雨の日でも楽しめる",
      solo_friendly: "一人でも入りやすい"
    },
    social: {
      instagram: "Instagram",
      x: "X",
      facebook: "Facebook",
      tiktok: "TikTok",
      youtube: "YouTube",
      threads: "Threads",
      line: "LINE",
      other: "その他のSNS"
    },
    linkType: {
      instagram: "Instagram",
      website: "公式サイト",
      reservation: "予約ページ",
      x: "X",
      facebook: "Facebook",
      tiktok: "TikTok",
      youtube: "YouTube",
      line: "LINE",
      other: "その他のリンク"
    },
    headingAbout: "お店・施設の紹介",
    headingLocation: "所在地",
    headingActivityArea: "主な活動エリア",
    headingHours: "営業時間",
    headingPayment: "支払い方法",
    headingFeatures: "設備・サービス",
    headingBusinessForm: "形態",
    businessForm: {
      mobile_vendor: "キッチンカー・移動販売",
      event_booth: "イベント出店",
      visiting_service: "出張・訪問サービス",
      street_spot: "大道芸・路上出店"
    },
    businessFormLocationNote: "出店・活動の場所は日によって変わります。今日の場所は、今だけ投稿でご確認ください。",
    businessFormVisitingNote: "訪問・出張型のサービスです。店舗での営業はしていません。",
    headingStory: "こだわり・ストーリー",
    headingMenu: "メニュー・商品",
    headingRooms: "部屋・プラン",
    headingLodging: "宿泊の案内",
    lodgingTypeLabel: "施設タイプ",
    lodgingType: {
      dormitory: "ドミトリー",
      hotel_ryokan: "ホテル・旅館",
      minpaku: "民泊",
      whole_house: "一棟貸し（古民家など）",
      guesthouse: "ゲストハウス",
      room_share: "ルームシェア",
      condominium: "コンドミニアム",
      cottage: "コテージ",
      container_house: "コンテナハウス",
      other: "その他"
    },
    lodgingPriceLabel: "宿泊料金の目安",
    lodgingPriceValue: "1泊 {N}円〜",
    lodgingCheckInLabel: "チェックイン",
    lodgingCheckOutLabel: "チェックアウト",
    lodgingCapacityLabel: "定員",
    lodgingCapacityValue: "最大{N}名",
    lodgingLicenseLabel: "許可・届出番号",
    headingWorks: "作品",
    headingHandmade: "工房の案内",
    handmadeGenreLabel: "作品ジャンル",
    handmadeGenre: {
      pottery: "陶器・焼き物",
      dyeing_weaving: "染め・織り",
      glass: "ガラス",
      woodwork: "木工",
      leather: "革",
      accessory: "アクセサリー",
      shell_seaglass: "貝・珊瑚・シーグラス",
      basketry: "かご・編み物",
      paper: "紙",
      metalwork: "金工",
      other: "その他"
    },
    handmadePriceLabel: "作品の価格目安",
    handmadePriceValue: "{N}円〜",
    handmadeWorkshopLabel: "体験・ワークショップ",
    handmadeAvailable: "あり",
    handmadeUnavailable: "なし",
    handmadeWorkshopPriceValue: "1人 {N}円〜",
    handmadeWorkshopDurationValue: "約{N}分",
    handmadeReservation: {
      required: "予約が必要",
      recommended: "予約がおすすめ",
      not_required: "予約不要"
    },
    handmadeCustomOrderLabel: "オーダーメイド",
    handmadeNameEngravingLabel: "名入れ",
    handmadeCustomOrderAvailable: "受け付けている",
    handmadeCustomOrderUnavailable: "受け付けていない",
    handmadeShippingLabel: "県外発送",
    handmadeOverseasShippingLabel: "海外発送",
    handmadeShippingAvailable: "発送に対応しています",
    handmadeShippingUnavailable: "発送には対応していません",
    headingExperiencePlans: "体験プラン",
    categoryBudgetLabel: "予算の目安",
    categoryPriceLabel: "価格の目安",
    categoryFeeLabel: "料金の目安",
    categoryPriceValue: "{N}円〜",
    categoryPricePerPersonValue: "1人 {N}円〜",
    categoryDurationMinutesValue: "約{N}分",
    categoryDurationHoursValue: "約{N}時間",
    categoryDurationHoursMinutesValue: "約{H}時間{M}分",
    categoryAvailable: "あり",
    categoryUnavailable: "なし",
    categoryCan: "できる",
    categoryCannot: "できない",
    categoryReservationLabel: "予約",
    categoryReservationAvailable: "予約できる",
    categoryReservationUnavailable: "予約は受け付けていない",
    categoryShippingAvailable: "発送に対応しています",
    categoryShippingUnavailable: "発送には対応していません",
    headingGourmet: "お食事の案内",
    headingCafe: "カフェの案内",
    cafeLongStayLabel: "長居・作業",
    cafeLongStayAvailable: "長居できる",
    cafeLongStayUnavailable: "長居できない",
    headingShopping: "お買い物の案内",
    shoppingGenreLabel: "取扱ジャンル",
    shoppingShippingLabel: "県外発送",
    shoppingOverseasShippingLabel: "海外発送",
    shoppingGiftWrappingLabel: "ギフト包装",
    headingSightseeing: "体験の案内",
    sightseeingGenreLabel: "体験ジャンル",
    sightseeingDurationLabel: "所要時間",
    sightseeingMeetingPlaceLabel: "集合場所",
    sightseeingPickupLabel: "送迎",
    sightseeingMinAgeLabel: "参加できる年齢",
    sightseeingMinAgeValue: "{N}歳から",
    sightseeingWeatherLabel: "天候による中止",
    headingNightlife: "夜のお店の案内",
    nightlifeTypeLabel: "業態",
    nightlifeChargeLabel: "チャージの目安",
    nightlifeKaraokeLabel: "カラオケ",
    nightlifeLiveLabel: "ライブ",
    nightlifeLateNightLabel: "深夜営業",
    nightlifeLateNightValue: "{N}まで",
    headingBeauty: "サロンの案内",
    beautyGenreLabel: "施術ジャンル",
    beautyDurationLabel: "施術時間の目安",
    beautyNominationLabel: "指名",
    headingLessons: "レッスン・プラン",
    headingFitness: "指導の案内",
    fitnessGenreLabel: "指導ジャンル",
    fitnessTrialLabel: "初回体験",
    fitnessFormatLabel: "指導形式",
    fitnessVisitingLabel: "出張対応",
    fitnessAudienceLabel: "対象者",
    headingPetPlans: "料金・プラン",
    headingPet: "ペットサービスの案内",
    petGenreLabel: "サービス内容",
    petAnimalLabel: "対応動物",
    petPickupLabel: "送迎",
    petLicenseLabel: "動物取扱業登録番号",
    headingPhotoPlans: "撮影プラン",
    headingPhoto: "撮影の案内",
    photoGenreLabel: "撮影ジャンル",
    photoVisitingLabel: "出張撮影",
    photoDeliveryLabel: "納品形式",
    headingLessonCourses: "レッスン・コース",
    headingClassroom: "教室の案内",
    lessonGenreLabel: "レッスンジャンル",
    lessonMonthlyFeeLabel: "月謝の目安",
    lessonAudienceLabel: "対象年齢",
    lessonTrialLabel: "無料体験",
    lessonFormatLabel: "指導形式",
    headingRentalFees: "レンタル料金",
    headingRental: "レンタルの案内",
    rentalGenreLabel: "取扱ジャンル",
    rentalSameDayLabel: "当日貸出",
    rentalDeliveryLabel: "配達・送迎",
    rentalLicenseLabel: "許可・登録番号",
    headingSpiritualMenu: "鑑定メニュー",
    headingSpiritual: "鑑定の案内",
    spiritualGenreLabel: "ジャンル",
    spiritualFormatLabel: "対応形式",
    headingOther: "ご案内",
    categoryReservation: {
      required: "予約が必要",
      recommended: "予約がおすすめ",
      not_required: "予約不要"
    },
    sightseeingWeather: {
      weather_dependent: "天候により中止の場合あり",
      rain_or_shine: "雨天でも実施"
    },
    shoppingGenre: {
      souvenirs: "お土産",
      local_food: "食品・特産品",
      sweets: "お菓子・スイーツ",
      liquor: "お酒",
      apparel: "アパレル",
      accessories: "アクセサリー",
      general_goods: "雑貨",
      cosmetics: "コスメ・美容",
      crafts: "工芸品",
      sports_outdoor: "スポーツ・アウトドア",
      books_music: "本・音楽",
      other: "その他"
    },
    sightseeingGenre: {
      diving: "ダイビング",
      snorkeling: "シュノーケル",
      sup: "SUP",
      kayak: "カヤック・カヌー",
      fishing: "釣り",
      cruise: "クルーズ・遊覧船",
      whale_watching: "ホエールウォッチング",
      guided_tour: "ガイドツアー",
      cultural_experience: "文化体験",
      nature_tour: "自然・トレッキング",
      rental: "レンタル",
      other: "その他"
    },
    nightlifeType: {
      bar: "バー",
      izakaya: "居酒屋",
      dining_bar: "ダイニングバー",
      music_bar: "ミュージックバー",
      live_house: "ライブハウス",
      club: "クラブ",
      pub: "パブ",
      other: "その他"
    },
    beautyGenre: {
      hair_salon: "美容室",
      barber: "理容室",
      esthetic: "エステ",
      massage: "マッサージ",
      seitai: "整体・鍼灸",
      nail: "ネイル",
      eyelash: "まつげ・眉",
      spa: "スパ",
      other: "その他"
    },
    fitnessGenre: {
      strength_training: "筋力トレーニング",
      yoga: "ヨガ",
      pilates: "ピラティス",
      stretching: "ストレッチ",
      dance: "ダンス",
      boxing: "ボクシング",
      kickboxing: "キックボクシング",
      martial_arts: "武道・格闘技",
      sports_lesson: "スポーツ教室",
      other: "その他"
    },
    fitnessAudience: {
      beginners: "初心者",
      women: "女性",
      men: "男性",
      seniors: "シニア",
      children: "子ども",
      athletes: "アスリート"
    },
    fitnessFormat: {
      one_on_one: "マンツーマン",
      group: "グループ",
      both: "マンツーマン・グループ両方"
    },
    petGenre: {
      trimming: "トリミング",
      pet_hotel: "ペットホテル",
      day_care: "一時預かり",
      pet_sitting: "ペットシッター",
      training: "しつけ教室",
      pickup: "送迎",
      other: "その他"
    },
    petAnimal: {
      dog: "犬",
      cat: "猫",
      small_animals: "小動物",
      birds: "鳥",
      other: "その他"
    },
    photoGenre: {
      family: "家族写真",
      wedding: "ウェディング",
      ceremony: "成人式・七五三",
      product_store: "商品・店舗撮影",
      event: "イベント撮影",
      id_photo: "証明写真",
      other: "その他"
    },
    photoDelivery: {
      data: "データ",
      print: "プリント",
      both: "データ・プリント両方"
    },
    lessonGenre: {
      music: "ピアノ・音楽",
      language: "英会話・語学",
      calligraphy: "書道",
      abacus: "そろばん",
      cooking: "料理",
      cram_school: "学習塾",
      programming: "プログラミング",
      other: "その他"
    },
    lessonAudience: {
      children: "子ども",
      adults: "大人",
      seniors: "シニア",
      beginners: "初心者"
    },
    lessonFormat: {
      one_on_one: "マンツーマン",
      group: "グループ",
      both: "マンツーマン・グループ両方"
    },
    rentalGenre: {
      car: "レンタカー",
      bike_bicycle: "バイク・自転車",
      costume_kimono: "衣装・着物",
      camping_gear: "キャンプ用品",
      rental_space: "レンタルスペース",
      other: "その他"
    },
    spiritualGenre: {
      tarot: "タロット",
      intuitive_tarot: "霊感タロット",
      oracle_card: "オラクルカード",
      lenormand: "ルノルマンカード",
      angel_card: "エンジェルカード",
      geomancy: "ジオマンシー",
      rune: "ルーン占い",
      dowsing: "ダウジング（ペンデュラム）",
      iching: "易占い（周易・断易）",
      qimen: "奇門遁甲",
      liuren: "六壬神課",
      dream: "夢占い・夢診断",
      four_pillars: "四柱推命",
      sanmeigaku: "算命学",
      western_astrology: "西洋占星術（ホロスコープ）",
      vedic_astrology: "インド占星術（ジョーティシュ）",
      ziwei: "紫微斗数",
      nine_star: "九星気学",
      six_star: "六星占術",
      shukuyo: "宿曜占星術",
      numerology: "数秘術",
      maya_calendar: "マヤ暦（ツォルキン）",
      animal_fortune: "動物占い・個性心理学",
      blood_type_birthday: "血液型・誕生日占い",
      name_fortune: "姓名判断",
      direction_fortune: "方位・吉方位（気学・風水方位）",
      palmistry: "手相",
      physiognomy: "人相・顔相",
      body_reading: "骨相・体相",
      feng_shui: "風水（家相・間取り）",
      seal_reading: "印相（はんこ）",
      handwriting: "筆跡診断",
      voice_reading: "声・話し方診断",
      clairvoyance: "霊視・霊感",
      remote_viewing: "透視",
      clairaudience: "霊聴（声を聞く）",
      channeling: "チャネリング",
      guardian_spirit: "守護霊・指導霊メッセージ",
      higher_self: "ハイヤーセルフ",
      past_life: "前世・過去世リーディング",
      soul_mission: "来世・魂の使命",
      aura_reading: "オーラリーディング・オーラ診断",
      psychic_reading: "サイキックリーディング",
      akashic: "アカシックレコード",
      ancestor_message: "先祖供養・先祖メッセージ",
      mediumship: "故人との対話（ミディアム）",
      animal_communication: "ペットの気持ち（アニマルコミュニケーション）",
      space_clearing: "土地・家の浄化（スペースクリアリング）",
      spirit_cleansing: "除霊・浄霊",
      prayer_ritual: "祈祷・祈願・お祓い",
      love_prayer: "縁結び・縁切り祈願",
      power_stone: "パワーストーン選び・浄化",
      amulet: "お守り・護符・言霊",
      yuta: "ユタ（沖縄の霊媒・判断）",
      noro: "ノロ（祝女・神女）",
      misa: "ミーサ（口寄せ・新仏降ろし）",
      ancestor_worship: "先祖供養・屋敷の拝み",
      traditional_ritual: "神事・拝み（地域の伝統）",
      shamanism: "シャーマニズム",
      reiki: "レイキヒーリング",
      remote_healing: "遠隔ヒーリング",
      chakra: "チャクラヒーリング・調整",
      aura_healing: "オーラヒーリング・波動調整",
      crystal_healing: "クリスタルヒーリング",
      angel_healing: "エンジェルヒーリング",
      theta_healing: "シータヒーリング",
      access_bars: "アクセスバーズ",
      emotion_code: "エモーションコード／ボディコード",
      pranic_healing: "プラニックヒーリング",
      quantum_touch: "クォンタムタッチ",
      qigong_healing: "気功ヒーリング",
      sound_healing: "サウンドヒーリング（シンギングボウル等）",
      aroma_healing: "アロマヒーリング",
      flower_essence: "フラワーエッセンス",
      color_therapy: "カラーヒーリング・カラーセラピー",
      hypnotherapy: "ヒプノセラピー（催眠療法）",
      past_life_therapy: "前世療法（過去生退行催眠）",
      inner_child: "年齢退行・インナーチャイルドワーク",
      subconscious: "潜在意識書き換え",
      nlp: "NLP（神経言語プログラミング）",
      eft: "タッピング（EFT）",
      meditation: "瞑想・マインドフルネス指導",
      breathing: "呼吸法・リラクゼーション指導",
      self_hypnosis: "自己催眠指導",
      spiritual_counseling: "スピリチュアルカウンセリング",
      relationship_counseling: "恋愛相談・人間関係相談",
      life_counseling: "人生相談・進路相談",
      psychological_counseling: "心理カウンセリング",
      coaching: "コーチング（人生・仕事）",
      listening: "傾聴・お話し相手",
      fortune_lesson: "占い講座・占い師養成",
      tarot_lesson: "タロット講座",
      astrology_lesson: "占星術講座",
      reiki_attunement: "レイキ伝授・アチューンメント",
      healing_lesson: "ヒーリング講座",
      meditation_workshop: "瞑想会・ワークショップ",
      certification_lesson: "資格取得講座",
      other: "その他"
    },
    spiritualFormat: {
      in_person: "対面（店舗・サロン）",
      visiting_event: "対面（出張・イベント出店）",
      phone: "電話鑑定",
      online: "オンライン（Zoom等）",
      line_chat: "LINE・チャット鑑定",
      email_report: "メール・鑑定書（PDF・書面）",
      remote_healing: "遠隔ヒーリング"
    },
    headingLinks: "リンク",
    headingContact: "電話・予約・SNS",
    headingLanguages: "対応言語",
    headingInfo: "お店の情報",
    phone: "電話番号",
    reservation: "予約ページ",
    website: "公式サイト",
    openMap: "地図で見る",
    openMachinau: "マチナウで近くの「今」を見る",
    hoursNotice: "営業時間・内容は変わることがあります。お出かけの前にお店・施設にご確認ください。",
    ownerNotice: "このページの情報は、お店・施設が登録・管理しています。",
    forOwners: "お店・施設の方へ",
    terms: "利用規約",
    privacy: "プライバシーポリシー",
    notFoundTitle: "このお店・施設のページは表示できません",
    notFoundBody: "ページが公開されていないか、掲載が終了しました。URLが正しいかもご確認ください。",
    unavailableTitle: "ただいま表示できません",
    unavailableBody: "時間をおいて、もう一度お試しください。",
    backToTop: "マチナウのトップへ",
    // 2026-11-08｜LP級の店舗ページ(ファーストビューの操作・今日の営業時間・写真・共有)
    quickNav: "このお店への操作",
    actionMap: "地図",
    actionCall: "電話",
    actionReserve: "予約",
    actionShop: "購入はこちら",
    shopExternal: "購入はこちら（外部サイト）",
    paymentBuy: "購入する",
    paymentPriceTaxIncluded: "税込 {PRICE}円",
    paymentShipping: "送料 {SHIPPING}円",
    paymentShippingIncluded: "送料込み",
    paymentLegalLink: "特定商取引法に基づく表記",
    paymentLegalHeading: "特定商取引法に基づく表記",
    paymentLegalSeller: "販売者",
    paymentLegalAddress: "住所",
    paymentLegalPhone: "電話番号",
    paymentLegalEmail: "メールアドレス",
    paymentLegalReturn: "返品条件",
    paymentLegalLeadTime: "発送期限",
    paymentLegalOnRequest: "請求があれば遅滞なく提供します。開示請求はメールでご連絡ください。",
    paymentSellerNote: "商品の販売者はこのお店の店主です。マチナウは販売者ではありません。",
    actionShare: "共有",
    today: "今日",
    todayHours: "今日の営業時間",
    // 全点検No.16｜営業時間判定(translations.jsのshop_hours_status_*と同じ文言)。
    // 「営業中」と言い切らず「営業時間内」と控える。
    statusWithinUntilToday: "営業時間内（本日は{TIME}まで）",
    statusWithinUntil: "営業時間内（{TIME}まで）",
    statusBefore: "本日は{TIME}から営業します（登録の営業時間）",
    statusNext: "次は{TIME}から営業します（登録の営業時間）",
    statusEnded: "本日の営業時間は終了しました（登録の営業時間）",
    statusClosedDay: "本日は定休日です",
    statusSpecialClosed: "本日は臨時休業です（店主のお知らせ）",
    specialClosedShort: "臨時休業",
    statusSpecialHours: "本日は臨時営業時間です",
    statusNotice: "登録の営業時間による表示です。臨時休業などはお店にご確認ください",
    // 全点検No.18｜鮮度表示(translations.jsのshop_freshness_*と同じ文言)。30日以内だけ出す。
    freshnessWithinHour: "1時間以内に店主が更新",
    freshnessHours: "{N}時間前に店主が更新",
    freshnessDay: "1日前に店主が更新",
    freshnessDays: "{N}日前に店主が更新",
    headingPhotos: "写真",
    // 全点検No.14｜今だけ投稿(translations.jsのimadake_*と同じ文言)
    headingImadake: "今だけ投稿",
    imadakePr: "PR・お店の投稿",
    imadakeReadMore: "続きを見る",
    imadakeAutoTranslated: "自動翻訳",
    imadakeOriginalNote: "お店が書いた原文で表示しています",
    imadakeExpiresHours: "掲載あと{HOURS}時間",
    imadakeExpiresMinutes: "掲載あと{MINUTES}分",
    imadakeAvailableUntil: "{TIME}まで",
    imadakeLiveQuantity: "残り{COUNT}",
    imadakeLive: {
      stock: { available: "在庫あり", few: "残りわずか", sold_out: "売り切れ" },
      seats: { available: "空席あり", few: "残り席わずか", full: "満席" },
      tickets: { available: "チケットあり", few: "チケット残りわずか", sold_out: "チケット売り切れ" }
    },
    headingShare: "このページを共有",
    shareNote: "このページのURLです。LINE・SNS・QRコードで共有できます。",
    shareLine: "LINEで送る",
    shareX: "Xでポスト",
    shareNative: "共有する",
    shareThreads: "Threadsでポスト",
    shareCopied: "コピーしました",
    siteName: "マチナウ",
    shareQrCaption: "QRコードを読み取ると、このページが開きます",
    photoAlt: "{NAME}の写真{N}",
    menuPhotoAlt: "{NAME}の写真",
    allergensHeading: "含まれる原材料（アレルギー）",
    allergen: { shrimp: "えび", crab: "かに", walnut: "くるみ", wheat: "小麦", buckwheat: "そば", egg: "卵", milk: "乳", peanut: "落花生" },
    menuAllergyNote: "原材料の一部を表示しています。詳しくはお店にご確認ください。",
    addressNote: "",
    translatedNote: ""
  },
  en: {
    category: {
      gourmet: "Food & dining",
      cafe_sweets: "Cafés & sweets",
      shopping: "Shopping",
      handmade: "Handmade & Crafts",
      sightseeing_experience: "Sightseeing & experiences",
      nightlife: "Nightlife",
      beauty_relaxation: "Beauty & relaxation",
      fitness: "Fitness & coaching",
      pet_service: "Pet services",
      photo: "Photography",
      lessons: "Lessons & classes",
      rental: "Rentals",
      spiritual: "Fortune-telling & healing",
      lodging: "Lodging",
      other: "Other"
    },
    day: {
      mon: "Monday",
      tue: "Tuesday",
      wed: "Wednesday",
      thu: "Thursday",
      fri: "Friday",
      sat: "Saturday",
      sun: "Sunday"
    },
    closed: "Closed",
    allday: "Open 24 hours",
    payment: {
      cash: "Cash",
      card: "Credit card",
      qr: "QR code payment"
    },
    feature: {
      parking: "Parking",
      free_wifi: "Free Wi-Fi",
      power_outlets: "Power outlets",
      wheelchair_accessible: "Wheelchair accessible",
      kid_friendly: "Kid-friendly",
      pet_friendly: "Pet-friendly",
      dine_in: "Dine-in",
      takeout: "Takeout",
      delivery: "Delivery",
      store_pickup: "In-store pickup",
      tax_free: "Tax-free shopping",
      parking_free: "Free parking",
      parking_paid: "Paid parking",
      barrier_free: "Barrier-free access",
      no_smoking: "No smoking",
      smoking: "Smoking",
      table_seats: "Table seating",
      counter_seats: "Counter seating",
      terrace_seats: "Terrace seating",
      tatami_seats: "Tatami seating",
      private_room: "Private room",
      kids_menu: "Kids menu",
      baby_chair: "Baby chairs",
      diaper_changing: "Diaper changing space",
      reservations_ok: "Reservations accepted",
      private_rental: "Private hire available",
      english_menu: "English menu",
      allergy_friendly: "Allergy information available",
      shared_kitchen: "Shared kitchen",
      laundry: "Laundry",
      shared_bath: "Shared shower & bath",
      meals_available: "Meals available",
      shuttle_service: "Shuttle service",
      long_stay: "Long stays welcome",
      women_only: "Women-only options",
      rain_ok: "Good on rainy days",
      solo_friendly: "Solo-friendly"
    },
    social: {
      instagram: "Instagram",
      x: "X",
      facebook: "Facebook",
      tiktok: "TikTok",
      youtube: "YouTube",
      threads: "Threads",
      line: "LINE",
      other: "Other social media"
    },
    linkType: {
      instagram: "Instagram",
      website: "Official website",
      reservation: "Booking",
      x: "X",
      facebook: "Facebook",
      tiktok: "TikTok",
      youtube: "YouTube",
      line: "LINE",
      other: "Other link"
    },
    headingAbout: "About",
    headingLocation: "Location",
    headingActivityArea: "Main activity area",
    headingHours: "Opening hours",
    headingPayment: "Payment methods",
    headingFeatures: "Facilities & services",
    headingBusinessForm: "Business type",
    businessForm: {
      mobile_vendor: "Food truck / Mobile vendor",
      event_booth: "Event booth",
      visiting_service: "Visiting service",
      street_spot: "Street performance / Pop-up"
    },
    businessFormLocationNote: "Locations change by day. Check today's spot in the Just for Now posts.",
    businessFormVisitingNote: "This is a visiting / on-site service with no storefront.",
    headingStory: "Our story",
    headingMenu: "Menu & products",
    headingRooms: "Rooms & plans",
    headingLodging: "Lodging information",
    lodgingTypeLabel: "Type",
    lodgingType: {
      dormitory: "Dormitory",
      hotel_ryokan: "Hotel / ryokan",
      minpaku: "Minpaku (private lodging)",
      whole_house: "Whole-house rental",
      guesthouse: "Guesthouse",
      room_share: "Room share",
      condominium: "Condominium",
      cottage: "Cottage",
      container_house: "Container house",
      other: "Other"
    },
    lodgingPriceLabel: "Rates (guide)",
    lodgingPriceValue: "From ¥{N} per night",
    lodgingCheckInLabel: "Check-in",
    lodgingCheckOutLabel: "Check-out",
    lodgingCapacityLabel: "Capacity",
    lodgingCapacityValue: "Up to {N} guests",
    lodgingLicenseLabel: "License / registration no.",
    headingWorks: "Works",
    headingHandmade: "Workshop details",
    handmadeGenreLabel: "Crafts",
    handmadeGenre: {
      pottery: "Pottery",
      dyeing_weaving: "Dyeing & weaving",
      glass: "Glass",
      woodwork: "Woodwork",
      leather: "Leather",
      accessory: "Accessories",
      shell_seaglass: "Shell, coral & sea glass",
      basketry: "Basketry & knitting",
      paper: "Paper crafts",
      metalwork: "Metalwork",
      other: "Other"
    },
    handmadePriceLabel: "Price guide for works",
    handmadePriceValue: "From ¥{N}",
    handmadeWorkshopLabel: "Workshop",
    handmadeAvailable: "Available",
    handmadeUnavailable: "Not available",
    handmadeWorkshopPriceValue: "¥{N} per person and up",
    handmadeWorkshopDurationValue: "about {N} min",
    handmadeReservation: {
      required: "reservation required",
      recommended: "reservation recommended",
      not_required: "no reservation needed"
    },
    handmadeCustomOrderLabel: "Custom orders",
    handmadeNameEngravingLabel: "Name engraving",
    handmadeCustomOrderAvailable: "Accepted",
    handmadeCustomOrderUnavailable: "Not accepted",
    handmadeShippingLabel: "Shipping outside Okinawa",
    handmadeOverseasShippingLabel: "International shipping",
    handmadeShippingAvailable: "Available",
    handmadeShippingUnavailable: "Not available",
    headingExperiencePlans: "Experience plans",
    categoryBudgetLabel: "Budget guide",
    categoryPriceLabel: "Price guide",
    categoryFeeLabel: "Fee guide",
    categoryPriceValue: "From ¥{N}",
    categoryPricePerPersonValue: "¥{N} per person and up",
    categoryDurationMinutesValue: "about {N} min",
    categoryDurationHoursValue: "about {N} hr",
    categoryDurationHoursMinutesValue: "about {H} hr {M} min",
    categoryAvailable: "Available",
    categoryUnavailable: "Not available",
    categoryCan: "Available",
    categoryCannot: "Not available",
    categoryReservationLabel: "Reservations",
    categoryReservationAvailable: "Reservations accepted",
    categoryReservationUnavailable: "Reservations not accepted",
    categoryShippingAvailable: "Available",
    categoryShippingUnavailable: "Not available",
    headingGourmet: "Dining details",
    headingCafe: "Café details",
    cafeLongStayLabel: "Long stays & working",
    cafeLongStayAvailable: "Long stays welcome",
    cafeLongStayUnavailable: "Please keep visits short",
    headingShopping: "Shopping details",
    shoppingGenreLabel: "What we sell",
    shoppingShippingLabel: "Shipping outside Okinawa",
    shoppingOverseasShippingLabel: "International shipping",
    shoppingGiftWrappingLabel: "Gift wrapping",
    headingSightseeing: "Experience details",
    sightseeingGenreLabel: "Experience types",
    sightseeingDurationLabel: "Duration",
    sightseeingMeetingPlaceLabel: "Meeting point",
    sightseeingPickupLabel: "Pickup",
    sightseeingMinAgeLabel: "Minimum age",
    sightseeingMinAgeValue: "Ages {N} and up",
    sightseeingWeatherLabel: "Weather cancellations",
    headingNightlife: "Nightlife details",
    nightlifeTypeLabel: "Type",
    nightlifeChargeLabel: "Cover charge guide",
    nightlifeKaraokeLabel: "Karaoke",
    nightlifeLiveLabel: "Live music",
    nightlifeLateNightLabel: "Late-night hours",
    nightlifeLateNightValue: "Until {N}",
    headingBeauty: "Salon details",
    beautyGenreLabel: "Services",
    beautyDurationLabel: "Treatment time guide",
    beautyNominationLabel: "Requesting a specific staff member",
    headingLessons: "Lessons & plans",
    headingFitness: "Coaching details",
    fitnessGenreLabel: "Coaching areas",
    fitnessTrialLabel: "Trial session",
    fitnessFormatLabel: "Format",
    fitnessVisitingLabel: "Visiting sessions",
    fitnessAudienceLabel: "Who it's for",
    headingPetPlans: "Prices & plans",
    headingPet: "Pet service details",
    petGenreLabel: "Services",
    petAnimalLabel: "Animals accepted",
    petPickupLabel: "Pickup & drop-off",
    petLicenseLabel: "Animal handling business registration no.",
    headingPhotoPlans: "Photo plans",
    headingPhoto: "Photo details",
    photoGenreLabel: "Photo services",
    photoVisitingLabel: "On-location shoots",
    photoDeliveryLabel: "Delivery format",
    headingLessonCourses: "Lessons & courses",
    headingClassroom: "Class details",
    lessonGenreLabel: "Lesson types",
    lessonMonthlyFeeLabel: "Monthly fee guide",
    lessonAudienceLabel: "Ages",
    lessonTrialLabel: "Free trial",
    lessonFormatLabel: "Format",
    headingRentalFees: "Rental fees",
    headingRental: "Rental details",
    rentalGenreLabel: "What we rent",
    rentalSameDayLabel: "Same-day rental",
    rentalDeliveryLabel: "Delivery / pickup",
    rentalLicenseLabel: "License / registration no.",
    headingSpiritualMenu: "Reading menu",
    headingSpiritual: "About the readings",
    spiritualGenreLabel: "Services",
    spiritualFormatLabel: "How sessions are offered",
    headingOther: "Details",
    categoryReservation: {
      required: "Reservation required",
      recommended: "Reservation recommended",
      not_required: "No reservation needed"
    },
    sightseeingWeather: {
      weather_dependent: "May be cancelled due to weather",
      rain_or_shine: "Held rain or shine"
    },
    shoppingGenre: {
      souvenirs: "Souvenirs",
      local_food: "Local food & specialties",
      sweets: "Sweets & snacks",
      liquor: "Alcohol",
      apparel: "Apparel",
      accessories: "Accessories",
      general_goods: "General goods",
      cosmetics: "Cosmetics & beauty",
      crafts: "Crafts",
      sports_outdoor: "Sports & outdoors",
      books_music: "Books & music",
      other: "Other"
    },
    sightseeingGenre: {
      diving: "Diving",
      snorkeling: "Snorkeling",
      sup: "SUP (stand-up paddleboard)",
      kayak: "Kayaking & canoeing",
      fishing: "Fishing",
      cruise: "Cruises & sightseeing boats",
      whale_watching: "Whale watching",
      guided_tour: "Guided tours",
      cultural_experience: "Cultural experiences",
      nature_tour: "Nature & trekking",
      rental: "Rentals",
      other: "Other"
    },
    nightlifeType: {
      bar: "Bar",
      izakaya: "Izakaya",
      dining_bar: "Dining bar",
      music_bar: "Music bar",
      live_house: "Live music venue",
      club: "Club",
      pub: "Pub",
      other: "Other"
    },
    beautyGenre: {
      hair_salon: "Hair salon",
      barber: "Barbershop",
      esthetic: "Esthetic salon",
      massage: "Massage",
      seitai: "Seitai & acupuncture",
      nail: "Nails",
      eyelash: "Eyelashes & brows",
      spa: "Spa",
      other: "Other"
    },
    fitnessGenre: {
      strength_training: "Strength training",
      yoga: "Yoga",
      pilates: "Pilates",
      stretching: "Stretching",
      dance: "Dance",
      boxing: "Boxing",
      kickboxing: "Kickboxing",
      martial_arts: "Martial arts",
      sports_lesson: "Sports lessons",
      other: "Other"
    },
    fitnessAudience: {
      beginners: "Beginners",
      women: "Women",
      men: "Men",
      seniors: "Seniors",
      children: "Children",
      athletes: "Athletes"
    },
    fitnessFormat: {
      one_on_one: "One-on-one",
      group: "Group",
      both: "One-on-one and group"
    },
    petGenre: {
      trimming: "Grooming",
      pet_hotel: "Pet hotel",
      day_care: "Day care",
      pet_sitting: "Pet sitting",
      training: "Training lessons",
      pickup: "Pickup & drop-off",
      other: "Other"
    },
    petAnimal: {
      dog: "Dogs",
      cat: "Cats",
      small_animals: "Small animals",
      birds: "Birds",
      other: "Other"
    },
    photoGenre: {
      family: "Family photos",
      wedding: "Weddings",
      ceremony: "Coming-of-age & Shichi-Go-San",
      product_store: "Product & store photos",
      event: "Event photography",
      id_photo: "ID photos",
      other: "Other"
    },
    photoDelivery: {
      data: "Digital data",
      print: "Prints",
      both: "Data and prints"
    },
    lessonGenre: {
      music: "Piano & music",
      language: "English & languages",
      calligraphy: "Calligraphy",
      abacus: "Abacus",
      cooking: "Cooking",
      cram_school: "Tutoring school",
      programming: "Programming",
      other: "Other"
    },
    lessonAudience: {
      children: "Children",
      adults: "Adults",
      seniors: "Seniors",
      beginners: "Beginners"
    },
    lessonFormat: {
      one_on_one: "One-on-one",
      group: "Group",
      both: "One-on-one and group"
    },
    rentalGenre: {
      car: "Rental cars",
      bike_bicycle: "Motorbikes & bicycles",
      costume_kimono: "Costumes & kimono",
      camping_gear: "Camping gear",
      rental_space: "Rental spaces",
      other: "Other"
    },
    spiritualGenre: {
      tarot: "Tarot",
      intuitive_tarot: "Intuitive tarot",
      oracle_card: "Oracle cards",
      lenormand: "Lenormand cards",
      angel_card: "Angel cards",
      geomancy: "Geomancy",
      rune: "Rune reading",
      dowsing: "Dowsing (pendulum)",
      iching: "I Ching",
      qimen: "Qimen Dunjia",
      liuren: "Liuren",
      dream: "Dream interpretation",
      four_pillars: "Four Pillars of Destiny",
      sanmeigaku: "Sanmeigaku",
      western_astrology: "Western astrology (horoscope)",
      vedic_astrology: "Vedic astrology (Jyotish)",
      ziwei: "Zi Wei Dou Shu",
      nine_star: "Nine Star Ki",
      six_star: "Six-Star astrology",
      shukuyo: "Shukuyo astrology",
      numerology: "Numerology",
      maya_calendar: "Maya calendar (Tzolk'in)",
      animal_fortune: "Animal fortune-telling",
      blood_type_birthday: "Blood type & birthday fortune",
      name_fortune: "Name fortune-telling",
      direction_fortune: "Lucky directions",
      palmistry: "Palmistry",
      physiognomy: "Face reading",
      body_reading: "Bone & body reading",
      feng_shui: "Feng shui (home layout)",
      seal_reading: "Seal (hanko) reading",
      handwriting: "Handwriting analysis",
      voice_reading: "Voice & speech reading",
      clairvoyance: "Clairvoyance / spiritual insight",
      remote_viewing: "Remote viewing",
      clairaudience: "Clairaudience",
      channeling: "Channeling",
      guardian_spirit: "Guardian spirit messages",
      higher_self: "Higher self",
      past_life: "Past-life reading",
      soul_mission: "Future life & soul mission",
      aura_reading: "Aura reading",
      psychic_reading: "Psychic reading",
      akashic: "Akashic records",
      ancestor_message: "Ancestor messages",
      mediumship: "Mediumship (connecting with the deceased)",
      animal_communication: "Animal communication",
      space_clearing: "Space clearing",
      spirit_cleansing: "Spirit cleansing",
      prayer_ritual: "Prayers & purification rituals",
      love_prayer: "Love & relationship prayers",
      power_stone: "Power stone selection & cleansing",
      amulet: "Amulets & talismans",
      yuta: "Yuta (Okinawan spiritual medium)",
      noro: "Noro (Okinawan priestess)",
      misa: "Misa (Okinawan spirit mediumship)",
      ancestor_worship: "Ancestor worship & household prayers",
      traditional_ritual: "Traditional rituals",
      shamanism: "Shamanism",
      reiki: "Reiki healing",
      remote_healing: "Remote healing",
      chakra: "Chakra healing & balancing",
      aura_healing: "Aura & energy healing",
      crystal_healing: "Crystal healing",
      angel_healing: "Angel healing",
      theta_healing: "ThetaHealing",
      access_bars: "Access Bars",
      emotion_code: "Emotion Code / Body Code",
      pranic_healing: "Pranic healing",
      quantum_touch: "Quantum-Touch",
      qigong_healing: "Qigong healing",
      sound_healing: "Sound healing (singing bowls etc.)",
      aroma_healing: "Aroma healing",
      flower_essence: "Flower essences",
      color_therapy: "Color healing & therapy",
      hypnotherapy: "Hypnotherapy",
      past_life_therapy: "Past-life regression",
      inner_child: "Age regression & inner child work",
      subconscious: "Subconscious reprogramming",
      nlp: "NLP",
      eft: "Tapping (EFT)",
      meditation: "Meditation & mindfulness guidance",
      breathing: "Breathing & relaxation guidance",
      self_hypnosis: "Self-hypnosis guidance",
      spiritual_counseling: "Spiritual counseling",
      relationship_counseling: "Love & relationship counseling",
      life_counseling: "Life & career counseling",
      psychological_counseling: "Psychological counseling",
      coaching: "Coaching (life & work)",
      listening: "Listening & conversation support",
      fortune_lesson: "Fortune-telling courses",
      tarot_lesson: "Tarot courses",
      astrology_lesson: "Astrology courses",
      reiki_attunement: "Reiki attunement",
      healing_lesson: "Healing courses",
      meditation_workshop: "Meditation sessions & workshops",
      certification_lesson: "Certification courses",
      other: "Other"
    },
    spiritualFormat: {
      in_person: "In person (shop / salon)",
      visiting_event: "In person (visiting / events)",
      phone: "Phone readings",
      online: "Online (Zoom etc.)",
      line_chat: "LINE / chat readings",
      email_report: "Email / written reports",
      remote_healing: "Remote healing"
    },
    headingLinks: "Links",
    headingContact: "Phone, booking & social media",
    headingLanguages: "Languages spoken",
    headingInfo: "Shop information",
    phone: "Phone number",
    reservation: "Reservation page",
    website: "Official website",
    openMap: "View on map",
    openMachinau: "See what's happening nearby on Machinau",
    hoursNotice: "Hours and details may change. Please check with the shop before you go.",
    ownerNotice: "The information on this page is registered and managed by the shop or facility.",
    forOwners: "For shops and facilities",
    terms: "Terms of Use",
    privacy: "Privacy Policy",
    notFoundTitle: "This page isn't available",
    notFoundBody: "The page isn't public or the listing has ended. Please also check that the URL is correct.",
    unavailableTitle: "This page can't be shown right now",
    unavailableBody: "Please try again later.",
    backToTop: "Go to the Machinau top page",
    quickNav: "Actions for this shop",
    actionMap: "Map",
    actionCall: "Call",
    actionReserve: "Book",
    actionShop: "Buy online",
    shopExternal: "Buy online (external site)",
    paymentBuy: "Buy",
    paymentPriceTaxIncluded: "¥{PRICE} (tax included)",
    paymentShipping: "Shipping ¥{SHIPPING}",
    paymentShippingIncluded: "Shipping included",
    paymentLegalLink: "Legal notice (Specified Commercial Transactions Act)",
    paymentLegalHeading: "Legal notice (Specified Commercial Transactions Act)",
    paymentLegalSeller: "Seller",
    paymentLegalAddress: "Address",
    paymentLegalPhone: "Phone",
    paymentLegalEmail: "Email",
    paymentLegalReturn: "Returns",
    paymentLegalLeadTime: "Shipping time",
    paymentLegalOnRequest: "Provided without delay upon request. Please email us to request disclosure.",
    paymentSellerNote: "The seller is the owner of this shop. Machinau is not the seller.",
    actionShare: "Share",
    today: "Today",
    todayHours: "Today's hours",
    statusWithinUntilToday: "Within opening hours (until {TIME} today)",
    statusWithinUntil: "Within opening hours (until {TIME})",
    statusBefore: "Opens today at {TIME} (registered hours)",
    statusNext: "Next opens at {TIME} (registered hours)",
    statusEnded: "Today's opening hours have ended (registered hours)",
    statusClosedDay: "Closed today (regular holiday).",
    statusSpecialClosed: "Temporarily closed today (notice from the shop)",
    specialClosedShort: "Temporarily closed",
    statusSpecialHours: "Special opening hours today",
    statusNotice: "Based on the registered opening hours. Please check with the shop for temporary closures.",
    freshnessWithinHour: "Updated by the shop within the last hour",
    freshnessHours: "Updated by the shop {N} hr ago",
    freshnessDay: "Updated by the shop 1 day ago",
    freshnessDays: "Updated by the shop {N} days ago",
    headingPhotos: "Photos",
    headingImadake: "Just for Now",
    imadakePr: "PR · From the shop",
    imadakeReadMore: "See more",
    imadakeAutoTranslated: "Automatically translated",
    imadakeOriginalNote: "Shown as written by the shop",
    imadakeExpiresHours: "{HOURS}h left",
    imadakeExpiresMinutes: "{MINUTES} min left",
    imadakeAvailableUntil: "Until {TIME}",
    imadakeLiveQuantity: "{COUNT} left",
    imadakeLive: {
      stock: { available: "In stock", few: "Almost gone", sold_out: "Sold out" },
      seats: { available: "Seats available", few: "Few seats left", full: "Full" },
      tickets: { available: "Tickets available", few: "Few tickets left", sold_out: "Tickets sold out" }
    },
    headingShare: "Share this page",
    shareNote: "This is the page's URL. You can share it on LINE, social media or as a QR code.",
    shareLine: "Send on LINE",
    shareX: "Post on X",
    shareNative: "Share",
    shareThreads: "Post on Threads",
    shareCopied: "Copied",
    siteName: "Machinau",
    shareQrCaption: "Scan the QR code to open this page",
    photoAlt: "Photo {N} of {NAME}",
    menuPhotoAlt: "Photo of {NAME}",
    allergensHeading: "Contains (allergens)",
    allergen: { shrimp: "Shrimp", crab: "Crab", walnut: "Walnut", wheat: "Wheat", buckwheat: "Buckwheat", egg: "Egg", milk: "Milk", peanut: "Peanut" },
    menuAllergyNote: "Only some ingredients are listed. Please ask the shop for details.",
    // C案と同じ案内(TOP の shop_address_in_japanese_label と同じ文言)。住所は日本語のまま。
    addressNote: "Address (in Japanese)",
    // G案の保存済みの自動翻訳を出した時だけ添える。
    translatedNote: "Automatically translated from Japanese."
  },
  "zh-TW": {
    category: {
      gourmet: "美食",
      cafe_sweets: "咖啡・甜點",
      shopping: "購物",
      handmade: "手作・工房",
      sightseeing_experience: "觀光・體驗",
      nightlife: "夜生活景點",
      beauty_relaxation: "美容・放鬆",
      fitness: "健身・運動指導",
      pet_service: "寵物服務",
      photo: "攝影・拍攝",
      lessons: "才藝・教室",
      rental: "租借",
      spiritual: "占卜・療癒",
      lodging: "住宿",
      other: "其他"
    },
    day: {
      mon: "星期一",
      tue: "星期二",
      wed: "星期三",
      thu: "星期四",
      fri: "星期五",
      sat: "星期六",
      sun: "星期日"
    },
    closed: "公休日",
    allday: "24 小時",
    payment: {
      cash: "現金",
      card: "信用卡",
      qr: "QR 碼付款"
    },
    feature: {
      parking: "有停車場",
      free_wifi: "免費 Wi-Fi",
      power_outlets: "有電源插座",
      wheelchair_accessible: "輪椅友善",
      kid_friendly: "歡迎兒童同行",
      pet_friendly: "可攜帶寵物",
      dine_in: "店內用餐",
      takeout: "外帶",
      delivery: "配送・外送",
      store_pickup: "店面取貨",
      tax_free: "提供免稅",
      parking_free: "免費停車場",
      parking_paid: "付費停車場",
      barrier_free: "無障礙友善",
      no_smoking: "禁菸",
      smoking: "可吸菸",
      table_seats: "桌席",
      counter_seats: "吧檯座位",
      terrace_seats: "露台座位",
      tatami_seats: "榻榻米座位",
      private_room: "包廂",
      kids_menu: "兒童菜單",
      baby_chair: "嬰兒椅",
      diaper_changing: "尿布更換空間",
      reservations_ok: "可預約",
      private_rental: "可包場",
      english_menu: "英文菜單",
      allergy_friendly: "提供過敏資訊",
      shared_kitchen: "共用廚房",
      laundry: "有洗衣機",
      shared_bath: "共用淋浴・浴室",
      meals_available: "有供餐",
      shuttle_service: "有接送",
      long_stay: "可長期住宿",
      women_only: "有女性專用",
      rain_ok: "雨天也能玩",
      solo_friendly: "一個人也自在"
    },
    social: {
      instagram: "Instagram",
      x: "X",
      facebook: "Facebook",
      tiktok: "TikTok",
      youtube: "YouTube",
      threads: "Threads",
      line: "LINE",
      other: "其他社群媒體"
    },
    linkType: {
      instagram: "Instagram",
      website: "官方網站",
      reservation: "預約頁面",
      x: "X",
      facebook: "Facebook",
      tiktok: "TikTok",
      youtube: "YouTube",
      line: "LINE",
      other: "其他連結"
    },
    headingAbout: "店家・設施介紹",
    headingLocation: "位置",
    headingActivityArea: "主要活動地區",
    headingHours: "營業時間",
    headingPayment: "付款方式",
    headingFeatures: "設施・服務",
    headingBusinessForm: "型態",
    businessForm: {
      mobile_vendor: "餐車・移動販售",
      event_booth: "活動擺攤",
      visiting_service: "到府服務",
      street_spot: "街頭表演・路邊出攤"
    },
    businessFormLocationNote: "出攤・活動地點會依日期變動。請在『今日限定貼文』確認今天的地點。",
    businessFormVisitingNote: "這是到府・外派型服務，沒有店面營業。",
    headingStory: "特色與故事",
    headingMenu: "菜單・商品",
    headingRooms: "房型・方案",
    headingLodging: "住宿資訊",
    lodgingTypeLabel: "類型",
    lodgingType: {
      dormitory: "多床位宿舍",
      hotel_ryokan: "飯店・旅館",
      minpaku: "民泊",
      whole_house: "整棟出租（古民家等）",
      guesthouse: "旅宿",
      room_share: "合租",
      condominium: "公寓",
      cottage: "小木屋",
      container_house: "貨櫃屋",
      other: "其他"
    },
    lodgingPriceLabel: "住宿費用（參考）",
    lodgingPriceValue: "每晚 {N} 日圓起",
    lodgingCheckInLabel: "入住",
    lodgingCheckOutLabel: "退房",
    lodgingCapacityLabel: "可住人數",
    lodgingCapacityValue: "最多{N}人",
    lodgingLicenseLabel: "許可・申報編號",
    headingWorks: "作品",
    headingHandmade: "工房資訊",
    handmadeGenreLabel: "作品類型",
    handmadeGenre: {
      pottery: "陶器",
      dyeing_weaving: "染織",
      glass: "玻璃",
      woodwork: "木工",
      leather: "皮革",
      accessory: "飾品",
      shell_seaglass: "貝殼・珊瑚・海玻璃",
      basketry: "編織",
      paper: "紙藝",
      metalwork: "金工",
      other: "其他"
    },
    handmadePriceLabel: "作品價格參考",
    handmadePriceValue: "{N} 日圓起",
    handmadeWorkshopLabel: "體驗・工作坊",
    handmadeAvailable: "有",
    handmadeUnavailable: "無",
    handmadeWorkshopPriceValue: "每人 {N} 日圓起",
    handmadeWorkshopDurationValue: "約 {N} 分鐘",
    handmadeReservation: {
      required: "需要預約",
      recommended: "建議預約",
      not_required: "無需預約"
    },
    handmadeCustomOrderLabel: "訂製",
    handmadeNameEngravingLabel: "刻名",
    handmadeCustomOrderAvailable: "可接受訂製",
    handmadeCustomOrderUnavailable: "不接受訂製",
    handmadeShippingLabel: "寄送至縣外",
    handmadeOverseasShippingLabel: "寄送至海外",
    handmadeShippingAvailable: "可寄送",
    handmadeShippingUnavailable: "無法寄送",
    headingExperiencePlans: "體驗方案",
    categoryBudgetLabel: "預算參考",
    categoryPriceLabel: "價格參考",
    categoryFeeLabel: "費用參考",
    categoryPriceValue: "{N} 日圓起",
    categoryPricePerPersonValue: "每人 {N} 日圓起",
    categoryDurationMinutesValue: "約 {N} 分鐘",
    categoryDurationHoursValue: "約 {N} 小時",
    categoryDurationHoursMinutesValue: "約 {H} 小時 {M} 分鐘",
    categoryAvailable: "有",
    categoryUnavailable: "無",
    categoryCan: "可提供",
    categoryCannot: "無法提供",
    categoryReservationLabel: "預約",
    categoryReservationAvailable: "可預約",
    categoryReservationUnavailable: "不接受預約",
    categoryShippingAvailable: "可寄送",
    categoryShippingUnavailable: "無法寄送",
    headingGourmet: "用餐資訊",
    headingCafe: "咖啡廳資訊",
    cafeLongStayLabel: "久坐・工作",
    cafeLongStayAvailable: "可久坐",
    cafeLongStayUnavailable: "不適合久坐",
    headingShopping: "購物資訊",
    shoppingGenreLabel: "販售類型",
    shoppingShippingLabel: "寄送至縣外",
    shoppingOverseasShippingLabel: "寄送至海外",
    shoppingGiftWrappingLabel: "禮品包裝",
    headingSightseeing: "體驗資訊",
    sightseeingGenreLabel: "體驗類型",
    sightseeingDurationLabel: "所需時間",
    sightseeingMeetingPlaceLabel: "集合地點",
    sightseeingPickupLabel: "接送",
    sightseeingMinAgeLabel: "參加年齡",
    sightseeingMinAgeValue: "{N} 歲以上",
    sightseeingWeatherLabel: "天候取消",
    headingNightlife: "夜生活資訊",
    nightlifeTypeLabel: "類型",
    nightlifeChargeLabel: "入場費參考",
    nightlifeKaraokeLabel: "卡拉OK",
    nightlifeLiveLabel: "現場演出",
    nightlifeLateNightLabel: "深夜營業",
    nightlifeLateNightValue: "至 {N}",
    headingBeauty: "美容資訊",
    beautyGenreLabel: "服務項目",
    beautyDurationLabel: "療程時間參考",
    beautyNominationLabel: "指定服務人員",
    headingLessons: "課程・方案",
    headingFitness: "指導資訊",
    fitnessGenreLabel: "指導項目",
    fitnessTrialLabel: "初次體驗",
    fitnessFormatLabel: "指導形式",
    fitnessVisitingLabel: "到府指導",
    fitnessAudienceLabel: "適合對象",
    headingPetPlans: "費用・方案",
    headingPet: "寵物服務資訊",
    petGenreLabel: "服務內容",
    petAnimalLabel: "接受的動物",
    petPickupLabel: "接送",
    petLicenseLabel: "動物取扱業登記編號",
    headingPhotoPlans: "拍攝方案",
    headingPhoto: "拍攝資訊",
    photoGenreLabel: "拍攝項目",
    photoVisitingLabel: "到府拍攝",
    photoDeliveryLabel: "交付形式",
    headingLessonCourses: "課程",
    headingClassroom: "教室資訊",
    lessonGenreLabel: "課程項目",
    lessonMonthlyFeeLabel: "月費參考",
    lessonAudienceLabel: "適合年齡",
    lessonTrialLabel: "免費體驗",
    lessonFormatLabel: "指導形式",
    headingRentalFees: "租借費用",
    headingRental: "租借資訊",
    rentalGenreLabel: "租借項目",
    rentalSameDayLabel: "當日租借",
    rentalDeliveryLabel: "配送・接送",
    rentalLicenseLabel: "許可・登錄編號",
    headingSpiritualMenu: "鑑定菜單",
    headingSpiritual: "鑑定資訊",
    spiritualGenreLabel: "項目",
    spiritualFormatLabel: "進行方式",
    headingOther: "資訊",
    categoryReservation: {
      required: "需要預約",
      recommended: "建議預約",
      not_required: "無需預約"
    },
    sightseeingWeather: {
      weather_dependent: "可能因天候取消",
      rain_or_shine: "雨天照常舉行"
    },
    shoppingGenre: {
      souvenirs: "伴手禮",
      local_food: "食品・特產",
      sweets: "點心・甜點",
      liquor: "酒類",
      apparel: "服飾",
      accessories: "飾品",
      general_goods: "雜貨",
      cosmetics: "美妝保養",
      crafts: "工藝品",
      sports_outdoor: "運動・戶外",
      books_music: "書籍・音樂",
      other: "其他"
    },
    sightseeingGenre: {
      diving: "潛水",
      snorkeling: "浮潛",
      sup: "立式划槳（SUP）",
      kayak: "獨木舟・划艇",
      fishing: "釣魚",
      cruise: "遊船",
      whale_watching: "賞鯨",
      guided_tour: "導覽行程",
      cultural_experience: "文化體驗",
      nature_tour: "自然・健行",
      rental: "租賃",
      other: "其他"
    },
    nightlifeType: {
      bar: "酒吧",
      izakaya: "居酒屋",
      dining_bar: "餐酒館",
      music_bar: "音樂酒吧",
      live_house: "Live House",
      club: "夜店",
      pub: "英式酒吧",
      other: "其他"
    },
    beautyGenre: {
      hair_salon: "美容院",
      barber: "理髮店",
      esthetic: "美容護膚",
      massage: "按摩",
      seitai: "整體・針灸",
      nail: "美甲",
      eyelash: "睫毛・眉毛",
      spa: "水療",
      other: "其他"
    },
    fitnessGenre: {
      strength_training: "肌力訓練",
      yoga: "瑜伽",
      pilates: "皮拉提斯",
      stretching: "伸展",
      dance: "舞蹈",
      boxing: "拳擊",
      kickboxing: "踢拳",
      martial_arts: "武道・格鬥技",
      sports_lesson: "運動教室",
      other: "其他"
    },
    fitnessAudience: {
      beginners: "初學者",
      women: "女性",
      men: "男性",
      seniors: "銀髮族",
      children: "兒童",
      athletes: "運動員"
    },
    fitnessFormat: {
      one_on_one: "一對一",
      group: "團體",
      both: "一對一與團體皆可"
    },
    petGenre: {
      trimming: "美容修剪",
      pet_hotel: "寵物旅館",
      day_care: "臨時寄養",
      pet_sitting: "寵物保姆",
      training: "訓練教室",
      pickup: "接送",
      other: "其他"
    },
    petAnimal: {
      dog: "狗",
      cat: "貓",
      small_animals: "小動物",
      birds: "鳥類",
      other: "其他"
    },
    photoGenre: {
      family: "家庭照",
      wedding: "婚禮",
      ceremony: "成人式・七五三",
      product_store: "商品・店家拍攝",
      event: "活動拍攝",
      id_photo: "證件照",
      other: "其他"
    },
    photoDelivery: {
      data: "數位檔案",
      print: "沖印照片",
      both: "檔案與沖印皆可"
    },
    lessonGenre: {
      music: "鋼琴・音樂",
      language: "英語・語言",
      calligraphy: "書法",
      abacus: "珠算",
      cooking: "料理",
      cram_school: "補習班",
      programming: "程式設計",
      other: "其他"
    },
    lessonAudience: {
      children: "兒童",
      adults: "成人",
      seniors: "銀髮族",
      beginners: "初學者"
    },
    lessonFormat: {
      one_on_one: "一對一",
      group: "團體",
      both: "一對一與團體皆可"
    },
    rentalGenre: {
      car: "租車",
      bike_bicycle: "機車・自行車",
      costume_kimono: "服裝・和服",
      camping_gear: "露營用品",
      rental_space: "租借空間",
      other: "其他"
    },
    spiritualGenre: {
      tarot: "塔羅牌",
      intuitive_tarot: "靈感塔羅",
      oracle_card: "神諭卡",
      lenormand: "雷諾曼卡",
      angel_card: "天使卡",
      geomancy: "地占術",
      rune: "盧恩占卜",
      dowsing: "探測術（靈擺）",
      iching: "易經占卜（周易・斷易）",
      qimen: "奇門遁甲",
      liuren: "六壬神課",
      dream: "夢境占卜・解夢",
      four_pillars: "四柱推命",
      sanmeigaku: "算命學",
      western_astrology: "西洋占星術（星盤）",
      vedic_astrology: "印度占星術（吠陀占星）",
      ziwei: "紫微斗數",
      nine_star: "九星氣學",
      six_star: "六星占術",
      shukuyo: "宿曜占星術",
      numerology: "生命靈數",
      maya_calendar: "馬雅曆（卓爾金曆）",
      animal_fortune: "動物占卜・個性心理學",
      blood_type_birthday: "血型・生日占卜",
      name_fortune: "姓名學",
      direction_fortune: "方位・吉方位（氣學・風水方位）",
      palmistry: "手相",
      physiognomy: "面相",
      body_reading: "骨相・體相",
      feng_shui: "風水（家相・格局）",
      seal_reading: "印相",
      handwriting: "筆跡分析",
      voice_reading: "聲音・說話方式分析",
      clairvoyance: "靈視・靈感",
      remote_viewing: "透視",
      clairaudience: "靈聽",
      channeling: "通靈傳訊",
      guardian_spirit: "守護靈・指導靈訊息",
      higher_self: "高我",
      past_life: "前世・過去世解讀",
      soul_mission: "來世・靈魂使命",
      aura_reading: "氣場解讀・診斷",
      psychic_reading: "靈能解讀",
      akashic: "阿卡西紀錄",
      ancestor_message: "祖先供養・訊息",
      mediumship: "與逝者對話（靈媒）",
      animal_communication: "寵物溝通",
      space_clearing: "土地・房屋淨化",
      spirit_cleansing: "除靈・淨靈",
      prayer_ritual: "祈禱・祈願・驅邪",
      love_prayer: "結緣・斬緣祈願",
      power_stone: "能量石挑選・淨化",
      amulet: "護身符・符咒・言靈",
      yuta: "尤塔（沖繩靈媒）",
      noro: "諾羅（祝女・神女）",
      misa: "米薩（口寄せ）",
      ancestor_worship: "祖先供養・家宅祭拜",
      traditional_ritual: "神事・祭拜（地方傳統）",
      shamanism: "薩滿",
      reiki: "靈氣療癒",
      remote_healing: "遠距療癒",
      chakra: "脈輪療癒・調整",
      aura_healing: "氣場療癒・波動調整",
      crystal_healing: "水晶療癒",
      angel_healing: "天使療癒",
      theta_healing: "希塔療癒",
      access_bars: "Access Bars",
      emotion_code: "情緒密碼／身體密碼",
      pranic_healing: "普拉尼克療癒",
      quantum_touch: "量子觸療",
      qigong_healing: "氣功療癒",
      sound_healing: "聲音療癒（頌缽等）",
      aroma_healing: "芳香療癒",
      flower_essence: "花精",
      color_therapy: "色彩療癒",
      hypnotherapy: "催眠療法",
      past_life_therapy: "前世回溯催眠",
      inner_child: "年齡回溯・內在小孩",
      subconscious: "潛意識改寫",
      nlp: "神經語言程式學",
      eft: "敲擊療法（EFT）",
      meditation: "冥想・正念指導",
      breathing: "呼吸法・放鬆指導",
      self_hypnosis: "自我催眠指導",
      spiritual_counseling: "靈性諮詢",
      relationship_counseling: "戀愛・人際關係諮詢",
      life_counseling: "人生・進路諮詢",
      psychological_counseling: "心理諮詢",
      coaching: "教練（人生・工作）",
      listening: "傾聽・陪聊",
      fortune_lesson: "占卜講座・占卜師培訓",
      tarot_lesson: "塔羅講座",
      astrology_lesson: "占星講座",
      reiki_attunement: "靈氣傳授・點化",
      healing_lesson: "療癒講座",
      meditation_workshop: "冥想會・工作坊",
      certification_lesson: "資格取得講座",
      other: "其他"
    },
    spiritualFormat: {
      in_person: "面對面（店面・沙龍）",
      visiting_event: "面對面（到府・活動擺攤）",
      phone: "電話占卜",
      online: "線上（Zoom等）",
      line_chat: "LINE・聊天占卜",
      email_report: "郵件・鑑定書（PDF・書面）",
      remote_healing: "遠距療癒"
    },
    headingLinks: "連結",
    headingContact: "電話・預約・社群媒體",
    headingLanguages: "支援語言",
    headingInfo: "店家資訊",
    phone: "電話號碼",
    reservation: "預約頁面",
    website: "官方網站",
    openMap: "在地圖上查看",
    openMachinau: "在 Machinau 查看附近的現況",
    hoursNotice: "營業時間與內容可能有所變更。前往之前，請先向店家確認。",
    ownerNotice: "本頁面的資訊由店家自行註冊與管理。",
    forOwners: "店家專區",
    terms: "使用條款",
    privacy: "隱私權政策",
    notFoundTitle: "無法顯示此店家頁面",
    notFoundBody: "頁面尚未公開，或刊登已結束。也請確認網址是否正確。",
    unavailableTitle: "目前無法顯示",
    unavailableBody: "請稍後再試一次。",
    backToTop: "回到 Machinau 首頁",
    quickNav: "店家快速操作",
    actionMap: "地圖",
    actionCall: "電話",
    actionReserve: "預約",
    actionShop: "前往購買",
    shopExternal: "前往購買（外部網站）",
    paymentBuy: "購買",
    paymentPriceTaxIncluded: "含稅 {PRICE} 日圓",
    paymentShipping: "運費 {SHIPPING} 日圓",
    paymentShippingIncluded: "免運費",
    paymentLegalLink: "依特定商取引法之標示",
    paymentLegalHeading: "依特定商取引法之標示",
    paymentLegalSeller: "販售者",
    paymentLegalAddress: "地址",
    paymentLegalPhone: "電話號碼",
    paymentLegalEmail: "電子郵件",
    paymentLegalReturn: "退貨條件",
    paymentLegalLeadTime: "出貨期限",
    paymentLegalOnRequest: "如有請求，將立即提供。請以電子郵件聯絡我們申請揭露。",
    paymentSellerNote: "商品的販售者是本店店主。Machinau 不是販售者。",
    actionShare: "分享",
    today: "今天",
    todayHours: "今天的營業時間",
    statusWithinUntilToday: "營業時間內（今天到 {TIME}）",
    statusWithinUntil: "營業時間內（到 {TIME}）",
    statusBefore: "今天 {TIME} 開始營業（登記的營業時間）",
    statusNext: "下一時段 {TIME} 開始營業（登記的營業時間）",
    statusEnded: "今天的營業時間已結束（登記的營業時間）",
    statusClosedDay: "今天是公休日。",
    statusSpecialClosed: "今天臨時公休（店家通知）",
    specialClosedShort: "臨時公休",
    statusSpecialHours: "今天為臨時營業時間",
    statusNotice: "此為依登記營業時間顯示。臨時公休等請向店家確認。",
    freshnessWithinHour: "店家於 1 小時內更新",
    freshnessHours: "店家於 {N} 小時前更新",
    freshnessDay: "店家於 1 天前更新",
    freshnessDays: "店家於 {N} 天前更新",
    headingPhotos: "照片",
    headingImadake: "今日限定貼文",
    imadakePr: "PR・店家的貼文",
    imadakeReadMore: "查看更多",
    imadakeAutoTranslated: "自動翻譯",
    imadakeOriginalNote: "以店家撰寫的原文顯示",
    imadakeExpiresHours: "還剩{HOURS}小時",
    imadakeExpiresMinutes: "還剩{MINUTES}分鐘",
    imadakeAvailableUntil: "至{TIME}",
    imadakeLiveQuantity: "剩餘{COUNT}",
    imadakeLive: {
      stock: { available: "有庫存", few: "數量所剩不多", sold_out: "售完" },
      seats: { available: "有空位", few: "空位所剩不多", full: "客滿" },
      tickets: { available: "有票券", few: "票券所剩不多", sold_out: "票券售完" }
    },
    headingShare: "分享這個頁面",
    shareNote: "這是本頁面的網址。可以用 LINE、社群媒體或 QR 碼分享。",
    shareLine: "用 LINE 傳送",
    shareX: "在 X 發文",
    shareNative: "分享",
    shareThreads: "在 Threads 發文",
    shareCopied: "已複製",
    siteName: "Machinau",
    shareQrCaption: "掃描 QR 碼即可開啟此頁面",
    photoAlt: "{NAME}的照片{N}",
    menuPhotoAlt: "{NAME}的照片",
    allergensHeading: "含有原料（過敏原）",
    allergen: { shrimp: "蝦", crab: "蟹", walnut: "核桃", wheat: "小麥", buckwheat: "蕎麥", egg: "雞蛋", milk: "牛奶", peanut: "花生" },
    menuAllergyNote: "僅標示部分原料，詳情請向店家確認。",
    addressNote: "地址（以日文標示）",
    translatedNote: "本內容由日文自動翻譯。"
  },
  ko: {
    category: {
      gourmet: "맛집",
      cafe_sweets: "카페·디저트",
      shopping: "쇼핑",
      handmade: "핸드메이드·공방",
      sightseeing_experience: "관광·체험",
      nightlife: "나이트 스폿",
      beauty_relaxation: "뷰티·릴랙세이션",
      fitness: "피트니스·운동 지도",
      pet_service: "펫 서비스",
      photo: "사진·촬영",
      lessons: "레슨·교실",
      rental: "렌털",
      spiritual: "점술·힐링",
      lodging: "숙박",
      other: "기타"
    },
    day: {
      mon: "월요일",
      tue: "화요일",
      wed: "수요일",
      thu: "목요일",
      fri: "금요일",
      sat: "토요일",
      sun: "일요일"
    },
    closed: "정기 휴무",
    allday: "24시간 영업",
    payment: {
      cash: "현금",
      card: "신용카드",
      qr: "QR 코드 결제"
    },
    feature: {
      parking: "주차장 있음",
      free_wifi: "무료 Wi-Fi",
      power_outlets: "전원 콘센트 있음",
      wheelchair_accessible: "휠체어 이용 가능",
      kid_friendly: "아이 동반 환영",
      pet_friendly: "반려동물 동반 가능",
      dine_in: "매장 내 식사",
      takeout: "테이크아웃",
      delivery: "배달·딜리버리",
      store_pickup: "매장 픽업",
      tax_free: "면세 가능",
      parking_free: "무료 주차장",
      parking_paid: "유료 주차장",
      barrier_free: "배리어 프리",
      no_smoking: "금연",
      smoking: "흡연 가능",
      table_seats: "테이블석",
      counter_seats: "카운터석",
      terrace_seats: "테라스석",
      tatami_seats: "다다미석",
      private_room: "개인실",
      kids_menu: "키즈 메뉴",
      baby_chair: "아기 의자",
      diaper_changing: "기저귀 교환 공간",
      reservations_ok: "예약 가능",
      private_rental: "대관 가능",
      english_menu: "영어 메뉴",
      allergy_friendly: "알레르기 대응",
      shared_kitchen: "공용 주방",
      laundry: "세탁기 있음",
      shared_bath: "공용 샤워·욕실",
      meals_available: "식사 제공",
      shuttle_service: "셔틀 운행",
      long_stay: "장기 숙박 가능",
      women_only: "여성 전용 있음",
      rain_ok: "비 오는 날에도 즐길 수 있음",
      solo_friendly: "혼자서도 들어가기 쉬움"
    },
    social: {
      instagram: "Instagram",
      x: "X",
      facebook: "Facebook",
      tiktok: "TikTok",
      youtube: "YouTube",
      threads: "Threads",
      line: "LINE",
      other: "기타 SNS"
    },
    linkType: {
      instagram: "Instagram",
      website: "공식 사이트",
      reservation: "예약 페이지",
      x: "X",
      facebook: "Facebook",
      tiktok: "TikTok",
      youtube: "YouTube",
      line: "LINE",
      other: "기타 링크"
    },
    headingAbout: "가게·시설 소개",
    headingLocation: "위치",
    headingActivityArea: "주요 활동 지역",
    headingHours: "영업시간",
    headingPayment: "결제 방법",
    headingFeatures: "시설·서비스",
    headingBusinessForm: "형태",
    businessForm: {
      mobile_vendor: "푸드트럭·이동 판매",
      event_booth: "이벤트 출점",
      visiting_service: "출장·방문 서비스",
      street_spot: "거리 공연·노점"
    },
    businessFormLocationNote: "출점·활동 장소는 날마다 바뀝니다. 오늘의 장소는 '지금만' 게시물에서 확인해 주세요.",
    businessFormVisitingNote: "방문·출장형 서비스입니다. 매장 영업은 하지 않습니다.",
    headingStory: "고집·스토리",
    headingMenu: "메뉴·상품",
    headingRooms: "객실·플랜",
    headingLodging: "숙박 안내",
    lodgingTypeLabel: "시설 유형",
    lodgingType: {
      dormitory: "도미토리",
      hotel_ryokan: "호텔·료칸",
      minpaku: "민박",
      whole_house: "독채 대여(고민가 등)",
      guesthouse: "게스트하우스",
      room_share: "룸셰어",
      condominium: "콘도미니엄",
      cottage: "코티지",
      container_house: "컨테이너 하우스",
      other: "기타"
    },
    lodgingPriceLabel: "숙박 요금 안내",
    lodgingPriceValue: "1박 {N}엔~",
    lodgingCheckInLabel: "체크인",
    lodgingCheckOutLabel: "체크아웃",
    lodgingCapacityLabel: "정원",
    lodgingCapacityValue: "최대 {N}명",
    lodgingLicenseLabel: "허가·신고 번호",
    headingWorks: "작품",
    headingHandmade: "공방 안내",
    handmadeGenreLabel: "작품 장르",
    handmadeGenre: {
      pottery: "도자기·도예",
      dyeing_weaving: "염색·직조",
      glass: "유리",
      woodwork: "목공",
      leather: "가죽",
      accessory: "액세서리",
      shell_seaglass: "조개·산호·씨글라스",
      basketry: "바구니·뜨개질",
      paper: "종이",
      metalwork: "금속 공예",
      other: "기타"
    },
    handmadePriceLabel: "작품 가격 안내",
    handmadePriceValue: "{N}엔~",
    handmadeWorkshopLabel: "체험·워크숍",
    handmadeAvailable: "있음",
    handmadeUnavailable: "없음",
    handmadeWorkshopPriceValue: "1인 {N}엔~",
    handmadeWorkshopDurationValue: "약 {N}분",
    handmadeReservation: {
      required: "예약 필요",
      recommended: "예약 추천",
      not_required: "예약 불필요"
    },
    handmadeCustomOrderLabel: "맞춤 제작",
    handmadeNameEngravingLabel: "이름 각인",
    handmadeCustomOrderAvailable: "주문 받음",
    handmadeCustomOrderUnavailable: "주문 받지 않음",
    handmadeShippingLabel: "현 외 발송",
    handmadeOverseasShippingLabel: "해외 발송",
    handmadeShippingAvailable: "발송 가능",
    handmadeShippingUnavailable: "발송 불가",
    headingExperiencePlans: "체험 플랜",
    categoryBudgetLabel: "예산 안내",
    categoryPriceLabel: "가격 안내",
    categoryFeeLabel: "요금 안내",
    categoryPriceValue: "{N}엔~",
    categoryPricePerPersonValue: "1인 {N}엔~",
    categoryDurationMinutesValue: "약 {N}분",
    categoryDurationHoursValue: "약 {N}시간",
    categoryDurationHoursMinutesValue: "약 {H}시간 {M}분",
    categoryAvailable: "있음",
    categoryUnavailable: "없음",
    categoryCan: "가능",
    categoryCannot: "불가능",
    categoryReservationLabel: "예약",
    categoryReservationAvailable: "예약 가능",
    categoryReservationUnavailable: "예약 받지 않음",
    categoryShippingAvailable: "발송 가능",
    categoryShippingUnavailable: "발송 불가",
    headingGourmet: "식사 안내",
    headingCafe: "카페 안내",
    cafeLongStayLabel: "장시간 체류·작업",
    cafeLongStayAvailable: "오래 머물 수 있음",
    cafeLongStayUnavailable: "오래 머물 수 없음",
    headingShopping: "쇼핑 안내",
    shoppingGenreLabel: "취급 장르",
    shoppingShippingLabel: "현 외 발송",
    shoppingOverseasShippingLabel: "해외 발송",
    shoppingGiftWrappingLabel: "선물 포장",
    headingSightseeing: "체험 안내",
    sightseeingGenreLabel: "체험 장르",
    sightseeingDurationLabel: "소요 시간",
    sightseeingMeetingPlaceLabel: "집합 장소",
    sightseeingPickupLabel: "픽업",
    sightseeingMinAgeLabel: "참여 가능 연령",
    sightseeingMinAgeValue: "{N}세부터",
    sightseeingWeatherLabel: "날씨로 인한 취소",
    headingNightlife: "밤 가게 안내",
    nightlifeTypeLabel: "업태",
    nightlifeChargeLabel: "차지 안내",
    nightlifeKaraokeLabel: "가라오케",
    nightlifeLiveLabel: "라이브",
    nightlifeLateNightLabel: "심야 영업",
    nightlifeLateNightValue: "{N}까지",
    headingBeauty: "살롱 안내",
    beautyGenreLabel: "시술 장르",
    beautyDurationLabel: "시술 시간 안내",
    beautyNominationLabel: "담당자 지명",
    headingLessons: "레슨·플랜",
    headingFitness: "지도 안내",
    fitnessGenreLabel: "지도 장르",
    fitnessTrialLabel: "첫 체험",
    fitnessFormatLabel: "지도 형식",
    fitnessVisitingLabel: "출장 대응",
    fitnessAudienceLabel: "대상",
    headingPetPlans: "요금·플랜",
    headingPet: "펫 서비스 안내",
    petGenreLabel: "서비스 내용",
    petAnimalLabel: "대응 동물",
    petPickupLabel: "픽업",
    petLicenseLabel: "동물 취급업 등록 번호",
    headingPhotoPlans: "촬영 플랜",
    headingPhoto: "촬영 안내",
    photoGenreLabel: "촬영 장르",
    photoVisitingLabel: "출장 촬영",
    photoDeliveryLabel: "납품 형식",
    headingLessonCourses: "레슨·코스",
    headingClassroom: "교실 안내",
    lessonGenreLabel: "레슨 장르",
    lessonMonthlyFeeLabel: "월 수강료 안내",
    lessonAudienceLabel: "대상 연령",
    lessonTrialLabel: "무료 체험",
    lessonFormatLabel: "지도 형식",
    headingRentalFees: "렌털 요금",
    headingRental: "렌털 안내",
    rentalGenreLabel: "취급 장르",
    rentalSameDayLabel: "당일 대여",
    rentalDeliveryLabel: "배달·픽업",
    rentalLicenseLabel: "허가·등록 번호",
    headingSpiritualMenu: "상담 메뉴",
    headingSpiritual: "상담 안내",
    spiritualGenreLabel: "장르",
    spiritualFormatLabel: "대응 형식",
    headingOther: "안내",
    categoryReservation: {
      required: "예약 필요",
      recommended: "예약 추천",
      not_required: "예약 불필요"
    },
    sightseeingWeather: {
      weather_dependent: "날씨에 따라 취소될 수 있음",
      rain_or_shine: "비 와도 진행"
    },
    shoppingGenre: {
      souvenirs: "기념품",
      local_food: "식품·특산품",
      sweets: "과자·디저트",
      liquor: "술",
      apparel: "의류",
      accessories: "액세서리",
      general_goods: "잡화",
      cosmetics: "화장품·뷰티",
      crafts: "공예품",
      sports_outdoor: "스포츠·아웃도어",
      books_music: "책·음악",
      other: "기타"
    },
    sightseeingGenre: {
      diving: "다이빙",
      snorkeling: "스노클링",
      sup: "SUP",
      kayak: "카약·카누",
      fishing: "낚시",
      cruise: "크루즈·유람선",
      whale_watching: "고래 관찰",
      guided_tour: "가이드 투어",
      cultural_experience: "문화 체험",
      nature_tour: "자연·트레킹",
      rental: "렌털",
      other: "기타"
    },
    nightlifeType: {
      bar: "바",
      izakaya: "이자카야",
      dining_bar: "다이닝 바",
      music_bar: "뮤직 바",
      live_house: "라이브 하우스",
      club: "클럽",
      pub: "펍",
      other: "기타"
    },
    beautyGenre: {
      hair_salon: "미용실",
      barber: "이발소",
      esthetic: "에스테틱",
      massage: "마사지",
      seitai: "정체·침술",
      nail: "네일",
      eyelash: "속눈썹·눈썹",
      spa: "스파",
      other: "기타"
    },
    fitnessGenre: {
      strength_training: "근력 트레이닝",
      yoga: "요가",
      pilates: "필라테스",
      stretching: "스트레칭",
      dance: "댄스",
      boxing: "복싱",
      kickboxing: "킥복싱",
      martial_arts: "무도·격투기",
      sports_lesson: "스포츠 교실",
      other: "기타"
    },
    fitnessAudience: {
      beginners: "초보자",
      women: "여성",
      men: "남성",
      seniors: "시니어",
      children: "어린이",
      athletes: "선수"
    },
    fitnessFormat: {
      one_on_one: "1대1",
      group: "그룹",
      both: "1대1·그룹 모두"
    },
    petGenre: {
      trimming: "미용(트리밍)",
      pet_hotel: "펫호텔",
      day_care: "일시 맡기기",
      pet_sitting: "펫시터",
      training: "훈련 교실",
      pickup: "픽업·배웅",
      other: "기타"
    },
    petAnimal: {
      dog: "개",
      cat: "고양이",
      small_animals: "소동물",
      birds: "새",
      other: "기타"
    },
    photoGenre: {
      family: "가족사진",
      wedding: "웨딩",
      ceremony: "성인식·시치고산",
      product_store: "상품·매장 촬영",
      event: "행사 촬영",
      id_photo: "증명사진",
      other: "기타"
    },
    photoDelivery: {
      data: "데이터",
      print: "인쇄",
      both: "데이터·인쇄 모두"
    },
    lessonGenre: {
      music: "피아노·음악",
      language: "영어회화·외국어",
      calligraphy: "서예",
      abacus: "주산",
      cooking: "요리",
      cram_school: "학원",
      programming: "프로그래밍",
      other: "기타"
    },
    lessonAudience: {
      children: "어린이",
      adults: "성인",
      seniors: "시니어",
      beginners: "초보자"
    },
    lessonFormat: {
      one_on_one: "1대1",
      group: "그룹",
      both: "1대1·그룹 모두"
    },
    rentalGenre: {
      car: "렌터카",
      bike_bicycle: "오토바이·자전거",
      costume_kimono: "의상·기모노",
      camping_gear: "캠핑용품",
      rental_space: "렌탈 스페이스",
      other: "기타"
    },
    spiritualGenre: {
      tarot: "타로",
      intuitive_tarot: "영감 타로",
      oracle_card: "오라클 카드",
      lenormand: "르노르망 카드",
      angel_card: "엔젤 카드",
      geomancy: "지오맨시",
      rune: "룬 점술",
      dowsing: "다우징(펜듈럼)",
      iching: "역점(주역·단역)",
      qimen: "기문둔갑",
      liuren: "육임신과",
      dream: "꿈해몽·꿈 진단",
      four_pillars: "사주명리",
      sanmeigaku: "산명학",
      western_astrology: "서양 점성술(호로스코프)",
      vedic_astrology: "인도 점성술(조티시)",
      ziwei: "자미두수",
      nine_star: "구성기학",
      six_star: "육성점술",
      shukuyo: "숙요 점성술",
      numerology: "수비학",
      maya_calendar: "마야력(촐킨)",
      animal_fortune: "동물 점술·개성심리학",
      blood_type_birthday: "혈액형·생일 점술",
      name_fortune: "성명 판단",
      direction_fortune: "방위·길방위(기학·풍수 방위)",
      palmistry: "손금",
      physiognomy: "인상·얼굴상",
      body_reading: "골상·체상",
      feng_shui: "풍수(가상·평면도)",
      seal_reading: "인상(도장)",
      handwriting: "필적 진단",
      voice_reading: "목소리·말투 진단",
      clairvoyance: "영시·영감",
      remote_viewing: "투시",
      clairaudience: "영청(목소리를 듣기)",
      channeling: "채널링",
      guardian_spirit: "수호령·지도령 메시지",
      higher_self: "하이어 셀프",
      past_life: "전생·과거생 리딩",
      soul_mission: "내세·영혼의 사명",
      aura_reading: "오라 리딩·오라 진단",
      psychic_reading: "사이킥 리딩",
      akashic: "아카식 레코드",
      ancestor_message: "조상 공양·조상 메시지",
      mediumship: "고인과의 대화(미디엄)",
      animal_communication: "반려동물 마음 읽기(애니멀 커뮤니케이션)",
      space_clearing: "토지·집 정화(스페이스 클리어링)",
      spirit_cleansing: "제령·정령",
      prayer_ritual: "기도·기원·부정풀이",
      love_prayer: "인연 맺기·인연 끊기 기원",
      power_stone: "파워스톤 선택·정화",
      amulet: "부적·호부·언령",
      yuta: "유타(오키나와 영매·판단)",
      noro: "노로(축녀·신녀)",
      misa: "미사(입무·신불 내림)",
      ancestor_worship: "조상 공양·집터 기도",
      traditional_ritual: "신사·기도(지역 전통)",
      shamanism: "샤머니즘",
      reiki: "레이키 힐링",
      remote_healing: "원격 힐링",
      chakra: "차크라 힐링·조정",
      aura_healing: "오라 힐링·파동 조정",
      crystal_healing: "크리스탈 힐링",
      angel_healing: "엔젤 힐링",
      theta_healing: "세타 힐링",
      access_bars: "액세스 바즈",
      emotion_code: "이모션 코드／바디 코드",
      pranic_healing: "프라닉 힐링",
      quantum_touch: "퀀텀 터치",
      qigong_healing: "기공 힐링",
      sound_healing: "사운드 힐링(싱잉볼 등)",
      aroma_healing: "아로마 힐링",
      flower_essence: "플라워 에센스",
      color_therapy: "컬러 힐링·컬러 테라피",
      hypnotherapy: "히프노테라피(최면요법)",
      past_life_therapy: "전생 요법(과거생 퇴행 최면)",
      inner_child: "연령 퇴행·이너 차일드 워크",
      subconscious: "잠재의식 바꾸기",
      nlp: "NLP(신경언어 프로그래밍)",
      eft: "태핑(EFT)",
      meditation: "명상·마음챙김 지도",
      breathing: "호흡법·릴랙세이션 지도",
      self_hypnosis: "자기최면 지도",
      spiritual_counseling: "스피리추얼 상담",
      relationship_counseling: "연애 상담·인간관계 상담",
      life_counseling: "인생 상담·진로 상담",
      psychological_counseling: "심리 상담",
      coaching: "코칭(인생·일)",
      listening: "경청·이야기 상대",
      fortune_lesson: "점술 강좌·점술가 양성",
      tarot_lesson: "타로 강좌",
      astrology_lesson: "점성술 강좌",
      reiki_attunement: "레이키 전수·어튠먼트",
      healing_lesson: "힐링 강좌",
      meditation_workshop: "명상 모임·워크숍",
      certification_lesson: "자격 취득 강좌",
      other: "기타"
    },
    spiritualFormat: {
      in_person: "대면(매장·살롱)",
      visiting_event: "대면(출장·행사 출점)",
      phone: "전화 감정",
      online: "온라인(Zoom 등)",
      line_chat: "LINE·채팅 감정",
      email_report: "이메일·감정서(PDF·서면)",
      remote_healing: "원격 힐링"
    },
    headingLinks: "링크",
    headingContact: "전화·예약·SNS",
    headingLanguages: "대응 언어",
    headingInfo: "가게 정보",
    phone: "전화번호",
    reservation: "예약 페이지",
    website: "공식 사이트",
    openMap: "지도에서 보기",
    openMachinau: "Machinau에서 가까운 '지금' 보기",
    hoursNotice: "영업시간·내용은 바뀔 수 있습니다. 방문 전에 가게·시설에 확인해 주세요.",
    ownerNotice: "이 페이지의 정보는 가게·시설이 등록·관리하고 있습니다.",
    forOwners: "가게·시설 관계자분께",
    terms: "이용약관",
    privacy: "개인정보처리방침",
    notFoundTitle: "이 가게·시설 페이지는 표시할 수 없습니다",
    notFoundBody: "페이지가 공개되지 않았거나 게재가 종료되었습니다. URL이 올바른지도 확인해 주세요.",
    unavailableTitle: "지금은 표시할 수 없습니다",
    unavailableBody: "시간을 두고 다시 시도해 주세요.",
    backToTop: "Machinau 메인으로",
    quickNav: "이 가게 관련 작업",
    actionMap: "지도",
    actionCall: "전화",
    actionReserve: "예약",
    actionShop: "구매하기",
    shopExternal: "구매하기(외부 사이트)",
    paymentBuy: "구매하기",
    paymentPriceTaxIncluded: "세금 포함 {PRICE}엔",
    paymentShipping: "배송비 {SHIPPING}엔",
    paymentShippingIncluded: "배송비 포함",
    paymentLegalLink: "특정 상거래법에 따른 표기",
    paymentLegalHeading: "특정 상거래법에 따른 표기",
    paymentLegalSeller: "판매자",
    paymentLegalAddress: "주소",
    paymentLegalPhone: "전화번호",
    paymentLegalEmail: "이메일 주소",
    paymentLegalReturn: "반품 조건",
    paymentLegalLeadTime: "발송 기한",
    paymentLegalOnRequest: "요청이 있으면 지체 없이 제공합니다. 공개 요청은 이메일로 연락해 주세요.",
    paymentSellerNote: "상품 판매자는 이 가게의 점주입니다. Machinau는 판매자가 아닙니다.",
    actionShare: "공유",
    today: "오늘",
    todayHours: "오늘 영업시간",
    statusWithinUntilToday: "영업시간 내(오늘은 {TIME}까지)",
    statusWithinUntil: "영업시간 내({TIME}까지)",
    statusBefore: "오늘은 {TIME}부터 영업합니다(등록된 영업시간)",
    statusNext: "다음은 {TIME}부터 영업합니다(등록된 영업시간)",
    statusEnded: "오늘 영업시간은 종료되었습니다(등록된 영업시간)",
    statusClosedDay: "오늘은 정기 휴일입니다",
    statusSpecialClosed: "오늘은 임시 휴업입니다(점주 공지)",
    specialClosedShort: "임시 휴업",
    statusSpecialHours: "오늘은 임시 영업시간입니다",
    statusNotice: "등록된 영업시간 기준 표시입니다. 임시 휴업 등은 가게에 확인해 주세요",
    freshnessWithinHour: "1시간 이내에 점주가 업데이트",
    freshnessHours: "{N}시간 전에 점주가 업데이트",
    freshnessDay: "1일 전에 점주가 업데이트",
    freshnessDays: "{N}일 전에 점주가 업데이트",
    headingPhotos: "사진",
    headingImadake: "지금만 게시물",
    imadakePr: "PR·가게 게시물",
    imadakeReadMore: "계속 보기",
    imadakeAutoTranslated: "자동 번역",
    imadakeOriginalNote: "가게가 쓴 원문으로 표시하고 있습니다",
    imadakeExpiresHours: "게재까지 {HOURS}시간 남음",
    imadakeExpiresMinutes: "게재까지 {MINUTES}분 남음",
    imadakeAvailableUntil: "{TIME}까지",
    imadakeLiveQuantity: "남은 수량 {COUNT}",
    imadakeLive: {
      stock: {
        available: "재고 있음",
        few: "얼마 남지 않음",
        sold_out: "품절"
      },
      seats: {
        available: "빈자리 있음",
        few: "남은 자리 얼마 없음",
        full: "만석"
      },
      tickets: {
        available: "티켓 있음",
        few: "티켓 얼마 남지 않음",
        sold_out: "티켓 매진"
      }
    },
    headingShare: "이 페이지 공유",
    shareNote: "이 페이지의 URL입니다. LINE·SNS·QR코드로 공유할 수 있습니다.",
    shareLine: "LINE으로 보내기",
    shareX: "X에 포스트",
    shareNative: "공유하기",
    shareThreads: "Threads에 포스트",
    shareCopied: "복사했습니다",
    siteName: "Machinau",
    shareQrCaption: "QR코드를 읽으면 이 페이지가 열립니다",
    photoAlt: "{NAME} 사진 {N}",
    menuPhotoAlt: "{NAME} 사진",
    allergensHeading: "포함된 원재료(알레르기)",
    allergen: {
      shrimp: "새우",
      crab: "게",
      walnut: "호두",
      wheat: "밀",
      buckwheat: "메밀",
      egg: "달걀",
      milk: "우유",
      peanut: "땅콩"
    },
    menuAllergyNote: "원재료 일부를 표시하고 있습니다. 자세한 내용은 가게에 확인해 주세요.",
    addressNote: "주소(일본어)",
    translatedNote: "일본어에서 자동 번역되었습니다."
  }
};

function escapeStorePageHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function readText(value) {
  return typeof value === "string" ? value.trim() : "";
}

// 価格の表示整形：数字だけ（または数字の範囲）なら桁区切りと通貨記号を付ける。
// 「500円」「時価」のように文字が含まれる場合は、店主の入力をそのまま出す。
function formatStorePageMenuPrice(priceText, language) {
  const raw = readText(priceText);
  if (raw === "") {
    return "";
  }
  const normalized = raw
    .replace(/[０-９]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); })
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

export function isStorePageId(value) {
  return typeof value === "string" && STORE_PAGE_ID_PATTERN.test(value);
}

// 店舗の固定の公開 URL(店舗 ID だけから作る。店名・写真・紹介文は使わない)。
export function buildStorePageUrl(storeId) {
  return isStorePageId(storeId)
    ? STORE_PAGE_ORIGIN + STORE_PAGE_PATH_PREFIX + encodeURIComponent(storeId)
    : "";
}

function readStorePageLanguage(value) {
  const tag = String(value || "").toLowerCase();
  if (tag.indexOf("zh") === 0) return "zh-TW";
  if (tag.indexOf("ko") === 0) return "ko";
  if (tag.indexOf("en") === 0) return "en";
  return "ja";
}

// 紹介の冒頭(改行・連続空白を1つにまとめ、120文字で切る)。
function buildStorePageDescription(text, fallback) {
  const normalized = readText(text).replace(/\s+/g, " ");
  const characters = Array.from(normalized);

  if (characters.length === 0) {
    return fallback;
  }

  return characters.length > STORE_PAGE_DESCRIPTION_LENGTH
    ? characters.slice(0, STORE_PAGE_DESCRIPTION_LENGTH).join("") + "…"
    : normalized;
}

function isSafeImageUrl(url) {
  return typeof url === "string" && url.indexOf(STORE_PAGE_IMAGE_PREFIX) === 0 && !/[\s"'<>]/.test(url);
}

function isSafeHttpsUrl(url) {
  if (typeof url !== "string" || /[\s"'<>]/.test(url)) {
    return false;
  }

  try {
    return new URL(url).protocol === "https:";
  } catch (error) {
    return false;
  }
}

// STEP 57｜店主が入力した外部の URL(公式サイト・予約先・SNS)。http/https だけ・認証情報なし・空白や引用符なし
// (保存の時の検証と同じ条件を、表示の前にもう一度確かめる。javascript: などは出さない)。
function isSafeExternalUrl(url) {
  if (typeof url !== "string" || url.length > 2000 || /[\s"'<>\\]/.test(url)) {
    return false;
  }

  try {
    const parsed = new URL(url);

    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      parsed.username === "" &&
      parsed.password === "" &&
      parsed.hostname.includes(".")
    );
  } catch (error) {
    return false;
  }
}

// 電話番号の発信用(tel:)。先頭の + と数字だけにする(9〜15桁でなければ発信のリンクにしない)。
function buildTelHref(phone) {
  const text = readText(phone);

  if (!/^\+?[0-9()\-\s]+$/.test(text)) {
    return "";
  }

  const digits = text.replace(/[^0-9]/g, "");

  return digits.length >= 9 && digits.length <= 15
    ? "tel:" + (text.charAt(0) === "+" ? "+" : "") + digits
    : "";
}

function readLanguageDisplayName(code, language) {
  try {
    const name = new Intl.DisplayNames([language], { type: "language" }).of(code);
    return name && name !== code ? name : code;
  } catch (error) {
    return code;
  }
}

// 都道府県名の英語表記(47都道府県)。市区町村は japan-municipality-romaji.js の表を使う。
const PREFECTURE_NAME_EN = {
  "北海道": "Hokkaido", "青森県": "Aomori", "岩手県": "Iwate", "宮城県": "Miyagi",
  "秋田県": "Akita", "山形県": "Yamagata", "福島県": "Fukushima", "茨城県": "Ibaraki",
  "栃木県": "Tochigi", "群馬県": "Gunma", "埼玉県": "Saitama", "千葉県": "Chiba",
  "東京都": "Tokyo", "神奈川県": "Kanagawa", "新潟県": "Niigata", "富山県": "Toyama",
  "石川県": "Ishikawa", "福井県": "Fukui", "山梨県": "Yamanashi", "長野県": "Nagano",
  "岐阜県": "Gifu", "静岡県": "Shizuoka", "愛知県": "Aichi", "三重県": "Mie",
  "滋賀県": "Shiga", "京都府": "Kyoto", "大阪府": "Osaka", "兵庫県": "Hyogo",
  "奈良県": "Nara", "和歌山県": "Wakayama", "鳥取県": "Tottori", "島根県": "Shimane",
  "岡山県": "Okayama", "広島県": "Hiroshima", "山口県": "Yamaguchi", "徳島県": "Tokushima",
  "香川県": "Kagawa", "愛媛県": "Ehime", "高知県": "Kochi", "福岡県": "Fukuoka",
  "佐賀県": "Saga", "長崎県": "Nagasaki", "熊本県": "Kumamoto", "大分県": "Oita",
  "宮崎県": "Miyazaki", "鹿児島県": "Kagoshima", "沖縄県": "Okinawa"
};

// 繁體中文で字形が変わる主な漢字(地名用)。表に無い字はそのまま(日中共通の字が多い)。
const TRADITIONAL_KANJI = {
  "県": "縣", "縄": "繩", "沢": "澤", "浜": "濱", "広": "廣", "区": "區", "戸": "戶",
  "塩": "鹽", "亀": "龜", "竜": "龍", "桜": "櫻", "巣": "巢", "徳": "德", "恵": "惠",
  "栄": "榮", "斉": "齊", "斎": "齋", "済": "濟", "渋": "澀", "滝": "瀧", "瀬": "瀨",
  "辺": "邊", "遥": "遙", "嶋": "島", "児": "兒", "国": "國", "旧": "舊",
  "糸": "絲", "会": "會", "来": "來", "条": "條", "万": "萬",
  "両": "兩", "関": "關", "覇": "霸"
};

function toTraditionalKanji(text) {
  return Array.from(text).map(function(character) {
    return TRADITIONAL_KANJI[character] || character;
  }).join("");
}

// エリア表示(都道府県＋市区町村)を表示言語に合わせる。
// 英語はローマ字表で引けた時だけ英語にし、引けない時は日本語のままにする(推測で作らない)。
function buildAreaText(location, language) {
  const prefecture = readText(location && location.prefecture);
  const city = readText(location && location.city);
  const japanese = prefecture + city;

  if (language === "zh-TW") {
    return toTraditionalKanji(japanese);
  }

  if (language !== "en" || japanese === "") {
    return japanese;
  }

  const prefectureEn = PREFECTURE_NAME_EN[prefecture] || "";
  const rows = JAPAN_MUNICIPALITY_ROMAJI_BY_PREFECTURE[prefecture] || [];
  let row = rows.find(function(candidate) { return candidate[0] === city; });

  // 政令指定都市の区(例：名古屋市港区)は表に市名だけがあるため、市の行で引く。
  if (!row && city.endsWith("区")) {
    const cityOnly = city.replace(/[^市区町村]+区$/, "市");
    row = rows.find(function(candidate) { return candidate[0] === cityOnly; });
  }

  if (!row) {
    return prefectureEn !== "" && city === "" ? prefectureEn : japanese;
  }

  const typeLabel = { shi: "City", ku: "Ward", town: "Town", village: "Village" }[row[2]] || "";
  const cityEn = row[1].charAt(0).toUpperCase() + row[1].slice(1) + (typeLabel !== "" ? " " + typeLabel : "");

  return prefectureEn !== "" ? cityEn + ", " + prefectureEn : cityEn;
}

function isAllDay(range) {
  return range.open === "00:00" && range.close === "24:00";
}

// 日本時間の今日の曜日(店舗ページの公開は日本の店舗だけ＝STORE_PUBLISH_COUNTRY_CODES)。
// ページは最大約2分キャッシュされるため、日付が変わった直後は前の日の表示が残ることがある。
const STORE_PAGE_WEEKDAY_BY_SHORT_NAME = { Mon: "mon", Tue: "tue", Wed: "wed", Thu: "thu", Fri: "fri", Sat: "sat", Sun: "sun" };

export function readStorePageTodayCode(nowMillis) {
  try {
    const shortName = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Asia/Tokyo" }).format(new Date(nowMillis));
    return STORE_PAGE_WEEKDAY_BY_SHORT_NAME[shortName] || "";
  } catch (error) {
    return "";
  }
}

// 全点検No.16(2026-12-24代表承認)｜営業時間判定。app.jsのgetStoreBusinessStatusと
// 同じ判定・同じテストケースを使う(表示場所が違うため実装は分ける)。
// 登録済みの曜日別営業時間と店主の臨時設定から判定し、「営業中」とは言い切らない。
// 時刻はすべて日本時間。開店ちょうどは営業時間内、閉店ちょうどは終了。
// 不正な値が混ざっていたら null(判定なし=従来表示)。ページは最大約2分キャッシュ
// されるため、開店・閉店の境目で最大約2分ずれることがある(今日の曜日表示と同じ性質)。
const STORE_PAGE_WEEKDAY_BY_UTC_DAY = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function readStorePageTimeMinutes(value, allowEndOfDay) {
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

function readStorePageDayRanges(ranges) {
  if (!Array.isArray(ranges) || ranges.length > 2) {
    return null;
  }
  const normalized = [];
  let previousEnd = -1;
  for (let index = 0; index < ranges.length; index += 1) {
    const range = ranges[index] || {};
    const open = readStorePageTimeMinutes(range.open, false);
    const close = readStorePageTimeMinutes(range.close, true);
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

function isStorePageRealDateString(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parts = value.split("-").map(Number);
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return date.getUTCFullYear() === parts[0] && date.getUTCMonth() === parts[1] - 1 && date.getUTCDate() === parts[2];
}

function formatStorePageJstDateString(shiftedDate) {
  const pad = function(number) { return String(number).padStart(2, "0"); };
  return shiftedDate.getUTCFullYear() + "-" + pad(shiftedDate.getUTCMonth() + 1) + "-" + pad(shiftedDate.getUTCDate());
}

// 戻り値は null か { state, time, special, fromYesterday, closeNextDay, todayRanges }。
// state: within / before / between / ended / closed_day / special_closed
export function evaluateStoreBusinessStatus(businessHours, specialHours, nowMillis) {
  if (!businessHours || typeof businessHours !== "object" || !businessHours.weekly || typeof businessHours.weekly !== "object") {
    return null;
  }
  const weekly = {};
  for (const day of STORE_WEEKDAY_CODES) {
    const ranges = readStorePageDayRanges(businessHours.weekly[day]);
    if (ranges === null) {
      return null;
    }
    weekly[day] = ranges;
  }
  if (specialHours !== undefined && specialHours !== null && !Array.isArray(specialHours)) {
    return null;
  }
  const specialByDate = {};
  for (const entry of Array.isArray(specialHours) ? specialHours : []) {
    if (!entry || typeof entry !== "object" || !isStorePageRealDateString(entry.date) || specialByDate[entry.date]) {
      continue;
    }
    if (entry.type === "closed") {
      specialByDate[entry.date] = { date: entry.date, type: "closed", ranges: [] };
    } else if (entry.type === "hours") {
      const ranges = readStorePageDayRanges(entry.ranges);
      if (ranges !== null && ranges.length > 0) {
        specialByDate[entry.date] = { date: entry.date, type: "hours", ranges: ranges };
      }
    }
  }

  const now = Number.isFinite(nowMillis) ? nowMillis : Date.now();
  const shifted = new Date(now + 9 * 60 * 60 * 1000);
  const yesterdayShifted = new Date(shifted.getTime() - 86400000);
  const todayString = formatStorePageJstDateString(shifted);
  const yesterdayString = formatStorePageJstDateString(yesterdayShifted);
  const todayCode = STORE_PAGE_WEEKDAY_BY_UTC_DAY[shifted.getUTCDay()];
  const yesterdayCode = STORE_PAGE_WEEKDAY_BY_UTC_DAY[yesterdayShifted.getUTCDay()];
  const nowMinutes = shifted.getUTCHours() * 60 + shifted.getUTCMinutes();

  const todaySpecial = specialByDate[todayString] || null;
  const yesterdaySpecial = specialByDate[yesterdayString] || null;
  const todayRanges = todaySpecial ? todaySpecial.ranges : weekly[todayCode];
  const yesterdayRanges = yesterdaySpecial ? yesterdaySpecial.ranges : weekly[yesterdayCode];
  const special = todaySpecial ? todaySpecial.type : null;
  const base = { special: special, todayRanges: todayRanges };

  // 前日に始まった日跨ぎ営業。今日の臨時休業は「その日に始まる営業」を休みに
  // するもので、前日からの営業はそのまま続く。
  for (const range of yesterdayRanges) {
    if (range.closeMinutes < range.openMinutes && nowMinutes < range.closeMinutes) {
      return Object.assign({}, base, { state: "within", time: range.close, fromYesterday: true, closeNextDay: true });
    }
  }
  for (const range of todayRanges) {
    const endMinutes = range.closeMinutes < range.openMinutes ? range.closeMinutes + 1440 : range.closeMinutes;
    if (nowMinutes >= range.openMinutes && nowMinutes < endMinutes) {
      return Object.assign({}, base, { state: "within", time: range.close, fromYesterday: false, closeNextDay: range.closeMinutes < range.openMinutes });
    }
  }
  if (special === "closed") {
    return Object.assign({}, base, { state: "special_closed", time: "", fromYesterday: false, closeNextDay: false });
  }
  if (todayRanges.length === 0) {
    return Object.assign({}, base, { state: "closed_day", time: "", fromYesterday: false, closeNextDay: false });
  }
  if (nowMinutes < todayRanges[0].openMinutes) {
    return Object.assign({}, base, { state: "before", time: todayRanges[0].open, fromYesterday: false, closeNextDay: false });
  }
  for (const range of todayRanges) {
    if (nowMinutes < range.openMinutes) {
      return Object.assign({}, base, { state: "between", time: range.open, fromYesterday: false, closeNextDay: false });
    }
  }
  return Object.assign({}, base, { state: "ended", time: "", fromYesterday: false, closeNextDay: false });
}

function buildStoreBusinessStatusText(status, labels) {
  if (!status) {
    return "";
  }
  let text = "";
  if (status.state === "within") {
    text = (status.closeNextDay ? labels.statusWithinUntil : labels.statusWithinUntilToday).replace("{TIME}", status.time || "");
  } else {
    const labelByState = {
      before: labels.statusBefore,
      between: labels.statusNext,
      ended: labels.statusEnded,
      closed_day: labels.statusClosedDay,
      special_closed: labels.statusSpecialClosed
    };
    if (!labelByState[status.state]) {
      return "";
    }
    text = labelByState[status.state].replace("{TIME}", status.time || "");
  }
  if (status.special === "hours") {
    text += "（" + labels.statusSpecialHours + "）";
  }
  return text;
}

function buildDayHoursText(businessHours, day, labels) {
  const ranges = Array.isArray(businessHours.weekly[day]) ? businessHours.weekly[day] : [];

  return ranges.length === 0
    ? labels.closed
    : ranges.map(function(range) {
      return isAllDay(range) ? labels.allday : range.open + "–" + range.close;
    }).join(" / ");
}

function buildHoursRowsHtml(businessHours, labels, todayCode, translatedNote) {
  if (!businessHours || !businessHours.weekly) {
    return "";
  }

  const rows = STORE_WEEKDAY_CODES.map(function(day) {
    const isToday = day === todayCode;

    return (
      "<tr" + (isToday ? " class=\"today\" aria-current=\"date\"" : "") + "><th scope=\"row\">" + escapeStorePageHtml(labels.day[day]) +
      (isToday ? " <span class=\"today-mark\">" + escapeStorePageHtml(labels.today) + "</span>" : "") +
      "</th><td>" + escapeStorePageHtml(buildDayHoursText(businessHours, day, labels)) + "</td></tr>"
    );
  });

  const note = readText(translatedNote) !== "" ? readText(translatedNote) : readText(businessHours.note);

  return (
    "<table class=\"hours\">" + rows.join("") + "</table>" +
    (note !== "" ? "<p class=\"note\">" + escapeStorePageHtml(note) + "</p>" : "")
  );
}

// 2026-12-10追加｜宿泊の案内(カテゴリ「宿泊」の時だけ・登録がある行だけ)。
// 営業時間の表と同じ見た目(th/td)で、施設タイプ・料金目安・チェックイン/アウト・定員・番号を出す。
function formatLodgingNumber(value, language) {
  try {
    return new Intl.NumberFormat(language === "en" ? "en-US" : language === "zh-TW" ? "zh-TW" : language === "ko" ? "ko-KR" : "ja-JP").format(value);
  } catch (error) {
    return String(value);
  }
}

function buildLodgingRowsHtml(store, labels, language) {
  if (!store || store.categoryCode !== "lodging" || !store.lodging) {
    return "";
  }

  const lodging = store.lodging;
  const rows = [];
  const row = function(label, value) {
    rows.push("<tr><th scope=\"row\">" + escapeStorePageHtml(label) + "</th><td>" + escapeStorePageHtml(value) + "</td></tr>");
  };

  if (lodging.typeCode && labels.lodgingType[lodging.typeCode]) {
    row(labels.lodgingTypeLabel, labels.lodgingType[lodging.typeCode]);
  }

  if (Number.isInteger(lodging.priceFromJpy) && lodging.priceFromJpy > 0) {
    row(labels.lodgingPriceLabel, fillLabel(labels.lodgingPriceValue, { name: "", n: formatLodgingNumber(lodging.priceFromJpy, language) }));
  }

  if (lodging.checkIn) {
    row(labels.lodgingCheckInLabel, lodging.checkIn);
  }

  if (lodging.checkOut) {
    row(labels.lodgingCheckOutLabel, lodging.checkOut);
  }

  if (Number.isInteger(lodging.capacity) && lodging.capacity > 0) {
    row(labels.lodgingCapacityLabel, fillLabel(labels.lodgingCapacityValue, { name: "", n: formatLodgingNumber(lodging.capacity, language) }));
  }

  if (readText(lodging.licenseNumber) !== "") {
    row(labels.lodgingLicenseLabel, readText(lodging.licenseNumber));
  }

  return rows.length > 0 ? "<table class=\"hours\">" + rows.join("") + "</table>" : "";
}

// 2026-12-13追加｜工房の案内(カテゴリ「ハンドメイド・工房」の時だけ・登録がある行だけ)。
// 有無項目は三値：未設定は行を出さず、「なし」は明示された時だけ出す。
function buildHandmadeRowsHtml(store, labels, language) {
  if (!store || store.categoryCode !== "handmade" || !store.handmade) {
    return "";
  }

  const handmade = store.handmade;
  const rows = [];
  const row = function(label, value) {
    rows.push("<tr><th scope=\"row\">" + escapeStorePageHtml(label) + "</th><td>" + escapeStorePageHtml(value) + "</td></tr>");
  };
  const joiner = language === "en" ? " · " : "・";

  const genres = (Array.isArray(handmade.genreCodes) ? handmade.genreCodes : [])
    .map(function(code) { return labels.handmadeGenre[code]; })
    .filter(Boolean);

  if (genres.length > 0) {
    row(labels.handmadeGenreLabel, genres.join(language === "en" ? ", " : "、"));
  }

  if (Number.isInteger(handmade.priceFromJpy) && handmade.priceFromJpy > 0) {
    row(labels.handmadePriceLabel, fillLabel(labels.handmadePriceValue, { name: "", n: formatLodgingNumber(handmade.priceFromJpy, language) }));
  }

  if (handmade.workshopCode === "available") {
    const details = [];

    if (Number.isInteger(handmade.workshopPriceJpy) && handmade.workshopPriceJpy > 0) {
      details.push(fillLabel(labels.handmadeWorkshopPriceValue, { name: "", n: formatLodgingNumber(handmade.workshopPriceJpy, language) }));
    }

    if (Number.isInteger(handmade.workshopDurationMinutes) && handmade.workshopDurationMinutes > 0) {
      details.push(fillLabel(labels.handmadeWorkshopDurationValue, { name: "", n: formatLodgingNumber(handmade.workshopDurationMinutes, language) }));
    }

    if (handmade.workshopReservationCode && labels.handmadeReservation[handmade.workshopReservationCode]) {
      details.push(labels.handmadeReservation[handmade.workshopReservationCode]);
    }

    row(
      labels.handmadeWorkshopLabel,
      details.length > 0
        ? labels.handmadeAvailable + (language === "en" ? " (" + details.join(joiner) + ")" : "（" + details.join(joiner) + "）")
        : labels.handmadeAvailable
    );
  } else if (handmade.workshopCode === "unavailable") {
    row(labels.handmadeWorkshopLabel, labels.handmadeUnavailable);
  }

  if (handmade.customOrderCode === "available" || handmade.customOrderCode === "unavailable") {
    row(
      labels.handmadeCustomOrderLabel,
      handmade.customOrderCode === "available" ? labels.handmadeCustomOrderAvailable : labels.handmadeCustomOrderUnavailable
    );
  }

  if (handmade.nameEngravingCode === "available" || handmade.nameEngravingCode === "unavailable") {
    row(
      labels.handmadeNameEngravingLabel,
      handmade.nameEngravingCode === "available" ? labels.handmadeCustomOrderAvailable : labels.handmadeCustomOrderUnavailable
    );
  }

  if (handmade.shippingCode === "available" || handmade.shippingCode === "unavailable") {
    row(
      labels.handmadeShippingLabel,
      handmade.shippingCode === "available" ? labels.handmadeShippingAvailable : labels.handmadeShippingUnavailable
    );
  }

  if (handmade.overseasShippingCode === "available" || handmade.overseasShippingCode === "unavailable") {
    row(
      labels.handmadeOverseasShippingLabel,
      handmade.overseasShippingCode === "available" ? labels.handmadeShippingAvailable : labels.handmadeShippingUnavailable
    );
  }

  return rows.length > 0 ? "<table class=\"hours\">" + rows.join("") + "</table>" : "";
}


// 2026-12-13追加｜カテゴリ別細分化の案内(該当カテゴリの時だけ・登録がある行だけ)。
// 有無項目は三値：未設定は行を出さず、「なし」は明示された時だけ出す。
function formatCategoryDuration(minutes, labels, language) {
  if (minutes < 60) {
    return fillLabel(labels.categoryDurationMinutesValue, { name: "", n: formatLodgingNumber(minutes, language) });
  }

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return rest === 0
    ? fillLabel(labels.categoryDurationHoursValue, { name: "", n: formatLodgingNumber(hours, language) })
    : labels.categoryDurationHoursMinutesValue
        .replace("{H}", formatLodgingNumber(hours, language))
        .replace("{M}", formatLodgingNumber(rest, language));
}

function buildCategoryGuideHtml(store, labels, language) {
  if (!store) {
    return null;
  }

  const rows = [];
  const row = function(label, value) {
    rows.push("<tr><th scope=\"row\">" + escapeStorePageHtml(label) + "</th><td>" + escapeStorePageHtml(value) + "</td></tr>");
  };
  const genreRow = function(label, codes, labelMap) {
    const names = (Array.isArray(codes) ? codes : [])
      .map(function(code) { return labelMap[code]; })
      .filter(Boolean);

    if (names.length > 0) {
      row(label, names.join(language === "en" ? ", " : "、"));
    }
  };
  const priceRow = function(label, value, template) {
    if (Number.isInteger(value) && value > 0) {
      row(label, fillLabel(template, { name: "", n: formatLodgingNumber(value, language) }));
    }
  };
  const availabilityRow = function(label, code, availableText, unavailableText) {
    if (code === "available" || code === "unavailable") {
      row(label, code === "available" ? availableText : unavailableText);
    }
  };
  const reservationRow = function(code) {
    if (code && labels.categoryReservation[code]) {
      row(labels.categoryReservationLabel, labels.categoryReservation[code]);
    }
  };
  const durationRow = function(label, minutes) {
    if (Number.isInteger(minutes) && minutes > 0) {
      row(label, formatCategoryDuration(minutes, labels, language));
    }
  };
  let heading = "";

  if (store.categoryCode === "gourmet" && store.gourmet) {
    heading = labels.headingGourmet;
    priceRow(labels.categoryBudgetLabel, store.gourmet.budgetFromJpy, labels.categoryPricePerPersonValue);
    availabilityRow(labels.categoryReservationLabel, store.gourmet.reservationCode,
      labels.categoryReservationAvailable, labels.categoryReservationUnavailable);
  } else if (store.categoryCode === "cafe_sweets" && store.cafe) {
    heading = labels.headingCafe;
    priceRow(labels.categoryBudgetLabel, store.cafe.budgetFromJpy, labels.categoryPricePerPersonValue);
    availabilityRow(labels.cafeLongStayLabel, store.cafe.longStayCode,
      labels.cafeLongStayAvailable, labels.cafeLongStayUnavailable);
  } else if (store.categoryCode === "shopping" && store.shopping) {
    heading = labels.headingShopping;
    genreRow(labels.shoppingGenreLabel, store.shopping.genreCodes, labels.shoppingGenre);
    priceRow(labels.categoryPriceLabel, store.shopping.priceFromJpy, labels.categoryPriceValue);
    availabilityRow(labels.shoppingShippingLabel, store.shopping.shippingCode,
      labels.categoryShippingAvailable, labels.categoryShippingUnavailable);
    availabilityRow(labels.shoppingOverseasShippingLabel, store.shopping.overseasShippingCode,
      labels.categoryShippingAvailable, labels.categoryShippingUnavailable);
    availabilityRow(labels.shoppingGiftWrappingLabel, store.shopping.giftWrappingCode,
      labels.categoryCan, labels.categoryCannot);
  } else if (store.categoryCode === "sightseeing_experience" && store.sightseeing) {
    heading = labels.headingSightseeing;
    genreRow(labels.sightseeingGenreLabel, store.sightseeing.genreCodes, labels.sightseeingGenre);
    priceRow(labels.categoryFeeLabel, store.sightseeing.priceFromJpy, labels.categoryPricePerPersonValue);
    durationRow(labels.sightseeingDurationLabel, store.sightseeing.durationMinutes);
    if (readText(store.sightseeing.meetingPlace) !== "") {
      row(labels.sightseeingMeetingPlaceLabel, readText(store.sightseeing.meetingPlace));
    }
    availabilityRow(labels.sightseeingPickupLabel, store.sightseeing.pickupCode,
      labels.categoryAvailable, labels.categoryUnavailable);
    if (Number.isInteger(store.sightseeing.minAge) && store.sightseeing.minAge >= 0) {
      row(labels.sightseeingMinAgeLabel,
        fillLabel(labels.sightseeingMinAgeValue, { name: "", n: formatLodgingNumber(store.sightseeing.minAge, language) }));
    }
    reservationRow(store.sightseeing.reservationCode);
    if (store.sightseeing.weatherCode && labels.sightseeingWeather[store.sightseeing.weatherCode]) {
      row(labels.sightseeingWeatherLabel, labels.sightseeingWeather[store.sightseeing.weatherCode]);
    }
  } else if (store.categoryCode === "nightlife" && store.nightlife) {
    heading = labels.headingNightlife;
    genreRow(labels.nightlifeTypeLabel, store.nightlife.typeCodes, labels.nightlifeType);
    priceRow(labels.nightlifeChargeLabel, store.nightlife.chargeFromJpy, labels.categoryPriceValue);
    availabilityRow(labels.nightlifeKaraokeLabel, store.nightlife.karaokeCode,
      labels.categoryAvailable, labels.categoryUnavailable);
    availabilityRow(labels.nightlifeLiveLabel, store.nightlife.liveCode,
      labels.categoryAvailable, labels.categoryUnavailable);
    if (readText(store.nightlife.lateNightUntil) !== "") {
      row(labels.nightlifeLateNightLabel,
        fillLabel(labels.nightlifeLateNightValue, { name: "", n: readText(store.nightlife.lateNightUntil) }));
    }
  } else if (store.categoryCode === "beauty_relaxation" && store.beauty) {
    heading = labels.headingBeauty;
    genreRow(labels.beautyGenreLabel, store.beauty.genreCodes, labels.beautyGenre);
    priceRow(labels.categoryFeeLabel, store.beauty.priceFromJpy, labels.categoryPriceValue);
    durationRow(labels.beautyDurationLabel, store.beauty.durationMinutes);
    reservationRow(store.beauty.reservationCode);
    availabilityRow(labels.beautyNominationLabel, store.beauty.nominationCode,
      labels.categoryCan, labels.categoryCannot);
  } else if (store.categoryCode === "fitness" && store.fitness) {
    heading = labels.headingFitness;
    genreRow(labels.fitnessGenreLabel, store.fitness.genreCodes, labels.fitnessGenre);
    priceRow(labels.categoryFeeLabel, store.fitness.priceFromJpy, labels.categoryPriceValue);
    availabilityRow(labels.fitnessTrialLabel, store.fitness.trialCode,
      labels.categoryAvailable, labels.categoryUnavailable);
    if (store.fitness.formatCode && labels.fitnessFormat[store.fitness.formatCode]) {
      row(labels.fitnessFormatLabel, labels.fitnessFormat[store.fitness.formatCode]);
    }
    availabilityRow(labels.fitnessVisitingLabel, store.fitness.visitingCode,
      labels.categoryCan, labels.categoryCannot);
    genreRow(labels.fitnessAudienceLabel, store.fitness.audienceCodes, labels.fitnessAudience);
    reservationRow(store.fitness.reservationCode);
  } else if (store.categoryCode === "pet_service" && store.pet) {
    heading = labels.headingPet;
    genreRow(labels.petGenreLabel, store.pet.genreCodes, labels.petGenre);
    priceRow(labels.categoryFeeLabel, store.pet.priceFromJpy, labels.categoryPriceValue);
    genreRow(labels.petAnimalLabel, store.pet.animalCodes, labels.petAnimal);
    availabilityRow(labels.petPickupLabel, store.pet.pickupCode,
      labels.categoryCan, labels.categoryCannot);
    reservationRow(store.pet.reservationCode);
    if (readText(store.pet.licenseNumber) !== "") {
      row(labels.petLicenseLabel, readText(store.pet.licenseNumber));
    }
  } else if (store.categoryCode === "photo" && store.photo) {
    heading = labels.headingPhoto;
    genreRow(labels.photoGenreLabel, store.photo.genreCodes, labels.photoGenre);
    priceRow(labels.categoryFeeLabel, store.photo.priceFromJpy, labels.categoryPriceValue);
    availabilityRow(labels.photoVisitingLabel, store.photo.visitingCode,
      labels.categoryCan, labels.categoryCannot);
    if (store.photo.deliveryCode && labels.photoDelivery[store.photo.deliveryCode]) {
      row(labels.photoDeliveryLabel, labels.photoDelivery[store.photo.deliveryCode]);
    }
    reservationRow(store.photo.reservationCode);
  } else if (store.categoryCode === "lessons" && store.lessons) {
    heading = labels.headingClassroom;
    genreRow(labels.lessonGenreLabel, store.lessons.genreCodes, labels.lessonGenre);
    priceRow(labels.lessonMonthlyFeeLabel, store.lessons.monthlyFeeFromJpy, labels.categoryPriceValue);
    genreRow(labels.lessonAudienceLabel, store.lessons.audienceCodes, labels.lessonAudience);
    availabilityRow(labels.lessonTrialLabel, store.lessons.trialCode,
      labels.categoryAvailable, labels.categoryUnavailable);
    if (store.lessons.formatCode && labels.lessonFormat[store.lessons.formatCode]) {
      row(labels.lessonFormatLabel, labels.lessonFormat[store.lessons.formatCode]);
    }
    reservationRow(store.lessons.reservationCode);
  } else if (store.categoryCode === "rental" && store.rental) {
    heading = labels.headingRental;
    genreRow(labels.rentalGenreLabel, store.rental.genreCodes, labels.rentalGenre);
    priceRow(labels.categoryFeeLabel, store.rental.priceFromJpy, labels.categoryPriceValue);
    availabilityRow(labels.rentalSameDayLabel, store.rental.sameDayCode,
      labels.categoryCan, labels.categoryCannot);
    availabilityRow(labels.rentalDeliveryLabel, store.rental.deliveryCode,
      labels.categoryCan, labels.categoryCannot);
    reservationRow(store.rental.reservationCode);
    if (readText(store.rental.licenseNumber) !== "") {
      row(labels.rentalLicenseLabel, readText(store.rental.licenseNumber));
    }
  } else if (store.categoryCode === "spiritual" && store.spiritual) {
    heading = labels.headingSpiritual;
    // ジャンルは選んだものだけを出す。「その他」の自由入力は括弧で添える。
    const spiritualGenres = (Array.isArray(store.spiritual.genreCodes) ? store.spiritual.genreCodes : [])
      .map(function(code) {
        const name = labels.spiritualGenre[code];
        if (!name) {
          return "";
        }
        const otherText = code === "other" ? readText(store.spiritual.genreOtherText) : "";
        return otherText !== ""
          ? name + (language === "en" ? " (" + otherText + ")" : "（" + otherText + "）")
          : name;
      })
      .filter(Boolean);
    if (spiritualGenres.length > 0) {
      row(labels.spiritualGenreLabel, spiritualGenres.join(language === "en" ? ", " : "、"));
    }
    genreRow(labels.spiritualFormatLabel, store.spiritual.formatCodes, labels.spiritualFormat);
    priceRow(labels.categoryFeeLabel, store.spiritual.priceFromJpy, labels.categoryPriceValue);
    reservationRow(store.spiritual.reservationCode);
  } else if (store.categoryCode === "other" && store.other) {
    heading = labels.headingOther;
    priceRow(labels.categoryPriceLabel, store.other.priceFromJpy, labels.categoryPriceValue);
    availabilityRow(labels.categoryReservationLabel, store.other.reservationCode,
      labels.categoryReservationAvailable, labels.categoryReservationUnavailable);
  } else {
    return null;
  }

  return rows.length > 0
    ? { heading: heading, html: "<table class=\"hours\">" + rows.join("") + "</table>" }
    : null;
}

// 構造化データ(schema.org の LocalBusiness)。表示している公開の項目だけを使う。
function buildStructuredData(store, custom, pageUrl) {
  const location = store.location || {};
  // 業種が分かる場合は schema.org の業種別タイプを使う(検索結果での理解を助ける)。
  // 対応が曖昧な業種は LocalBusiness のままにする(推測で断定しない)。
  const schemaTypeByCategory = {
    gourmet: "Restaurant",
    cafe_sweets: "CafeOrCoffeeShop",
    shopping: "Store",
    handmade: "Store",
    nightlife: "BarOrPub",
    beauty_relaxation: "BeautySalon",
    fitness: "ExerciseGym",
    lodging: "LodgingBusiness"
  };
  const data = {
    "@context": "https://schema.org",
    "@type": schemaTypeByCategory[store.categoryCode] || "LocalBusiness",
    name: store.storeName,
    url: pageUrl
  };

  // 価格の目安が入力されている場合だけ priceRange を出す(未入力は出さない)。
  const priceFromByCategory = {
    gourmet: store.gourmet && store.gourmet.budgetFromJpy,
    cafe_sweets: store.cafe && store.cafe.budgetFromJpy,
    shopping: store.shopping && store.shopping.priceFromJpy,
    sightseeing_experience: store.sightseeing && store.sightseeing.priceFromJpy,
    nightlife: store.nightlife && store.nightlife.chargeFromJpy,
    beauty_relaxation: store.beauty && store.beauty.priceFromJpy,
    fitness: store.fitness && store.fitness.priceFromJpy,
    pet_service: store.pet && store.pet.priceFromJpy,
    photo: store.photo && store.photo.priceFromJpy,
    lessons: store.lessons && store.lessons.monthlyFeeFromJpy,
    rental: store.rental && store.rental.priceFromJpy,
    spiritual: store.spiritual && store.spiritual.priceFromJpy,
    handmade: store.handmade && store.handmade.priceFromJpy,
    lodging: store.lodging && store.lodging.priceFromJpy,
    other: store.other && store.other.priceFromJpy
  };
  const priceFrom = priceFromByCategory[store.categoryCode];

  if (Number.isInteger(priceFrom) && priceFrom > 0) {
    data.priceRange = "¥" + priceFrom.toLocaleString("ja-JP") + "〜";
  }

  const description = readText(store.description);

  if (description !== "") {
    data.description = description;
  }

  const images = (store.photos || []).map(function(photo) { return photo.url; }).filter(isSafeImageUrl);

  if (images.length > 0) {
    data.image = images;
  }

  const address = { "@type": "PostalAddress" };

  if (readText(location.countryCode) !== "") {
    address.addressCountry = location.countryCode;
  }

  if (readText(location.prefecture) !== "") {
    address.addressRegion = location.prefecture;
  }

  if (readText(location.city) !== "") {
    address.addressLocality = location.city;
  }

  // 住所を載せない設定(addressHidden)の時は、番地相当の streetAddress を出さない
  // (addressLocality の市区町村まで)。
  if (location.addressHidden !== true && readText(location.formattedAddress) !== "") {
    address.streetAddress = location.formattedAddress;
  }

  data.address = address;

  if (typeof location.latitude === "number" && typeof location.longitude === "number") {
    data.geo = { "@type": "GeoCoordinates", latitude: location.latitude, longitude: location.longitude };
  }

  const dayNames = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
  const hours = [];

  if (store.businessHours && store.businessHours.weekly) {
    STORE_WEEKDAY_CODES.forEach(function(day) {
      (store.businessHours.weekly[day] || []).forEach(function(range) {
        hours.push({
          "@type": "OpeningHoursSpecification",
          dayOfWeek: "https://schema.org/" + dayNames[day],
          opens: range.open,
          closes: range.close === "24:00" ? "23:59" : range.close
        });
      });
    });
  }

  if (hours.length > 0) {
    data.openingHoursSpecification = hours;
  }

  const contact = store.contact || {};
  const telHref = buildTelHref(contact.phone);

  if (telHref !== "") {
    data.telephone = telHref.slice(4);
  }

  const sameAs = [];

  if (isSafeHttpsUrl(store.websiteUrl)) {
    sameAs.push(store.websiteUrl);
  }

  (contact.socialLinks || []).forEach(function(link) {
    if (link && isSafeHttpsUrl(link.url) && !sameAs.includes(link.url)) {
      sameAs.push(link.url);
    }
  });

  if (sameAs.length > 0) {
    data.sameAs = sameAs;
  }

  // JSON を <script> に埋め込むため、"<" を文字参照にする(</script> で閉じられない)。
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// 2026-11-08｜LP級の店舗ページ。写真が主役のファーストビュー(店名・種類・地域)、すぐ下に地図・電話・予約・共有の操作、
// 今日の営業時間、紹介、写真、ストーリー、メニュー、営業時間、アクセス、お店の情報、連絡先、共有の順。
// スクリプトは使わない(共有は URL の表示と LINE・X の共有の画面へのリンク)。色・角丸・影は TOP と同じ系統。
// 写真は Cloudinary の配信用の変換(TOP と同じ f_auto,q_auto,c_limit,w_)で必要な幅だけ読み込み、先頭の写真以外は遅延読み込み。
const STORE_PAGE_STYLE = `
    :root {
      color-scheme: light;
      --ink: #102a43; --sub: #52667a; --line: #e3eaf1; --surface: #ffffff; --ground: #f4f8fb;
      --brand: #0788c9; --brand-deep: #066fa6; --brand-soft: #e8f4fb; --accent: #ef7d3c; --ok: #127a46;
      --radius-card: 20px; --radius-inner: 16px; --radius-control: 14px;
      --shadow-card: 0 10px 30px rgba(16, 42, 67, 0.08);
    }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif; color: var(--ink); background: var(--ground); line-height: 1.75; -webkit-text-size-adjust: 100%; }
    a { color: var(--brand); overflow-wrap: anywhere; }
    a:focus-visible { outline: 3px solid var(--brand); outline-offset: 2px; }
    header.site { position: sticky; top: 0; z-index: 5; display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; padding: 6px max(16px, env(safe-area-inset-right)) 6px max(16px, env(safe-area-inset-left)); background: rgba(255, 255, 255, 0.94); border-bottom: 1px solid var(--line); backdrop-filter: blur(8px); }
    header.site a.brand { color: var(--brand); font-weight: 800; text-decoration: none; font-size: 18px; letter-spacing: 0.02em; }
    nav.lang { display: flex; gap: 4px; }
    nav.lang a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 10px; color: var(--sub); font-size: 14px; text-decoration: none; border-radius: 999px; }
    nav.lang a[aria-current="true"] { color: var(--ink); font-weight: 700; background: var(--brand-soft); }
    main { max-width: 760px; margin: 0 auto; padding: 0 16px 24px; }
    .hero { position: relative; margin: 0 -16px; aspect-ratio: 4 / 3; max-height: 70vh; overflow: hidden; background: linear-gradient(135deg, #cfe8f5, #8cc9e6); }
    .hero img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
    .hero::after { content: ""; position: absolute; inset: 40% 0 0 0; background: linear-gradient(to bottom, rgba(6, 22, 38, 0), rgba(6, 22, 38, 0.72)); }
    .hero .hero-text { position: absolute; left: 0; right: 0; bottom: 0; z-index: 1; padding: 0 20px 40px; color: #ffffff; }
    .hero.no-photo { aspect-ratio: auto; min-height: 200px; display: flex; align-items: flex-end; }
    .hero.no-photo::after { display: none; }
    .hero.no-photo .hero-text { position: relative; color: var(--ink); }
    .eyebrow { margin: 0 0 4px; font-size: 13px; font-weight: 700; letter-spacing: 0.04em; opacity: 0.95; }
    h1 { font-size: 28px; line-height: 1.3; margin: 0; overflow-wrap: anywhere; text-wrap: balance; }
    .hero:not(.no-photo) h1 { text-shadow: 0 2px 12px rgba(0, 0, 0, 0.35); }
    nav.quick { display: grid; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); gap: 8px; margin: -22px 0 0; position: relative; z-index: 2; padding: 10px; background: var(--surface); border-radius: var(--radius-card); box-shadow: var(--shadow-card); }
    nav.quick a { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-height: 60px; padding: 6px 4px; border-radius: var(--radius-control); background: var(--brand-soft); color: var(--brand-deep); font-size: 13px; font-weight: 700; text-decoration: none; text-align: center; }
    nav.quick a svg { width: 22px; height: 22px; }
    nav.quick a.primary { background: var(--brand); color: #ffffff; }
    .today-line { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin: 16px 2px 0; font-size: 15px; }
    .today-line .label { color: var(--sub); font-size: 13px; font-weight: 700; }
    .today-line strong { font-variant-numeric: tabular-nums; }
    .imadake-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
    .imadake-card { background: var(--surface); border-radius: var(--radius-inner); box-shadow: var(--shadow-card); overflow: hidden; }
    .imadake-card img { width: 100%; height: auto; aspect-ratio: 16 / 9; object-fit: cover; display: block; background: #dfe7ef; }
    .imadake-card-body { padding: 14px 16px 16px; }
    .imadake-pr { display: inline-block; padding: 2px 10px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-deep); font-size: 12px; font-weight: 700; }
    .imadake-title { font-size: 17px; font-weight: 800; line-height: 1.45; margin: 8px 0 0; overflow-wrap: anywhere; }
    .imadake-excerpt { margin: 6px 0 0; color: var(--sub); font-size: 14px; overflow-wrap: anywhere; }
    .imadake-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .imadake-chips span { background: var(--ground); border: 1px solid var(--line); border-radius: 999px; padding: 2px 10px; font-size: 13px; font-weight: 700; }
    .imadake-read-more { display: flex; align-items: center; justify-content: center; min-height: 48px; margin-top: 12px; padding: 10px 18px; border-radius: var(--radius-control); background: linear-gradient(135deg, var(--brand), #10a9d4); color: #ffffff; font-weight: 700; text-decoration: none; }
    section.block { margin: 28px 0 0; }
    section.block > h2 { font-size: 19px; line-height: 1.4; margin: 0 0 12px; padding-left: 12px; border-left: 4px solid var(--brand); }
    .panel { background: var(--surface); border-radius: var(--radius-card); padding: 16px 18px; box-shadow: var(--shadow-card); }
    .lead { font-size: 16px; }
    .text { white-space: pre-wrap; overflow-wrap: anywhere; margin: 0; }
    .story { position: relative; padding: 18px 20px; background: var(--surface); border-radius: var(--radius-card); box-shadow: var(--shadow-card); }
    .story .text { font-size: 15px; }
    .note { color: var(--sub); font-size: 13px; margin: 10px 0 0; overflow-wrap: anywhere; }
    .gallery { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .gallery img { width: 100%; height: auto; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius-inner); background: #dfe7ef; display: block; }
    ul.menu { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
    ul.menu li { display: flex; gap: 14px; padding: 12px; background: var(--surface); border-radius: var(--radius-inner); box-shadow: var(--shadow-card); }
    ul.menu img { width: 96px; height: 96px; object-fit: cover; border-radius: 12px; flex: none; background: #dfe7ef; }
    ul.menu .item { min-width: 0; flex: 1; }
    ul.menu .head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 10px; }
    ul.menu .name { font-weight: 700; margin: 0; overflow-wrap: anywhere; }
    ul.menu .price { color: var(--accent); font-weight: 800; margin: 0; white-space: nowrap; font-variant-numeric: tabular-nums; }
    ul.menu .desc { margin: 4px 0 0; color: var(--sub); font-size: 14px; white-space: pre-wrap; overflow-wrap: anywhere; }
    .allergens { margin-top: 8px; }
    .allergens-label { margin: 0 0 4px; color: var(--sub); font-size: 12px; font-weight: 700; }
    .allergens ul.tags li { font-size: 12px; padding: 2px 10px; }
    table.hours { border-collapse: collapse; width: 100%; font-size: 15px; font-variant-numeric: tabular-nums; }
    table.hours th { text-align: left; font-weight: 600; padding: 7px 12px 7px 8px; white-space: nowrap; width: 8.5em; }
    table.hours td { padding: 7px 8px 7px 0; }
    table.hours tr + tr th, table.hours tr + tr td { border-top: 1px solid var(--line); }
    table.hours tr.today { background: var(--brand-soft); font-weight: 700; }
    .today-mark { display: inline-block; margin-left: 4px; padding: 0 8px; border-radius: 999px; background: var(--brand); color: #ffffff; font-size: 11px; line-height: 1.8; vertical-align: 1px; }
    .address-note { display: block; color: var(--sub); font-size: 13px; font-weight: 700; }
    .button-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .button-row.share-buttons > * { flex: 1 1 40%; }
    a.button, button.button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 48px; padding: 10px 18px; border-radius: var(--radius-control); font-weight: 700; font: inherit; cursor: pointer; text-decoration: none; background: var(--surface); color: var(--brand-deep); border: 1px solid #bfdcee; }
    a.button.primary, button.button.primary { background: linear-gradient(135deg, var(--brand), #10a9d4); color: #ffffff; border: none; box-shadow: 0 8px 18px rgba(5, 144, 194, 0.18); }
    .facts { display: grid; gap: 16px; }
    .facts h3 { font-size: 14px; color: var(--sub); margin: 0 0 6px; }
    ul.tags { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 6px; }
    ul.tags li { background: var(--brand-soft); color: var(--ink); border-radius: 999px; padding: 4px 12px; font-size: 14px; }
    ul.contact { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
    ul.contact li a { display: flex; flex-direction: column; justify-content: center; min-height: 52px; padding: 10px 16px; background: var(--surface); border: 1px solid #cfe3f2; border-radius: var(--radius-control); text-decoration: none; font-weight: 700; }
    ul.contact li .label { display: block; color: var(--sub); font-size: 12px; font-weight: 600; }
    .share-qr { display: block; width: 168px; height: 168px; margin: 14px auto 6px; border: 1px solid #d7e6f0; border-radius: 12px; }
    .share-qr-caption { margin: 0 0 12px; text-align: center; color: var(--sub); font-size: 13px; }
    .share-url { display: block; padding: 10px 12px; background: var(--ground); border-radius: 10px; font-size: 14px; overflow-wrap: anywhere; user-select: all; -webkit-user-select: all; }
    .actions { display: flex; flex-direction: column; gap: 8px; margin: 32px 0 8px; }
    .actions a { display: flex; align-items: center; justify-content: center; text-align: center; min-height: 52px; padding: 12px; border-radius: var(--radius-control); text-decoration: none; font-weight: 700; }
    .actions a.primary { background: linear-gradient(135deg, var(--brand), #10a9d4); color: #ffffff; }
    .actions a.secondary { background: #ffffff; color: var(--brand); border: 1px solid var(--brand); }
    footer.site { max-width: 760px; margin: 0 auto; padding: 8px 16px 32px; font-size: 13px; color: var(--sub); }
    footer.site a { display: inline-flex; align-items: center; min-height: 44px; margin-right: 14px; }
    @media (min-width: 701px) {
      main { padding: 20px 18px 32px; }
      .hero { margin: 0; border-radius: var(--radius-card); aspect-ratio: 16 / 9; }
      .hero .hero-text { padding: 0 28px 48px; }
      h1 { font-size: 34px; }
      nav.quick { margin: -26px 20px 0; }
      .facts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
`;

// 操作のアイコン(装飾。文字のラベルを必ず並べる)。
const STORE_PAGE_ICONS = {
  map: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z\"/><circle cx=\"12\" cy=\"9.5\" r=\"2.5\"/></svg>",
  call: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z\"/></svg>",
  reserve: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M16 3v4M8 3v4M3 10h18M9 15l2 2 4-4\"/></svg>",
  share: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"18\" cy=\"5\" r=\"3\"/><circle cx=\"6\" cy=\"12\" r=\"3\"/><circle cx=\"18\" cy=\"19\" r=\"3\"/><path d=\"M8.6 13.5l6.8 4M15.4 6.5l-6.8 4\"/></svg>"
};

// TOP の buildOptimizedImageUrl と同じ変換(保存済みの URL は変えず、表示の URL だけ)。
function buildStorePageImageUrl(url, width) {
  const marker = "/image/upload/";
  const index = url.indexOf(marker);

  if (index === -1) {
    return url;
  }

  const position = index + marker.length;

  return url.slice(0, position) + "f_auto,q_auto,c_limit,w_" + width + "/" + url.slice(position);
}

function fillLabel(template, values) {
  return String(template).replace("{NAME}", values.name).replace("{N}", values.n);
}

function buildLanguageNavHtml(storeId, language) {
  const base = STORE_PAGE_PATH_PREFIX + encodeURIComponent(storeId);

  return (
    "<nav class=\"lang\" aria-label=\"Language\">" +
      "<a href=\"" + escapeStorePageHtml(base) + "\" hreflang=\"ja\" lang=\"ja\"" + (language === "ja" ? " aria-current=\"true\"" : "") + ">日本語</a>" +
      "<a href=\"" + escapeStorePageHtml(base + "?lang=en") + "\" hreflang=\"en\" lang=\"en\"" + (language === "en" ? " aria-current=\"true\"" : "") + ">English</a>" +
      "<a href=\"" + escapeStorePageHtml(base + "?lang=zh-TW") + "\" hreflang=\"zh-TW\" lang=\"zh-TW\"" + (language === "zh-TW" ? " aria-current=\"true\"" : "") + ">繁體中文</a>" +
      "<a href=\"" + escapeStorePageHtml(base + "?lang=ko") + "\" hreflang=\"ko\" lang=\"ko\"" + (language === "ko" ? " aria-current=\"true\"" : "") + ">한국어</a>" +
    "</nav>"
  );
}

function buildFooterHtml(labels) {
  return (
    "<footer class=\"site\">" +
      "<p>" + escapeStorePageHtml(labels.ownerNotice) + "</p>" +
      "<p><a href=\"/shop.html\">" + escapeStorePageHtml(labels.forOwners) + "</a>" +
      "<a href=\"/terms.html\">" + escapeStorePageHtml(labels.terms) + "</a>" +
      "<a href=\"/privacy.html\">" + escapeStorePageHtml(labels.privacy) + "</a></p>" +
    "</footer>"
  );
}

// 外国語の表示で使える保存済みの自動翻訳(今の原文と一致する時だけ。ここから翻訳は頼まない)。
function readStorePageTranslatedText(translations, language, originalText) {
  const entry = translations && translations[language];
  const original = readText(originalText);

  if (!entry || original === "" || typeof entry.text !== "string" || readText(entry.text) === "") {
    return "";
  }

  return entry.sourceHash === computeStoreProfileDescriptionHash(original) ? readText(entry.text) : "";
}

function readStorePageTranslatedDescription(store, language) {
  const entry = store.descriptionTranslations && store.descriptionTranslations[language];

  return readStorePageTranslatedText(
    entry ? { [language]: { sourceHash: entry.sourceHash, text: entry.description } } : null,
    language,
    store.description
  );
}

function buildSectionHtml(heading, bodyHtml, id) {
  return (
    "<section class=\"block\"" + (id ? " id=\"" + id + "\"" : "") + "><h2>" + escapeStorePageHtml(heading) + "</h2>" + bodyHtml + "</section>"
  );
}

function buildTagListHtml(texts) {
  return "<ul class=\"tags\">" + texts.map(function(text) { return "<li>" + escapeStorePageHtml(text) + "</li>"; }).join("") + "</ul>";
}

// 全点検No.14(2026-12-24代表承認)｜その店の今だけ投稿のカード。
// postsはimadake.jsのreadPublicImadakePostsForStoreが返した公開プレビュー
// (buildImadakePublicCardPreview：見出し・本文の冒頭80文字・写真1枚・状態・期限・
// 保存済みカード訳だけ)。本文の全文はこのページのHTMLに入れない。
// 「続きを見る」は専用一覧ページ(imadake-list.html)と同じ導線で、トップの
// /?imadakePost={postId} へ遷移し、既存のopenImadakeDetail(POST imadakeDetailOpen)が
// 初回閲覧=CVを記録してから詳細を返す。店主本人の除外・店舗×日100円上限も
// サーバー側の既存判定のまま。表示言語の保存済みカード訳があれば訳を出し
// 「自動翻訳」と添え、無ければ原文のまま(原文の言語と表示言語が違う時は注記)。
// 訳の生成はここでは頼まない(トップのカード表示が生成する)。
function buildStorePageImadakeCardHtml(post, labels, language, nowMillis) {
  const postId = readText(post && post.postId);

  if (!isStorePageId(postId)) {
    return "";
  }

  const sourceLanguage =
    post.sourceLanguage === "en" ? "en" : "ja";
  const translation =
    language !== sourceLanguage &&
    post.cardTranslations &&
    typeof post.cardTranslations === "object"
      ? post.cardTranslations[language]
      : null;
  const hasTranslation =
    !!translation &&
    readText(translation.headline) !== "";
  const headline =
    hasTranslation ? readText(translation.headline) : readText(post.headline);
  const excerpt =
    hasTranslation
      ? readText(translation.excerpt)
      : readText(post.excerpt);
  const textLanguage =
    hasTranslation ? language : sourceLanguage;
  const excerptText =
    excerpt !== ""
      ? excerpt + (post.excerptTruncated === true ? "…" : "")
      : "";
  const imageUrl =
    Array.isArray(post.imageUrls) && isSafeImageUrl(post.imageUrls[0])
      ? post.imageUrls[0]
      : "";

  const chips = [];
  const liveState = post.liveState || {};
  const liveText =
    labels.imadakeLive[liveState.type] &&
    labels.imadakeLive[liveState.type][liveState.status]
      ? labels.imadakeLive[liveState.type][liveState.status]
      : "";

  if (liveText !== "") {
    chips.push(
      liveText +
      (typeof liveState.quantity === "number" &&
        Number.isFinite(liveState.quantity) &&
        liveState.status !== "sold_out" &&
        liveState.status !== "full"
        ? "・" + labels.imadakeLiveQuantity.replace("{COUNT}", String(liveState.quantity))
        : "")
    );
  }

  if (
    typeof post.availableUntil === "string" &&
    /^\d{2}:\d{2}$/.test(post.availableUntil)
  ) {
    chips.push(labels.imadakeAvailableUntil.replace("{TIME}", post.availableUntil));
  }

  // 掲載の残り時間はトップのカードと同じ計算(1時間未満は分、それ以上は時間。切り捨て)。
  const expiresAtMillis =
    typeof post.expiresAt === "string" ? Date.parse(post.expiresAt) : NaN;
  const remainingMinutes =
    Number.isFinite(expiresAtMillis)
      ? Math.floor((expiresAtMillis - nowMillis) / 60000)
      : 0;

  if (remainingMinutes >= 60) {
    chips.push(labels.imadakeExpiresHours.replace("{HOURS}", String(Math.floor(remainingMinutes / 60))));
  } else if (remainingMinutes >= 1) {
    chips.push(labels.imadakeExpiresMinutes.replace("{MINUTES}", String(remainingMinutes)));
  }

  const languageNoteHtml =
    hasTranslation
      ? "<p class=\"note\">" + escapeStorePageHtml(labels.imadakeAutoTranslated) + "</p>"
      : sourceLanguage !== language
        ? "<p class=\"note\">" + escapeStorePageHtml(labels.imadakeOriginalNote) + "</p>"
        : "";

  return (
    "<li class=\"imadake-card\" data-imadake-post data-imadake-expires-at=\"" +
      escapeStorePageHtml(readText(post.expiresAt)) + "\">" +
      (imageUrl !== ""
        ? "<img src=\"" + escapeStorePageHtml(buildStorePageImageUrl(imageUrl, 900)) + "\" alt=\"\" loading=\"lazy\" decoding=\"async\">"
        : "") +
      "<div class=\"imadake-card-body\">" +
        "<span class=\"imadake-pr\">" + escapeStorePageHtml(labels.imadakePr) + "</span>" +
        (headline !== ""
          ? "<p class=\"imadake-title\" lang=\"" + textLanguage + "\">" + escapeStorePageHtml(headline) + "</p>"
          : "") +
        (excerptText !== ""
          ? "<p class=\"imadake-excerpt\" lang=\"" + textLanguage + "\">" + escapeStorePageHtml(excerptText) + "</p>"
          : "") +
        (chips.length > 0
          ? "<div class=\"imadake-chips\">" +
            chips.map(function(chip) {
              return "<span>" + escapeStorePageHtml(chip) + "</span>";
            }).join("") +
            "</div>"
          : "") +
        languageNoteHtml +
        "<a class=\"imadake-read-more\" href=\"/?imadakePost=" +
          escapeStorePageHtml(encodeURIComponent(postId)) +
          "\" data-shop-action=\"imadake\">" +
          escapeStorePageHtml(labels.imadakeReadMore) +
        "</a>" +
      "</div>" +
    "</li>"
  );
}

// 投稿が無い時は見出しごと出さない(空見出しを作らない)。
function buildStorePageImadakeSectionHtml(posts, labels, language, nowMillis) {
  const cards =
    (Array.isArray(posts) ? posts : [])
      .map(function(post) {
        return buildStorePageImadakeCardHtml(post, labels, language, nowMillis);
      })
      .filter(function(html) { return html !== ""; });

  if (cards.length === 0) {
    return "";
  }

  return (
    "<section class=\"block\" id=\"imadake\" data-imadake-section><h2>" +
      escapeStorePageHtml(labels.headingImadake) +
    "</h2><ul class=\"imadake-list\">" +
      cards.join("") +
    "</ul></section>"
  );
}

// 全点検No.18｜鮮度の証明。店主の保存・公開・メニュー保存のうち一番新しい時刻から
// 「○時間前に店主が更新」を作る。表示は30日以内だけ(それより古い更新は出さない)。
// 時刻が無い・壊れている・未来すぎる場合は空文字。app.jsのgetStoreFreshnessTextと同じ判定。
const STORE_PAGE_FRESHNESS_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export function buildStoreFreshnessText(store, custom, labels, nowMillis) {
  const candidates = [
    store && store.updatedAt,
    store && store.publishedAt,
    custom && custom.updatedAt
  ]
    .map(function(value) { return typeof value === "string" ? Date.parse(value) : NaN; })
    .filter(function(value) { return Number.isFinite(value) && value > 0; });
  if (candidates.length === 0 || !labels) {
    return "";
  }
  const now = Number.isFinite(nowMillis) ? nowMillis : Date.now();
  const ageMs = now - Math.max.apply(null, candidates);
  if (ageMs < -60 * 60 * 1000 || ageMs > STORE_PAGE_FRESHNESS_MAX_AGE_MS) {
    return "";
  }
  const age = Math.max(0, ageMs);
  if (age < 60 * 60 * 1000) {
    return labels.freshnessWithinHour;
  }
  if (age < 24 * 60 * 60 * 1000) {
    return String(labels.freshnessHours).replace("{N}", String(Math.floor(age / (60 * 60 * 1000))));
  }
  const days = Math.floor(age / (24 * 60 * 60 * 1000));
  return days === 1
    ? labels.freshnessDay
    : String(labels.freshnessDays).replace("{N}", String(days));
}

// store：buildPublicStoreProfile の許可リストの形。custom：buildPublicStoreCustomProfile の形または null。
// options.nowMillis：今日の曜日の判定(試験用。省略時は今)。
export function buildStorePageHtml(storeId, store, custom, languageValue, options) {
  const language = readStorePageLanguage(languageValue);
  const labels = STORE_PAGE_LABELS[language];
  const pageUrl = buildStorePageUrl(storeId);
  const selfUrl = language === "ja" ? pageUrl : pageUrl + "?lang=" + language;
  const location = store.location || {};
  const areaText = buildAreaText(location, language);
  const categoryText = labels.category[store.categoryCode] || labels.category.other;
  const name = readText(store.storeName);
  // SEO改善(2026-12-11代表承認)｜titleにカテゴリ語を入れる。
  // 形式は「店名｜カテゴリ・エリア｜サイト名」で、カテゴリ・エリア・サイト名は
  // 表示言語に合わせる(英語は Onna Village, Okinawa / Machinau、繁體中文は沖繩縣恩納村)。
  // エリアが無い店舗は「店名｜カテゴリ｜サイト名」。
  const areaSeparator = language === "en" ? " · " : "・";
  const title =
    name + "｜" + categoryText + (areaText !== "" ? areaSeparator + areaText : "") + "｜" + labels.siteName;
  const fallbackDescription = language === "en"
    ? name + (areaText !== "" ? " (" + areaText + " · " + categoryText + ")" : " (" + categoryText + ")")
    : name + (areaText !== "" ? "（" + areaText + "・" + categoryText + "）" : "（" + categoryText + "）");
  const translatedDescriptionForMeta = language === "ja" ? "" : readStorePageTranslatedDescription(store, language);
  const description = buildStorePageDescription(
    translatedDescriptionForMeta !== ""
      ? translatedDescriptionForMeta
      : (language === "ja" ? store.description : ""),
    fallbackDescription
  );
  const photos = (store.photos || []).map(function(photo) { return photo && photo.url; }).filter(isSafeImageUrl);
  const image = photos.length > 0 ? photos[0] : STORE_PAGE_DEFAULT_IMAGE;
  const todayCode = readStorePageTodayCode(options && Number.isFinite(options.nowMillis) ? options.nowMillis : Date.now());
  const contact = store.contact || {};
  const telHref = buildTelHref(contact.phone);
  const reservationUrl = isSafeExternalUrl(contact.reservationUrl) ? contact.reservationUrl : "";
  const shopUrl = isSafeExternalUrl(contact.shopUrl) ? contact.shopUrl : "";
  const hasCoordinates = typeof location.latitude === "number" && typeof location.longitude === "number";
  const mapUrl = hasCoordinates
    ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(location.latitude + "," + location.longitude)
    : "";
  // 下部リンク「近くの『今』を見る」は、この店の街(都道府県＋市区町村)の表示へ飛ばす。
  // 街が分からない店舗はトップへ。自分の店の共有リンク(/?shop=)にはしない。
  const machinauUrl = readText(location.prefecture) !== "" && readText(location.city) !== ""
    ? "/?pref=" + encodeURIComponent(readText(location.prefecture)) + "&city=" + encodeURIComponent(readText(location.city))
    : "/";
  // マチナウ内決済（ハンドメイド限定）。options.payment は条件を満たす時だけ
  // サーバー（readPublicStorePayment）が渡す。無ければ購入ボタン・特商法表記は一切出さない。
  const payment =
    options && options.payment && options.payment.items && options.payment.legal
      ? options.payment
      : null;

  // ---- ファーストビュー：写真(1枚目)・種類と地域・店名 ----
  const eyebrow = categoryText + (areaText !== "" ? areaSeparator + areaText : "");
  const heroHtml = photos.length > 0
    ? "<div class=\"hero\">" +
        "<img src=\"" + escapeStorePageHtml(buildStorePageImageUrl(photos[0], 1200)) + "\" alt=\"" + escapeStorePageHtml(fillLabel(labels.photoAlt, { name: name, n: 1 })) + "\" fetchpriority=\"high\" decoding=\"async\">" +
        "<div class=\"hero-text\"><p class=\"eyebrow\">" + escapeStorePageHtml(eyebrow) + "</p><h1>" + escapeStorePageHtml(name) + "</h1></div>" +
      "</div>"
    : "<div class=\"hero no-photo\"><div class=\"hero-text\"><p class=\"eyebrow\">" + escapeStorePageHtml(eyebrow) + "</p><h1>" + escapeStorePageHtml(name) + "</h1></div></div>";

  // ---- すぐ下の操作：地図・電話・予約・共有(登録がある項目だけ) ----
  const quick = [];

  if (mapUrl !== "") {
    quick.push("<a class=\"primary\" href=\"" + escapeStorePageHtml(mapUrl) + "\" target=\"_blank\" rel=\"noopener\" data-quick=\"map\">" + STORE_PAGE_ICONS.map + escapeStorePageHtml(labels.actionMap) + "</a>");
  }

  if (telHref !== "") {
    quick.push("<a href=\"" + escapeStorePageHtml(telHref) + "\" data-quick=\"phone\">" + STORE_PAGE_ICONS.call + escapeStorePageHtml(labels.actionCall) + "</a>");
  }

  if (reservationUrl !== "") {
    quick.push("<a href=\"" + escapeStorePageHtml(reservationUrl) + "\" target=\"_blank\" rel=\"noopener noreferrer nofollow\" data-quick=\"reservation\">" + STORE_PAGE_ICONS.reserve + escapeStorePageHtml(labels.actionReserve) + "</a>");
  }

  if (shopUrl !== "") {
    quick.push("<a href=\"" + escapeStorePageHtml(shopUrl) + "\" target=\"_blank\" rel=\"noopener noreferrer nofollow\" data-quick=\"shop\">" + escapeStorePageHtml(labels.actionShop) + " ↗</a>");
  }

  quick.push("<a href=\"#share\" data-quick=\"share\">" + STORE_PAGE_ICONS.share + escapeStorePageHtml(labels.actionShare) + "</a>");

  const quickHtml = "<nav class=\"quick\" aria-label=\"" + escapeStorePageHtml(labels.quickNav) + "\">" + quick.join("") + "</nav>";

  const hasHours = !!(store.businessHours && store.businessHours.weekly);
  // 全点検No.16｜今日の行は臨時設定を反映した時間に判定を併記する。
  // 判定できないデータでは従来どおり曜日別の時間だけを出す。
  const businessStatus = hasHours
    ? evaluateStoreBusinessStatus(
        store.businessHours,
        store.specialHours,
        options && Number.isFinite(options.nowMillis) ? options.nowMillis : Date.now()
      )
    : null;
  const businessStatusText = buildStoreBusinessStatusText(businessStatus, labels);
  const todayHoursText = businessStatus
    ? businessStatus.todayRanges.length === 0
      ? businessStatus.special === "closed" ? labels.specialClosedShort : labels.closed
      : businessStatus.todayRanges.map(function(range) {
          return isAllDay(range) ? labels.allday : range.open + "–" + range.close;
        }).join(" / ")
    : hasHours && todayCode !== ""
      ? buildDayHoursText(store.businessHours, todayCode, labels)
      : "";
  const todayHtml = hasHours && todayCode !== ""
    ? "<p class=\"today-line\"><span class=\"label\">" + escapeStorePageHtml(labels.todayHours) + "</span><strong>" + escapeStorePageHtml(todayHoursText) + "</strong>" +
      (businessStatusText !== "" ? "<span>" + escapeStorePageHtml(businessStatusText) + "</span>" : "") +
      "</p>" +
      (businessStatusText !== "" ? "<p class=\"note\">" + escapeStorePageHtml(labels.statusNotice) + "</p>" : "")
    : "";

  // 全点検No.18｜鮮度は営業時間の有無にかかわらず、今日の行の下に1行だけ出す。
  const freshnessText = buildStoreFreshnessText(
    store,
    custom,
    labels,
    options && Number.isFinite(options.nowMillis) ? options.nowMillis : Date.now()
  );
  const freshnessHtml = freshnessText !== ""
    ? "<p class=\"note\">" + escapeStorePageHtml(freshnessText) + "</p>"
    : "";

  const sections = [];

  // ---- 全点検No.14｜その店の今だけ投稿(公開中・期限内だけ。無ければ見出しごと出さない) ----
  // 「今」が売りのため、紹介より前に置く。並びは新しい順(料金による優遇なし)。
  const imadakeSectionHtml = buildStorePageImadakeSectionHtml(
    options && options.imadakePosts,
    labels,
    language,
    options && Number.isFinite(options.nowMillis) ? options.nowMillis : Date.now()
  );

  if (imadakeSectionHtml !== "") {
    sections.push(imadakeSectionHtml);
  }

  // ---- 紹介(英語の表示は保存済みの訳があれば訳、無ければ原文) ----
  const originalDescription = readText(store.description);

  if (originalDescription !== "") {
    const translated = language === "ja" ? "" : readStorePageTranslatedDescription(store, language);
    const bodyHtml = translated !== ""
      ? "<p class=\"text lead\">" + escapeStorePageHtml(translated) + "</p><p class=\"note\">" + escapeStorePageHtml(labels.translatedNote) + "</p>"
      : "<p class=\"text lead\"" + (language === "ja" ? "" : " lang=\"ja\"") + ">" + escapeStorePageHtml(originalDescription) + "</p>";

    sections.push(buildSectionHtml(labels.headingAbout, "<div class=\"panel\">" + bodyHtml + "</div>"));
  }

  // ---- 写真(2枚目以降。2列グリッド・横長4:3で一覧表示) ----
  if (photos.length > 1) {
    sections.push(buildSectionHtml(
      labels.headingPhotos,
      "<div class=\"gallery\">" + photos.slice(1).map(function(url, index) {
        return "<img src=\"" + escapeStorePageHtml(buildStorePageImageUrl(url, 900)) + "\" alt=\"" + escapeStorePageHtml(fillLabel(labels.photoAlt, { name: name, n: index + 2 })) + "\" loading=\"lazy\" decoding=\"async\">";
      }).join("") + "</div>"
    ));
  }

  const jaAttribute = language === "ja" ? "" : " lang=\"ja\"";

  if (custom && readText(custom.story) !== "") {
    const translatedStory = language === "ja"
      ? ""
      : readStorePageTranslatedText(store.storyTranslations, language, custom.story);
    const storyBodyHtml = translatedStory !== ""
      ? "<p class=\"text\">" + escapeStorePageHtml(translatedStory) + "</p><p class=\"note\">" + escapeStorePageHtml(labels.translatedNote) + "</p>"
      : "<p class=\"text\"" + jaAttribute + ">" + escapeStorePageHtml(readText(custom.story)) + "</p>";
    sections.push(buildSectionHtml(
      labels.headingStory,
      "<div class=\"story\">" + storyBodyHtml + "</div>"
    ));
  }

  // 空の行(名前・説明・価格・写真のどれも無い項目)だけでは見出しを出さない。
  // 決済の購入ボタンが付く項目は、元の並びの番号を保ったまま表示対象にする。
  const displayMenuItems = (custom && Array.isArray(custom.menuItems) ? custom.menuItems : [])
    .map(function(item, itemIndex) { return { item: item || {}, itemIndex: itemIndex }; })
    .filter(function(entry) {
      const item = entry.item;
      return readText(item.name) !== "" ||
        readText(item.description) !== "" ||
        readText(item.priceText) !== "" ||
        isSafeImageUrl(item.photoUrl) ||
        !!(payment && payment.items && payment.items[entry.itemIndex]);
    });

  if (displayMenuItems.length > 0) {
    let anyAllergens = false;
    // 外国語表示の時は、保存済みの訳がある項目は訳だけを表示する(日本語原文は併記しない)。
    // 対応づけは項目の原文ハッシュ。訳が無い・原文が変わった項目は日本語だけ。
    // 訳の説明文が空で原文に説明がある時は、情報を落とさないよう原文の説明だけ残す。
    const menuTranslationEntries =
      language !== "ja" && store.menuTranslations && Array.isArray(store.menuTranslations[language])
        ? store.menuTranslations[language]
        : [];
    const menuHtml = displayMenuItems.map(function(entry) {
      const item = entry.item;
      const itemIndex = entry.itemIndex;
      const allergenCodes = (Array.isArray(item.allergens) ? item.allergens : []).filter(function(code) { return !!labels.allergen[code]; });
      let allergenHtml = "";
      if (allergenCodes.length > 0) {
        anyAllergens = true;
        allergenHtml = "<div class=\"allergens\"><p class=\"allergens-label\">" + escapeStorePageHtml(labels.allergensHeading) + "</p><ul class=\"tags\">" +
          allergenCodes.map(function(code) { return "<li>" + escapeStorePageHtml(labels.allergen[code]) + "</li>"; }).join("") +
          "</ul></div>";
      }
      let displayName = readText(item.name);
      let displayDescription = readText(item.description);
      let nameLangAttribute = language === "ja" ? "" : " lang=\"ja\"";
      let descriptionLangAttribute = nameLangAttribute;
      if (menuTranslationEntries.length > 0) {
        const itemHash = computeStoreMenuItemSourceHash(readText(item.name), readText(item.description));
        const translated = menuTranslationEntries.find(function(entry) { return entry && entry.sourceHash === itemHash && readText(entry.name) !== ""; });
        if (translated) {
          displayName = readText(translated.name);
          nameLangAttribute = "";
          if (readText(translated.description) !== "") {
            displayDescription = readText(translated.description);
            descriptionLangAttribute = "";
          }
        }
      }
      let paymentHtml = "";
      const paymentItem = payment ? payment.items[itemIndex] : null;
      if (paymentItem && Number.isInteger(paymentItem.salePriceJpy)) {
        const priceText = labels.paymentPriceTaxIncluded.replace(
          "{PRICE}", paymentItem.salePriceJpy.toLocaleString("ja-JP")
        );
        const shippingText = paymentItem.shippingJpy > 0
          ? labels.paymentShipping.replace("{SHIPPING}", paymentItem.shippingJpy.toLocaleString("ja-JP"))
          : labels.paymentShippingIncluded;
        const checkoutUrl = "/checkout.html?store=" + encodeURIComponent(storeId) +
          "&item=" + itemIndex + (language === "ja" ? "" : "&lang=" + language);
        paymentHtml =
          "<p class=\"payment-price\">" + escapeStorePageHtml(priceText) +
          "（" + escapeStorePageHtml(shippingText) + "）</p>" +
          "<p class=\"payment-note\">" + escapeStorePageHtml(labels.paymentLegalLeadTime) +
          "：" + escapeStorePageHtml(readText(payment.legal.shippingLeadTime)) + "</p>" +
          "<p class=\"payment-note\">" + escapeStorePageHtml(labels.paymentLegalReturn) +
          "：" + escapeStorePageHtml(readText(payment.legal.returnPolicy)) + "</p>" +
          "<div class=\"button-row\"><a class=\"button primary\" href=\"" +
          escapeStorePageHtml(checkoutUrl) + "\" data-payment-buy=\"" + itemIndex + "\">" +
          escapeStorePageHtml(labels.paymentBuy) + "</a>" +
          "<a class=\"button\" href=\"#store-payment-legal\">" +
          escapeStorePageHtml(labels.paymentLegalLink) + "</a></div>";
      }
      return (
        "<li>" +
          (isSafeImageUrl(item.photoUrl) ? "<img src=\"" + escapeStorePageHtml(buildStorePageImageUrl(item.photoUrl, 300)) + "\" alt=\"" + escapeStorePageHtml(fillLabel(labels.menuPhotoAlt, { name: displayName, n: "" })) + "\" loading=\"lazy\" decoding=\"async\">" : "") +
          "<div class=\"item\"><div class=\"head\"><p class=\"name\"" + nameLangAttribute + ">" + escapeStorePageHtml(displayName) + "</p>" +
          (readText(item.priceText) !== "" ? "<p class=\"price\">" + escapeStorePageHtml(formatStorePageMenuPrice(item.priceText, language)) + "</p>" : "") + "</div>" +
          (displayDescription !== "" ? "<p class=\"desc\"" + descriptionLangAttribute + ">" + escapeStorePageHtml(displayDescription) + "</p>" : "") +
          allergenHtml +
          paymentHtml +
          "</div>" +
        "</li>"
      );
    }).join("");
    sections.push(buildSectionHtml(
      store.categoryCode === "lodging"
        ? labels.headingRooms
        : store.categoryCode === "handmade"
          ? labels.headingWorks
          : store.categoryCode === "sightseeing_experience"
            ? labels.headingExperiencePlans
            : store.categoryCode === "fitness"
              ? labels.headingLessons
              : store.categoryCode === "pet_service"
                ? labels.headingPetPlans
                : store.categoryCode === "photo"
                ? labels.headingPhotoPlans
                : store.categoryCode === "lessons"
                  ? labels.headingLessonCourses
                  : store.categoryCode === "rental"
                    ? labels.headingRentalFees
                    : store.categoryCode === "spiritual"
                      ? labels.headingSpiritualMenu
                      : labels.headingMenu,
      "<ul class=\"menu\">" + menuHtml + "</ul>" +
      (anyAllergens ? "<p class=\"note\">" + escapeStorePageHtml(labels.menuAllergyNote) + "</p>" : "")
    ));
  }

  // ---- マチナウ内決済の特商法表記（購入ボタンが出る時だけ） ----
  if (payment) {
    const legal = payment.legal;
    const legalRows = [
      [labels.paymentLegalSeller, readText(legal.sellerName)],
      [labels.paymentLegalAddress,
        legal.disclosureMode === "on_request" ? labels.paymentLegalOnRequest : readText(legal.address)],
      [labels.paymentLegalPhone,
        legal.disclosureMode === "on_request" ? labels.paymentLegalOnRequest : readText(legal.phone)],
      [labels.paymentLegalEmail, readText(legal.contactEmail)],
      [labels.paymentLegalLeadTime, readText(legal.shippingLeadTime)],
      [labels.paymentLegalReturn, readText(legal.returnPolicy)]
    ].filter(function(row) { return row[1] !== ""; });
    sections.push(buildSectionHtml(
      labels.paymentLegalHeading,
      "<div class=\"panel\"><table class=\"hours\">" +
        legalRows.map(function(row) {
          return "<tr><th scope=\"row\">" + escapeStorePageHtml(row[0]) + "</th><td" +
            jaAttribute + ">" + escapeStorePageHtml(row[1]) + "</td></tr>";
        }).join("") +
        "</table><p class=\"note\">" + escapeStorePageHtml(labels.paymentSellerNote) + "</p></div>",
      "store-payment-legal"
    ));
  }

  const translatedHoursNote = language === "ja" || !store.businessHours
    ? ""
    : readStorePageTranslatedText(store.hoursNoteTranslations, language, store.businessHours.note);
  const hoursHtml = buildHoursRowsHtml(store.businessHours, labels, todayCode, translatedHoursNote);

  if (hoursHtml !== "") {
    sections.push(buildSectionHtml(
      labels.headingHours,
      "<div class=\"panel\">" + hoursHtml + "<p class=\"note\">" + escapeStorePageHtml(labels.hoursNotice) + "</p></div>"
    ));
  }

  // ---- 宿泊の案内(カテゴリ「宿泊」・登録がある時だけ) ----
  const lodgingHtml = buildLodgingRowsHtml(store, labels, language);

  if (lodgingHtml !== "") {
    sections.push(buildSectionHtml(
      labels.headingLodging,
      "<div class=\"panel\">" + lodgingHtml + "</div>"
    ));
  }

  // ---- 工房の案内(カテゴリ「ハンドメイド・工房」・登録がある時だけ) ----
  const handmadeHtml = buildHandmadeRowsHtml(store, labels, language);

  if (handmadeHtml !== "") {
    sections.push(buildSectionHtml(
      labels.headingHandmade,
      "<div class=\"panel\">" + handmadeHtml + "</div>"
    ));
  }

  // ---- カテゴリ別細分化の案内(該当カテゴリ・登録がある時だけ) ----
  const categoryGuide = buildCategoryGuideHtml(store, labels, language);

  if (categoryGuide) {
    sections.push(buildSectionHtml(
      categoryGuide.heading,
      "<div class=\"panel\">" + categoryGuide.html + "</div>"
    ));
  }

  // ---- 所在地(住所は日本語のまま。英語の表示は C案の案内を添える) ----
  // 表示だけ先頭の国名(日本、)を取り除く。保存データと構造化データはそのまま(代表決定 2026-11-17)。
  const addressText = readText(location.formattedAddress).replace(/^(日本|Japan)[、,\s]+/, "") || areaText;
  sections.push(buildSectionHtml(
    location.locationMode === "mobile" ? labels.headingActivityArea : labels.headingLocation,
    "<div class=\"panel\">" +
      (labels.addressNote !== "" ? "<span class=\"address-note\">" + escapeStorePageHtml(labels.addressNote) + "</span>" : "") +
      "<p class=\"text\"" + jaAttribute + ">" + escapeStorePageHtml(addressText) + "</p>" +
      (mapUrl !== "" ? "<div class=\"button-row\"><a class=\"button primary\" href=\"" + escapeStorePageHtml(mapUrl) + "\" target=\"_blank\" rel=\"noopener\" data-shop-action=\"map\">" + escapeStorePageHtml(labels.openMap) + "</a></div>" : "") +
    "</div>"
  ));

  // ---- お店の情報：支払い方法・設備・対応言語(登録がある項目だけ) ----
  const facts = [];
  const payments = (store.paymentMethodCodes || []).map(function(code) { return labels.payment[code]; }).filter(Boolean);
  const features = (store.featureCodes || []).map(function(code) { return labels.feature[code]; }).filter(Boolean);
  const businessFormCodes = Array.isArray(store.businessFormCodes) ? store.businessFormCodes : [];
  const businessForms = businessFormCodes.map(function(code) { return labels.businessForm[code]; }).filter(Boolean);
  const languageNames = (contact.supportedLanguageCodes || [])
    .map(function(code) { return readLanguageDisplayName(code, language); })
    .filter(function(name) { return readText(name) !== ""; });

  if (businessForms.length > 0) {
    let businessFormNotes = "";

    if (businessFormCodes.some(function(code) { return code === "mobile_vendor" || code === "event_booth" || code === "street_spot"; })) {
      businessFormNotes += "<p class=\"note\">" + escapeStorePageHtml(labels.businessFormLocationNote) + "</p>";
    }

    if (businessFormCodes.includes("visiting_service")) {
      businessFormNotes += "<p class=\"note\">" + escapeStorePageHtml(labels.businessFormVisitingNote) + "</p>";
    }

    facts.push("<div><h3>" + escapeStorePageHtml(labels.headingBusinessForm) + "</h3>" + buildTagListHtml(businessForms) + businessFormNotes + "</div>");
  }

  if (payments.length > 0) {
    facts.push("<div><h3>" + escapeStorePageHtml(labels.headingPayment) + "</h3>" + buildTagListHtml(payments) + "</div>");
  }

  if (features.length > 0) {
    facts.push("<div><h3>" + escapeStorePageHtml(labels.headingFeatures) + "</h3>" + buildTagListHtml(features) + "</div>");
  }

  if (languageNames.length > 0) {
    facts.push("<div><h3>" + escapeStorePageHtml(labels.headingLanguages) + "</h3>" + buildTagListHtml(languageNames) + "</div>");
  }

  if (facts.length > 0) {
    sections.push(buildSectionHtml(labels.headingInfo, "<div class=\"panel facts\">" + facts.join("") + "</div>"));
  }

  // ---- 電話・予約・公式サイト・SNS・有料の追加リンク(登録がある項目だけ) ----
  const contactRows = [];

  if (telHref !== "") {
    contactRows.push(
      "<li><a href=\"" + escapeStorePageHtml(telHref) + "\" data-contact=\"phone\"><span class=\"label\">" + escapeStorePageHtml(labels.phone) + "</span>" + escapeStorePageHtml(readText(contact.phone)) + "</a></li>"
    );
  }

  if (reservationUrl !== "") {
    contactRows.push(
      "<li><a href=\"" + escapeStorePageHtml(reservationUrl) + "\" target=\"_blank\" rel=\"noopener noreferrer nofollow\" data-contact=\"reservation\">" +
      escapeStorePageHtml(labels.reservation) + "</a></li>"
    );
  }

  if (shopUrl !== "") {
    contactRows.push(
      "<li><a href=\"" + escapeStorePageHtml(shopUrl) + "\" target=\"_blank\" rel=\"noopener noreferrer nofollow\" data-contact=\"shop\">" +
      escapeStorePageHtml(labels.shopExternal) + " ↗</a></li>"
    );
  }

  if (isSafeExternalUrl(store.websiteUrl)) {
    contactRows.push(
      "<li><a href=\"" + escapeStorePageHtml(store.websiteUrl) + "\" target=\"_blank\" rel=\"noopener noreferrer\" data-contact=\"website\">" +
      escapeStorePageHtml(labels.website) + "</a></li>"
    );
  }

  (contact.socialLinks || []).forEach(function(link) {
    if (link && isSafeExternalUrl(link.url)) {
      contactRows.push(
        "<li><a href=\"" + escapeStorePageHtml(link.url) + "\" target=\"_blank\" rel=\"noopener noreferrer nofollow\" data-contact=\"social\">" +
        escapeStorePageHtml(labels.social[link.type] || labels.social.other) + "</a></li>"
      );
    }
  });

  // 有料の追加リンク(利用権限がある間だけ)。同じ見た目のボタンで並べる。
  if (custom && Array.isArray(custom.links)) {
    custom.links.forEach(function(link) {
      if (isSafeHttpsUrl(link.url)) {
        contactRows.push(
          "<li><a href=\"" + escapeStorePageHtml(link.url) + "\" target=\"_blank\" rel=\"noopener\" data-contact=\"link\"" + jaAttribute + ">" +
          escapeStorePageHtml(readText(link.label) || labels.linkType[link.type] || labels.linkType.other) + "</a></li>"
        );
      }
    });
  }

  if (contactRows.length > 0) {
    sections.push(buildSectionHtml(labels.headingContact, "<ul class=\"contact\">" + contactRows.join("") + "</ul>", "contact"));
  }

  // ---- 共有：固定の URL(選んでコピーできる)と LINE・X の共有の画面へのリンク ----
  const shareText = name + "｜" + labels.siteName;
  const shareQrSvg = buildQrCodeSvg(pageUrl, labels.shareQrCaption);
  sections.push(buildSectionHtml(
    labels.headingShare,
    "<div class=\"panel\"><p class=\"note\" style=\"margin-top:0\">" + escapeStorePageHtml(labels.shareNote) + "</p>" +
      (shareQrSvg !== "" ? shareQrSvg + "<p class=\"share-qr-caption\">" + escapeStorePageHtml(labels.shareQrCaption) + "</p>" : "") +
      "<code class=\"share-url\">" + escapeStorePageHtml(pageUrl) + "</code>" +
      "<div class=\"button-row share-buttons\">" +
        "<button type=\"button\" class=\"button primary\" data-share-native data-share-url=\"" + escapeStorePageHtml(pageUrl) + "\" data-share-text=\"" + escapeStorePageHtml(shareText) + "\" data-share-label=\"" + escapeStorePageHtml(labels.shareNative) + "\" data-share-copied=\"" + escapeStorePageHtml(labels.shareCopied) + "\">" + escapeStorePageHtml(labels.shareNative) + "</button>" +
        "<a class=\"button\" href=\"https://social-plugins.line.me/lineit/share?url=" + escapeStorePageHtml(encodeURIComponent(pageUrl)) + "\" target=\"_blank\" rel=\"noopener noreferrer\" data-share=\"line\">" + escapeStorePageHtml(labels.shareLine) + "</a>" +
        "<a class=\"button\" href=\"https://www.threads.net/intent/post?text=" + escapeStorePageHtml(encodeURIComponent(shareText + " " + pageUrl)) + "\" target=\"_blank\" rel=\"noopener noreferrer\" data-share=\"threads\">" + escapeStorePageHtml(labels.shareThreads) + "</a>" +
        "<a class=\"button\" href=\"https://twitter.com/intent/tweet?url=" + escapeStorePageHtml(encodeURIComponent(pageUrl)) + "&amp;text=" + escapeStorePageHtml(encodeURIComponent(shareText)) + "\" target=\"_blank\" rel=\"noopener noreferrer\" data-share=\"x\">" + escapeStorePageHtml(labels.shareX) + "</a>" +
      "</div></div>",
    "share"
  ));

  return `<!DOCTYPE html>
<html lang="${language}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <!-- Google tag (gtag.js)｜2026-12-20 店舗専用ページの閲覧・行動計測。他ページ(index.html等)と
       同じ測定ID・同じ形で、本番ドメイン(machinau.jp・imamiru-web.vercel.app)だけで読み込む。
       Preview・localhost では読み込まず gtag も定義しない。config でページ閲覧も計測される。 -->
  <script>
    (function () {
      if (location.hostname !== "machinau.jp" && location.hostname !== "imamiru-web.vercel.app") {
        return;
      }
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { dataLayer.push(arguments); };
      gtag("js", new Date());
      gtag("config", "G-PGM7GNVQX8");
      var gaScript = document.createElement("script");
      gaScript.async = true;
      gaScript.src = "https://www.googletagmanager.com/gtag/js?id=G-PGM7GNVQX8";
      document.head.appendChild(gaScript);
    })();
  </script>
  ${language !== "ja" ? "<meta name=\"robots\" content=\"noindex\">" : ""}
  <title>${escapeStorePageHtml(title)}</title>
  <meta name="description" content="${escapeStorePageHtml(description)}">
  <link rel="canonical" href="${escapeStorePageHtml(pageUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${escapeStorePageHtml(labels.siteName)}">
  <meta property="og:locale" content="${language === "en" ? "en_US" : language === "zh-TW" ? "zh_TW" : language === "ko" ? "ko_KR" : "ja_JP"}">
  <meta property="og:title" content="${escapeStorePageHtml(title)}">
  <meta property="og:description" content="${escapeStorePageHtml(description)}">
  <meta property="og:url" content="${escapeStorePageHtml(pageUrl)}">
  <meta property="og:image" content="${escapeStorePageHtml(image)}">
  <meta name="twitter:card" content="${photos.length > 0 ? "summary_large_image" : "summary"}">
  <meta name="twitter:title" content="${escapeStorePageHtml(title)}">
  <meta name="twitter:description" content="${escapeStorePageHtml(description)}">
  <meta name="twitter:image" content="${escapeStorePageHtml(image)}">
  <meta name="theme-color" content="#0788c9">
  <link rel="icon" type="image/png" href="/favicon.png?v=2">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <script type="application/ld+json">${buildStructuredData(store, custom, pageUrl)}</script>
  <style>${STORE_PAGE_STYLE}</style>
</head>
<body>
  <header class="site">
    <a class="brand" href="/">${escapeStorePageHtml(labels.siteName)}</a>
    ${buildLanguageNavHtml(storeId, language)}
  </header>
  <main data-store-page="${escapeStorePageHtml(storeId)}" data-self-url="${escapeStorePageHtml(selfUrl)}">
    ${heroHtml}
    ${quickHtml}
    ${todayHtml}
    ${freshnessHtml}
    ${sections.join("\n    ")}
    <div class="actions">
      <a class="primary" href="${escapeStorePageHtml(machinauUrl)}">${escapeStorePageHtml(labels.openMachinau)}</a>
    </div>
  </main>
  ${buildFooterHtml(labels)}
  <script>
  (function () {
    // 店舗専用ページの行動計測(2026-12-20)｜電話・地図・予約・購入・共有・公式サイト・SNS等の
    // クリックで shop_action_click を送る(shop_id と action 種別だけ。電話番号・URL等の
    // 個人情報は送らない)。gtag 未ロード(Preview等)・送信失敗でも本体の動きに影響させない。
    document.addEventListener("click", function (event) {
      var target = event.target;
      if (!target || !target.closest || typeof gtag !== "function") { return; }
      var el = target.closest("[data-quick],[data-contact],[data-share],[data-share-native],[data-payment-buy],[data-shop-action]");
      if (!el) { return; }
      var raw = el.getAttribute("data-quick") || el.getAttribute("data-contact") || el.getAttribute("data-shop-action") || "";
      var actions = {
        phone: "phone", map: "map", reservation: "reservation", shop: "purchase",
        share: "share", website: "website", social: "social", link: "link",
        imadake: "imadake_read_more"
      };
      var action = actions[raw] || (el.hasAttribute("data-payment-buy") ? "purchase" : "share");
      var main = document.querySelector("main[data-store-page]");
      try {
        gtag("event", "shop_action_click", {
          shop_id: main ? main.getAttribute("data-store-page") : "",
          action: action,
          transport_type: "beacon"
        });
      } catch (error) { /* 計測の失敗で本体を止めない */ }
    });
    // 今だけ投稿は期限を過ぎたら消す(共有キャッシュで古いHTMLが残っても期限切れを出さない)。
    // 全部消えたら見出しごと消す。CV・課金の記録はここではしない(「続きを見る」の遷移先で記録)。
    function hideExpiredImadake() {
      var section = document.querySelector("[data-imadake-section]");
      if (!section) { return; }
      var now = Date.now();
      var visible = 0;
      section.querySelectorAll("[data-imadake-post]").forEach(function (card) {
        var expiresAt = Date.parse(card.getAttribute("data-imadake-expires-at") || "");
        if (Number.isFinite(expiresAt) && expiresAt <= now) {
          card.remove();
        } else {
          visible++;
        }
      });
      if (visible === 0) { section.remove(); }
    }
    hideExpiredImadake();
    setInterval(hideExpiredImadake, 60000);
    document.addEventListener("click", function (event) {
      var target = event.target;
      var button = target && target.closest ? target.closest("[data-share-native]") : null;
      if (!button) { return; }
      var url = button.getAttribute("data-share-url") || location.href;
      var text = button.getAttribute("data-share-text") || document.title;
      if (navigator.share) {
        navigator.share({ title: document.title, text: text, url: url }).catch(function () {});
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          var original = button.getAttribute("data-share-label") || button.textContent;
          button.textContent = button.getAttribute("data-share-copied") || original;
          setTimeout(function () { button.textContent = original; }, 2000);
        }).catch(function () {});
      }
    });
  })();
  </script>
</body>
</html>
`;
}

// 存在しない・非公開・退会済みなどの終了表示(区別しない)。kind "unavailable" は読み取りの失敗(一時的)。
export function buildStorePageEndHtml(languageValue, kind) {
  const language = readStorePageLanguage(languageValue);
  const labels = STORE_PAGE_LABELS[language];
  const heading = kind === "unavailable" ? labels.unavailableTitle : labels.notFoundTitle;
  const body = kind === "unavailable" ? labels.unavailableBody : labels.notFoundBody;

  return `<!DOCTYPE html>
<html lang="${language}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>${escapeStorePageHtml(heading)}｜${escapeStorePageHtml(labels.siteName)}</title>
  <link rel="icon" type="image/png" href="/favicon.png?v=2">
  <style>${STORE_PAGE_STYLE}</style>
</head>
<body>
  <header class="site">
    <a class="brand" href="/">${escapeStorePageHtml(labels.siteName)}</a>
  </header>
  <main>
    <section class="block">
      <h1>${escapeStorePageHtml(heading)}</h1>
      <p>${escapeStorePageHtml(body)}</p>
      <p><a href="/">${escapeStorePageHtml(labels.backToTop)}</a></p>
    </section>
  </main>
</body>
</html>
`;
}

// 1店舗を、旅行者向けの一覧と同じ条件で読む(公開中でなければ null)。有料の内容は利用権限がある時だけ。
export async function readPublicStorePage(database, storeId, deps) {
  if (!isStorePageId(storeId)) {
    return null;
  }

  const store = await readPublicStoreProfileForShare(database, storeId, { includeContact: true, includeDescriptionTranslations: ["en", "zh-TW", "ko"], includeMenuTranslations: ["en", "zh-TW", "ko"], includeTextTranslations: ["en", "zh-TW", "ko"] });

  // 2026-12-16｜無料オーナーカードには専用アドレスが無い(モーダル表示のみ)。
  if (!store || store.planTier === "free") {
    return null;
  }

  let custom = null;

  if (deps && typeof deps.readPublicStoreCustomProfiles === "function") {
    try {
      const customByStore = await deps.readPublicStoreCustomProfiles(database, [storeId]);
      custom = customByStore.get(storeId) || null;
    } catch (customError) {
      // 有料の内容を読めない時も、店舗の基本の情報は表示する(一覧と同じ)。
      console.error("店舗ページ：カスタマイズの読み取りエラー：", customError && customError.message);
    }
  }

  let payment = null;

  if (deps && typeof deps.readPublicStorePayment === "function") {
    try {
      payment = await deps.readPublicStorePayment(database, storeId);
    } catch (paymentError) {
      // 決済情報を読めない時は購入ボタンを出さない（店舗ページ自体は表示する）。
      console.error("店舗ページ：決済情報の読み取りエラー：", paymentError && paymentError.message);
      payment = null;
    }
  }

  // 全点検No.14｜その店の今だけ投稿(公開中・期限内だけの公開プレビュー)。
  let imadakePosts = [];

  if (deps && typeof deps.readPublicImadakePostsForStore === "function") {
    try {
      imadakePosts = await deps.readPublicImadakePostsForStore(database, storeId);
    } catch (imadakeError) {
      // 今だけ投稿を読めない時も、店舗ページ自体は表示する(見出しごと出さない)。
      console.error("店舗ページ：今だけ投稿の読み取りエラー：", imadakeError && imadakeError.message);
      imadakePosts = [];
    }
  }

  return { store: store, custom: custom, payment: payment, imadakePosts: imadakePosts };
}

function sendStorePageEnd(response, status, language, kind) {
  response.setHeader("Content-Type", "text/html; charset=utf-8");
  response.setHeader("Cache-Control", kind === "unavailable" ? "no-store" : STORE_PAGE_CACHE_CONTROL);
  response.setHeader("X-Robots-Tag", "noindex");

  return response.status(status).send(buildStorePageEndHtml(language, kind));
}

// GET mode=renderStorePage&storeId=&lang=
// 外国語表示に必要な訳(紹介文・ストーリー・営業時間注記・メニュー)のどれかが欠けているか。
// メニューは項目ごとの原文ハッシュで対応づけるため、名前がある項目のうち
// 訳が無いものが1つでもあれば欠けているとみなす(紹介文等の訳が揃っていても、
// メニューだけ未翻訳のままにならないようにする)。
function storePageTranslationMissing(page, language) {
  const store = page.store || {};
  const custom = page.custom || {};
  const menuItems = Array.isArray(custom.menuItems) ? custom.menuItems : [];
  const menuEntries =
    store.menuTranslations && Array.isArray(store.menuTranslations[language])
      ? store.menuTranslations[language]
      : [];
  const menuMissing = menuItems.some(function(item) {
    const sourceItem = item || {};
    // 生成側は名前が空の項目を翻訳対象にしないため、要否判定も名前がある項目だけを見る。
    if (readText(sourceItem.name) === "") {
      return false;
    }
    const itemHash = computeStoreMenuItemSourceHash(
      readText(sourceItem.name),
      readText(sourceItem.description)
    );
    return !menuEntries.some(function(entry) {
      return entry && entry.sourceHash === itemHash && readText(entry.name) !== "";
    });
  });
  return (
    (readText(store.description) !== "" &&
      readStorePageTranslatedDescription(store, language) === "") ||
    (readText(custom.story) !== "" &&
      readStorePageTranslatedText(store.storyTranslations, language, custom.story) === "") ||
    (store.businessHours &&
      readText(store.businessHours.note) !== "" &&
      readStorePageTranslatedText(store.hoursNoteTranslations, language, store.businessHours.note) === "") ||
    menuMissing
  );
}

export async function handleRenderStorePage(request, response, deps) {
  const query = request.query || {};
  const storeId = typeof query.storeId === "string" ? query.storeId.trim() : "";
  const language = readStorePageLanguage(query.lang);

  // 共有リンクの形(sp_{storeId})で開かれた時は、正式な URL へ移す。
  if (storeId.indexOf(PUBLIC_STORE_ID_PREFIX) === 0 && isStorePageId(storeId.slice(PUBLIC_STORE_ID_PREFIX.length))) {
    const target = STORE_PAGE_PATH_PREFIX + encodeURIComponent(storeId.slice(PUBLIC_STORE_ID_PREFIX.length)) + (language === "ja" ? "" : "?lang=" + language);

    response.setHeader("Location", target);
    response.setHeader("Cache-Control", STORE_PAGE_CACHE_CONTROL);
    return response.status(301).send("");
  }

  if (!isStorePageId(storeId)) {
    return sendStorePageEnd(response, 404, language, "not_found");
  }

  let page = null;

  try {
    page = await readPublicStorePage(deps.getFirestore(deps.getFirebaseAdminApp()), storeId, deps);
  } catch (error) {
    console.error("店舗ページ：読み取りエラー：", error && error.message);
    return sendStorePageEnd(response, 503, language, "unavailable");
  }

  if (!page) {
    return sendStorePageEnd(response, 404, language, "not_found");
  }

  // 外国語表示で紹介文・ストーリー・営業時間注記・メニューの訳がまだ無い時は、
  // ここで生成を頼んでから描く(TOPのカード表示を待たない。生成は
  // storeProfileTranslationGet と同じ上限・生成権で守る。失敗時は原文のまま)。
  if (
    language !== "ja" &&
    deps &&
    typeof deps.ensureStorePageTranslation === "function" &&
    storePageTranslationMissing(page, language)
  ) {
    try {
      await deps.ensureStorePageTranslation(request, storeId, language);
      const refreshed = await readPublicStorePage(
        deps.getFirestore(deps.getFirebaseAdminApp()), storeId, deps
      );
      if (refreshed) {
        page = refreshed;
      }
    } catch (translationError) {
      console.error("店舗ページ：翻訳生成エラー：", translationError && translationError.message);
    }
  }

  response.setHeader("Content-Type", "text/html; charset=utf-8");
  response.setHeader("Cache-Control", STORE_PAGE_CACHE_CONTROL);

  if (language !== "ja") {
    response.setHeader("X-Robots-Tag", "noindex");
  }

  return response.status(200).send(
    buildStorePageHtml(storeId, page.store, page.custom, language, { payment: page.payment, imadakePosts: page.imadakePosts })
  );
}

// sitemap 用：公開中の店舗ページの URL(旅行者向けの一覧と同じ判定)。
export function buildStorePageSitemapEntries(stores) {
  return (stores || [])
    .filter(function(store) { return !store || store.planTier !== "free"; })
    .map(function(store) {
      const id = store && typeof store.id === "string" && store.id.indexOf(PUBLIC_STORE_ID_PREFIX) === 0
        ? store.id.slice(PUBLIC_STORE_ID_PREFIX.length)
        : "";

      const publishedDate = store && typeof store.publishedAt === "string" && /^\d{4}-\d{2}-\d{2}/.test(store.publishedAt)
        ? store.publishedAt.slice(0, 10)
        : null;

      return id !== "" ? { loc: buildStorePageUrl(id), lastmod: publishedDate } : null;
    })
    .filter(function(entry) { return !!entry && entry.loc !== ""; });
}
