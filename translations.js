// マチナウ Ver1.7｜固定UI文言専用の翻訳辞書(translations.js)
//
// このファイルが扱うのは画面の「固定UI文言」だけです。
// 店舗投稿・運営投稿・地域おすすめ等、Firestoreに保存された本文(title/content/
// shopName/area等)は絶対にここで扱いません。日本語を正本として、翻訳せず
// そのまま表示し続けます。
//
// category / area / sourceType / postType / authorType / selectedCategory
// といった内部判定用の値は、この辞書とは完全に別物であり、一切変更しません。
// このファイルはあくまで「画面に見せるラベル文字列」だけを言語別に保持します。
//
// 対応言語は ja / en / zh-TW / ko の4つです（全点検No.22、2026-12-26に韓国語を追加）。

const MACHINAU_TRANSLATIONS = {
  // トップ画面再設計 STEP3｜旧ヒーロー(hero_heading等、下記に残置)を
  // 廃止し、現在地セクションより前に置いた新しいオープニングの1行。
  // STEP4で実写バナー画像に置き換えたためHTML上の参照は無くなったが、
  // 将来言語ごとのメインコピーをHTML側で表示する余地を残すため残置する。
  opening_heading: {
    ja: "マチナウ、現在の街を見てみよう！",
    en: "Machinau — let's see your city right now!",
    "zh-TW": "Machinau，一起來看看目前這座城市吧！",
    ko: "Machinau, 지금 이 거리를 살펴보세요!"
  },

  // 全点検No.19｜トップのtitle/meta（検索・SNS共有用）。日本語はindex.htmlの
  // 静的HTMLと完全一致させる（head内の早期スクリプト・app.jsが言語切替時に使う）。
  // 順位の約束はしない。文言を変える時はindex.html側も必ず揃えること。
  top_page_title: {
    ja: "マチナウ｜今、何が起きているかを見つけよう",
    en: "Machinau | Discover what's happening in town right now",
    "zh-TW": "Machinau｜發現這座城市現在正在發生的事",
    ko: "Machinau｜지금 무슨 일이 일어나고 있는지 찾아보세요"
  },

  top_meta_description: {
    ja: "街の「今」がわかる案内所。今いる場所の近くで楽しめるお店・観光・体験、今だけの情報、街のスレッドと掲示板、旅のヒントになる読み物まで。沖縄からエリア拡大中。",
    en: "A guide to what's happening in town right now. Shops, sightseeing and experiences near you, today's limited-time finds, local threads and boards, and stories for your trip. Starting in Okinawa and expanding area by area.",
    "zh-TW": "掌握城市「現在」的指南。就在你附近的店家、觀光與體驗、今日限定資訊、在地討論與留言板，以及旅程靈感文章。從沖繩出發，逐步擴大到更多地區。",
    ko: "거리의 ‘지금’을 알 수 있는 안내소. 지금 있는 곳 근처에서 즐길 수 있는 가게·관광·체험, 지금만 볼 수 있는 정보, 거리 스레드와 게시판, 여행 힌트가 되는 읽을거리까지. 오키나와에서 지역을 넓혀가고 있습니다."
  },

  // トップ画面再設計 STEP4｜代表承認済み実写バナー画像(opening-visual-banner.png)
  // のalt文言。画像内には既に日本語で「マチナウ、今の街の声を聞こう！」が
  // 描かれているが、alt自体は画像内日本語だけに意味を依存させないよう
  // 多言語で用意する(スクリーンリーダー・画像読み込み失敗時にも意味が
  // 伝わるようにするため)。
  opening_visual_alt: {
    ja: "マチナウ、今の街の声を聞こう！",
    en: "Machinau — hear what's happening in your city right now",
    "zh-TW": "Machinau，來聽聽現在這座城市的聲音吧！",
    ko: "Machinau, 지금 거리의 목소리를 들어보세요!"
  },

  // TOPヒーロー緊急変更｜新ヒーロー(背景画像＋本物のHTML)の
  // メイン/サブコピー・4入口(hero_action_*)。下のhero_heading/hero_kicker
  // (STEP3の旧ヒーロー由来、参照箇所なし)とは別物。
  // サイト全体改善 第5弾｜代表採用のファーストビュー(見出し・補足・主ボタン「現在地から探す」)。
  hero_main_copy: {
    ja: "街の今を知れば、<br>もっと、<span class=\"hero-hl\">いい旅</span>になる。",
    en: "Know what's happening in town, for an even better <span class=\"hero-hl\">trip</span>.",
    "zh-TW": "了解城市的現況，<br>讓<span class=\"hero-hl\">旅程</span>更加美好。",
    ko: "거리의 지금을 알면,<br>더 <span class=\"hero-hl\">좋은 여행</span>이 됩니다."
  },

  // トップページ改修フェーズ1(モカ案ブレンド)｜主文と分けたサブコピーを
  // ヒーローの <p class="hero-sub-copy" data-i18n="hero_lead"> で復活使用する。
  hero_lead: {
    ja: "街の今を知れば、もっと、いい旅になる。",
    en: "Discover what's happening in town right now.",
    "zh-TW": "了解這座城市的現況，就能讓旅程更美好。",
    ko: "거리의 지금을 알면, 더 좋은 여행이 됩니다."
  },

  // トップページ改修(モカ案ブレンド・見た目)｜ヒーローのリード文。
  hero_lead2: {
    ja: "店の今、今日のイベント、地元の声。今いる街の「今」を、近い順に1本で届けます。",
    en: "Shop updates, today's events, local voices — the town's “now”, in one feed, closest first.",
    "zh-TW": "店家的最新消息、今天的活動、在地人的聲音。把你所在城市的「現況」，依距離由近到遠，一次送到你面前。",
    ko: "가게의 지금, 오늘의 이벤트, 지역 사람들의 목소리. 지금 있는 거리의 ‘지금’을 가까운 순으로 한 번에 전해드립니다."
  },

  // ヒーローの「他の地域を見てみる」ボタン(2026-11-15 検索窓を廃止)。
  hero_area_button: {
    ja: "他の地域を見てみる",
    en: "See other areas",
    "zh-TW": "看看其他地區",
    ko: "다른 지역 살펴보기"
  },

  // ヘッダーの投稿CTA(赤ピル)とセクション移動チップ行。
  header_post_cta: {
    ja: "発見を投稿する",
    en: "Post a discovery",
    "zh-TW": "發布發現",
    ko: "발견 게시하기"
  },

  nav_feed: {
    ja: "今日のフィード",
    en: "Today's feed",
    "zh-TW": "今日動態",
    ko: "오늘의 피드"
  },

  nav_board: {
    ja: "掲示板",
    en: "Board",
    "zh-TW": "留言板",
    ko: "게시판"
  },

  nav_shops: {
    ja: "お店",
    en: "Shops",
    "zh-TW": "店家",
    ko: "가게"
  },

  nav_columns: {
    ja: "読みもの",
    en: "Stories",
    "zh-TW": "文章",
    ko: "읽을거리"
  },

  // 03 今日のフィード(TODAYブロック・チップ・カード・空状態)。
  feed_sec_label: {
    ja: "03 — TODAY",
    en: "03 — TODAY",
    "zh-TW": "03 — TODAY",
    ko: "03 — TODAY"
  },

  feed_today_label: {
    ja: "TODAY — 今日できること",
    en: "TODAY — What you can do today",
    "zh-TW": "TODAY — 今天可以做的事",
    ko: "TODAY — 오늘 할 수 있는 것"
  },

  feed_today_copy_title: {
    ja: "今日の街を、近い順に。",
    en: "Today's town, closest first.",
    "zh-TW": "今天的城市，依距離由近到遠。",
    ko: "오늘의 거리를, 가까운 순으로."
  },

  feed_tomorrow_copy_title: {
    ja: "明日の街を、近い順に。",
    en: "Tomorrow's town, closest first.",
    "zh-TW": "明天的城市，依距離由近到遠。",
    ko: "내일의 거리를, 가까운 순으로."
  },

  feed_weekend_copy_title: {
    ja: "週末の街を、近い順に。",
    en: "The weekend's town, closest first.",
    "zh-TW": "週末的城市，依距離由近到遠。",
    ko: "주말의 거리를, 가까운 순으로."
  },

  feed_today_copy_text: {
    ja: "お店からのお知らせ、<br>今日のイベント、<br>街の人の投稿が、ここに集まります。",
    en: "Shop announcements,<br>today's events,<br>and local posts — all here.",
    "zh-TW": "店家的消息、<br>今天的活動、<br>在地人的貼文，都匯集在這裡。",
    ko: "가게의 소식,<br>오늘의 이벤트,<br>거리 사람들의 게시물이 이곳에 모입니다."
  },

  feed_radius_label: {
    ja: "表示範囲",
    en: "Area",
    "zh-TW": "顯示範圍",
    ko: "표시 범위"
  },

  feed_radius_value: {
    ja: "半径 15km",
    en: "Within 15 km",
    "zh-TW": "半徑 15 公里",
    ko: "반경 15km"
  },

  // 2026-12-21 外部レビュー指摘｜イベントは県内全域が対象のため、
  // 「半径15km」だけでは実態とずれる。状態に合わせて出し分ける。
  feed_radius_value_location: {
    ja: "半径15km中心・イベントは同じ都道府県内",
    en: "Within 15 km · events in the same prefecture",
    "zh-TW": "以半徑15公里為中心・活動為同一都道府縣內",
    ko: "반경 15km 중심·이벤트는 같은 도도부현 내"
  },

  feed_radius_value_region: {
    ja: "{AREA}のお店＋{PREF}のイベント",
    en: "Shops in {AREA} · events in {PREF}",
    "zh-TW": "{AREA}的店家＋{PREF}的活動",
    ko: "{AREA}의 가게 + {PREF}의 이벤트"
  },

  feed_radius_value_none: {
    ja: "街がまだ選ばれていません",
    en: "No town selected yet",
    "zh-TW": "尚未選擇地區",
    ko: "아직 거리가 선택되지 않았습니다"
  },

  // 2026-12-21 外部レビュー指摘｜未選択時は案内文を小さくし、
  // 「現在地を使う」を大きく、「街を選ぶ」を小さめの入口にする。
  feed_use_location: {
    ja: "現在地を使う",
    en: "Use my location",
    "zh-TW": "使用目前位置",
    ko: "현재 위치 사용"
  },

  feed_pick_town: {
    ja: "街を選ぶ",
    en: "Pick a town",
    "zh-TW": "選擇地區",
    ko: "거리 선택"
  },

  community_board_original_japanese: {
    ja: "原文（日本語）で表示しています",
    en: "Original text in Japanese",
    "zh-TW": "以日文原文顯示",
    ko: "원문(일본어)으로 표시하고 있습니다"
  },

  feed_order_note: {
    ja: "距離順・新しい順",
    en: "By distance & freshness",
    "zh-TW": "依距離・由新到舊",
    ko: "거리순·최신순"
  },

  feed_when_label: {
    ja: "いつの街？",
    en: "When?",
    "zh-TW": "哪個時間的城市？",
    ko: "어느 때의 거리인가요?"
  },

  feed_chip_today: {
    ja: "今日",
    en: "Today",
    "zh-TW": "今天",
    ko: "오늘"
  },

  feed_chip_tomorrow: {
    ja: "明日",
    en: "Tomorrow",
    "zh-TW": "明天",
    ko: "내일"
  },

  feed_chip_weekend: {
    ja: "週末",
    en: "Weekend",
    "zh-TW": "週末",
    ko: "주말"
  },

  feed_chip_soon_note: {
    ja: "明日・週末の情報は、まだ届いていません",
    en: "No tomorrow or weekend updates yet",
    "zh-TW": "明天・週末的資訊尚未送達",
    ko: "내일·주말 정보는 아직 도착하지 않았습니다"
  },

  feed_filter_label: {
    ja: "種類で絞る",
    en: "Filter",
    "zh-TW": "依類型篩選",
    ko: "종류로 좁히기"
  },

  feed_filter_all: {
    ja: "すべて",
    en: "All",
    "zh-TW": "全部",
    ko: "모두"
  },

  feed_filter_imadake: {
    ja: "今だけ投稿",
    en: "Just for Now posts",
    "zh-TW": "今日限定貼文",
    ko: "지금만 게시물"
  },

  feed_filter_event: {
    ja: "イベント",
    en: "Events",
    "zh-TW": "活動",
    ko: "이벤트"
  },

  feed_filter_voice: {
    ja: "地元の声",
    en: "Local voices",
    "zh-TW": "在地人的聲音",
    ko: "지역 사람들의 목소리"
  },

  feed_filter_discovery: {
    ja: "街の発見",
    en: "Discoveries",
    "zh-TW": "街頭發現",
    ko: "거리의 발견"
  },

  feed_badge_imadake: {
    ja: "今だけ投稿",
    en: "Just for Now post",
    "zh-TW": "今日限定貼文",
    ko: "지금만 게시물"
  },

  feed_badge_event: {
    ja: "イベント",
    en: "Event",
    "zh-TW": "活動",
    ko: "이벤트"
  },

  feed_badge_notice: {
    ja: "お知らせ",
    en: "Notice",
    "zh-TW": "消息",
    ko: "소식"
  },

  feed_badge_discovery: {
    ja: "街の発見",
    en: "Discovery",
    "zh-TW": "街頭發現",
    ko: "거리의 발견"
  },

  feed_badge_voice: {
    ja: "地元の声",
    en: "Local voice",
    "zh-TW": "在地人的聲音",
    ko: "지역 사람들의 목소리"
  },

  feed_badge_board: {
    ja: "掲示板",
    en: "Board",
    "zh-TW": "留言板",
    ko: "게시판"
  },

  feed_see_source: {
    ja: "詳しく見る →",
    en: "View details →",
    "zh-TW": "查看詳情 →",
    ko: "자세히 보기 →"
  },

  feed_empty_location: {
    ja: "現在地を取得するか街を選ぶと、今日の「今」がここに集まります。",
    en: "Get your location or pick a town, and today's “now” will gather here.",
    "zh-TW": "取得目前位置或選擇地區後，今天的「現況」就會匯集在這裡。",
    ko: "현재 위치를 가져오거나 거리를 선택하면, 오늘의 ‘지금’이 이곳에 모입니다."
  },

  feed_empty_none: {
    ja: "今日の「今」は、まだ届いていません。",
    en: "Nothing new for today yet.",
    "zh-TW": "今天的「現況」還沒有新消息。",
    ko: "오늘의 ‘지금’은 아직 도착하지 않았습니다."
  },

  feed_empty_tomorrow: {
    ja: "明日の「今」は、まだ届いていません。",
    en: "Nothing for tomorrow yet.",
    "zh-TW": "明天的「現況」還沒有新消息。",
    ko: "내일의 ‘지금’은 아직 도착하지 않았습니다."
  },

  feed_empty_weekend: {
    ja: "週末の「今」は、まだ届いていません。",
    en: "Nothing for the weekend yet.",
    "zh-TW": "週末的「現況」還沒有新消息。",
    ko: "주말의 ‘지금’은 아직 도착하지 않았습니다."
  },

  feed_day_loading: {
    ja: "その日の情報を用意しています…",
    en: "Preparing that day's updates…",
    "zh-TW": "正在準備當天的資訊…",
    ko: "그날의 정보를 준비하고 있습니다…"
  },

  feed_empty_filter: {
    ja: "この条件の「今」はまだありません。種類を変えてみてください。",
    en: "Nothing matches this filter yet. Try another type.",
    "zh-TW": "符合這個條件的「現況」還沒有。請試著換個類型看看。",
    ko: "이 조건의 ‘지금’은 아직 없습니다. 종류를 바꿔 보세요."
  },

  feed_empty_filter_imadake: {
    ja: "今だけ投稿は、まだ届いていません。",
    en: "No time-limited posts yet.",
    "zh-TW": "今日限定貼文還沒有新消息。",
    ko: "지금만 게시물은 아직 도착하지 않았습니다."
  },

  feed_empty_filter_event: {
    ja: "イベントは、まだ届いていません。",
    en: "No events yet.",
    "zh-TW": "活動還沒有新消息。",
    ko: "이벤트는 아직 도착하지 않았습니다."
  },

  feed_empty_filter_voice: {
    ja: "地元の声は、まだ届いていません。",
    en: "No local voices yet.",
    "zh-TW": "在地人的聲音還沒有新消息。",
    ko: "지역 사람들의 목소리는 아직 도착하지 않았습니다."
  },

  feed_empty_filter_discovery: {
    ja: "街の発見は、まだ届いていません。",
    en: "No town discoveries yet.",
    "zh-TW": "街頭發現還沒有新消息。",
    ko: "거리의 발견은 아직 도착하지 않았습니다."
  },

  feed_empty_keyword: {
    ja: "「{term}」に合う今日の「今」は見つかりませんでした。",
    en: "Nothing for today matches “{term}” yet.",
    "zh-TW": "找不到符合「{term}」的今日「現況」。",
    ko: "‘{term}’에 맞는 오늘의 ‘지금’을 찾지 못했습니다."
  },

  feed_keyword_bar: {
    ja: "「{term}」で絞り込み中",
    en: "Showing results for “{term}”",
    "zh-TW": "以「{term}」篩選中",
    ko: "‘{term}’로 좁히는 중"
  },

  feed_keyword_clear: {
    ja: "解除する",
    en: "Clear",
    "zh-TW": "清除",
    ko: "해제하기"
  },

  feed_ticker_today: {
    ja: "本日",
    en: "Today",
    "zh-TW": "今天",
    ko: "오늘"
  },

  // 今だけ投稿が0件の日の「今日の今」(ページ内の既存の枠への移動だけ)。
  today_now_empty_heading: {
    ja: "今日の今だけ投稿",
    en: "Today's Just for Now posts",
    "zh-TW": "今天的今日限定貼文",
    ko: "오늘의 지금만 게시물"
  },

  today_now_empty_text: {
    ja: "近くでは、まだ掲載中の「今だけ投稿」がありません。",
    en: "There are no Just for Now posts nearby yet.",
    "zh-TW": "附近還沒有刊登中的「今日限定貼文」。",
    ko: "근처에는 아직 게재 중인 ‘지금만 게시물’이 없습니다."
  },

  today_now_empty_link_region: {
    ja: "今日、この地域で起きていること",
    en: "What's happening in this area today",
    "zh-TW": "今天這個地區發生的事",
    ko: "오늘 이 지역에서 일어나고 있는 것"
  },

  today_now_empty_link_shops: {
    ja: "近くで楽しめるお店・施設",
    en: "Places to enjoy nearby",
    "zh-TW": "附近值得一去的店家・設施",
    ko: "근처에서 즐길 수 있는 가게·시설"
  },

  today_now_empty_link_threads: {
    ja: "近くの人の今日の会話（街の今スレッド）",
    en: "Today's local conversations (Town Now)",
    "zh-TW": "附近的人今天的對話（城市現況討論串）",
    ko: "근처 사람들의 오늘 대화(거리 지금 스레드)"
  },

  today_now_empty_link_reads: {
    ja: "街を楽しむヒント（マチナウ読み物）",
    en: "Tips for enjoying the town (Machinau Reads)",
    "zh-TW": "享受城市的小提示（Machinau 文章）",
    ko: "거리를 즐기는 힌트(Machinau 읽을거리)"
  },

  // TOP・街ページ統合改善(ヘッダー・ヒーロー・位置情報の代替手段・街ページ・広告枠)。
  hero_area_badge: {
    ja: "沖縄からエリア拡大中",
    en: "Starting in Okinawa, expanding across Japan",
    "zh-TW": "從沖繩開始，地區持續擴大中",
    ko: "오키나와에서 지역 확대 중"
  },

  hero_action_today_caption: {
    ja: "街のスレッドへ",
    en: "Go to town threads",
    "zh-TW": "前往城市討論串",
    ko: "거리 스레드로"
  },

  hero_board_title: {
    ja: "街の掲示板",
    en: "Town Board",
    "zh-TW": "城市留言板",
    ko: "거리 게시판"
  },

  hero_board_caption: {
    ja: "この街を訪れる人へ、地元のひとことを残す場所",
    en: "Where locals leave a word for visitors to this town",
    "zh-TW": "讓在地人為造訪這座城市的人留下一句話的地方",
    ko: "이 거리를 찾는 사람에게 지역 주민의 한마디를 남기는 곳"
  },

  hero_card_more: {
    ja: "見る →",
    en: "View →",
    "zh-TW": "查看 →",
    ko: "보기 →"
  },

  how_to_entry_title: {
    ja: "マチナウの楽しみ方",
    en: "How to enjoy Machinau",
    "zh-TW": "如何享受 Machinau",
    ko: "Machinau 즐기는 법"
  },

  location_alternatives_toggle: {
    ja: "位置情報が使えない場合はこちら",
    en: "Can't use your location? Tap here",
    "zh-TW": "無法使用定位時請點這裡",
    ko: "위치 정보를 사용할 수 없는 경우 여기를 눌러주세요"
  },

  location_alternatives_heading: {
    ja: "位置情報を使わずに探す",
    en: "Explore without your location",
    "zh-TW": "不使用定位來探索",
    ko: "위치 정보 없이 찾기"
  },

  location_retry_button: {
    ja: "もう一度現在地を取得する",
    en: "Try getting my location again",
    "zh-TW": "再取得一次目前位置",
    ko: "현재 위치를 다시 가져오기"
  },

  shops_newest_order: {
    ja: "新しい順",
    en: "Newest First",
    "zh-TW": "由新到舊",
    ko: "최신순"
  },

  shop_imadake_chip: {
    ja: "今だけ投稿あり・{AGO}",
    en: "Live update · {AGO}",
    "zh-TW": "有今日限定貼文・{AGO}",
    ko: "지금만 게시물 있음·{AGO}"
  },

  shop_time_ago_now: {
    ja: "たった今",
    en: "just now",
    "zh-TW": "剛剛",
    ko: "방금 전"
  },

  shop_time_ago_minutes: {
    ja: "{N}分前",
    en: "{N} min ago",
    "zh-TW": "{N} 分鐘前",
    ko: "{N}분 전"
  },

  shop_time_ago_hours: {
    ja: "{N}時間前",
    en: "{N} hr ago",
    "zh-TW": "{N} 小時前",
    ko: "{N}시간 전"
  },

  // 全点検No.18｜店主管理店舗(無料オーナー＋有料)だけの鮮度表示。30日以内だけ出す。
  shop_freshness_within_hour: {
    ja: "1時間以内に店主が更新",
    en: "Updated by the shop within the last hour",
    "zh-TW": "店家於 1 小時內更新",
    ko: "1시간 이내에 점주가 업데이트"
  },

  shop_freshness_hours: {
    ja: "{N}時間前に店主が更新",
    en: "Updated by the shop {N} hr ago",
    "zh-TW": "店家於 {N} 小時前更新",
    ko: "{N}시간 전에 점주가 업데이트"
  },

  shop_freshness_days: {
    ja: "{N}日前に店主が更新",
    en: "Updated by the shop {N} days ago",
    "zh-TW": "店家於 {N} 天前更新",
    ko: "{N}일 전에 점주가 업데이트"
  },

  shop_freshness_day: {
    ja: "1日前に店主が更新",
    en: "Updated by the shop 1 day ago",
    "zh-TW": "店家於 1 天前更新",
    ko: "1일 전에 점주가 업데이트"
  },

  community_board_loading: {
    ja: "掲示板を読み込んでいます…",
    en: "Loading the community board…",
    "zh-TW": "正在載入留言板…",
    ko: "게시판을 불러오고 있습니다…"
  },

  community_board_open_link: {
    ja: "{SITE} を開く",
    en: "Open {SITE}",
    "zh-TW": "開啟 {SITE}",
    ko: "{SITE} 열기"
  },

  community_board_author_operator: {
    ja: "運営",
    en: "Machinau team",
    "zh-TW": "營運團隊",
    ko: "운영"
  },

  town_now_loading: {
    ja: "スレッドを読み込んでいます…",
    en: "Loading threads…",
    "zh-TW": "正在載入討論串…",
    ko: "스레드를 불러오고 있습니다…"
  },

  town_now_list_load_error: {
    ja: "スレッドを読み込めませんでした。時間をおいて、もう一度お試しください。",
    en: "Couldn't load the threads. Please try again later.",
    "zh-TW": "無法載入討論串。請稍後再試一次。",
    ko: "스레드를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."
  },

  town_now_empty_region: {
    ja: "この街では、まだ今日の会話がありません。",
    en: "No conversations in this town yet today.",
    "zh-TW": "這座城市今天還沒有任何對話。",
    ko: "이 거리에는 아직 오늘의 대화가 없습니다."
  },

  town_now_empty_hint: {
    ja: "新しいスレッドは、下の「あなたの発見を教えて！」から立てられます。",
    en: "You can start a new thread from \"Tell us what you've found!\" below.",
    "zh-TW": "可以從下方的「告訴我們你的發現！」建立新的討論串。",
    ko: "새 스레드는 아래의 ‘당신의 발견을 알려주세요!’에서 만들 수 있습니다."
  },

  town_now_area_note_prefix: {
    ja: "選んだ街「",
    en: "Today's threads in ",
    "zh-TW": "所選地區「",
    ko: "선택한 거리 ‘"
  },

  town_now_area_note_suffix: {
    ja: "」の今日のスレッドです。",
    en: " (the town you picked).",
    "zh-TW": "」今天的討論串。",
    ko: "’의 오늘 스레드입니다."
  },

  column_entry_published_label: {
    ja: "公開日",
    en: "Published",
    "zh-TW": "發布日期",
    ko: "공개일"
  },

  // お店・施設の方へ(モカ案07｜トップのお店一覧の直後の紺カード)。
  shop_owner_cta_heading: {
    ja: "お店・施設の方へ",
    en: "For shops and facilities",
    "zh-TW": "給店家・設施業者",
    ko: "가게·시설 관계자 여러분께"
  },

  shop_owner_cta_text: {
    ja: "マチナウは、旅行者と地元の人に「街の今」を届ける場所です。お店の「今」も、ここから届けられます。",
    en: "Machinau brings what's happening in town to travelers and locals. Your shop's latest news can reach them from here, too.",
    "zh-TW": "Machinau 是把「城市現況」傳遞給旅客和在地人的地方。您店家的「現況」，也可以從這裡傳遞出去。",
    ko: "Machinau는 여행자와 지역 사람들에게 ‘거리의 지금’을 전하는 곳입니다. 가게의 ‘지금’도 여기서 전할 수 있습니다."
  },

  shop_owner_cta_button: {
    ja: "掲載について見る",
    en: "See how to get listed",
    "zh-TW": "查看刊登方式",
    ko: "게재 안내 보기"
  },

  ad_slot_label: {
    ja: "広告",
    en: "Ad",
    "zh-TW": "廣告",
    ko: "광고"
  },

  ad_house_shop_title: {
    ja: "お店・施設を募集中",
    en: "Calling all shops & venues",
    "zh-TW": "店家・設施招募中",
    ko: "가게·시설 모집 중"
  },

  ad_house_shop_text: {
    ja: "旅行者に、今のお店の情報を届けませんか。",
    en: "Share what's happening at your place with travelers nearby.",
    "zh-TW": "把店家現在的資訊，傳遞給旅客吧。",
    ko: "여행자에게 지금 가게의 정보를 전해 보지 않으시겠어요?"
  },

  // 広告枠の募集文言。2026-11-19 代表決定：この枠は地元の大きな会社向けに
  // 都道府県単位で売る。最大3社のスライド表示で、同業種は1社だけ(地域の
  // 小枠は作らない)。以前の「この街のお店を募集中」という小さなお店向け
  // 文言(16項目⑮)から差し替え。スライドの仕組み自体は広告主が決まった時に作る。
  // 2026-12-23 全点検No.11：表示文言は実態（トップページの1枠）に合わせ、
  // 全ページ表示・スライド表示とは書かない（他ページへの配信・スライド表示は未実装）。
  ad_slot_recruit_tag: {
    ja: "広告主募集中",
    en: "Advertisers wanted",
    "zh-TW": "廣告主招募中",
    ko: "광고주 모집 중"
  },

  ad_slot_recruit_title: {
    ja: "沖縄県内、3枠だけ。先着順です。",
    en: "Only 3 slots for all of Okinawa. First come, first served.",
    "zh-TW": "沖繩縣內，只有 3 個名額。先到先得。",
    ko: "오키나와현 내 단 3자리. 선착순입니다."
  },

  ad_slot_recruit_text_audience: {
    ja: "この広告枠は、沖縄県のマチナウのトップページに出ます。",
    en: "This ad slot appears on Machinau's top page for Okinawa.",
    "zh-TW": "這個廣告版位會顯示在沖繩縣的 Machinau 首頁。",
    ko: "이 광고 자리는 오키나와현의 Machinau 톱페이지에 나옵니다."
  },

  ad_slot_recruit_text_order: {
    ja: "枠は最大3社まで。同業種は1社だけです。旅行者にも、地元の人にも届きます。",
    en: "Up to 3 companies, one per industry. Reaching travelers and locals alike.",
    "zh-TW": "名額最多 3 家公司，同一業種僅限 1 家。可以觸及旅客和在地人。",
    ko: "자리는 최대 3개사까지. 같은 업종은 1개사만 가능합니다. 여행자에게도 지역 사람들에게도 닿습니다."
  },

  ad_slot_recruit_button: {
    ja: "広告掲載のお問い合わせ →",
    en: "Advertise with us →",
    "zh-TW": "廣告刊登聯絡 →",
    ko: "광고 게재 문의 →"
  },

  ad_house_reads_title: {
    ja: "マチナウ読み物",
    en: "Machinau Reads",
    "zh-TW": "Machinau 文章",
    ko: "Machinau 읽을거리"
  },

  ad_house_reads_text: {
    ja: "旅のヒント・ストーリーを読んでみよう。",
    en: "Read travel tips and stories.",
    "zh-TW": "來讀讀旅行小提示和故事吧。",
    ko: "여행 힌트·스토리를 읽어보세요."
  },

  ad_house_how_to_title: {
    ja: "マチナウの楽しみ方",
    en: "How to enjoy Machinau",
    "zh-TW": "如何享受 Machinau",
    ko: "Machinau 즐기는 법"
  },

  ad_house_how_to_text: {
    ja: "現在地・地域・スレッドの使い方をまとめました。",
    en: "A quick guide to location, areas and threads.",
    "zh-TW": "整理了目前位置、地區和討論串的使用方式。",
    ko: "현재 위치·지역·스레드 사용법을 정리했습니다."
  },

  ad_house_more: {
    ja: "詳しく見る →",
    en: "Learn more →",
    "zh-TW": "查看詳情 →",
    ko: "자세히 보기 →"
  },

  hero_action_today_title: {
    ja: "今いる街の情報",
    en: "About This Town",
    "zh-TW": "目前所在城市的資訊",
    ko: "지금 있는 거리 정보"
  },


  hero_action_nearby_title: {
    ja: "近くで楽しめる場所",
    en: "Fun Spots Nearby",
    "zh-TW": "附近值得一去的地方",
    ko: "근처에서 즐길 수 있는 곳"
  },

  hero_action_nearby_caption: {
    ja: "お店・観光・体験",
    en: "Shops, sights & experiences",
    "zh-TW": "店家・觀光・體驗",
    ko: "가게·관광·체험"
  },

  hero_action_area_title: {
    ja: "地域から探す",
    en: "Explore by Area",
    "zh-TW": "依地區搜尋",
    ko: "지역에서 찾기"
  },

  hero_action_area_caption: {
    ja: "都道府県・市区町村で",
    en: "By prefecture & city",
    "zh-TW": "依都道府縣・市區町村",
    ko: "도도부현·시구정촌으로"
  },

  hero_action_reads_title: {
    ja: "マチナウ読み物",
    en: "Machinau Reads",
    "zh-TW": "Machinau 文章",
    ko: "Machinau 읽을거리"
  },

  hero_action_reads_caption: {
    ja: "旅のヒント・ストーリー",
    en: "Travel tips & stories",
    "zh-TW": "旅行小提示・故事",
    ko: "여행 힌트·스토리"
  },

  // マチナウの楽しみ方｜ヒーロー直下の入口(#howToEntryButton)と説明モーダル
  // (#howToModal)の文言。旅行者が読む言葉だけで書く(内部用語は出さない)。
  how_to_entry_label: {
    ja: "はじめての方へ",
    en: "New here?",
    "zh-TW": "給第一次使用的人",
    ko: "처음 오신 분께"
  },

  how_to_entry_question: {
    ja: "マチナウってどう使うの？",
    en: "Not sure how Machinau works?",
    "zh-TW": "Machinau 要怎麼用呢？",
    ko: "Machinau는 어떻게 사용하나요?"
  },

  how_to_entry_link: {
    ja: "マチナウの楽しみ方を見る →",
    en: "See how to enjoy it →",
    "zh-TW": "查看如何享受 Machinau →",
    ko: "Machinau 즐기는 법 보기 →"
  },

  how_to_title: {
    ja: "マチナウの楽しみ方",
    en: "How to Enjoy Machinau",
    "zh-TW": "如何享受 Machinau",
    ko: "Machinau 즐기는 법"
  },

  how_to_lead: {
    ja: "<strong>マチナウは「今いる街」を楽しむためのサービスです。</strong><br>街で今起きていることや、近くのお店・施設、街の声や発見などを見ながら、その街をもっと楽しんでみよう。",
    en: "<strong>Machinau helps you enjoy the town you're in right now.</strong><br>See what's happening around town, nearby shops and spots, and what people have noticed — and get more out of every place you visit.",
    "zh-TW": "<strong>Machinau 是讓你享受「目前所在城市」的服務。</strong><br>一邊看看城市裡現在發生的事、附近的店家・設施，以及在地人的聲音和發現，一邊更盡興地享受這座城市吧。",
    ko: "<strong>Machinau는 ‘지금 있는 거리’를 즐기기 위한 서비스입니다.</strong><br>거리에서 지금 일어나고 있는 일이나 근처 가게·시설, 거리의 목소리와 발견 등을 보면서 그 거리를 더 즐겨보세요."
  },

  how_to_step1_title: {
    ja: "① まず現在地を押してみよう",
    en: "① Start with your location",
    "zh-TW": "① 先按下目前位置試試",
    ko: "① 먼저 현재 위치를 눌러보세요"
  },

  how_to_step1_text: {
    ja: "現在地を使うと、あなたの近くにある情報を探せます。お店や街の発見などは、今いる場所から<strong>15km以内</strong>を中心に表示します。",
    en: "Your location lets Machinau find what's around you. Shops, spots and local discoveries are shown mainly <strong>within 15 km</strong> of where you are.",
    "zh-TW": "使用目前位置，就能找到你附近的資訊。店家和街頭發現等內容，會以你目前所在位置<strong>15 公里內</strong>為主來顯示。",
    ko: "현재 위치를 사용하면 당신 근처에 있는 정보를 찾을 수 있습니다. 가게나 거리의 발견 등은 지금 있는 곳에서 <strong>15km 이내</strong>를 중심으로 표시합니다."
  },

  how_to_step1_note: {
    ja: "位置情報は、近くの情報を探すために使います。",
    en: "Your location is used to find nearby information.",
    "zh-TW": "定位資訊用於尋找附近的資訊。",
    ko: "위치 정보는 근처 정보를 찾기 위해 사용합니다."
  },

  how_to_step1_button: {
    ja: "📍 現在地から見てみる",
    en: "📍 See what's near me",
    "zh-TW": "📍 從目前位置看看",
    ko: "📍 현재 위치에서 살펴보기"
  },

  how_to_step2_title: {
    ja: "② これから行く街も見てみよう",
    en: "② Check out where you're heading",
    "zh-TW": "② 也看看接下來要去的城市",
    ko: "② 앞으로 갈 거리도 살펴보세요"
  },

  how_to_step2_text: {
    ja: "今いる場所だけでなく、これから行く街も探せます。少し離れた場所へ行く予定なら「地域から探す」で市区町村を選んでみよう。その街のお店・施設が見られます。",
    en: "You can look up not just where you are, but also the towns you're heading to. Going somewhere a little farther? Pick a city or town in “Explore by Area” to see its shops and spots.",
    "zh-TW": "不只目前所在的地方，也可以搜尋接下來要去的城市。如果計畫去稍遠一點的地方，就在「依地區搜尋」裡選擇市區町村看看吧。可以看到那座城市的店家・設施。",
    ko: "지금 있는 곳뿐 아니라 앞으로 갈 거리도 찾을 수 있습니다. 조금 떨어진 곳에 갈 예정이라면 ‘지역에서 찾기’에서 시구정촌을 선택해 보세요. 그 거리의 가게·시설을 볼 수 있습니다."
  },

  how_to_step2_compare_location: {
    ja: "<strong>📍 現在地</strong>…今いる場所の近くを見る",
    en: "<strong>📍 My location</strong> — see what's around you now",
    "zh-TW": "<strong>📍 目前位置</strong>…查看目前所在位置的附近",
    ko: "<strong>📍 현재 위치</strong>…지금 있는 곳 근처를 보기"
  },

  how_to_step2_compare_area: {
    ja: "<strong>🗺️ 地域から探す</strong>…これから行く街のお店・施設を見る",
    en: "<strong>🗺️ Explore by Area</strong> — see shops and spots in the town you're going to",
    "zh-TW": "<strong>🗺️ 依地區搜尋</strong>…查看接下來要去的城市的店家・設施",
    ko: "<strong>🗺️ 지역에서 찾기</strong>…앞으로 갈 거리의 가게·시설 보기"
  },

  how_to_step2_button: {
    ja: "🗺️ 行きたい街を探す",
    en: "🗺️ Find a town to visit",
    "zh-TW": "🗺️ 搜尋想去的地區",
    ko: "🗺️ 가고 싶은 거리 찾기"
  },

  how_to_step3_title: {
    ja: "③ 街の「今」をのぞいてみよう",
    en: "③ Peek at what's happening now",
    "zh-TW": "③ 來瞧瞧城市的「現況」",
    ko: "③ 거리의 ‘지금’을 들여다보세요"
  },

  how_to_step3_text: {
    ja: "近くのお店や施設、街で見つかった出来事など、今いる場所で役立つ情報を見てみよう。",
    en: "Browse nearby shops and spots, things people have spotted around town, and other tips that are handy right where you are.",
    "zh-TW": "來看看附近的店家和設施、在城市裡發現的新鮮事等，在目前所在位置用得上的資訊吧。",
    ko: "근처 가게나 시설, 거리에서 발견된 일 등 지금 있는 곳에서 도움이 되는 정보를 살펴보세요."
  },

  how_to_step3_link: {
    ja: "近くで楽しめる場所を見る →",
    en: "See fun spots nearby →",
    "zh-TW": "查看附近值得一去的地方 →",
    ko: "근처에서 즐길 수 있는 곳 보기 →"
  },

  how_to_step4_title: {
    ja: "④ 「街の今スレッド」って？",
    en: "④ What are “Town Now Threads”?",
    "zh-TW": "④ 什麼是「城市現況討論串」？",
    ko: "④ ‘거리 지금 스레드’란?"
  },

  how_to_step4_text: {
    ja: "<strong>その場所の「今日」を、近くの人に聞ける場所です。</strong>",
    en: "<strong>A place to ask people near a spot what's happening there today.</strong>",
    "zh-TW": "<strong>可以向那個地方附近的人，詢問那裡「今天」狀況的地方。</strong>",
    ko: "<strong>그 장소의 ‘오늘’을 근처 사람에게 물어볼 수 있는 곳입니다.</strong>"
  },

  how_to_step4_examples: {
    ja: "「今、混んでる？」<br>「今日やってる？」<br>「この近くで何かある？」",
    en: "“Is it crowded right now?”<br>“Is it open today?”<br>“Anything going on around here?”",
    "zh-TW": "「現在人多嗎？」<br>「今天有營業嗎？」<br>「這附近有什麼活動嗎？」",
    ko: "‘지금 붐비나요?’<br>‘오늘 영업하나요?’<br>‘이 근처에 뭐가 있나요?’"
  },

  how_to_step4_text2: {
    ja: "今いる場所だけでなく、<strong>これから行く街にもスレッドを立てられます。</strong>",
    en: "Not just where you are — <strong>you can also start a thread for a town you're heading to.</strong>",
    "zh-TW": "不只目前所在的地方，<strong>也可以為接下來要去的城市建立討論串。</strong>",
    ko: "지금 있는 곳뿐 아니라, <strong>앞으로 갈 거리에도 스레드를 만들 수 있습니다.</strong>"
  },

  // 表示範囲は実装どおり：現在地から立てたスレッド＝その地点から5km以内、
  // 街(市区町村)を選んで立てたスレッド＝その市区町村にいる人。
  how_to_step4_reach: {
    ja: "今いる場所で立てると<strong>5km以内の人へ</strong>、<br>街を選んで立てると<strong>その街にいる人へ</strong>届きます。",
    en: "Start one from your current location and it reaches <strong>people within 5 km</strong>;<br>pick a town and it reaches <strong>people in that town</strong>.",
    "zh-TW": "在目前所在位置建立時，會傳送給<strong>5 公里內的人</strong>；<br>選擇地區建立時，則會傳送給<strong>在那個地區的人</strong>。",
    ko: "지금 있는 곳에서 만들면 <strong>5km 이내의 사람에게</strong>,<br>거리를 선택해 만들면 <strong>그 거리에 있는 사람에게</strong> 닿습니다."
  },

  how_to_step4_author: {
    ja: "立てた人は、離れた場所からでも自分のスレッドを確認できます。",
    en: "If you started a thread, you can still check it even when you're somewhere else.",
    "zh-TW": "建立討論串的人，即使到了遠方，也能查看自己的討論串。",
    ko: "만든 사람은 떨어진 곳에서도 자신의 스레드를 확인할 수 있습니다."
  },

  // 16項目⑥｜店舗の詳細の電話番号(常設店舗広告、運営が入力)。
  // 16項目⑨｜正式店舗の詳細から、その店舗の今だけ投稿(TOP の枠のカード)へ移るボタン。
  shop_modal_imadake_link: {
    ja: "この店舗の今だけ投稿を見る →",
    en: "See this shop's Just for Now post →",
    "zh-TW": "查看這家店的今日限定貼文 →",
    ko: "이 가게의 지금만 게시물 보기 →"
  },

  shop_phone_label: {
    ja: "電話：",
    en: "Phone: ",
    "zh-TW": "電話：",
    ko: "전화: "
  },

  how_to_threads_board_note: {
    ja: "※スレッドと掲示板は、現在地を取得するか、「地域から探す」で街を選ぶと表示されます。",
    en: "* Threads and the board appear once you get your location or pick a town in “Explore by Area.”",
    "zh-TW": "※討論串和留言板，在取得目前位置，或在「依地區搜尋」選擇地區後就會顯示。",
    ko: "※스레드와 게시판은 현재 위치를 가져오거나 ‘지역에서 찾기’에서 거리를 선택하면 표시됩니다."
  },

  how_to_step4_closing: {
    ja: "<strong>今いる人と、これから行く人をつなぐ。</strong><br>それが「街の今スレッド」です。",
    en: "<strong>Connecting people who are there with people on their way.</strong><br>That's what Town Now Threads are for.",
    "zh-TW": "<strong>連結正在當地的人，和即將前往的人。</strong><br>這就是「城市現況討論串」。",
    ko: "<strong>지금 있는 사람과 앞으로 갈 사람을 연결합니다.</strong><br>그것이 ‘거리 지금 스레드’입니다."
  },

  how_to_step4_link: {
    ja: "近くのスレッドを見る →",
    en: "See threads nearby →",
    "zh-TW": "查看附近的討論串 →",
    ko: "근처 스레드 보기 →"
  },

  how_to_step5_title: {
    ja: "⑤ あなたの発見も届けられます",
    en: "⑤ Share what you discover",
    "zh-TW": "⑤ 你也可以分享你的發現",
    ko: "⑤ 당신의 발견도 전할 수 있습니다"
  },

  how_to_step5_lead: {
    ja: "<strong>街で見つけた「今」を、写真と一緒に近くの人へ届けられます。</strong>",
    en: "<strong>Share what you find happening around town — with a photo — with people nearby.</strong>",
    "zh-TW": "<strong>可以把在城市裡發現的「現況」，連同照片一起分享給附近的人。</strong>",
    ko: "<strong>거리에서 찾은 ‘지금’을 사진과 함께 근처 사람에게 전할 수 있습니다.</strong>"
  },

  how_to_step5_examples: {
    ja: "「こんなイベントやってる！」<br>「景色がきれい！」<br>「こんなお店を見つけた！」<br>「ここ、今すごく賑わってる！」",
    en: "“There's an event going on!”<br>“What a view!”<br>“Found a great little shop!”<br>“It's really lively here right now!”",
    "zh-TW": "「這裡有這樣的活動！」<br>「景色好美！」<br>「發現了這樣一家店！」<br>「這裡現在超熱鬧！」",
    ko: "‘이런 이벤트를 하고 있어요!’<br>‘경치가 아름다워요!’<br>‘이런 가게를 찾았어요!’<br>‘여기, 지금 정말 활기차요!’"
  },

  how_to_step5_how: {
    ja: "写真を撮って、ひとこと添えて投稿するだけ。<br>投稿は<strong>3・6・12・24時間</strong>から掲載時間を選べて、近くの旅行者に届きます。",
    en: "Just snap a photo and add a few words.<br>Choose to keep it up for <strong>3, 6, 12 or 24 hours</strong>, and it reaches travelers nearby.",
    "zh-TW": "只要拍張照片、加上一句話發布就好。<br>貼文可以從<strong>3・6・12・24 小時</strong>中選擇刊登時間，並傳遞給附近的旅客。",
    ko: "사진을 찍고 한마디를 덧붙여 게시하기만 하면 됩니다.<br>게시물은 <strong>3·6·12·24시간</strong> 중에서 게재 시간을 선택할 수 있어 근처 여행자에게 닿습니다."
  },

  how_to_step5_text: {
    ja: "<strong>あなたの発見が、次の旅行者の「知っててよかった」になる。</strong>",
    en: "<strong>What you find today could be exactly what the next traveler is glad to know.</strong>",
    "zh-TW": "<strong>你的發現，會成為下一位旅客的「還好有先知道」。</strong>",
    ko: "<strong>당신의 발견이 다음 여행자의 ‘알고 있어서 다행이다’가 됩니다.</strong>"
  },

  how_to_step5_link: {
    ja: "📷 見つけた「今」を投稿する →",
    en: "📷 Share what you found →",
    "zh-TW": "📷 發布發現的「現況」 →",
    ko: "📷 찾은 ‘지금’ 게시하기 →"
  },

  how_to_step6_title: {
    ja: "⑥ お店・施設の方も参加できます",
    en: "⑥ Shops & venues can join too",
    "zh-TW": "⑥ 店家・設施業者也可以參加",
    ko: "⑥ 가게·시설 관계자도 참여할 수 있습니다"
  },

  how_to_step6_text: {
    ja: "登録したお店・施設は、営業情報やイベントなど、今伝えたい情報を自分で発信できます。",
    en: "Registered shops and venues can post their own updates — opening hours, events, and anything they want travelers to know right now.",
    "zh-TW": "已註冊的店家與設施可以自行發布營業資訊、活動等現在想傳達的資訊。",
    ko: "등록한 가게·시설은 영업 정보나 이벤트 등 지금 전하고 싶은 정보를 직접 발신할 수 있습니다."
  },

  how_to_step6_link: {
    ja: "お店・施設の方へ →",
    en: "For shops & venues →",
    "zh-TW": "店家・設施專區 →",
    ko: "가게·시설 관계자 여러분께 →"
  },

  how_to_final_location: {
    ja: "📍 現在地からマチナウを使ってみる",
    en: "📍 Start Machinau from my location",
    "zh-TW": "📍 從目前位置開始使用 Machinau",
    ko: "📍 현재 위치에서 Machinau 사용해 보기"
  },

  how_to_final_area: {
    ja: "🗺️ 行きたい街から探す",
    en: "🗺️ Search a town I want to visit",
    "zh-TW": "🗺️ 從想去的地區搜尋",
    ko: "🗺️ 가고 싶은 거리에서 찾기"
  },

  how_to_close: {
    ja: "閉じてTOPに戻る",
    en: "Close and go back",
    "zh-TW": "關閉並返回首頁",
    ko: "닫고 TOP으로 돌아가기"
  },

  // トップ画面再設計 STEP3で旧ヒーローのDOMは削除したが、キーは既存の
  // 「削除せず残す」方針に合わせて残置する(参照箇所は無くなったが、
  // データとして残しても実害が無いため)。
  hero_heading: {
    ja: "今、沖縄で<br>何が起きているか。",
    en: "What's happening<br>in Okinawa right now.",
    "zh-TW": "現在，沖繩<br>正在發生什麼。",
    ko: "지금, 오키나와에서<br>무슨 일이 일어나고 있을까요."
  },

  hero_kicker: {
    ja: "沖縄の「今」をリアルタイム配信",
    en: "Live updates on Okinawa, right now",
    "zh-TW": "即時播報沖繩的「現況」",
    ko: "오키나와의 ‘지금’을 실시간으로 전달"
  },

  // 現在地ファーストUX STEP2｜初めてマチナウを開いた人が「何をすればいいか」
  // 一目で分かる取得前の見出し。取得後はlocation_heading_after(下記)へ
  // JS側(updateLocationButtonLanguage())が切り替える(userLatitudeの有無で
  // 判定、getLocation()本体・地域判定ロジックには一切触れない)。
  location_heading: {
    ja: "あなたの街の「今」",
    en: "What's happening in your town",
    "zh-TW": "你所在城市的「現況」",
    ko: "당신의 거리의 ‘지금’"
  },

  // 現在地取得後の見出し。
  location_heading_after: {
    ja: "今いる街",
    en: "Your area right now",
    "zh-TW": "目前所在的城市",
    ko: "지금 있는 거리"
  },

  location_button_get: {
    ja: "現在地を取得する",
    en: "Get my location",
    "zh-TW": "取得目前位置",
    ko: "현재 위치 가져오기"
  },

  location_button_update: {
    ja: "現在地を更新",
    en: "Update Location",
    "zh-TW": "更新目前位置",
    ko: "현재 위치 업데이트"
  },

  shops_heading: {
    ja: "今、近くで楽しめる場所",
    en: "Nearby Right Now",
    "zh-TW": "現在，附近好玩的地方",
    ko: "지금, 근처에서 즐길 수 있는 곳"
  },

  // 現在地未取得・地域未選択の時の見出し(「近く」と言えないため)。
  shops_heading_no_location: {
    ja: "沖縄で楽しめる場所",
    en: "Places to Enjoy in Okinawa",
    "zh-TW": "沖繩好玩的地方",
    ko: "오키나와에서 즐길 수 있는 곳"
  },

  shops_description: {
    ja: "お店・観光・体験",
    en: "Shops, sightseeing & experiences",
    "zh-TW": "店家・觀光・體驗",
    ko: "가게·관광·체험"
  },

  // 投稿玄関Phase1｜旧shops_general_post_entry_link(👀今ここで見つけた？
  // みんなに知らせる→)を廃止し、投稿できることが一瞬で分かる参加CTAへ
  // 置換。contribute.html自体は既存post.html同様に日本語のみ(post.html側に
  // 多言語対応が無く、遷移先が日本語のみのため、玄関ページだけ英語化しても
  // 一貫した体験にならないという確認済みの理由による)。
  contribute_cta_heading: {
    ja: "あなたの発見を教えて！",
    en: "Tell us what you've found!",
    "zh-TW": "告訴我們你的發現！",
    ko: "당신의 발견을 알려주세요!"
  },

  contribute_cta_message: {
    ja: "あなたが見つけた街の今が、今そこにいる誰かの役に立ちます。",
    en: "What you notice right now could help someone nearby today.",
    "zh-TW": "你發現的城市現況，能幫助現在就在那裡的某個人。",
    ko: "당신이 찾은 거리의 지금이 지금 그곳에 있는 누군가에게 도움이 됩니다."
  },

  contribute_cta_button: {
    ja: "見つけた「今」を投稿する →",
    en: "Share what you found →",
    "zh-TW": "發布你發現的「現況」 →",
    ko: "찾은 ‘지금’ 게시하기 →"
  },

  // TOP参加CTA内の店舗・施設向け第2導線(shop.htmlへ)。footer_shop_linkと同じ
  // 考え方の文言。shop.html自体は日本語のみ。
  contribute_cta_shop_link: {
    ja: "お店・施設の方へ｜店舗カード・今だけ投稿のご案内 →",
    en: "For shops & venues | Store cards and Just for Now posts →",
    "zh-TW": "店家・設施專區｜店家卡片・今日限定貼文介紹 →",
    ko: "가게·시설 관계자 여러분께｜가게 카드·지금만 게시물 안내 →"
  },

  category_all: {
    ja: "すべて",
    en: "All",
    "zh-TW": "全部",
    ko: "모두"
  },

  category_favorite: {
    ja: "保存箱",
    en: "Saved Box",
    "zh-TW": "收藏箱",
    ko: "저장 상자"
  },

  category_power_spot: {
    ja: "パワースポット",
    en: "Power Spots",
    "zh-TW": "能量景點",
    ko: "파워 스폿"
  },

  category_gourmet: {
    ja: "グルメ",
    en: "Food",
    "zh-TW": "美食",
    ko: "맛집"
  },

  category_cafe_sweets: {
    ja: "カフェ・スイーツ",
    en: "Cafe & Sweets",
    "zh-TW": "咖啡・甜點",
    ko: "카페·디저트"
  },

  category_shopping: {
    ja: "ショッピング",
    en: "Shopping",
    "zh-TW": "購物",
    ko: "쇼핑"
  },

  category_handmade: {
    ja: "ハンドメイド・工房",
    en: "Handmade & Crafts",
    "zh-TW": "手作・工房",
    ko: "핸드메이드·공방"
  },

  category_event: {
    ja: "イベント",
    en: "Events",
    "zh-TW": "活動",
    ko: "이벤트"
  },

  category_sightseeing: {
    ja: "観光・体験",
    en: "Sightseeing",
    "zh-TW": "觀光・體驗",
    ko: "관광·체험"
  },

  category_nightlife: {
    ja: "ナイトスポット",
    en: "Nightlife",
    "zh-TW": "夜生活",
    ko: "나이트 스폿"
  },

  category_beauty: {
    ja: "美容・リラクゼーション",
    en: "Beauty & Spa",
    "zh-TW": "美容・放鬆",
    ko: "미용·릴랙세이션"
  },

  category_fitness: {
    ja: "フィットネス・運動指導",
    en: "Fitness & coaching",
    "zh-TW": "健身・運動指導",
    ko: "피트니스·운동 지도"
  },

  category_pet_service: {
    ja: "ペットサービス",
    en: "Pet services",
    "zh-TW": "寵物服務",
    ko: "반려동물 서비스"
  },

  category_photo: {
    ja: "写真・撮影",
    en: "Photography",
    "zh-TW": "攝影・拍攝",
    ko: "사진·촬영"
  },

  category_lessons: {
    ja: "習い事・教室",
    en: "Lessons & classes",
    "zh-TW": "才藝・教室",
    ko: "레슨·교실"
  },

  category_rental: {
    ja: "レンタル",
    en: "Rentals",
    "zh-TW": "租借",
    ko: "렌탈"
  },

  category_spiritual: {
    ja: "占い・ヒーリング",
    en: "Fortune-telling & healing",
    "zh-TW": "占卜・療癒",
    ko: "점술·힐링"
  },

  category_lodging: {
    ja: "宿泊",
    en: "Stay",
    "zh-TW": "住宿",
    ko: "숙박"
  },

  category_notice: {
    ja: "お知らせ",
    en: "Notice",
    "zh-TW": "消息",
    ko: "소식"
  },

  // AIコンシェルジュ Phase2｜「店からの提案か、マチナウからの提案か
  // 分かりにくい」問題への対応。本部第一候補をそのまま採用。
  suggestion_heading: {
    ja: "マチナウAI「今どうする？」",
    en: "Machinau AI: What now?",
    "zh-TW": "Machinau AI「現在該做什麼？」",
    ko: "Machinau AI ‘지금 어떻게 할까요?’"
  },

  // 初心回帰後の新トップ体験 Phase1｜旅行者向けUIから「AI」という言葉・
  // 「マチナウAI」という名称を外すための見出し変更(AI処理自体は裏方として
  // 無変更のまま残す)。
  ai_concierge_chat_heading: {
    ja: "気になることを聞く",
    en: "Ask something",
    "zh-TW": "詢問想知道的事",
    ko: "궁금한 것 물어보기"
  },

  // 初心回帰後の新トップ体験 Phase1修正｜第一声はOpenAIを呼ばず、既に
  // 取得済みのuserAreaNameだけでクライアント側テンプレートから組み立てる
  // ({AREA}を地域名で置換)。本部指示により、天気の話題・予定を聞く問いかけ・
  // 回答を要求する言い回しは一切含めない、静かな案内文へ変更した
  // (4キーとも天気による分岐を維持する必要が無くなったため、rain/clearは
  // area_onlyと同じ文言にしている。JSの分岐ロジック自体は変更していない)。
  ai_concierge_initial_rain: {
    ja: "{AREA}にいるんだね。気になることがあれば、ここで聞けるよ。",
    en: "So you're in {AREA}. If anything comes to mind, you can ask here.",
    "zh-TW": "你在 {AREA} 呢。如果有想知道的事，可以在這裡詢問喔。",
    ko: "{AREA}에 있네요. 궁금한 것이 있으면 여기서 물어볼 수 있어요."
  },

  ai_concierge_initial_clear: {
    ja: "{AREA}にいるんだね。気になることがあれば、ここで聞けるよ。",
    en: "So you're in {AREA}. If anything comes to mind, you can ask here.",
    "zh-TW": "你在 {AREA} 呢。如果有想知道的事，可以在這裡詢問喔。",
    ko: "{AREA}에 있네요. 궁금한 것이 있으면 여기서 물어볼 수 있어요."
  },

  ai_concierge_initial_area_only: {
    ja: "{AREA}にいるんだね。気になることがあれば、ここで聞けるよ。",
    en: "So you're in {AREA}. If anything comes to mind, you can ask here.",
    "zh-TW": "你在 {AREA} 呢。如果有想知道的事，可以在這裡詢問喔。",
    ko: "{AREA}에 있네요. 궁금한 것이 있으면 여기서 물어볼 수 있어요."
  },

  ai_concierge_initial_fallback: {
    ja: "気になることがあれば、ここで聞けるよ。",
    en: "If anything comes to mind, you can ask here.",
    "zh-TW": "如果有想知道的事，可以在這裡詢問喔。",
    ko: "궁금한 것이 있으면 여기서 물어볼 수 있어요."
  },

  // トップ画面整理｜旧「近くの『今』」「気になることを聞く」の2枠を
  // 統合した1つの案内枠の文言。下に続く店舗情報・街の声等へ誘導する。
  city_now_guidance_message: {
    ja: "この街の「今」が届いているよ！下をチェック！",
    en: "This city's \"now\" has arrived! Check it out below.",
    "zh-TW": "這座城市的「現況」已經送達了！往下看看吧！",
    ko: "이 거리의 ‘지금’이 도착했어요! 아래를 확인해 보세요!"
  },

  region_today_info_heading: {
    ja: "今日、この地域で起きていること",
    en: "What's happening in this area today",
    "zh-TW": "今天，這個地區正在發生的事",
    ko: "오늘 이 지역에서 일어나고 있는 것"
  },

  region_today_info_loading: {
    ja: "今日の地域情報を確認しています…",
    en: "Checking today's local information…",
    "zh-TW": "正在確認今天的地區資訊…",
    ko: "오늘 지역 정보를 확인하고 있습니다…"
  },

  // OpenAI API安全対策 STEP 2-B 修正(2026-11-12)｜新しい作成の休止中・1日の上限の時の案内。
  region_today_info_paused: {
    ja: "今日の地域情報は、ただいま新しい作成を受け付けていません。時間をおいてご覧ください。",
    en: "Today's local information isn't being updated right now. Please check back later.",
    "zh-TW": "今天的地區資訊目前暫停更新。請稍後再回來查看。",
    ko: "오늘 지역 정보는 현재 새로 만들지 않고 있습니다. 잠시 후 다시 확인해 주세요."
  },

  region_today_info_show_more: {
    ja: "今日の情報をもっと見る",
    en: "See more of today's updates",
    "zh-TW": "查看更多今天的資訊",
    ko: "오늘 정보 더 보기"
  },

  region_today_info_show_less: {
    ja: "閉じる",
    en: "Close",
    "zh-TW": "關閉",
    ko: "닫기"
  },

  region_today_info_official_link: {
    ja: "公式情報を見る",
    en: "View official information",
    "zh-TW": "查看官方資訊",
    ko: "공식 정보 보기"
  },

  region_today_info_detail_link: {
    ja: "詳しく見る",
    en: "See details",
    "zh-TW": "查看詳情",
    ko: "자세히 보기"
  },

  // 初心回帰後の新トップ体験 Phase1｜「近くの『今』」パネルの見出しと、
  // 種類ごとの短い一言テンプレート({TITLE}を実際のタイトルで置換)。
  // AIが自然文を生成するのではなく、既存データのタイトルを固定テンプレート
  // へ差し込むだけ(OpenAI呼び出しなし)。STEP後のトップ画面整理で
  // #awarenessNoticesSection自体はDOMから削除したが、キーは既存の
  // 「削除せず残す」方針に合わせて残置する(参照箇所は無くなったが、
  // データとして残しても実害が無いため)。
  awareness_notices_heading: {
    ja: "近くの「今」",
    en: "What's happening nearby",
    "zh-TW": "附近的「現況」",
    ko: "가까운 '지금'"
  },

  awareness_notice_factual_info: {
    ja: "⚠️ 近くで大事なお知らせが出てるよ：{TITLE}",
    en: "⚠️ Important notice nearby: {TITLE}",
    "zh-TW": "⚠️ 附近有重要消息：{TITLE}",
    ko: "⚠️ 근처에 중요한 공지가 있어요: {TITLE}"
  },

  awareness_notice_official_today: {
    ja: "📢 近くで今日のお知らせが出てるよ：{TITLE}",
    en: "📢 Today's notice nearby: {TITLE}",
    "zh-TW": "📢 附近有今天的公告：{TITLE}",
    ko: "📢 근처에 오늘 공지가 있어요: {TITLE}"
  },

  awareness_notice_traveler_suggestion: {
    ja: "🎉 近くで今日、「{TITLE}」やってるみたい！",
    en: "🎉 Looks like \"{TITLE}\" is happening nearby today!",
    "zh-TW": "🎉 附近今天好像有「{TITLE}」！",
    ko: "🎉 근처에서 오늘 '{TITLE}' 하고 있는 것 같아요!"
  },

  awareness_notice_street_discovery: {
    ja: "📍 この辺に来た人からこんな発見が届いてるよ：{TITLE}",
    en: "📍 Someone nearby shared this discovery: {TITLE}",
    "zh-TW": "📍 來過這附近的人分享了這樣的發現：{TITLE}",
    ko: "📍 이 근처에 온 사람이 이런 발견을 전해 왔어요: {TITLE}"
  },

  awareness_notice_shop_summary: {
    ja: "🏪 近くのお店から今日の情報が出てるよ。チェックしてね！",
    en: "🏪 Nearby shops have posted today's updates. Check them out!",
    "zh-TW": "🏪 附近的店家發布了今天的資訊。快來看看吧！",
    ko: "🏪 근처 가게에서 오늘 정보가 올라왔어요. 확인해 보세요!"
  },

  awareness_notices_empty: {
    ja: "近くで気づいた情報はまだ見つかってないよ。",
    en: "Nothing notable found nearby yet.",
    "zh-TW": "目前還沒有發現附近值得注意的資訊。",
    ko: "근처에서 눈에 띄는 정보는 아직 찾지 못했어요."
  },

  // SNS街巡回(socialPatrol) Phase1｜巡回が実際に実行され(checked:true)、
  // それでも何も見つからなかった場合だけ表示する。巡回が未実行/失敗の
  // 場合はawareness_notices_emptyのまま(取得していないものを確認したと
  // 表現しないため)。
  awareness_notices_empty_social_checked: {
    ja: "SNSでは今のところ、旅行者向けに特に気になる情報は見つからなかったよ。",
    en: "Nothing especially traveler-relevant found on social media right now.",
    "zh-TW": "目前在社群媒體上，還沒有找到特別值得旅客注意的資訊。",
    ko: "SNS에서는 지금으로선 여행자에게 특별히 눈에 띄는 정보를 찾지 못했어요."
  },

  // 初心回帰後の新トップ体験 Phase1｜街情報ボタン。マチナウが全情報を
  // 押し付けず、興味を持った人だけが自分で開く入口の見出し・ラベル。
  area_info_heading: {
    ja: "気になる情報を見る",
    en: "Browse more info",
    "zh-TW": "查看感興趣的資訊",
    ko: "궁금한 정보 보기"
  },

  area_info_role_label: {
    ja: "🏛️ 地域・行政",
    en: "🏛️ Local & government",
    "zh-TW": "🏛️ 地區・行政",
    ko: "🏛️ 지역·행정"
  },

  area_info_tourism_label: {
    ja: "🏝️ 観光施設",
    en: "🏝️ Tourist facilities",
    "zh-TW": "🏝️ 觀光設施",
    ko: "🏝️ 관광 시설"
  },

  suggestion_placeholder_main: {
    ja: "このあと、どうする？",
    en: "What should you do next?",
    "zh-TW": "接下來要做什麼？",
    ko: "이다음에는 어떻게 할까요?"
  },

  suggestion_placeholder_message: {
    ja: "現在地を取得すると、今いる場所・周辺の「今」から、あなたに合った行き先を提案します。",
    en: "Share your location and Machinau will suggest what to do next based on where you are and what's happening nearby.",
    "zh-TW": "取得目前位置後，我們會根據你所在的地方與周邊的「現況」，為你推薦適合的目的地。",
    ko: "현재 위치를 가져오면, 지금 있는 장소와 주변의 '지금'을 바탕으로 당신에게 맞는 목적지를 제안합니다."
  },

  suggestion_placeholder_cta: {
    ja: "現在地から提案してもらう",
    en: "Get a suggestion near me",
    "zh-TW": "從目前位置獲得推薦",
    ko: "현재 위치로 제안받기"
  },

  // AIコンシェルジュ Phase2｜GPS→天気確認→AI判断という流れが伝わるよう、
  // 2段階の待機文言にする(suggestion_ai_checkingが1段階目)。
  suggestion_ai_checking: {
    ja: "街の「今」を確認中…",
    en: "Checking what's happening around you…",
    "zh-TW": "正在確認城市的「現況」…",
    ko: "거리의 '지금'을 확인 중…"
  },

  suggestion_ai_loading: {
    ja: "天気や周辺情報から考えています…",
    en: "Thinking it over based on the weather and what's nearby…",
    "zh-TW": "正在根據天氣和周邊資訊思考…",
    ko: "날씨와 주변 정보를 바탕으로 생각하고 있습니다…"
  },

  // AIコンシェルジュ Phase2｜「また開いて」の実装方式(採用案C)。AIには
  // この文言自体を生成させず、AIが返すshouldReopenLater(構造化値)が
  // trueのときだけ、この固定文をUI側で末尾に付け足す。
  suggestion_reopen_later_note: {
    ja: "天気や場所が変わったら、またマチナウを開いてください。その時の「今」から次を提案します。",
    en: "If the weather or your location changes, open Machinau again — we'll suggest what's next based on that new \"now\".",
    "zh-TW": "如果天氣或地點改變了，請再次打開 Machinau。我們會根據當時的「現況」為你推薦下一步。",
    ko: "날씨나 장소가 바뀌면 Machinau를 다시 열어 주세요. 그때의 '지금'을 바탕으로 다음을 제안합니다."
  },

  suggestion_no_candidates_message: {
    ja: "今は近くに提案できる情報を見つけられませんでした。\n新しい情報が入り次第、ここから提案します。",
    en: "We couldn't find anything nearby to suggest right now.\nWe'll share a suggestion here as soon as new information comes in.",
    "zh-TW": "目前找不到可以在附近推薦的資訊。\n一有新資訊，我們就會在這裡推薦給你。",
    ko: "지금은 근처에서 제안할 정보를 찾지 못했습니다.\n새 정보가 들어오는 대로 여기서 제안하겠습니다."
  },

  suggestion_fallback_generic_note: {
    ja: "現在地の近くにある情報です。",
    en: "This is information near your current location.",
    "zh-TW": "這是你目前位置附近的資訊。",
    ko: "현재 위치 근처에 있는 정보입니다."
  },

  suggestion_fallback_error_message: {
    ja: "現在、提案を準備できませんでした。少し時間をおいて、もう一度現在地を更新してください。",
    en: "We couldn't prepare a suggestion right now. Please wait a moment and refresh your location again.",
    "zh-TW": "目前無法準備推薦。請稍等一下，再重新更新你的目前位置。",
    ko: "지금은 제안을 준비하지 못했습니다. 잠시 후 현재 위치를 다시 업데이트해 주세요."
  },

  factual_heading: {
    ja: "今、知っておきたいこと",
    en: "Good to Know",
    "zh-TW": "現在值得知道的事",
    ko: "지금 알아 두면 좋은 것"
  },

  today_machinau_heading: {
    ja: "今、見てほしい",
    en: "Worth a Look Now",
    "zh-TW": "現在值得一看",
    ko: "지금 보셨으면 해요"
  },

  today_machinau_label: {
    ja: "運営情報",
    en: "Official",
    "zh-TW": "營運團隊資訊",
    ko: "운영 정보"
  },

  detail_button: {
    ja: "この情報を見る",
    en: "View Details",
    "zh-TW": "查看這則資訊",
    ko: "이 정보 보기"
  },

  nav_home: {
    ja: "ホーム",
    en: "Home",
    "zh-TW": "首頁",
    ko: "홈"
  },

  nav_find: {
    ja: "お店・施設",
    en: "Shops & Spots",
    "zh-TW": "店家・設施",
    ko: "가게·시설"
  },

  nav_location: {
    ja: "現在地",
    en: "Location",
    "zh-TW": "目前位置",
    ko: "현재 위치"
  },

  nav_mypage: {
    ja: "保存箱",
    en: "Saved Box",
    "zh-TW": "收藏箱",
    ko: "저장함"
  },

  brand_caption: {
    ja: "街の「今」がわかる案内所",
    en: "Your guide to what's happening in town",
    "zh-TW": "讓你掌握城市「現況」的嚮導",
    ko: "거리의 '지금'을 알 수 있는 안내소"
  },

  live_chip_label: {
    ja: "今を配信中",
    en: "Live Now",
    "zh-TW": "現況播報中",
    ko: "지금 라이브 중"
  },

  hero_description: {
    ja: "近くのお店、今日だけのイベント、旅先の<span class=\"hero-description-emphasis\">偶然の寄り道</span>。 今の沖縄が、ひと目でわかる。",
    en: "Nearby shops, one-day-only events, and <span class=\"hero-description-emphasis\">happy detours</span> along the way — Okinawa's \"right now,\" at a glance.",
    "zh-TW": "附近的店家、今天限定的活動、旅途中<span class=\"hero-description-emphasis\">意外的繞道小旅行</span>。 現在的沖繩，一眼就懂。",
    ko: "가까운 가게, 오늘만 열리는 이벤트, 여행지에서의 <span class=\"hero-description-emphasis\">우연한 샛길</span>. 지금의 오키나와를 한눈에 알 수 있습니다."
  },

  // 現在地ファーストUX STEP2｜取得前の説明文。取得後はlocation_message_success
  // (既存、変更なし)へgetLocation()が切り替える。
  location_message_initial: {
    ja: "今いる街の「今」をお届けします。まずは下のボタンを押してみてください。",
    en: "We'll show you what's happening right now in the town you're in. Start by tapping the button below.",
    "zh-TW": "我們會為你送上目前所在城市的「現況」。先點下面的按鈕試試吧。",
    ko: "지금 있는 거리의 '지금'을 전해 드립니다. 먼저 아래 버튼을 눌러 보세요."
  },

  location_permission_toggle_show: {
    ja: "許可し直す方法を見る",
    en: "How to allow location again",
    "zh-TW": "查看重新允許的方法",
    ko: "다시 허용하는 방법 보기"
  },

  // 位置情報取得失敗時の離脱防止｜失敗時(拒否・取得不可・時間切れ)に位置情報
  // カード内へ出す補足と「地域から探す」への逃げ道(#locationFailureActions)。
  location_failure_inapp_note: {
    ja: "LINEやInstagramなどのアプリから開いている場合は、SafariやChromeなどのブラウザで開くと位置情報を利用しやすくなります。",
    en: "If you opened Machinau inside an app like LINE or Instagram, opening it in a browser such as Safari or Chrome usually makes location easier to use.",
    "zh-TW": "如果你是從 LINE 或 Instagram 等 App 內開啟的，改用 Safari 或 Chrome 等瀏覽器開啟，會比較容易使用位置資訊。",
    ko: "LINE이나 Instagram 같은 앱에서 열고 계신 경우, Safari나 Chrome 같은 브라우저에서 열면 위치 정보를 이용하기 쉬워집니다."
  },

  location_failure_area_note: {
    ja: "位置情報なしでも「地域から探す」からマチナウを利用できます。",
    en: "You can still use Machinau without location — just search by area.",
    "zh-TW": "即使沒有位置資訊，也可以從「從地區搜尋」使用 Machinau。",
    ko: "위치 정보가 없어도 '지역으로 찾기'에서 Machinau를 이용할 수 있습니다."
  },

  location_failure_area_button: {
    ja: "都道府県・市区町村から",
    en: "By prefecture & city",
    "zh-TW": "依都道府縣・市區町村",
    ko: "도도부현·시구정촌에서"
  },

  location_permission_device_pc_label: {
    ja: "💻 パソコン",
    en: "💻 Computer",
    "zh-TW": "💻 電腦",
    ko: "💻 컴퓨터"
  },

  location_permission_iphone_safari_method1_title: {
    ja: "方法1：マチナウを開いたまま変更する",
    en: "Method 1: Change settings without closing Machinau",
    "zh-TW": "方法1：保持 Machinau 開啟並更改設定",
    ko: "방법 1: Machinau를 열어 둔 채 변경하기"
  },

  location_permission_iphone_safari_method1_step1: {
    ja: "① Safariで<strong>マチナウを開いたまま</strong>にします",
    en: "① Keep <strong>Machinau open</strong> in Safari",
    "zh-TW": "① 在 Safari 中<strong>保持 Machinau 開啟</strong>",
    ko: "① Safari에서 <strong>Machinau를 열어 둔 상태</strong>로 둡니다"
  },

  location_permission_iphone_safari_method1_step2: {
    ja: "② アドレスバー付近にある<strong>ページメニューのボタン</strong>を押します",
    en: "② Tap the <strong>page menu button</strong> near the address bar",
    "zh-TW": "② 點按網址列附近的<strong>頁面選單按鈕</strong>",
    ko: "② 주소 표시줄 근처에 있는 <strong>페이지 메뉴 버튼</strong>을 누릅니다"
  },

  location_permission_iphone_safari_method1_step3: {
    ja: "③ <strong>「Webサイトの設定」</strong>に進みます",
    en: "③ Go to <strong>\"Website Settings\"</strong>",
    "zh-TW": "③ 進入<strong>「網站設定」</strong>",
    ko: "③ <strong>'웹사이트 설정'</strong>으로 이동합니다"
  },

  location_permission_iphone_safari_method1_step4: {
    ja: "④ <strong>「位置情報」</strong>を押します",
    en: "④ Tap <strong>\"Location\"</strong>",
    "zh-TW": "④ 點按<strong>「位置資訊」</strong>",
    ko: "④ <strong>'위치 정보'</strong>를 누릅니다"
  },

  location_permission_iphone_safari_method1_step5: {
    ja: "⑤ <strong>「許可」</strong>を選びます",
    en: "⑤ Select <strong>\"Allow\"</strong>",
    "zh-TW": "⑤ 選擇<strong>「允許」</strong>",
    ko: "⑤ <strong>'허용'</strong>을 선택합니다"
  },

  location_permission_iphone_safari_method1_step6: {
    ja: "⑥ マチナウの画面へ戻ります",
    en: "⑥ Return to the Machinau screen",
    "zh-TW": "⑥ 返回 Machinau 畫面",
    ko: "⑥ Machinau 화면으로 돌아갑니다"
  },

  location_permission_iphone_safari_method1_step7: {
    ja: "⑦ <strong>「もう一度試す」</strong>を押します",
    en: "⑦ Tap <strong>\"Try Again\"</strong>",
    "zh-TW": "⑦ 點按<strong>「再試一次」</strong>",
    ko: "⑦ <strong>'다시 시도'</strong>를 누릅니다"
  },

  location_permission_iphone_safari_method1_note: {
    ja: "※iOSのバージョンにより、「…」などの追加操作が入る場合があります",
    en: "※ Depending on your iOS version, you may see an extra step such as tapping \"…\"",
    "zh-TW": "※依 iOS 版本不同，可能需要點按「…」等額外操作",
    ko: "※iOS 버전에 따라 '…' 등의 추가 조작이 필요할 수 있습니다"
  },

  location_permission_iphone_safari_method2_title: {
    ja: "それでも取得できない場合<br>方法2：iPhone本体の設定を確認",
    en: "Still not working?<br>Method 2: Check your iPhone's settings",
    "zh-TW": "還是無法取得時<br>方法2：檢查 iPhone 本身的設定",
    ko: "그래도 가져올 수 없는 경우<br>방법 2: iPhone 본체 설정 확인"
  },

  location_permission_iphone_safari_method2_step1: {
    ja: "① iPhoneの<strong>「設定」</strong>を開きます",
    en: "① Open <strong>\"Settings\"</strong> on your iPhone",
    "zh-TW": "① 開啟 iPhone 的<strong>「設定」</strong>",
    ko: "① iPhone의 <strong>'설정'</strong>을 엽니다"
  },

  location_permission_iphone_safari_method2_step2: {
    ja: "② <strong>「プライバシーとセキュリティ」</strong>を押します",
    en: "② Tap <strong>\"Privacy & Security\"</strong>",
    "zh-TW": "② 點按<strong>「隱私權與安全性」</strong>",
    ko: "② <strong>'개인정보 보호 및 보안'</strong>을 누릅니다"
  },

  location_permission_iphone_safari_method2_step3: {
    ja: "③ <strong>「位置情報サービス」</strong>を押します",
    en: "③ Tap <strong>\"Location Services\"</strong>",
    "zh-TW": "③ 點按<strong>「定位服務」</strong>",
    ko: "③ <strong>'위치 서비스'</strong>를 누릅니다"
  },

  location_permission_iphone_safari_method2_step4: {
    ja: "④ 画面上部の<strong>「位置情報サービス」がON</strong>になっているか確認します",
    en: "④ Check that <strong>\"Location Services\" is ON</strong> at the top of the screen",
    "zh-TW": "④ 確認畫面上方的<strong>「定位服務」已開啟</strong>",
    ko: "④ 화면 상단의 <strong>'위치 서비스'가 켜져</strong> 있는지 확인합니다"
  },

  location_permission_iphone_safari_method2_step5: {
    ja: "⑤ Safariに関係する位置情報設定を確認します",
    en: "⑤ Check the location setting for Safari",
    "zh-TW": "⑤ 檢查與 Safari 相關的位置資訊設定",
    ko: "⑤ Safari 관련 위치 정보 설정을 확인합니다"
  },

  location_permission_iphone_safari_method2_step6: {
    ja: "⑥ 位置情報を利用できる設定に変更します",
    en: "⑥ Change it to allow location access",
    "zh-TW": "⑥ 改為允許使用位置資訊的設定",
    ko: "⑥ 위치 정보를 이용할 수 있는 설정으로 변경합니다"
  },

  location_permission_iphone_safari_method2_step7: {
    ja: "⑦ マチナウへ戻ります",
    en: "⑦ Return to Machinau",
    "zh-TW": "⑦ 返回 Machinau",
    ko: "⑦ Machinau로 돌아갑니다"
  },

  location_permission_iphone_safari_method2_step8: {
    ja: "⑧ <strong>「もう一度試す」</strong>を押します",
    en: "⑧ Tap <strong>\"Try Again\"</strong>",
    "zh-TW": "⑧ 點按<strong>「再試一次」</strong>",
    ko: "⑧ <strong>'다시 시도'</strong>를 누릅니다"
  },

  location_permission_iphone_safari_method2_note: {
    ja: "※iOSのバージョンにより、ボタン名や表示位置が少し異なる場合があります。",
    en: "※ Button names and positions may vary slightly depending on your iOS version.",
    "zh-TW": "※依 iOS 版本不同，按鈕名稱和顯示位置可能略有不同。",
    ko: "※iOS 버전에 따라 버튼 이름이나 표시 위치가 조금 다를 수 있습니다."
  },

  location_permission_iphone_chrome_step1: {
    ja: "① iPhoneの<strong>「設定」</strong>を開きます",
    en: "① Open <strong>\"Settings\"</strong> on your iPhone",
    "zh-TW": "① 開啟 iPhone 的<strong>「設定」</strong>",
    ko: "① iPhone의 <strong>'설정'</strong>을 엽니다"
  },

  location_permission_iphone_chrome_step2: {
    ja: "② 下へスクロールして<strong>「Chrome」</strong>を探して押します",
    en: "② Scroll down and tap <strong>\"Chrome\"</strong>",
    "zh-TW": "② 向下捲動，找到並點按<strong>「Chrome」</strong>",
    ko: "② 아래로 스크롤하여 <strong>'Chrome'</strong>을 찾아 누릅니다"
  },

  location_permission_iphone_chrome_step3: {
    ja: "③ <strong>「位置情報」</strong>を押します",
    en: "③ Tap <strong>\"Location\"</strong>",
    "zh-TW": "③ 點按<strong>「位置資訊」</strong>",
    ko: "③ <strong>'위치 정보'</strong>를 누릅니다"
  },

  location_permission_iphone_chrome_step4: {
    ja: "④ 位置情報を許可する設定を選びます",
    en: "④ Select the setting that allows location access",
    "zh-TW": "④ 選擇允許位置資訊的設定",
    ko: "④ 위치 정보를 허용하는 설정을 선택합니다"
  },

  location_permission_iphone_chrome_step5: {
    ja: "⑤ マチナウへ戻ります",
    en: "⑤ Return to Machinau",
    "zh-TW": "⑤ 返回 Machinau",
    ko: "⑤ Machinau로 돌아갑니다"
  },

  location_permission_iphone_chrome_step6: {
    ja: "⑥ <strong>「もう一度試す」</strong>を押します",
    en: "⑥ Tap <strong>\"Try Again\"</strong>",
    "zh-TW": "⑥ 點按<strong>「再試一次」</strong>",
    ko: "⑥ <strong>'다시 시도'</strong>를 누릅니다"
  },

  location_permission_iphone_chrome_note: {
    ja: "※「位置情報」が表示されない場合は、iPhone本体の『設定 → プライバシーとセキュリティ → 位置情報サービス』も確認してください",
    en: "※ If you don't see \"Location,\" also check Settings → Privacy & Security → Location Services on your iPhone",
    "zh-TW": "※如果沒有顯示「位置資訊」，也請檢查 iPhone 本身的『設定 → 隱私權與安全性 → 定位服務』",
    ko: "※'위치 정보'가 표시되지 않는 경우, iPhone 본체의 '설정 → 개인정보 보호 및 보안 → 위치 서비스'도 확인해 주세요"
  },

  location_permission_android_step1: {
    ja: "① Chromeで<strong>マチナウを開いたまま</strong>にします",
    en: "① Keep <strong>Machinau open</strong> in Chrome",
    "zh-TW": "① 在 Chrome 中<strong>保持 Machinau 開啟</strong>",
    ko: "① Chrome에서 <strong>Machinau를 열어 둔 상태</strong>로 둡니다"
  },

  location_permission_android_step2: {
    ja: "② アドレスバー左側の<strong>サイト情報アイコン</strong>を押します",
    en: "② Tap the <strong>site info icon</strong> on the left of the address bar",
    "zh-TW": "② 點按網址列左側的<strong>網站資訊圖示</strong>",
    ko: "② 주소 표시줄 왼쪽의 <strong>사이트 정보 아이콘</strong>을 누릅니다"
  },

  location_permission_android_step3: {
    ja: "③ <strong>「権限」</strong>を押します",
    en: "③ Tap <strong>\"Permissions\"</strong>",
    "zh-TW": "③ 點按<strong>「權限」</strong>",
    ko: "③ <strong>'권한'</strong>을 누릅니다"
  },

  location_permission_android_step4: {
    ja: "④ <strong>「位置情報」</strong>を押します",
    en: "④ Tap <strong>\"Location\"</strong>",
    "zh-TW": "④ 點按<strong>「位置資訊」</strong>",
    ko: "④ <strong>'위치 정보'</strong>를 누릅니다"
  },

  location_permission_android_step5: {
    ja: "⑤ <strong>「許可」</strong>へ変更します",
    en: "⑤ Change it to <strong>\"Allow\"</strong>",
    "zh-TW": "⑤ 改為<strong>「允許」</strong>",
    ko: "⑤ <strong>'허용'</strong>으로 변경합니다"
  },

  location_permission_android_step6: {
    ja: "⑥ マチナウへ戻ります",
    en: "⑥ Return to Machinau",
    "zh-TW": "⑥ 返回 Machinau",
    ko: "⑥ Machinau로 돌아갑니다"
  },

  location_permission_android_step7: {
    ja: "⑦ <strong>「もう一度試す」</strong>を押します",
    en: "⑦ Tap <strong>\"Try Again\"</strong>",
    "zh-TW": "⑦ 點按<strong>「再試一次」</strong>",
    ko: "⑦ <strong>'다시 시도'</strong>를 누릅니다"
  },

  location_permission_android_note1: {
    ja: "※端末やChromeのバージョンによって、鍵マーク・調整アイコン・サイト情報など、アイコンや名称が異なる場合があります。",
    en: "※ Depending on your device and Chrome version, the icon may appear as a lock mark, sliders icon, or \"Site info\" instead.",
    "zh-TW": "※依裝置和 Chrome 版本不同，圖示可能顯示為鎖頭標誌、調整圖示或「網站資訊」等不同名稱。",
    ko: "※기기나 Chrome 버전에 따라 자물쇠 표시·조정 아이콘·사이트 정보 등 아이콘이나 명칭이 다를 수 있습니다."
  },

  location_permission_android_note2: {
    ja: "うまくいかない場合は、Chromeの<strong>︙ → 設定 → サイトの設定 → 位置情報</strong>から確認する方法もあります。",
    en: "If that doesn't help, you can also check via Chrome's <strong>︙ → Settings → Site settings → Location</strong>.",
    "zh-TW": "如果還是無法解決，也可以從 Chrome 的<strong>︙ → 設定 → 網站設定 → 位置資訊</strong>檢查。",
    ko: "잘되지 않는 경우, Chrome의 <strong>︙ → 설정 → 사이트 설정 → 위치 정보</strong>에서 확인하는 방법도 있습니다."
  },

  location_permission_android_device_note: {
    ja: "スマホ本体の位置情報がOFFになっている場合は、端末の設定で位置情報をONにしてください（設定画面の名前は機種によって異なります）。",
    en: "If location is turned off on the phone itself, turn it on in your device settings (the menu names differ by model).",
    "zh-TW": "如果手機本身的位置資訊已關閉，請在裝置設定中開啟位置資訊（設定畫面的名稱依機型而異）。",
    ko: "스마트폰 본체의 위치 정보가 꺼져 있는 경우, 기기 설정에서 위치 정보를 켜 주세요(설정 화면 이름은 기종에 따라 다릅니다)."
  },

  location_permission_pc_step1: {
    ja: "① Chromeで<strong>マチナウを開いたまま</strong>にします",
    en: "① Keep <strong>Machinau open</strong> in Chrome",
    "zh-TW": "① 在 Chrome 中<strong>保持 Machinau 開啟</strong>",
    ko: "① Chrome에서 <strong>Machinau를 열어 둔 상태</strong>로 둡니다"
  },

  location_permission_pc_step2: {
    ja: "② アドレスバー左側の<strong>サイト情報アイコン</strong>をクリックします",
    en: "② Click the <strong>site info icon</strong> on the left of the address bar",
    "zh-TW": "② 點擊網址列左側的<strong>網站資訊圖示</strong>",
    ko: "② 주소 표시줄 왼쪽의 <strong>사이트 정보 아이콘</strong>을 클릭합니다"
  },

  location_permission_pc_step3: {
    ja: "③ <strong>「サイトの設定」</strong>をクリックします",
    en: "③ Click <strong>\"Site settings\"</strong>",
    "zh-TW": "③ 點擊<strong>「網站設定」</strong>",
    ko: "③ <strong>'사이트 설정'</strong>을 클릭합니다"
  },

  location_permission_pc_step4: {
    ja: "④ <strong>「位置情報」</strong>を探します",
    en: "④ Find <strong>\"Location\"</strong>",
    "zh-TW": "④ 找到<strong>「位置資訊」</strong>",
    ko: "④ <strong>'위치 정보'</strong>를 찾습니다"
  },

  location_permission_pc_step5: {
    ja: "⑤ <strong>「許可」</strong>へ変更します",
    en: "⑤ Change it to <strong>\"Allow\"</strong>",
    "zh-TW": "⑤ 改為<strong>「允許」</strong>",
    ko: "⑤ <strong>'허용'</strong>으로 변경합니다"
  },

  location_permission_pc_step6: {
    ja: "⑥ マチナウの画面へ戻ります",
    en: "⑥ Return to the Machinau screen",
    "zh-TW": "⑥ 返回 Machinau 畫面",
    ko: "⑥ Machinau 화면으로 돌아갑니다"
  },

  location_permission_pc_step7: {
    ja: "⑦ 必要であればページを再読み込みします",
    en: "⑦ Reload the page if needed",
    "zh-TW": "⑦ 如有需要，重新載入頁面",
    ko: "⑦ 필요하면 페이지를 새로 고칩니다"
  },

  location_permission_pc_step8: {
    ja: "⑧ <strong>「もう一度試す」</strong>を押します",
    en: "⑧ Click <strong>\"Try Again\"</strong>",
    "zh-TW": "⑧ 點擊<strong>「再試一次」</strong>",
    ko: "⑧ <strong>'다시 시도'</strong>를 누릅니다"
  },

  location_permission_pc_note1: {
    ja: "うまくいかない場合は、Chromeの<strong>︙ → 設定 → プライバシーとセキュリティ → サイトの設定 → 位置情報</strong>も確認してください。",
    en: "If that doesn't help, also check via Chrome's <strong>︙ → Settings → Privacy and security → Site settings → Location</strong>.",
    "zh-TW": "如果還是無法解決，也請檢查 Chrome 的<strong>︙ → 設定 → 隱私權與安全性 → 網站設定 → 位置資訊</strong>。",
    ko: "잘되지 않는 경우, Chrome의 <strong>︙ → 설정 → 개인정보 보호 및 보안 → 사이트 설정 → 위치 정보</strong>도 확인해 주세요."
  },

  location_permission_pc_note2: {
    ja: "Windows / Mac本体の位置情報がOFFの場合は、ブラウザ側だけでは取得できない場合があるため、パソコン本体の位置情報設定も確認してください。",
    en: "If location is turned off in your Windows or Mac system settings, the browser alone can't access it — please check your computer's system-level location settings too.",
    "zh-TW": "如果 Windows / Mac 本身的位置資訊已關閉，僅靠瀏覽器可能無法取得，請也檢查電腦本身的位置資訊設定。",
    ko: "Windows / Mac 본체의 위치 정보가 꺼져 있는 경우 브라우저만으로는 가져올 수 없을 수 있으므로, 컴퓨터 본체의 위치 정보 설정도 확인해 주세요."
  },

  location_permission_guide_footer: {
    ja: "設定を変更したら、この画面に戻って「もう一度試す」を押してください。",
    en: "After changing the setting, come back to this screen and tap \"Try Again.\"",
    "zh-TW": "更改設定後，請回到這個畫面並點按「再試一次」。",
    ko: "설정을 변경한 뒤 이 화면으로 돌아와 '다시 시도'를 눌러 주세요."
  },

  shops_current_location_order: {
    ja: "現在地から近い順",
    en: "Nearest First",
    "zh-TW": "依距離由近到遠",
    ko: "현재 위치에서 가까운 순"
  },

  // 地域から探す｜市区町村を選んだ時の店舗セクション。{AREA}は
  // japan-municipalities.jsの市区町村名(日本語のまま)に置き換える。
  shops_region_heading: {
    ja: "{AREA}で楽しめる場所",
    en: "Places to Enjoy in {AREA}",
    "zh-TW": "{AREA} 好玩的地方",
    ko: "{AREA}에서 즐길 수 있는 장소"
  },

  shops_region_order: {
    ja: "新しい順",
    en: "Newest First",
    "zh-TW": "依最新順序",
    ko: "최신순"
  },

  shops_region_note: {
    ja: "選んだ街に掲載中のお店・施設です（現在地からの距離では絞り込んでいません）。",
    en: "Shops and spots listed in the town you picked (not limited by distance from you).",
    "zh-TW": "這是您所選地區中刊登的店家・設施（並未依與目前位置的距離篩選）。",
    ko: "선택한 거리에서 게재 중인 가게·시설입니다(현재 위치로부터의 거리로 좁히지 않았습니다)."
  },

  shops_region_back_button: {
    ja: "📍 現在地の近くに戻る",
    en: "📍 Back to places near me",
    "zh-TW": "📍 回到目前位置附近",
    ko: "📍 현재 위치 근처로 돌아가기"
  },

  shops_region_other_button: {
    ja: "🗺️ ほかの地域を選ぶ",
    en: "🗺️ Pick another area",
    "zh-TW": "🗺️ 選擇其他地區",
    ko: "🗺️ 다른 지역 선택하기"
  },

  shops_nearby_empty: {
    ja: "現在地から15km以内に、掲載中のお店・施設はまだありません。ほかの地域のお店・施設は「地域から探す」で見られます。",
    en: "There are no listed places within 15 km of you yet. You can browse other areas with \"Explore by Area.\"",
    "zh-TW": "目前位置 15 公里內還沒有刊登的店家・設施。其他地區的店家・設施可以從「從地區搜尋」查看。",
    ko: "현재 위치에서 15km 이내에 게재 중인 가게·시설은 아직 없습니다. 다른 지역의 가게·시설은 '지역으로 찾기'에서 볼 수 있습니다."
  },
  shops_nearby_empty_area_button: {
    ja: "地域から探す",
    en: "Explore by Area",
    "zh-TW": "從地區搜尋",
    ko: "지역으로 찾기"
  },
  shops_region_empty: {
    ja: "現在、この地域に掲載中のお店・施設はありません。",
    en: "There are no shops or spots listed in this area yet.",
    "zh-TW": "目前這個地區沒有刊登的店家・設施。",
    ko: "현재 이 지역에 게재 중인 가게·시설은 없습니다."
  },

  shops_loading: {
    ja: "掲載中の情報を読み込んでいます…",
    en: "Loading listings…",
    "zh-TW": "正在載入刊登中的資訊…",
    ko: "게재 중인 정보를 불러오고 있습니다…"
  },

  // お店カードの紹介文の訳が届くまでの表示(原文が一瞬見えるのを防ぐ)。
  shop_description_loading: {
    ja: "紹介文を読み込んでいます…",
    en: "Loading description…",
    "zh-TW": "正在載入介紹…",
    ko: "소개글을 불러오고 있습니다…"
  },

  more_button: {
    ja: "もっと見る",
    en: "Show More",
    "zh-TW": "查看更多",
    ko: "더 보기"
  },

  // TOP店舗一覧の全件表示中に「もっと見る」ボタンが切り替わる文言
  // (app.jsのrenderShops()がボタンのdata-i18nをmore_button⇔close_buttonで切り替える)。
  close_button: {
    ja: "閉じる",
    en: "Close",
    "zh-TW": "關閉",
    ko: "닫기"
  },

  // サイト全体改善 G｜保存箱の共有。送るのは公開中のお店・施設の ID だけ(位置情報・利用者の情報は含めない)。
  travel_box_share_button: {
    ja: "保存したお店・施設をシェアする",
    en: "Share saved shops & places",
    "zh-TW": "分享收藏的店家・設施",
    ko: "저장한 가게·시설 공유하기"
  },
  travel_box_share_note: {
    ja: "送れるのは公開中のお店・施設だけで、一度に最大30件までです。リンクに位置情報やあなたの情報は含まれません。",
    en: "Only places that are currently listed are sent, up to 30 at a time. The link doesn't include your location or any personal information.",
    "zh-TW": "可傳送的僅限公開中的店家與設施，一次最多 30 件。連結中不包含位置資訊或您的個人資訊。",
    ko: "보낼 수 있는 것은 공개 중인 가게·시설뿐이며, 한 번에 최대 30건까지입니다. 링크에는 위치 정보나 당신의 정보가 포함되지 않습니다."
  },
  // サイト全体改善 第3弾｜TOP のフッターの名前・読みもの一覧(column-list.html)・投稿の入口(contribute.html)。
  footer_brand: {
    ja: "マチナウ",
    en: "Machinau",
    "zh-TW": "Machinau",
    ko: "Machinau"
  },
  column_list_doc_title: {
    ja: "マチナウ読み物 一覧｜マチナウ",
    en: "Machinau Reads | Machinau",
    "zh-TW": "Machinau 文章列表｜Machinau",
    ko: "Machinau 읽을거리 목록｜Machinau"
  },
  column_list_brand: {
    ja: "マチナウ読み物",
    en: "Machinau Reads",
    "zh-TW": "Machinau 文章",
    ko: "Machinau 읽을거리"
  },
  column_list_heading: {
    ja: "読み物を探す",
    en: "Find an article",
    "zh-TW": "尋找文章",
    ko: "읽을거리 찾기"
  },
  column_list_month_label: {
    ja: "掲載年月",
    en: "Month published",
    "zh-TW": "刊登年月",
    ko: "게재 연월"
  },
  column_list_category_label: {
    ja: "カテゴリー",
    en: "Category",
    "zh-TW": "分類",
    ko: "카테고리"
  },
  column_list_all: {
    ja: "すべて",
    en: "All",
    "zh-TW": "全部",
    ko: "전체"
  },
  column_list_reset: {
    ja: "条件をリセット",
    en: "Clear filters",
    "zh-TW": "重設條件",
    ko: "조건 초기화"
  },
  column_list_loading: {
    ja: "読み込んでいます…",
    en: "Loading…",
    "zh-TW": "載入中…",
    ko: "불러오고 있습니다…"
  },
  column_list_no_match: {
    ja: "この条件に一致する読み物はまだありません。",
    en: "No articles match these filters yet.",
    "zh-TW": "目前尚無符合此條件的文章。",
    ko: "이 조건에 맞는 읽을거리는 아직 없습니다."
  },
  column_list_load_error: {
    ja: "読み物を読み込めませんでした。時間をおいて再度お試しください。",
    en: "We couldn't load the articles. Please try again later.",
    "zh-TW": "無法載入文章。請稍後再試一次。",
    ko: "읽을거리를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."
  },
  column_list_language_note: {
    ja: "",
    en: "Some titles and summaries are shown in Japanese because an English version isn't ready yet. Open an article to read it in English.",
    "zh-TW": "部分標題與摘要尚無繁體中文版本，因此以日文顯示。開啟文章即可閱讀繁體中文版。",
    ko: "일부 제목과 요약은 한국어판이 아직 준비되지 않아 일본어로 표시됩니다. 글을 열면 한국어로 읽을 수 있습니다."
  },
  column_list_back: {
    ja: "← マチナウTOPへ戻る",
    en: "← Back to Machinau",
    "zh-TW": "← 返回 Machinau 首頁",
    ko: "← Machinau TOP으로 돌아가기"
  },
  "column_category_街を知る": {
    ja: "街を知る",
    en: "Know the Town",
    "zh-TW": "認識城市",
    ko: "거리를 알기"
  },
  "column_category_街を歩く": {
    ja: "街を歩く",
    en: "Walk the Town",
    "zh-TW": "漫步城市",
    ko: "거리 걷기"
  },
  "column_category_食べる・飲む": {
    ja: "食べる・飲む",
    en: "Eat & Drink",
    "zh-TW": "美食與飲品",
    ko: "먹기·마시기"
  },
  "column_category_見る・遊ぶ": {
    ja: "見る・遊ぶ",
    en: "See & Do",
    "zh-TW": "觀光・遊樂",
    ko: "보기·즐기기"
  },
  "column_category_地元のくらし": {
    ja: "地元のくらし",
    en: "Local Life",
    "zh-TW": "在地生活",
    ko: "현지 생활"
  },
  "column_category_旅のヒント": {
    ja: "旅のヒント",
    en: "Travel Tips",
    "zh-TW": "旅行小提示",
    ko: "여행 팁"
  },
  "column_category_ちょっと深掘り": {
    ja: "ちょっと深掘り",
    en: "A Little Deeper",
    "zh-TW": "深入一點",
    ko: "조금 더 깊이 보기"
  },
  contribute_doc_title: {
    ja: "この街で、何か見つけた？｜マチナウ",
    en: "Found something in town? | Machinau",
    "zh-TW": "在這座城市，有什麼新發現嗎？｜Machinau",
    ko: "이 거리에서 뭔가 찾으셨나요?｜Machinau"
  },
  contribute_brand_caption: {
    ja: "街の「今」がわかる案内所",
    en: "Your guide to what's happening in town",
    "zh-TW": "讓你掌握城市「現況」的資訊站",
    ko: "거리의 '지금'을 알 수 있는 안내소"
  },
  contribute_home_link: {
    ja: "← トップへ戻る",
    en: "← Back to top",
    "zh-TW": "← 返回首頁",
    ko: "← 처음으로 돌아가기"
  },
  contribute_hero_label: {
    ja: "街のみんなで届ける",
    en: "Shared by the people in town",
    "zh-TW": "由城市裡的大家一起傳遞",
    ko: "거리의 모두가 전합니다"
  },
  contribute_heading: {
    ja: "この街で、何か見つけた？",
    en: "Found something in town?",
    "zh-TW": "在這座城市，有什麼新發現嗎？",
    ko: "이 거리에서 뭔가 찾으셨나요?"
  },
  contribute_lead: {
    ja: "イベント、お店、景色、街のちょっとした変化。\n見つけた「今」を、写真付きでも投稿できます。",
    en: "Events, shops, views, little changes around town.\nShare what you found right now, with or without photos.",
    "zh-TW": "活動、店家、風景、城市裡的小小變化。\n找到的「現況」，也可以附上照片發布。",
    ko: "이벤트, 가게, 풍경, 거리의 작은 변화.\n찾은 '지금'을 사진과 함께 게시할 수도 있습니다."
  },
  contribute_street_heading: {
    ja: "投稿してみませんか？",
    en: "Anything to share?",
    "zh-TW": "要不要來發布看看？",
    ko: "게시해 보시겠어요?"
  },
  contribute_street_text: {
    ja: "景色、お店、イベント、ちょっとした発見など。\n写真なしでも、写真を付けても投稿できます。",
    en: "A view, a shop, an event, a small discovery.\nYou can post with or without photos.",
    "zh-TW": "風景、店家、活動、小小的發現等等。\n沒有照片也可以發布，也可以附上照片。",
    ko: "풍경, 가게, 이벤트, 작은 발견 등.\n사진 없이도, 사진을 붙여서도 게시할 수 있습니다."
  },
  contribute_street_message: {
    ja: "あなたが今見つけたものが、次の旅行者の「知っててよかった」になる。",
    en: "What you found today could be what the next traveler is glad to know.",
    "zh-TW": "你現在找到的東西，將成為下一位旅行者「幸好有知道」的事。",
    ko: "당신이 지금 찾은 것이 다음 여행자의 '알아 두길 잘했다'가 됩니다."
  },
  contribute_street_cta: {
    ja: "街の「今」を投稿する →",
    en: "Post what's happening now →",
    "zh-TW": "發布城市的「現況」 →",
    ko: "거리의 '지금' 게시하기 →"
  },
  contribute_thread_heading: {
    ja: "街の今スレッド",
    en: "Town Now Threads",
    "zh-TW": "城市現況討論串",
    ko: "거리의 지금 스레드"
  },
  contribute_thread_text: {
    ja: "その場所について、聞きたいこと・伝えたいことを書いて、近くの人と話せます。\n会話はその日の夜12時まで。",
    en: "Ask or share something about a place and talk with people nearby.\nConversations end at midnight that day.",
    "zh-TW": "關於那個地方，可以寫下想問的事、想傳達的事，和附近的人聊聊。\n對話到當天午夜12點為止。",
    ko: "그 장소에 대해 묻고 싶은 것·전하고 싶은 것을 적어 근처 사람들과 이야기할 수 있습니다.\n대화는 그날 밤 12시까지입니다."
  },
  contribute_thread_cta: {
    ja: "新しいスレッドを立てる →",
    en: "Start a new thread →",
    "zh-TW": "建立新的討論串 →",
    ko: "새 스레드 만들기 →"
  },
  contribute_shop_heading: {
    ja: "お店・施設の方へ",
    en: "For shops & venues",
    "zh-TW": "致店家・設施業者",
    ko: "가게·시설 관계자분께"
  },
  contribute_shop_text: {
    ja: "お店・施設からは、店舗アカウントで今だけ投稿ができます（有効な閲覧があった日だけ1店舗100円・税込）。",
    en: "Shops and venues can post \"Just for Now\" updates from a business account. Details and fees are explained on the next page (in Japanese).",
    "zh-TW": "店家與設施可透過店家帳號發布今日限定貼文（僅在有有效瀏覽的日子收費，每間店家 100 日圓，含稅）。",
    ko: "가게·시설에서는 가게 계정으로 지금만 게시물을 올릴 수 있습니다(유효한 조회가 있었던 날만 가게 1곳당 100엔·세금 포함)."
  },
  contribute_shop_cta: {
    ja: "投稿について詳しく見る →",
    en: "Learn more (in Japanese) →",
    "zh-TW": "查看發布的詳細說明 →",
    ko: "게시물에 대해 자세히 보기 →"
  },
  contribute_rules_heading: {
    ja: "投稿する前に",
    en: "Before you post",
    "zh-TW": "發布前須知",
    ko: "게시하기 전에"
  },
  contribute_rule_photo: {
    ja: "写真は自分で撮影したもの、または投稿権限があるものをお使いください",
    en: "Use photos you took yourself or have permission to post.",
    "zh-TW": "請使用您自己拍攝的照片，或您有權發布的照片",
    ko: "사진은 직접 촬영한 것, 또는 게시 권한이 있는 것을 사용해 주세요"
  },
  contribute_rule_privacy: {
    ja: "個人が特定できる写真は避けるなど、プライバシーへの配慮をお願いします",
    en: "Please respect privacy and avoid photos that identify people.",
    "zh-TW": "請避免使用可辨識個人的照片，並請注意隱私",
    ko: "개인을 특정할 수 있는 사진을 피하는 등 개인정보 보호에 배려해 주시기 바랍니다"
  },
  contribute_rule_review: {
    ja: "街の発見・今だけ投稿・掲示板の一般投稿は、安全確認のうえ原則すぐ公開されます。安全・災害・交通に関する内容などは、運営が確認してから公開します",
    en: "Spotted Nearby, Just for Now, and general board posts are, in principle, published right away after a safety check. Posts about safety, disasters, or traffic, and others that need a closer look, are reviewed by the Machinau team before publishing.",
    "zh-TW": "「街頭發現」、「今日限定」與留言板的一般貼文，原則上會在安全確認後立即公開。涉及安全、災害、交通等內容，將先由營運團隊確認再公開。",
    ko: "거리의 발견·지금만 게시물·게시판의 일반 게시물은 안전 확인 후 원칙적으로 바로 공개됩니다. 안전·재해·교통에 관한 내용 등은 운영 측이 확인한 뒤 공개합니다"
  },
  contribute_rule_emergency: {
    ja: "危険情報・緊急を要する情報は、まず消防・警察等の公的機関へご連絡ください",
    en: "For dangers or emergencies, contact the fire department, police or other authorities first.",
    "zh-TW": "如有危險資訊或緊急資訊，請先聯絡消防、警察等政府機關",
    ko: "위험 정보·긴급한 정보는 먼저 소방·경찰 등 공공기관에 연락해 주세요"
  },
  contribute_rule_false: {
    ja: "虚偽の情報や、他者の権利を侵害する投稿はご遠慮ください",
    en: "Do not post false information or anything that infringes others' rights.",
    "zh-TW": "請勿發布不實資訊，或侵害他人權利的內容",
    ko: "허위 정보나 타인의 권리를 침해하는 게시물은 삼가 주세요"
  },
  contribute_rules_more_before: {
    ja: "詳しくは",
    en: "See the ",
    "zh-TW": "詳情請參閱",
    ko: "자세한 내용은 "
  },
  contribute_terms_link: {
    ja: "利用規約",
    en: "Terms of Service",
    "zh-TW": "使用條款",
    ko: "이용약관"
  },
  contribute_rules_more_and: {
    ja: "・",
    en: " and ",
    "zh-TW": "・",
    ko: " 및 "
  },
  contribute_privacy_link: {
    ja: "プライバシーポリシー",
    en: "Privacy Policy",
    "zh-TW": "隱私權政策",
    ko: "개인정보처리방침"
  },
  contribute_rules_more_after: {
    ja: "をご覧ください。",
    en: " (in Japanese).",
    "zh-TW": "。",
    ko: "을 확인해 주세요."
  },
  contribute_back: {
    ja: "← マチナウTOPへ戻る",
    en: "← Back to Machinau",
    "zh-TW": "← 返回 Machinau 首頁",
    ko: "← Machinau TOP으로 돌아가기"
  },
  // サイト全体改善 第4弾｜town-now-post.html の固定の文言(英語の TOP から移っても日本語に戻らない)。
  townnow_post_heading: {
    ja: "街の今スレッド",
    en: "Town Now Threads",
    "zh-TW": "城市現況討論串",
    ko: "거리의 지금 스레드"
  },
  townnow_post_lead: {
    ja: "その場所について、聞きたいこと・伝えたいことを書いてください。話題の場所の近くにいる人に表示され、その日の夜12時に公開を終了します。",
    en: "Ask or share something about a place. Your post is shown to people near that place and stays up until midnight that day.",
    "zh-TW": "請寫下關於那個地方想問的事、想傳達的事。內容會顯示給在話題地點附近的人，並於當天午夜12點結束公開。",
    ko: "그 장소에 대해 묻고 싶은 것·전하고 싶은 것을 적어 주세요. 화제의 장소 근처에 있는 사람에게 표시되며, 그날 밤 12시에 공개가 종료됩니다."
  },
  townnow_post_place_label: {
    ja: "どこの話？",
    en: "Which place?",
    "zh-TW": "是哪裡的話題？",
    ko: "어디 이야기인가요?"
  },
  townnow_post_use_current_location: {
    ja: "現在地を使う",
    en: "Use my location",
    "zh-TW": "使用目前位置",
    ko: "현재 위치 사용하기"
  },
  townnow_post_choose_place: {
    ja: "場所を選ぶ",
    en: "Choose a place",
    "zh-TW": "選擇地點",
    ko: "장소 선택하기"
  },
  townnow_post_prefecture_label: {
    ja: "都道府県",
    en: "Prefecture",
    "zh-TW": "都道府縣",
    ko: "도도부현"
  },
  townnow_post_municipality_label: {
    ja: "市区町村",
    en: "City / town",
    "zh-TW": "市區町村",
    ko: "시구정촌"
  },
  townnow_post_select_placeholder: {
    ja: "選択してください",
    en: "Please choose",
    "zh-TW": "請選擇",
    ko: "선택해 주세요"
  },
  townnow_post_prefecture_first: {
    ja: "先に都道府県を選んでください",
    en: "Choose a prefecture first",
    "zh-TW": "請先選擇都道府縣",
    ko: "먼저 도도부현을 선택해 주세요"
  },
  townnow_post_confirm_place: {
    ja: "この場所にする",
    en: "Use this place",
    "zh-TW": "就選這個地點",
    ko: "이 장소로 하기"
  },
  townnow_post_place_hint: {
    ja: "施設の場所が分からない場合は、所在地の市区町村を調べて選んでください。",
    en: "If you're not sure where a place is, look up its city or town and choose that.",
    "zh-TW": "如果不知道設施的位置，請查詢其所在的市區町村並選擇。",
    ko: "시설의 장소를 모르는 경우, 소재지의 시구정촌을 찾아 선택해 주세요."
  },
  townnow_post_text_label: {
    ja: "何を聞く・伝える？",
    en: "What do you want to ask or share?",
    "zh-TW": "想問什麼・想傳達什麼？",
    ko: "무엇을 묻거나 전하시겠어요?"
  },
  townnow_post_submit: {
    ja: "投稿する",
    en: "Post",
    "zh-TW": "發布",
    ko: "게시하기"
  },
  townnow_post_back_top: {
    ja: "マチナウTOPへ戻る",
    en: "Back to Machinau",
    "zh-TW": "返回 Machinau 首頁",
    ko: "Machinau TOP으로 돌아가기"
  },
  townnow_post_back_top_arrow: {
    ja: "← マチナウTOPへ戻る",
    en: "← Back to Machinau",
    "zh-TW": "← 返回 Machinau 首頁",
    ko: "← Machinau TOP으로 돌아가기"
  },
  townnow_post_text_placeholder: {
    ja: "例：今からおきなわワールド行くけど、おすすめある？",
    en: "e.g. Heading to Okinawa World now. Any tips?",
    "zh-TW": "例：現在要去沖繩世界，有什麼推薦的嗎？",
    ko: "예: 지금 오키나와 월드에 가는데, 추천 있나요?"
  },
  townnow_post_error_no_geolocation: {
    ja: "この端末では現在地を取得できません。「場所を選ぶ」をお使いください。",
    en: "This device can't get your location. Please use \"Choose a place\".",
    "zh-TW": "此裝置無法取得目前位置。請使用「選擇地點」。",
    ko: "이 기기에서는 현재 위치를 가져올 수 없습니다. '장소 선택하기'를 이용해 주세요."
  },
  townnow_post_locating: {
    ja: "現在地を取得しています…",
    en: "Getting your location…",
    "zh-TW": "正在取得目前位置…",
    ko: "현재 위치를 가져오고 있습니다…"
  },
  townnow_post_error_maps: {
    ja: "地図情報の読み込みに失敗しました。時間をおいて、もう一度お試しください。",
    en: "We couldn't load the map data. Please try again later.",
    "zh-TW": "無法載入地圖資訊。請稍後再試一次。",
    ko: "지도 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."
  },
  townnow_post_error_region: {
    ja: "現在地の市区町村を特定できませんでした。「場所を選ぶ」をお使いください。",
    en: "We couldn't find the city or town for your location. Please use \"Choose a place\".",
    "zh-TW": "無法確定目前位置的市區町村。請使用「選擇地點」。",
    ko: "현재 위치의 시구정촌을 특정하지 못했습니다. '장소 선택하기'를 이용해 주세요."
  },
  townnow_post_error_location: {
    ja: "現在地を取得できませんでした。位置情報の利用を許可するか、「場所を選ぶ」をお使いください。",
    en: "We couldn't get your location. Allow location access or use \"Choose a place\".",
    "zh-TW": "無法取得目前位置。請允許使用位置資訊，或使用「選擇地點」。",
    ko: "현재 위치를 가져오지 못했습니다. 위치 정보 이용을 허용하거나 '장소 선택하기'를 이용해 주세요."
  },
  townnow_post_checking_place: {
    ja: "場所を確認しています…",
    en: "Checking the place…",
    "zh-TW": "正在確認地點…",
    ko: "장소를 확인하고 있습니다…"
  },
  townnow_post_error_place: {
    ja: "この場所を確認できませんでした。時間をおいて、もう一度お試しください。",
    en: "We couldn't confirm this place. Please try again later.",
    "zh-TW": "無法確認這個地點。請稍後再試一次。",
    ko: "이 장소를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요."
  },
  townnow_post_sending: {
    ja: "送信しています…",
    en: "Sending…",
    "zh-TW": "傳送中…",
    ko: "전송하고 있습니다…"
  },
  townnow_post_done_visible: {
    ja: "投稿しました。話題の場所の近くにいる人に表示されます。",
    en: "Posted. It's shown to people near the place.",
    "zh-TW": "已發布。內容會顯示給在話題地點附近的人。",
    ko: "게시했습니다. 화제의 장소 근처에 있는 사람에게 표시됩니다."
  },
  townnow_post_done_review: {
    ja: "投稿を受け付けました。確認後に公開されます。",
    en: "Thanks! Your post will be published after review.",
    "zh-TW": "已收到您的發布。確認後將會公開。",
    ko: "게시물을 접수했습니다. 확인 후 공개됩니다."
  },
  townnow_post_error_rate: {
    ja: "短時間に続けて投稿されています。少し待ってから、もう一度お試しください。",
    en: "You're posting too often. Please wait a moment and try again.",
    "zh-TW": "您在短時間內連續發布。請稍等一下再試一次。",
    ko: "짧은 시간에 연속으로 게시하고 있습니다. 잠시 기다린 뒤 다시 시도해 주세요."
  },
  townnow_post_error_invalid: {
    ja: "投稿できませんでした。場所と内容を確認して、もう一度お試しください。",
    en: "We couldn't post this. Check the place and your message, then try again.",
    "zh-TW": "無法發布。請確認地點與內容後再試一次。",
    ko: "게시하지 못했습니다. 장소와 내용을 확인한 뒤 다시 시도해 주세요."
  },
  townnow_post_error_generic: {
    ja: "投稿できませんでした。時間をおいて、もう一度お試しください。",
    en: "We couldn't post this. Please try again later.",
    "zh-TW": "無法發布。請稍後再試一次。",
    ko: "게시하지 못했습니다. 잠시 후 다시 시도해 주세요."
  },
  townnow_post_place_selected: {
    ja: "どこの話：{place}",
    en: "Place: {place}",
    "zh-TW": "話題地點：{place}",
    ko: "어디 이야기: {place}"
  },
  townnow_post_place_current: {
    ja: "{place}（現在地）",
    en: "{place} (your location)",
    "zh-TW": "{place}（目前位置）",
    ko: "{place}(현재 위치)"
  },
  townnow_post_current_location: {
    ja: "現在地",
    en: "Your location",
    "zh-TW": "目前位置",
    ko: "현재 위치"
  },
  townnow_post_doc_title: {
    ja: "街の今スレッド｜マチナウ",
    en: "Town Now Threads | Machinau",
    "zh-TW": "城市現況討論串｜Machinau",
    ko: "거리의 지금 스레드｜Machinau"
  },
  // サイト全体改善 第4弾｜community-board-post.html の固定の文言(英語の TOP から移っても日本語に戻らない)。
  board_post_label: {
    ja: "街の掲示板",
    en: "Community Board",
    "zh-TW": "城市留言板",
    ko: "거리 게시판"
  },
  board_post_heading: {
    ja: "この街を訪れる人に、知ってほしいことを残そう",
    en: "Leave a tip for people visiting this town",
    "zh-TW": "為造訪這座城市的人，留下你希望他們知道的事",
    ko: "이 거리를 방문하는 사람에게 알리고 싶은 것을 남겨 보세요"
  },
  board_post_lead: {
    ja: "「豊見城といえばマンゴーだよ」「ここから見る夕日がきれいだよ」など、旅行者や次にこの街を訪れる人へ伝えたいひとことを投稿できます。安全確認で問題がなければ、すぐに街の掲示板に掲載されます。安全・災害・交通に関する内容などは、確認してから掲載します。",
    en: "Share a short tip for travelers and the next visitors, like \"Tomigusuku is all about mangoes\" or \"The sunset from here is beautiful.\" Posts that pass the safety check appear on the board right away. Posts about safety, disasters, or traffic, and others that need a closer look, appear after review.",
    "zh-TW": "您可以發布想傳達給旅行者或下一位造訪這座城市的人的一句話，例如「說到豐見城就是芒果喔」「從這裡看的夕陽很美喔」。通過安全確認的投稿會立即刊登在城市留言板上。涉及安全、災害、交通等內容，將經確認後刊登。",
    ko: "'도미구스쿠 하면 망고야', '여기서 보는 노을이 아름다워' 등 여행자나 다음에 이 거리를 방문할 사람에게 전하고 싶은 한마디를 게시할 수 있습니다. 안전 확인에 문제가 없으면 바로 거리 게시판에 게재됩니다. 안전·재해·교통에 관한 내용 등은 확인한 뒤 게재합니다."
  },
  board_post_current_location_label: {
    ja: "現在地",
    en: "Your location",
    "zh-TW": "目前位置",
    ko: "현재 위치"
  },
  board_post_detect_location: {
    ja: "現在地から対象の街を調べる",
    en: "Find the town from my location",
    "zh-TW": "從目前位置查詢目標城市",
    ko: "현재 위치에서 대상 거리 알아보기"
  },
  board_post_text_label: {
    ja: "投稿内容",
    en: "Your message",
    "zh-TW": "發布內容",
    ko: "게시 내용"
  },
  board_post_submit: {
    ja: "投稿する",
    en: "Post",
    "zh-TW": "發布",
    ko: "게시하기"
  },
  board_post_back_top_arrow: {
    ja: "← マチナウTOPへ戻る",
    en: "← Back to Machinau",
    "zh-TW": "← 返回 Machinau 首頁",
    ko: "← Machinau TOP으로 돌아가기"
  },
  board_post_done: {
    ja: "投稿ありがとうございます。\n内容を確認後、街の掲示板に掲載します。",
    en: "Thank you for posting.\nIt will appear on the board after review.",
    "zh-TW": "感謝您的發布。\n內容確認後，將刊登在城市留言板上。",
    ko: "게시해 주셔서 감사합니다.\n내용 확인 후 거리 게시판에 게재합니다."
  },
  board_post_done_published: {
    ja: "投稿ありがとうございます。\n街の掲示板に掲載しました。",
    en: "Thank you for posting.\nYour post is now on the board.",
    "zh-TW": "感謝您的發布。\n已刊登在城市留言板上。",
    ko: "게시해 주셔서 감사합니다.\n거리 게시판에 게재했습니다."
  },
  board_post_text_placeholder: {
    ja: "例：豊見城といえばマンゴーだよ。ぜひ食べてみて！",
    en: "e.g. Tomigusuku is famous for mangoes. Be sure to try one!",
    "zh-TW": "例：說到豐見城就是芒果喔。一定要吃吃看！",
    ko: "예: 도미구스쿠 하면 망고야. 꼭 먹어 봐!"
  },
  board_post_error_no_geolocation: {
    ja: "この端末では現在地を取得できません。",
    en: "This device can't get your location.",
    "zh-TW": "此裝置無法取得目前位置。",
    ko: "이 기기에서는 현재 위치를 가져올 수 없습니다."
  },
  board_post_locating: {
    ja: "現在地を取得しています…",
    en: "Getting your location…",
    "zh-TW": "正在取得目前位置…",
    ko: "현재 위치를 가져오는 중…"
  },
  board_post_error_timeout: {
    ja: "現在地を取得できませんでした（時間切れ）。もう一度お試しいただくか、TOPの「ほかの地域を見る」から地域を選んで投稿してください。",
    en: "We couldn't get your location in time. Try again, or choose an area from \"See other areas\" on the top page to post.",
    "zh-TW": "無法取得目前位置（逾時）。請再試一次，或從首頁的「查看其他地區」選擇地區後發布。",
    ko: "현재 위치를 가져오지 못했습니다(시간 초과). 다시 시도하거나, 메인 페이지의 「다른 지역 보기」에서 지역을 선택해 게시해 주세요."
  },
  board_post_error_no_response: {
    ja: "対象の街を確認できませんでした（応答がありません）。時間をおいてもう一度お試しいただくか、TOPの「ほかの地域を見る」から地域を選んで投稿してください。",
    en: "We couldn't confirm the town (no response). Try again later, or choose an area from \"See other areas\" on the top page to post.",
    "zh-TW": "無法確認目標城市（沒有回應）。請稍後再試一次，或從首頁的「查看其他地區」選擇地區後發布。",
    ko: "대상 지역을 확인하지 못했습니다(응답 없음). 잠시 후 다시 시도하거나, 메인 페이지의 「다른 지역 보기」에서 지역을 선택해 게시해 주세요."
  },
  board_post_error_maps: {
    ja: "地図情報の読み込みに失敗しました。時間をおいて、もう一度お試しください。",
    en: "We couldn't load the map data. Please try again later.",
    "zh-TW": "無法載入地圖資訊。請稍後再試一次。",
    ko: "지도 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."
  },
  board_post_error_region: {
    ja: "対象の街を特定できませんでした。",
    en: "We couldn't identify the town.",
    "zh-TW": "無法確定目標城市。",
    ko: "대상 지역을 특정하지 못했습니다."
  },
  board_post_error_location: {
    ja: "現在地を取得できませんでした。位置情報の利用を許可してください。",
    en: "We couldn't get your location. Please allow location access.",
    "zh-TW": "無法取得目前位置。請允許使用位置資訊。",
    ko: "현재 위치를 가져오지 못했습니다. 위치 정보 이용을 허용해 주세요."
  },
  board_post_error_auth_unavailable: {
    ja: "Firebase Authenticationが利用できません。",
    en: "Sign-in isn't available right now. Please try again later.",
    "zh-TW": "無法使用 Firebase Authentication。",
    ko: "Firebase Authentication을 사용할 수 없습니다."
  },
  board_post_error_auth_timeout: {
    ja: "ログイン状態の確認が時間内に終わりませんでした。",
    en: "Checking your session took too long. Please try again.",
    "zh-TW": "無法在時間內完成登入狀態的確認。",
    ko: "로그인 상태를 시간 안에 확인하지 못했습니다."
  },
  board_post_error_auth: {
    ja: "ログイン状態を確認できませんでした。",
    en: "We couldn't confirm your session.",
    "zh-TW": "無法確認登入狀態。",
    ko: "로그인 상태를 확인하지 못했습니다."
  },
  board_post_error_auth_reload: {
    ja: "ログイン状態を確認できませんでした。ページを読み込み直してから、もう一度お試しください。",
    en: "We couldn't confirm your session. Reload the page and try again.",
    "zh-TW": "無法確認登入狀態。請重新載入頁面後再試一次。",
    ko: "로그인 상태를 확인하지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요."
  },
  board_post_error_prepare: {
    ja: "投稿の準備ができませんでした。",
    en: "We couldn't prepare your post. Please try again.",
    "zh-TW": "無法準備發布。",
    ko: "게시 준비를 하지 못했습니다."
  },
  board_post_error_need_region: {
    ja: "先に現在地から対象の街を調べてください。",
    en: "First find the town from your location.",
    "zh-TW": "請先從目前位置查詢目標城市。",
    ko: "먼저 현재 위치에서 대상 지역을 확인해 주세요."
  },
  board_post_error_empty: {
    ja: "投稿内容を入力してください。",
    en: "Please enter your message.",
    "zh-TW": "請輸入發布內容。",
    ko: "게시 내용을 입력해 주세요."
  },
  board_post_sending: {
    ja: "送信しています…",
    en: "Sending…",
    "zh-TW": "傳送中…",
    ko: "전송 중…"
  },
  board_post_error_send: {
    ja: "投稿の送信に失敗しました。",
    en: "We couldn't send your post. Please try again.",
    "zh-TW": "發布傳送失敗。",
    ko: "게시물 전송에 실패했습니다."
  },
  board_post_remote_heading: {
    ja: "{region}の掲示板に投稿",
    en: "Post to the {region} board",
    "zh-TW": "發布到 {region} 的留言板",
    ko: "{region} 게시판에 게시"
  },
  board_post_remote_lead: {
    ja: "{region}について知っていること、今の情報、おすすめなどを教えてください。",
    en: "Share what you know about {region}: what's happening now, tips and recommendations.",
    "zh-TW": "請告訴我們您所知道的關於 {region} 的事、最新資訊、推薦景點等等。",
    ko: "{region}에 대해 알고 있는 것, 지금의 정보, 추천 등을 알려 주세요."
  },
  board_post_region_result: {
    ja: "対象の街：{region}",
    en: "Town: {region}",
    "zh-TW": "目標城市：{region}",
    ko: "대상 지역: {region}"
  },
  board_post_server_auth: {
    ja: "認証情報がありません。",
    en: "We couldn't confirm your session. Reload the page and try again.",
    "zh-TW": "沒有驗證資訊。",
    ko: "인증 정보가 없습니다."
  },
  board_post_server_invalid: {
    ja: "入力内容を確認してください。",
    en: "Please check your message and try again.",
    "zh-TW": "請確認輸入內容。",
    ko: "입력 내용을 확인해 주세요."
  },
  board_post_server_url: {
    ja: "URLを含む投稿はできません。URLを除いて投稿してください。",
    en: "Posts can't include links. Remove the URL and try again.",
    "zh-TW": "無法發布包含 URL 的內容。請移除 URL 後再發布。",
    ko: "URL이 포함된 게시물은 올릴 수 없습니다. URL을 빼고 게시해 주세요."
  },
  board_post_server_rate: {
    ja: "短時間に続けて投稿されています。少し待ってから、もう一度お試しください。",
    en: "You're posting too often. Please wait a moment and try again.",
    "zh-TW": "您在短時間內連續發布。請稍等一下再試一次。",
    ko: "짧은 시간에 계속 게시하고 있습니다. 조금 기다린 뒤 다시 시도해 주세요."
  },
  board_post_server_region: {
    ja: "地域情報を確認できませんでした。時間をおいて、もう一度お試しください。",
    en: "We couldn't confirm the area. Please try again later.",
    "zh-TW": "無法確認地區資訊。請稍後再試一次。",
    ko: "지역 정보를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요."
  },
  board_post_server_error: {
    ja: "投稿の送信中にエラーが発生しました。時間をおいて、もう一度お試しください。",
    en: "Something went wrong while sending your post. Please try again later.",
    "zh-TW": "傳送發布時發生錯誤。請稍後再試一次。",
    ko: "게시물 전송 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."
  },
  board_post_doc_title: {
    ja: "街の掲示板投稿｜マチナウ",
    en: "Post to the Community Board | Machinau",
    "zh-TW": "城市留言板發布｜Machinau",
    ko: "거리 게시판 게시｜Machinau"
  },
  // サイト全体改善 第4弾｜contact.html の固定の文言(英語の TOP から移っても日本語に戻らない)。
  contact_brand_caption: {
    ja: "街の「今」がわかる案内所",
    en: "Your guide to what's happening in town",
    "zh-TW": "讓你掌握城市「現況」的資訊站",
    ko: "거리의 「지금」을 알 수 있는 안내소"
  },
  contact_home_link: {
    ja: "← マチナウTOPへ",
    en: "← Machinau top",
    "zh-TW": "← Machinau 首頁",
    ko: "← Machinau 메인으로"
  },
  contact_hero_label: {
    ja: "マチナウ運営へ",
    en: "To the Machinau team",
    "zh-TW": "致 Machinau 營運團隊",
    ko: "Machinau 운영팀에게"
  },
  contact_heading: {
    ja: "お問い合わせ・ご意見",
    en: "Contact & Feedback",
    "zh-TW": "聯絡・意見",
    ko: "문의・의견"
  },
  contact_free_badge: {
    ja: "旅行者・地域の方・お店・施設の方、どなたでもご利用いただけます。",
    en: "Open to everyone: travelers, locals, shops and venues.",
    "zh-TW": "旅行者、在地居民、店家與設施業者，任何人都可以使用。",
    ko: "여행자・지역 주민・가게・시설 관계자 등 누구나 이용하실 수 있습니다."
  },
  contact_form_heading: {
    ja: "お問い合わせフォーム",
    en: "Contact form",
    "zh-TW": "聯絡表單",
    ko: "문의 양식"
  },
  contact_form_lead: {
    ja: "掲載内容の変更・訂正、不具合のご報告、機能へのご意見・ご要望など、マチナウ運営へお気軽にお送りください。",
    en: "Send the Machinau team changes or corrections to listings, bug reports, or feedback and requests about features.",
    "zh-TW": "刊登內容的變更・更正、問題回報、對功能的意見・需求等等，歡迎隨時傳送給 Machinau 營運團隊。",
    ko: "게재 내용 변경・정정, 오류 신고, 기능에 대한 의견・요청 등을 Machinau 운영팀에 편하게 보내 주세요."
  },
  contact_required: {
    ja: "必須",
    en: "Required",
    "zh-TW": "必填",
    ko: "필수"
  },
  contact_optional: {
    ja: "任意",
    en: "Optional",
    "zh-TW": "選填",
    ko: "선택"
  },
  contact_category_placeholder: {
    ja: "選んでください",
    en: "Please choose",
    "zh-TW": "請選擇",
    ko: "선택해 주세요"
  },
  contact_category_shop: {
    ja: "お店・施設について",
    en: "About a shop or venue",
    "zh-TW": "關於店家・設施",
    ko: "가게・시설에 대해"
  },
  contact_category_listing_change: {
    ja: "掲載内容・写真の変更",
    en: "Change listing details or photos",
    "zh-TW": "變更刊登內容・照片",
    ko: "게재 내용・사진 변경"
  },
  contact_category_correction: {
    ja: "情報の訂正",
    en: "Correct information",
    "zh-TW": "資訊更正",
    ko: "정보 정정"
  },
  contact_category_bug: {
    ja: "不具合の報告",
    en: "Report a problem",
    "zh-TW": "問題回報",
    ko: "오류 신고"
  },
  contact_category_feedback: {
    ja: "ご意見・ご要望",
    en: "Feedback or requests",
    "zh-TW": "意見・需求",
    ko: "의견・요청"
  },
  contact_category_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },
  contact_email_hint: {
    ja: "返信をご希望の場合は入力してください。",
    en: "Enter this if you'd like a reply.",
    "zh-TW": "如果希望收到回覆，請填寫。",
    ko: "답변을 원하시면 입력해 주세요."
  },
  contact_message_hint: {
    ja: "写真の添付には対応していません。掲載写真の変更をご希望の場合は、その旨と返信先メールアドレスをご記入ください。運営からご連絡します。",
    en: "Photo attachments aren't supported. To change a listing photo, say so and include your email address. We'll get in touch.",
    "zh-TW": "不支援附加照片。如果希望變更刊登照片，請註明並填寫回覆用的電子郵件地址。營運團隊將與您聯絡。",
    ko: "사진 첨부는 지원하지 않습니다. 게재 사진 변경을 원하시면 그 내용과 답변 받을 이메일 주소를 적어 주세요. 운영팀에서 연락드립니다."
  },
  contact_honeypot_label: {
    ja: "確認用（入力しないでください）",
    en: "For verification (leave blank)",
    "zh-TW": "確認用（請勿填寫）",
    ko: "확인용(입력하지 마세요)"
  },
  contact_submit: {
    ja: "この内容で送信する",
    en: "Send",
    "zh-TW": "以此內容傳送",
    ko: "이 내용으로 전송하기"
  },
  contact_done_heading: {
    ja: "お問い合わせを受け付けました。",
    en: "We received your message.",
    "zh-TW": "已收到您的聯絡訊息。",
    ko: "문의를 접수했습니다."
  },
  contact_done_text: {
    ja: "マチナウ運営へ届きました。ありがとうございます。返信先をご記入いただいた場合は、必要に応じて運営からご連絡します。",
    en: "It has reached the Machinau team. Thank you. If you left an email address, we'll contact you if needed.",
    "zh-TW": "訊息已送達 Machinau 營運團隊。謝謝您。如果您有填寫回覆地址，營運團隊將視需要與您聯絡。",
    ko: "Machinau 운영팀에 전달되었습니다. 감사합니다. 답변 받을 주소를 적어 주신 경우, 필요에 따라 운영팀에서 연락드립니다."
  },
  contact_back_top_arrow: {
    ja: "← マチナウTOPへ戻る",
    en: "← Back to Machinau",
    "zh-TW": "← 返回 Machinau 首頁",
    ko: "← Machinau 메인으로 돌아가기"
  },
  contact_footer: {
    ja: "マチナウ\n街の今を知れば、もっと、いい旅になる。",
    en: "Machinau\nKnow what's happening in town now, and make your trip even better.",
    "zh-TW": "Machinau\n知道這座城市的現況，就能讓旅程更美好。",
    ko: "Machinau\n거리의 지금을 알면, 여행이 더 좋아집니다."
  },
  contact_email_placeholder: {
    ja: "例：info@example.com",
    en: "e.g. info@example.com",
    "zh-TW": "例：info@example.com",
    ko: "예: info@example.com"
  },
  contact_error_category: {
    ja: "お問い合わせ種別を選んでください。",
    en: "Please choose a type of inquiry.",
    "zh-TW": "請選擇聯絡類別。",
    ko: "문의 종류를 선택해 주세요."
  },
  contact_error_message: {
    ja: "お問い合わせ内容を入力してください。",
    en: "Please enter your message.",
    "zh-TW": "請輸入聯絡內容。",
    ko: "문의 내용을 입력해 주세요."
  },
  contact_error_email: {
    ja: "メールアドレスの形式を確認してください。",
    en: "Please check the email address format.",
    "zh-TW": "請確認電子郵件地址的格式。",
    ko: "이메일 주소 형식을 확인해 주세요."
  },
  contact_sending: {
    ja: "送信しています…",
    en: "Sending…",
    "zh-TW": "傳送中…",
    ko: "전송 중…"
  },
  contact_error_network: {
    ja: "送信できませんでした。通信状況を確認して、もう一度お試しください。",
    en: "We couldn't send your message. Check your connection and try again.",
    "zh-TW": "無法傳送。請確認連線狀況後再試一次。",
    ko: "전송하지 못했습니다. 통신 상태를 확인하고 다시 시도해 주세요."
  },
  contact_label_category: {
    ja: "お問い合わせ種別",
    en: "Type of inquiry",
    "zh-TW": "聯絡類別",
    ko: "문의 종류"
  },
  contact_label_name: {
    ja: "お名前 または 店舗・施設名",
    en: "Your name or shop / venue name",
    "zh-TW": "姓名或店家・設施名稱",
    ko: "이름 또는 가게・시설명"
  },
  contact_label_email: {
    ja: "返信先メールアドレス",
    en: "Email for reply",
    "zh-TW": "回覆用電子郵件地址",
    ko: "답변 받을 이메일 주소"
  },
  contact_label_message: {
    ja: "お問い合わせ内容",
    en: "Message",
    "zh-TW": "聯絡內容",
    ko: "문의 내용"
  },
  contact_privacy_note: {
    ja: "ご記入いただいたお名前・メールアドレス・お問い合わせ内容は、お問い合わせへの対応とサービス改善のためにのみ使用し、公開されることはありません。",
    en: "Your name, email address and message are used only to respond to your inquiry and improve the service, and are never made public.",
    "zh-TW": "您填寫的姓名、電子郵件地址與聯絡內容，僅用於回覆您的聯絡事項及改善服務，不會公開。",
    ko: "적어 주신 이름・이메일 주소・문의 내용은 문의 대응과 서비스 개선을 위해서만 사용하며, 공개되지 않습니다."
  },
  contact_privacy_more_before: {
    ja: "詳しくは",
    en: "See the ",
    "zh-TW": "詳情請參閱",
    ko: "자세한 내용은 "
  },
  contact_privacy_link: {
    ja: "プライバシーポリシー",
    en: "Privacy Policy",
    "zh-TW": "隱私權政策",
    ko: "개인정보처리방침"
  },
  contact_privacy_more_after: {
    ja: "をご覧ください。",
    en: " (in Japanese) for details.",
    "zh-TW": "。",
    ko: "을 확인해 주세요."
  },
  contact_server_busy: {
    ja: "ただいまお問い合わせが集中しています。時間をおいて、もう一度お試しください。",
    en: "We're receiving many inquiries right now. Please try again later.",
    "zh-TW": "目前聯絡訊息較多。請稍後再試一次。",
    ko: "지금 문의가 몰리고 있습니다. 잠시 후 다시 시도해 주세요."
  },
  contact_server_rate: {
    ja: "短時間に続けて送信されています。3分ほど時間をおいて、もう一度お試しください。",
    en: "You're sending too often. Please wait about 3 minutes and try again.",
    "zh-TW": "您在短時間內連續傳送。請等待約 3 分鐘後再試一次。",
    ko: "짧은 시간에 계속 전송하고 있습니다. 3분 정도 기다린 뒤 다시 시도해 주세요."
  },
  contact_error_send: {
    ja: "送信できませんでした。時間をおいて、もう一度お試しください。",
    en: "We couldn't send your message. Please try again later.",
    "zh-TW": "無法傳送。請稍後再試一次。",
    ko: "전송하지 못했습니다. 잠시 후 다시 시도해 주세요."
  },
  contact_error_too_long: {
    ja: "{field}は{max}文字以内で入力してください。",
    en: "{field} must be {max} characters or fewer.",
    "zh-TW": "{field}請輸入 {max} 個字以內。",
    ko: "{field}은(는) {max}자 이내로 입력해 주세요."
  },
  contact_field_name: {
    ja: "お名前・店舗名",
    en: "Name",
    "zh-TW": "姓名・店家名稱",
    ko: "이름・가게명"
  },
  contact_field_email: {
    ja: "メールアドレス",
    en: "Email address",
    "zh-TW": "電子郵件地址",
    ko: "이메일 주소"
  },
  contact_field_message: {
    ja: "お問い合わせ内容",
    en: "Message",
    "zh-TW": "聯絡內容",
    ko: "문의 내용"
  },
  contact_doc_title: {
    ja: "お問い合わせ・ご意見｜マチナウ",
    en: "Contact & Feedback | Machinau",
    "zh-TW": "聯絡・意見回饋｜Machinau",
    ko: "문의・의견｜Machinau"
  },
  // 広告専用フォーム(ad-contact.html)の固定の文言(2026-11-21追加)。
  ad_contact_doc_title: {
    ja: "広告掲載のお問い合わせ｜マチナウ",
    en: "Advertise with us | Machinau",
    "zh-TW": "廣告刊登聯絡｜Machinau",
    ko: "광고 게재 문의｜Machinau"
  },
  ad_contact_hero_label: {
    ja: "広告掲載について",
    en: "Advertising",
    "zh-TW": "關於廣告刊登",
    ko: "광고 게재에 대해"
  },
  ad_contact_heading: {
    ja: "広告掲載のお問い合わせ",
    en: "Advertise with us",
    "zh-TW": "廣告刊登聯絡",
    ko: "광고 게재 문의"
  },
  ad_contact_badge: {
    ja: "広告枠は広域エリアごとに最大3社まで。同業種は1社だけ、先着順です。",
    en: "Up to 3 advertisers per prefecture, one per industry, first come first served.",
    "zh-TW": "每個都道府縣最多 3 家，同一業種僅限 1 家，先到先得。",
    ko: "광고 자리는 광역 지역마다 최대 3개 업체까지. 같은 업종은 1개 업체만, 선착순입니다."
  },
  ad_contact_form_heading: {
    ja: "広告掲載フォーム",
    en: "Advertising inquiry form",
    "zh-TW": "廣告刊登表單",
    ko: "광고 게재 양식"
  },
  ad_contact_form_lead: {
    ja: "マチナウへの広告掲載のご相談はこちらからお送りください。料金・期間は、お問い合わせの内容を確認してからご案内します。",
    en: "Send us your advertising inquiry here. We will reply with pricing and period details after reviewing your message.",
    "zh-TW": "廣告刊登的諮詢請從這裡送出。我們確認內容後，會回覆費用與期間的說明。",
    ko: "Machinau 광고 게재 상담은 이곳으로 보내 주세요. 요금・기간은 문의 내용을 확인한 뒤 안내드립니다."
  },
  ad_contact_label_company: {
    ja: "会社名",
    en: "Company name",
    "zh-TW": "公司名稱",
    ko: "회사명"
  },
  ad_contact_label_name: {
    ja: "担当者名",
    en: "Contact person",
    "zh-TW": "聯絡人姓名",
    ko: "담당자명"
  },
  ad_contact_label_email: {
    ja: "返信先メールアドレス",
    en: "Reply email address",
    "zh-TW": "回覆用電子郵件",
    ko: "답변 받을 이메일 주소"
  },
  ad_contact_email_hint: {
    ja: "料金・期間のご案内は、このアドレスへお送りします。",
    en: "We will send pricing and period details to this address.",
    "zh-TW": "費用與期間的說明會寄到這個信箱。",
    ko: "요금・기간 안내는 이 주소로 보내드립니다."
  },
  ad_contact_label_phone: {
    ja: "電話番号",
    en: "Phone number",
    "zh-TW": "電話號碼",
    ko: "전화번호"
  },
  ad_contact_label_industry: {
    ja: "業種",
    en: "Industry",
    "zh-TW": "業種",
    ko: "업종"
  },
  ad_contact_industry_hint: {
    ja: "広告枠は同業種1社までのため、確認に使います。",
    en: "Slots are limited to one advertiser per industry, so we use this to check.",
    "zh-TW": "廣告名額同一業種僅限 1 家，因此用於確認。",
    ko: "광고 자리는 같은 업종 1개 업체까지라 확인에 사용합니다."
  },
  ad_contact_industry_placeholder: {
    ja: "例：ホテル・旅館",
    en: "e.g. Hotels and inns",
    "zh-TW": "例：飯店・旅館",
    ko: "예: 호텔・료칸"
  },
  ad_contact_label_area: {
    ja: "掲載希望エリア",
    en: "Preferred area",
    "zh-TW": "希望刊登的地區",
    ko: "게재 희망 지역"
  },
  ad_contact_area_hint: {
    ja: "広告枠は広域エリアごとです。",
    en: "Slots are per prefecture.",
    "zh-TW": "廣告名額以都道府縣為單位。",
    ko: "광고 자리는 광역 지역별입니다."
  },
  ad_contact_area_placeholder: {
    ja: "例：沖縄県",
    en: "e.g. Okinawa",
    "zh-TW": "例：沖繩縣",
    ko: "예: 오키나와현"
  },
  ad_contact_message_hint: {
    ja: "掲載したい内容や時期など、分かる範囲でご記入ください。",
    en: "Tell us what you would like to advertise and your timing, as far as you know.",
    "zh-TW": "請填寫想刊登的內容與時期等已知資訊。",
    ko: "게재하고 싶은 내용이나 시기 등을 아는 범위에서 적어 주세요."
  },
  ad_contact_privacy_note: {
    ja: "ご記入いただいた会社名・担当者名・メールアドレス・電話番号（任意）・業種・掲載希望エリア・お問い合わせ内容は、広告掲載への対応のためにのみ使用し、公開されることはありません。",
    en: "Your company name, contact person, email address, phone number (optional), industry, desired area and message are used only to respond to your advertising inquiry and are never made public.",
    "zh-TW": "您填寫的公司名稱、聯絡人、電子郵件、電話號碼（選填）、行業、希望刊登地區與內容僅用於回覆廣告刊登事宜，不會公開。",
    ko: "적어 주신 회사명・담당자명・이메일 주소・전화번호(선택)・업종・게재 희망 지역・문의 내용은 광고 게재 대응을 위해서만 사용하며, 공개되지 않습니다."
  },
  ad_contact_done_heading: {
    ja: "お問い合わせを受け付けました。",
    en: "Thank you, we received your inquiry.",
    "zh-TW": "已收到您的聯絡。",
    ko: "문의를 접수했습니다."
  },
  ad_contact_done_text: {
    ja: "マチナウ運営へ届きました。ありがとうございます。内容を確認して、料金・期間のご案内をメールでお送りします。",
    en: "Your inquiry has reached the Machinau team. We will review it and email you the pricing and period details.",
    "zh-TW": "已送達 Machinau 營運團隊。我們確認內容後，會以電子郵件寄送費用與期間的說明。",
    ko: "Machinau 운영팀에 전달되었습니다. 감사합니다. 내용을 확인하고 요금・기간 안내를 이메일로 보내드립니다."
  },
  ad_contact_error_company: {
    ja: "会社名を入力してください。",
    en: "Please enter your company name.",
    "zh-TW": "請輸入公司名稱。",
    ko: "회사명을 입력해 주세요."
  },
  ad_contact_error_name: {
    ja: "担当者名を入力してください。",
    en: "Please enter the contact person's name.",
    "zh-TW": "請輸入聯絡人姓名。",
    ko: "담당자명을 입력해 주세요."
  },
  ad_contact_error_email_required: {
    ja: "メールアドレスを入力してください。",
    en: "Please enter your email address.",
    "zh-TW": "請輸入電子郵件。",
    ko: "이메일 주소를 입력해 주세요."
  },
  ad_contact_error_industry: {
    ja: "業種を入力してください。",
    en: "Please enter your industry.",
    "zh-TW": "請輸入業種。",
    ko: "업종을 입력해 주세요."
  },
  ad_contact_error_area: {
    ja: "掲載希望エリアを入力してください。",
    en: "Please enter your preferred area.",
    "zh-TW": "請輸入希望刊登的地區。",
    ko: "게재 희망 지역을 입력해 주세요."
  },
  ad_contact_error_message: {
    ja: "お問い合わせ内容を入力してください。",
    en: "Please enter your message.",
    "zh-TW": "請輸入聯絡內容。",
    ko: "문의 내용을 입력해 주세요."
  },
  ad_contact_field_name: {
    ja: "担当者名",
    en: "Contact person",
    "zh-TW": "聯絡人姓名",
    ko: "담당자명"
  },
  ad_contact_field_company: {
    ja: "会社名",
    en: "Company name",
    "zh-TW": "公司名稱",
    ko: "회사명"
  },
  ad_contact_field_phone: {
    ja: "電話番号",
    en: "Phone number",
    "zh-TW": "電話號碼",
    ko: "전화번호"
  },
  ad_contact_field_industry: {
    ja: "業種",
    en: "Industry",
    "zh-TW": "業種",
    ko: "업종"
  },
  ad_contact_field_area: {
    ja: "掲載希望エリア",
    en: "Preferred area",
    "zh-TW": "希望刊登的地區",
    ko: "게재 희망 지역"
  },
  // サイト全体改善 第4弾｜post.html の固定の文言(英語の TOP から移っても日本語に戻らない)。
  post_brand_caption: {
    ja: "街の「今」がわかる案内所",
    en: "Your guide to what's happening in town",
    "zh-TW": "了解城市現況的指南",
    ko: "거리의 「지금」을 알 수 있는 안내소"
  },
  post_home_link: {
    ja: "← トップへ戻る",
    en: "← Back to top",
    "zh-TW": "← 返回首頁",
    ko: "← 메인으로 돌아가기"
  },
  post_hero_label: {
    ja: "街の「今」を届ける",
    en: "Share what's happening",
    "zh-TW": "傳遞城市的「現況」",
    ko: "거리의 「지금」을 전하기"
  },
  post_hero_lead: {
    ja: "今、虹が出ている。夕日がきれい。今日だけの催しがある。街で見つけた「今」を共有できます。地元の人も、旅行中の人も。",
    en: "A rainbow right now, a beautiful sunset, an event only today — share the \"now\" you spotted around town. Locals and travelers alike.",
    "zh-TW": "現在有彩虹、夕陽很美、今天限定的活動——分享你在街上發現的「現況」。在地人和旅行中的人都可以。",
    ko: "지금 무지개가 떠 있다. 노을이 예쁘다. 오늘만 열리는 행사가 있다. 거리에서 발견한 「지금」을 공유할 수 있습니다. 현지인도, 여행 중인 사람도."
  },
  post_form_heading: {
    ja: "今の情報を届ける",
    en: "Share what's happening now",
    "zh-TW": "傳遞最新資訊",
    ko: "지금의 정보를 전하기"
  },
  post_form_lead: {
    ja: "街の発見・今だけ投稿は、安全確認のうえ原則すぐ公開されます。内容によっては、運営が確認してから公開します。",
    en: "Spotted Nearby and Just for Now posts are, in principle, published right away after a safety check. Depending on the content, the Machinau team may review a post before publishing it.",
    "zh-TW": "「街頭發現」與「今日限定」貼文原則上會在安全確認後立即公開。視內容而定，可能會先由營運團隊確認再公開。",
    ko: "거리의 발견・지금만 게시물은 안전 확인 후 원칙적으로 바로 공개됩니다. 내용에 따라 운영팀이 확인한 뒤 공개합니다."
  },
  post_street_form_lead: {
    ja: "街の発見は、安全確認のうえ原則すぐ公開されます。内容によっては、運営が確認してから公開します。",
    en: "Spotted Nearby posts are, in principle, published right away after a safety check. Depending on the content, the Machinau team may review a post before publishing it.",
    "zh-TW": "「街頭發現」貼文原則上會在安全確認後立即公開。視內容而定，可能會先由營運團隊確認再公開。",
    ko: "거리의 발견은 안전 확인 후 원칙적으로 바로 공개됩니다. 내용에 따라 운영팀이 확인한 뒤 공개합니다."
  },
  post_street_security_note: {
    ja: "街の発見は、安全確認のうえ原則すぐ公開されます。内容によっては、運営が確認してから公開します。このページで、パスワードやカード情報を入力することはありません。",
    en: "Spotted Nearby posts are, in principle, published right away after a safety check. Depending on the content, the Machinau team may review a post before publishing it. You will never be asked for passwords or card details on this page.",
    "zh-TW": "「街頭發現」貼文原則上會在安全確認後立即公開。視內容而定，可能會先由營運團隊確認再公開。這個頁面不會要求您輸入密碼或信用卡資訊。",
    ko: "거리의 발견은 안전 확인 후 원칙적으로 바로 공개됩니다. 내용에 따라 운영팀이 확인한 뒤 공개합니다. 이 페이지에서 비밀번호나 카드 정보를 입력하는 일은 없습니다."
  },
  post_mode_question: {
    ja: "どんな「今」を届けますか？",
    en: "What would you like to share?",
    "zh-TW": "您想傳遞什麼樣的「現況」？",
    ko: "어떤 「지금」을 전하시겠어요?"
  },
  post_shop_unavailable: {
    ja: "お店・施設からのお知らせは、店舗アカウントの「今だけ投稿」から出せます。街で見つけたことは「街で見つけた！」から投稿できます。",
    en: "Shops and venues can share updates with Just for Now posts from their store account. Things you spotted in town can be posted with \"Spotted in town!\"",
    "zh-TW": "店家・設施的通知可從店家帳號的「即時貼文」發布。在街上發現的事，可使用「在街上發現了！」來發布。",
    ko: "가게・시설 소식은 가게 계정의 「지금만 게시물」로 올릴 수 있습니다. 거리에서 발견한 것은 「거리에서 발견했어요!」로 게시할 수 있습니다."
  },
  post_mode_shop: {
    ja: "お店・施設からのお知らせ",
    en: "News from a shop or venue",
    "zh-TW": "店家・設施的消息",
    ko: "가게・시설 소식"
  },
  post_mode_shop_note: {
    ja: "お店の投稿は店舗アカウントの「今だけ投稿」から出せます（有料店舗カードの機能です。有効な閲覧があった日だけ、1店舗につき1日100円（税込）が上限です）。",
    en: "Shop posts are made with Just for Now posts from your store account (a paid store card feature. At most ¥100, tax included, per shop per day, and only on days a post receives a valid view).",
    "zh-TW": "店家貼文可從店家帳號的「今日限定貼文」發布（為付費店家卡功能。僅於獲得有效瀏覽的日子收取，每間店家每天上限100日圓，含稅）。",
    ko: "가게 게시물은 가게 계정의 「지금만 게시물」로 올릴 수 있습니다(유료 가게 카드 기능입니다. 유효한 조회가 있었던 날에만 가게 1곳당 1일 100엔(세금 포함)이 상한입니다)."
  },
  post_mode_street: {
    ja: "街で見つけた！",
    en: "Spotted in town!",
    "zh-TW": "在街上發現了！",
    ko: "거리에서 발견했어요!"
  },
  post_mode_reselect: {
    ja: "選び直す",
    en: "Change",
    "zh-TW": "重新選擇",
    ko: "다시 선택"
  },
  post_photo_notice: {
    ja: "写真は最大5枚まで選択できます。1枚目の写真がトップページのメイン画像になります。写真を付けずに投稿することもできます。",
    en: "You can choose up to 5 photos. The first photo becomes the main image on the top page. You can also post without photos.",
    "zh-TW": "照片最多可選擇 5 張。第 1 張照片將成為首頁的主圖。也可以不附照片發布。",
    ko: "사진은 최대 5장까지 선택할 수 있습니다. 첫 번째 사진이 메인 페이지의 대표 이미지가 됩니다. 사진 없이 게시할 수도 있습니다."
  },
  post_label_shop_name: {
    ja: "店舗・イベント名",
    en: "Shop or event name",
    "zh-TW": "店家・活動名稱",
    ko: "가게・행사명"
  },
  post_required: {
    ja: "必須",
    en: "Required",
    "zh-TW": "必填",
    ko: "필수"
  },
  post_optional: {
    ja: "任意",
    en: "Optional",
    "zh-TW": "選填",
    ko: "선택"
  },
  post_optional_photos: {
    ja: "任意・最大5枚",
    en: "Optional, up to 5",
    "zh-TW": "選填・最多 5 張",
    ko: "선택・최대 5장"
  },
  post_shop_name_help: {
    ja: "お客様に表示される正式な名称を入力してください。お店・イベント名だけでなく、見つけた場所や出来事の名前でも構いません。",
    en: "Enter the name people will see. It can be a shop or event, or the name of a place or thing you found.",
    "zh-TW": "請輸入會向顧客顯示的正式名稱。不只是店家・活動名稱，也可以是發現的地點或事物的名稱。",
    ko: "손님에게 표시되는 정식 명칭을 입력해 주세요. 가게・행사명뿐 아니라 발견한 장소나 일의 이름이어도 괜찮습니다."
  },
  post_select_placeholder: {
    ja: "選択してください",
    en: "Please choose",
    "zh-TW": "請選擇",
    ko: "선택해 주세요"
  },
  post_duration_3: {
    ja: "3時間",
    en: "3 hours",
    "zh-TW": "3 小時",
    ko: "3시간"
  },
  post_duration_6: {
    ja: "6時間",
    en: "6 hours",
    "zh-TW": "6 小時",
    ko: "6시간"
  },
  post_duration_12: {
    ja: "12時間",
    en: "12 hours",
    "zh-TW": "12 小時",
    ko: "12시간"
  },
  post_duration_24: {
    ja: "24時間（今日いっぱい）",
    en: "24 hours (the rest of today)",
    "zh-TW": "24 小時（今天一整天）",
    ko: "24시간(오늘 하루)"
  },
  post_label_content: {
    ja: "内容",
    en: "Details",
    "zh-TW": "內容",
    ko: "내용"
  },
  post_address_help: {
    ja: "入力すると、トップページの地図ボタンから Googleマップで検索できるようになります。",
    en: "If you enter it, people can search it on Google Maps from the map button on the top page.",
    "zh-TW": "輸入後，可從首頁的地圖按鈕在 Google 地圖上搜尋。",
    ko: "입력하면 메인 페이지의 지도 버튼에서 Google 지도로 검색할 수 있게 됩니다."
  },
  post_location_help: {
    ja: "現在地から設定すると、住所入力を省略できます。 ここで設定するのは「この情報がある場所」であり、投稿者本人の居場所を公開するものではありません。",
    en: "Setting it from your location lets you skip the address. This is where the information is about, and your own location is not published.",
    "zh-TW": "從目前位置設定，可以省略輸入地址。這裡設定的是「這則資訊所在的地點」，並不會公開發布者本人的位置。",
    ko: "현재 위치로 설정하면 주소 입력을 생략할 수 있습니다. 여기서 설정하는 것은 「이 정보가 있는 장소」이며, 게시자 본인의 위치를 공개하는 것이 아닙니다."
  },
  post_street_location_hint: {
    ja: "場所を入れると、近くにいる人に見つけてもらいやすくなります。",
    en: "Adding the place helps people nearby find your post.",
    "zh-TW": "填寫地點後，更容易被附近的人發現。",
    ko: "장소를 넣으면 근처에 있는 사람이 찾기 쉬워집니다."
  },
  post_location_button: {
    ja: "この場所を現在地から設定",
    en: "Set this place from my location",
    "zh-TW": "從目前位置設定這個地點",
    ko: "이 장소를 현재 위치로 설정"
  },
  post_image_upload_title: {
    ja: "写真を選択（任意）",
    en: "Choose photos (optional)",
    "zh-TW": "選擇照片（選填）",
    ko: "사진 선택(선택)"
  },
  post_image_select: {
    ja: "＋ 写真を選ぶ",
    en: "+ Choose photos",
    "zh-TW": "＋ 選擇照片",
    ko: "＋ 사진 선택"
  },
  post_agreement: {
    ja: "入力内容に虚偽がなく、第三者の権利を侵害する写真や文章を投稿していないことを確認しました。",
    en: "I confirm the information is true and my photos and text don't infringe anyone's rights.",
    "zh-TW": "我確認輸入內容沒有不實，且未發布侵害第三方權利的照片或文字。",
    ko: "입력 내용에 거짓이 없고, 제3자의 권리를 침해하는 사진이나 글을 게시하지 않았음을 확인했습니다."
  },
  post_street_safety_note: {
    ja: "人の顔や子ども、車のナンバー、個人のお宅など、個人が特定できるものの掲載にはご注意ください。",
    en: "Be careful not to post anything that identifies people, such as faces, children, license plates or private homes.",
    "zh-TW": "請注意不要刊登可識別個人身分的內容，例如人臉、孩童、車牌號碼或私人住宅等。",
    ko: "사람의 얼굴이나 아이, 차량 번호판, 개인 주택 등 개인을 특정할 수 있는 것의 게재에 주의해 주세요."
  },
  post_terms_link: {
    ja: "利用規約",
    en: "Terms of Service",
    "zh-TW": "使用條款",
    ko: "이용약관"
  },
  post_privacy_link: {
    ja: "プライバシーポリシー",
    en: "Privacy Policy",
    "zh-TW": "隱私權政策",
    ko: "개인정보처리방침"
  },
  post_submit: {
    ja: "この内容で掲載を申し込む",
    en: "Submit",
    "zh-TW": "以此內容申請刊登",
    ko: "이 내용으로 게재 신청하기"
  },
  post_preparing: {
    ja: "投稿の準備をしています…",
    en: "Preparing your post…",
    "zh-TW": "正在準備發布…",
    ko: "게시 준비 중…"
  },
  post_back_home: {
    ja: "トップページへ戻る",
    en: "Back to the top page",
    "zh-TW": "返回首頁",
    ko: "메인 페이지로 돌아가기"
  },
  post_new_post: {
    ja: "続けて投稿する",
    en: "Post another",
    "zh-TW": "繼續發布",
    ko: "계속 게시하기"
  },
  post_edit_post: {
    ja: "内容を編集する",
    en: "Edit post",
    "zh-TW": "編輯內容",
    ko: "내용 편집하기"
  },
  post_end_post: {
    ja: "掲載を終了する",
    en: "End listing",
    "zh-TW": "結束刊登",
    ko: "게재 종료하기"
  },
  post_security_note: {
    ja: "街の発見・今だけ投稿は、安全確認のうえ原則すぐ公開されます。内容によっては、運営が確認してから公開します。このページで、パスワードやカード情報を入力することはありません。",
    en: "Spotted Nearby and Just for Now posts are, in principle, published right away after a safety check. Depending on the content, the Machinau team may review a post before publishing it. You will never be asked for passwords or card details on this page.",
    "zh-TW": "「街頭發現」與「今日限定」貼文原則上會在安全確認後立即公開。視內容而定，可能會先由營運團隊確認再公開。這個頁面不會要求您輸入密碼或信用卡資訊。",
    ko: "거리의 발견・지금만 게시물은 안전 확인 후 원칙적으로 바로 공개됩니다. 내용에 따라 운영팀이 확인한 뒤 공개합니다. 이 페이지에서 비밀번호나 카드 정보를 입력하는 일은 없습니다."
  },
  post_hero_heading: {
    ja: "街の「今」を、\nみんなへ届けよう。",
    en: "Share what's happening\nin town right now.",
    "zh-TW": "把城市的「現況」，\n傳遞給大家。",
    ko: "거리의 「지금」을,\n모두에게 전해요."
  },
  post_duration_help: {
    ja: "公開後、選択した時間が経過すると、トップページから自動で非表示になります。\n※この時間と営業時間は別です。実際のお店の営業時間は、下の「店舗の営業時間」で設定してください。",
    en: "After publishing, your post is hidden from the top page automatically once the selected time has passed.\nThis is separate from business hours.",
    "zh-TW": "公開後，經過所選時間，將自動從首頁隱藏。\n※這個時間與營業時間無關。店家的實際營業時間請在下方的「店家營業時間」中設定。",
    ko: "공개 후 선택한 시간이 지나면 메인 페이지에서 자동으로 숨겨집니다.\n※ 이 시간과 영업시간은 별개입니다. 실제 가게 영업시간은 아래 「가게 영업시간」에서 설정해 주세요."
  },
  post_image_upload_description: {
    ja: "JPG・PNG・WEBPに対応しています。\n1枚につき10MB以内、最大5枚まで選択できます。\n自分で撮影した写真、または掲載する権利のある写真のみご利用ください。",
    en: "JPG, PNG and WEBP are supported.\nUp to 10 MB each, and up to 5 photos.\nUse only photos you took or have the right to post.",
    "zh-TW": "支援 JPG、PNG、WEBP。\n每張 10MB 以內，最多可選擇 5 張。\n請僅使用您自己拍攝的照片，或您有權刊登的照片。",
    ko: "JPG・PNG・WEBP를 지원합니다.\n1장당 10MB 이내, 최대 5장까지 선택할 수 있습니다.\n직접 촬영한 사진, 또는 게재할 권리가 있는 사진만 이용해 주세요."
  },
  post_footer: {
    ja: "マチナウ\n街の今を知れば、もっと、いい旅になる。",
    en: "Machinau\nKnow what's happening in town now, and make your trip even better.",
    "zh-TW": "Machinau\n了解城市現況，讓旅行更加美好。",
    ko: "Machinau\n거리의 지금을 알면, 여행이 더 좋아집니다."
  },
  post_label_duration: {
    ja: "いつまで役立つ情報ですか？",
    en: "How long is this useful?",
    "zh-TW": "這則資訊的有效期限是多久？",
    ko: "언제까지 유용한 정보인가요?"
  },
  post_label_address: {
    ja: "住所・場所",
    en: "Address or place",
    "zh-TW": "地址・地點",
    ko: "주소・장소"
  },
  post_label_location: {
    ja: "この情報がある場所",
    en: "Where is this?",
    "zh-TW": "這則資訊所在的地點",
    ko: "이 정보가 있는 장소"
  },
  post_label_photos: {
    ja: "掲載写真",
    en: "Photos",
    "zh-TW": "刊登照片",
    ko: "게재 사진"
  },
  post_legal_before: {
    ja: "投稿することで、",
    en: "By posting, you agree to the",
    "zh-TW": "發布即表示您同意",
    ko: "게시함으로써, "
  },
  post_legal_and: {
    ja: "および",
    en: "and",
    "zh-TW": "與",
    ko: " 및 "
  },
  post_legal_after: {
    ja: "に同意したものとみなされます。",
    en: "(in Japanese).",
    "zh-TW": "。",
    ko: "에 동의한 것으로 간주됩니다."
  },
  post_shop_name_placeholder: {
    ja: "例：南国食堂",
    en: "e.g. Nangoku Diner",
    "zh-TW": "例：南國食堂",
    ko: "예: 남국식당"
  },
  store_claim_entry_title: {
    ja: "「{SHOP}」の引き継ぎ",
    en: "Claim \"{SHOP}\"",
    "zh-TW": "接手「{SHOP}」",
    ko: "「{SHOP}」 인수하기"
  },
  store_claim_entry_title_generic: {
    ja: "お店の引き継ぎ",
    en: "Claim this shop",
    "zh-TW": "接手這家店",
    ko: "가게 인수하기"
  },
  store_claim_entry_text: {
    ja: "このお店を引き継ぐには、まずアカウントを作成してください。登録済みの方は、下のリンクからログインしてください。",
    en: "To claim this shop, first create an account. If you already have one, log in from the link below.",
    "zh-TW": "要接手這家店，請先建立帳號。已有帳號者請從下方連結登入。",
    ko: "이 가게를 인수하려면 먼저 계정을 만들어 주세요. 이미 등록하신 분은 아래 링크에서 로그인해 주세요."
  },
  store_claim_entry_text_login: {
    ja: "ログインすると、このお店の引き継ぎに進めます。はじめての方は、下のリンクからアカウントを作成してください。",
    en: "Log in to continue claiming this shop. If you are new here, create an account from the link below.",
    "zh-TW": "登入後即可繼續接手這家店。若是第一次使用，請從下方連結建立帳號。",
    ko: "로그인하면 이 가게 인수를 진행할 수 있습니다. 처음 오신 분은 아래 링크에서 계정을 만들어 주세요."
  },
  store_signup_card_note: {
    ja: "お店を公開・引き継ぐときに、本人確認のためクレジットカードを登録します（登録時0円・無料の間は課金なし）。有料への移行は、明示的な同意の後にだけ行います。",
    en: "When you publish or claim your shop, you will register a credit card for identity verification (¥0 at registration, no charge while on the free plan). Moving to a paid plan happens only after your explicit consent.",
    "zh-TW": "公開或接手店家時，需要登記信用卡以確認本人身分（登記時0日圓・免費期間不收費）。轉為付費方案僅在您明確同意後進行。",
    ko: "가게를 공개・인수할 때 본인 확인을 위해 신용카드를 등록합니다(등록 시 0엔・무료인 동안 과금 없음). 유료 전환은 명시적인 동의 후에만 진행합니다."
  },
  store_signup_steps: {
    ja: "手順：① アカウント作成 → ② メール確認 → ③ お店の情報とカード登録 → 公開",
    en: "Steps: 1. Create an account → 2. Verify your email → 3. Shop details and card registration → Publish",
    "zh-TW": "步驟：① 建立帳號 → ② 確認郵件 → ③ 店家資訊與信用卡登記 → 公開",
    ko: "순서: ① 계정 만들기 → ② 이메일 확인 → ③ 가게 정보와 카드 등록 → 공개"
  },
  store_signup_free_note: {
    ja: "登録しただけでは料金はかかりません。アカウントを作成すると、次に確認メールが届きます。",
    en: "Creating an account does not cost anything. After you create it, a verification email will arrive.",
    "zh-TW": "僅建立帳號不會收費。建立帳號後，接著會收到確認郵件。",
    ko: "등록만으로는 요금이 들지 않습니다. 계정을 만들면 다음으로 확인 메일이 도착합니다."
  },
  store_account_verify_next_note: {
    ja: "確認メールのリンクを開いたら、この画面に戻って「状態を更新する」を押してください。確認が済むとお店を登録できます。カード登録は、お店を公開・引き継ぐときだけです（登録時0円）。",
    en: "After opening the link in the verification email, come back to this screen and press \"Refresh status\". Once verified, you can register your shop. Card registration is only needed when you publish or claim your shop (¥0 to register).",
    "zh-TW": "開啟確認郵件中的連結後，回到這個畫面，按下「更新狀態」。確認完成後即可註冊店家。信用卡登記僅在公開或接手店家時需要（登記時0日圓）。",
    ko: "확인 메일의 링크를 연 뒤 이 화면으로 돌아와 '상태 업데이트하기'를 눌러 주세요. 확인이 끝나면 가게를 등록할 수 있습니다. 카드 등록은 가게를 공개·인수할 때만 필요합니다(등록 시 0엔)."
  },
  store_profile_publish_next_note: {
    ja: "公開の最後に、本人確認のためクレジットカードを登録します（登録時0円・無料の間は課金なし）。カード登録はアカウント画面で行い、終わったらこの画面に戻って公開してください。有料への移行は、明示的な同意の後にだけ行います。",
    en: "At the final step of publishing, you will register a credit card to verify your identity (¥0 to register, no charge while on the free plan). Register the card on the account screen, then come back here to publish. Moving to a paid plan happens only after your explicit consent.",
    "zh-TW": "公開的最後一步，需要登記信用卡以確認本人身分（登記時0日圓・免費期間不收費）。請在帳號畫面登記信用卡，完成後回到這個畫面進行公開。轉為付費方案僅在您明確同意後進行。",
    ko: "공개의 마지막에 본인 확인을 위해 신용카드를 등록합니다(등록 시 0엔·무료인 동안 과금 없음). 카드 등록은 계정 화면에서 하고, 끝나면 이 화면으로 돌아와 공개해 주세요. 유료 전환은 명시적인 동의 후에만 진행합니다."
  },
  post_street_name_help: {
    ja: "見つけた場所や出来事の名前を入力してください。",
    en: "Enter the name of the place or thing you found.",
    "zh-TW": "請輸入發現的地點或事物的名稱。",
    ko: "발견한 장소나 일의 이름을 입력해 주세요."
  },
  post_street_duration_help: {
    ja: "公開後、選択した時間が経過すると、トップページから自動で非表示になります。",
    en: "After publishing, your post is hidden from the top page automatically once the selected time has passed.",
    "zh-TW": "公開後，經過所選時間，將自動從首頁隱藏。",
    ko: "공개 후 선택한 시간이 지나면 메인 페이지에서 자동으로 숨겨집니다."
  },
  post_street_content_placeholder: {
    ja: "例：今、虹が出ています。海のほうを見てみてください！",
    en: "e.g. There's a rainbow right now. Look toward the sea!",
    "zh-TW": "例：現在出現彩虹了。請往海的方向看看！",
    ko: "예: 지금 무지개가 떠 있어요. 바다 쪽을 봐 주세요!"
  },
  post_content_placeholder: {
    ja: "例：本日限定でハマチのお刺身を半額で提供します。売り切れ次第終了です！",
    en: "e.g. Today only: yellowtail sashimi at half price, while it lasts!",
    "zh-TW": "例：今日限定，青甘生魚片半價供應。售完為止！",
    ko: "예: 오늘 한정으로 방어 회를 반값에 제공합니다. 소진 시 종료입니다!"
  },
  post_address_placeholder: {
    ja: "例：沖縄県那覇市〇〇1-2-3",
    en: "e.g. 1-2-3 Kumoji, Naha, Okinawa",
    "zh-TW": "例：沖繩縣那霸市〇〇1-2-3",
    ko: "예: 오키나와현 나하시 ○○1-2-3"
  },
  post_label_street_name: {
    ja: "何を見つけた？",
    en: "What did you find?",
    "zh-TW": "發現了什麼？",
    ko: "무엇을 발견했나요?"
  },
  post_street_name_placeholder: {
    ja: "例：きれいなハイビスカス",
    en: "e.g. Beautiful hibiscus",
    "zh-TW": "例：漂亮的扶桑花",
    ko: "예: 예쁜 히비스커스"
  },
  post_label_street_content: {
    ja: "ひとこと",
    en: "A few words",
    "zh-TW": "一句話",
    ko: "한마디"
  },
  post_selected_street: {
    ja: "選択中：街で見つけた！",
    en: "Selected: Spotted in town!",
    "zh-TW": "已選擇：在街上發現了！",
    ko: "선택 중: 거리에서 발견했어요!"
  },
  post_selected_shop: {
    ja: "選択中：お店・施設からのお知らせ",
    en: "Selected: News from a shop or venue",
    "zh-TW": "已選擇：店家・設施的消息",
    ko: "선택 중: 가게・시설 소식"
  },
  post_copy_failed: {
    ja: "コピーできませんでした",
    en: "Couldn't copy",
    "zh-TW": "無法複製",
    ko: "복사하지 못했습니다"
  },
  post_copied: {
    ja: "コピーしました",
    en: "Copied",
    "zh-TW": "已複製",
    ko: "복사했습니다"
  },
  post_published_street: {
    ja: "安全確認のうえ、原則すぐトップページの「街の発見」に、近く（15km以内）にいる方向けに掲載されます。内容によっては、運営が確認してから公開します。反映まで少し時間がかかる場合があります。",
    en: "After a safety check, it is in principle published right away in \"Spotted Nearby\" on the top page for people within 15 km. Depending on the content, the Machinau team may review it before publishing. It may take a little while to show up.",
    "zh-TW": "安全確認後，原則上會立即刊登在首頁的「街頭發現」，供附近（15 公里以內）的人查看。視內容而定，可能會先由營運團隊確認再公開。顯示可能需要一點時間。",
    ko: "안전 확인 후 원칙적으로 바로 메인 페이지의 「거리의 발견」에, 근처(15km 이내)에 있는 사람을 대상으로 게재됩니다. 내용에 따라 운영팀이 확인한 뒤 공개합니다. 반영까지 조금 시간이 걸릴 수 있습니다."
  },
  post_published_shop: {
    ja: "安全確認のうえ、原則すぐトップページに掲載されます。内容によっては、運営が確認してから公開します。",
    en: "After a safety check, it is in principle published right away on the top page. Depending on the content, the Machinau team may review it before publishing.",
    "zh-TW": "安全確認後，原則上會立即刊登在首頁。視內容而定，可能會先由營運團隊確認再公開。",
    ko: "안전 확인 후 원칙적으로 바로 메인 페이지에 게재됩니다. 내용에 따라 운영팀이 확인한 뒤 공개합니다."
  },
  post_received_html: {
    ja: "投稿を受け付けました。<br><br>",
    en: "Thanks! We received your post.<br><br>",
    "zh-TW": "已收到您的發布。<br><br>",
    ko: "게시물을 접수했습니다.<br><br>"
  },
  post_auto_end: {
    ja: "選択した掲載時間が経過すると、自動的に掲載終了します。",
    en: " It ends automatically once the selected time has passed.",
    "zh-TW": "經過所選的刊登時間後，將自動結束刊登。",
    ko: "선택한 게재 시간이 지나면 자동으로 게재가 종료됩니다."
  },
  post_sending: {
    ja: "送信しています…",
    en: "Sending…",
    "zh-TW": "傳送中…",
    ko: "전송 중…"
  },
  post_error_image_type: {
    ja: "は対応していない画像形式です。",
    en: ": this image format isn't supported.",
    "zh-TW": "是不支援的圖片格式。",
    ko: "은(는) 지원하지 않는 이미지 형식입니다."
  },
  post_error_image_size: {
    ja: "は10MBを超えています。",
    en: " is larger than 10 MB.",
    "zh-TW": "超過 10MB。",
    ko: "은(는) 10MB를 초과했습니다."
  },
  post_error_image_max: {
    ja: "写真は最大5枚まで選択できます。",
    en: "You can choose up to 5 photos.",
    "zh-TW": "照片最多可選擇 5 張。",
    ko: "사진은 최대 5장까지 선택할 수 있습니다."
  },
  post_image_add: {
    ja: "＋ 写真を追加する",
    en: "+ Add photos",
    "zh-TW": "＋ 新增照片",
    ko: "＋ 사진 추가하기"
  },
  post_image_full: {
    ja: "写真を5枚選択済み",
    en: "5 photos selected",
    "zh-TW": "已選擇 5 張照片",
    ko: "사진 5장 선택 완료"
  },
  post_image_alt: {
    ja: "選択した写真",
    en: "Selected photo ",
    "zh-TW": "所選照片",
    ko: "선택한 사진"
  },
  post_image_first: {
    ja: "トップ画像",
    en: "Cover photo",
    "zh-TW": "封面照片",
    ko: "대표 이미지"
  },
  post_error_firebase: {
    ja: "Firebaseへ接続できませんでした。",
    en: "We couldn't connect. Please try again later.",
    "zh-TW": "無法連接到 Firebase。",
    ko: "Firebase에 연결하지 못했습니다."
  },
  post_error_resize: {
    ja: "写真を軽量化できませんでした。",
    en: "We couldn't resize the photo.",
    "zh-TW": "無法壓縮照片。",
    ko: "사진을 가볍게 만들지 못했습니다."
  },
  post_error_upload_prepare: {
    ja: "画像アップロードの準備ができませんでした。",
    en: "We couldn't prepare the photo upload.",
    "zh-TW": "無法準備圖片上傳。",
    ko: "이미지 업로드 준비를 하지 못했습니다."
  },
  post_error_upload_prepare_failed: {
    ja: "画像アップロードの準備に失敗しました。",
    en: "We couldn't prepare the photo upload.",
    "zh-TW": "無法準備圖片上傳。",
    ko: "이미지 업로드 준비에 실패했습니다."
  },
  post_resizing: {
    ja: "写真を軽量化しています…",
    en: "Resizing photos…",
    "zh-TW": "正在壓縮照片…",
    ko: "사진을 가볍게 만드는 중…"
  },
  post_error_upload_response: {
    ja: "画像アップロードの応答を読み取れませんでした。",
    en: "We couldn't read the upload response.",
    "zh-TW": "無法讀取上傳回應。",
    ko: "이미지 업로드 응답을 읽지 못했습니다."
  },
  post_error_upload: {
    ja: "画像をアップロードできませんでした。",
    en: "We couldn't upload the photo.",
    "zh-TW": "無法上傳圖片。",
    ko: "이미지를 업로드하지 못했습니다."
  },
  post_error_upload_url: {
    ja: "画像URLを取得できませんでした。",
    en: "We couldn't get the photo URL.",
    "zh-TW": "無法取得圖片 URL。",
    ko: "이미지 URL을 가져오지 못했습니다."
  },
  post_error_maps_not_ready: {
    ja: "地図機能の準備が完了していません。少し待ってから、もう一度お試しください。",
    en: "The map isn't ready yet. Please wait a moment and try again.",
    "zh-TW": "地圖功能尚未準備完成。請稍等一下再試一次。",
    ko: "지도 기능 준비가 완료되지 않았습니다. 조금 기다린 뒤 다시 시도해 주세요."
  },
  post_error_address: {
    ja: "入力された住所の場所を確認できませんでした。住所を詳しく入力してください。",
    en: "We couldn't find that address. Please enter it in more detail.",
    "zh-TW": "無法確認所輸入地址的位置。請更詳細地輸入地址。",
    ko: "입력한 주소의 장소를 확인하지 못했습니다. 주소를 자세히 입력해 주세요."
  },
  post_error_no_geolocation: {
    ja: "このブラウザでは位置情報を利用できません。",
    en: "This browser can't use location.",
    "zh-TW": "此瀏覽器無法使用定位資訊。",
    ko: "이 브라우저에서는 위치 정보를 사용할 수 없습니다."
  },
  post_locating: {
    ja: "取得しています…",
    en: "Getting location…",
    "zh-TW": "正在取得位置…",
    ko: "가져오는 중…"
  },
  post_location_retry: {
    ja: "現在地を再取得",
    en: "Get my location again",
    "zh-TW": "重新取得目前位置",
    ko: "현재 위치 다시 가져오기"
  },
  post_error_location: {
    ja: "位置情報を取得できませんでした。",
    en: "We couldn't get your location.",
    "zh-TW": "無法取得定位資訊。",
    ko: "위치 정보를 가져오지 못했습니다."
  },
  post_error_location_denied: {
    ja: "位置情報の利用が許可されませんでした。ブラウザの設定から位置情報を許可してください。",
    en: "Location access wasn't allowed. Please allow it in your browser settings.",
    "zh-TW": "未允許使用定位資訊。請在瀏覽器設定中允許定位。",
    ko: "위치 정보 사용이 허용되지 않았습니다. 브라우저 설정에서 위치 정보를 허용해 주세요."
  },
  post_error_location_unavailable: {
    ja: "現在地を取得できませんでした。電波状況の良い場所でもう一度お試しください。",
    en: "We couldn't get your location. Please try again where the signal is better.",
    "zh-TW": "無法取得目前位置。請在訊號良好的地方再試一次。",
    ko: "현재 위치를 가져오지 못했습니다. 신호가 좋은 곳에서 다시 시도해 주세요."
  },
  post_error_location_timeout: {
    ja: "取得に時間がかかりました。もう一度お試しください。",
    en: "Getting your location took too long. Please try again.",
    "zh-TW": "取得位置花費太久。請再試一次。",
    ko: "가져오는 데 시간이 걸렸습니다. 다시 시도해 주세요."
  },
  post_error_name: {
    ja: "店舗・イベント名を入力してください。",
    en: "Please enter a name.",
    "zh-TW": "請輸入店家・活動名稱。",
    ko: "가게·이벤트 이름을 입력해 주세요."
  },
  post_error_title: {
    ja: "タイトルを入力してください。",
    en: "Please enter a title.",
    "zh-TW": "請輸入標題。",
    ko: "제목을 입력해 주세요."
  },
  post_error_category: {
    ja: "カテゴリーを選択してください。",
    en: "Please choose a category.",
    "zh-TW": "請選擇類別。",
    ko: "카테고리를 선택해 주세요."
  },
  post_error_duration: {
    ja: "掲載時間を選択してください。",
    en: "Please choose how long it's useful.",
    "zh-TW": "請選擇刊登時間。",
    ko: "게시 시간을 선택해 주세요."
  },
  post_error_content: {
    ja: "内容を入力してください。",
    en: "Please enter the details.",
    "zh-TW": "請輸入內容。",
    ko: "내용을 입력해 주세요."
  },
  post_error_url: {
    ja: "ページのアドレスは「https://」または「http://」から始まる形で貼り付けてください。\nわからない場合は、空欄のままで大丈夫です。",
    en: "Paste the page address starting with \"https://\" or \"http://\".\nIf you're not sure, leave it blank.",
    "zh-TW": "請貼上以「https://」或「http://」開頭的頁面網址。\n如果不清楚，留空也可以。",
    ko: "페이지 주소는 \"https://\" 또는 \"http://\"로 시작하는 형태로 붙여 넣어 주세요.\n모르시면 비워 두셔도 괜찮습니다."
  },
  post_error_hours: {
    ja: "営業開始時刻と営業終了時刻は両方入力するか、両方空欄にしてください。",
    en: "Enter both opening and closing times, or leave both blank.",
    "zh-TW": "營業開始時間與結束時間請兩者都輸入，或兩者都留空。",
    ko: "영업 시작 시간과 영업 종료 시간은 둘 다 입력하거나 둘 다 비워 주세요."
  },
  post_error_agreement: {
    ja: "確認事項への同意が必要です。",
    en: "Please check the confirmation box.",
    "zh-TW": "需要同意確認事項。",
    ko: "확인 사항에 동의해 주세요."
  },
  post_error_bullet: {
    ja: "・",
    en: "• ",
    "zh-TW": "・",
    ko: "・"
  },
  post_error_check: {
    ja: "入力内容を確認してください。\n",
    en: "Please check the following:\n",
    "zh-TW": "請確認輸入內容：\n",
    ko: "입력 내용을 확인해 주세요.\n"
  },
  post_completed: {
    ja: "投稿が完了しました。",
    en: "Your post is complete.",
    "zh-TW": "發布完成。",
    ko: "게시가 완료되었습니다."
  },
  post_sending_to_machinau: {
    ja: "情報をマチナウへ送信しています…",
    en: "Sending to Machinau…",
    "zh-TW": "正在將資訊傳送至 Machinau…",
    ko: "정보를 Machinau로 전송하는 중…"
  },
  post_count_title: {
    ja: "{count} / 50文字",
    en: "{count} / 50 characters",
    "zh-TW": "{count} / 50 字",
    ko: "{count} / 50자"
  },
  post_count_content: {
    ja: "{count} / 300文字",
    en: "{count} / 300 characters",
    "zh-TW": "{count} / 300 字",
    ko: "{count} / 300자"
  },
  post_image_count: {
    ja: "{count} / {max}枚",
    en: "{count} / {max} photos",
    "zh-TW": "{count} / {max} 張",
    ko: "{count} / {max}장"
  },
  post_image_remove: {
    ja: "写真{number}を削除",
    en: "Remove photo {number}",
    "zh-TW": "刪除照片 {number}",
    ko: "사진 {number} 삭제"
  },
  post_progress_uploading: {
    ja: "{count}枚の写真を軽量化・アップロードしています…",
    en: "Resizing and uploading {count} photos…",
    "zh-TW": "正在壓縮並上傳 {count} 張照片…",
    ko: "사진 {count}장을 가볍게 만들어 업로드하는 중…"
  },
  post_progress_uploaded: {
    ja: "写真{done} / {total}枚のアップロードが完了しました。",
    en: "Uploaded {done} of {total} photos.",
    "zh-TW": "已完成上傳 {done} / {total} 張照片。",
    ko: "사진 {done} / {total}장 업로드가 완료되었습니다."
  },
  post_location_done_inaccurate: {
    ja: "現在地を取得しました(誤差 約{meters}m)。位置の誤差が大きいため、電波状況の良い場所で再取得することをおすすめします。",
    en: "Got your location (accuracy about {meters} m). It's not very precise, so try again where the signal is better.",
    "zh-TW": "已取得目前位置（誤差約 {meters} 公尺）。由於位置誤差較大，建議在訊號良好的地方重新取得。",
    ko: "현재 위치를 가져왔습니다(오차 약 {meters}m). 위치 오차가 크므로 신호가 좋은 곳에서 다시 가져오시기를 권장합니다."
  },
  post_location_done: {
    ja: "現在地を取得しました(誤差 約{meters}m)。",
    en: "Got your location (accuracy about {meters} m).",
    "zh-TW": "已取得目前位置（誤差約 {meters} 公尺）。",
    ko: "현재 위치를 가져왔습니다(오차 약 {meters}m)."
  },
  post_error_submit: {
    ja: "投稿に失敗しました。もう一度お試しください。",
    en: "We couldn't submit your post. Please try again.",
    "zh-TW": "發布失敗。請再試一次。",
    ko: "게시에 실패했습니다. 다시 시도해 주세요."
  },
  post_server_auth: {
    ja: "認証情報がありません。",
    en: "We couldn't confirm your session. Reload the page and try again.",
    "zh-TW": "沒有驗證資訊。",
    ko: "인증 정보가 없습니다."
  },
  post_error_upload_prepare_later: {
    ja: "画像アップロードの準備ができませんでした。時間をおいて、もう一度お試しください。",
    en: "We couldn't prepare the photo upload. Please try again later.",
    "zh-TW": "無法準備圖片上傳。請稍後再試一次。",
    ko: "이미지 업로드 준비를 하지 못했습니다. 잠시 후 다시 시도해 주세요."
  },
  post_doc_title: {
    ja: "今の情報を投稿する｜マチナウ",
    en: "Share what's happening | Machinau",
    "zh-TW": "發布最新資訊｜Machinau",
    ko: "지금 정보를 게시하기｜Machinau"
  },
  travel_box_share_limit: {
    ja: "保存した{N}件のうち、上から30件を送ります。",
    en: "You have {N} saved places. The first 30 will be sent.",
    "zh-TW": "在已儲存的 {N} 件中，將傳送前 30 件。",
    ko: "저장한 {N}건 중 위에서 30건을 보냅니다."
  },
  travel_box_share_empty: {
    ja: "送れるお店・施設がまだありません。カードの♡で保存してください。",
    en: "There are no places to send yet. Tap ♡ on a card to save one.",
    "zh-TW": "還沒有可傳送的店家・設施。請點卡片上的 ♡ 儲存。",
    ko: "보낼 수 있는 가게·시설이 아직 없습니다. 카드의 ♡로 저장해 주세요."
  },
  travel_box_share_title: {
    ja: "マチナウ 旅のリスト",
    en: "Machinau trip list",
    "zh-TW": "Machinau 旅行清單",
    ko: "Machinau 여행 리스트"
  },
  shared_trip_heading: {
    ja: "共有された旅のリスト",
    en: "A shared trip list",
    "zh-TW": "分享的旅行清單",
    ko: "공유된 여행 리스트"
  },
  shared_trip_lead: {
    ja: "{N}件のお店・施設が届きました。押すと詳しく見られます。",
    en: "{N} places were shared with you. Tap one to see the details.",
    "zh-TW": "已收到 {N} 間店家・設施。點選即可查看詳情。",
    ko: "가게·시설 {N}건이 도착했습니다. 누르면 자세히 볼 수 있습니다."
  },
  shared_trip_unavailable: {
    ja: "共有されたお店・施設は、今は掲載されていません。",
    en: "The shared places aren't listed right now.",
    "zh-TW": "分享的店家・設施目前未刊登。",
    ko: "공유된 가게·시설은 지금 게시되어 있지 않습니다."
  },
  shared_trip_save_all: {
    ja: "まとめて自分の保存箱に保存",
    en: "Save all to my Saved Box",
    "zh-TW": "一次全部儲存到我的收藏箱",
    ko: "한꺼번에 내 저장함에 저장"
  },
  shared_trip_saved: {
    ja: "保存箱に保存しました。",
    en: "Saved to your Saved Box.",
    "zh-TW": "已儲存至收藏箱。",
    ko: "저장함에 저장했습니다."
  },
  shared_trip_close: {
    ja: "閉じる",
    en: "Close",
    "zh-TW": "關閉",
    ko: "닫기"
  },

  mypage_heading: {
    ja: "保存箱",
    en: "Saved Box",
    "zh-TW": "收藏箱",
    ko: "저장함"
  },

  mypage_description: {
    ja: "旅先で見つけた情報を保存して、旅の途中や旅のあとに振り返れます。",
    en: "Save what you find on your trip and look back on it during or after your travels.",
    "zh-TW": "儲存旅途中發現的資訊，在旅程中或旅程結束後都能回顧。",
    ko: "여행지에서 찾은 정보를 저장해 여행 중이나 여행 후에 다시 볼 수 있습니다."
  },

  mypage_favorite_empty: {
    ja: "まだ保存したお店・施設はありません。カードの♡を押すと、ここに保存されます。",
    en: "No places saved yet. Tap ♡ on a card to save it here.",
    "zh-TW": "目前還沒有儲存的店家・設施。點選卡片上的♡，就會儲存到這裡。",
    ko: "아직 저장한 가게·시설이 없습니다. 카드의 ♡를 누르면 여기에 저장됩니다."
  },

  // 保存箱 Phase 1a｜保存の種類ごとの見出しと、保存先の説明。
  // 呼び名統一(2026-12-21)｜保存箱の中の見出しは「保存した〜」とし、箱の名前と分ける。
  travel_box_shops_heading: {
    ja: "保存したお店・施設",
    en: "Saved shops & places",
    "zh-TW": "收藏的店家・設施",
    ko: "저장한 가게·시설"
  },

  travel_box_articles_heading: {
    ja: "保存した読み物",
    en: "Saved Reads",
    "zh-TW": "收藏的文章",
    ko: "저장한 읽을거리"
  },

  // 保存箱 Phase 1b｜読みもの保存の案内・ボタン文言。
  travel_box_articles_empty: {
    ja: "まだ保存した読み物はありません。「マチナウ読み物」の♡を押すと、ここに保存されます。",
    en: "No reads saved yet. Tap ♡ on a Machinau Reads card to save it here.",
    "zh-TW": "目前還沒有儲存的文章。點選「Machinau 文章」的♡，就會儲存到這裡。",
    ko: "아직 저장한 읽을거리가 없습니다. \"Machinau 읽을거리\"의 ♡를 누르면 여기에 저장됩니다."
  },

  travel_box_articles_loading: {
    ja: "保存した読み物を読み込んでいます…",
    en: "Loading your saved reads…",
    "zh-TW": "正在載入儲存的文章…",
    ko: "저장한 읽을거리를 불러오는 중…"
  },

  travel_box_articles_load_failed: {
    ja: "読み物を読み込めませんでした。時間をおいて、もう一度開いてください。",
    en: "Couldn't load reads right now. Please try again later.",
    "zh-TW": "無法載入文章。請稍後再重新開啟。",
    ko: "읽을거리를 불러오지 못했습니다. 잠시 후 다시 열어 주세요."
  },

  column_save_aria_label: {
    ja: "この読み物を保存箱に保存",
    en: "Save this read to your Saved Box",
    "zh-TW": "將這篇文章儲存至收藏箱",
    ko: "이 읽을거리를 저장함에 저장"
  },

  column_unsave_aria_label: {
    ja: "この読み物の保存を解除",
    en: "Remove this read from your Saved Box",
    "zh-TW": "取消收藏這篇文章",
    ko: "이 읽을거리 저장 해제"
  },

  saved_article_remove_button: {
    ja: "保存を解除",
    en: "Remove",
    "zh-TW": "取消收藏",
    ko: "저장 해제"
  },

  saved_items_limit_reached: {
    ja: "保存できる読み物は{MAX}件までです。保存箱で保存を解除してから、もう一度お試しください。",
    en: "You can save up to {MAX} reads. Remove some in your Saved Box, then try again.",
    "zh-TW": "最多可收藏 {MAX} 篇文章。請先在收藏箱中取消收藏，再試一次。",
    ko: "저장할 수 있는 읽을거리는 {MAX}건까지입니다. 저장함에서 저장을 해제한 뒤 다시 시도해 주세요."
  },

  saved_items_save_failed: {
    ja: "保存を変更できませんでした。このブラウザでは保存が使えない可能性があります（プライベートブラウズ等）。",
    en: "Couldn't update your saved reads. Saving may be unavailable in this browser (e.g. private browsing).",
    "zh-TW": "無法變更收藏。這個瀏覽器可能無法使用儲存功能（例如無痕瀏覽等）。",
    ko: "저장을 변경하지 못했습니다. 이 브라우저에서는 저장을 사용할 수 없을 수 있습니다(프라이빗 브라우징 등)."
  },

  travel_box_storage_note: {
    ja: "保存した内容は、この端末のブラウザに保存されます。別の端末やブラウザには表示されず、閲覧履歴を消すと消えることがあります。",
    en: "Your saved items are stored in this browser on this device. They won't appear on other devices or browsers, and may be removed if you clear your browsing data.",
    "zh-TW": "儲存的內容會保存在這台裝置的瀏覽器中。不會顯示在其他裝置或瀏覽器上，清除瀏覽記錄後可能會消失。",
    ko: "저장한 내용은 이 기기의 브라우저에 저장됩니다. 다른 기기나 브라우저에는 표시되지 않으며, 방문 기록을 지우면 사라질 수 있습니다."
  },

  mypage_favorite_list_button: {
    ja: "❤️ 保存箱を見る",
    en: "❤️ View Saved Box",
    "zh-TW": "❤️ 查看收藏箱",
    ko: "❤️ 저장함 보기"
  },

  map_heading: {
    ja: "今いる場所の近くを地図で見る",
    en: "See What's Nearby on the Map",
    "zh-TW": "在地圖上查看目前位置附近",
    ko: "지금 있는 곳 근처를 지도에서 보기"
  },

  toilet_search_button: {
    ja: "🚻 近くのトイレを探す",
    en: "🚻 Find Nearby Restrooms",
    "zh-TW": "🚻 尋找附近的廁所",
    ko: "🚻 근처 화장실 찾기"
  },

  current_map_link: {
    ja: "🗺️ 現在地をGoogleマップで開く",
    en: "🗺️ Open Current Location in Google Maps",
    "zh-TW": "🗺️ 在 Google 地圖開啟目前位置",
    ko: "🗺️ 현재 위치를 Google 지도에서 열기"
  },

  region_recommendation_heading_default: {
    ja: "この地域のおすすめ",
    en: "Recommended in This Area",
    "zh-TW": "本地區推薦",
    ko: "이 지역 추천"
  },

  city_info_button: {
    ja: "この街の情報",
    en: "About This City",
    "zh-TW": "這座城市的資訊",
    ko: "이 도시 정보"
  },

  city_info_status_loading: {
    ja: "この街について調べています…",
    en: "Looking up this city…",
    "zh-TW": "正在查詢這座城市…",
    ko: "이 도시에 대해 알아보는 중…"
  },

  city_info_status_error: {
    ja: "この街の情報を取得できませんでした。時間をおいて、もう一度お試しください。",
    en: "Couldn't load city info. Please try again later.",
    "zh-TW": "無法取得這座城市的資訊。請稍後再試一次。",
    ko: "이 도시 정보를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요."
  },

  // OpenAI API安全対策 STEP 2-B 修正(2026-11-12)｜新しい作成をしなかった理由ごとの案内。
  city_info_status_limited: {
    ja: "今日は「この街の情報」の新しい作成の受付を終了しました。明日、もう一度お試しください。",
    en: "We've reached today's limit for new city info. Please try again tomorrow.",
    "zh-TW": "今天「這座城市的資訊」的新建立已結束受理。請明天再試一次。",
    ko: "오늘은 \"이 도시 정보\"의 새 작성을 마감했습니다. 내일 다시 시도해 주세요."
  },

  city_info_status_paused: {
    ja: "ただいま「この街の情報」の新しい作成を休止しています。時間をおいて、もう一度お試しください。",
    en: "Creating new city info is paused right now. Please try again later.",
    "zh-TW": "目前「這座城市的資訊」的新建立已暫停。請稍後再試一次。",
    ko: "지금 \"이 도시 정보\"의 새 작성을 중단하고 있습니다. 잠시 후 다시 시도해 주세요."
  },

  city_info_status_preparing: {
    ja: "この街の情報を準備しています。1〜2分ほどおいて、もう一度お試しください。",
    en: "We're preparing info for this city. Please try again in a minute or two.",
    "zh-TW": "正在準備這座城市的資訊。請等 1〜2 分鐘後再試一次。",
    ko: "이 도시 정보를 준비하고 있습니다. 1~2분 정도 기다렸다가 다시 시도해 주세요."
  },

  city_info_status_unsupported: {
    ja: "この地域の「この街の情報」は、まだご用意できていません。",
    en: "City info for this area isn't available yet.",
    "zh-TW": "本地區的「這座城市的資訊」尚未提供。",
    ko: "이 지역의 \"이 도시 정보\"는 아직 준비되지 않았습니다."
  },

  column_entry_heading: {
    ja: "マチナウ読み物",
    en: "Machinau Reads",
    "zh-TW": "Machinau 文章",
    ko: "Machinau 읽을거리"
  },

  column_entry_lead: {
    ja: "旅のヒント・ストーリー",
    en: "Travel tips & stories",
    "zh-TW": "旅行提示・故事",
    ko: "여행 팁·이야기"
  },

  // 多言語化 最終仕上げ｜「マチナウ読み物をもっと見る →」(column-list.htmlへの
  // 導線)。既存はハードコードで固定言語スイッチャーに未対応だったため、
  // 他のcolumn_entry_*キーと同じ場所へ追加する。
  column_entry_more_link: {
    ja: "マチナウ読み物をもっと見る →",
    en: "See More Machinau Reads →",
    "zh-TW": "查看更多 Machinau 文章 →",
    ko: "Machinau 읽을거리 더 보기 →"
  },

  region_recommendation_other_area_button: {
    ja: "ほかの地域を見る",
    en: "See Other Areas",
    "zh-TW": "查看其他地區",
    ko: "다른 지역 보기"
  },

  region_recommendation_back_to_current_button: {
    ja: "現在地のおすすめに戻る",
    en: "Back to Current Area",
    "zh-TW": "返回目前位置的推薦",
    ko: "현재 위치 추천으로 돌아가기"
  },

  modal_close_aria_label: {
    ja: "閉じる",
    en: "Close",
    "zh-TW": "關閉",
    ko: "닫기"
  },

  modal_category_placeholder: {
    ja: "沖縄の今",
    en: "Okinawa Now",
    "zh-TW": "沖繩現況",
    ko: "오키나와의 지금"
  },

  modal_title_placeholder: {
    ja: "店舗名",
    en: "Shop Name",
    "zh-TW": "店家名稱",
    ko: "가게 이름"
  },

  modal_message_placeholder: {
    ja: "店舗情報",
    en: "Shop Info",
    "zh-TW": "店家資訊",
    ko: "가게 정보"
  },

  modal_map_button: {
    ja: "📍 Googleマップで場所を見る",
    en: "📍 View Location on Google Maps",
    "zh-TW": "📍 在 Google 地圖查看位置",
    ko: "📍 Google 지도에서 장소 보기"
  },

  footer_tagline: {
    ja: "街の今を知れば、もっと、いい旅になる。",
    en: "Know what's happening in town now, and make your trip even better.",
    "zh-TW": "了解城市現況，讓旅行更加美好。",
    ko: "거리의 지금을 알면, 더 좋은 여행이 됩니다."
  },

  // サイト全体改善 F｜フッターの出典のラベル(データの名前「Geolonia 住所データ」は出典の表記のまま)。
  footer_data_credit_label: {
    ja: "市区町村データ：",
    en: "Municipality data: ",
    "zh-TW": "市町村資料：",
    ko: "시구정촌 데이터: "
  },

  footer_terms_link: {
    ja: "利用規約",
    en: "Terms of Service",
    "zh-TW": "使用條款",
    ko: "이용약관"
  },

  footer_privacy_link: {
    ja: "プライバシーポリシー",
    en: "Privacy Policy",
    "zh-TW": "隱私權政策",
    ko: "개인정보 처리방침"
  },

  footer_contact_link: {
    ja: "お問い合わせ・ご意見",
    en: "Contact & Feedback",
    "zh-TW": "聯絡・意見",
    ko: "문의·의견"
  },

  // STEP 43-N｜特定商取引法に基づく表記(tokushoho.html。ページは日本語のみ)。
  footer_tokushoho_link: {
    ja: "特定商取引法に基づく表記",
    en: "Legal Notice (Specified Commercial Transactions Act, Japanese)",
    "zh-TW": "依《特定商取引法》之標示",
    ko: "특정상거래법에 따른 표기"
  },

  // 投稿玄関Phase1｜旧footer_shop_entry_link/footer_general_post_entry_link
  // (post.htmlへの別々の2導線)を、contribute.htmlへの1つの導線へ統一。
  footer_contribute_link: {
    ja: "街の「今」を投稿する",
    en: "Share what's happening",
    "zh-TW": "發布城市的「現況」",
    ko: "거리의 \"지금\" 게시하기"
  },

  // 店舗・施設参加導線 Phase2｜フッターの店舗・施設向け入口(shop.htmlへ)。
  // shop.html自体は日本語のみ。
  footer_shop_link: {
    ja: "お店・施設の方へ｜店舗カード・今だけ投稿のご案内",
    en: "For shops & venues | Store cards and Just for Now posts",
    "zh-TW": "店家・設施專區｜店家卡・今日限定貼文介紹",
    ko: "가게·시설 담당자분께｜가게 카드·지금만 게시물 안내"
  },

  location_geolocation_unsupported: {
    ja: "このブラウザでは位置情報を利用できません。",
    en: "This browser doesn't support location access.",
    "zh-TW": "這個瀏覽器無法使用定位資訊。",
    ko: "이 브라우저에서는 위치 정보를 사용할 수 없습니다."
  },

  weather_location_naha: {
    ja: "那覇の天気",
    en: "Naha Weather",
    "zh-TW": "那霸的天氣",
    ko: "나하의 날씨"
  },

  weather_location_current: {
    ja: "今いる街の天気",
    en: "Weather in your area",
    "zh-TW": "目前所在城市的天氣",
    ko: "지금 있는 도시의 날씨"
  },

  location_button_checking: {
    ja: "確認しています…",
    en: "Checking…",
    "zh-TW": "確認中…",
    ko: "확인하는 중…"
  },

  location_message_fetching: {
    ja: "GPSから現在地を取得しています。",
    en: "Getting your location via GPS…",
    "zh-TW": "正在透過 GPS 取得目前位置。",
    ko: "GPS에서 현재 위치를 가져오는 중입니다."
  },

  // 画像UX改善Phase2｜GPS確定直後、店舗一覧を距離順へ並び替える一瞬だけ
  // 表示する遷移メッセージ。「原因不明で写真が変わった」という体験を
  // 避けるための表示で、location_message_success(直後に続けて表示)とは別。
  location_message_sorting: {
    ja: "現在地を取得しました。近い順に並び替えています…",
    en: "Location found. Sorting by distance…",
    "zh-TW": "已取得目前位置。正在依距離排序…",
    ko: "현재 위치를 가져왔습니다. 가까운 순으로 정렬하는 중…"
  },

  location_message_success: {
    ja: "現在地を取得しました。近い順に表示しています。",
    en: "Location found. Showing nearby spots first.",
    "zh-TW": "已取得目前位置。依距離由近至遠顯示。",
    ko: "현재 위치를 가져왔습니다. 가까운 순으로 표시하고 있습니다."
  },

  location_error_generic: {
    ja: "位置情報を取得できませんでした。",
    en: "Couldn't get your location.",
    "zh-TW": "無法取得位置資訊。",
    ko: "위치 정보를 가져오지 못했습니다."
  },

  location_error_permission_denied_guide: {
    ja: "① ブラウザの位置情報を「許可」に変更してください。\n② この画面に戻って「もう一度試す」を押してください。",
    en: "① Change your browser's location setting to \"Allow.\"\n② Come back to this screen and tap \"Try Again.\"",
    "zh-TW": "① 請將瀏覽器的定位設定改為「允許」。\n② 回到這個畫面，按下「再試一次」。",
    ko: "① 브라우저 위치 정보를 \"허용\"으로 변경해 주세요.\n② 이 화면으로 돌아와 \"다시 시도하기\"를 눌러 주세요."
  },

  location_error_position_unavailable: {
    ja: "現在地を確認できませんでした。",
    en: "Couldn't determine your location.",
    "zh-TW": "無法確認目前位置。",
    ko: "현재 위치를 확인하지 못했습니다."
  },

  location_error_timeout: {
    ja: "取得に時間がかかりました。もう一度お試しください。",
    en: "It's taking too long. Please try again.",
    "zh-TW": "取得時間過長。請再試一次。",
    ko: "가져오는 데 시간이 걸렸습니다. 다시 시도해 주세요."
  },

  location_button_retry: {
    ja: "🔄 もう一度試す",
    en: "🔄 Try Again",
    "zh-TW": "🔄 再試一次",
    ko: "🔄 다시 시도하기"
  },

  weather_advice_heat: {
    ja: "🌡 こまめな水分補給を",
    en: "🌡 Stay hydrated",
    "zh-TW": "🌡 請勤補充水分",
    ko: "🌡 수분을 자주 섭취하세요"
  },

  weather_advice_uv: {
    ja: "☀️ 紫外線対策を",
    en: "☀️ Watch out for strong UV",
    "zh-TW": "☀️ 請做好防曬",
    ko: "☀️ 자외선 대책을 하세요"
  },

  weather_advice_rain: {
    ja: "☂ 傘があると安心",
    en: "☂ Bring an umbrella",
    "zh-TW": "☂ 帶把傘比較安心",
    ko: "☂ 우산이 있으면 안심"
  },

  weather_advice_wind: {
    ja: "🌬 強風に注意",
    en: "🌬 Watch for strong wind",
    "zh-TW": "🌬 注意強風",
    ko: "🌬 강풍 주의"
  },

  weather_feels_like_prefix: {
    ja: "体感 ",
    en: "Feels like ",
    "zh-TW": "體感 ",
    ko: "체감 "
  },

  weather_rain_chance_prefix: {
    ja: "☂ 降水",
    en: "☂ Rain ",
    "zh-TW": "☂ 降雨",
    ko: "☂ 강수"
  },

// 全点検No.16(2026-12-24代表承認)｜店主管理店舗だけの営業時間判定。
  // 「営業中」と言い切らず「営業時間内」と控える。{TIME} は時刻。
  shop_hours_status_within: {
    ja: "営業時間内",
    en: "Within opening hours",
    "zh-TW": "營業時間內",
    ko: "영업시간 내"
  },

  shop_hours_status_before: {
    ja: "本日は{TIME}から",
    en: "Opens today at {TIME}",
    "zh-TW": "今天 {TIME} 開始",
    ko: "오늘은 {TIME}부터"
  },

  shop_hours_status_next: {
    ja: "次は{TIME}から",
    en: "Next opens at {TIME}",
    "zh-TW": "下一時段 {TIME} 開始",
    ko: "다음은 {TIME}부터"
  },

  shop_hours_status_ended: {
    ja: "本日の営業時間は終了",
    en: "Today's opening hours have ended",
    "zh-TW": "今天的營業時間已結束",
    ko: "오늘 영업시간 종료"
  },

  shop_hours_status_closed_day: {
    ja: "本日は定休日",
    en: "Closed today (regular holiday)",
    "zh-TW": "今天公休",
    ko: "오늘은 정기 휴무일"
  },

  shop_hours_status_special_closed: {
    ja: "本日は臨時休業",
    en: "Temporarily closed today",
    "zh-TW": "今天臨時公休",
    ko: "오늘은 임시 휴업"
  },

  shop_hours_status_within_detail_today: {
    ja: "営業時間内（本日は{TIME}まで）",
    en: "Within opening hours (until {TIME} today)",
    "zh-TW": "營業時間內（今天到 {TIME}）",
    ko: "영업시간 내(오늘은 {TIME}까지)"
  },

  shop_hours_status_within_detail: {
    ja: "営業時間内（{TIME}まで）",
    en: "Within opening hours (until {TIME})",
    "zh-TW": "營業時間內（到 {TIME}）",
    ko: "영업시간 내({TIME}까지)"
  },

  shop_hours_status_before_detail: {
    ja: "本日は{TIME}から営業します（登録の営業時間）",
    en: "Opens today at {TIME} (registered hours)",
    "zh-TW": "今天 {TIME} 開始營業（登記的營業時間）",
    ko: "오늘은 {TIME}부터 영업합니다(등록된 영업시간)"
  },

  shop_hours_status_next_detail: {
    ja: "次は{TIME}から営業します（登録の営業時間）",
    en: "Next opens at {TIME} (registered hours)",
    "zh-TW": "下一時段 {TIME} 開始營業（登記的營業時間）",
    ko: "다음은 {TIME}부터 영업합니다(등록된 영업시간)"
  },

  shop_hours_status_ended_detail: {
    ja: "本日の営業時間は終了しました（登録の営業時間）",
    en: "Today's opening hours have ended (registered hours)",
    "zh-TW": "今天的營業時間已結束（登記的營業時間）",
    ko: "오늘 영업시간이 종료되었습니다(등록된 영업시간)"
  },

  shop_hours_status_closed_day_detail: {
    ja: "本日は定休日です",
    en: "Closed today (regular holiday).",
    "zh-TW": "今天是公休日。",
    ko: "오늘은 정기 휴무일입니다"
  },

  shop_hours_status_special_closed_detail: {
    ja: "本日は臨時休業です（店主のお知らせ）",
    en: "Temporarily closed today (notice from the shop)",
    "zh-TW": "今天臨時公休（店家通知）",
    ko: "오늘은 임시 휴업입니다(점주 공지)"
  },

  shop_hours_status_special_hours_note: {
    ja: "本日は臨時営業時間です",
    en: "Special opening hours today",
    "zh-TW": "今天為臨時營業時間",
    ko: "오늘은 임시 영업시간입니다"
  },

  shop_hours_status_notice: {
    ja: "登録の営業時間による表示です。臨時休業などはお店にご確認ください",
    en: "Based on the registered opening hours. Please check with the shop for temporary closures.",
    "zh-TW": "此為依登記營業時間顯示。臨時公休等請向店家確認。",
    ko: "등록된 영업시간에 따른 표시입니다. 임시 휴업 등은 가게에 확인해 주세요"
  },

  shop_hours_closed_day_label: {
    ja: "定休日",
    en: "Closed",
    "zh-TW": "公休日",
    ko: "정기 휴무일"
  },

  shop_status_open: {
    ja: "営業中",
    en: "Open",
    "zh-TW": "營業中",
    ko: "영업 중"
  },

  shop_status_listed: {
    ja: "掲載中",
    en: "Listed",
    "zh-TW": "刊登中",
    ko: "게시 중"
  },

  shop_status_closed: {
    ja: "営業時間外",
    en: "Closed",
    "zh-TW": "非營業時間",
    ko: "영업시간 외"
  },

  shop_expiry_new: {
    ja: "🆕 新着",
    en: "🆕 New",
    "zh-TW": "🆕 新上架",
    ko: "🆕 새 소식"
  },

  // サイト全体改善 第5弾｜実際の掲載期限までの残り時間(期限の無い掲載には出さない)。
  shop_expiry_minutes_left: {
    ja: "掲載はあと{N}分",
    en: "Listed for {N} more min",
    "zh-TW": "刊登還剩 {N} 分鐘",
    ko: "게시는 {N}분 남음"
  },

  shop_expiry_hours_left: {
    ja: "掲載はあと{N}時間",
    en: "Listed for {N} more hr",
    "zh-TW": "刊登還剩 {N} 小時",
    ko: "게시는 {N}시간 남음"
  },

  shop_expiry_today_only: {
    ja: "🔥 今日だけ",
    en: "🔥 Today Only",
    "zh-TW": "🔥 僅限今天",
    ko: "🔥 오늘만"
  },

  shop_closing_minutes: {
    ja: "⚡ 営業終了まであと{N}分",
    en: "⚡ Closing in {N} min",
    "zh-TW": "⚡ 距離結束營業還剩 {N} 分鐘",
    ko: "⚡ 영업 종료까지 {N}분 남음"
  },

  shop_closing_hours: {
    ja: "⏰ 営業終了まであと{N}時間",
    en: "⏰ Closing in {N} hr",
    "zh-TW": "⏰ 距離結束營業還剩 {N} 小時",
    ko: "⏰ 영업 종료까지 {N}시간 남음"
  },

  shop_opens_today_at: {
    ja: "🕘 本日は{START}から営業します",
    en: "🕘 Opens today at {START}",
    "zh-TW": "🕘 今天 {START} 開始營業",
    ko: "🕘 오늘은 {START}부터 영업합니다"
  },

  shop_closed_today: {
    ja: "🌙 本日の営業は終了しました",
    en: "🌙 Closed for today",
    "zh-TW": "🌙 今天的營業已結束",
    ko: "🌙 오늘 영업은 종료되었습니다"
  },

  shop_hours_24: {
    ja: "🕘 24時間営業",
    en: "🕘 Open 24 Hours",
    "zh-TW": "🕘 24 小時營業",
    ko: "🕘 24시간 영업"
  },

  shop_hours_range: {
    ja: "🕘 営業時間 {START}〜{END}",
    en: "🕘 Hours: {START}–{END}",
    "zh-TW": "🕘 營業時間 {START}〜{END}",
    ko: "🕘 영업시간 {START}〜{END}"
  },

  // STEP 40-A｜常設店舗広告の営業時間(閉店が翌日)・定休日(TOPの店舗詳細)。
  shop_hours_range_overnight: {
    ja: "🕘 営業時間 {START}〜翌{END}",
    en: "🕘 Hours: {START}–{END} (next day)",
    "zh-TW": "🕘 營業時間 {START}〜隔天 {END}",
    ko: "🕘 영업시간 {START}〜다음 날 {END}"
  },

  shop_closed_days: {
    ja: "🗓 定休日 {DAYS}",
    en: "🗓 Closed: {DAYS}",
    "zh-TW": "🗓 公休日 {DAYS}",
    ko: "🗓 정기 휴무일 {DAYS}"
  },

  shop_closed_days_separator: {
    ja: "・",
    en: ", ",
    "zh-TW": "、",
    ko: "・"
  },

  shop_closed_days_with_irregular: {
    ja: "{DAYS}（不定休あり）",
    en: "{DAYS} (also irregular holidays)",
    "zh-TW": "{DAYS}（另有不定期公休）",
    ko: "{DAYS}(비정기 휴무 있음)"
  },

  shop_closed_irregular: {
    ja: "不定休",
    en: "Irregular holidays",
    "zh-TW": "不定期公休",
    ko: "비정기 휴무"
  },

  shop_closed_day_mon: { ja: "月", en: "Mon", "zh-TW": "週一", ko: "월" },
  shop_closed_day_tue: { ja: "火", en: "Tue", "zh-TW": "週二", ko: "화" },
  shop_closed_day_wed: { ja: "水", en: "Wed", "zh-TW": "週三", ko: "수" },
  shop_closed_day_thu: { ja: "木", en: "Thu", "zh-TW": "週四", ko: "목" },
  shop_closed_day_fri: { ja: "金", en: "Fri", "zh-TW": "週五", ko: "금" },
  shop_closed_day_sat: { ja: "土", en: "Sat", "zh-TW": "週六", ko: "토" },
  shop_closed_day_sun: { ja: "日", en: "Sun", "zh-TW": "週日", ko: "일" },

  shop_walking_distance_unknown: {
    ja: "距離を確認",
    en: "Check Distance",
    "zh-TW": "查看距離",
    ko: "거리 확인"
  },

  // 距離が分からない時(現在地が未取得)の表示。ボタンの文言(現在地を取得する)を
  // 流用すると押せるものに見えるため、状態を表す言葉にする(2026-11-15 運営決定)。
  shop_distance_unknown: {
    ja: "現在地未取得",
    en: "Location not set",
    "zh-TW": "尚未取得目前位置",
    ko: "현재 위치 미확인"
  },

  // 店舗カードの写真に重ねるタグ(見せ方だけ・2026-11-17 代表提案)。
  // 距離は formatDistance() の結果(例: 1.2km / 850m)を {distance} に入れる。
  shop_photo_tag_distance: {
    ja: "あと{distance}",
    en: "{distance} away",
    "zh-TW": "距離 {distance}",
    ko: "{distance} 남음"
  },

  shop_walking_car_recommended: {
    ja: "車での移動推奨",
    en: "Drive Recommended",
    "zh-TW": "建議開車前往",
    ko: "자동차 이동 권장"
  },

  shop_walking_minutes: {
    ja: "徒歩 約{N}分",
    en: "About {N} min walk",
    "zh-TW": "步行約 {N} 分鐘",
    ko: "도보 약 {N}분"
  },

  shop_payment_card: {
    ja: "💳 カードOK",
    en: "💳 Card OK",
    "zh-TW": "💳 可刷卡",
    ko: "💳 카드 OK"
  },

  shop_payment_qr: {
    ja: "📱 QR決済OK",
    en: "📱 QR Pay OK",
    "zh-TW": "📱 可用 QR 付款",
    ko: "📱 QR 결제 OK"
  },

  shop_payment_cash_only: {
    ja: "💴 現金のみ",
    en: "💴 Cash Only",
    "zh-TW": "💴 僅收現金",
    ko: "💴 현금만"
  },

  shop_takeout_ok: {
    ja: "🥡 テイクアウトOK",
    en: "🥡 Takeout OK",
    "zh-TW": "🥡 可外帶",
    ko: "🥡 테이크아웃 OK"
  },
  // 2026-11-07 C案｜日本語以外の表示で、店舗の住所(日本語のまま)の前に添える案内。
  // 日本語の表示では出さない(app.js getShopAddressHtml)。
  shop_address_in_japanese_label: {
    ja: "住所（日本語）",
    en: "Address (in Japanese)",
    "zh-TW": "地址（日文）",
    ko: "주소(일본어)"
  },

  shop_admin_badge: {
    ja: "🌺 マチナウ運営より",
    en: "🌺 From Machinau",
    "zh-TW": "🌺 來自 Machinau 營運團隊",
    ko: "🌺 Machinau 운영팀에서"
  },

  shop_user_post_badge: {
    ja: "マチナウユーザーからの情報",
    en: "Shared by a Machinau user",
    "zh-TW": "Machinau 使用者提供的資訊",
    ko: "Machinau 사용자의 정보"
  },

  shop_verified_badge: {
    ja: "🏪 お店から",
    en: "🏪 From the shop",
    "zh-TW": "🏪 來自店家",
    ko: "🏪 가게에서"
  },


  // Phase 2D STEP 4A｜店主が管理する正式店舗のカードのバッジ。
  shop_store_managed_badge: {
    ja: "店舗が管理",
    en: "Managed by the business",
    "zh-TW": "由店家管理",
    ko: "가게가 관리"
  },

  // 一覧の差別化(2026-11-15 代表決定)｜専用ページ(/shop/…)が公開されている
  // お店だけに付ける印。一覧に出る正式店舗は公開条件(有料プラン有効を含む)を
  // 満たした店だけなので、正式店舗のカードには常に出してよい。
  shop_store_page_badge: {
    ja: "専用ページあり",
    en: "Store page",
    "zh-TW": "有專屬頁面",
    ko: "전용 페이지 있음"
  },

  report_toggle_button: {
    ja: "🚩 気になる情報を報告",
    en: "🚩 Report this info",
    "zh-TW": "🚩 檢舉這則資訊",
    ko: "🚩 신경 쓰이는 정보 신고"
  },

  report_reason_old_or_wrong: {
    ja: "情報が古い/間違っている",
    en: "Outdated or incorrect",
    "zh-TW": "資訊過時/不正確",
    ko: "정보가 오래됨/잘못됨"
  },

  report_reason_inappropriate: {
    ja: "不適切な内容",
    en: "Inappropriate content",
    "zh-TW": "不當內容",
    ko: "부적절한 내용"
  },

  report_reason_spam: {
    ja: "スパム・広告",
    en: "Spam or advertising",
    "zh-TW": "垃圾訊息・廣告",
    ko: "스팸·광고"
  },

  report_reason_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },

  report_sending_message: {
    ja: "送信しています…",
    en: "Sending…",
    "zh-TW": "傳送中…",
    ko: "전송하는 중…"
  },

  report_submitted_message: {
    ja: "報告を受け付けました。ご協力ありがとうございます。",
    en: "Thanks — your report has been received.",
    "zh-TW": "已收到您的檢舉。感謝您的協助。",
    ko: "신고를 접수했습니다. 협조해 주셔서 감사합니다."
  },

  report_error_message: {
    ja: "報告を送信できませんでした。時間をおいてもう一度お試しください。",
    en: "Couldn't send the report. Please try again later.",
    "zh-TW": "無法傳送檢舉。請稍後再試一次。",
    ko: "신고를 전송하지 못했습니다. 잠시 후 다시 시도해 주세요."
  },

  report_already_submitted_message: {
    ja: "この情報はすでに報告済みです。",
    en: "You've already reported this.",
    "zh-TW": "這則資訊已被檢舉過了。",
    ko: "이 정보는 이미 신고되었습니다."
  },

  shop_detail_button: {
    ja: "今の情報を見る",
    en: "View Details",
    "zh-TW": "查看目前資訊",
    ko: "지금 정보 보기"
  },

  shop_map_button: {
    ja: "📍 地図",
    en: "📍 Map",
    "zh-TW": "📍 地圖",
    ko: "📍 지도"
  },

  shop_source_link_button: {
    ja: "🔗 情報元を見る",
    en: "🔗 View Source",
    "zh-TW": "🔗 查看資訊來源",
    ko: "🔗 정보 출처 보기"
  },

  shop_favorite_aria_label: {
    ja: "保存箱に保存",
    en: "Save to Saved Box",
    "zh-TW": "儲存至收藏箱",
    ko: "저장함에 저장"
  },

  shop_load_error: {
    ja: "掲載情報を読み込めませんでした。<br>少し時間を置いて、もう一度ページを更新してください。",
    en: "Couldn't load listings.<br>Please wait a moment and refresh the page.",
    "zh-TW": "無法載入刊登資訊。<br>請稍等一下，再重新整理頁面。",
    ko: "게시 정보를 불러오지 못했습니다.<br>잠시 기다렸다가 페이지를 다시 새로고침해 주세요."
  },

  suggestion_safety: {
    ja: "現在、移動や安全に関する情報があります。\n出発前に最新情報を確認してください。\n『{TITLE}』",
    en: "There's important travel or safety information right now.\nPlease check the latest details before heading out.\n\"{TITLE}\"",
    "zh-TW": "目前有關於交通與安全的資訊。\n出發前請確認最新資訊。\n『{TITLE}』",
    ko: "현재 이동이나 안전에 관한 정보가 있습니다.\n출발 전에 최신 정보를 확인해 주세요.\n『{TITLE}』"
  },

  suggestion_rain: {
    ja: "☔ 今は雨です。\n近くで『{TITLE}』があります。\n雨宿りも兼ねて、少し寄り道しませんか？",
    en: "☔ It's raining right now.\n\"{TITLE}\" is nearby.\nWhy not stop by while you wait out the rain?",
    "zh-TW": "☔ 現在正在下雨。\n附近有『{TITLE}』。\n何不順便繞過去躲雨呢？",
    ko: "☔ 지금은 비가 오고 있습니다.\n근처에 『{TITLE}』가 있습니다.\n비를 피할 겸 잠시 들러 보시겠어요?"
  },

  suggestion_hot: {
    ja: "🥵 暑さが厳しくなっています。\n無理のない移動をしながら『{TITLE}』をチェックしてみませんか？",
    en: "🥵 It's getting really hot out there.\nWhy not check out \"{TITLE}\" while taking it easy?",
    "zh-TW": "🥵 天氣越來越熱了。\n何不輕鬆移動，順便看看『{TITLE}』呢？",
    ko: "🥵 더위가 심해지고 있습니다.\n무리하지 않고 이동하면서 『{TITLE}』를 확인해 보시겠어요?"
  },

  suggestion_sunny: {
    ja: "☀️ 今は天気が良さそうです。\n『{TITLE}』をチェックしてみませんか？",
    en: "☀️ The weather looks great right now.\nWhy not check out \"{TITLE}\"?",
    "zh-TW": "☀️ 現在天氣看起來不錯。\n何不看看『{TITLE}』呢？",
    ko: "☀️ 지금은 날씨가 좋아 보입니다.\n『{TITLE}』를 확인해 보시겠어요?"
  },

  suggestion_general: {
    ja: "📍 今いるエリアで『{TITLE}』の情報があります。\n少しチェックしてみませんか？",
    en: "📍 There's info about \"{TITLE}\" in your current area.\nWhy not take a look?",
    "zh-TW": "📍 您目前所在的地區有『{TITLE}』的資訊。\n何不看一下呢？",
    ko: "📍 지금 있는 지역에 『{TITLE}』 정보가 있습니다.\n잠시 확인해 보시겠어요?"
  },

  unified_info_label_emergency: {
    ja: "🚨 緊急",
    en: "🚨 Urgent",
    "zh-TW": "🚨 緊急",
    ko: "🚨 긴급"
  },

  unified_info_label_transport: {
    ja: "🚧 交通",
    en: "🚧 Transport",
    "zh-TW": "🚧 交通",
    ko: "🚧 교통"
  },

  unified_info_label_event: {
    ja: "🎵 イベント",
    en: "🎵 Event",
    "zh-TW": "🎵 活動",
    ko: "🎵 이벤트"
  },

  unified_info_label_sightseeing: {
    ja: "🏝️ 観光・体験",
    en: "🏝️ Sightseeing",
    "zh-TW": "🏝️ 觀光・體驗",
    ko: "🏝️ 관광·체험"
  },

  unified_info_label_notice: {
    ja: "📢 お知らせ",
    en: "📢 Notice",
    "zh-TW": "📢 公告",
    ko: "📢 공지"
  },

  region_recommendation_link_button: {
    ja: "🔗 くわしく見る",
    en: "🔗 Learn More",
    "zh-TW": "🔗 查看詳情",
    ko: "🔗 자세히 보기"
  },

  region_recommendation_read_more_button: {
    ja: "続きを読む",
    en: "Read More",
    "zh-TW": "繼續閱讀",
    ko: "계속 읽기"
  },

  // 多言語化 最終Phase(マチナウ読み物)｜TOPの読み物カードのリンク文言。
  column_entry_read_more_link: {
    ja: "読む →",
    en: "Read →",
    "zh-TW": "閱讀 →",
    ko: "읽기 →"
  },

  region_recommendation_collapse_button: {
    ja: "閉じる",
    en: "Close",
    "zh-TW": "關閉",
    ko: "닫기"
  },

  region_recommendation_empty_manual: {
    ja: "この地域のおすすめは準備中です。",
    en: "Recommendations for this area are coming soon.",
    "zh-TW": "本地區的推薦正在準備中。",
    ko: "이 지역 추천은 준비 중입니다."
  },

  region_recommendation_heading_dynamic: {
    ja: "{AREA}のおすすめ",
    en: "Recommendations in {AREA}",
    "zh-TW": "{AREA}的推薦",
    ko: "{AREA} 추천"
  },

  community_board_heading_dynamic: {
    ja: "{AREA}の掲示板",
    en: "{AREA} Community Board",
    "zh-TW": "{AREA} 的留言板",
    ko: "{AREA}의 게시판"
  },

  // 掲示板の専用画面(board.html)への導線(モカ案作り変え第2弾 2026-11-15)。
  community_board_more_link: {
    ja: "掲示板の投稿をもっと見る",
    en: "See more board posts",
    "zh-TW": "查看更多留言板貼文",
    ko: "게시판 게시물 더 보기"
  },

  board_page_doc_title: {
    ja: "街の掲示板｜マチナウ",
    en: "Community Board | Machinau",
    "zh-TW": "城市留言板｜Machinau",
    ko: "거리의 게시판｜Machinau"
  },

  board_page_label: {
    ja: "街の掲示板",
    en: "Community Board",
    "zh-TW": "城市留言板",
    ko: "거리의 게시판"
  },

  board_page_lead: {
    ja: "この街を訪れる人へ、地元のひとことを残す場所です。",
    en: "A place where locals leave a few words for people visiting this town.",
    "zh-TW": "這是當地人為造訪這座城市的人留下一句話的地方。",
    ko: "이 도시를 방문하는 분께 지역 주민이 한마디 남기는 곳입니다."
  },

  board_page_loading: {
    ja: "読み込み中…",
    en: "Loading…",
    "zh-TW": "載入中…",
    ko: "불러오는 중…"
  },

  board_page_no_area: {
    ja: "街が選ばれていません。都道府県と市区町村を選んでください。",
    en: "No town is selected yet. Please choose a prefecture and a city, ward, town or village.",
    "zh-TW": "尚未選擇地區。請選擇都道府縣與市區町村。",
    ko: "도시가 선택되지 않았습니다. 도도부현과 시·구·정·촌을 선택해 주세요."
  },

  // 街の掲示板 停止防止｜掲示板を取得できなかった時(投稿0件とは別の表示)。
  community_board_load_error: {
    ja: "掲示板を読み込めませんでした。時間をおいて、もう一度お試しください。",
    en: "We couldn't load this community board. Please try again later.",
    "zh-TW": "無法載入留言板。請稍後再試一次。",
    ko: "게시판을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."
  },

  community_board_empty: {
    ja: "この街の掲示板は、まだ投稿がありません。",
    en: "There are no posts on this community board yet.",
    "zh-TW": "這個地區的留言板還沒有貼文。",
    ko: "이 도시 게시판에는 아직 게시물이 없습니다."
  },

  community_board_select_area_guide: {
    ja: "街を選ぶと、その街の掲示板がここに表示されます。",
    en: "Choose a town and its community board will appear here.",
    "zh-TW": "選擇地區後，該地區的留言板會顯示在這裡。",
    ko: "거리를 선택하면 그 거리의 게시판이 여기에 표시됩니다."
  },

  community_board_watch_video: {
    ja: "🎥 動画を見る",
    en: "🎥 Watch video",
    "zh-TW": "🎥 觀看影片",
    ko: "🎥 동영상 보기"
  },

  street_discovery_heading: {
    ja: "街の発見",
    en: "Spotted Nearby",
    "zh-TW": "街頭發現",
    ko: "거리의 발견"
  },

  street_discovery_lead: {
    ja: "近くの人が見つけた、今の街の様子です。",
    en: "What people nearby have spotted around town right now.",
    "zh-TW": "這是附近的人所發現的，這座城市現在的模樣。",
    ko: "가까운 사람이 찾은 지금 거리의 모습입니다."
  },

  street_discovery_empty: {
    ja: "近くでは、まだ発見がありません。",
    en: "No discoveries nearby yet.",
    "zh-TW": "附近還沒有任何發現。",
    ko: "가까운 곳에는 아직 발견이 없습니다."
  },

  street_discovery_empty_region: {
    ja: "この街では、まだ発見がありません。",
    en: "No discoveries in this town yet.",
    "zh-TW": "這個地區還沒有任何發現。",
    ko: "이 거리에는 아직 발견이 없습니다."
  },

  empty_discovery_heading: {
    ja: "この街の最初の発見者になろう！",
    en: "Be the first to discover this town!",
    "zh-TW": "成為這座城市的第一位發現者！",
    ko: "이 거리의 첫 발견자가 되어 보세요!"
  },

  empty_discovery_text: {
    ja: "まだ投稿がありません。あなたの「今」が、誰かのいい旅になります。",
    en: "No posts yet. Your “now” could make someone's trip better.",
    "zh-TW": "還沒有貼文。你的「現在」能讓別人的旅程更美好。",
    ko: "아직 게시물이 없습니다. 당신의 '지금'이 누군가의 좋은 여행이 됩니다."
  },

  empty_discovery_button: {
    ja: "今を投稿する",
    en: "Post the now",
    "zh-TW": "分享現在",
    ko: "지금을 게시하기"
  },

  street_discovery_area_note_prefix: {
    ja: "選んだ街「",
    en: "Discoveries in ",
    "zh-TW": "您選擇的地區「",
    ko: "선택한 거리 「"
  },

  street_discovery_area_note_suffix: {
    ja: "」の発見です。",
    en: " (the town you picked).",
    "zh-TW": "」的發現。",
    ko: "」의 발견입니다."
  },

  community_board_post_link: {
    ja: "今いる街について投稿する",
    en: "Post about the city you're in now",
    "zh-TW": "發布關於目前所在城市的貼文",
    ko: "지금 있는 거리에 대해 게시하기"
  },

  community_board_post_link_remote: {
    ja: "{AREA}について投稿する",
    en: "Post about {AREA}",
    "zh-TW": "發布關於 {AREA} 的貼文",
    ko: "{AREA}에 대해 게시하기"
  },

  area_search_coverage_note: {
    ja: "いま情報が集まっているのは沖縄県です。他の都道府県は、これから広げていきます。",
    en: "Listings are currently available in Okinawa only. Other prefectures will be added over time.",
    "zh-TW": "目前有資訊的地區是沖繩縣。其他都道府縣今後將陸續增加。",
    ko: "지금 정보가 모이고 있는 곳은 오키나와현입니다. 다른 도도부현은 앞으로 넓혀 가겠습니다."
  },

  community_board_prefecture_label: {
    ja: "都道府県",
    en: "Prefecture",
    "zh-TW": "都道府縣",
    ko: "도도부현"
  },

  community_board_prefecture_placeholder: {
    ja: "選択してください",
    en: "Please select",
    "zh-TW": "請選擇",
    ko: "선택해 주세요"
  },

  community_board_area_name_label: {
    ja: "市区町村",
    en: "City / Ward / Town / Village",
    "zh-TW": "市區町村",
    ko: "시구정촌"
  },

  community_board_area_name_placeholder: {
    ja: "例：渋谷区",
    en: "e.g. Shibuya-ku",
    "zh-TW": "例：澀谷區",
    ko: "예: 시부야구"
  },

  community_board_area_name_select_placeholder_before: {
    ja: "先に都道府県を選択してください",
    en: "Please select a prefecture first",
    "zh-TW": "請先選擇都道府縣",
    ko: "먼저 도도부현을 선택해 주세요"
  },

  community_board_area_name_select_placeholder_after: {
    ja: "選択してください",
    en: "Please select",
    "zh-TW": "請選擇",
    ko: "선택해 주세요"
  },

  community_board_area_search_button: {
    ja: "この街を見る",
    en: "View this city",
    "zh-TW": "查看這個地區",
    ko: "이 거리 보기"
  },

  community_board_area_search_error: {
    ja: "街を確認できませんでした。都道府県と市区町村名を確認してください。",
    en: "We couldn't confirm this city. Please check the prefecture and city/ward/town/village name.",
    "zh-TW": "無法確認該城市。請確認都道府縣與市區町村名稱。",
    ko: "거리를 확인할 수 없었습니다. 도도부현과 시구정촌명을 확인해 주세요."
  },

  slider_prev_button: {
    ja: "前の写真",
    en: "Previous photo",
    "zh-TW": "上一張照片",
    ko: "이전 사진"
  },

  slider_next_button: {
    ja: "次の写真",
    en: "Next photo",
    "zh-TW": "下一張照片",
    ko: "다음 사진"
  },

  slider_dot_button: {
    ja: "写真{N}を表示",
    en: "Show photo {N}",
    "zh-TW": "顯示照片 {N}",
    ko: "사진 {N} 표시"
  },

  shop_image_alt: {
    ja: "{SHOP_NAME}の掲載写真",
    en: "Photo of {SHOP_NAME}",
    "zh-TW": "{SHOP_NAME} 的刊登照片",
    ko: "{SHOP_NAME}의 게재 사진"
  },

  modal_slider_image_alt: {
    ja: "店舗の掲載写真",
    en: "Shop photo",
    "zh-TW": "店家的刊登照片",
    ko: "가게 게재 사진"
  },

  location_permission_toggle_close: {
    ja: "閉じる",
    en: "Close",
    "zh-TW": "關閉",
    ko: "닫기"
  },

  toilet_default_name: {
    ja: "トイレ",
    en: "Restroom",
    "zh-TW": "廁所",
    ko: "화장실"
  },

  toilet_found_count: {
    ja: "近くのトイレ {N}件が見つかりました。",
    en: "Found {N} restrooms nearby.",
    "zh-TW": "附近找到 {N} 間廁所。",
    ko: "가까운 화장실 {N}곳을 찾았습니다."
  },

  toilet_not_found: {
    ja: "半径1km以内にトイレ情報が見つかりませんでした。",
    en: "No restrooms found within 1km.",
    "zh-TW": "半徑 1km 內找不到廁所資訊。",
    ko: "반경 1km 이내에서 화장실 정보를 찾을 수 없었습니다."
  },

  toilet_precondition_location: {
    ja: "先に現在地を取得してください。",
    en: "Please get your location first.",
    "zh-TW": "請先取得目前位置。",
    ko: "먼저 현재 위치를 가져와 주세요."
  },

  toilet_searching: {
    ja: "近くのトイレを検索しています…",
    en: "Searching for nearby restrooms…",
    "zh-TW": "正在搜尋附近的廁所…",
    ko: "가까운 화장실을 검색하고 있습니다…"
  },

  toilet_search_error: {
    ja: "トイレ情報の取得に失敗しました。しばらくしてから再度お試しください。",
    en: "Couldn't find restroom info. Please try again later.",
    "zh-TW": "無法取得廁所資訊。請稍後再試一次。",
    ko: "화장실 정보를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요."
  },

  toilet_open_in_google_maps: {
    ja: "Google Mapsで開く",
    en: "Open in Google Maps",
    "zh-TW": "在 Google Maps 中開啟",
    ko: "Google Maps에서 열기"
  },

  toilet_distance_from_current_location_prefix: {
    ja: "現在地から ",
    en: "From your location, ",
    "zh-TW": "距離目前位置 ",
    ko: "현재 위치에서 "
  },

  weather_condition_sunny: {
    ja: "晴れ",
    en: "Sunny",
    "zh-TW": "晴天",
    ko: "맑음"
  },

  weather_condition_cloudy: {
    ja: "くもり",
    en: "Cloudy",
    "zh-TW": "多雲",
    ko: "흐림"
  },

  weather_condition_rainy: {
    ja: "雨",
    en: "Rainy",
    "zh-TW": "雨",
    ko: "비"
  },

  weather_condition_stormy: {
    ja: "雷雨",
    en: "Stormy",
    "zh-TW": "雷雨",
    ko: "뇌우"
  },

  weather_condition_foggy: {
    ja: "霧",
    en: "Foggy",
    "zh-TW": "霧",
    ko: "안개"
  },

  weather_condition_fair: {
    ja: "変わりやすい天気",
    en: "Fair",
    "zh-TW": "天氣多變",
    ko: "변하기 쉬운 날씨"
  },

  shop_empty_category_notice: {
    ja: "現在、このカテゴリーに掲載中の情報はありません。",
    en: "No listings in this category right now.",
    "zh-TW": "目前這個分類沒有刊登中的資訊。",
    ko: "현재 이 카테고리에 게재 중인 정보가 없습니다."
  },

  flash_banner_breaking_prefix: {
    ja: "🚨 速報：",
    en: "🚨 Breaking: ",
    "zh-TW": "🚨 速報：",
    ko: "🚨 속보: "
  },

  modal_website_button: {
    ja: "🔗 お店のページを見る",
    en: "🔗 View shop page",
    "zh-TW": "🔗 查看店家頁面",
    ko: "🔗 가게 페이지 보기"
  },

  // 運営投稿(sourceLabelあり)のwebsiteUrl＝運営が参照した情報元ページ。
  modal_source_page_button: {
    ja: "🔗 情報元ページを見る",
    en: "🔗 View source page",
    "zh-TW": "🔗 查看資訊來源頁面",
    ko: "🔗 정보 출처 페이지 보기"
  },

  firebase_not_ready_error: {
    ja: "Firebaseの準備が完了しませんでした。",
    en: "Firebase failed to initialize in time.",
    "zh-TW": "Firebase 的準備未完成。",
    ko: "Firebase 준비가 완료되지 않았습니다."
  },

  shop_name_fallback: {
    ja: "店舗名未登録",
    en: "Shop name unavailable",
    "zh-TW": "尚未登記店家名稱",
    ko: "가게 이름 미등록"
  },

  shop_title_fallback: {
    ja: "今だけの情報",
    en: "Limited-time info",
    "zh-TW": "今日限定資訊",
    ko: "지금만의 정보"
  },

  shop_content_fallback: {
    ja: "詳しい情報は店舗へご確認ください。",
    en: "Please check with the shop for details.",
    "zh-TW": "詳細資訊請向店家確認。",
    ko: "자세한 정보는 가게에 확인해 주세요."
  },

  shop_time_message_fallback: {
    ja: "⚡ マチナウ掲載中",
    en: "⚡ Listed on Machinau",
    "zh-TW": "⚡ Machinau 刊登中",
    ko: "⚡ Machinau 게재 중"
  },

  current_location_marker_title: {
    ja: "現在地",
    en: "Current location",
    "zh-TW": "目前位置",
    ko: "현재 위치"
  },

  // 街の今スレッド Phase 1C-2｜TOP一覧＋詳細モーダル(見るだけ)。
  // 文言は仮(代表が実機確認後に最終判断)。投稿本文・返信本文は翻訳しない。
  town_now_heading: {
    ja: "街の今スレッド",
    en: "Town Now Threads",
    "zh-TW": "城市現況討論串",
    ko: "거리의 지금 스레드"
  },

  town_now_description: {
    ja: "近くにいる人たちの、今日の会話です。",
    en: "Today's conversations from people nearby.",
    "zh-TW": "附近的人今天的對話。",
    ko: "가까이 있는 사람들의 오늘 대화입니다."
  },

  town_now_empty: {
    ja: "近くでは、まだ今日の会話がありません。",
    en: "No conversations nearby yet today.",
    "zh-TW": "附近今天還沒有任何對話。",
    ko: "가까운 곳에는 아직 오늘의 대화가 없습니다."
  },

  town_now_open_button: {
    ja: "会話を見る",
    en: "View conversation",
    "zh-TW": "查看對話",
    ko: "대화 보기"
  },

  town_now_modal_loading: {
    ja: "読み込み中…",
    en: "Loading…",
    "zh-TW": "載入中…",
    ko: "불러오는 중…"
  },

  town_now_thread_ended: {
    ja: "この会話は公開を終了しました。",
    en: "This conversation is no longer available.",
    "zh-TW": "這個對話已結束公開。",
    ko: "이 대화는 공개가 종료되었습니다."
  },

  town_now_load_error: {
    ja: "会話を読み込めませんでした。時間をおいて、もう一度お試しください。",
    en: "Couldn't load this conversation. Please try again later.",
    "zh-TW": "無法載入對話。請稍後再試一次。",
    ko: "대화를 불러올 수 없었습니다. 시간을 두고 다시 시도해 주세요."
  },

  town_now_replies_heading: {
    ja: "返信",
    en: "Replies",
    "zh-TW": "回覆",
    ko: "답글"
  },

  town_now_replies_empty: {
    ja: "まだ返信はありません。",
    en: "No replies yet.",
    "zh-TW": "還沒有回覆。",
    ko: "아직 답글이 없습니다."
  },

  // 街の今スレッド Phase 1C-3｜投稿導線・返信。文言は仮(代表が実機確認後に判断)。
  town_now_new_thread_link: {
    ja: "新しいスレッドを立てる",
    en: "Start a new thread",
    "zh-TW": "建立新的討論串",
    ko: "새 스레드 만들기"
  },

  town_now_reply_placeholder: {
    ja: "返信を書く",
    en: "Write a reply",
    "zh-TW": "寫下回覆",
    ko: "답글 쓰기"
  },

  town_now_reply_button: {
    ja: "返信する",
    en: "Reply",
    "zh-TW": "回覆",
    ko: "답글 달기"
  },

  town_now_reply_sending: {
    ja: "送信しています…",
    en: "Sending…",
    "zh-TW": "傳送中…",
    ko: "보내는 중…"
  },

  town_now_reply_pending: {
    ja: "返信を受け付けました。確認後に公開されます。",
    en: "Reply received. It will appear after review.",
    "zh-TW": "已收到您的回覆。確認後將會公開。",
    ko: "답글을 받았습니다. 확인 후 공개됩니다."
  },

  town_now_reply_error: {
    ja: "返信できませんでした。時間をおいて、もう一度お試しください。",
    en: "Couldn't send your reply. Please try again later.",
    "zh-TW": "無法傳送回覆。請稍後再試一次。",
    ko: "답글을 달 수 없었습니다. 시간을 두고 다시 시도해 주세요."
  },

  town_now_reply_rate_limited: {
    ja: "短時間に続けて返信されています。少し待ってから、もう一度お試しください。",
    en: "You're replying too quickly. Please wait a moment and try again.",
    "zh-TW": "您在短時間內連續回覆。請稍等一下再試一次。",
    ko: "짧은 시간에 연속으로 답글을 달고 있습니다. 조금 기다린 후 다시 시도해 주세요."
  },

  town_now_reply_invalid: {
    ja: "返信内容を確認してください。",
    en: "Please check your reply.",
    "zh-TW": "請確認回覆內容。",
    ko: "답글 내용을 확인해 주세요."
  },

  // 正式店舗参加基盤 Phase 1｜店舗・施設アカウント画面(store-account.html)の固定UI文言。
  // 認証エラー等はFirebaseのエラーcodeから画面側でこのキーへ対応付ける(内部データには保存しない)。

  store_account_doc_title: {
    ja: "店舗・施設アカウント｜マチナウ",
    en: "Business Account | Machinau",
    "zh-TW": "店家・設施帳號｜Machinau",
    ko: "가게·시설 계정｜Machinau"
  },

  store_account_page_label: {
    ja: "マチナウ 店舗・施設アカウント",
    en: "Machinau Business Account",
    "zh-TW": "Machinau 店家・設施帳號",
    ko: "Machinau 가게·시설 계정"
  },

  store_account_intro: {
    ja: "お店・施設・イベント主催者の方のためのアカウントです。",
    en: "An account for shops, facilities and event organizers.",
    "zh-TW": "這是供店家、設施與活動主辦單位使用的帳號。",
    ko: "가게·시설·이벤트 주최자를 위한 계정입니다."
  },

  store_account_phase_note: {
    ja: "このアカウントで、お店・施設の登録や引き継ぎ、基本情報の編集・公開、今だけ投稿（有料店舗カードの機能）ができます。",
    en: "With this account, you can register or take over a shop or facility, edit and publish its basic information, and make Just for Now posts (a paid store card feature).",
    "zh-TW": "使用這個帳號，您可以註冊或接手店家・設施、編輯與公開基本資訊，以及發布今日限定貼文（付費店家卡功能）。",
    ko: "이 계정으로 가게·시설 등록과 인수, 기본 정보 편집·공개, 지금만 게시물(유료 가게 카드 기능)을 할 수 있습니다."
  },

  store_account_title_login: {
    ja: "ログイン",
    en: "Log in",
    "zh-TW": "登入",
    ko: "로그인"
  },

  store_account_title_signup: {
    ja: "新規アカウント登録",
    en: "Create an account",
    "zh-TW": "註冊新帳號",
    ko: "새 계정 등록"
  },

  store_account_title_reset: {
    ja: "パスワード再設定",
    en: "Reset your password",
    "zh-TW": "重設密碼",
    ko: "비밀번호 재설정"
  },

  store_account_title_account: {
    ja: "アカウント",
    en: "Your account",
    "zh-TW": "帳號",
    ko: "계정"
  },

  store_account_email_label: {
    ja: "メールアドレス",
    en: "Email address",
    "zh-TW": "電子郵件地址",
    ko: "이메일 주소"
  },

  store_account_password_label: {
    ja: "パスワード",
    en: "Password",
    "zh-TW": "密碼",
    ko: "비밀번호"
  },

  store_account_password_confirm_label: {
    ja: "パスワード（確認）",
    en: "Confirm password",
    "zh-TW": "確認密碼",
    ko: "비밀번호(확인)"
  },

  store_account_password_hint: {
    ja: "8文字以上で入力してください。",
    en: "Use at least 8 characters.",
    "zh-TW": "請輸入至少 8 個字元。",
    ko: "8자 이상으로 입력해 주세요."
  },

  store_account_show_password: {
    ja: "パスワードを表示する",
    en: "Show password",
    "zh-TW": "顯示密碼",
    ko: "비밀번호 표시하기"
  },

  store_account_agree_prefix: {
    ja: "",
    en: "I agree to the ",
    "zh-TW": "",
    ko: ""
  },

  store_account_agree_terms_link: {
    ja: "利用規約",
    en: "Terms of Use",
    "zh-TW": "使用條款",
    ko: "이용약관"
  },

  store_account_agree_and: {
    ja: "と",
    en: " and the ",
    "zh-TW": "與",
    ko: "과 "
  },

  store_account_agree_privacy_link: {
    ja: "プライバシーポリシー",
    en: "Privacy Policy",
    "zh-TW": "隱私權政策",
    ko: "개인정보 처리방침"
  },

  store_account_agree_suffix: {
    ja: "に同意します",
    en: "",
    "zh-TW": "，我同意。",
    ko: "에 동의합니다"
  },

  store_account_legal_ja_only: {
    ja: "",
    en: "(The Terms of Use and Privacy Policy are available in Japanese only.)",
    "zh-TW": "（使用條款與隱私權政策僅提供日文版。）",
    ko: "(이용약관과 개인정보 처리방침은 일본어로만 제공됩니다.)"
  },

  store_account_signup_button: {
    ja: "アカウントを作成する",
    en: "Create account",
    "zh-TW": "建立帳號",
    ko: "계정 만들기"
  },

  store_account_login_button: {
    ja: "ログインする",
    en: "Log in",
    "zh-TW": "登入",
    ko: "로그인하기"
  },

  store_account_reset_button: {
    ja: "再設定メールを送る",
    en: "Send reset email",
    "zh-TW": "寄送重設郵件",
    ko: "재설정 메일 보내기"
  },

  store_account_reset_intro: {
    ja: "登録したメールアドレスを入力してください。パスワードを再設定するためのメールをお送りします。",
    en: "Enter the email address you registered with. We will send you an email to reset your password.",
    "zh-TW": "請輸入您註冊的電子郵件地址。我們會寄送一封讓您重設密碼的郵件。",
    ko: "등록한 이메일 주소를 입력해 주세요. 비밀번호를 재설정하기 위한 메일을 보내 드립니다."
  },

  store_account_to_signup: {
    ja: "はじめての方：新規アカウント登録",
    en: "New here? Create an account",
    "zh-TW": "第一次使用：註冊新帳號",
    ko: "처음이신 분: 새 계정 등록"
  },

  store_account_to_login: {
    ja: "登録済みの方：ログイン",
    en: "Already have an account? Log in",
    "zh-TW": "已註冊：登入",
    ko: "등록하신 분: 로그인"
  },

  store_account_forgot: {
    ja: "パスワードを忘れた方",
    en: "Forgot your password?",
    "zh-TW": "忘記密碼了嗎",
    ko: "비밀번호를 잊으신 분"
  },

  store_account_back_to_login: {
    ja: "ログイン画面へ戻る",
    en: "Back to log in",
    "zh-TW": "返回登入畫面",
    ko: "로그인 화면으로 돌아가기"
  },

  store_account_logout_button: {
    ja: "ログアウトする",
    en: "Log out",
    "zh-TW": "登出",
    ko: "로그아웃하기"
  },

  store_account_status_logged_in: {
    ja: "ログインしています",
    en: "You are logged in",
    "zh-TW": "已登入",
    ko: "로그인 중입니다"
  },

  store_account_status_email_label: {
    ja: "メールアドレス",
    en: "Email address",
    "zh-TW": "電子郵件地址",
    ko: "이메일 주소"
  },

  store_account_status_verify_label: {
    ja: "メール確認",
    en: "Email verification",
    "zh-TW": "電子郵件確認",
    ko: "이메일 확인"
  },

  store_account_status_verified: {
    ja: "確認済み",
    en: "Verified",
    "zh-TW": "已確認",
    ko: "확인 완료"
  },

  store_account_status_unverified: {
    ja: "未確認",
    en: "Not verified",
    "zh-TW": "未確認",
    ko: "미확인"
  },

  store_account_status_store_link_label: {
    ja: "店舗との紐付け",
    en: "Linked shop",
    "zh-TW": "與店家的綁定",
    ko: "가게와의 연결"
  },

  store_account_status_store_link_none: {
    ja: "まだありません",
    en: "None yet",
    "zh-TW": "尚無",
    ko: "아직 없습니다"
  },

  store_account_verify_sent: {
    ja: "確認メールを送りました。メール内のリンクを開いて、メールアドレスを確認してください。",
    en: "We have sent you a verification email. Open the link in the email to verify your email address.",
    "zh-TW": "已寄送確認郵件。請開啟郵件中的連結，確認您的電子郵件地址。",
    ko: "확인 메일을 보냈습니다. 메일 속 링크를 열어 이메일 주소를 확인해 주세요."
  },

  store_account_verify_needed: {
    ja: "メールアドレスの確認がまだ完了していません。確認が済むまで、店舗機能はご利用いただけません。",
    en: "Your email address has not been verified yet. Shop features will not be available until it is.",
    "zh-TW": "您的電子郵件地址尚未完成確認。在確認完成之前，無法使用店家功能。",
    ko: "이메일 주소 확인이 아직 완료되지 않았습니다. 확인이 끝날 때까지 가게 기능을 이용할 수 없습니다."
  },

  store_account_verify_spam_hint: {
    ja: "メールが見つからない場合は、迷惑メールフォルダもご確認ください。",
    en: "If you can't find the email, please check your spam folder.",
    "zh-TW": "如果找不到郵件，請也檢查垃圾郵件資料夾。",
    ko: "메일을 찾을 수 없는 경우 스팸 메일 폴더도 확인해 주세요."
  },

  store_account_resend_button: {
    ja: "確認メールを再送する",
    en: "Resend verification email",
    "zh-TW": "重新寄送確認郵件",
    ko: "확인 메일 다시 보내기"
  },

  store_account_resend_wait: {
    ja: "再送は少し時間をおいてからお試しください。",
    en: "Please wait a little before resending.",
    "zh-TW": "重新寄送請稍等一段時間後再試。",
    ko: "재전송은 조금 시간을 두고 시도해 주세요."
  },

  store_account_refresh_button: {
    ja: "確認が済んだら：状態を更新する",
    en: "Verified? Refresh status",
    "zh-TW": "確認完成後：更新狀態",
    ko: "확인이 끝났다면: 상태 업데이트하기"
  },

  store_account_still_unverified: {
    ja: "まだ確認が完了していません。メール内のリンクを開いてから、もう一度お試しください。",
    en: "Not verified yet. Open the link in the email, then try again.",
    "zh-TW": "確認尚未完成。請開啟郵件中的連結後，再試一次。",
    ko: "아직 확인이 완료되지 않았습니다. 메일 속 링크를 연 후 다시 시도해 주세요."
  },

  store_account_verified_now: {
    ja: "メールアドレスの確認が完了しました。",
    en: "Your email address has been verified.",
    "zh-TW": "電子郵件地址確認已完成。",
    ko: "이메일 주소 확인이 완료되었습니다."
  },

  store_account_reset_sent: {
    ja: "このメールアドレスが登録されている場合は、パスワード再設定のメールを送りました。メール内のリンクから新しいパスワードを設定してください。",
    en: "If this email address is registered, we have sent a password reset email. Use the link in the email to set a new password.",
    "zh-TW": "如果這個電子郵件地址已註冊，我們已寄送密碼重設郵件。請透過郵件中的連結設定新密碼。",
    ko: "이 이메일 주소가 등록되어 있는 경우 비밀번호 재설정 메일을 보냈습니다. 메일 속 링크에서 새 비밀번호를 설정해 주세요."
  },

  store_account_logged_out: {
    ja: "ログアウトしました。",
    en: "You have logged out.",
    "zh-TW": "已登出。",
    ko: "로그아웃했습니다."
  },

  store_account_processing: {
    ja: "処理中…",
    en: "Processing…",
    "zh-TW": "處理中…",
    ko: "처리 중…"
  },

  store_account_back_to_top: {
    ja: "← マチナウTOPへ",
    en: "← Back to Machinau",
    "zh-TW": "← 回到 Machinau 首頁",
    ko: "← Machinau TOP으로"
  },

  store_account_err_email_required: {
    ja: "メールアドレスを入力してください。",
    en: "Please enter your email address.",
    "zh-TW": "請輸入電子郵件地址。",
    ko: "이메일 주소를 입력해 주세요."
  },

  store_account_err_email_invalid: {
    ja: "メールアドレスの形式が正しくありません。",
    en: "Please enter a valid email address.",
    "zh-TW": "電子郵件地址格式不正確。",
    ko: "이메일 주소 형식이 올바르지 않습니다."
  },

  store_account_err_password_required: {
    ja: "パスワードを入力してください。",
    en: "Please enter your password.",
    "zh-TW": "請輸入密碼。",
    ko: "비밀번호를 입력해 주세요."
  },

  store_account_err_password_short: {
    ja: "パスワードは8文字以上にしてください。",
    en: "Your password must be at least 8 characters.",
    "zh-TW": "密碼必須至少 8 個字元。",
    ko: "비밀번호는 8자 이상으로 해 주세요."
  },

  store_account_err_password_long: {
    ja: "パスワードは128文字以内にしてください。",
    en: "Your password must be 128 characters or fewer.",
    "zh-TW": "密碼必須在 128 個字元以內。",
    ko: "비밀번호는 128자 이내로 해 주세요."
  },

  store_account_err_password_same_email: {
    ja: "メールアドレスと同じパスワードは使えません。",
    en: "Your password can't be the same as your email address.",
    "zh-TW": "密碼不能與電子郵件地址相同。",
    ko: "이메일 주소와 같은 비밀번호는 사용할 수 없습니다."
  },

  store_account_err_password_mismatch: {
    ja: "確認用のパスワードが一致しません。",
    en: "The passwords don't match.",
    "zh-TW": "確認用密碼不一致。",
    ko: "확인용 비밀번호가 일치하지 않습니다."
  },

  store_account_err_agree_required: {
    ja: "利用規約とプライバシーポリシーへの同意が必要です。",
    en: "Please agree to the Terms of Use and Privacy Policy.",
    "zh-TW": "需要同意使用條款與隱私權政策。",
    ko: "이용약관과 개인정보 처리방침에 대한 동의가 필요합니다."
  },

  store_account_err_email_in_use: {
    ja: "このメールアドレスはすでに登録されています。ログインするか、パスワード再設定をご利用ください。",
    en: "This email address is already registered. Please log in or reset your password.",
    "zh-TW": "這個電子郵件地址已經註冊。請登入或使用密碼重設。",
    ko: "이 이메일 주소는 이미 등록되어 있습니다. 로그인하거나 비밀번호 재설정을 이용해 주세요."
  },

  store_account_err_weak_password: {
    ja: "このパスワードは安全性が低いため使えません。別のパスワードにしてください。",
    en: "This password is too weak. Please choose a different one.",
    "zh-TW": "這個密碼安全性太低，無法使用。請改用其他密碼。",
    ko: "이 비밀번호는 보안성이 낮아 사용할 수 없습니다. 다른 비밀번호로 해 주세요."
  },

  store_account_err_login_failed: {
    ja: "メールアドレスまたはパスワードが正しくありません。",
    en: "The email address or password is incorrect.",
    "zh-TW": "電子郵件地址或密碼不正確。",
    ko: "이메일 주소 또는 비밀번호가 올바르지 않습니다."
  },

  store_account_err_user_disabled: {
    ja: "このアカウントは現在ご利用いただけません。",
    en: "This account is currently unavailable.",
    "zh-TW": "這個帳號目前無法使用。",
    ko: "이 계정은 현재 이용할 수 없습니다."
  },

  store_account_err_too_many: {
    ja: "操作が続いたため、一時的に制限されています。しばらくしてからお試しください。",
    en: "Too many attempts. Please wait a while and try again.",
    "zh-TW": "操作次數過多，已暫時受到限制。請稍後再試。",
    ko: "조작이 이어져 일시적으로 제한되고 있습니다. 잠시 후 시도해 주세요."
  },

  store_account_err_network: {
    ja: "通信できませんでした。電波の良い場所でもう一度お試しください。",
    en: "Couldn't connect. Please check your connection and try again.",
    "zh-TW": "無法連線。請到訊號良好的地方再試一次。",
    ko: "통신할 수 없었습니다. 신호가 좋은 곳에서 다시 시도해 주세요."
  },

  store_account_err_not_allowed: {
    ja: "現在、この操作を受け付けていません。時間をおいてお試しください。",
    en: "This action is not available right now. Please try again later.",
    "zh-TW": "目前不接受此操作。請稍後再試。",
    ko: "현재 이 조작을 받지 않고 있습니다. 시간을 두고 시도해 주세요."
  },

  store_account_err_generic: {
    ja: "エラーが発生しました。時間をおいてもう一度お試しください。",
    en: "Something went wrong. Please try again later.",
    "zh-TW": "發生錯誤。請稍後再試一次。",
    ko: "오류가 발생했습니다. 시간을 두고 다시 시도해 주세요."
  },

  store_account_err_unavailable: {
    ja: "ただいまアカウント機能を利用できません。ページを再読み込みしてください。",
    en: "The account service is unavailable right now. Please reload the page.",
    "zh-TW": "目前無法使用帳號功能。請重新載入頁面。",
    ko: "지금은 계정 기능을 이용할 수 없습니다. 페이지를 새로고침해 주세요."
  },

  store_account_verify_preparing: {
    ja: "確認メールを準備しています。数秒後に1回だけ送信します。",
    en: "Preparing your verification email. It will be sent once in a few seconds.",
    "zh-TW": "正在準備驗證郵件。將在幾秒後只傳送一次。",
    ko: "확인 메일을 준비하고 있습니다. 몇 초 후 1번만 전송합니다."
  },

  store_account_verify_preparing_button: {
    ja: "確認メールを送信しています…",
    en: "Sending verification email…",
    "zh-TW": "正在傳送驗證郵件…",
    ko: "확인 메일을 보내는 중…"
  },

  store_account_verify_cooldown_active: {
    ja: "このブラウザでは、直前に確認メールを送ったばかりのため、今は送信していません。再送できるようになったら、「確認メールを再送する」を押してください。",
    en: "A verification email was just sent from this browser, so no email was sent this time. When you can resend, press \"Resend verification email\".",
    "zh-TW": "此瀏覽器剛傳送過驗證郵件，因此這次沒有傳送。等到可以重新傳送時，請按下「重新傳送驗證郵件」。",
    ko: "이 브라우저에서는 방금 확인 메일을 보냈기 때문에 지금은 전송하지 않았습니다. 다시 보낼 수 있게 되면 '확인 메일 다시 보내기'를 눌러 주세요."
  },

  store_account_resend_available_in: {
    ja: "再送できるまで あと {time}",
    en: "You can resend in {time}",
    "zh-TW": "距離可重新傳送還剩 {time}",
    ko: "다시 보낼 수 있을 때까지 {time} 남음"
  },

  store_account_duration_hours_minutes: {
    ja: "{h}時間{m}分",
    en: "{h}h {m}m",
    "zh-TW": "{h}小時{m}分",
    ko: "{h}시간 {m}분"
  },

  store_account_err_verify_too_many: {
    ja: "確認メールの送信が一時的に制限されています。時間を十分に空けてから、再度お試しください。続けて操作しても送信されません。",
    en: "Sending verification emails is temporarily restricted. Please wait a good while before trying again. Repeated attempts will not send an email.",
    "zh-TW": "驗證郵件的傳送暫時受到限制。請間隔足夠的時間後再試一次。即使繼續操作也不會傳送。",
    ko: "확인 메일 전송이 일시적으로 제한되고 있습니다. 시간을 충분히 두고 다시 시도해 주세요. 계속 조작해도 전송되지 않습니다."
  },

  store_account_status_store_count: {
    ja: "{n}件",
    en: "{n} registered",
    "zh-TW": "{n}件",
    ko: "{n}건"
  },

  store_account_store_verify_required: {
    ja: "店舗・施設の登録には、メールアドレスの確認が必要です。確認が済んだら「状態を更新する」を押してください。",
    en: "You need to verify your email address before registering a shop or facility. After verifying, press \"Refresh status\".",
    "zh-TW": "註冊店家・設施需要驗證電子郵件地址。驗證完成後，請按下「更新狀態」。",
    ko: "가게·시설 등록에는 이메일 주소 확인이 필요합니다. 확인이 끝나면 '상태 업데이트하기'를 눌러 주세요."
  },

  store_account_stores_heading: {
    ja: "あなたの店舗・施設",
    en: "Your shops & facilities",
    "zh-TW": "您的店家・設施",
    ko: "당신의 가게·시설"
  },

  store_account_stores_empty: {
    ja: "まだ登録されていません。",
    en: "Nothing registered yet.",
    "zh-TW": "尚未註冊。",
    ko: "아직 등록되지 않았습니다."
  },

  store_account_store_open_form: {
    ja: "店舗・施設を登録する",
    en: "Register a shop or facility",
    "zh-TW": "註冊店家・設施",
    ko: "가게·시설 등록하기"
  },

  store_account_store_form_heading: {
    ja: "店舗・施設の登録",
    en: "Register a shop or facility",
    "zh-TW": "註冊店家・設施",
    ko: "가게·시설 등록"
  },

  store_account_store_name_label: {
    ja: "店舗・施設名",
    en: "Shop / facility name",
    "zh-TW": "店家・設施名稱",
    ko: "가게·시설명"
  },

  store_account_store_category_label: {
    ja: "カテゴリ",
    en: "Category",
    "zh-TW": "類別",
    ko: "카테고리"
  },

  store_account_store_category_placeholder: {
    ja: "選んでください",
    en: "Please choose",
    "zh-TW": "請選擇",
    ko: "선택해 주세요"
  },

  store_account_store_category_exclusion_hint: {
    ja: "キャバクラ・ホストクラブ等の風俗営業と成人向けサービスは、掲載の対象外です。",
    en: "Adult entertainment businesses (such as cabaret clubs and host clubs) and adult services are not eligible for listing.",
    "zh-TW": "酒家、男公關俱樂部等風俗營業及成人服務，不在刊登對象之列。",
    ko: "캬바쿠라·호스트클럽 등 유흥업과 성인용 서비스는 게재 대상이 아닙니다."
  },

  store_account_store_country_label: {
    ja: "国・地域",
    en: "Country / region",
    "zh-TW": "國家・地區",
    ko: "국가·지역"
  },

  store_account_store_address_label: {
    ja: "住所",
    en: "Address",
    "zh-TW": "地址",
    ko: "주소"
  },

  store_account_store_address_hint: {
    ja: "番地・建物名まで入力してください。旅行者に表示する場所の基準になります。",
    en: "Enter the full street address, including the building number. This is used as your location for travelers.",
    "zh-TW": "請輸入到門牌號碼・建築物名稱為止。這將成為向遊客顯示位置的基準。",
    ko: "번지·건물명까지 입력해 주세요. 여행자에게 표시할 장소의 기준이 됩니다."
  },

  store_account_store_preview_button: {
    ja: "所在地を確認する",
    en: "Check location",
    "zh-TW": "確認所在地",
    ko: "소재지 확인하기"
  },

  store_account_store_preview_title: {
    ja: "見つかった所在地",
    en: "Location found",
    "zh-TW": "找到的所在地",
    ko: "찾은 소재지"
  },

  store_account_store_preview_partial: {
    ja: "住所の一部だけが一致しました。地図で場所が正しいか必ず確認し、違う場合は住所を詳しく入力し直してください。",
    en: "Only part of the address matched. Please check the map, and if the place is wrong, enter a more detailed address.",
    "zh-TW": "地址只有一部分相符。請務必在地圖上確認位置是否正確，若不正確，請重新輸入更詳細的地址。",
    ko: "주소 일부만 일치했습니다. 지도에서 장소가 맞는지 반드시 확인하고, 다르면 주소를 자세히 다시 입력해 주세요."
  },

  store_account_store_preview_map: {
    ja: "地図で場所を確認する",
    en: "Check on the map",
    "zh-TW": "在地圖上確認位置",
    ko: "지도에서 장소 확인하기"
  },

  store_account_store_preview_confirm_hint: {
    ja: "場所が正しければ「この内容で登録する」を押してください。",
    en: "If the location is correct, press \"Register\".",
    "zh-TW": "如果位置正確，請按下「以此內容註冊」。",
    ko: "장소가 맞으면 '이 내용으로 등록하기'를 눌러 주세요."
  },

  store_account_store_register_button: {
    ja: "この内容で登録する",
    en: "Register",
    "zh-TW": "以此內容註冊",
    ko: "이 내용으로 등록하기"
  },

  store_account_store_register_with_plan: {
    ja: "同意して登録し、店舗カード（初月800円のみ、2か月目から月額300円・税込）を申し込む",
    en: "Agree, register, and subscribe to the store card (¥800 for the first month only, then ¥300/month from the second month, tax included)",
    "zh-TW": "同意並註冊，申請店家卡（首月僅 800 日圓、第二個月起每月 300 日圓，含稅）",
    ko: "동의하고 등록하여 가게 카드(첫 달 800엔만, 2개월째부터 월 300엔·세금 포함)를 신청합니다"
  },
  store_account_store_register_submit: {
    ja: "お店を登録する",
    en: "Register your shop",
    "zh-TW": "註冊我的店家",
    ko: "가게 등록하기"
  },

  store_signup_plan_note: {
    ja: "登録だけでは契約は成立しません。お店を公開する時に、無料オーナーカード（同意＋本人確認のためのカード登録、無料の間は課金なし）か、有料店舗カード（初月800円のみ、2か月目から月額300円（税込））のどちらかを選びます。有料への移行は、あなたの明示的な同意の後にだけ行います。",
    en: "Registering alone does not start a contract. When you publish your shop, you choose either the free owner card (consent + card registration to verify your identity, no charges while free) or the paid store card (¥800 for the first month only, then ¥300/month from the second month, tax included). Any move to a paid plan happens only after your explicit consent.",
    "zh-TW": "僅註冊並不會成立合約。在公開店家時，可選擇免費店主卡（同意＋為確認本人身分註冊信用卡，免費期間不收費）或付費店家卡（首月僅 800 日圓、第二個月起每月 300 日圓，含稅）。轉為付費只會在您明確同意之後進行。",
    ko: "등록만으로는 계약이 성립하지 않습니다. 가게를 공개할 때 무료 오너 카드(동의＋본인 확인을 위한 카드 등록, 무료인 동안은 과금 없음)나 유료 가게 카드(첫 달 800엔만, 2개월째부터 월 300엔(세금 포함)) 중 하나를 선택합니다. 유료로의 전환은 당신의 명시적인 동의 후에만 이루어집니다."
  },

  store_signup_consent_required: {
    ja: "初月800円のみ、2か月目から月額300円（税込）の料金と条件を確認し、同意のチェックを入れてください。",
    en: "Please review the fees and terms (¥800 for the first month only, then ¥300/month from the second month, tax included) and tick the box to agree.",
    "zh-TW": "請確認首月僅 800 日圓、第二個月起每月 300 日圓（含稅）的費用與條件，並勾選同意。",
    ko: "첫 달 800엔만, 2개월째부터 월 300엔(세금 포함)의 요금과 조건을 확인하고 동의 체크를 넣어 주세요."
  },

  store_signup_unavailable: {
    ja: "いまは有料店舗カードの申し込みを受け付けていません。アカウント作成と、お店の下書き登録・編集はできます。公開の手続きは、受付が再開してからご案内します。",
    en: "Paid store card subscriptions are not being accepted right now. You can still create an account and register or edit your shop as a draft. We will guide you through publishing when subscriptions reopen.",
    "zh-TW": "目前未受理付費店家卡的申請。您仍可建立帳號，並以草稿註冊或編輯店家。公開手續將於重新受理後再行說明。",
    ko: "지금은 유료 가게 카드 신청을 받지 않고 있습니다. 계정 생성과 가게 초안 등록·편집은 할 수 있습니다. 공개 절차는 접수가 재개된 후 안내하겠습니다."
  },

  store_claim_plan_note: {
    ja: "有料店舗カードで引き継ぐと同時に、初月800円のみ、2か月目から月額300円（税込）の契約が成立します。公開するとお店専用の独自アドレス（URL）がもらえます。",
    en: "The contract (¥800 for the first month only, then ¥300/month from the second month, tax included) starts when you take over the listing. When you publish, you get your own unique address (URL) for your shop.",
    "zh-TW": "接手的同時，首月僅 800 日圓、第二個月起每月 300 日圓（含稅）的合約即成立。公開後可獲得店家專屬的獨特網址（URL）。",
    ko: "유료 가게 카드로 인수함과 동시에 첫 달 800엔만, 2개월째부터 월 300엔(세금 포함)의 계약이 성립합니다. 공개하면 가게 전용의 고유 주소(URL)를 받을 수 있습니다."
  },

  store_claim_err_plan_required: {
    ja: "選んだ店舗は店舗カードの契約が有効ではないため、つなげません。新しい店舗として引き継ぐか、その店舗の「店舗カードの編集・申し込み」から申し込んでください。",
    en: "The shop you selected has no active store card contract, so the listing cannot be connected to it. Take it over as a new shop, or subscribe from that shop's \"Edit store card / subscribe\".",
    "zh-TW": "您選擇的店家沒有有效的店家卡合約，因此無法連結。請將其作為新店家接手，或從該店家的「店家卡的編輯・申請」進行申請。",
    ko: "선택한 가게는 가게 카드 계약이 유효하지 않아 연결할 수 없습니다. 새 가게로 인수하거나 그 가게의 '가게 카드 편집·신청'에서 신청해 주세요."
  },
  store_claim_plan_subscribe_link: {
    ja: "その店舗の契約を申し込む →",
    en: "Subscribe for that shop →",
    "zh-TW": "為該店家申請合約 →",
    ko: "그 가게의 계약 신청하기 →"
  },

  store_account_store_cancel_button: {
    ja: "キャンセル",
    en: "Cancel",
    "zh-TW": "取消",
    ko: "취소"
  },

  store_account_category_gourmet: {
    ja: "グルメ",
    en: "Food & dining",
    "zh-TW": "美食",
    ko: "맛집"
  },

  store_account_category_cafe_sweets: {
    ja: "カフェ・スイーツ",
    en: "Cafés & sweets",
    "zh-TW": "咖啡・甜點",
    ko: "카페·디저트"
  },

  store_account_category_shopping: {
    ja: "ショッピング",
    en: "Shopping",
    "zh-TW": "購物",
    ko: "쇼핑"
  },

  store_account_category_handmade: {
    ja: "ハンドメイド・工房",
    en: "Handmade & Crafts",
    "zh-TW": "手作・工房",
    ko: "핸드메이드·공방"
  },

  store_account_category_sightseeing_experience: {
    ja: "観光・体験",
    en: "Sightseeing & experiences",
    "zh-TW": "觀光・體驗",
    ko: "관광·체험"
  },

  store_account_category_nightlife: {
    ja: "ナイトスポット",
    en: "Nightlife",
    "zh-TW": "夜生活景點",
    ko: "나이트 스폿"
  },

  store_account_category_beauty_relaxation: {
    ja: "美容・リラクゼーション",
    en: "Beauty & relaxation",
    "zh-TW": "美容・放鬆",
    ko: "미용·릴랙세이션"
  },

  store_account_category_fitness: {
    ja: "フィットネス・運動指導",
    en: "Fitness & coaching",
    "zh-TW": "健身・運動指導",
    ko: "피트니스·운동 지도"
  },

  store_account_category_pet_service: {
    ja: "ペットサービス",
    en: "Pet services",
    "zh-TW": "寵物服務",
    ko: "반려동물 서비스"
  },

  store_account_category_photo: {
    ja: "写真・撮影",
    en: "Photography",
    "zh-TW": "攝影・拍攝",
    ko: "사진·촬영"
  },

  store_account_category_lessons: {
    ja: "習い事・教室",
    en: "Lessons & classes",
    "zh-TW": "才藝・教室",
    ko: "배움·교실"
  },

  store_account_category_rental: {
    ja: "レンタル",
    en: "Rentals",
    "zh-TW": "租借",
    ko: "렌털"
  },

  store_account_category_spiritual: {
    ja: "占い・ヒーリング",
    en: "Fortune-telling & healing",
    "zh-TW": "占卜・療癒",
    ko: "점술·힐링"
  },

  store_account_category_lodging: {
    ja: "宿泊",
    en: "Lodging",
    "zh-TW": "住宿",
    ko: "숙박"
  },

  // 今だけ投稿 決済 STEP 31｜お支払い方法(カード登録、store-account.html)。
  store_billing_heading: {
    ja: "お支払い方法",
    en: "Payment method",
    "zh-TW": "付款方式",
    ko: "결제 방법"
  },

  store_billing_test_badge: {
    ja: "テスト環境",
    en: "Test mode",
    "zh-TW": "測試環境",
    ko: "테스트 환경"
  },


  store_billing_intro: {
    ja: "このカードは、本人確認のために登録します。無料オーナーカードで公開する場合もカード登録が必要ですが、登録時0円で、無料の間は一切課金しません。有料への移行は、あなたの明示的な同意の後にだけ行います。有料店舗カードの料金（初月800円のみ、2か月目から月額300円・税込）と、今だけ投稿の利用料金（有効な閲覧があった日は1店舗につき1日100円・税込）は、このカードでお支払いいただきます。どちらも月末締め・翌月2日にカードへ請求します（別々に請求します）。カードは1つのアカウントに1枚で、このアカウントで管理するすべてのお店・施設に共通です。カードを登録しただけでは料金は発生しません。有料店舗カードの料金は、月額契約を申し込んだお店・施設についてだけ請求します。カード番号は決済会社（Stripe）が直接受け取り、マチナウには保存されません（保存するのは、カードのブランド・下4桁・有効期限だけです）。",
    en: "This card is registered to verify your identity. Card registration is also required to publish with a free owner card, but it costs ¥0 to register and you will not be charged at all while on the free card. Any move to a paid plan happens only after your explicit consent. Paid store card fees (¥800 for the first month only, then ¥300/month from the second month, tax included) and Just for Now fees (¥100 incl. tax per shop for each day with a valid view) are paid with this card. Both are closed at month end and charged to the card on the 2nd of the next month (billed separately). One card per account, shared by all the shops and venues you manage with this account. Registering a card does not by itself incur any fee. Paid store card fees are charged only for shops and venues that have a monthly contract. Your card number goes directly to our payment provider (Stripe) and is not stored by Machinau (we keep only the card brand, last 4 digits and expiry date).",
    "zh-TW": "此信用卡是為確認本人身分而註冊。使用免費店主卡公開時也需要註冊信用卡，但登錄時為 0 日圓，免費期間絕不收費。轉為付費只會在您明確同意之後進行。付費店家卡費用（首月僅 800 日圓、第二個月起每月 300 日圓，含稅）與今日限定貼文使用費（有有效瀏覽的日子，每間店家每天 100 日圓・含稅），將以此信用卡支付。兩者皆為每月月底結算，於次月 2 日向信用卡收費（分別收費）。每個帳號只能註冊一張信用卡，且為此帳號所管理的所有店家・設施共用。僅註冊信用卡不會產生費用。付費店家卡費用，僅向已申請每月合約的店家・設施收費。卡號由支付公司（Stripe）直接接收，Machinau 不會儲存（僅儲存卡片品牌、末 4 碼與有效期限）。",
    ko: "이 카드는 본인 확인을 위해 등록합니다. 무료 오너 카드로 공개하는 경우에도 카드 등록이 필요하지만 등록 시 0엔이며, 무료인 동안은 일체 과금하지 않습니다. 유료로의 전환은 당신의 명시적인 동의 후에만 이루어집니다. 유료 가게 카드 요금(첫 달 800엔만, 2개월째부터 월 300엔·세금 포함)과 지금만 게시물 이용 요금(유효한 조회가 있었던 날은 1개 가게당 하루 100엔·세금 포함)은 이 카드로 결제해 주십니다. 둘 다 월말 마감·다음 달 2일에 카드로 청구합니다(별도로 청구합니다). 카드는 1개 계정에 1장이며, 이 계정으로 관리하는 모든 가게·시설에 공통입니다. 카드를 등록한 것만으로는 요금이 발생하지 않습니다. 유료 가게 카드 요금은 월액 계약을 신청한 가게·시설에 대해서만 청구합니다. 카드 번호는 결제 회사(Stripe)가 직접 받으며 Machinau에는 저장되지 않습니다(저장하는 것은 카드 브랜드·끝 4자리·유효기간뿐입니다)."
  },

  store_billing_store_label: {
    ja: "事業者",
    en: "Business",
    "zh-TW": "業者",
    ko: "사업자"
  },

  store_billing_card_registered: {
    ja: "登録済みのカード",
    en: "Registered card",
    "zh-TW": "已註冊的信用卡",
    ko: "등록된 카드"
  },

  store_billing_card_none: {
    ja: "カードはまだ登録されていません。",
    en: "No card registered yet.",
    "zh-TW": "尚未註冊信用卡。",
    ko: "카드가 아직 등록되지 않았습니다."
  },

  store_billing_start_button: {
    ja: "カードを登録する",
    en: "Register a card",
    "zh-TW": "註冊信用卡",
    ko: "카드 등록하기"
  },

  store_billing_change_button: {
    ja: "カードを変更する",
    en: "Change card",
    "zh-TW": "變更信用卡",
    ko: "카드 변경하기"
  },

  store_billing_consent: {
    ja: "利用規約（料金・お支払いの条項を含みます）に同意し、このカードを本人確認のために登録することに同意します。無料の間は課金されず、有料への移行は私の明示的な同意の後にだけ行われます。有料店舗カードや今だけ投稿（月末締め・翌月2日に、それぞれ別々に請求）の料金は、このカードで支払います。",
    en: "I agree to the Terms of Service (including the fees and payment terms) and to registering this card to verify my identity. I will not be charged while on the free card, and any move to a paid plan will happen only after my explicit consent. Paid store card and Just for Now fees (closed at month end and billed separately on the 2nd of the following month) will be paid with this card.",
    "zh-TW": "我同意使用條款（包含費用與付款條款），並同意為確認本人身分註冊此信用卡。免費期間不收費，轉為付費只會在我明確同意之後進行。付費店家卡與今日限定貼文的費用（每月月底結算、次月2日分別收費）將以此信用卡支付。",
    ko: "이용약관(요금·결제 조항을 포함합니다)에 동의하고, 이 카드를 본인 확인을 위해 등록하는 데 동의합니다. 무료인 동안은 과금되지 않으며, 유료로의 전환은 저의 명시적인 동의 후에만 이루어집니다. 유료 가게 카드와 지금만 게시물(월말 마감·다음 달 2일에 각각 별도로 청구)의 요금은 이 카드로 지불합니다."
  },

  store_billing_submit_button: {
    ja: "このカードを登録する",
    en: "Register this card",
    "zh-TW": "註冊此信用卡",
    ko: "이 카드 등록하기"
  },

  // STEP 43-N｜カード登録の欄から、料金・お支払いの表記(利用規約・特定商取引法に基づく表記)へのリンク。
  store_billing_legal_prefix: {
    ja: "料金・お支払いについて：",
    en: "About fees and payment: ",
    "zh-TW": "關於費用・付款：",
    ko: "요금·결제에 대해: "
  },

  store_billing_legal_terms_link: {
    ja: "利用規約",
    en: "Terms of Service",
    "zh-TW": "使用條款",
    ko: "이용약관"
  },

  store_billing_legal_and: {
    ja: "・",
    en: " / ",
    "zh-TW": "・",
    ko: "·"
  },

  store_billing_legal_tokushoho_link: {
    ja: "特定商取引法に基づく表記",
    en: "Legal Notice (Japanese)",
    "zh-TW": "依特定商取引法之標示",
    ko: "특정상거래법에 따른 표기"
  },

  store_billing_cancel_button: {
    ja: "キャンセル",
    en: "Cancel",
    "zh-TW": "取消",
    ko: "취소"
  },

  store_billing_loading: {
    ja: "カードの入力欄を準備しています…",
    en: "Preparing the card form…",
    "zh-TW": "正在準備信用卡輸入欄…",
    ko: "카드 입력란을 준비하고 있습니다…"
  },

  store_billing_confirming: {
    ja: "カードを確認しています…",
    en: "Checking your card…",
    "zh-TW": "正在確認信用卡…",
    ko: "카드를 확인하고 있습니다…"
  },

  store_billing_saved: {
    ja: "カードを登録しました。",
    en: "Your card has been registered.",
    "zh-TW": "已註冊信用卡。",
    ko: "카드를 등록했습니다."
  },

  store_billing_processing: {
    ja: "カードの確認中です。しばらくしてから、もう一度開いてください。",
    en: "Your card is still being checked. Please reopen this page in a moment.",
    "zh-TW": "信用卡正在確認中。請稍後再次開啟此頁面。",
    ko: "카드를 확인 중입니다. 잠시 후 다시 열어 주세요."
  },

  store_billing_err_consent: {
    ja: "カードを使うことへの同意にチェックしてください。",
    en: "Please check the box to agree to how your card will be used.",
    "zh-TW": "請勾選同意使用信用卡。",
    ko: "카드 사용에 동의하는 항목에 체크해 주세요."
  },

  store_billing_err_requires_action: {
    ja: "カード会社の認証が完了していません。もう一度お試しください。",
    en: "Your card issuer's authentication was not completed. Please try again.",
    "zh-TW": "信用卡公司的驗證尚未完成。請再試一次。",
    ko: "카드사의 인증이 완료되지 않았습니다. 다시 시도해 주세요."
  },

  store_billing_err_failed: {
    ja: "このカードは登録できませんでした。別のカードでお試しください。",
    en: "This card could not be registered. Please try another card.",
    "zh-TW": "無法註冊此信用卡。請改用其他信用卡再試。",
    ko: "이 카드는 등록할 수 없었습니다. 다른 카드로 시도해 주세요."
  },

  store_billing_err_rate_limited: {
    ja: "少し時間をおいて、もう一度お試しください。",
    en: "Please wait a moment and try again.",
    "zh-TW": "請稍等片刻後再試一次。",
    ko: "잠시 후 다시 시도해 주세요."
  },

  store_billing_err_unavailable: {
    ja: "現在、カード登録はご利用いただけません。",
    en: "Card registration is not available right now.",
    "zh-TW": "目前無法使用信用卡註冊。",
    ko: "현재 카드 등록을 이용할 수 없습니다."
  },

  store_billing_err_stripe: {
    ja: "決済会社との通信に失敗しました。時間をおいて、もう一度お試しください。",
    en: "We couldn't reach the payment provider. Please try again later.",
    "zh-TW": "與支付公司的通訊失敗。請稍後再試一次。",
    ko: "결제 회사와 통신에 실패했습니다. 잠시 후 다시 시도해 주세요."
  },

  store_billing_err_retry: {
    ja: "登録の手続きをやり直してください。",
    en: "Please start the registration again.",
    "zh-TW": "請重新進行註冊手續。",
    ko: "등록 절차를 다시 진행해 주세요."
  },

  store_billing_err_generic: {
    ja: "カードを登録できませんでした。時間をおいて、もう一度お試しください。",
    en: "We couldn't register your card. Please try again later.",
    "zh-TW": "無法註冊信用卡。請稍後再試一次。",
    ko: "카드를 등록할 수 없었습니다. 잠시 후 다시 시도해 주세요."
  },

  // 今だけ投稿 決済 STEP 38-B｜ご請求の履歴(store-account.html、読み取りだけ)。
  store_invoice_heading: {
    ja: "ご請求の履歴",
    en: "Billing history",
    "zh-TW": "收費記錄",
    ko: "청구 내역"
  },

  store_invoice_intro: {
    ja: "今だけ投稿のご利用料金（有効な閲覧があった日は、1店舗につき1日100円・税込）です。月末に締めて金額を確定し、翌月にまとめて登録カードへご請求します。直近12か月分を表示します。",
    en: "Fees for Just for Now posts (¥100 incl. tax per shop for each day with a valid view). Amounts are confirmed at month-end and charged together to your registered card the following month. Shows the last 12 months.",
    "zh-TW": "今日限定貼文的使用費（有有效瀏覽的日子，每間店家每天 100 日圓・含稅）。於每月月底結算並確定金額，次月合併向註冊的信用卡收費。顯示最近 12 個月。",
    ko: "지금만 게시물 이용 요금(유효한 조회가 있었던 날은 가게 1곳당 하루 100엔·세금 포함)입니다. 월말에 마감해 금액을 확정하고, 다음 달에 등록된 카드로 한꺼번에 청구합니다. 최근 12개월분을 표시합니다."
  },

  store_invoice_estimate_heading: {
    ja: "見込み（未確定）",
    en: "Estimate (not confirmed)",
    "zh-TW": "預估（未確定）",
    ko: "예상 금액(미확정)"
  },

  store_invoice_estimate_line: {
    ja: "{month}：{count}件・{amount}（見込み）",
    en: "{month}: {count} item(s), {amount} (estimate)",
    "zh-TW": "{month}：{count}件・{amount}（預估）",
    ko: "{month}: {count}건·{amount}(예상)"
  },

  store_invoice_estimate_none: {
    ja: "未確定の見込みはありません。",
    en: "No pending estimate.",
    "zh-TW": "沒有未確定的預估。",
    ko: "미확정 예상 금액이 없습니다."
  },

  store_invoice_estimate_note: {
    ja: "見込みは月末の締めの後に確定します。確定したご請求額とは別で、合計していません。",
    en: "Estimates are confirmed after the month-end close. They are separate from confirmed charges and not added to them.",
    "zh-TW": "預估將在每月月底結算後確定。與已確定的收費金額分開，並未合計。",
    ko: "예상 금액은 월말 마감 후 확정됩니다. 확정된 청구액과는 별도이며 합산하지 않습니다."
  },

  store_invoice_confirmed_heading: {
    ja: "確定したご請求",
    en: "Confirmed charges",
    "zh-TW": "已確定的收費",
    ko: "확정된 청구"
  },

  store_invoice_none: {
    ja: "確定した請求はまだありません。",
    en: "There are no confirmed charges yet.",
    "zh-TW": "尚無已確定的收費。",
    ko: "아직 확정된 청구가 없습니다."
  },

  store_invoice_month_format: {
    ja: "{year}年{month}月",
    en: "{year}/{month}",
    "zh-TW": "{year}年{month}月",
    ko: "{year}년 {month}월"
  },

  store_invoice_month_label: {
    ja: "{month}分",
    en: "{month}",
    "zh-TW": "{month}份",
    ko: "{month}분"
  },

  store_invoice_yen_format: {
    ja: "{amount}円",
    en: "¥{amount}",
    "zh-TW": "{amount} 日圓",
    ko: "{amount}엔"
  },

  store_invoice_amount_line: {
    ja: "ご請求額：{amount}（税込）・{count}件",
    en: "Amount: {amount} (incl. tax), {count} item(s)",
    "zh-TW": "收費金額：{amount}（含稅）・{count}件",
    ko: "청구액: {amount}(세금 포함)·{count}건"
  },

  store_invoice_closed_at: {
    ja: "確定日：{date}",
    en: "Confirmed on: {date}",
    "zh-TW": "確定日期：{date}",
    ko: "확정일: {date}"
  },

  store_invoice_paid_at: {
    ja: "お支払い日：{date}",
    en: "Paid on: {date}",
    "zh-TW": "付款日期：{date}",
    ko: "결제일: {date}"
  },

  store_invoice_line_no_headline: {
    ja: "（見出しなし）",
    en: "(no headline)",
    "zh-TW": "（無標題）",
    ko: "(제목 없음)"
  },

  store_invoice_lines_truncated: {
    ja: "明細が多いため、一部だけを表示しています。",
    en: "Only part of the details is shown because there are many items.",
    "zh-TW": "由於明細很多，僅顯示一部分。",
    ko: "내역이 많아 일부만 표시하고 있습니다."
  },

  store_invoice_aggregating_note: {
    ja: "月末の締めの集計中です。金額は確定後に表示します。",
    en: "The month-end close is in progress. The amount will be shown once confirmed.",
    "zh-TW": "正在進行每月月底結算的統計。金額將在確定後顯示。",
    ko: "월말 마감 집계 중입니다. 금액은 확정 후 표시합니다."
  },

  store_invoice_status_aggregating: {
    ja: "集計処理中",
    en: "Calculating",
    "zh-TW": "統計處理中",
    ko: "집계 처리 중"
  },

  store_invoice_status_confirmed_unbilled: {
    ja: "確定済み・カードへのご請求前",
    en: "Confirmed, not yet charged",
    "zh-TW": "已確定・尚未向信用卡收費",
    ko: "확정 완료·카드 청구 전"
  },

  store_invoice_status_processing: {
    ja: "ご請求の処理中",
    en: "Charge in progress",
    "zh-TW": "收費處理中",
    ko: "청구 처리 중"
  },

  store_invoice_status_paid: {
    ja: "お支払い済み",
    en: "Paid",
    "zh-TW": "已付款",
    ko: "결제 완료"
  },

  store_invoice_status_payment_failed: {
    ja: "カードでのお支払いができませんでした（カードの確認をお願いします）",
    en: "The card payment failed (please check your card)",
    "zh-TW": "信用卡付款失敗（請確認您的信用卡）",
    ko: "카드 결제가 되지 않았습니다(카드를 확인해 주세요)"
  },

  store_invoice_status_requires_action: {
    ja: "カードの本人確認が必要です。運営からご連絡します",
    en: "Card authentication is required. We will contact you.",
    "zh-TW": "需要信用卡的本人驗證。營運團隊將與您聯絡",
    ko: "카드 본인 확인이 필요합니다. 운영팀에서 연락드리겠습니다"
  },

  store_invoice_status_under_review: {
    ja: "確認中（運営が確認しています）",
    en: "Under review by Machinau",
    "zh-TW": "確認中（營運團隊正在確認）",
    ko: "확인 중(운영팀이 확인하고 있습니다)"
  },

  store_invoice_err_load: {
    ja: "ご請求の履歴を読み込めませんでした。時間をおいて、もう一度お試しください。",
    en: "We couldn't load your billing history. Please try again later.",
    "zh-TW": "無法載入收費記錄。請稍後再試一次。",
    ko: "청구 내역을 불러올 수 없었습니다. 잠시 후 다시 시도해 주세요."
  },

  store_account_category_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },

  store_account_store_status_active: {
    ja: "登録済み",
    en: "Registered",
    "zh-TW": "已註冊",
    ko: "등록 완료"
  },

  store_account_store_status_pending_review: {
    ja: "運営確認中",
    en: "Under review",
    "zh-TW": "營運團隊確認中",
    ko: "운영팀 확인 중"
  },

  store_account_store_status_rejected: {
    ja: "登録できませんでした",
    en: "Not accepted",
    "zh-TW": "無法註冊",
    ko: "등록할 수 없었습니다"
  },

  store_account_store_status_suspended: {
    ja: "停止中",
    en: "Suspended",
    "zh-TW": "已停止",
    ko: "중지 중"
  },

  store_account_store_note_active: {
    ja: "店舗カードを編集できます。旅行者への公開には、無料オーナーカードへの同意と本人確認のためのカード登録、または有料店舗カードの契約（初月800円のみ、2か月目から月額300円・税込）の申し込みが必要です。",
    en: "You can edit your store card. To show it to travelers, you need either consent to the free owner card plus card registration to verify your identity, or a paid store card subscription (¥800 for the first month only, then ¥300/month from the second month, tax included).",
    "zh-TW": "可以編輯店家卡。若要向旅客公開，需要同意免費店主卡並為確認本人身分註冊信用卡，或申請付費店家卡合約（首月僅 800 日圓、第二個月起每月 300 日圓，含稅）。",
    ko: "가게 카드를 편집할 수 있습니다. 여행자에게 공개하려면 무료 오너 카드에 대한 동의와 본인 확인을 위한 카드 등록, 또는 유료 가게 카드 계약(첫 달은 800엔만, 2개월째부터 월 300엔·세금 포함) 신청이 필요합니다."
  },

  store_account_store_note_active_contracted: {
    ja: "店舗カードを編集できます。",
    en: "You can edit your store card.",
    "zh-TW": "您可以編輯店家卡片。",
    ko: "가게 카드를 편집할 수 있습니다."
  },

  store_account_store_note_pending_review: {
    ja: "すでに登録されている店舗情報と重複していないかなどを、運営が確認しています。確認が終わるまでお待ちください。",
    en: "Our team is checking that this registration does not duplicate an existing listing. Please wait until the check is complete.",
    "zh-TW": "營運團隊正在確認此註冊是否與已註冊的店家資訊重複等。請等到確認完成。",
    ko: "이미 등록된 가게 정보와 중복되지 않는지 등을 운영팀이 확인하고 있습니다. 확인이 끝날 때까지 기다려 주세요."
  },

  store_account_store_note_rejected: {
    ja: "この登録はご利用いただけません。ご不明な点はマチナウ運営へお問い合わせください。",
    en: "This registration cannot be used. If you have questions, please contact Machinau.",
    "zh-TW": "此註冊無法使用。如有任何疑問，請聯絡 Machinau 營運團隊。",
    ko: "이 등록은 이용할 수 없습니다. 궁금한 점은 Machinau 운영팀에 문의해 주세요."
  },

  store_account_store_note_suspended: {
    ja: "この店舗・施設は現在停止しています。マチナウ運営へお問い合わせください。",
    en: "This shop or facility is currently suspended. Please contact Machinau.",
    "zh-TW": "此店家・設施目前已停止。請聯絡 Machinau 營運團隊。",
    ko: "이 가게·시설은 현재 중지되어 있습니다. Machinau 운영팀에 문의해 주세요."
  },

  store_account_store_registered_active: {
    ja: "店舗・施設を登録しました（下書き）。「店舗カードの編集・申し込み」から店舗情報を編集し、無料オーナーカードに同意して無料で公開するか、有料店舗カードの契約（初月800円のみ、2か月目から月額300円・税込）を申し込んで公開すると、旅行者に表示されます。",
    en: "Your shop/facility has been registered (draft). Edit the shop information from \"Store card editing / subscription\", then either agree to the free owner card and publish for free, or subscribe to the paid store card plan (¥800 for the first month only, then ¥300/month from the second month, tax included) to publish it to travelers.",
    "zh-TW": "已註冊店家・設施（草稿）。請從「店家卡編輯・申請」編輯店家資訊，同意免費店主卡免費公開，或申請付費店家卡合約（首月僅 800 日圓、第二個月起每月 300 日圓，含稅）並公開後，即會向旅客顯示。",
    ko: "가게·시설을 등록했습니다(임시 저장). 「가게 카드 편집·신청」에서 가게 정보를 편집하고, 무료 오너 카드에 동의해 무료로 공개하거나 유료 가게 카드 계약(첫 달은 800엔만, 2개월째부터 월 300엔·세금 포함)을 신청해 공개하면 여행자에게 표시됩니다."
  },

  store_account_store_registered_pending: {
    ja: "登録を受け付けました。運営の確認が終わるまでお待ちください。",
    en: "Your registration was received. Please wait until our team has checked it.",
    "zh-TW": "已受理註冊。請等到營運團隊確認完成。",
    ko: "등록을 접수했습니다. 운영팀 확인이 끝날 때까지 기다려 주세요."
  },

  store_account_store_err_verify: {
    ja: "メールアドレスの確認が済んでいません。確認後に「状態を更新する」を押してください。",
    en: "Your email address is not verified yet. After verifying, press \"Refresh status\".",
    "zh-TW": "電子郵件地址尚未完成驗證。驗證後請按下「更新狀態」。",
    ko: "이메일 주소 확인이 완료되지 않았습니다. 확인 후 「상태 업데이트」를 눌러 주세요."
  },

  store_account_store_err_login: {
    ja: "ログインし直してから、もう一度お試しください。",
    en: "Please log in again and try once more.",
    "zh-TW": "請重新登入後再試一次。",
    ko: "다시 로그인한 뒤 시도해 주세요."
  },

  store_account_store_err_address_not_found: {
    ja: "住所が見つかりませんでした。選んだ国・地域と住所を確認してください。",
    en: "The address could not be found. Please check the country/region and address.",
    "zh-TW": "找不到地址。請確認所選的國家・地區與地址。",
    ko: "주소를 찾을 수 없었습니다. 선택한 국가·지역과 주소를 확인해 주세요."
  },

  store_account_store_err_too_coarse: {
    ja: "場所を特定できませんでした。番地・建物名まで入力してください。",
    en: "The location could not be pinpointed. Please enter the full street address.",
    "zh-TW": "無法確定位置。請輸入到門牌號碼・建築物名稱為止。",
    ko: "위치를 특정할 수 없었습니다. 번지와 건물명까지 입력해 주세요."
  },

  store_account_store_err_country_mismatch: {
    ja: "選んだ国・地域の中で住所が見つかりませんでした。国・地域の選択を確認してください。",
    en: "The address was not found in the selected country/region. Please check your selection.",
    "zh-TW": "在所選的國家・地區內找不到該地址。請確認國家・地區的選擇。",
    ko: "선택한 국가·지역 안에서 주소를 찾을 수 없었습니다. 국가·지역 선택을 확인해 주세요."
  },

  store_account_store_err_geocoding: {
    ja: "ただいま所在地を確認できません。時間をおいてお試しください。",
    en: "We can't check locations right now. Please try again later.",
    "zh-TW": "目前無法確認所在地。請稍後再試。",
    ko: "현재 소재지를 확인할 수 없습니다. 잠시 후 시도해 주세요."
  },

  store_account_store_err_already_registered: {
    ja: "この店舗・施設は、すでにこのアカウントで登録されています。",
    en: "This shop or facility is already registered with this account.",
    "zh-TW": "此店家・設施已以此帳號註冊。",
    ko: "이 가게·시설은 이미 이 계정에 등록되어 있습니다."
  },

  store_account_store_err_rate_limited: {
    ja: "続けて操作されたため、少し時間をおいてからお試しください。",
    en: "Please wait a moment before trying again.",
    "zh-TW": "由於連續操作，請稍等片刻後再試。",
    ko: "연속으로 조작하셨습니다. 잠시 후 다시 시도해 주세요."
  },

  store_account_store_err_name: {
    ja: "店舗・施設名を60文字以内で入力してください。",
    en: "Please enter a shop/facility name (up to 60 characters).",
    "zh-TW": "請以 60 個字元以內輸入店家・設施名稱。",
    ko: "가게·시설명을 60자 이내로 입력해 주세요."
  },

  store_account_store_err_category: {
    ja: "カテゴリを選んでください。",
    en: "Please choose a category.",
    "zh-TW": "請選擇類別。",
    ko: "카테고리를 선택해 주세요."
  },

  store_account_store_err_country: {
    ja: "国・地域を選んでください。",
    en: "Please choose a country/region.",
    "zh-TW": "請選擇國家・地區。",
    ko: "국가·지역을 선택해 주세요."
  },

  store_account_store_err_address: {
    ja: "住所を200文字以内で入力してください。",
    en: "Please enter an address (up to 200 characters).",
    "zh-TW": "請以 200 個字元以內輸入地址。",
    ko: "주소를 200자 이내로 입력해 주세요."
  },

  store_profile_doc_title: {
    ja: "お店の基本情報｜マチナウ",
    en: "Basic Shop Information | Machinau",
    "zh-TW": "店家基本資訊｜Machinau",
    ko: "가게 기본 정보｜Machinau"
  },

  store_profile_heading: {
    ja: "お店の基本情報",
    en: "Basic shop information",
    "zh-TW": "店家基本資訊",
    ko: "가게 기본 정보"
  },
  store_profile_heading_note: {
    ja: "ここに入力した内容は、お店のページに常に載る内容です。期間限定のお知らせは『今だけ投稿』から出せます。",
    en: "Everything you enter here always appears on your shop page. For limited-time announcements, use an Imadake (now) post.",
    "zh-TW": "在此輸入的內容，會一直顯示在店家頁面上。期間限定的公告可從「今日限定貼文」發布。",
    ko: "여기에 입력한 내용은 가게 페이지에 항상 실리는 내용입니다. 기간 한정 소식은 『지금만 게시물』에서 올릴 수 있습니다."
  },

  store_profile_flow_steps: {
    ja: "①お店の基本 → ②くわしい情報 → ③確認と公開",
    en: "① Basics → ② More details → ③ Check and publish",
    "zh-TW": "①店家基本資訊 → ②詳細資訊 → ③確認與公開",
    ko: "① 가게 기본 → ② 자세한 정보 → ③ 확인과 공개"
  },

  store_profile_block_basic: {
    ja: "① お店の基本（公開に必要なもの）",
    en: "① Basics (needed to publish)",
    "zh-TW": "① 店家基本資訊（公開所需）",
    ko: "① 가게 기본(공개에 필요한 것)"
  },

  store_profile_block_detail: {
    ja: "② くわしい情報（任意・後からでもOK）",
    en: "② More details (optional — add anytime)",
    "zh-TW": "② 詳細資訊（選填・之後也可以）",
    ko: "② 자세한 정보(선택·나중에 해도 OK)"
  },

  store_profile_block_publish: {
    ja: "③ 確認と公開",
    en: "③ Check and publish",
    "zh-TW": "③ 確認與公開",
    ko: "③ 확인과 공개"
  },

  store_profile_not_public_banner: {
    ja: "まだ公開されていません。入力した内容は下書きとして残ります。",
    en: "Not published yet. What you enter stays saved as a draft.",
    "zh-TW": "尚未公開。輸入的內容將保留為草稿。",
    ko: "아직 공개되지 않았습니다. 입력한 내용은 임시 저장으로 남습니다."
  },

  store_profile_loading: {
    ja: "読み込んでいます…",
    en: "Loading…",
    "zh-TW": "載入中…",
    ko: "불러오는 중…"
  },

  store_profile_login_required: {
    ja: "店舗・施設アカウントでログインしてから開いてください。",
    en: "Please log in with your business account first.",
    "zh-TW": "請以店家・設施帳號登入後再開啟。",
    ko: "가게·시설 계정으로 로그인한 뒤 열어 주세요."
  },

  store_profile_to_account_link: {
    ja: "店舗アカウントの画面を開く",
    en: "Open the store account page",
    "zh-TW": "開啟店家帳號頁面",
    ko: "가게 계정 화면 열기"
  },

  store_profile_not_found: {
    ja: "この店舗・施設の情報を開けませんでした。店舗・施設アカウントの画面から開き直してください。",
    en: "This shop or facility could not be opened. Please open it again from your business account page.",
    "zh-TW": "無法開啟此店家・設施的資訊。請從店家・設施帳號畫面重新開啟。",
    ko: "이 가게·시설 정보를 열 수 없었습니다. 가게·시설 계정 화면에서 다시 열어 주세요."
  },

  store_profile_basic_heading: {
    ja: "店舗・施設",
    en: "Shop / facility",
    "zh-TW": "店家・設施",
    ko: "가게·시설"
  },

  store_profile_location_label: {
    ja: "所在地",
    en: "Location",
    "zh-TW": "所在地",
    ko: "소재지"
  },

  store_profile_name_location_note: {
    ja: "店舗・施設名と所在地は、下の「変更する」ボタンから変えられます。変えても、お店のページのURL（アドレス）は変わりません。",
    en: "You can change the shop name and location with the \"Change\" button below. Your shop page URL (address) will not change.",
    "zh-TW": "店家・設施名稱與所在地，可透過下方的「變更」按鈕更改。即使更改，店家頁面的網址（URL）也不會改變。",
    ko: "가게·시설명과 소재지는 아래 「변경하기」 버튼에서 바꿀 수 있습니다. 바꿔도 가게 페이지의 URL(주소)은 변하지 않습니다."
  },

  // STEP 56｜店舗・施設名と所在地の変更(店主本人)・お店ごとの固定の公開ページ
  store_identity_edit_button: {
    ja: "変更する",
    en: "Change",
    "zh-TW": "變更",
    ko: "변경하기"
  },
  store_identity_address_label: {
    ja: "住所",
    en: "Address",
    "zh-TW": "地址",
    ko: "주소"
  },
  store_identity_note: {
    ja: "住所は、保存の時に地図上の位置を確かめます（国・地域は変わりません）。同じ名前のお店が近くに掲載されている時は、確認が済むまで旅行者に表示されないことがあります。",
    en: "When you save, we check the address on the map (the country/region stays the same). If a shop with the same name is listed nearby, your shop may not be shown to travelers until this is resolved.",
    "zh-TW": "地址會在儲存時於地圖上確認位置（國家・地區不會變更）。若附近已刊登同名的店家，在確認完成前，可能不會顯示給旅客。",
    ko: "주소는 저장할 때 지도상의 위치를 확인합니다(국가·지역은 변하지 않습니다). 같은 이름의 가게가 근처에 실려 있을 때는 확인이 끝날 때까지 여행자에게 표시되지 않을 수 있습니다."
  },
  store_identity_mobile_note: {
    ja: "主な活動エリアは、都道府県と市区町村で変更できます。住所を入力して保存すると、その住所で地図上の位置を確かめて、固定のお店として登録されます。",
    en: "You can change your main activity area by prefecture and city. If you enter an address and save, we will check its location on the map and register your shop as a fixed-location shop.",
    "zh-TW": "主要活動地區可依都道府縣與市區町村變更。若輸入地址並儲存，將於地圖上確認位置，並登記為固定店家。",
    ko: "주요 활동 지역은 도도부현과 시구정촌으로 변경할 수 있습니다. 주소를 입력해 저장하면 그 주소로 지도상의 위치를 확인해 고정된 가게로 등록됩니다."
  },
  store_identity_save_button: {
    ja: "変更を保存する",
    en: "Save changes",
    "zh-TW": "儲存變更",
    ko: "변경 사항 저장하기"
  },
  store_identity_cancel_button: {
    ja: "キャンセル",
    en: "Cancel",
    "zh-TW": "取消",
    ko: "취소"
  },
  store_identity_saved: {
    ja: "店舗・施設名と所在地を保存しました。お店のページのURLは変わりません。",
    en: "The name and location have been saved. The URL of your shop page stays the same.",
    "zh-TW": "已儲存店家・設施名稱與所在地。店家頁面的 URL 不會變更。",
    ko: "가게·시설명과 소재지를 저장했습니다. 가게 페이지의 URL은 변하지 않습니다."
  },
  store_identity_saved_duplicate: {
    ja: "保存しました。同じ名前のお店が近くに掲載されているため、公開の条件をご確認ください。",
    en: "Saved. A shop with the same name is listed nearby, so please check the publishing conditions.",
    "zh-TW": "已儲存。由於附近已刊登同名的店家，請確認公開的條件。",
    ko: "저장했습니다. 같은 이름의 가게가 근처에 실려 있으므로 공개 조건을 확인해 주세요."
  },
  store_identity_err_account_deleting: {
    ja: "退会の手続き中のため、変更できません。",
    en: "This can't be changed while your account closure is in progress.",
    "zh-TW": "退會手續進行中，無法變更。",
    ko: "탈퇴 절차 중이라 변경할 수 없습니다."
  },
  store_identity_err_conflict: {
    ja: "別の画面で内容が変わりました。ページを読み込み直してから、もう一度お試しください。",
    en: "The details were changed on another screen. Please reload the page and try again.",
    "zh-TW": "內容已在其他畫面變更。請重新載入頁面後再試一次。",
    ko: "다른 화면에서 내용이 바뀌었습니다. 페이지를 다시 불러온 뒤 시도해 주세요."
  },
  store_page_url_label: {
    ja: "お店のページのURL（アドレス）",
    en: "Your shop page (permanent URL)",
    "zh-TW": "店家頁面的 URL（網址）",
    ko: "가게 페이지의 URL(주소)"
  },
  store_page_copy_button: {
    ja: "URLをコピー",
    en: "Copy URL",
    "zh-TW": "複製 URL",
    ko: "URL 복사"
  },
  store_page_copied: {
    ja: "URLをコピーしました。",
    en: "URL copied.",
    "zh-TW": "已複製 URL。",
    ko: "URL을 복사했습니다."
  },
  store_page_copy_failed: {
    ja: "コピーできませんでした。上のURLを長押し・選択してコピーしてください。",
    en: "Couldn't copy. Please press and hold or select the URL above to copy it.",
    "zh-TW": "無法複製。請長按・選取上方的 URL 來複製。",
    ko: "복사할 수 없었습니다. 위 URL을 길게 누르거나 선택해 복사해 주세요."
  },
  store_page_note_published: {
    ja: "公開中です。このURLをLINE・Instagram・SNS・QRコードで共有できます。店舗・施設名・写真・紹介文を変えても、URLは変わりません。",
    en: "Published. You can share this URL on LINE, Instagram, other social media or as a QR code. It stays the same even if you change the name, photos or description.",
    "zh-TW": "目前公開中。您可以透過 LINE、Instagram、SNS、QR 碼分享此 URL。即使變更店家・設施名稱、照片、介紹文，URL 也不會改變。",
    ko: "공개 중입니다. 이 URL을 LINE·Instagram·SNS·QR 코드로 공유할 수 있습니다. 가게·시설명·사진·소개글을 바꿔도 URL은 변하지 않습니다."
  },
  store_page_note_draft: {
    ja: "公開されている間だけ、このURLでお店のページが開きます（今は開けません）。",
    en: "Your shop page opens at this URL only while it is published (it can't be opened right now).",
    "zh-TW": "只有在公開期間，才能透過此 URL 開啟店家頁面（目前無法開啟）。",
    ko: "공개되어 있는 동안만 이 URL로 가게 페이지가 열립니다(지금은 열 수 없습니다)."
  },
  store_page_placement_heading: {
    ja: "最後に1つだけ。あなたのページのURLを載せてください",
    en: "One last step: put your page URL where people look",
    "zh-TW": "最後一個步驟：請放上您頁面的 URL",
    ko: "마지막으로 하나만요. 당신의 페이지 URL을 실어 주세요"
  },
  store_page_placement_body: {
    ja: "あなたの専用ページができました。Googleマップ（ビジネスプロフィール）の「ウェブサイト」欄と、Instagram・LINEのプロフィールに、このURLを載せてください。お店を探した人が、そのまま「今日の情報」にたどり着けるようになります。",
    en: "Your dedicated page is ready. Please put this URL in the \"Website\" field of your Google Maps (Business Profile) listing and in your Instagram and LINE profiles, so people who find your shop can reach today's information directly.",
    "zh-TW": "您的專屬頁面已經完成。請將這個 URL 放在 Google 地圖（商家檔案）的「網站」欄位，以及 Instagram、LINE 的個人檔案中，讓找到您店家的人能直接看到「今天的資訊」。",
    ko: "당신의 전용 페이지가 완성됐습니다. Google 지도(비즈니스 프로필)의 「웹사이트」 칸과 Instagram·LINE 프로필에 이 URL을 실어 주세요. 가게를 찾은 사람이 그대로 「오늘의 정보」에 닿을 수 있게 됩니다."
  },
  store_page_placement_note: {
    ja: "検索結果への表示を保証するものではありません。載せておくと、お客様とGoogleの両方があなたのページを見つけやすくなります。",
    en: "This does not guarantee that your page will appear in search results. Putting the URL there makes your page easier for both customers and Google to find.",
    "zh-TW": "這並不保證您的頁面會出現在搜尋結果中。放上 URL 能讓顧客和 Google 都更容易找到您的頁面。",
    ko: "검색 결과에 표시되는 것을 보장하지는 않습니다. 실어 두면 고객과 Google 모두 당신의 페이지를 찾기 쉬워집니다."
  },
  store_page_placement_hint: {
    ja: "Googleマップの「ウェブサイト」欄やInstagram・LINEのプロフィールにこのURLを載せると、お店を探した人が直接たどり着けます。",
    en: "Put this URL in the \"Website\" field on Google Maps and in your Instagram and LINE profiles, so people who find your shop can reach this page directly.",
    "zh-TW": "將這個 URL 放在 Google 地圖的「網站」欄位及 Instagram、LINE 的個人檔案中，找到您店家的人就能直接來到這個頁面。",
    ko: "Google 지도의 「웹사이트」 칸이나 Instagram·LINE 프로필에 이 URL을 실으면 가게를 찾은 사람이 직접 닿을 수 있습니다."
  },
  store_management_pricing_note: {
    ja: "マチナウには、無料オーナーカード（無料）と、有料店舗カード（初月800円のみ（税込）、2か月目から月額300円（税込））があります。新規店舗登録も、掲載済み店舗の引き継ぎも、無料・有料のどちらも選べます。お店の新規登録と店舗情報の編集は、メールアドレスの確認だけでできます（下書きとして保存され、旅行者には表示されません）。お店を公開するには、本人確認のためのクレジットカード登録が必要です。無料オーナーカードは、店舗情報の入力と同意、本人確認のためのカード登録が済むと公開でき（写真3枚まで表示、専用アドレスなし、今だけ投稿は使えません）、有料店舗カードでは専用アドレスと今だけ投稿が使えます。アカウントの作成とカード登録だけでは料金はかからず（登録時0円）、無料の間は課金しません。有料への移行は、あなたの明示的な同意の後にだけ行います（有料の初回料金は、申し込んだ月の料金として請求します）。",
    en: "Machinau offers a free owner card (free) and a paid store card (¥800 for the first month only, then ¥300 per month from the second month, both tax included). Whether you register a new shop or take over a listed one, you can choose either the free or the paid card. You can register a new shop and edit its information with just email verification (saved as a draft, not shown to travelers). To publish your shop, you need to register a credit card to verify your identity. The free owner card can be published with just your consent and card registration (up to 3 photos shown, no dedicated address, no Just for Now posts), while the paid store card gives you a dedicated address and Just for Now posts. Creating an account and registering a card cost nothing (¥0 to register), and you are not charged while on the free card. Any move to a paid plan happens only after your explicit consent (the first paid fee is charged as part of the subscription month's fee).",
    "zh-TW": "Machinau 有免費店主卡（免費）與付費店家卡（首月僅 800 日圓（含稅）、第二個月起每月 300 日圓（含稅））。新註冊店家或接手已刊登店家，都可選擇免費或付費。只需驗證電子郵件即可新註冊店家並編輯店家資訊（以草稿儲存，不會向旅客顯示）。若要公開店家，需要為確認本人身分註冊信用卡。免費店主卡只需同意並註冊信用卡即可公開（最多顯示 3 張照片、無專屬網址、不能使用「今日限定」投稿），付費店家卡則可使用專屬網址與「今日限定」投稿。建立帳戶及註冊信用卡不收費（登錄時 0 日圓），免費期間不收費。轉為付費只會在您明確同意之後進行（首次付費費用將作為申請當月的費用收費）。",
    ko: "Machinau에는 무료 오너 카드(무료)와 유료 가게 카드(첫 달은 800엔만(세금 포함), 2개월째부터 월 300엔(세금 포함))가 있습니다. 신규 가게 등록도, 이미 실린 가게의 인수인계도 무료·유료 중 어느 쪽이든 선택할 수 있습니다. 가게 신규 등록과 가게 정보 편집은 이메일 주소 확인만으로 할 수 있습니다(임시 저장으로 저장되며 여행자에게 표시되지 않습니다). 가게를 공개하려면 본인 확인을 위한 신용카드 등록이 필요합니다. 무료 오너 카드는 가게 정보 입력과 동의, 본인 확인을 위한 카드 등록이 끝나면 공개할 수 있고(사진 3장까지 표시, 전용 주소 없음, 지금만 게시물은 사용할 수 없음), 유료 가게 카드에서는 전용 주소와 지금만 게시물을 사용할 수 있습니다. 계정 생성과 카드 등록만으로는 요금이 들지 않으며(등록 시 0엔), 무료인 동안은 청구하지 않습니다. 유료로 전환하는 것은 당신의 명시적인 동의 후에만 합니다(유료 첫 요금은 신청한 달의 요금으로 청구합니다)."
  },

  store_profile_description_label: {
    ja: "紹介文",
    en: "Description",
    "zh-TW": "介紹文",
    ko: "소개글"
  },

  store_profile_description_placeholder: {
    ja: "久茂地の小さな食堂です。平日のランチは近所で働く人にも人気で、夜は地元の食材の一品料理が中心です。",
    en: "A small diner in Kumoji. Weekday lunches are popular with people working nearby, and in the evening we mainly serve dishes made with local ingredients.",
    "zh-TW": "位於久茂地的小食堂。平日的午餐深受附近上班族歡迎，晚上則以使用在地食材的一品料理為主。",
    ko: "구모지의 작은 식당입니다. 평일 점심은 근처에서 일하는 사람들에게도 인기 있고, 저녁에는 지역 식재료를 쓴 일품 요리가 중심입니다."
  },
  store_profile_description_hint: {
    ja: "お店の特徴や、お客さんに知ってほしいことを書いてください（1,000文字まで）。何のお店か、おすすめは何か、どんなときに使えるか、を書くと伝わります。",
    en: "Write what makes your shop special and what customers should know (up to 1,000 characters). It helps to say what kind of shop it is, what you recommend, and when people can enjoy it.",
    "zh-TW": "請寫下店家的特色與希望顧客知道的內容（最多 1,000 字）。寫明這是什麼樣的店家、推薦什麼、適合什麼時候使用，會更容易傳達。",
    ko: "가게의 특징이나 고객에게 알리고 싶은 것을 써 주세요(1,000자까지). 어떤 가게인지, 추천은 무엇인지, 어떤 때 이용할 수 있는지를 쓰면 잘 전달됩니다."
  },

  store_profile_hours_heading: {
    ja: "営業時間",
    en: "Opening hours",
    "zh-TW": "營業時間",
    ko: "영업시간"
  },

  store_profile_hours_enable: {
    ja: "営業時間を設定する",
    en: "Set opening hours",
    "zh-TW": "設定營業時間",
    ko: "영업시간 설정하기"
  },

  store_profile_hours_hint: {
    ja: "曜日ごとに最大2つの時間帯を設定できます。閉店が翌日になる場合は、そのまま翌日の時刻を入れてください（例：18:00〜02:00）。",
    en: "You can set up to two time ranges per day. If you close after midnight, enter the next-day time as is (e.g. 18:00–02:00).",
    "zh-TW": "每個星期最多可設定 2 個時段。若打烊時間為隔日，請直接輸入隔日的時間（例：18:00〜02:00）。",
    ko: "요일마다 최대 2개의 시간대를 설정할 수 있습니다. 마감이 다음 날이 되는 경우 그대로 다음 날 시각을 넣어 주세요(예: 18:00〜02:00)."
  },

// 全点検No.16｜臨時休業・臨時営業時間の入力(編集画面)。
  store_profile_special_hours_heading: {
    ja: "臨時休業・臨時営業時間",
    en: "Temporary closures & special hours",
    "zh-TW": "臨時公休・臨時營業時間",
    ko: "임시 휴업·임시 영업시간"
  },

  store_profile_special_hours_hint1: {
    ja: "その日だけ営業時間と違う日に使います。過ぎた日付は自動で消えます。",
    en: "Use this for days when your hours differ. Past dates are removed automatically.",
    "zh-TW": "用於營業時間與平常不同的日期。過去的日期會自動消失。",
    ko: "그날만 영업시간과 다른 날에 사용합니다. 지난 날짜는 자동으로 사라집니다."
  },

  store_profile_special_hours_hint2: {
    ja: "臨時休業は、その日に始まる営業が休みになります。",
    en: "A temporary closure closes the business that would start that day.",
    "zh-TW": "臨時公休是指當天開始的營業休息。",
    ko: "임시 휴업은 그날 시작하는 영업이 쉬는 것이 됩니다."
  },

  store_profile_special_hours_add: {
    ja: "＋ 日付を追加",
    en: "+ Add a date",
    "zh-TW": "＋ 新增日期",
    ko: "＋ 날짜 추가"
  },

  store_profile_special_hours_closed: {
    ja: "休業",
    en: "Closed",
    "zh-TW": "公休",
    ko: "휴업"
  },

  store_profile_special_hours_change: {
    ja: "時間を変更",
    en: "Change hours",
    "zh-TW": "變更時間",
    ko: "시간 변경"
  },

  store_profile_special_hours_remove: {
    ja: "削除",
    en: "Remove",
    "zh-TW": "刪除",
    ko: "삭제"
  },

  store_profile_special_hours_date_label: {
    ja: "日付",
    en: "Date",
    "zh-TW": "日期",
    ko: "날짜"
  },

  store_profile_special_hours_type_label: {
    ja: "内容",
    en: "Type",
    "zh-TW": "內容",
    ko: "내용"
  },

  store_profile_err_special_hours: {
    ja: "臨時休業・臨時営業時間の入力を確認してください（同じ日付は1件まで、最大20件、1年先までです）",
    en: "Please check the temporary closure / special hours entries (one per date, up to 20, within one year).",
    "zh-TW": "請確認臨時公休・臨時營業時間的輸入（同一日期最多 1 件、最多 20 件、一年以內）",
    ko: "임시 휴업·임시 영업시간 입력을 확인해 주세요(같은 날짜는 1건까지, 최대 20건, 1년 뒤까지입니다)"
  },

  store_profile_preview_today_status: {
    ja: "今日の表示",
    en: "Shown today",
    "zh-TW": "今天的顯示",
    ko: "오늘 표시"
  },

  store_profile_hours_note_label: {
    ja: "営業時間の補足",
    en: "Note on opening hours",
    "zh-TW": "營業時間補充說明",
    ko: "영업시간 보충 설명"
  },

  store_profile_hours_note_hint: {
    ja: "例：祝日は不定休、ラストオーダー21:30（100文字まで）",
    en: "e.g. Irregular holidays, last order 21:30 (up to 100 characters)",
    "zh-TW": "例：國定假日不定期公休、最後點餐 21:30（最多 100 字）",
    ko: "예: 공휴일은 비정기 휴무, 라스트 오더 21:30(100자까지)"
  },

  store_profile_preview_heading: {
    ja: "プレビュー（公開したときの見え方）",
    en: "Preview (how it looks when published)",
    "zh-TW": "預覽（公開時的顯示方式）",
    ko: "미리보기(공개했을 때의 모습)"
  },

  store_profile_preview_note: {
    ja: "上の入力に合わせて、その場で変わります。保存する前の内容も出るので、公開したときの見え方を確認しながら直せます。並び順は実際の公開ページと同じです。",
    en: "It updates as you type in the fields above, including changes you have not saved yet, so you can fix things while checking how the published page will look. Sections are in the same order as the real page.",
    "zh-TW": "會依上方的輸入即時變更。尚未儲存的內容也會顯示，因此可以一邊確認公開時的顯示方式一邊修改。排列順序與實際公開頁面相同。",
    ko: "위 입력에 맞춰 그 자리에서 바뀝니다. 저장 전 내용도 나오므로 공개했을 때의 모습을 확인하면서 고칠 수 있습니다. 순서는 실제 공개 페이지와 같습니다."
  },

  store_profile_preview_empty: {
    ja: "まだ表示できる内容がありません。写真と紹介文を入れると、ここに表示されます。",
    en: "Nothing to show yet. Add a photo and a description and they will appear here.",
    "zh-TW": "目前沒有可顯示的內容。加入照片與介紹文後，就會顯示在這裡。",
    ko: "아직 표시할 내용이 없습니다. 사진과 소개글을 넣으면 여기에 표시됩니다."
  },

  store_profile_preview_about: {
    ja: "お店・施設の紹介",
    en: "About",
    "zh-TW": "店家・設施介紹",
    ko: "가게·시설 소개"
  },

  store_profile_preview_photos: {
    ja: "写真",
    en: "Photos",
    "zh-TW": "照片",
    ko: "사진"
  },

  store_profile_preview_story: {
    ja: "こだわり・ストーリー",
    en: "Our story",
    "zh-TW": "堅持・故事",
    ko: "고집·스토리"
  },

  store_profile_preview_menu: {
    ja: "メニュー・商品",
    en: "Menu & items",
    "zh-TW": "菜單・商品",
    ko: "메뉴·상품"
  },

  store_profile_preview_hours: {
    ja: "営業時間",
    en: "Opening hours",
    "zh-TW": "營業時間",
    ko: "영업시간"
  },

  store_profile_preview_hours_draft: {
    ja: "営業時間は入力中です。保存できる形になると、ここに表示されます。",
    en: "Opening hours are still being entered. They will appear here once they are complete.",
    "zh-TW": "營業時間尚在輸入中。成為可儲存的形式後，就會顯示在這裡。",
    ko: "영업시간을 입력 중입니다. 저장할 수 있는 형태가 되면 여기에 표시됩니다."
  },

  store_profile_preview_location: {
    ja: "所在地",
    en: "Location",
    "zh-TW": "所在地",
    ko: "소재지"
  },

  store_profile_preview_info: {
    ja: "お店の情報",
    en: "Shop info",
    "zh-TW": "店家資訊",
    ko: "가게 정보"
  },

  store_profile_preview_contact: {
    ja: "電話・予約・SNS",
    en: "Phone, bookings & social",
    "zh-TW": "電話・預約・SNS",
    ko: "전화·예약·SNS"
  },

  store_profile_category_hint: {
    ja: "お店の種類です。お店のページと、一覧のカードに表示されます。",
    en: "The type of your shop. Shown on your shop page and on listing cards.",
    "zh-TW": "這是店家的類型。會顯示在店家頁面與列表的卡片上。",
    ko: "가게의 종류입니다. 가게 페이지와 목록 카드에 표시됩니다."
  },

  store_profile_contact_hint: {
    ja: "電話番号・予約ページ・SNSは、お店のページの「電話・予約・SNS」に出ます。お客さんがそのまま電話や予約に進めます。",
    en: "Your phone number, booking page and social links appear under \"Phone, bookings & social\" on your page, so customers can call or book right away.",
    "zh-TW": "電話號碼・預約頁面・SNS 會顯示在店家頁面的「電話・預約・SNS」。顧客可以直接撥打電話或進行預約。",
    ko: "전화번호·예약 페이지·SNS는 가게 페이지의 「전화·예약·SNS」에 나옵니다. 고객이 그대로 전화나 예약으로진행할 수 있습니다."
  },

  store_profile_payment_hint: {
    ja: "お店のページの「お店の情報」に、選んだ支払い方法が表示されます。",
    en: "The payment methods you select appear under \"Shop info\" on your page.",
    "zh-TW": "您選擇的付款方式會顯示在店家頁面的「店家資訊」。",
    ko: "가게 페이지의 「가게 정보」에 선택한 결제 방법이 표시됩니다."
  },

  store_profile_day_mon: {
    ja: "月曜日",
    en: "Monday",
    "zh-TW": "星期一",
    ko: "월요일"
  },

  store_profile_day_tue: {
    ja: "火曜日",
    en: "Tuesday",
    "zh-TW": "星期二",
    ko: "화요일"
  },

  store_profile_day_wed: {
    ja: "水曜日",
    en: "Wednesday",
    "zh-TW": "星期三",
    ko: "수요일"
  },

  store_profile_day_thu: {
    ja: "木曜日",
    en: "Thursday",
    "zh-TW": "星期四",
    ko: "목요일"
  },

  store_profile_day_fri: {
    ja: "金曜日",
    en: "Friday",
    "zh-TW": "星期五",
    ko: "금요일"
  },

  store_profile_day_sat: {
    ja: "土曜日",
    en: "Saturday",
    "zh-TW": "星期六",
    ko: "토요일"
  },

  store_profile_day_sun: {
    ja: "日曜日",
    en: "Sunday",
    "zh-TW": "星期日",
    ko: "일요일"
  },

  store_profile_day_closed: {
    ja: "定休日",
    en: "Closed",
    "zh-TW": "公休日",
    ko: "정기 휴무일"
  },

  store_profile_day_allday: {
    ja: "24時間",
    en: "Open 24 hours",
    "zh-TW": "24 小時",
    ko: "24시간"
  },

  store_profile_add_range: {
    ja: "＋ 時間帯を追加",
    en: "+ Add time range",
    "zh-TW": "＋ 新增時段",
    ko: "＋ 시간대 추가"
  },

  store_profile_contact_heading: {
    ja: "連絡先・リンク",
    en: "Contact & links",
    "zh-TW": "聯絡方式・連結",
    ko: "연락처·링크"
  },

  store_profile_phone_label: {
    ja: "電話番号",
    en: "Phone number",
    "zh-TW": "電話號碼",
    ko: "전화번호"
  },

  store_profile_website_label: {
    ja: "Webサイト",
    en: "Website",
    "zh-TW": "網站",
    ko: "웹사이트"
  },

  store_profile_reservation_label: {
    ja: "予約ページのURL（任意）",
    en: "Reservation page URL (optional)",
    "zh-TW": "預約頁面網址（選填）",
    ko: "예약 페이지 URL(선택)"
  },

  store_profile_reservation_hint: {
    ja: "食べログや自店の予約フォームなど、予約できるページのURLです。マチナウに予約の機能はありません。なければ空欄でOKです。",
    en: "The URL of a page where customers can make a reservation, such as a booking site or your own reservation form. Machinau itself has no reservation feature. Leave it blank if you don't have one.",
    "zh-TW": "可以預約的頁面網址，例如訂位網站或您自家的預約表單。Machinau 本身沒有預約功能。沒有的話留空即可。",
    ko: "맛집 사이트나 자체 예약 양식 등 예약할 수 있는 페이지의 URL입니다. Machinau에는 예약 기능이 없습니다. 없으면 빈칸으로 두셔도 됩니다."
  },

  store_profile_shop_label: {
    ja: "購入ページのURL（任意）",
    en: "Online shop URL (optional)",
    "zh-TW": "購物頁面網址（選填）",
    ko: "구매 페이지 URL(선택)"
  },

  store_profile_shop_hint: {
    ja: "BASEやminne、自店のネットショップなど、購入できるページのURLです。入力すると店舗ページに「購入はこちら」ボタンが出て、今の外部ショップをそのまま使えます。マチナウ内決済はハンドメイド・工房カテゴリ限定で試験導入中です（注文は管理画面の注文一覧で確認できます）。どちらも使わない場合は、空欄で構いません。",
    en: "The URL of a page where customers can buy, such as BASE, minne, or your own online shop. If you enter it, a \u201cBuy online\u201d button will appear on your store page, and you can keep using your current external shop as is. Payments within Machinau are being introduced on a trial basis for the handmade / workshop category only (orders can be checked in the order list on your management screen). If you use neither, you can leave this blank.",
    "zh-TW": "可以購買的頁面網址，例如 BASE、minne 或您自家的網路商店。輸入後，店家頁面會顯示「前往購買」按鈕，您可以繼續使用目前的外部商店。Machinau 站內付款目前僅限手作・工房類別試行導入中（訂單可在管理畫面的訂單列表中確認）。如果兩者都不使用，留空即可。",
    ko: "BASE나 minne, 자체 온라인 상점 등 구매할 수 있는 페이지의 URL입니다. 입력하면 가게 페이지에 「구매는 여기에서」 버튼이 나오고, 지금의 외부 상점을 그대로 사용할 수 있습니다. Machinau 내 결제는 핸드메이드·공방 카테고리에 한해 시범 도입 중입니다(주문은 관리 화면의 주문 목록에서 확인할 수 있습니다). 둘 다 사용하지 않는 경우 빈칸으로 두셔도 됩니다."
  },

  store_profile_social_label: {
    ja: "SNS（最大3件）",
    en: "Social media (up to 3)",
    "zh-TW": "SNS（最多 3 件）",
    ko: "SNS(최대 3건)"
  },

  store_profile_social_add: {
    ja: "＋ SNSを追加",
    en: "+ Add social media",
    "zh-TW": "＋ 新增 SNS",
    ko: "＋ SNS 추가"
  },

  store_profile_social_hint: {
    ja: "SNSの種類を選んで、ページのURLを入れてください。",
    en: "Choose the type and enter the page URL.",
    "zh-TW": "請選擇 SNS 的類型，並輸入頁面的 URL。",
    ko: "SNS 종류를 선택하고 페이지 URL을 넣어 주세요."
  },

  store_profile_social_remove: {
    ja: "削除",
    en: "Remove",
    "zh-TW": "刪除",
    ko: "삭제"
  },

  store_profile_social_instagram: {
    ja: "Instagram",
    en: "Instagram",
    "zh-TW": "Instagram",
    ko: "Instagram"
  },

  store_profile_social_x: {
    ja: "X",
    en: "X",
    "zh-TW": "X",
    ko: "X"
  },

  store_profile_social_facebook: {
    ja: "Facebook",
    en: "Facebook",
    "zh-TW": "Facebook",
    ko: "Facebook"
  },

  store_profile_social_tiktok: {
    ja: "TikTok",
    en: "TikTok",
    "zh-TW": "TikTok",
    ko: "TikTok"
  },

  store_profile_social_youtube: {
    ja: "YouTube",
    en: "YouTube",
    "zh-TW": "YouTube",
    ko: "YouTube"
  },

  store_profile_social_threads: {
    ja: "Threads",
    en: "Threads",
    "zh-TW": "Threads",
    ko: "Threads"
  },

  store_profile_social_line: {
    ja: "LINE",
    en: "LINE",
    "zh-TW": "LINE",
    ko: "LINE"
  },

  store_profile_social_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },

  store_profile_payment_heading: {
    ja: "支払い方法",
    en: "Payment methods",
    "zh-TW": "付款方式",
    ko: "결제 방법"
  },

  store_profile_payment_cash: {
    ja: "現金",
    en: "Cash",
    "zh-TW": "現金",
    ko: "현금"
  },

  store_profile_payment_card: {
    ja: "クレジットカード",
    en: "Credit card",
    "zh-TW": "信用卡",
    ko: "신용카드"
  },

  store_profile_payment_qr: {
    ja: "QRコード決済",
    en: "QR code payment",
    "zh-TW": "QR 碼付款",
    ko: "QR 코드 결제"
  },

  store_profile_save_button: {
    ja: "下書きを保存する",
    en: "Save draft",
    "zh-TW": "儲存草稿",
    ko: "임시 저장하기"
  },

  store_profile_reload_button: {
    ja: "最新の内容を読み込む",
    en: "Load the latest version",
    "zh-TW": "載入最新內容",
    ko: "최신 내용 불러오기"
  },

  store_profile_back_to_account: {
    ja: "← 店舗・施設アカウントへ戻る",
    en: "← Back to your business account",
    "zh-TW": "← 返回店家・設施帳號",
    ko: "← 가게·시설 계정으로 돌아가기"
  },

  store_profile_saved: {
    ja: "下書きを保存しました。まだ旅行者には表示されません。",
    en: "Draft saved. It is not shown to travelers yet.",
    "zh-TW": "已儲存草稿。目前尚未顯示給旅客。",
    ko: "임시 저장했습니다. 아직 여행자에게 표시되지 않습니다."
  },

  store_profile_not_editable_pending_review: {
    ja: "この店舗・施設は運営が確認中のため、まだ編集できません。",
    en: "This shop or facility is under review, so it can't be edited yet.",
    "zh-TW": "此店家・設施正由營運團隊確認中，目前無法編輯。",
    ko: "이 가게·시설은 운영팀이 확인 중이라 아직 편집할 수 없습니다."
  },

  store_profile_not_editable_rejected: {
    ja: "この店舗・施設の登録はご利用いただけないため、編集できません。",
    en: "This registration can't be used, so it can't be edited.",
    "zh-TW": "此店家・設施的註冊無法使用，因此無法編輯。",
    ko: "이 가게·시설 등록은 이용할 수 없어 편집할 수 없습니다."
  },

  store_profile_not_editable_suspended: {
    ja: "この店舗・施設は停止中のため、編集できません。",
    en: "This shop or facility is suspended, so it can't be edited.",
    "zh-TW": "此店家・設施已停止使用，因此無法編輯。",
    ko: "이 가게·시설은 중지 중이라 편집할 수 없습니다."
  },

  store_profile_not_editable_other: {
    ja: "この店舗・施設は現在編集できません。",
    en: "This shop or facility can't be edited right now.",
    "zh-TW": "此店家・設施目前無法編輯。",
    ko: "이 가게·시설은 현재 편집할 수 없습니다."
  },

  store_profile_not_editable_plan: {
    ja: "このお店の店舗情報は、今の状態では保存・編集できません。無料オーナーカードでも店舗情報の編集はできます。状態を確認してから、もう一度お試しください。",
    en: "This shop information cannot be saved or edited in its current state. Editing is available on the free owner card as well. Please check the status and try again.",
    "zh-TW": "此店家的資訊在目前狀態下無法儲存與編輯。免費店主卡也可以編輯店家資訊。請確認狀態後再試一次。",
    ko: "이 가게의 가게 정보는 지금 상태에서는 저장·편집할 수 없습니다. 무료 오너 카드에서도 가게 정보 편집은 할 수 있습니다. 상태를 확인한 뒤 다시 시도해 주세요."
  },

  store_profile_err_not_editable: {
    ja: "この店舗・施設は現在編集できません。",
    en: "This shop or facility can't be edited right now.",
    "zh-TW": "此店家・設施目前無法編輯。",
    ko: "이 가게·시설은 현재 편집할 수 없습니다."
  },

  store_profile_err_conflict: {
    ja: "別の画面で先に保存されています。最新の内容を読み込んでから、もう一度保存してください。",
    en: "This was saved from another screen first. Please load the latest version, then save again.",
    "zh-TW": "已先在其他畫面儲存。請載入最新內容後，再儲存一次。",
    ko: "다른 화면에서 먼저 저장되었습니다. 최신 내용을 불러온 뒤 다시 저장해 주세요."
  },

  store_profile_err_content: {
    ja: "掲載できない表現が含まれている可能性があります。紹介文・営業時間の補足を見直してください。",
    en: "The text may contain content that can't be published. Please review the description and the opening-hours note.",
    "zh-TW": "可能包含無法刊登的表現。請重新檢視介紹文・營業時間的補充說明。",
    ko: "실릴 수 없는 표현이 포함되어 있을 수 있습니다. 소개글·영업시간 보충 설명을 다시 살펴봐 주세요."
  },

  store_profile_err_safety_unavailable: {
    ja: "ただいま内容を確認できないため、保存できませんでした。時間をおいてお試しください。",
    en: "We can't check the content right now, so it was not saved. Please try again later.",
    "zh-TW": "目前無法確認內容，因此無法儲存。請稍後再試。",
    ko: "현재 내용을 확인할 수 없어 저장하지 못했습니다. 잠시 후 시도해 주세요."
  },

  store_profile_err_description: {
    ja: "紹介文は1,000文字以内で入力してください。",
    en: "Please keep the description within 1,000 characters.",
    "zh-TW": "介紹文請在 1,000 字以內輸入。",
    ko: "소개글은 1,000자 이내로 입력해 주세요."
  },

  store_profile_err_phone: {
    ja: "電話番号の形式を確認してください。",
    en: "Please check the phone number format.",
    "zh-TW": "請確認電話號碼的格式。",
    ko: "전화번호 형식을 확인해 주세요."
  },

  store_profile_err_website: {
    ja: "WebサイトのURLを確認してください（https:// から始まるURL）。",
    en: "Please check the website URL (starting with https://).",
    "zh-TW": "請確認網站的 URL（以 https:// 開頭的 URL）。",
    ko: "웹사이트 URL을 확인해 주세요(https:// 로 시작하는 URL)."
  },

  store_profile_err_reservation: {
    ja: "予約ページのURLを確認してください（https:// から始まるURL）。",
    en: "Please check the reservation page URL (starting with https://).",
    "zh-TW": "請確認預約頁面的 URL（以 https:// 開頭的 URL）。",
    ko: "예약 페이지 URL을 확인해 주세요(https:// 로 시작하는 URL)."
  },

  store_profile_err_shop: {
    ja: "購入ページのURLを確認してください（https:// から始まるURL）。",
    en: "Please check the online shop URL (starting with https://).",
    "zh-TW": "請確認購物頁面的 URL（以 https:// 開頭的 URL）。",
    ko: "구매 페이지 URL을 확인해 주세요(https:// 로 시작하는 URL)."
  },

  store_profile_err_social: {
    ja: "SNSのURLを確認してください（https:// から始まるURL、最大3件）。",
    en: "Please check the social media URLs (starting with https://, up to 3).",
    "zh-TW": "請確認 SNS 的 URL（以 https:// 開頭的 URL，最多 3 件）。",
    ko: "SNS URL을 확인해 주세요(https:// 로 시작하는 URL, 최대 3건)."
  },

  store_profile_err_hours_note: {
    ja: "営業時間の補足は1行・100文字以内で入力してください。",
    en: "Please keep the opening-hours note to one line and 100 characters.",
    "zh-TW": "營業時間的補充說明請在 1 行・100 字以內輸入。",
    ko: "영업시간 보충 설명은 1줄·100자 이내로 입력해 주세요."
  },

  store_profile_err_hours: {
    ja: "営業時間を確認してください。開始と終了の両方を入れ、時間帯が重ならないようにしてください。定休日は「定休日」を選んでください。",
    en: "Please check the opening hours. Enter both start and end, without overlapping ranges. For days off, choose \"Closed\".",
    "zh-TW": "請確認營業時間。請輸入開始與結束兩者，並避免時段重疊。公休日請選擇「公休日」。",
    ko: "영업시간을 확인해 주세요. 시작과 종료를 모두 넣고 시간대가 겹치지 않게 해 주세요. 정기 휴무일은 「정기 휴무일」을 선택해 주세요."
  },

  store_profile_edit_link: {
    ja: "店舗カードの編集・申し込み",
    en: "Edit store card / subscribe",
    "zh-TW": "店家卡片的編輯・申請",
    ko: "가게 카드 편집·신청"
  },

  store_feature_parking: {
    ja: "駐車場あり",
    en: "Parking",
    "zh-TW": "有停車場",
    ko: "주차장 있음"
  },

  store_feature_free_wifi: {
    ja: "無料Wi-Fi",
    en: "Free Wi-Fi",
    "zh-TW": "免費 Wi-Fi",
    ko: "무료 Wi-Fi"
  },

  store_feature_power_outlets: {
    ja: "電源あり",
    en: "Power outlets",
    "zh-TW": "有電源插座",
    ko: "전원 있음"
  },

  store_feature_wheelchair_accessible: {
    ja: "車いす対応",
    en: "Wheelchair accessible",
    "zh-TW": "輪椅友善",
    ko: "휠체어 대응"
  },

  store_feature_kid_friendly: {
    ja: "子ども連れ歓迎",
    en: "Kid-friendly",
    "zh-TW": "歡迎兒童同行",
    ko: "어린이 동반 환영"
  },

  store_feature_pet_friendly: {
    ja: "ペット同伴可",
    en: "Pet-friendly",
    "zh-TW": "可攜帶寵物",
    ko: "반려동물 동반 가능"
  },

  store_feature_dine_in: {
    ja: "店内飲食",
    en: "Dine-in",
    "zh-TW": "店內用餐",
    ko: "매장 내 식사"
  },

  store_feature_takeout: {
    ja: "テイクアウト",
    en: "Takeout",
    "zh-TW": "外帶",
    ko: "테이크아웃"
  },

  store_feature_delivery: {
    ja: "配送・デリバリー",
    en: "Delivery",
    "zh-TW": "配送・外送",
    ko: "배송·딜리버리"
  },

  store_feature_store_pickup: {
    ja: "店頭受取",
    en: "In-store pickup",
    "zh-TW": "店面取貨",
    ko: "매장 수령"
  },

  store_feature_tax_free: {
    ja: "免税対応",
    en: "Tax-free shopping",
    "zh-TW": "提供免稅",
    ko: "면세 대응"
  },
  store_profile_feature_group_dining: {
    ja: "食べ方・受け取り",
    en: "Dining & takeout",
    "zh-TW": "用餐方式・取貨",
    ko: "먹는 방식·받는 방식"
  },
  store_profile_feature_group_seats: {
    ja: "席",
    en: "Seating",
    "zh-TW": "座位",
    ko: "좌석"
  },
  store_profile_feature_group_parking: {
    ja: "駐車場",
    en: "Parking",
    "zh-TW": "停車場",
    ko: "주차장"
  },
  store_profile_feature_group_kids: {
    ja: "子ども連れ",
    en: "With children",
    "zh-TW": "兒童同行",
    ko: "아이 동반"
  },
  store_profile_feature_group_smoking: {
    ja: "たばこ",
    en: "Smoking",
    "zh-TW": "香菸",
    ko: "흡연"
  },
  store_profile_feature_group_facilities: {
    ja: "設備",
    en: "Facilities",
    "zh-TW": "設備",
    ko: "시설"
  },
  store_profile_feature_group_lodging: {
    ja: "宿泊",
    en: "Lodging",
    "zh-TW": "住宿",
    ko: "숙박"
  },
  store_profile_feature_group_other: {
    ja: "予約・その他",
    en: "Reservations & other",
    "zh-TW": "預約・其他",
    ko: "예약·기타"
  },
  store_profile_save_all_note: {
    ja: "押すと、このページの内容すべてが下書きとして保存されます。",
    en: "Pressing this saves everything on this page as a draft.",
    "zh-TW": "按下後，此頁面的所有內容都會儲存為草稿。",
    ko: "누르면 이 페이지의 모든 내용이 임시 저장됩니다."
  },
  store_profile_save_all_note_published: {
    ja: "押すと、このページの内容すべてが保存され、公開中の表示にも反映されます。",
    en: "Pressing this saves everything on this page and updates your published listing.",
    "zh-TW": "按下後，此頁面的所有內容都會儲存，並反映到公開中的顯示。",
    ko: "누르면 이 페이지의 모든 내용이 저장되고, 공개 중인 표시에도 반영됩니다."
  },
  error_support_code: {
    ja: "（お問い合わせの際は、このコードをお伝えください：{CODE}）",
    en: "(If you contact us, please mention this code: {CODE})",
    "zh-TW": "（聯絡我們時，請告知此代碼：{CODE}）",
    ko: "(문의하실 때는 이 코드를 알려 주세요: {CODE})"
  },
  board_rules_heading: {
    ja: "掲示板のルール",
    en: "Board rules",
    "zh-TW": "留言板規則",
    ko: "게시판 규칙"
  },
  board_rules_body: {
    ja: "投稿は安全確認で問題がなければすぐに掲載されます。安全・災害・交通に関する内容などは、確認してから掲載します。個人情報（住所・電話番号など）、宣伝・勧誘、他の人を傷つける表現は掲載しません。一般の投稿ではURLは使えません。気になる投稿を見つけたら、お問い合わせから教えてください。",
    en: "Posts that pass the safety check appear right away. Posts about safety, disasters, or traffic, and others that need a closer look, appear after review. Personal information (addresses, phone numbers, etc.), advertising or solicitation, and hurtful language will not be posted. URLs cannot be used in general posts. If you see a post that concerns you, please let us know via the contact page.",
    "zh-TW": "投稿通過安全確認後會立即刊登。涉及安全、災害、交通等內容，將經確認後刊登。個人資訊（地址、電話號碼等）、宣傳・招攬，以及傷害他人的表現都不會刊登。一般投稿無法使用網址。若看到令您在意的投稿，請透過聯絡頁面告訴我們。",
    ko: "게시물은 안전 확인에 문제가 없으면 바로 게재됩니다. 안전·재해·교통에 관한 내용 등은 확인한 뒤 게재합니다. 개인정보(주소·전화번호 등), 홍보·권유, 다른 사람을 상처 입히는 표현은 게재하지 않습니다. 일반 게시물에서는 URL을 사용할 수 없습니다. 신경 쓰이는 게시물을 발견하면 문의하기를 통해 알려 주세요."
  },
  board_report_link: {
    ja: "気になる投稿を運営に知らせる",
    en: "Report a post to the operator",
    "zh-TW": "向營運方反映在意的投稿",
    ko: "신경 쓰이는 게시물을 운영자에게 알리기"
  },
  store_feature_parking_free: {
    ja: "無料駐車場",
    en: "Free parking",
    "zh-TW": "免費停車場",
    ko: "무료 주차장"
  },
  store_feature_parking_paid: {
    ja: "有料駐車場",
    en: "Paid parking",
    "zh-TW": "付費停車場",
    ko: "유료 주차장"
  },
  store_feature_barrier_free: {
    ja: "バリアフリー対応",
    en: "Barrier-free access",
    "zh-TW": "無障礙友善",
    ko: "배리어프리 대응"
  },
  store_feature_no_smoking: {
    ja: "禁煙",
    en: "No smoking",
    "zh-TW": "禁菸",
    ko: "금연"
  },
  store_feature_smoking: {
    ja: "喫煙",
    en: "Smoking",
    "zh-TW": "可吸菸",
    ko: "흡연 가능"
  },
  store_feature_table_seats: {
    ja: "テーブル席",
    en: "Table seating",
    "zh-TW": "桌席",
    ko: "테이블석"
  },
  store_feature_counter_seats: {
    ja: "カウンター席",
    en: "Counter seating",
    "zh-TW": "吧檯座位",
    ko: "카운터석"
  },
  store_feature_terrace_seats: {
    ja: "テラス席",
    en: "Terrace seating",
    "zh-TW": "露台座位",
    ko: "테라스석"
  },
  store_feature_tatami_seats: {
    ja: "畳席",
    en: "Tatami seating",
    "zh-TW": "榻榻米座位",
    ko: "다다미석"
  },
  store_feature_private_room: {
    ja: "個室",
    en: "Private room",
    "zh-TW": "包廂",
    ko: "개실"
  },
  store_feature_kids_menu: {
    ja: "キッズメニュー",
    en: "Kids menu",
    "zh-TW": "兒童菜單",
    ko: "키즈 메뉴"
  },
  store_feature_baby_chair: {
    ja: "ベビーチェア",
    en: "Baby chairs",
    "zh-TW": "嬰兒椅",
    ko: "베이비 체어"
  },
  store_feature_diaper_changing: {
    ja: "おむつ替えスペース",
    en: "Diaper changing space",
    "zh-TW": "尿布更換空間",
    ko: "기저귀 교환 공간"
  },
  store_feature_reservations_ok: {
    ja: "予約可",
    en: "Reservations accepted",
    "zh-TW": "可預約",
    ko: "예약 가능"
  },
  store_feature_private_rental: {
    ja: "貸切可",
    en: "Private hire available",
    "zh-TW": "可包場",
    ko: "대관 가능"
  },
  store_feature_english_menu: {
    ja: "英語メニュー",
    en: "English menu",
    "zh-TW": "英文菜單",
    ko: "영어 메뉴"
  },
  store_feature_allergy_friendly: {
    ja: "アレルギー対応",
    en: "Allergy information available",
    "zh-TW": "提供過敏資訊",
    ko: "알레르기 대응"
  },
  store_feature_shared_kitchen: {
    ja: "共用キッチン",
    en: "Shared kitchen",
    "zh-TW": "共用廚房",
    ko: "공용 주방"
  },
  store_feature_laundry: {
    ja: "洗濯機あり",
    en: "Laundry",
    "zh-TW": "有洗衣機",
    ko: "세탁기 있음"
  },
  store_feature_shared_bath: {
    ja: "共用シャワー・バス",
    en: "Shared shower & bath",
    "zh-TW": "共用淋浴・浴室",
    ko: "공용 샤워·욕실"
  },
  store_feature_meals_available: {
    ja: "食事あり",
    en: "Meals available",
    "zh-TW": "有供餐",
    ko: "식사 있음"
  },
  store_feature_shuttle_service: {
    ja: "送迎あり",
    en: "Shuttle service",
    "zh-TW": "有接送",
    ko: "픽업 있음"
  },
  store_feature_long_stay: {
    ja: "長期滞在可",
    en: "Long stays welcome",
    "zh-TW": "可長期住宿",
    ko: "장기 체류 가능"
  },
  store_feature_women_only: {
    ja: "女性専用あり",
    en: "Women-only options",
    "zh-TW": "有女性專用",
    ko: "여성 전용 있음"
  },
  store_feature_rain_ok: {
    ja: "雨の日でも楽しめる",
    en: "Good on rainy days",
    "zh-TW": "雨天也能玩",
    ko: "비 오는 날에도 즐길 수 있음"
  },
  store_feature_solo_friendly: {
    ja: "一人でも入りやすい",
    en: "Solo-friendly",
    "zh-TW": "一個人也自在",
    ko: "혼자서도 들어가기 편함"
  },

  // 宿泊の情報(2026-12-10追加)。カテゴリ「宿泊」の時だけ店舗ページに出る。
  store_profile_lodging_heading: {
    ja: "宿泊の情報",
    en: "Lodging details",
    "zh-TW": "住宿資訊",
    ko: "숙박 정보"
  },
  store_profile_lodging_hint: {
    ja: "カテゴリが「宿泊」の時だけ、店舗ページに表示されます。メニュー欄は「部屋・プラン」として表示されます。",
    en: "Shown on your store page only when the category is Lodging. The menu section appears as “Rooms & plans”.",
    "zh-TW": "僅在類別為「住宿」時顯示於店家頁面。菜單欄會以「房型・方案」顯示。",
    ko: "카테고리가 「숙박」일 때만 가게 페이지에 표시됩니다. 메뉴란은 「객실·플랜」으로 표시됩니다."
  },
  store_profile_lodging_type_label: {
    ja: "施設タイプ",
    en: "Facility type",
    "zh-TW": "設施類型",
    ko: "시설 타입"
  },
  store_profile_lodging_type_unset: {
    ja: "選ばない",
    en: "Not specified",
    "zh-TW": "不指定",
    ko: "선택하지 않음"
  },
  store_profile_lodging_price_label: {
    ja: "宿泊料金の目安（1泊・円）",
    en: "Rate guide (per night, JPY)",
    "zh-TW": "住宿費用參考（每晚・日圓）",
    ko: "숙박 요금 기준(1박·엔)"
  },
  store_profile_lodging_price_hint: {
    ja: "一番安い泊まり方のお金です。「1泊 ○円〜」と表示されます。",
    en: "Your lowest nightly rate. Shown as “From ¥○ per night”.",
    "zh-TW": "最便宜的住宿方式金額。會顯示為「每晚 ○ 日圓起」。",
    ko: "가장 저렴한 숙박 요금입니다. 「1박 ○엔~」으로 표시됩니다."
  },
  store_profile_lodging_capacity_label: {
    ja: "定員（最大・名）",
    en: "Capacity (max guests)",
    "zh-TW": "可住人數（最多・人）",
    ko: "정원(최대·명)"
  },
  store_profile_lodging_checkin_label: {
    ja: "チェックイン",
    en: "Check-in",
    "zh-TW": "入住",
    ko: "체크인"
  },
  store_profile_lodging_checkout_label: {
    ja: "チェックアウト",
    en: "Check-out",
    "zh-TW": "退房",
    ko: "체크아웃"
  },
  store_profile_lodging_license_label: {
    ja: "許可・届出番号（任意）",
    en: "License / registration no. (optional)",
    "zh-TW": "許可・申報編號（選填）",
    ko: "허가·신고 번호(선택)"
  },
  store_profile_lodging_license_hint: {
    ja: "旅館業の許可番号、民泊（住宅宿泊事業）の届出番号など。旅行者の安心のために表示されます。",
    en: "E.g. your hotel business license number or minpaku registration number. Shown to reassure guests.",
    "zh-TW": "例如旅館業許可編號或民泊（住宅住宿事業）申報編號。會顯示出來讓旅客安心。",
    ko: "여관업 허가 번호, 민박(주택숙박사업) 신고 번호 등입니다. 여행자의 안심을 위해 표시됩니다."
  },
  store_profile_err_lodging: {
    ja: "宿泊の情報に問題があります。料金と定員は数字、チェックイン・アウトは時刻で入力してください。",
    en: "There is a problem with the lodging details. Enter the rate and capacity as numbers and check-in/out as times.",
    "zh-TW": "住宿資訊有誤。費用與人數請輸入數字，入住・退房請輸入時間。",
    ko: "숙박 정보에 문제가 있습니다. 요금과 정원은 숫자로, 체크인·체크아웃은 시간으로 입력해 주세요."
  },
  store_lodging_type_dormitory: {
    ja: "ドミトリー",
    en: "Dormitory",
    "zh-TW": "多床位宿舍",
    ko: "도미토리"
  },
  store_lodging_type_hotel_ryokan: {
    ja: "ホテル・旅館",
    en: "Hotel / ryokan",
    "zh-TW": "飯店・旅館",
    ko: "호텔·료칸"
  },
  store_lodging_type_minpaku: {
    ja: "民泊",
    en: "Minpaku (private lodging)",
    "zh-TW": "民泊",
    ko: "민박"
  },
  store_lodging_type_whole_house: {
    ja: "一棟貸し（古民家など）",
    en: "Whole-house rental",
    "zh-TW": "整棟出租（古民家等）",
    ko: "독채 대여(고민가 등)"
  },
  store_lodging_type_guesthouse: {
    ja: "ゲストハウス",
    en: "Guesthouse",
    "zh-TW": "旅宿",
    ko: "게스트하우스"
  },
  store_lodging_type_room_share: {
    ja: "ルームシェア",
    en: "Room share",
    "zh-TW": "合租",
    ko: "룸셰어"
  },
  store_lodging_type_condominium: {
    ja: "コンドミニアム",
    en: "Condominium",
    "zh-TW": "公寓",
    ko: "콘도미니엄"
  },
  store_lodging_type_cottage: {
    ja: "コテージ",
    en: "Cottage",
    "zh-TW": "小木屋",
    ko: "코티지"
  },
  store_lodging_type_container_house: {
    ja: "コンテナハウス",
    en: "Container house",
    "zh-TW": "貨櫃屋",
    ko: "컨테이너 하우스"
  },
  store_lodging_type_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },


  // 工房の情報(2026-12-13追加)。カテゴリ「ハンドメイド・工房」の時だけ店舗ページに出る。
  store_profile_handmade_heading: {
    ja: "工房の情報",
    en: "Workshop details",
    "zh-TW": "工房資訊",
    ko: "공방 정보"
  },
  store_profile_handmade_hint: {
    ja: "カテゴリが「ハンドメイド・工房」の時だけ、店舗ページに表示されます。メニュー欄は「作品」として表示されます。",
    en: "Shown on your store page only when the category is Handmade & Crafts. The menu section appears as “Works”.",
    "zh-TW": "僅在類別為「手作・工房」時顯示於店家頁面。菜單欄會以「作品」顯示。",
    ko: "카테고리가 「핸드메이드·공방」일 때만 가게 페이지에 표시됩니다. 메뉴란은 「작품」으로 표시됩니다."
  },
  store_profile_handmade_genre_label: {
    ja: "作品ジャンル",
    en: "What you make",
    "zh-TW": "作品類型",
    ko: "작품 장르"
  },
  store_profile_handmade_price_label: {
    ja: "作品の価格目安（円）",
    en: "Price guide (JPY)",
    "zh-TW": "作品價格參考（日圓）",
    ko: "작품 가격 기준(엔)"
  },
  store_profile_handmade_price_hint: {
    ja: "一番手に取りやすい作品の価格です。「○円〜」と表示されます。",
    en: "Your most affordable piece. Shown as “From ¥○”.",
    "zh-TW": "最容易入手的作品價格。會顯示為「○ 日圓起」。",
    ko: "가장 부담 없이 구매할 수 있는 작품의 가격입니다. 「○엔~」으로 표시됩니다."
  },
  store_profile_handmade_workshop_label: {
    ja: "体験・ワークショップ",
    en: "Workshop",
    "zh-TW": "體驗・工作坊",
    ko: "체험·워크숍"
  },
  store_profile_handmade_workshop_price_label: {
    ja: "体験料金の目安（1人・円）",
    en: "Workshop fee guide (per person, JPY)",
    "zh-TW": "體驗費用參考（每人・日圓）",
    ko: "체험 요금 기준(1인·엔)"
  },
  store_profile_handmade_workshop_duration_label: {
    ja: "所要時間（分）",
    en: "Duration (minutes)",
    "zh-TW": "所需時間（分鐘）",
    ko: "소요 시간(분)"
  },
  store_profile_handmade_workshop_reservation_label: {
    ja: "予約",
    en: "Reservation",
    "zh-TW": "預約",
    ko: "예약"
  },
  store_profile_handmade_unset: {
    ja: "選ばない",
    en: "Not specified",
    "zh-TW": "不指定",
    ko: "선택하지 않음"
  },
  store_profile_handmade_available: {
    ja: "あり",
    en: "Available",
    "zh-TW": "有",
    ko: "있음"
  },
  store_profile_handmade_unavailable: {
    ja: "なし",
    en: "Not available",
    "zh-TW": "無",
    ko: "없음"
  },
  store_profile_handmade_reservation_required: {
    ja: "予約が必要",
    en: "Reservation required",
    "zh-TW": "需要預約",
    ko: "예약 필요"
  },
  store_profile_handmade_reservation_recommended: {
    ja: "予約がおすすめ",
    en: "Reservation recommended",
    "zh-TW": "建議預約",
    ko: "예약 권장"
  },
  store_profile_handmade_reservation_not_required: {
    ja: "予約不要",
    en: "No reservation needed",
    "zh-TW": "無需預約",
    ko: "예약 불필요"
  },
  store_profile_handmade_custom_order_label: {
    ja: "オーダーメイド",
    en: "Custom orders",
    "zh-TW": "訂製",
    ko: "주문 제작"
  },
  store_profile_handmade_name_engraving_label: {
    ja: "名入れ",
    en: "Name engraving",
    "zh-TW": "刻名",
    ko: "이름 새기기"
  },
  store_profile_handmade_custom_order_available: {
    ja: "受け付けている",
    en: "Accepted",
    "zh-TW": "可接受訂製",
    ko: "접수 중"
  },
  store_profile_handmade_custom_order_unavailable: {
    ja: "受け付けていない",
    en: "Not accepted",
    "zh-TW": "不接受訂製",
    ko: "접수하지 않음"
  },
  store_profile_handmade_shipping_label: {
    ja: "県外への発送",
    en: "Shipping outside Okinawa",
    "zh-TW": "寄送至縣外",
    ko: "현 외 배송"
  },
  store_profile_handmade_shipping_available: {
    ja: "発送に対応しています",
    en: "Available",
    "zh-TW": "可寄送",
    ko: "배송 가능"
  },
  store_profile_handmade_shipping_unavailable: {
    ja: "発送には対応していません",
    en: "Not available",
    "zh-TW": "無法寄送",
    ko: "배송 불가"
  },
  store_profile_handmade_overseas_shipping_label: {
    ja: "海外への発送",
    en: "International shipping",
    "zh-TW": "寄送至海外",
    ko: "해외 배송"
  },
  store_profile_err_handmade: {
    ja: "工房の情報に問題があります。価格と所要時間は数字で入力してください。",
    en: "There is a problem with the workshop details. Enter prices and duration as numbers.",
    "zh-TW": "工房資訊有誤。價格與所需時間請輸入數字。",
    ko: "공방 정보에 문제가 있습니다. 가격과 소요 시간은 숫자로 입력해 주세요."
  },
  store_handmade_genre_pottery: {
    ja: "陶器・焼き物",
    en: "Pottery",
    "zh-TW": "陶器",
    ko: "도자기·도예"
  },
  store_handmade_genre_dyeing_weaving: {
    ja: "染め・織り",
    en: "Dyeing & weaving",
    "zh-TW": "染織",
    ko: "염색·직조"
  },
  store_handmade_genre_glass: {
    ja: "ガラス",
    en: "Glass",
    "zh-TW": "玻璃",
    ko: "유리"
  },
  store_handmade_genre_woodwork: {
    ja: "木工",
    en: "Woodwork",
    "zh-TW": "木工",
    ko: "목공"
  },
  store_handmade_genre_leather: {
    ja: "革",
    en: "Leather",
    "zh-TW": "皮革",
    ko: "가죽"
  },
  store_handmade_genre_accessory: {
    ja: "アクセサリー",
    en: "Accessories",
    "zh-TW": "飾品",
    ko: "액세서리"
  },
  store_handmade_genre_shell_seaglass: {
    ja: "貝・珊瑚・シーグラス",
    en: "Shell, coral & sea glass",
    "zh-TW": "貝殼・珊瑚・海玻璃",
    ko: "조개·산호·씨글라스"
  },
  store_handmade_genre_basketry: {
    ja: "かご・編み物",
    en: "Basketry & knitting",
    "zh-TW": "編織",
    ko: "바구니·뜨개질"
  },
  store_handmade_genre_paper: {
    ja: "紙",
    en: "Paper crafts",
    "zh-TW": "紙藝",
    ko: "종이"
  },
  store_handmade_genre_metalwork: {
    ja: "金工",
    en: "Metalwork",
    "zh-TW": "金工",
    ko: "금속공예"
  },
  store_handmade_genre_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },

  // カテゴリ別細分化(2026-12-13追加・全カテゴリ)。該当カテゴリの時だけ店舗ページに出る。
  store_profile_cat_unset: {
    ja: "選ばない",
    en: "Not specified",
    "zh-TW": "不指定",
    ko: "선택하지 않음"
  },
  store_profile_cat_available: {
    ja: "あり",
    en: "Available",
    "zh-TW": "有",
    ko: "있음"
  },
  store_profile_cat_unavailable: {
    ja: "なし",
    en: "Not available",
    "zh-TW": "無",
    ko: "없음"
  },
  store_profile_cat_can: {
    ja: "できる",
    en: "Available",
    "zh-TW": "可提供",
    ko: "가능"
  },
  store_profile_cat_cannot: {
    ja: "できない",
    en: "Not available",
    "zh-TW": "無法提供",
    ko: "불가능"
  },
  store_profile_cat_shipping_available: {
    ja: "発送に対応しています",
    en: "Available",
    "zh-TW": "可寄送",
    ko: "배송 가능"
  },
  store_profile_cat_shipping_unavailable: {
    ja: "発送には対応していません",
    en: "Not available",
    "zh-TW": "無法寄送",
    ko: "배송 불가"
  },
  store_profile_cat_reservation_available: {
    ja: "予約できる",
    en: "Reservations accepted",
    "zh-TW": "可預約",
    ko: "예약 가능"
  },
  store_profile_cat_reservation_unavailable: {
    ja: "予約は受け付けていない",
    en: "Reservations not accepted",
    "zh-TW": "不接受預約",
    ko: "예약 접수하지 않음"
  },
  store_profile_cat_reservation_required: {
    ja: "予約が必要",
    en: "Reservation required",
    "zh-TW": "需要預約",
    ko: "예약 필요"
  },
  store_profile_cat_reservation_recommended: {
    ja: "予約がおすすめ",
    en: "Reservation recommended",
    "zh-TW": "建議預約",
    ko: "예약 권장"
  },
  store_profile_cat_reservation_not_required: {
    ja: "予約不要",
    en: "No reservation needed",
    "zh-TW": "無需預約",
    ko: "예약 불필요"
  },
  store_profile_cat_weather_dependent: {
    ja: "天候により中止の場合あり",
    en: "May be cancelled due to weather",
    "zh-TW": "可能因天候取消",
    ko: "날씨에 따라 취소될 수 있음"
  },
  store_profile_cat_rain_or_shine: {
    ja: "雨天でも実施",
    en: "Held rain or shine",
    "zh-TW": "雨天照常舉行",
    ko: "우천 시에도 진행"
  },
  store_profile_cat_price_hint: {
    ja: "一番手に取りやすい価格です。「○円〜」と表示されます。空欄のままなら表示されません。",
    en: "Your most affordable price. Shown as “From ¥○”. Leave blank to hide it.",
    "zh-TW": "最容易入手的價格。會顯示為「○ 日圓起」。留空則不顯示。",
    ko: "가장 부담 없는 가격입니다. 「○엔~」으로 표시됩니다. 비워 두면 표시되지 않습니다."
  },
  store_profile_cat_budget_hint: {
    ja: "1人あたりの目安です。「1人 ○円〜」と表示されます。空欄のままなら表示されません。",
    en: "A guide per person. Shown as “¥○ per person and up”. Leave blank to hide it.",
    "zh-TW": "每人的參考金額。會顯示為「每人 ○ 日圓起」。留空則不顯示。",
    ko: "1인당 기준입니다. 「1인 ○엔~」으로 표시됩니다. 비워 두면 표시되지 않습니다."
  },
  store_profile_err_category_detail: {
    ja: "カテゴリ別の情報に問題があります。価格・時間・年齢は数字で、時刻は時:分で入力してください。",
    en: "There is a problem with the category details. Enter prices, durations and age as numbers, and times as hours:minutes.",
    "zh-TW": "類別資訊有誤。價格、時間與年齡請輸入數字，時刻請以「時:分」輸入。",
    ko: "카테고리별 정보에 문제가 있습니다. 가격·시간·연령은 숫자로, 시간은 시:분으로 입력해 주세요."
  },
  store_profile_gourmet_heading: {
    ja: "お食事の情報",
    en: "Dining details",
    "zh-TW": "用餐資訊",
    ko: "식사 정보"
  },
  store_profile_gourmet_hint: {
    ja: "カテゴリが「グルメ」の時だけ、店舗ページに表示されます。Wi-Fi・電源・テイクアウト・席の種類・駐車場は「設備・サービス」欄で選べます。",
    en: "Shown on your store page only when the category is Food & dining. Wi-Fi, power outlets, takeout, seating and parking can be selected under “Facilities & services”.",
    "zh-TW": "僅在類別為「美食」時顯示於店家頁面。Wi-Fi、電源、外帶、座位類型與停車場可在「設備・服務」欄選擇。",
    ko: "카테고리가 「맛집」일 때만 가게 페이지에 표시됩니다. Wi-Fi·전원·테이크아웃·좌석 종류·주차장은 「시설·서비스」란에서 선택할 수 있습니다."
  },
  store_profile_gourmet_budget_label: {
    ja: "予算の目安（1人・円）",
    en: "Budget guide (per person, JPY)",
    "zh-TW": "預算參考（每人・日圓）",
    ko: "예산 기준(1인·엔)"
  },
  store_profile_gourmet_reservation_label: {
    ja: "予約",
    en: "Reservations",
    "zh-TW": "預約",
    ko: "예약"
  },
  store_profile_cafe_heading: {
    ja: "カフェの情報",
    en: "Café details",
    "zh-TW": "咖啡廳資訊",
    ko: "카페 정보"
  },
  store_profile_cafe_hint: {
    ja: "カテゴリが「カフェ・スイーツ」の時だけ、店舗ページに表示されます。Wi-Fi・電源・テイクアウト・席の種類・駐車場は「設備・サービス」欄で選べます。",
    en: "Shown on your store page only when the category is Cafés & sweets. Wi-Fi, power outlets, takeout, seating and parking can be selected under “Facilities & services”.",
    "zh-TW": "僅在類別為「咖啡・甜點」時顯示於店家頁面。Wi-Fi、電源、外帶、座位類型與停車場可在「設備・服務」欄選擇。",
    ko: "카테고리가 「카페·디저트」일 때만 가게 페이지에 표시됩니다. Wi-Fi·전원·테이크아웃·좌석 종류·주차장은 「시설·서비스」란에서 선택할 수 있습니다."
  },
  store_profile_cafe_budget_label: {
    ja: "予算の目安（1人・円）",
    en: "Budget guide (per person, JPY)",
    "zh-TW": "預算參考（每人・日圓）",
    ko: "예산 기준(1인·엔)"
  },
  store_profile_cafe_long_stay_label: {
    ja: "長居・作業",
    en: "Long stays & working",
    "zh-TW": "久坐・工作",
    ko: "장시간 체류·작업"
  },
  store_profile_shopping_heading: {
    ja: "お買い物の情報",
    en: "Shopping details",
    "zh-TW": "購物資訊",
    ko: "쇼핑 정보"
  },
  store_profile_shopping_hint: {
    ja: "カテゴリが「ショッピング」の時だけ、店舗ページに表示されます。免税・駐車場は「設備・サービス」欄で選べます。",
    en: "Shown on your store page only when the category is Shopping. Tax-free shopping and parking can be selected under “Facilities & services”.",
    "zh-TW": "僅在類別為「購物」時顯示於店家頁面。免稅與停車場可在「設備・服務」欄選擇。",
    ko: "카테고리가 「쇼핑」일 때만 가게 페이지에 표시됩니다. 면세·주차장은 「시설·서비스」란에서 선택할 수 있습니다."
  },
  store_profile_shopping_genre_label: {
    ja: "取扱ジャンル",
    en: "What you sell",
    "zh-TW": "販售類型",
    ko: "취급 장르"
  },
  store_profile_shopping_price_label: {
    ja: "価格の目安（円）",
    en: "Price guide (JPY)",
    "zh-TW": "價格參考（日圓）",
    ko: "가격 기준(엔)"
  },
  store_profile_shopping_shipping_label: {
    ja: "県外への発送",
    en: "Shipping outside Okinawa",
    "zh-TW": "寄送至縣外",
    ko: "현 외 배송"
  },
  store_profile_shopping_overseas_shipping_label: {
    ja: "海外への発送",
    en: "International shipping",
    "zh-TW": "寄送至海外",
    ko: "해외 배송"
  },
  store_profile_shopping_gift_wrapping_label: {
    ja: "ギフト包装",
    en: "Gift wrapping",
    "zh-TW": "禮品包裝",
    ko: "선물 포장"
  },
  store_profile_sightseeing_heading: {
    ja: "体験の情報",
    en: "Experience details",
    "zh-TW": "體驗資訊",
    ko: "체험 정보"
  },
  store_profile_sightseeing_hint: {
    ja: "カテゴリが「観光・体験」の時だけ、店舗ページに表示されます。メニュー欄は「体験プラン」として表示されます。対応言語は「対応言語」欄で選べます。",
    en: "Shown on your store page only when the category is Sightseeing & experiences. The menu section appears as “Experience plans”. Languages can be selected under “Languages spoken”.",
    "zh-TW": "僅在類別為「觀光・體驗」時顯示於店家頁面。菜單欄會以「體驗方案」顯示。支援語言可在「支援語言」欄選擇。",
    ko: "카테고리가 「관광·체험」일 때만 가게 페이지에 표시됩니다. 메뉴란은 「체험 플랜」으로 표시됩니다. 대응 언어는 「대응 언어」란에서 선택할 수 있습니다."
  },
  store_profile_sightseeing_genre_label: {
    ja: "体験ジャンル",
    en: "Experience types",
    "zh-TW": "體驗類型",
    ko: "체험 장르"
  },
  store_profile_sightseeing_price_label: {
    ja: "料金の目安（1人・円）",
    en: "Fee guide (per person, JPY)",
    "zh-TW": "費用參考（每人・日圓）",
    ko: "요금 기준(1인·엔)"
  },
  store_profile_sightseeing_duration_label: {
    ja: "所要時間（分）",
    en: "Duration (minutes)",
    "zh-TW": "所需時間（分鐘）",
    ko: "소요 시간(분)"
  },
  store_profile_sightseeing_meeting_place_label: {
    ja: "集合場所",
    en: "Meeting point",
    "zh-TW": "集合地點",
    ko: "집합 장소"
  },
  store_profile_sightseeing_pickup_label: {
    ja: "送迎",
    en: "Pickup",
    "zh-TW": "接送",
    ko: "픽업"
  },
  store_profile_sightseeing_min_age_label: {
    ja: "参加できる年齢（何歳から）",
    en: "Minimum age (years)",
    "zh-TW": "參加年齡（幾歲以上）",
    ko: "참가 가능한 연령(몇 세부터)"
  },
  store_profile_sightseeing_reservation_label: {
    ja: "予約",
    en: "Reservation",
    "zh-TW": "預約",
    ko: "예약"
  },
  store_profile_sightseeing_weather_label: {
    ja: "天候による中止",
    en: "Weather cancellations",
    "zh-TW": "天候取消",
    ko: "날씨로 인한 취소"
  },
  store_profile_nightlife_heading: {
    ja: "夜のお店の情報",
    en: "Nightlife details",
    "zh-TW": "夜生活資訊",
    ko: "밤 가게 정보"
  },
  store_profile_nightlife_hint: {
    ja: "カテゴリが「ナイトスポット」の時だけ、店舗ページに表示されます。席の種類・駐車場は「設備・サービス」欄で選べます。",
    en: "Shown on your store page only when the category is Nightlife. Seating and parking can be selected under “Facilities & services”.",
    "zh-TW": "僅在類別為「夜生活景點」時顯示於店家頁面。座位類型與停車場可在「設備・服務」欄選擇。",
    ko: "카테고리가 「나이트 스폿」일 때만 가게 페이지에 표시됩니다. 좌석 종류·주차장은 「시설·서비스」란에서 선택할 수 있습니다."
  },
  store_profile_nightlife_type_label: {
    ja: "業態",
    en: "Type",
    "zh-TW": "類型",
    ko: "업태"
  },
  store_profile_nightlife_charge_label: {
    ja: "チャージの目安（円）",
    en: "Cover charge guide (JPY)",
    "zh-TW": "入場費參考（日圓）",
    ko: "차지 요금 기준(엔)"
  },
  store_profile_nightlife_karaoke_label: {
    ja: "カラオケ",
    en: "Karaoke",
    "zh-TW": "卡拉OK",
    ko: "노래방"
  },
  store_profile_nightlife_live_label: {
    ja: "ライブ",
    en: "Live music",
    "zh-TW": "現場演出",
    ko: "라이브"
  },
  store_profile_nightlife_late_night_label: {
    ja: "深夜営業の終了時刻",
    en: "Late-night closing time",
    "zh-TW": "深夜營業結束時間",
    ko: "심야 영업 종료 시간"
  },
  store_profile_beauty_heading: {
    ja: "サロンの情報",
    en: "Salon details",
    "zh-TW": "美容資訊",
    ko: "살롱 정보"
  },
  store_profile_beauty_hint: {
    ja: "カテゴリが「美容・リラクゼーション」の時だけ、店舗ページに表示されます。駐車場は「設備・サービス」欄で選べます。",
    en: "Shown on your store page only when the category is Beauty & relaxation. Parking can be selected under “Facilities & services”.",
    "zh-TW": "僅在類別為「美容・放鬆」時顯示於店家頁面。停車場可在「設備・服務」欄選擇。",
    ko: "카테고리가 「뷰티·릴랙세이션」일 때만 가게 페이지에 표시됩니다. 주차장은 「시설·서비스」란에서 선택할 수 있습니다."
  },
  store_profile_beauty_genre_label: {
    ja: "施術ジャンル",
    en: "Services",
    "zh-TW": "服務項目",
    ko: "시술 장르"
  },
  store_profile_beauty_price_label: {
    ja: "料金の目安（円）",
    en: "Fee guide (JPY)",
    "zh-TW": "費用參考（日圓）",
    ko: "요금 기준(엔)"
  },
  store_profile_beauty_duration_label: {
    ja: "施術時間の目安（分）",
    en: "Treatment time guide (minutes)",
    "zh-TW": "療程時間參考（分鐘）",
    ko: "시술 시간 기준(분)"
  },
  store_profile_beauty_reservation_label: {
    ja: "予約",
    en: "Reservation",
    "zh-TW": "預約",
    ko: "예약"
  },
  store_profile_beauty_nomination_label: {
    ja: "指名",
    en: "Requesting a specific staff member",
    "zh-TW": "指定服務人員",
    ko: "지명"
  },
  store_profile_fitness_heading: {
    ja: "指導の情報",
    en: "Coaching details",
    "zh-TW": "指導資訊",
    ko: "지도 정보"
  },
  store_profile_fitness_hint: {
    ja: "カテゴリが「フィットネス・運動指導」の時だけ、店舗ページに表示されます。メニュー欄は「レッスン・プラン」として表示されます。トレーナー紹介・経歴・資格は「こだわり・ストーリー」に書けます。",
    en: "Shown on your store page only when the category is Fitness & coaching. The menu section appears as “Lessons & plans”. Trainer introductions, experience and qualifications can go in “Our story”.",
    "zh-TW": "僅在類別為「健身・運動指導」時顯示於店家頁面。菜單欄會以「課程・方案」顯示。教練介紹、經歷與資格可寫在「堅持・故事」中。",
    ko: "카테고리가 「피트니스·운동 지도」일 때만 가게 페이지에 표시됩니다. 메뉴란은 「레슨·플랜」으로 표시됩니다. 트레이너 소개·경력·자격은 「고집·스토리」에 쓸 수 있습니다."
  },
  store_profile_fitness_genre_label: {
    ja: "指導ジャンル",
    en: "Coaching areas",
    "zh-TW": "指導項目",
    ko: "지도 장르"
  },
  store_profile_fitness_price_label: {
    ja: "料金の目安（円）",
    en: "Fee guide (JPY)",
    "zh-TW": "費用參考（日圓）",
    ko: "요금 기준(엔)"
  },
  store_profile_fitness_trial_label: {
    ja: "初回体験",
    en: "Trial session",
    "zh-TW": "初次體驗",
    ko: "첫 체험"
  },
  store_profile_fitness_format_label: {
    ja: "指導形式",
    en: "Format",
    "zh-TW": "指導形式",
    ko: "지도 형식"
  },
  store_profile_fitness_format_one_on_one: {
    ja: "マンツーマン",
    en: "One-on-one",
    "zh-TW": "一對一",
    ko: "1대1"
  },
  store_profile_fitness_format_group: {
    ja: "グループ",
    en: "Group",
    "zh-TW": "團體",
    ko: "그룹"
  },
  store_profile_fitness_format_both: {
    ja: "マンツーマン・グループ両方",
    en: "One-on-one and group",
    "zh-TW": "一對一與團體皆可",
    ko: "1대1·그룹 모두"
  },
  store_profile_fitness_visiting_label: {
    ja: "出張対応",
    en: "Visiting sessions",
    "zh-TW": "到府指導",
    ko: "출장 대응"
  },
  store_profile_fitness_audience_label: {
    ja: "対象者",
    en: "Who it's for",
    "zh-TW": "適合對象",
    ko: "대상자"
  },
  store_profile_fitness_reservation_label: {
    ja: "予約",
    en: "Reservation",
    "zh-TW": "預約",
    ko: "예약"
  },
  store_profile_pet_heading: {
    ja: "ペットサービスの情報",
    en: "Pet service details",
    "zh-TW": "寵物服務資訊",
    ko: "반려동물 서비스 정보"
  },
  store_profile_pet_hint: {
    ja: "カテゴリが「ペットサービス」の時だけ、店舗ページに表示されます。メニュー欄は「料金・プラン」として表示されます。",
    en: "Shown on your store page only when the category is Pet services. The menu section appears as “Prices & plans”.",
    "zh-TW": "僅在類別為「寵物服務」時顯示於店家頁面。菜單欄會以「費用・方案」顯示。",
    ko: "카테고리가 「반려동물 서비스」일 때만 가게 페이지에 표시됩니다. 메뉴란은 「요금·플랜」으로 표시됩니다."
  },
  store_profile_pet_genre_label: {
    ja: "サービス内容",
    en: "Services",
    "zh-TW": "服務內容",
    ko: "서비스 내용"
  },
  store_profile_pet_price_label: {
    ja: "料金の目安（円）",
    en: "Fee guide (JPY)",
    "zh-TW": "費用參考（日圓）",
    ko: "요금 기준(엔)"
  },
  store_profile_photo_heading: {
    ja: "撮影の情報",
    en: "Photo details",
    "zh-TW": "拍攝資訊",
    ko: "촬영 정보"
  },
  store_profile_photo_hint: {
    ja: "カテゴリが「写真・撮影」の時だけ、店舗ページに表示されます。メニュー欄は「撮影プラン」として表示されます。作品や実績は写真と「こだわり・ストーリー」で紹介できます。",
    en: "Shown on your store page only when the category is Photography. The menu section appears as “Photo plans”. Your work and experience can be shown with photos and “Our story”.",
    "zh-TW": "僅在類別為「攝影・拍攝」時顯示於店家頁面。菜單欄會以「拍攝方案」顯示。作品與經歷可用照片和「堅持・故事」介紹。",
    ko: "카테고리가 「사진·촬영」일 때만 가게 페이지에 표시됩니다. 메뉴란은 「촬영 플랜」으로 표시됩니다. 작품과 실적은 사진과 「고집·스토리」로 소개할 수 있습니다."
  },
  store_profile_photo_genre_label: {
    ja: "撮影ジャンル",
    en: "Photo services",
    "zh-TW": "拍攝項目",
    ko: "촬영 장르"
  },
  store_profile_photo_price_label: {
    ja: "料金の目安（円）",
    en: "Fee guide (JPY)",
    "zh-TW": "費用參考（日圓）",
    ko: "요금 기준(엔)"
  },
  store_profile_photo_visiting_label: {
    ja: "出張撮影",
    en: "On-location shoots",
    "zh-TW": "到府拍攝",
    ko: "출장 촬영"
  },
  store_profile_photo_delivery_label: {
    ja: "納品形式",
    en: "Delivery format",
    "zh-TW": "交付形式",
    ko: "납품 형식"
  },
  store_profile_photo_delivery_data: {
    ja: "データ",
    en: "Digital data",
    "zh-TW": "數位檔案",
    ko: "데이터"
  },
  store_profile_photo_delivery_print: {
    ja: "プリント",
    en: "Prints",
    "zh-TW": "沖印照片",
    ko: "프린트"
  },
  store_profile_photo_delivery_both: {
    ja: "データ・プリント両方",
    en: "Data and prints",
    "zh-TW": "檔案與沖印皆可",
    ko: "데이터·프린트 모두"
  },
  store_profile_photo_reservation_label: {
    ja: "予約",
    en: "Reservation",
    "zh-TW": "預約",
    ko: "예약"
  },
  store_profile_lesson_heading: {
    ja: "教室の情報",
    en: "Class details",
    "zh-TW": "教室資訊",
    ko: "교실 정보"
  },
  store_profile_lesson_hint: {
    ja: "カテゴリが「習い事・教室」の時だけ、店舗ページに表示されます。メニュー欄は「レッスン・コース」として表示されます。先生の紹介・経歴は「こだわり・ストーリー」に書けます。",
    en: "Shown on your store page only when the category is Lessons & classes. The menu section appears as “Lessons & courses”. Teacher introductions and experience can go in “Our story”.",
    "zh-TW": "僅在類別為「才藝・教室」時顯示於店家頁面。菜單欄會以「課程」顯示。老師介紹與經歷可寫在「堅持・故事」中。",
    ko: "카테고리가 「취미·교실」일 때만 가게 페이지에 표시됩니다. 메뉴란은 「레슨·코스」로 표시됩니다. 선생님 소개·경력은 「고집·스토리」에 쓸 수 있습니다."
  },
  store_profile_lesson_genre_label: {
    ja: "レッスンジャンル",
    en: "Lesson types",
    "zh-TW": "課程項目",
    ko: "레슨 장르"
  },
  store_profile_lesson_monthly_fee_label: {
    ja: "月謝の目安（円）",
    en: "Monthly fee guide (JPY)",
    "zh-TW": "月費參考（日圓）",
    ko: "월 수강료 기준(엔)"
  },
  store_profile_lesson_audience_label: {
    ja: "対象年齢",
    en: "Ages",
    "zh-TW": "適合年齡",
    ko: "대상 연령"
  },
  store_profile_lesson_trial_label: {
    ja: "無料体験",
    en: "Free trial",
    "zh-TW": "免費體驗",
    ko: "무료 체험"
  },
  store_profile_lesson_format_label: {
    ja: "指導形式",
    en: "Format",
    "zh-TW": "指導形式",
    ko: "지도 형식"
  },
  store_profile_lesson_format_one_on_one: {
    ja: "マンツーマン",
    en: "One-on-one",
    "zh-TW": "一對一",
    ko: "1대1"
  },
  store_profile_lesson_format_group: {
    ja: "グループ",
    en: "Group",
    "zh-TW": "團體",
    ko: "그룹"
  },
  store_profile_lesson_format_both: {
    ja: "マンツーマン・グループ両方",
    en: "One-on-one and group",
    "zh-TW": "一對一與團體皆可",
    ko: "1대1·그룹 모두"
  },
  store_profile_lesson_reservation_label: {
    ja: "予約",
    en: "Reservation",
    "zh-TW": "預約",
    ko: "예약"
  },
  store_profile_rental_heading: {
    ja: "レンタルの情報",
    en: "Rental details",
    "zh-TW": "租借資訊",
    ko: "렌탈 정보"
  },
  store_profile_rental_hint: {
    ja: "カテゴリが「レンタル」の時だけ、店舗ページに表示されます。メニュー欄は「レンタル料金」として表示されます。許可・登録番号は任意です。",
    en: "Shown on your store page only when the category is Rentals. The menu section appears as “Rental fees”. The license / registration number is optional.",
    "zh-TW": "僅在類別為「租借」時顯示於店家頁面。菜單欄會以「租借費用」顯示。許可・登錄編號為選填。",
    ko: "카테고리가 「렌탈」일 때만 가게 페이지에 표시됩니다. 메뉴란은 「렌탈 요금」으로 표시됩니다. 허가·등록 번호는 선택 사항입니다."
  },
  store_profile_rental_genre_label: {
    ja: "取扱ジャンル",
    en: "What we rent",
    "zh-TW": "租借項目",
    ko: "취급 장르"
  },
  store_profile_rental_price_label: {
    ja: "料金の目安（円）",
    en: "Fee guide (JPY)",
    "zh-TW": "費用參考（日圓）",
    ko: "요금 기준(엔)"
  },
  store_profile_pet_animal_label: {
    ja: "対応動物",
    en: "Animals accepted",
    "zh-TW": "接受的動物",
    ko: "대응 동물"
  },
  store_profile_pet_pickup_label: {
    ja: "送迎",
    en: "Pickup & drop-off",
    "zh-TW": "接送",
    ko: "픽업"
  },
  store_profile_pet_reservation_label: {
    ja: "予約",
    en: "Reservation",
    "zh-TW": "預約",
    ko: "예약"
  },
  store_profile_rental_same_day_label: {
    ja: "当日貸出",
    en: "Same-day rental",
    "zh-TW": "當日租借",
    ko: "당일 대여"
  },
  store_profile_rental_delivery_label: {
    ja: "配達・送迎",
    en: "Delivery / pickup",
    "zh-TW": "配送・接送",
    ko: "배달·픽업"
  },
  store_profile_rental_reservation_label: {
    ja: "予約",
    en: "Reservation",
    "zh-TW": "預約",
    ko: "예약"
  },
  store_profile_pet_license_label: {
    ja: "動物取扱業登録番号（任意）",
    en: "Animal handling business registration no. (optional)",
    "zh-TW": "動物取扱業登記編號（選填）",
    ko: "동물취급업 등록번호 (선택)"
  },
  store_profile_rental_license_label: {
    ja: "許可・登録番号（任意）",
    en: "License / registration no. (optional)",
    "zh-TW": "許可・登錄編號（選填）",
    ko: "허가·등록번호 (선택)"
  },
  store_profile_spiritual_heading: {
    ja: "占い・ヒーリングの情報",
    en: "Fortune-telling & healing details",
    "zh-TW": "占卜・療癒資訊",
    ko: "점술·힐링 정보"
  },
  store_profile_spiritual_hint: {
    ja: "カテゴリが「占い・ヒーリング」の時だけ、店舗ページに表示されます。メニュー欄は「鑑定メニュー」、案内は「鑑定の案内」として表示されます。経歴・得意分野は「こだわり・ストーリー」に書くのがおすすめです。住所・電話を載せたくない場合は、下の表示設定で切り替えられます（登録時の住所入力は必要ですが、旅行者には市町村までしか表示されません）。不安をあおる表現や、効果を断言する表現（「必ず病気が治る」「必ず願いが叶う」など）は掲載できません。",
    en: "Shown on your store page only when the category is Fortune-telling & healing. The menu section appears as “Reading menu” and the guide as “About the readings”. Your background and specialties fit well in “Our story”. If you do not want your address or phone number shown, use the display settings below (an address is still required at registration, but travelers only see it up to the city/town). Wording that stirs up anxiety or guarantees results (such as “this will definitely cure your illness” or “your wish will definitely come true”) cannot be listed.",
    "zh-TW": "僅在類別為「占卜・療癒」時顯示於店家頁面。菜單欄會以「鑑定菜單」、資訊欄會以「鑑定資訊」顯示。經歷・擅長領域建議寫在「堅持・故事」中。若不想刊登地址・電話，可在下方顯示設定切換（註冊時仍需輸入地址，但旅客只會看到市町村為止）。煽動不安的表現或斷言效果的表現（例如「一定能治好疾病」「願望一定會實現」）無法刊登。",
    ko: "카테고리가 「점술·힐링」일 때만 가게 페이지에 표시됩니다. 메뉴란은 「상담 메뉴」, 안내는 「상담 안내」로 표시됩니다. 경력과 전문 분야는 「고집·스토리」에 적는 것을 추천합니다. 주소·전화번호를 올리고 싶지 않은 경우 아래 표시 설정에서 바꿀 수 있습니다 (등록 시 주소 입력은 필요하지만, 여행자에게는 시·읍·면까지만 표시됩니다). 불안을 부추기는 표현이나 효과를 단정하는 표현(「반드시 병이 낫는다」「반드시 소원이 이루어진다」 등)은 게재할 수 없습니다."
  },
  store_profile_spiritual_genre_label: {
    ja: "ジャンル（最大10個）",
    en: "Services (up to 10)",
    "zh-TW": "項目（最多10個）",
    ko: "장르 (최대 10개)"
  },
  store_profile_spiritual_genre_hint: {
    ja: "グループを開いて選んでください。最大10個まで選べます。",
    en: "Open a group to choose. You can select up to 10.",
    "zh-TW": "請展開群組選擇，最多可選10個。",
    ko: "그룹을 열어 선택해 주세요. 최대 10개까지 선택할 수 있습니다."
  },
  store_profile_spiritual_genre_limit: {
    ja: "ジャンルは最大10個までです。",
    en: "You can select up to 10 services.",
    "zh-TW": "最多只能選擇10個項目。",
    ko: "장르는 최대 10개까지입니다."
  },
  store_profile_spiritual_genre_other_label: {
    ja: "その他のジャンル（任意）",
    en: "Other service (optional)",
    "zh-TW": "其他項目（選填）",
    ko: "기타 장르 (선택)"
  },
  store_profile_spiritual_genre_other_hint: {
    ja: "「その他」を選んだ場合は、内容を短く書いてください。安全確認の対象になります。",
    en: "If you selected “Other”, briefly describe it. This text is checked for safety.",
    "zh-TW": "若勾選「其他」，請簡短填寫內容。此文字會進行安全確認。",
    ko: "「기타」를 선택한 경우 내용을 짧게 적어 주세요. 안전 확인 대상이 됩니다."
  },
  store_profile_spiritual_format_label: {
    ja: "対応形式",
    en: "How sessions are offered",
    "zh-TW": "進行方式",
    ko: "진행 방식"
  },
  store_profile_spiritual_price_label: {
    ja: "鑑定料金の目安（円）",
    en: "Reading fee guide (JPY)",
    "zh-TW": "鑑定費用參考（日圓）",
    ko: "상담 요금 기준 (엔)"
  },
  store_profile_spiritual_reservation_label: {
    ja: "予約",
    en: "Reservations",
    "zh-TW": "預約",
    ko: "예약"
  },
  store_profile_spiritual_hide_address_label: {
    ja: "住所の表示",
    en: "Address display",
    "zh-TW": "地址顯示",
    ko: "주소 표시"
  },
  store_profile_spiritual_hide_address_unset: {
    ja: "未設定（住所をそのまま表示）",
    en: "Not set (show the address as is)",
    "zh-TW": "未設定（照常顯示地址）",
    ko: "미설정 (주소를 그대로 표시)"
  },
  store_profile_spiritual_hide_address_available: {
    ja: "市町村まで表示（番地・地図・距離を出さない）",
    en: "Show only up to city/town (no street address, map or distance)",
    "zh-TW": "只顯示到市町村（不顯示門牌・地圖・距離）",
    ko: "시·읍·면까지 표시 (번지·지도·거리는 표시하지 않음)"
  },
  store_profile_spiritual_hide_address_unavailable: {
    ja: "住所をそのまま表示",
    en: "Show the address as is",
    "zh-TW": "照常顯示地址",
    ko: "주소를 그대로 표시"
  },
  store_profile_spiritual_hide_phone_label: {
    ja: "電話番号の表示",
    en: "Phone number display",
    "zh-TW": "電話號碼顯示",
    ko: "전화번호 표시"
  },
  store_profile_spiritual_hide_phone_unset: {
    ja: "未設定（電話番号を表示）",
    en: "Not set (show the phone number)",
    "zh-TW": "未設定（顯示電話號碼）",
    ko: "미설정 (전화번호 표시)"
  },
  store_profile_spiritual_hide_phone_available: {
    ja: "電話番号を載せない",
    en: "Do not show the phone number",
    "zh-TW": "不刊登電話號碼",
    ko: "전화번호를 올리지 않음"
  },
  store_profile_spiritual_hide_phone_unavailable: {
    ja: "電話番号を表示",
    en: "Show the phone number",
    "zh-TW": "顯示電話號碼",
    ko: "전화번호 표시"
  },
  store_profile_other_heading: {
    ja: "ご案内の情報",
    en: "Details",
    "zh-TW": "資訊",
    ko: "안내 정보"
  },
  store_profile_other_hint: {
    ja: "カテゴリが「その他」の時だけ、店舗ページに表示されます。Wi-Fi・駐車場などは「設備・サービス」欄で選べます。",
    en: "Shown on your store page only when the category is Other. Wi-Fi, parking and more can be selected under “Facilities & services”.",
    "zh-TW": "僅在類別為「其他」時顯示於店家頁面。Wi-Fi、停車場等可在「設備・服務」欄選擇。",
    ko: "카테고리가 「기타」일 때만 가게 페이지에 표시됩니다. Wi-Fi·주차장 등은 「시설·서비스」란에서 선택할 수 있습니다."
  },
  store_profile_other_price_label: {
    ja: "価格の目安（円）",
    en: "Price guide (JPY)",
    "zh-TW": "價格參考（日圓）",
    ko: "가격 기준 (엔)"
  },
  store_profile_other_reservation_label: {
    ja: "予約",
    en: "Reservations",
    "zh-TW": "預約",
    ko: "예약"
  },
  store_shopping_genre_souvenirs: {
    ja: "お土産",
    en: "Souvenirs",
    "zh-TW": "伴手禮",
    ko: "기념품"
  },
  store_shopping_genre_local_food: {
    ja: "食品・特産品",
    en: "Local food & specialties",
    "zh-TW": "食品・特產",
    ko: "식품·특산품"
  },
  store_shopping_genre_sweets: {
    ja: "お菓子・スイーツ",
    en: "Sweets & snacks",
    "zh-TW": "點心・甜點",
    ko: "과자·디저트"
  },
  store_shopping_genre_liquor: {
    ja: "お酒",
    en: "Alcohol",
    "zh-TW": "酒類",
    ko: "주류"
  },
  store_shopping_genre_apparel: {
    ja: "アパレル",
    en: "Apparel",
    "zh-TW": "服飾",
    ko: "의류"
  },
  store_shopping_genre_accessories: {
    ja: "アクセサリー",
    en: "Accessories",
    "zh-TW": "飾品",
    ko: "액세서리"
  },
  store_shopping_genre_general_goods: {
    ja: "雑貨",
    en: "General goods",
    "zh-TW": "雜貨",
    ko: "잡화"
  },
  store_shopping_genre_cosmetics: {
    ja: "コスメ・美容",
    en: "Cosmetics & beauty",
    "zh-TW": "美妝保養",
    ko: "코스메틱·뷰티"
  },
  store_shopping_genre_crafts: {
    ja: "工芸品",
    en: "Crafts",
    "zh-TW": "工藝品",
    ko: "공예품"
  },
  store_shopping_genre_sports_outdoor: {
    ja: "スポーツ・アウトドア",
    en: "Sports & outdoors",
    "zh-TW": "運動・戶外",
    ko: "스포츠·아웃도어"
  },
  store_shopping_genre_books_music: {
    ja: "本・音楽",
    en: "Books & music",
    "zh-TW": "書籍・音樂",
    ko: "책·음악"
  },
  store_shopping_genre_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },
  store_sightseeing_genre_diving: {
    ja: "ダイビング",
    en: "Diving",
    "zh-TW": "潛水",
    ko: "다이빙"
  },
  store_sightseeing_genre_snorkeling: {
    ja: "シュノーケル",
    en: "Snorkeling",
    "zh-TW": "浮潛",
    ko: "스노클링"
  },
  store_sightseeing_genre_sup: {
    ja: "SUP",
    en: "SUP (stand-up paddleboard)",
    "zh-TW": "立式划槳（SUP）",
    ko: "SUP"
  },
  store_sightseeing_genre_kayak: {
    ja: "カヤック・カヌー",
    en: "Kayaking & canoeing",
    "zh-TW": "獨木舟・划艇",
    ko: "카약·카누"
  },
  store_sightseeing_genre_fishing: {
    ja: "釣り",
    en: "Fishing",
    "zh-TW": "釣魚",
    ko: "낚시"
  },
  store_sightseeing_genre_cruise: {
    ja: "クルーズ・遊覧船",
    en: "Cruises & sightseeing boats",
    "zh-TW": "遊船",
    ko: "크루즈·유람선"
  },
  store_sightseeing_genre_whale_watching: {
    ja: "ホエールウォッチング",
    en: "Whale watching",
    "zh-TW": "賞鯨",
    ko: "고래 관찰"
  },
  store_sightseeing_genre_guided_tour: {
    ja: "ガイドツアー",
    en: "Guided tours",
    "zh-TW": "導覽行程",
    ko: "가이드 투어"
  },
  store_sightseeing_genre_cultural_experience: {
    ja: "文化体験",
    en: "Cultural experiences",
    "zh-TW": "文化體驗",
    ko: "문화 체험"
  },
  store_sightseeing_genre_nature_tour: {
    ja: "自然・トレッキング",
    en: "Nature & trekking",
    "zh-TW": "自然・健行",
    ko: "자연·트레킹"
  },
  store_sightseeing_genre_rental: {
    ja: "レンタル",
    en: "Rentals",
    "zh-TW": "租賃",
    ko: "대여"
  },
  store_sightseeing_genre_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },
  store_nightlife_type_bar: {
    ja: "バー",
    en: "Bar",
    "zh-TW": "酒吧",
    ko: "바"
  },
  store_nightlife_type_izakaya: {
    ja: "居酒屋",
    en: "Izakaya",
    "zh-TW": "居酒屋",
    ko: "이자카야"
  },
  store_nightlife_type_dining_bar: {
    ja: "ダイニングバー",
    en: "Dining bar",
    "zh-TW": "餐酒館",
    ko: "다이닝 바"
  },
  store_nightlife_type_music_bar: {
    ja: "ミュージックバー",
    en: "Music bar",
    "zh-TW": "音樂酒吧",
    ko: "뮤직 바"
  },
  store_nightlife_type_live_house: {
    ja: "ライブハウス",
    en: "Live music venue",
    "zh-TW": "Live House",
    ko: "라이브 하우스"
  },
  store_nightlife_type_club: {
    ja: "クラブ",
    en: "Club",
    "zh-TW": "夜店",
    ko: "클럽"
  },
  store_nightlife_type_pub: {
    ja: "パブ",
    en: "Pub",
    "zh-TW": "英式酒吧",
    ko: "펍"
  },
  store_nightlife_type_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },
  store_beauty_genre_hair_salon: {
    ja: "美容室",
    en: "Hair salon",
    "zh-TW": "美容院",
    ko: "미용실"
  },
  store_beauty_genre_barber: {
    ja: "理容室",
    en: "Barbershop",
    "zh-TW": "理髮店",
    ko: "이발소"
  },
  store_beauty_genre_esthetic: {
    ja: "エステ",
    en: "Esthetic salon",
    "zh-TW": "美容護膚",
    ko: "에스테틱"
  },
  store_beauty_genre_massage: {
    ja: "マッサージ",
    en: "Massage",
    "zh-TW": "按摩",
    ko: "마사지"
  },
  store_beauty_genre_seitai: {
    ja: "整体・鍼灸",
    en: "Seitai & acupuncture",
    "zh-TW": "整體・針灸",
    ko: "정체·침구"
  },
  store_beauty_genre_nail: {
    ja: "ネイル",
    en: "Nails",
    "zh-TW": "美甲",
    ko: "네일"
  },
  store_beauty_genre_eyelash: {
    ja: "まつげ・眉",
    en: "Eyelashes & brows",
    "zh-TW": "睫毛・眉毛",
    ko: "속눈썹·눈썹"
  },
  store_beauty_genre_spa: {
    ja: "スパ",
    en: "Spa",
    "zh-TW": "水療",
    ko: "스파"
  },
  store_beauty_genre_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },
  store_fitness_genre_strength_training: {
    ja: "筋力トレーニング",
    en: "Strength training",
    "zh-TW": "肌力訓練",
    ko: "근력 트레이닝"
  },
  store_fitness_genre_yoga: {
    ja: "ヨガ",
    en: "Yoga",
    "zh-TW": "瑜伽",
    ko: "요가"
  },
  store_fitness_genre_pilates: {
    ja: "ピラティス",
    en: "Pilates",
    "zh-TW": "皮拉提斯",
    ko: "필라테스"
  },
  store_fitness_genre_stretching: {
    ja: "ストレッチ",
    en: "Stretching",
    "zh-TW": "伸展",
    ko: "스트레칭"
  },
  store_fitness_genre_dance: {
    ja: "ダンス",
    en: "Dance",
    "zh-TW": "舞蹈",
    ko: "댄스"
  },
  store_fitness_genre_boxing: {
    ja: "ボクシング",
    en: "Boxing",
    "zh-TW": "拳擊",
    ko: "복싱"
  },
  store_fitness_genre_kickboxing: {
    ja: "キックボクシング",
    en: "Kickboxing",
    "zh-TW": "踢拳",
    ko: "킥복싱"
  },
  store_fitness_genre_martial_arts: {
    ja: "武道・格闘技",
    en: "Martial arts",
    "zh-TW": "武道・格鬥技",
    ko: "무도·격투기"
  },
  store_fitness_genre_sports_lesson: {
    ja: "スポーツ教室",
    en: "Sports lessons",
    "zh-TW": "運動教室",
    ko: "스포츠 교실"
  },
  store_fitness_genre_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },
  store_fitness_audience_beginners: {
    ja: "初心者",
    en: "Beginners",
    "zh-TW": "初學者",
    ko: "초보자"
  },
  store_fitness_audience_women: {
    ja: "女性",
    en: "Women",
    "zh-TW": "女性",
    ko: "여성"
  },
  store_fitness_audience_men: {
    ja: "男性",
    en: "Men",
    "zh-TW": "男性",
    ko: "남성"
  },
  store_fitness_audience_seniors: {
    ja: "シニア",
    en: "Seniors",
    "zh-TW": "銀髮族",
    ko: "시니어"
  },
  store_fitness_audience_children: {
    ja: "子ども",
    en: "Children",
    "zh-TW": "兒童",
    ko: "어린이"
  },
  store_fitness_audience_athletes: {
    ja: "アスリート",
    en: "Athletes",
    "zh-TW": "運動員",
    ko: "선수"
  },
  store_pet_genre_trimming: {
    ja: "トリミング",
    en: "Grooming",
    "zh-TW": "美容修剪",
    ko: "미용"
  },
  store_pet_genre_pet_hotel: {
    ja: "ペットホテル",
    en: "Pet hotel",
    "zh-TW": "寵物旅館",
    ko: "펫 호텔"
  },
  store_pet_genre_day_care: {
    ja: "一時預かり",
    en: "Day care",
    "zh-TW": "臨時寄養",
    ko: "일시 돌봄"
  },
  store_pet_genre_pet_sitting: {
    ja: "ペットシッター",
    en: "Pet sitting",
    "zh-TW": "寵物保姆",
    ko: "펫시터"
  },
  store_pet_genre_training: {
    ja: "しつけ教室",
    en: "Training lessons",
    "zh-TW": "訓練教室",
    ko: "훈련 교실"
  },
  store_pet_genre_pickup: {
    ja: "送迎",
    en: "Pickup & drop-off",
    "zh-TW": "接送",
    ko: "픽업"
  },
  store_pet_genre_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },
  store_photo_genre_family: {
    ja: "家族写真",
    en: "Family photos",
    "zh-TW": "家庭照",
    ko: "가족사진"
  },
  store_photo_genre_wedding: {
    ja: "ウェディング",
    en: "Weddings",
    "zh-TW": "婚禮",
    ko: "웨딩"
  },
  store_photo_genre_ceremony: {
    ja: "成人式・七五三",
    en: "Coming-of-age & Shichi-Go-San",
    "zh-TW": "成人式・七五三",
    ko: "성인식·시치고산"
  },
  store_photo_genre_product_store: {
    ja: "商品・店舗撮影",
    en: "Product & store photos",
    "zh-TW": "商品・店家拍攝",
    ko: "상품·가게 촬영"
  },
  store_photo_genre_event: {
    ja: "イベント撮影",
    en: "Event photography",
    "zh-TW": "活動拍攝",
    ko: "이벤트 촬영"
  },
  store_photo_genre_id_photo: {
    ja: "証明写真",
    en: "ID photos",
    "zh-TW": "證件照",
    ko: "증명사진"
  },
  store_photo_genre_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },
  store_lesson_genre_music: {
    ja: "ピアノ・音楽",
    en: "Piano & music",
    "zh-TW": "鋼琴・音樂",
    ko: "피아노·음악"
  },
  store_lesson_genre_language: {
    ja: "英会話・語学",
    en: "English & languages",
    "zh-TW": "英語・語言",
    ko: "영어회화·어학"
  },
  store_lesson_genre_calligraphy: {
    ja: "書道",
    en: "Calligraphy",
    "zh-TW": "書法",
    ko: "서예"
  },
  store_lesson_genre_abacus: {
    ja: "そろばん",
    en: "Abacus",
    "zh-TW": "珠算",
    ko: "주산"
  },
  store_lesson_genre_cooking: {
    ja: "料理",
    en: "Cooking",
    "zh-TW": "料理",
    ko: "요리"
  },
  store_lesson_genre_cram_school: {
    ja: "学習塾",
    en: "Tutoring school",
    "zh-TW": "補習班",
    ko: "학원"
  },
  store_lesson_genre_programming: {
    ja: "プログラミング",
    en: "Programming",
    "zh-TW": "程式設計",
    ko: "프로그래밍"
  },
  store_lesson_genre_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },
  store_pet_animal_dog: {
    ja: "犬",
    en: "Dogs",
    "zh-TW": "狗",
    ko: "개"
  },
  store_pet_animal_cat: {
    ja: "猫",
    en: "Cats",
    "zh-TW": "貓",
    ko: "고양이"
  },
  store_pet_animal_small_animals: {
    ja: "小動物",
    en: "Small animals",
    "zh-TW": "小動物",
    ko: "소동물"
  },
  store_pet_animal_birds: {
    ja: "鳥",
    en: "Birds",
    "zh-TW": "鳥類",
    ko: "새"
  },
  store_pet_animal_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },
  store_lesson_audience_children: {
    ja: "子ども",
    en: "Children",
    "zh-TW": "兒童",
    ko: "어린이"
  },
  store_lesson_audience_adults: {
    ja: "大人",
    en: "Adults",
    "zh-TW": "成人",
    ko: "성인"
  },
  store_lesson_audience_seniors: {
    ja: "シニア",
    en: "Seniors",
    "zh-TW": "銀髮族",
    ko: "시니어"
  },
  store_lesson_audience_beginners: {
    ja: "初心者",
    en: "Beginners",
    "zh-TW": "初學者",
    ko: "초보자"
  },
  store_rental_genre_car: {
    ja: "レンタカー",
    en: "Rental cars",
    "zh-TW": "租車",
    ko: "렌터카"
  },
  store_rental_genre_bike_bicycle: {
    ja: "バイク・自転車",
    en: "Motorbikes & bicycles",
    "zh-TW": "機車・自行車",
    ko: "오토바이·자전거"
  },
  store_rental_genre_costume_kimono: {
    ja: "衣装・着物",
    en: "Costumes & kimono",
    "zh-TW": "服裝・和服",
    ko: "의상·기모노"
  },
  store_rental_genre_camping_gear: {
    ja: "キャンプ用品",
    en: "Camping gear",
    "zh-TW": "露營用品",
    ko: "캠핑 용품"
  },
  store_rental_genre_rental_space: {
    ja: "レンタルスペース",
    en: "Rental spaces",
    "zh-TW": "租借空間",
    ko: "대여 공간"
  },
  store_rental_genre_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },

  store_spiritual_genre_tarot: {
    ja: "タロット",
    en: "Tarot",
    "zh-TW": "塔羅牌",
    ko: "타로"
  },
  store_spiritual_genre_intuitive_tarot: {
    ja: "霊感タロット",
    en: "Intuitive tarot",
    "zh-TW": "靈感塔羅",
    ko: "영감 타로"
  },
  store_spiritual_genre_oracle_card: {
    ja: "オラクルカード",
    en: "Oracle cards",
    "zh-TW": "神諭卡",
    ko: "오라클 카드"
  },
  store_spiritual_genre_lenormand: {
    ja: "ルノルマンカード",
    en: "Lenormand cards",
    "zh-TW": "雷諾曼卡",
    ko: "르노르망 카드"
  },
  store_spiritual_genre_angel_card: {
    ja: "エンジェルカード",
    en: "Angel cards",
    "zh-TW": "天使卡",
    ko: "엔젤 카드"
  },
  store_spiritual_genre_geomancy: {
    ja: "ジオマンシー",
    en: "Geomancy",
    "zh-TW": "地占術",
    ko: "지오맨시"
  },
  store_spiritual_genre_rune: {
    ja: "ルーン占い",
    en: "Rune reading",
    "zh-TW": "盧恩占卜",
    ko: "룬 점술"
  },
  store_spiritual_genre_dowsing: {
    ja: "ダウジング（ペンデュラム）",
    en: "Dowsing (pendulum)",
    "zh-TW": "探測術（靈擺）",
    ko: "다우징 (펜듈럼)"
  },
  store_spiritual_genre_iching: {
    ja: "易占い（周易・断易）",
    en: "I Ching",
    "zh-TW": "易經占卜（周易・斷易）",
    ko: "역점 (주역·단역)"
  },
  store_spiritual_genre_qimen: {
    ja: "奇門遁甲",
    en: "Qimen Dunjia",
    "zh-TW": "奇門遁甲",
    ko: "기문둔갑"
  },
  store_spiritual_genre_liuren: {
    ja: "六壬神課",
    en: "Liuren",
    "zh-TW": "六壬神課",
    ko: "육임신과"
  },
  store_spiritual_genre_dream: {
    ja: "夢占い・夢診断",
    en: "Dream interpretation",
    "zh-TW": "夢境占卜・解夢",
    ko: "꿈해몽·꿈 진단"
  },
  store_spiritual_genre_four_pillars: {
    ja: "四柱推命",
    en: "Four Pillars of Destiny",
    "zh-TW": "四柱推命",
    ko: "사주명리"
  },
  store_spiritual_genre_sanmeigaku: {
    ja: "算命学",
    en: "Sanmeigaku",
    "zh-TW": "算命學",
    ko: "산명학"
  },
  store_spiritual_genre_western_astrology: {
    ja: "西洋占星術（ホロスコープ）",
    en: "Western astrology (horoscope)",
    "zh-TW": "西洋占星術（星盤）",
    ko: "서양 점성술 (호로스코프)"
  },
  store_spiritual_genre_vedic_astrology: {
    ja: "インド占星術（ジョーティシュ）",
    en: "Vedic astrology (Jyotish)",
    "zh-TW": "印度占星術（吠陀占星）",
    ko: "인도 점성술 (조티시)"
  },
  store_spiritual_genre_ziwei: {
    ja: "紫微斗数",
    en: "Zi Wei Dou Shu",
    "zh-TW": "紫微斗數",
    ko: "자미두수"
  },
  store_spiritual_genre_nine_star: {
    ja: "九星気学",
    en: "Nine Star Ki",
    "zh-TW": "九星氣學",
    ko: "구성기학"
  },
  store_spiritual_genre_six_star: {
    ja: "六星占術",
    en: "Six-Star astrology",
    "zh-TW": "六星占術",
    ko: "육성 점술"
  },
  store_spiritual_genre_shukuyo: {
    ja: "宿曜占星術",
    en: "Shukuyo astrology",
    "zh-TW": "宿曜占星術",
    ko: "숙요 점성술"
  },
  store_spiritual_genre_numerology: {
    ja: "数秘術",
    en: "Numerology",
    "zh-TW": "生命靈數",
    ko: "수비학"
  },
  store_spiritual_genre_maya_calendar: {
    ja: "マヤ暦（ツォルキン）",
    en: "Maya calendar (Tzolk'in)",
    "zh-TW": "馬雅曆（卓爾金曆）",
    ko: "마야력 (촐킨)"
  },
  store_spiritual_genre_animal_fortune: {
    ja: "動物占い・個性心理学",
    en: "Animal fortune-telling",
    "zh-TW": "動物占卜・個性心理學",
    ko: "동물 점술·개성 심리학"
  },
  store_spiritual_genre_blood_type_birthday: {
    ja: "血液型・誕生日占い",
    en: "Blood type & birthday fortune",
    "zh-TW": "血型・生日占卜",
    ko: "혈액형·생일 점술"
  },
  store_spiritual_genre_name_fortune: {
    ja: "姓名判断",
    en: "Name fortune-telling",
    "zh-TW": "姓名學",
    ko: "성명 판단"
  },
  store_spiritual_genre_direction_fortune: {
    ja: "方位・吉方位（気学・風水方位）",
    en: "Lucky directions",
    "zh-TW": "方位・吉方位（氣學・風水方位）",
    ko: "방위·길방위 (기학·풍수 방위)"
  },
  store_spiritual_genre_palmistry: {
    ja: "手相",
    en: "Palmistry",
    "zh-TW": "手相",
    ko: "손금"
  },
  store_spiritual_genre_physiognomy: {
    ja: "人相・顔相",
    en: "Face reading",
    "zh-TW": "面相",
    ko: "관상·얼굴상"
  },
  store_spiritual_genre_body_reading: {
    ja: "骨相・体相",
    en: "Bone & body reading",
    "zh-TW": "骨相・體相",
    ko: "골상·체상"
  },
  store_spiritual_genre_feng_shui: {
    ja: "風水（家相・間取り）",
    en: "Feng shui (home layout)",
    "zh-TW": "風水（家相・格局）",
    ko: "풍수 (가상·평면)"
  },
  store_spiritual_genre_seal_reading: {
    ja: "印相（はんこ）",
    en: "Seal (hanko) reading",
    "zh-TW": "印相",
    ko: "인상 (도장)"
  },
  store_spiritual_genre_handwriting: {
    ja: "筆跡診断",
    en: "Handwriting analysis",
    "zh-TW": "筆跡分析",
    ko: "필적 진단"
  },
  store_spiritual_genre_voice_reading: {
    ja: "声・話し方診断",
    en: "Voice & speech reading",
    "zh-TW": "聲音・說話方式分析",
    ko: "목소리·말투 진단"
  },
  store_spiritual_genre_clairvoyance: {
    ja: "霊視・霊感",
    en: "Clairvoyance / spiritual insight",
    "zh-TW": "靈視・靈感",
    ko: "영시·영감"
  },
  store_spiritual_genre_remote_viewing: {
    ja: "透視",
    en: "Remote viewing",
    "zh-TW": "透視",
    ko: "투시"
  },
  store_spiritual_genre_clairaudience: {
    ja: "霊聴（声を聞く）",
    en: "Clairaudience",
    "zh-TW": "靈聽",
    ko: "영청 (목소리를 듣기)"
  },
  store_spiritual_genre_channeling: {
    ja: "チャネリング",
    en: "Channeling",
    "zh-TW": "通靈傳訊",
    ko: "채널링"
  },
  store_spiritual_genre_guardian_spirit: {
    ja: "守護霊・指導霊メッセージ",
    en: "Guardian spirit messages",
    "zh-TW": "守護靈・指導靈訊息",
    ko: "수호령·지도령 메시지"
  },
  store_spiritual_genre_higher_self: {
    ja: "ハイヤーセルフ",
    en: "Higher self",
    "zh-TW": "高我",
    ko: "하이어 셀프"
  },
  store_spiritual_genre_past_life: {
    ja: "前世・過去世リーディング",
    en: "Past-life reading",
    "zh-TW": "前世・過去世解讀",
    ko: "전생·과거생 리딩"
  },
  store_spiritual_genre_soul_mission: {
    ja: "来世・魂の使命",
    en: "Future life & soul mission",
    "zh-TW": "來世・靈魂使命",
    ko: "내세·영혼의 사명"
  },
  store_spiritual_genre_aura_reading: {
    ja: "オーラリーディング・オーラ診断",
    en: "Aura reading",
    "zh-TW": "氣場解讀・診斷",
    ko: "오라 리딩·오라 진단"
  },
  store_spiritual_genre_psychic_reading: {
    ja: "サイキックリーディング",
    en: "Psychic reading",
    "zh-TW": "靈能解讀",
    ko: "사이킥 리딩"
  },
  store_spiritual_genre_akashic: {
    ja: "アカシックレコード",
    en: "Akashic records",
    "zh-TW": "阿卡西紀錄",
    ko: "아카식 레코드"
  },
  store_spiritual_genre_ancestor_message: {
    ja: "先祖供養・先祖メッセージ",
    en: "Ancestor messages",
    "zh-TW": "祖先供養・訊息",
    ko: "조상 공양·조상 메시지"
  },
  store_spiritual_genre_mediumship: {
    ja: "故人との対話（ミディアム）",
    en: "Mediumship (connecting with the deceased)",
    "zh-TW": "與逝者對話（靈媒）",
    ko: "고인과의 대화 (미디엄)"
  },
  store_spiritual_genre_animal_communication: {
    ja: "ペットの気持ち（アニマルコミュニケーション）",
    en: "Animal communication",
    "zh-TW": "寵物溝通",
    ko: "반려동물 마음 읽기 (애니멀 커뮤니케이션)"
  },
  store_spiritual_genre_space_clearing: {
    ja: "土地・家の浄化（スペースクリアリング）",
    en: "Space clearing",
    "zh-TW": "土地・房屋淨化",
    ko: "토지·집 정화 (스페이스 클리어링)"
  },
  store_spiritual_genre_spirit_cleansing: {
    ja: "除霊・浄霊",
    en: "Spirit cleansing",
    "zh-TW": "除靈・淨靈",
    ko: "제령·정령"
  },
  store_spiritual_genre_prayer_ritual: {
    ja: "祈祷・祈願・お祓い",
    en: "Prayers & purification rituals",
    "zh-TW": "祈禱・祈願・驅邪",
    ko: "기도·기원·액막이"
  },
  store_spiritual_genre_love_prayer: {
    ja: "縁結び・縁切り祈願",
    en: "Love & relationship prayers",
    "zh-TW": "結緣・斬緣祈願",
    ko: "인연 맺기·인연 끊기 기원"
  },
  store_spiritual_genre_power_stone: {
    ja: "パワーストーン選び・浄化",
    en: "Power stone selection & cleansing",
    "zh-TW": "能量石挑選・淨化",
    ko: "파워스톤 선택·정화"
  },
  store_spiritual_genre_amulet: {
    ja: "お守り・護符・言霊",
    en: "Amulets & talismans",
    "zh-TW": "護身符・符咒・言靈",
    ko: "부적·호부·언령"
  },
  store_spiritual_genre_yuta: {
    ja: "ユタ（沖縄の霊媒・判断）",
    en: "Yuta (Okinawan spiritual medium)",
    "zh-TW": "尤塔（沖繩靈媒）",
    ko: "유타 (오키나와의 영매·판단)"
  },
  store_spiritual_genre_noro: {
    ja: "ノロ（祝女・神女）",
    en: "Noro (Okinawan priestess)",
    "zh-TW": "諾羅（祝女・神女）",
    ko: "노로 (축녀·신녀)"
  },
  store_spiritual_genre_misa: {
    ja: "ミーサ（口寄せ・新仏降ろし）",
    en: "Misa (Okinawan spirit mediumship)",
    "zh-TW": "米薩（口寄せ）",
    ko: "미사 (구요세·신불 내리기)"
  },
  store_spiritual_genre_ancestor_worship: {
    ja: "先祖供養・屋敷の拝み",
    en: "Ancestor worship & household prayers",
    "zh-TW": "祖先供養・家宅祭拜",
    ko: "조상 공양·집터 기도"
  },
  store_spiritual_genre_traditional_ritual: {
    ja: "神事・拝み（地域の伝統）",
    en: "Traditional rituals",
    "zh-TW": "神事・祭拜（地方傳統）",
    ko: "신사 의식·기도 (지역 전통)"
  },
  store_spiritual_genre_shamanism: {
    ja: "シャーマニズム",
    en: "Shamanism",
    "zh-TW": "薩滿",
    ko: "샤머니즘"
  },
  store_spiritual_genre_reiki: {
    ja: "レイキヒーリング",
    en: "Reiki healing",
    "zh-TW": "靈氣療癒",
    ko: "레이키 힐링"
  },
  store_spiritual_genre_remote_healing: {
    ja: "遠隔ヒーリング",
    en: "Remote healing",
    "zh-TW": "遠距療癒",
    ko: "원격 힐링"
  },
  store_spiritual_genre_chakra: {
    ja: "チャクラヒーリング・調整",
    en: "Chakra healing & balancing",
    "zh-TW": "脈輪療癒・調整",
    ko: "차크라 힐링·조정"
  },
  store_spiritual_genre_aura_healing: {
    ja: "オーラヒーリング・波動調整",
    en: "Aura & energy healing",
    "zh-TW": "氣場療癒・波動調整",
    ko: "오라 힐링·파동 조정"
  },
  store_spiritual_genre_crystal_healing: {
    ja: "クリスタルヒーリング",
    en: "Crystal healing",
    "zh-TW": "水晶療癒",
    ko: "크리스털 힐링"
  },
  store_spiritual_genre_angel_healing: {
    ja: "エンジェルヒーリング",
    en: "Angel healing",
    "zh-TW": "天使療癒",
    ko: "엔젤 힐링"
  },
  store_spiritual_genre_theta_healing: {
    ja: "シータヒーリング",
    en: "ThetaHealing",
    "zh-TW": "希塔療癒",
    ko: "세타 힐링"
  },
  store_spiritual_genre_access_bars: {
    ja: "アクセスバーズ",
    en: "Access Bars",
    "zh-TW": "Access Bars",
    ko: "액세스 바즈"
  },
  store_spiritual_genre_emotion_code: {
    ja: "エモーションコード／ボディコード",
    en: "Emotion Code / Body Code",
    "zh-TW": "情緒密碼／身體密碼",
    ko: "이모션 코드 / 바디 코드"
  },
  store_spiritual_genre_pranic_healing: {
    ja: "プラニックヒーリング",
    en: "Pranic healing",
    "zh-TW": "普拉尼克療癒",
    ko: "프라닉 힐링"
  },
  store_spiritual_genre_quantum_touch: {
    ja: "クォンタムタッチ",
    en: "Quantum-Touch",
    "zh-TW": "量子觸療",
    ko: "퀀텀 터치"
  },
  store_spiritual_genre_qigong_healing: {
    ja: "気功ヒーリング",
    en: "Qigong healing",
    "zh-TW": "氣功療癒",
    ko: "기공 힐링"
  },
  store_spiritual_genre_sound_healing: {
    ja: "サウンドヒーリング（シンギングボウル等）",
    en: "Sound healing (singing bowls etc.)",
    "zh-TW": "聲音療癒（頌缽等）",
    ko: "사운드 힐링 (싱잉볼 등)"
  },
  store_spiritual_genre_aroma_healing: {
    ja: "アロマヒーリング",
    en: "Aroma healing",
    "zh-TW": "芳香療癒",
    ko: "아로마 힐링"
  },
  store_spiritual_genre_flower_essence: {
    ja: "フラワーエッセンス",
    en: "Flower essences",
    "zh-TW": "花精",
    ko: "플라워 에센스"
  },
  store_spiritual_genre_color_therapy: {
    ja: "カラーヒーリング・カラーセラピー",
    en: "Color healing & therapy",
    "zh-TW": "色彩療癒",
    ko: "컬러 힐링·컬러 테라피"
  },
  store_spiritual_genre_hypnotherapy: {
    ja: "ヒプノセラピー（催眠療法）",
    en: "Hypnotherapy",
    "zh-TW": "催眠療法",
    ko: "히프노테라피 (최면 요법)"
  },
  store_spiritual_genre_past_life_therapy: {
    ja: "前世療法（過去生退行催眠）",
    en: "Past-life regression",
    "zh-TW": "前世回溯催眠",
    ko: "전생 요법 (과거생 퇴행 최면)"
  },
  store_spiritual_genre_inner_child: {
    ja: "年齢退行・インナーチャイルドワーク",
    en: "Age regression & inner child work",
    "zh-TW": "年齡回溯・內在小孩",
    ko: "연령 퇴행·내면아이 워크"
  },
  store_spiritual_genre_subconscious: {
    ja: "潜在意識書き換え",
    en: "Subconscious reprogramming",
    "zh-TW": "潛意識改寫",
    ko: "잠재의식 리프로그래밍"
  },
  store_spiritual_genre_nlp: {
    ja: "NLP（神経言語プログラミング）",
    en: "NLP",
    "zh-TW": "神經語言程式學",
    ko: "NLP(신경언어 프로그래밍)"
  },
  store_spiritual_genre_eft: {
    ja: "タッピング（EFT）",
    en: "Tapping (EFT)",
    "zh-TW": "敲擊療法（EFT）",
    ko: "태핑(EFT)"
  },
  store_spiritual_genre_meditation: {
    ja: "瞑想・マインドフルネス指導",
    en: "Meditation & mindfulness guidance",
    "zh-TW": "冥想・正念指導",
    ko: "명상·마음챙김 지도"
  },
  store_spiritual_genre_breathing: {
    ja: "呼吸法・リラクゼーション指導",
    en: "Breathing & relaxation guidance",
    "zh-TW": "呼吸法・放鬆指導",
    ko: "호흡법·릴랙세이션 지도"
  },
  store_spiritual_genre_self_hypnosis: {
    ja: "自己催眠指導",
    en: "Self-hypnosis guidance",
    "zh-TW": "自我催眠指導",
    ko: "자기최면 지도"
  },
  store_spiritual_genre_spiritual_counseling: {
    ja: "スピリチュアルカウンセリング",
    en: "Spiritual counseling",
    "zh-TW": "靈性諮詢",
    ko: "스피리추얼 상담"
  },
  store_spiritual_genre_relationship_counseling: {
    ja: "恋愛相談・人間関係相談",
    en: "Love & relationship counseling",
    "zh-TW": "戀愛・人際關係諮詢",
    ko: "연애 상담·인간관계 상담"
  },
  store_spiritual_genre_life_counseling: {
    ja: "人生相談・進路相談",
    en: "Life & career counseling",
    "zh-TW": "人生・進路諮詢",
    ko: "인생 상담·진로 상담"
  },
  store_spiritual_genre_psychological_counseling: {
    ja: "心理カウンセリング",
    en: "Psychological counseling",
    "zh-TW": "心理諮詢",
    ko: "심리 상담"
  },
  store_spiritual_genre_coaching: {
    ja: "コーチング（人生・仕事）",
    en: "Coaching (life & work)",
    "zh-TW": "教練（人生・工作）",
    ko: "코칭(인생·일)"
  },
  store_spiritual_genre_listening: {
    ja: "傾聴・お話し相手",
    en: "Listening & conversation support",
    "zh-TW": "傾聽・陪聊",
    ko: "경청·말벗"
  },
  store_spiritual_genre_fortune_lesson: {
    ja: "占い講座・占い師養成",
    en: "Fortune-telling courses",
    "zh-TW": "占卜講座・占卜師培訓",
    ko: "점술 강좌·점술가 양성"
  },
  store_spiritual_genre_tarot_lesson: {
    ja: "タロット講座",
    en: "Tarot courses",
    "zh-TW": "塔羅講座",
    ko: "타로 강좌"
  },
  store_spiritual_genre_astrology_lesson: {
    ja: "占星術講座",
    en: "Astrology courses",
    "zh-TW": "占星講座",
    ko: "점성술 강좌"
  },
  store_spiritual_genre_reiki_attunement: {
    ja: "レイキ伝授・アチューンメント",
    en: "Reiki attunement",
    "zh-TW": "靈氣傳授・點化",
    ko: "레이키 전수·어튠먼트"
  },
  store_spiritual_genre_healing_lesson: {
    ja: "ヒーリング講座",
    en: "Healing courses",
    "zh-TW": "療癒講座",
    ko: "힐링 강좌"
  },
  store_spiritual_genre_meditation_workshop: {
    ja: "瞑想会・ワークショップ",
    en: "Meditation sessions & workshops",
    "zh-TW": "冥想會・工作坊",
    ko: "명상 모임·워크숍"
  },
  store_spiritual_genre_certification_lesson: {
    ja: "資格取得講座",
    en: "Certification courses",
    "zh-TW": "資格取得講座",
    ko: "자격 취득 강좌"
  },
  store_spiritual_genre_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },
  store_spiritual_format_in_person: {
    ja: "対面（店舗・サロン）",
    en: "In person (shop / salon)",
    "zh-TW": "面對面（店面・沙龍）",
    ko: "대면(가게·살롱)"
  },
  store_spiritual_format_visiting_event: {
    ja: "対面（出張・イベント出店）",
    en: "In person (visiting / events)",
    "zh-TW": "面對面（到府・活動擺攤）",
    ko: "대면(출장·행사 부스)"
  },
  store_spiritual_format_phone: {
    ja: "電話鑑定",
    en: "Phone readings",
    "zh-TW": "電話占卜",
    ko: "전화 감정"
  },
  store_spiritual_format_online: {
    ja: "オンライン（Zoom等）",
    en: "Online (Zoom etc.)",
    "zh-TW": "線上（Zoom等）",
    ko: "온라인(Zoom 등)"
  },
  store_spiritual_format_line_chat: {
    ja: "LINE・チャット鑑定",
    en: "LINE / chat readings",
    "zh-TW": "LINE・聊天占卜",
    ko: "LINE·채팅 감정"
  },
  store_spiritual_format_email_report: {
    ja: "メール・鑑定書（PDF・書面）",
    en: "Email / written reports",
    "zh-TW": "郵件・鑑定書（PDF・書面）",
    ko: "이메일·감정서(PDF·서면)"
  },
  store_spiritual_format_remote_healing: {
    ja: "遠隔ヒーリング",
    en: "Remote healing",
    "zh-TW": "遠距療癒",
    ko: "원격 힐링"
  },
  store_spiritual_group_card: {
    ja: "カード占い（卜術）",
    en: "Card readings",
    "zh-TW": "牌卡占卜（卜術）",
    ko: "카드 점술(복술)"
  },
  store_spiritual_group_birthdate: {
    ja: "生年月日占い（命術）",
    en: "Birth-date fortune-telling",
    "zh-TW": "生年月日占卜（命術）",
    ko: "생년월일 점술(명술)"
  },
  store_spiritual_group_form: {
    ja: "形で見る占い（相術）",
    en: "Reading by form",
    "zh-TW": "形相占卜（相術）",
    ko: "형태로 보는 점술(상술)"
  },
  store_spiritual_group_psychic: {
    ja: "霊感・スピリチュアル鑑定",
    en: "Psychic & spiritual readings",
    "zh-TW": "靈感・靈性鑑定",
    ko: "영감·스피리추얼 감정"
  },
  store_spiritual_group_okinawa: {
    ja: "沖縄・地域の伝統系",
    en: "Okinawan & regional traditions",
    "zh-TW": "沖繩・地方傳統",
    ko: "오키나와·지역 전통 계열"
  },
  store_spiritual_group_healing: {
    ja: "ヒーリング",
    en: "Healing",
    "zh-TW": "療癒",
    ko: "힐링"
  },
  store_spiritual_group_hypnosis: {
    ja: "催眠・潜在意識系",
    en: "Hypnosis & subconscious",
    "zh-TW": "催眠・潛意識",
    ko: "최면·잠재의식 계열"
  },
  store_spiritual_group_counseling: {
    ja: "カウンセリング・コーチング系",
    en: "Counseling & coaching",
    "zh-TW": "諮詢・教練",
    ko: "상담·코칭 계열"
  },
  store_spiritual_group_teaching: {
    ja: "教える・講座系",
    en: "Courses & teaching",
    "zh-TW": "講座・教學",
    ko: "가르치기·강좌 계열"
  },
  store_spiritual_group_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },

  // 形態タグ(軸2：どう営業しているか)。カテゴリー・設備とは別の軸(2026-11-21)。
  store_business_form_mobile_vendor: {
    ja: "キッチンカー・移動販売",
    en: "Food truck / Mobile vendor",
    "zh-TW": "餐車・移動販售",
    ko: "푸드트럭·이동 판매"
  },

  store_business_form_event_booth: {
    ja: "イベント出店",
    en: "Event booth",
    "zh-TW": "活動擺攤",
    ko: "행사 부스"
  },

  store_business_form_visiting_service: {
    ja: "出張・訪問サービス",
    en: "Visiting service",
    "zh-TW": "到府服務",
    ko: "출장·방문 서비스"
  },

  store_business_form_street_spot: {
    ja: "大道芸・路上出店",
    en: "Street performance / Pop-up",
    "zh-TW": "街頭表演・路邊出攤",
    ko: "거리 공연·노점"
  },

  store_profile_business_form_heading: {
    ja: "形態",
    en: "Business type",
    "zh-TW": "型態",
    ko: "형태"
  },

  store_profile_business_form_hint: {
    ja: "固定の店舗がない・場所が変わる営業の形です。当てはまるものがあれば選んでください（複数可）。",
    en: "For businesses without a fixed storefront, or whose location changes. Select all that apply.",
    "zh-TW": "沒有固定店面、或地點會變動的營業型態。如有符合請選擇（可複選）。",
    ko: "고정된 가게가 없거나 장소가 바뀌는 영업 형태입니다. 해당되는 것이 있으면 선택해 주세요(복수 선택 가능)."
  },

  store_account_store_location_mode_label: {
    ja: "固定の店舗の有無",
    en: "Fixed storefront",
    "zh-TW": "是否有固定店面",
    ko: "고정된 가게 유무"
  },

  store_account_store_location_fixed: {
    ja: "固定の店舗がある",
    en: "I have a fixed storefront",
    "zh-TW": "有固定店面",
    ko: "고정된 가게가 있음"
  },

  store_account_store_location_mobile: {
    ja: "固定の店舗はない（キッチンカー・出店・出張など）",
    en: "No fixed storefront (food truck, event booth, visiting service, etc.)",
    "zh-TW": "沒有固定店面（餐車、活動擺攤、到府服務等）",
    ko: "고정된 가게가 없음(푸드트럭·행사 부스·출장 등)"
  },

  store_account_store_activity_prefecture_label: {
    ja: "主な活動エリア（都道府県）",
    en: "Main activity area (prefecture)",
    "zh-TW": "主要活動地區（都道府縣）",
    ko: "주요 활동 지역(도도부현)"
  },

  store_account_store_activity_city_label: {
    ja: "主な活動エリア（市区町村）",
    en: "Main activity area (city / town)",
    "zh-TW": "主要活動地區（市區町村）",
    ko: "주요 활동 지역(시구정촌)"
  },

  store_account_store_activity_hint: {
    ja: "住所は登録しません。出店場所は、今だけ投稿のたびに入力します。",
    en: "No street address is registered. You will enter each sales location when you post.",
    "zh-TW": "不登記詳細地址。每次發佈時，再輸入當天的出店地點。",
    ko: "주소는 등록하지 않습니다. 판매 장소는 지금만 게시물을 올릴 때마다 입력합니다."
  },

  store_account_store_err_activity_area: {
    ja: "活動エリア（都道府県・市区町村）を選んでください",
    en: "Please choose your activity area (prefecture and city).",
    "zh-TW": "請選擇活動地區（都道府縣與市區町村）。",
    ko: "활동 지역(도도부현·시구정촌)을 선택해 주세요"
  },

  store_account_store_err_mobile_country: {
    ja: "住所なしの登録は、日本のお店だけです",
    en: "Registration without an address is available for stores in Japan only.",
    "zh-TW": "無地址登記僅適用於日本的店家。",
    ko: "주소 없는 등록은 일본 가게만 가능합니다"
  },

  store_profile_features_heading: {
    ja: "設備・サービス",
    en: "Facilities & services",
    "zh-TW": "設備・服務",
    ko: "시설·서비스"
  },

  store_profile_features_hint: {
    ja: "あてはまるものだけチェックしてください。チェックしない項目は「未登録」として扱われ、お客さんには非表示となります。",
    en: "Check only what applies. Unchecked items are treated as not registered and are not shown to customers.",
    "zh-TW": "請只勾選符合的項目。未勾選的項目將視為「未註冊」，不會顯示給顧客。",
    ko: "해당되는 항목만 체크해 주세요. 체크하지 않은 항목은 ‘미등록’으로 처리되어 손님에게 표시되지 않습니다."
  },

  store_profile_features_primary: {
    ja: "よく使われる項目",
    en: "Common for your category",
    "zh-TW": "常用項目",
    ko: "자주 사용되는 항목"
  },

  store_profile_features_more: {
    ja: "その他の項目",
    en: "More items",
    "zh-TW": "其他項目",
    ko: "기타 항목"
  },

  store_profile_languages_heading: {
    ja: "対応言語",
    en: "Languages spoken",
    "zh-TW": "對應語言",
    ko: "대응 언어"
  },

  store_profile_languages_hint: {
    ja: "お店・施設で対応できる言語を選んでください。",
    en: "Choose the languages your staff can speak with customers.",
    "zh-TW": "請選擇店家・設施可對應的語言。",
    ko: "가게·시설에서 대응할 수 있는 언어를 선택해 주세요."
  },

  // STEP 44-A｜月額100円カスタマイズ(店主の編集画面 store_custom_*・旅行者の詳細 shop_custom_*)。
  // STEP 44-B｜月額100円プランの申込・解約(店主の編集画面)。
  store_custom_plan_none_signup: {
    ja: "有料店舗カードは未契約です。店舗情報の保存・編集はそのままできます。無料オーナーカード（同意＋本人確認のためのカード登録）で無料公開することもできます。専用アドレスと今だけ投稿を使うには、有料店舗カードの契約（初月800円のみ、2か月目から月額300円・税込）が必要です。料金と条件を確認し、明示的に同意して申し込むと、有料で公開できるようになります。",
    en: "You do not have a paid store card subscription. You can save and edit your shop information as-is, and you can also publish for free with a free owner card (consent + card registration to verify your identity). A paid store card subscription (¥800 for the first month only, then ¥300/month from the second month, tax included) is required to use a dedicated address and Just for Now posts. Review the fees and terms and subscribe with your explicit consent to publish on the paid plan.",
    "zh-TW": "尚未簽約付費店家卡。可直接儲存與編輯店家資訊，也可使用免費店主卡（同意＋為確認本人身分註冊信用卡）免費公開。如需使用專屬網址與「今日限定」投稿，需要付費店家卡合約（首月僅 800 日圓、第二個月起每月 300 日圓，含稅）。確認費用與條件並明確同意申請後，即可付費公開。",
    ko: "유료 가게 카드는 계약하지 않았습니다. 가게 정보 저장·편집은 그대로 할 수 있습니다. 무료 오너 카드(동의＋본인 확인을 위한 카드 등록)로 무료 공개할 수도 있습니다. 전용 주소와 지금만 게시물을 사용하려면 유료 가게 카드 계약(첫 달 800엔만, 2개월째부터 월 세금 포함 300엔)이 필요합니다. 요금과 조건을 확인하고 명시적으로 동의해 신청하면 유료로 공개할 수 있게 됩니다."
  },

  store_custom_plan_canceling: {
    ja: "解約手続き済みです。{date}までは利用でき、その後は店舗カードを旅行者に表示しません（データは残ります）。",
    en: "Cancellation requested. You can use the store card until {date}; after that, it is no longer shown to travelers (your data is kept).",
    "zh-TW": "已完成取消手續。在 {date} 之前可以使用，之後店家卡片將不再顯示給旅客（資料會保留）。",
    ko: "해지 신청이 완료되었습니다. {date}까지 이용할 수 있으며, 그 이후에는 가게 카드를 여행자에게 표시하지 않습니다(데이터는 남습니다)."
  },

  store_custom_plan_expired: {
    ja: "利用期限（{date}）が終了しました。店舗カードは旅行者に表示されていません（非公開）。",
    en: "The contract ended on {date}. Your store card is not shown to travelers (not public).",
    "zh-TW": "使用期限（{date}）已結束。店家卡片不會顯示給旅客（未公開）。",
    ko: "이용 기한({date})이 종료되었습니다. 가게 카드는 여행자에게 표시되지 않습니다(비공개)."
  },

  store_custom_plan_other_active: {
    ja: "このお店の店舗カードの月額契約は、別のアカウントが契約しています。この画面での保存・編集はできますが、このアカウントでは申し込めません。",
    en: "This shop's store card contract belongs to another account. You can still save and edit here, but this account cannot subscribe.",
    "zh-TW": "此店家的店家卡片每月合約由其他帳號簽訂。在此畫面可以儲存・編輯，但此帳號無法申請。",
    ko: "이 가게의 가게 카드 월 계약은 다른 계정이 계약하고 있습니다. 이 화면에서 저장·편집은 할 수 있지만, 이 계정으로는 신청할 수 없습니다."
  },

  store_custom_plan_other_inactive: {
    ja: "以前の契約は、このアカウントには引き継がれません。店舗カードを公開するには、このアカウントで新しく申し込んでください。",
    en: "The previous contract is not transferred to this account. To make the store card public, subscribe with this account.",
    "zh-TW": "先前的合約不會移轉至此帳號。若要公開店家卡片，請以此帳號重新申請。",
    ko: "이전 계약은 이 계정으로 승계되지 않습니다. 가게 카드를 공개하려면 이 계정으로 새로 신청해 주세요."
  },

  store_custom_plan_dates_subscribed: {
    ja: "申込：{date}",
    en: "Subscribed: {date}",
    "zh-TW": "申請：{date}",
    ko: "신청: {date}"
  },

  store_custom_plan_dates_until: {
    ja: "利用期限：{date}",
    en: "Available until: {date}",
    "zh-TW": "使用期限：{date}",
    ko: "이용 기한: {date}"
  },

  store_custom_plan_dates_canceled: {
    ja: "解約手続き：{date}",
    en: "Cancellation requested: {date}",
    "zh-TW": "取消手續：{date}",
    ko: "해지 신청: {date}"
  },

  store_custom_plan_trial_note: {
    ja: "料金は、初月800円のみ、2か月目から月額300円（税込）です。月末締めで、翌月2日に登録済みのカードへ請求します。",
    en: "The fee is ¥800 for the first month only, then ¥300/month from the second month (tax included), billed to your registered card on the 2nd of the following month.",
    "zh-TW": "費用為首月僅 800 日圓、第二個月起每月 300 日圓（含稅），於次月 2 日向已註冊的信用卡請款。",
    ko: "요금은 첫 달 800엔만, 2개월째부터 월 300엔(세금 포함)입니다. 월말 마감으로 다음 달 2일에 등록된 카드에 청구합니다."
  },

  store_custom_plan_card_required: {
    ja: "申し込むには、お支払い方法（クレジットカード）の登録が必要です。",
    en: "A registered payment method (credit card) is required to subscribe.",
    "zh-TW": "申請時需要註冊付款方式（信用卡）。",
    ko: "신청하려면 결제 수단(신용카드) 등록이 필요합니다."
  },

  store_custom_plan_card_link: {
    ja: "カードを登録する →",
    en: "Register a card →",
    "zh-TW": "註冊信用卡 →",
    ko: "카드 등록하기 →"
  },

  store_custom_plan_subscribe_button: {
    ja: "店舗カードを申し込む（初月800円のみ、2か月目から月額300円・税込）",
    en: "Subscribe to the store card (¥800 for the first month only, then ¥300/month from the second month, tax included)",
    "zh-TW": "申請店家卡（首月僅 800 日圓、第二個月起每月 300 日圓，含稅）",
    ko: "가게 카드 신청하기(첫 달 800엔만, 2개월째부터 월 세금 포함 300엔)"
  },

  store_custom_plan_reactivate_button: {
    ja: "解約を取り消して続ける",
    en: "Undo cancellation and continue",
    "zh-TW": "撤銷取消並繼續使用",
    ko: "해지를 취소하고 계속하기"
  },

  store_custom_plan_cancel_button: {
    ja: "解約する",
    en: "Cancel the plan",
    "zh-TW": "取消合約",
    ko: "해지하기"
  },

  store_custom_plan_cancel_confirm: {
    ja: "店舗カードの月額契約を解約しますか？利用期限までは使えます。期限後は店舗カードを旅行者に表示しません（データは残ります）。",
    en: "Cancel the store card contract? You can use it until the end date. After that, your store card is not shown to travelers (your data is kept).",
    "zh-TW": "要取消店家卡的每月合約嗎？在到期日之前仍可使用。到期後，店家卡將不會顯示給旅客（資料會保留）。",
    ko: "가게 카드 월 계약을 해지하시겠습니까? 이용 기한까지는 사용할 수 있습니다. 기한 후에는 가게 카드를 여행자에게 표시하지 않습니다(데이터는 남습니다)."
  },

  store_custom_plan_subscribed: {
    ja: "申し込みました。{date}まで利用できます。",
    en: "Subscribed. Available until {date}.",
    "zh-TW": "已完成申請。可使用至 {date}。",
    ko: "신청했습니다. {date}까지 이용할 수 있습니다."
  },

  store_custom_plan_subscribed_monthly: {
    ja: "申し込みました。解約するまで毎月自動で継続します。",
    en: "Subscribed. It continues monthly until you cancel.",
    "zh-TW": "已完成申請。在解約之前，每個月都會自動續約。",
    ko: "신청했습니다. 해지할 때까지 매월 자동으로 계속됩니다."
  },

  store_custom_plan_reactivated: {
    ja: "解約を取り消しました。{date}まで利用できます。",
    en: "Cancellation undone. Available until {date}.",
    "zh-TW": "已撤銷取消。可使用至 {date}。",
    ko: "해지를 취소했습니다. {date}까지 이용할 수 있습니다."
  },

  store_custom_plan_reactivated_monthly: {
    ja: "解約を取り消しました。解約するまで毎月自動で継続します。",
    en: "Cancellation undone. It continues monthly until you cancel.",
    "zh-TW": "已撤銷取消。在解約之前，每個月都會自動續約。",
    ko: "해지를 취소했습니다. 해지할 때까지 매월 자동으로 계속됩니다."
  },

  store_custom_plan_canceled: {
    ja: "解約手続きをしました。{date}までは利用できます。",
    en: "Cancellation requested. You can use the plan until {date}.",
    "zh-TW": "已辦理取消手續。可使用至 {date}。",
    ko: "해지 신청을 했습니다. {date}까지 이용할 수 있습니다."
  },

  store_custom_plan_already_canceled: {
    ja: "すでに解約手続き済みです（{date}まで利用できます）。",
    en: "Cancellation was already requested (available until {date}).",
    "zh-TW": "已經辦理取消手續（可使用至 {date}）。",
    ko: "이미 해지 신청이 완료되었습니다({date}까지 이용할 수 있습니다)."
  },

  store_custom_plan_err_card: {
    ja: "申し込むには、お支払い方法（クレジットカード）の登録が必要です。",
    en: "A registered payment method (credit card) is required to subscribe.",
    "zh-TW": "申請時需要先註冊付款方式（信用卡）。",
    ko: "신청하려면 결제 수단(신용카드) 등록이 필요합니다."
  },

  store_custom_plan_err_already: {
    ja: "このお店はすでに店舗カードの月額契約をしています。",
    en: "This shop already has a store card contract.",
    "zh-TW": "這家店已經有店家卡的每月合約。",
    ko: "이 가게는 이미 가게 카드 월 계약을 하고 있습니다."
  },

  store_custom_plan_err_unavailable: {
    ja: "店舗カードの月額契約の申し込みは、現在受け付けていません。",
    en: "Sign-up for the store card contract is not available right now.",
    "zh-TW": "店家卡每月合約目前不受理申請。",
    ko: "가게 카드 월 계약 신청은 현재 받고 있지 않습니다."
  },

  store_custom_plan_err_not_active: {
    ja: "解約できる契約がありません。",
    en: "There is no active plan to cancel.",
    "zh-TW": "沒有可取消的合約。",
    ko: "해지할 수 있는 계약이 없습니다."
  },

  store_custom_plan_err_consent: {
    ja: "料金と条件を確認し、同意のチェックを入れてから申し込んでください。",
    en: "Please check the fee and terms and tick the consent box before subscribing.",
    "zh-TW": "請確認價格與條件，並勾選同意後再申請。",
    ko: "요금과 조건을 확인하고 동의 체크를 한 뒤 신청해 주세요."
  },

  store_card_plan_terms_heading: {
    ja: "料金と条件（店舗カード）",
    en: "Fee and terms (store card)",
    "zh-TW": "價格與條件（店家卡）",
    ko: "요금과 조건(가게 카드)"
  },

  store_card_plan_terms_fee: {
    ja: "料金は1店舗につき初月800円のみ（税込）、2か月目から月額300円（税込）です。初月の800円は、申し込んだ月の料金として請求し、初月に月額300円はかかりません。店舗カードの新規作成・引き継ぎのどちらも同じ料金です。",
    en: "The fee is ¥800 for the first month only, then ¥300 per month from the second month, per shop (tax included). The ¥800 for the first month is charged as the fee for the month you subscribe, and the ¥300 monthly fee is not charged in the first month. The same fees apply whether you create a new store card or take over a listing.",
    "zh-TW": "費用為每家店首月僅 800 日圓（含稅）、第二個月起每月 300 日圓（含稅）。首月的 800 日圓將作為申請當月的費用收費，首月不收取每月 300 日圓的費用。無論是新建立店家卡或接手既有店家卡，價格都相同。",
    ko: "요금은 가게 1곳당 첫 달 800엔만(세금 포함), 2개월째부터 월 300엔(세금 포함)입니다. 첫 달 800엔은 신청한 달의 요금으로 청구하며, 첫 달에 월 300엔은 부과되지 않습니다. 가게 카드를 새로 만들든 승계받든 요금은 같습니다."
  },

  store_card_plan_terms_scope: {
    ja: "基本情報（紹介文・写真・営業時間など）と、メニュー・商品紹介、追加リンク、お店のこだわり・ストーリーをすべて含みます。追加の料金はありません。",
    en: "It includes the basic information (description, photos, hours, etc.) and your menu and products, extra links and story. There are no extra fees.",
    "zh-TW": "包含基本資訊（介紹文、照片、營業時間等），以及菜單・商品介紹、追加連結、店家的堅持・故事。沒有額外費用。",
    ko: "기본 정보(소개글·사진·영업시간 등)와 메뉴·상품 소개, 추가 링크, 가게의 고집·스토리를 모두 포함합니다. 추가 요금은 없습니다."
  },

  store_card_plan_terms_billing: {
    ja: "毎月末に締めて、原則として翌月2日に登録したクレジットカードへ請求します。",
    en: "Each month is closed at month end and charged, as a rule, to your registered credit card on the 2nd of the next month.",
    "zh-TW": "每月月底結算，原則上於次月 2 日向您註冊的信用卡收費。",
    ko: "매월 말에 마감해 원칙적으로 다음 달 2일에 등록한 신용카드에 청구합니다."
  },

  store_card_plan_terms_failure: {
    ja: "お支払いができなかった場合は、3日後と7日後に再度請求します。最初の請求ができなかった日から14日を過ぎても未払いの場合は、店舗カードの公開を停止します。",
    en: "If a payment fails, we charge again after 3 days and after 7 days. If the fee is still unpaid more than 14 days after the first failed charge, publication of the store card will be suspended.",
    "zh-TW": "若無法付款，將於 3 天後與 7 天後再次收費。若自首次收費失敗之日起超過 14 天仍未付款，將停止公開店家卡片。",
    ko: "결제가 되지 않은 경우 3일 후와 7일 후에 다시 청구합니다. 첫 청구가 되지 않은 날부터 14일이 지나도 미납인 경우 가게 카드 공개를 중단합니다."
  },

  store_card_plan_terms_proration: {
    ja: "申し込んだ月・解約した月とも日割りはありません。",
    en: "There is no proration for the month you subscribe or cancel.",
    "zh-TW": "申請當月與取消當月均不按日計算。",
    ko: "신청한 달·해지한 달 모두 일할 계산은 없습니다."
  },

  store_card_plan_terms_separate: {
    ja: "今だけ投稿の料金とは別の料金・別の請求です。",
    en: "This is a separate fee and a separate charge from Imadake posts.",
    "zh-TW": "這與今日限定貼文的費用是不同的費用、不同的收費。",
    ko: "지금만 게시물 요금과는 별도 요금·별도 청구입니다."
  },

  store_card_plan_terms_cancel: {
    ja: "いつでも解約でき、解約した月の月末まで利用できます。",
    en: "You can cancel at any time and use the store card until the end of the month you cancel.",
    "zh-TW": "隨時可以取消，可使用至取消當月的月底。",
    ko: "언제든 해지할 수 있으며, 해지한 달 말까지 이용할 수 있습니다."
  },

  store_card_plan_consent_label: {
    ja: "上の料金と条件を確認し、店舗カードの契約（初月800円のみ、2か月目から月額300円・税込）に同意します。",
    en: "I have reviewed the fees and terms above and agree to the store card contract (¥800 for the first month only, then ¥300/month from the second month, tax included).",
    "zh-TW": "我已確認上述費用與條件，並同意店家卡合約（首月僅 800 日圓、第二個月起每月 300 日圓，含稅）。",
    ko: "위 요금과 조건을 확인하고 가게 카드 계약(첫 달 800엔만, 2개월째부터 월 세금 포함 300엔)에 동의합니다."
  },

  // STEP 44-C③｜本番の暦月契約・未払いの表示(店主の編集画面)。
  store_custom_plan_monthly_active: {
    ja: "契約中です（解約するまで毎月継続します）。各月の料金は月末に締めて、翌月2日に請求します。",
    en: "Subscribed (renews monthly until cancelled). Each month's fee is closed at month end and charged on the 2nd of the next month.",
    "zh-TW": "合約中（取消前每月持續）。每月費用於月底結算，次月 2 日收費。",
    ko: "계약 중입니다(해지할 때까지 매월 계속됩니다). 각 달 요금은 월말에 마감해 다음 달 2일에 청구합니다."
  },

  store_managed_plan_heading: {
    ja: "運営管理（月額500円・税込）",
    en: "Managed plan (¥500/month, tax included)",
    "zh-TW": "營運管理（每月 500 日圓・含稅）",
    ko: "운영 관리(월 500엔·세금 포함)"
  },

  store_managed_plan_intro: {
    ja: "お店のページの情報の更新を、運営が代わりに行います。写真や文章などの素材は、公式LINEで送ってください。",
    en: "Our team updates your shop page for you. Send photos and text materials via the official LINE account.",
    "zh-TW": "店家頁面的資訊更新由營運團隊代為處理。照片和文字等素材，請透過官方 LINE 傳送。",
    ko: "가게 페이지 정보 업데이트를 운영 측이 대신합니다. 사진이나 글 등 자료는 공식 LINE으로 보내 주세요."
  },

  store_managed_plan_active_note: {
    ja: "運営管理の契約中です。情報の更新は、公式LINEで素材を送ってください。",
    en: "Your managed plan is active. Send materials via the official LINE account to update your page.",
    "zh-TW": "營運管理合約進行中。如需更新資訊，請透過官方 LINE 傳送素材。",
    ko: "운영 관리 계약 중입니다. 정보 업데이트는 공식 LINE으로 자료를 보내 주세요."
  },

  store_managed_plan_terms_fee: {
    ja: "月額500円（税込）です。店舗カードの月額料金を含みます。",
    en: "¥500 per month (tax included). This includes the store card monthly fee.",
    "zh-TW": "每月 500 日圓（含稅）。包含店家卡的月費。",
    ko: "월 500엔(세금 포함)입니다. 가게 카드 월 요금을 포함합니다."
  },

  store_managed_plan_terms_scope: {
    ja: "運営が代行するのは、お店のページの情報の更新（月1回まで）です。今だけ投稿は代行の対象外で、お店ご自身で行います。",
    en: "We update your shop page information up to once a month. Just for Now posts are not included; please post those yourself.",
    "zh-TW": "營運團隊代為處理的是店家頁面的資訊更新（每月最多 1 次）。今日限定貼文不在代辦範圍內，請店家自行發布。",
    ko: "운영 측이 대행하는 것은 가게 페이지 정보 업데이트(월 1회까지)입니다. 지금만 게시물은 대행 대상이 아니며 가게에서 직접 합니다."
  },

  store_managed_plan_terms_approval: {
    ja: "更新の内容は、公開する前に公式LINEでお送りします。承認の返事をいただいてから公開し、返事がない場合は公開しません。",
    en: "We send the updated content via LINE before publishing, and publish only after your approval. If we receive no reply, we do not publish.",
    "zh-TW": "更新內容在公開前會透過官方 LINE 傳送給您。收到您的同意回覆後才會公開；若沒有回覆，則不會公開。",
    ko: "업데이트 내용은 공개하기 전에 공식 LINE으로 보내드립니다. 승인 답장을 받은 뒤 공개하며, 답장이 없으면 공개하지 않습니다."
  },

  store_managed_plan_terms_change: {
    ja: "月1回を超える更新の依頼は、変更依頼として1回1,000円（税込）です。料金は作業が完了した時点で確定し、完了しなければ請求しません。",
    en: "Extra updates are change requests at ¥1,000 each (tax included). The fee is fixed when the work is completed; if the work is not completed, you are not charged.",
    "zh-TW": "超過每月 1 次的更新請求，屬於變更請求，每次 1,000 日圓（含稅）。費用在作業完成時確定；若未完成，則不會收費。",
    ko: "월 1회를 넘는 업데이트 요청은 변경 요청으로 1회 1,000엔(세금 포함)입니다. 요금은 작업이 완료된 시점에 확정되며, 완료되지 않으면 청구하지 않습니다."
  },

  store_managed_plan_terms_billing: {
    ja: "月額料金は月末に締めて、翌月2日に登録されたクレジットカードへ請求します。店舗カードのプランから切り替えた月は、500円だけを請求します。",
    en: "The monthly fee is closed at month end and charged to the registered credit card on the 2nd of the next month. For the month you switch from the store card plan, only ¥500 is charged.",
    "zh-TW": "月費於月底結算，次月 2 日向已註冊的信用卡收費。從店家卡方案切換的當月，僅收取 500 日圓。",
    ko: "월 요금은 월말에 마감해 다음 달 2일에 등록된 신용카드에 청구합니다. 가게 카드 플랜에서 전환한 달은 500엔만 청구합니다."
  },

  store_managed_plan_terms_cancel: {
    ja: "解約はこの画面からいつでも申し込めます。解約の効力はその月の末日に生じ、日割りはありません。解約した後、店舗カードの月額契約に移行しない場合は、お店のページは非公開になります（保存した内容は消えません）。",
    en: "You can cancel anytime from this page. Cancellation takes effect at the end of that month, with no proration. If you do not switch to the store card monthly plan after canceling, your shop page will be unpublished (your saved content is kept).",
    "zh-TW": "隨時可從這個畫面申請取消。取消於當月最後一天生效，不按日計算。取消後，若未轉移到店家卡每月合約，店家頁面將變為不公開（已儲存的內容不會消失）。",
    ko: "해지는 이 화면에서 언제든 신청할 수 있습니다. 해지 효력은 그 달 말일에 발생하며 일할 계산은 없습니다. 해지 후 가게 카드 월 계약으로 전환하지 않으면 가게 페이지는 비공개가 됩니다(저장한 내용은 사라지지 않습니다)."
  },

  store_managed_plan_consent_label: {
    ja: "上の料金と条件を確認し、運営管理（月額500円・税込）に同意します。",
    en: "I have checked the fee and terms above and agree to the managed plan (¥500/month, tax included).",
    "zh-TW": "我已確認上述價格與條件，並同意營運管理（每月 500 日圓・含稅）。",
    ko: "위 요금과 조건을 확인하고 운영 관리(월 500엔·세금 포함)에 동의합니다."
  },

  store_managed_plan_subscribe_button: {
    ja: "運営管理を申し込む",
    en: "Subscribe to the managed plan",
    "zh-TW": "申請營運管理",
    ko: "운영 관리 신청하기"
  },

  store_managed_plan_upgrade_button: {
    ja: "運営管理に切り替える",
    en: "Switch to the managed plan",
    "zh-TW": "切換至營運管理",
    ko: "운영 관리로 전환하기"
  },

  store_managed_plan_subscribed: {
    ja: "運営管理の申し込みを受け付けました。",
    en: "Your managed plan subscription is complete.",
    "zh-TW": "已收到營運管理的申請。",
    ko: "운영 관리 신청을 접수했습니다."
  },

  store_managed_plan_upgraded: {
    ja: "運営管理に切り替えました。",
    en: "Switched to the managed plan.",
    "zh-TW": "已切換至營運管理。",
    ko: "운영 관리로 전환했습니다."
  },

  store_managed_plan_monthly_active: {
    ja: "契約中です（運営管理・解約するまで毎月継続します）。各月の500円（税込）は月末に締めて、翌月2日に請求します。",
    en: "Your managed plan is active and renews monthly until you cancel. Each month's ¥500 (tax included) is closed at month end and charged on the 2nd of the next month.",
    "zh-TW": "合約進行中（營運管理・在取消前每月自動延續）。每月的 500 日圓（含稅）於月底結算，次月 2 日收費。",
    ko: "계약 중입니다(운영 관리·해지할 때까지 매월 계속됩니다). 각 달 500엔(세금 포함)은 월말에 마감해 다음 달 2일에 청구합니다."
  },

  store_managed_plan_monthly_canceling: {
    ja: "解約手続き済みです（運営管理）。{date}（今月末）まで運営管理が続き、今月分の500円は請求されます。",
    en: "Cancellation requested (managed plan). The managed service continues until {date} (end of this month); this month's ¥500 is still charged.",
    "zh-TW": "已辦理取消手續（營運管理）。營運管理將持續至 {date}（本月月底），本月的 500 日圓仍會收費。",
    ko: "해지 신청이 완료되었습니다(운영 관리). {date}(이번 달 말)까지 운영 관리가 계속되며, 이번 달분 500엔이 청구됩니다."
  },

  store_custom_plan_monthly_canceling: {
    ja: "解約手続き済みです。{date}（今月末）まで利用でき、翌月からは料金が発生しません。今月分の料金は請求されます。",
    en: "Cancellation is scheduled. You can use the service until {date} (the end of this month), and no fees occur from next month. This month's fee will be charged.",
    "zh-TW": "已辦理取消。可使用至 {date}（本月底），次月起不收費。本月費用仍將收費。",
    ko: "해지 신청이 완료되었습니다. {date}(이번 달 말)까지 이용할 수 있으며, 다음 달부터는 요금이 발생하지 않습니다. 이번 달분 요금은 청구됩니다."
  },

  store_custom_plan_monthly_trial_note: {
    ja: "（試験用の契約のため、実際には請求されません）",
    en: "(This is a trial contract; you will not actually be charged.)",
    "zh-TW": "（因為是測試用合約，實際上不會收費）",
    ko: "(시험용 계약이므로 실제로는 청구되지 않습니다)"
  },

  store_custom_plan_past_due: {
    ja: "お支払いが確認できていない料金があります。お支払いが完了しないまま一定期間が過ぎると、店舗カードの表示を停止します（データは残ります）。",
    en: "There is an unpaid charge. If it remains unpaid for a certain period, your store card will stop being shown (your data is kept).",
    "zh-TW": "有尚未確認付款的費用。若經過一段時間仍未完成付款，將停止顯示店家卡（資料會保留）。",
    ko: "결제가 확인되지 않은 요금이 있습니다. 결제가 완료되지 않은 채 일정 기간이 지나면 가게 카드 표시를 중단합니다(데이터는 남습니다)."
  },

  store_custom_plan_suspended: {
    ja: "未払いのため、店舗カードの表示を停止しています（データは残っています）。お支払いが完了すると再開できます。",
    en: "Your store card is not shown because of an unpaid charge (your data is kept). It can resume once the payment is completed.",
    "zh-TW": "因未付款，目前已停止顯示店家卡（資料仍保留）。付款完成後即可恢復。",
    ko: "미납으로 가게 카드 표시를 중단하고 있습니다(데이터는 남아 있습니다). 결제가 완료되면 재개할 수 있습니다."
  },

  store_custom_plan_err_unpaid: {
    ja: "お支払いが確認できていない料金があるため、この操作はできません。",
    en: "This action is not available because there is an unpaid charge.",
    "zh-TW": "因為有尚未確認付款的費用，無法執行此操作。",
    ko: "결제가 확인되지 않은 요금이 있어 이 작업을 할 수 없습니다."
  },

  // STEP 44-C④｜月額100円カスタマイズのご請求・未払い・本人認証(店舗アカウント画面)。
  store_plan_pay_heading: {
    ja: "店舗カードのご請求",
    en: "Store card charges",
    "zh-TW": "店家卡的收費",
    ko: "가게 카드 청구"
  },

  store_plan_pay_intro: {
    ja: "各月の料金（税込）は月末に締めて、翌月2日に登録のカードへ請求します。",
    en: "Each month's fee (tax included) is closed at month end and charged to your registered card on the 2nd of the next month.",
    "zh-TW": "每月費用（含稅）於月底結算，次月 2 日向您註冊的卡片收費。",
    ko: "각 달 요금(세금 포함)은 월말에 마감해 다음 달 2일에 등록된 카드에 청구합니다."
  },

  store_plan_pay_unpaid_total: {
    ja: "未払い：{amount}円",
    en: "Unpaid: ¥{amount}",
    "zh-TW": "未付款：{amount} 日圓",
    ko: "미납: {amount}엔"
  },

  store_plan_pay_line: {
    ja: "{month}　{store}　{amount}円（税込）",
    en: "{month}  {store}  ¥{amount} (tax incl.)",
    "zh-TW": "{month}　{store}　{amount} 日圓（含稅）",
    ko: "{month}　{store}　{amount}엔(세금 포함)"
  },

  store_plan_pay_test_badge: {
    ja: "（試験用の請求）",
    en: "(test charge)",
    "zh-TW": "（測試用收費）",
    ko: "(시험용 청구)"
  },

  store_plan_pay_status_closed: {
    ja: "請求予定（{date}）",
    en: "Scheduled ({date})",
    "zh-TW": "預定收費（{date}）",
    ko: "청구 예정({date})"
  },

  store_plan_pay_status_charging: {
    ja: "請求の処理中です。",
    en: "The charge is being processed.",
    "zh-TW": "正在處理收費。",
    ko: "청구를 처리 중입니다."
  },

  store_plan_pay_status_processing: {
    ja: "決済の処理中です。",
    en: "The payment is processing.",
    "zh-TW": "正在處理付款。",
    ko: "결제를 처리 중입니다."
  },

  store_plan_pay_status_requires_action: {
    ja: "本人認証が必要です。下のボタンから認証して支払いを完了してください。",
    en: "Authentication is required. Use the button below to authenticate and complete the payment.",
    "zh-TW": "需要身分驗證。請使用下方按鈕完成驗證與付款。",
    ko: "본인 인증이 필요합니다. 아래 버튼에서 인증해 결제를 완료해 주세요."
  },

  store_plan_pay_status_payment_failed: {
    ja: "お支払いができませんでした。",
    en: "The payment could not be completed.",
    "zh-TW": "無法完成付款。",
    ko: "결제할 수 없었습니다."
  },

  store_plan_pay_status_review: {
    ja: "マチナウ運営が確認しています。",
    en: "Machinau is reviewing this charge.",
    "zh-TW": "Machinau 營運團隊正在確認中。",
    ko: "Machinau 운영 측이 확인하고 있습니다."
  },

  store_plan_pay_status_paid: {
    ja: "お支払い済み（{date}）",
    en: "Paid ({date})",
    "zh-TW": "已付款（{date}）",
    ko: "결제 완료({date})"
  },

  store_plan_pay_next_retry: {
    ja: "次の自動の再請求：{date}",
    en: "Next automatic retry: {date}",
    "zh-TW": "下一次自動重新收費：{date}",
    ko: "다음 자동 재청구: {date}"
  },

  store_plan_pay_suspend_at: {
    ja: "{date}までにお支払いが確認できない場合、有料の内容の表示を停止します（データは残ります）。",
    en: "If payment is not confirmed by {date}, the paid content will stop being shown (your data is kept).",
    "zh-TW": "若在 {date} 之前仍無法確認付款，將停止顯示付費內容（資料會保留）。",
    ko: "{date}까지 결제가 확인되지 않으면 유료 내용 표시를 중단합니다(데이터는 남습니다)."
  },
  store_plan_pay_suspend_paused: {
    ja: "現在、運営の都合でお支払いの受付を一時停止しています。この間、店舗カードの公開は止まりません。受付の再開後、停止までの期限は止めていた日数だけ延びます。",
    en: "Payments are temporarily paused on our side. Your store card stays public during this time. When payments resume, the deadline is extended by the number of days they were paused.",
    "zh-TW": "目前因營運方面的因素，暫時停止受理付款。在此期間，店家卡的公開不會停止。付款受理恢復後，停止顯示的期限將延長暫停的天數。",
    ko: "현재 운영 측 사정으로 결제 접수를 일시 중단하고 있습니다. 이 기간 동안 가게 카드 공개는 중단되지 않습니다. 접수 재개 후 중단까지의 기한은 중단했던 일수만큼 연장됩니다."
  },

  store_plan_pay_authenticate: {
    ja: "本人認証をして支払う",
    en: "Authenticate and pay",
    "zh-TW": "進行身分驗證並付款",
    ko: "본인 인증하고 결제하기"
  },

  store_plan_pay_pay_now: {
    ja: "今すぐ支払う",
    en: "Pay now",
    "zh-TW": "立即付款",
    ko: "지금 결제하기"
  },

  store_plan_pay_processing: {
    ja: "処理しています…",
    en: "Processing…",
    "zh-TW": "處理中…",
    ko: "처리 중…"
  },

  store_plan_pay_done: {
    ja: "お支払いが完了しました。",
    en: "Payment completed.",
    "zh-TW": "付款已完成。",
    ko: "결제가 완료되었습니다."
  },

  // STEP 54｜支払い済みの請求の領収書(store-receipt.html)への入口。
  store_plan_pay_receipt_link: {
    ja: "領収書を見る",
    en: "View receipt",
    "zh-TW": "查看收據",
    ko: "영수증 보기"
  },

  // STEP 54-B｜返金の記録(運営が Stripe に照会して記録したもの)。
  store_plan_pay_refund_full: {
    ja: "全額返金済み（{amount}円）",
    en: "Fully refunded (¥{amount})",
    "zh-TW": "已全額退款（{amount} 日圓）",
    ko: "전액 환불 완료({amount}엔)"
  },

  store_plan_pay_refund_partial: {
    ja: "一部返金済み（{amount}円）",
    en: "Partially refunded (¥{amount})",
    "zh-TW": "已部分退款（{amount} 日圓）",
    ko: "일부 환불 완료({amount}엔)"
  },

  store_plan_pay_refund_pending: {
    ja: "返金の処理中です",
    en: "Refund in progress",
    "zh-TW": "正在處理退款",
    ko: "환불 처리 중입니다"
  },

  store_plan_pay_auth_incomplete: {
    ja: "本人認証が完了していません。もう一度お試しください。",
    en: "Authentication was not completed. Please try again.",
    "zh-TW": "身分驗證尚未完成。請再試一次。",
    ko: "본인 인증이 완료되지 않았습니다. 다시 시도해 주세요."
  },

  store_plan_pay_failed: {
    ja: "お支払いができませんでした。カードを確認してください。",
    en: "The payment could not be completed. Please check your card.",
    "zh-TW": "無法完成付款。請確認您的卡片。",
    ko: "결제할 수 없었습니다. 카드를 확인해 주세요."
  },

  store_plan_pay_error: {
    ja: "お支払いの操作ができませんでした。時間をおいてもう一度お試しください。",
    en: "The payment action could not be completed. Please try again later.",
    "zh-TW": "無法完成付款操作。請稍後再試一次。",
    ko: "결제 작업을 할 수 없었습니다. 시간을 두고 다시 시도해 주세요."
  },

  store_plan_pay_unavailable: {
    ja: "現在、お支払いの操作は利用できません。",
    en: "Payment actions are not available right now.",
    "zh-TW": "目前無法使用付款操作。",
    ko: "현재 결제 작업을 이용할 수 없습니다."
  },

  store_custom_heading: {
    ja: "店舗カード（初月800円のみ、2か月目から月額300円・税込）",
    en: "Store card (¥800 for the first month only, then ¥300/month from the second month, tax included)",
    "zh-TW": "店家卡（首月僅 800 日圓、第二個月起每月 300 日圓，含稅）",
    ko: "가게 카드(첫 달 800엔만, 2개월째부터 월 세금 포함 300엔)"
  },

  store_custom_intro: {
    ja: "有料店舗カードは、1店舗につき初月800円のみ（税込）、2か月目から月額300円（税込）です。基本情報（紹介文・写真10枚まで・営業時間など）と、メニュー・商品紹介、追加リンク、お店のこだわり・ストーリーをすべて含み、専用アドレスと今だけ投稿が使えます。無料オーナーカード（写真3枚まで表示、専用アドレスなし、今だけ投稿なし）の間は課金されません。有料への移行は、あなたの明示的な同意の後にだけ行います。",
    en: "The paid store card costs ¥800 for the first month only, then ¥300 per month from the second month, per shop (tax included). It includes everything: basic information (description, up to 10 photos, business hours, etc.), menu and product introductions, extra links, and the shop's story, plus a dedicated address and Just for Now posts. You are not charged while on the free owner card (up to 3 photos shown, no dedicated address, no Just for Now posts). Any move to a paid plan happens only after your explicit consent.",
    "zh-TW": "付費店家卡每家店首月僅 800 日圓（含稅）、第二個月起每月 300 日圓（含稅）。包含基本資訊（介紹文、最多 10 張照片、營業時間等）、菜單・商品介紹、追加連結，以及店家的堅持・故事，並可使用專屬網址與「今日限定」投稿。免費店主卡期間（最多顯示 3 張照片、無專屬網址、無「今日限定」投稿）不收費。轉為付費只會在您明確同意之後進行。",
    ko: "유료 가게 카드는 가게 1곳당 첫 달 800엔만(세금 포함), 2개월째부터 월 300엔(세금 포함)입니다. 기본 정보(소개글·사진 10장까지·영업시간 등)와 메뉴·상품 소개, 추가 링크, 가게의 고집·스토리를 모두 포함하며 전용 주소와 지금만 게시물을 사용할 수 있습니다. 무료 오너 카드(사진 3장까지 표시, 전용 주소 없음, 지금만 게시물 없음)인 동안은 청구되지 않습니다. 유료 전환은 명시적 동의 후에만 합니다."
  },

  store_custom_plan_active: {
    ja: "契約中です。{date}まで、店舗カードを旅行者に公開できます。",
    en: "Your contract is active. Your store card can be shown to travelers until {date}.",
    "zh-TW": "合約進行中。至 {date} 為止，店家卡可公開給旅客。",
    ko: "계약 중입니다. {date}까지 가게 카드를 여행자에게 공개할 수 있습니다."
  },

  store_custom_plan_none: {
    ja: "このお店は有料店舗カードを契約していません。店舗情報の保存・編集はそのままできます。公開には、無料オーナーカードへの同意＋クレジットカード登録（登録時0円）、または有料店舗カードの契約が必要です。",
    en: "This shop has no paid store card contract. You can still save and edit shop details. To publish, agree to the free owner card and register a credit card (¥0 at registration), or subscribe to the paid store card.",
    "zh-TW": "這家店沒有付費店家卡合約。店家資訊仍可儲存與編輯。公開需要同意免費店主卡並註冊信用卡（註冊時 0 日圓），或簽訂付費店家卡合約。",
    ko: "이 가게는 유료 가게 카드를 계약하지 않았습니다. 가게 정보 저장·편집은 그대로 할 수 있습니다. 공개하려면 무료 오너 카드 동의＋신용카드 등록(등록 시 0엔) 또는 유료 가게 카드 계약이 필요합니다."
  },

  store_custom_plan_kept: {
    ja: "保存済みの内容は削除されていません。契約中だけ旅行者に表示されます。",
    en: "Your saved content has not been deleted. It is shown to travelers only while the plan is active.",
    "zh-TW": "已儲存的內容不會被刪除。僅在合約期間顯示給旅客。",
    ko: "저장된 내용은 삭제되지 않았습니다. 계약 중인 동안만 여행자에게 표시됩니다."
  },

  store_custom_not_editable: {
    ja: "この店舗は現在編集できません。",
    en: "This shop cannot be edited right now.",
    "zh-TW": "這家店目前無法編輯。",
    ko: "이 가게는 현재 편집할 수 없습니다."
  },

  store_custom_story_label: {
    ja: "お店のこだわり・ストーリー",
    en: "Our story",
    "zh-TW": "店家的堅持・故事",
    ko: "가게의 고집·스토리"
  },

  store_custom_story_placeholder: {
    ja: "1980年に久茂地で創業しました。初代の味を守りながら、二代目の今は地元の食材を使った一品を増やしています。",
    en: "We opened in Kumoji in 1980. While keeping the founder's flavors, the second generation now serves more dishes made with local ingredients.",
    "zh-TW": "1980 年在久茂地創業。在守護第一代味道的同時，第二代的現在增加了使用在地食材的菜色。",
    ko: "1980년에 구모지에서 창업했습니다. 초대 맛을 지키면서 2대째인 지금은 지역 식재료를 쓴 메뉴를 늘리고 있습니다."
  },
  store_custom_story_hint: {
    ja: "お店の歴史・こだわり・大切にしていることなどを紹介できます（{max}字まで）。紹介文が『今のお店の案内』、こちらは『お店の歩みや、大切にしていること』です。",
    en: "Share your shop's history, what you care about, and what makes you special (up to {max} characters). Your description is the guide to your shop today; this is for your shop's story and what you value.",
    "zh-TW": "可以介紹店家的歷史・堅持・重視的事情等（最多 {max} 個字）。介紹文是「現在店家的指南」，這裡是「店家的歷程與重視的事情」。",
    ko: "가게 역사·고집·소중히 여기는 것 등을 소개할 수 있습니다({max}자까지). 소개글이 ‘지금 가게 안내’라면, 이곳은 ‘가게의 발자취와 소중히 여기는 것’입니다."
  },

  store_custom_menu_label: {
    ja: "メニュー・商品紹介",
    en: "Menu and products",
    "zh-TW": "菜單・商品介紹",
    ko: "메뉴·상품 소개"
  },

  store_custom_menu_label_rooms: {
    ja: "部屋・プラン",
    en: "Rooms & plans",
    "zh-TW": "房型・方案",
    ko: "객실·플랜"
  },

  store_custom_menu_label_works: {
    ja: "作品",
    en: "Works",
    "zh-TW": "作品",
    ko: "작품"
  },

  store_custom_menu_label_experience: {
    ja: "体験プラン",
    en: "Experience plans",
    "zh-TW": "體驗方案",
    ko: "체험 플랜"
  },

  store_custom_menu_label_fitness: {
    ja: "レッスン・プラン",
    en: "Lessons & plans",
    "zh-TW": "課程・方案",
    ko: "레슨·플랜"
  },

  store_custom_menu_label_pet: {
    ja: "料金・プラン",
    en: "Prices & plans",
    "zh-TW": "費用・方案",
    ko: "요금·플랜"
  },

  store_custom_menu_label_photo: {
    ja: "撮影プラン",
    en: "Photo plans",
    "zh-TW": "拍攝方案",
    ko: "촬영 플랜"
  },

  store_custom_menu_label_lessons: {
    ja: "レッスン・コース",
    en: "Lessons & courses",
    "zh-TW": "課程",
    ko: "레슨·코스"
  },

  store_custom_menu_label_rental: {
    ja: "レンタル料金",
    en: "Rental fees",
    "zh-TW": "租借費用",
    ko: "렌탈 요금"
  },

  store_custom_menu_label_spiritual: {
    ja: "鑑定メニュー",
    en: "Reading menu",
    "zh-TW": "鑑定菜單",
    ko: "감정 메뉴"
  },

  store_custom_menu_allergens_label: {
    ja: "含まれる原材料（アレルギー）",
    en: "Contains (allergens)",
    "zh-TW": "含有原料（過敏原）",
    ko: "포함된 원재료(알레르기)"
  },

  store_custom_menu_allergens_hint: {
    ja: "含まれるものだけを選んでください。分かる範囲で正確に。分からないものは選ばなくて大丈夫です。選ばなかったものが「含まれていない」という意味にはなりません。",
    en: "Select only what the item contains, as accurately as you can. It is fine to leave items unselected when unsure; unselected items are not shown as 'not contained'.",
    "zh-TW": "只需勾選有含的原料，請盡量正確。不確定可以不勾選；未勾選不代表「不含」。",
    ko: "포함된 것만 선택해 주세요. 아는 범위에서 정확히 선택해 주세요. 모르는 것은 선택하지 않아도 됩니다. 선택하지 않은 것이 ‘포함되지 않았다’는 뜻은 아닙니다."
  },

  store_custom_err_allergens: {
    ja: "{item}のアレルギーの選択が正しくありません。",
    en: "The allergen selection for {item} is invalid.",
    "zh-TW": "{item}的過敏原選擇不正確。",
    ko: "{item}의 알레르기 선택이 올바르지 않습니다."
  },

  store_custom_menu_hint: {
    ja: "最大{max}件。商品名は必須、価格と説明は任意です（空欄の項目は表示しません）。写真は1商品に1枚、お店全体で{photos}枚までです（写真の無い商品も登録できます）。「↑前へ」「↓後へ」で商品の並び順を変えられます。公開ページではこの順番で表示され、一番上の商品は一覧のカードにも出ます。",
    en: "Up to {max} items. A name is required; price and description are optional (empty fields are not shown). One photo per item, up to {photos} photos for the whole shop (items without a photo are fine). Use the Earlier and Later buttons to change the order: your page shows items in this order, and the first item also appears on listing cards.",
    "zh-TW": "最多 {max} 件。商品名稱必填，價格與說明選填（空白的項目不會顯示）。照片每件商品 1 張，全店最多 {photos} 張（沒有照片的商品也可以註冊）。使用「↑ 往前」「↓ 往後」可以變更商品的排列順序。公開頁面會依此順序顯示，最上方的商品也會出現在列表的卡片上。",
    ko: "최대 {max}건. 상품명은 필수, 가격과 설명은 선택입니다(빈 항목은 표시하지 않습니다). 사진은 상품 1개당 1장, 가게 전체로 {photos}장까지입니다(사진 없는 상품도 등록할 수 있습니다). ‘↑ 앞으로’ ‘↓ 뒤로’로 상품 순서를 바꿀 수 있습니다. 공개 페이지에서는 이 순서로 표시되며, 맨 위 상품은 목록 카드에도 나옵니다."
  },

  store_custom_menu_photo_count: {
    ja: "商品写真 {n} / {max}枚",
    en: "Item photos {n} / {max}",
    "zh-TW": "商品照片 {n} / {max} 張",
    ko: "상품 사진 {n} / {max}장"
  },

  store_custom_err_photo_max: {
    ja: "商品写真はお店全体で{max}枚までです。ほかの商品の写真を外してから追加してください。",
    en: "You can add up to {max} item photos for the whole shop. Remove a photo from another item first.",
    "zh-TW": "全店的商品照片最多 {max} 張。請先移除其他商品的照片再新增。",
    ko: "상품 사진은 가게 전체로 {max}장까지입니다. 다른 상품 사진을 제거한 뒤 추가해 주세요."
  },

  store_custom_menu_add: {
    ja: "＋ 商品を追加",
    en: "+ Add an item",
    "zh-TW": "＋ 新增商品",
    ko: "＋ 상품 추가"
  },

  store_custom_menu_item_title: {
    ja: "商品 {n}",
    en: "Item {n}",
    "zh-TW": "商品 {n}",
    ko: "상품 {n}"
  },

  store_custom_menu_name: {
    ja: "商品名",
    en: "Name",
    "zh-TW": "商品名稱",
    ko: "상품명"
  },

  store_custom_menu_price: {
    ja: "価格（任意）",
    en: "Price (optional)",
    "zh-TW": "價格（選填）",
    ko: "가격(선택)"
  },

  store_custom_menu_price_placeholder: {
    ja: "例：650",
    en: "e.g. 650",
    "zh-TW": "例：650",
    ko: "예: 650"
  },

  store_custom_menu_description: {
    ja: "説明（任意）",
    en: "Description (optional)",
    "zh-TW": "說明（選填）",
    ko: "설명(선택)"
  },

  store_custom_menu_photo_add: {
    ja: "写真を選ぶ",
    en: "Choose a photo",
    "zh-TW": "選擇照片",
    ko: "사진 선택"
  },

  store_custom_menu_photo_change: {
    ja: "写真の変更",
    en: "Change photo",
    "zh-TW": "更換照片",
    ko: "사진 변경"
  },

  store_custom_menu_photo_remove: {
    ja: "写真を消す",
    en: "Delete photo",
    "zh-TW": "刪除照片",
    ko: "사진 삭제"
  },

  store_custom_menu_up: {
    ja: "↑ 前へ",
    en: "↑ Earlier",
    "zh-TW": "↑ 往前",
    ko: "↑ 앞으로"
  },

  store_custom_menu_down: {
    ja: "↓ 後へ",
    en: "↓ Later",
    "zh-TW": "↓ 往後",
    ko: "↓ 뒤로"
  },

  store_custom_menu_remove: {
    ja: "この商品を削除",
    en: "Delete this item",
    "zh-TW": "刪除這個商品",
    ko: "이 상품 삭제"
  },

  store_custom_links_label: {
    ja: "追加リンク（SNS・予約先など）",
    en: "Extra links (social media, booking, etc.)",
    "zh-TW": "追加連結（社群媒體・預約管道等）",
    ko: "추가 링크(SNS·예약처 등)"
  },

  store_custom_links_hint: {
    ja: "最大{max}件。https:// で始まるURLだけ登録できます。表示名は任意です（空欄なら種類の名前を表示）。",
    en: "Up to {max} links. Only URLs starting with https:// can be added. The label is optional (the link type is shown if empty).",
    "zh-TW": "最多 {max} 件。只能註冊以 https:// 開頭的網址。顯示名稱選填（空白時顯示類型名稱）。",
    ko: "최대 {max}건. https:// 로 시작하는 URL만 등록할 수 있습니다. 표시명은 선택입니다(비워 두면 종류 이름을 표시)."
  },

  store_custom_links_add: {
    ja: "＋ リンクを追加",
    en: "+ Add a link",
    "zh-TW": "＋ 新增連結",
    ko: "＋ 링크 추가"
  },

  store_custom_link_label_placeholder: {
    ja: "表示名（任意）",
    en: "Label (optional)",
    "zh-TW": "顯示名稱（選填）",
    ko: "표시명(선택)"
  },

  store_custom_link_remove: {
    ja: "削除",
    en: "Remove",
    "zh-TW": "刪除",
    ko: "삭제"
  },

  store_custom_link_type_instagram: {
    ja: "Instagram",
    en: "Instagram",
    "zh-TW": "Instagram",
    ko: "Instagram"
  },

  store_custom_link_type_website: {
    ja: "公式サイト",
    en: "Official website",
    "zh-TW": "官方網站",
    ko: "공식 사이트"
  },

  store_custom_link_type_reservation: {
    ja: "予約ページ",
    en: "Booking",
    "zh-TW": "預約頁面",
    ko: "예약 페이지"
  },

  store_custom_link_type_x: {
    ja: "X",
    en: "X",
    "zh-TW": "X",
    ko: "X"
  },

  store_custom_link_type_facebook: {
    ja: "Facebook",
    en: "Facebook",
    "zh-TW": "Facebook",
    ko: "Facebook"
  },

  store_custom_link_type_tiktok: {
    ja: "TikTok",
    en: "TikTok",
    "zh-TW": "TikTok",
    ko: "TikTok"
  },

  store_custom_link_type_youtube: {
    ja: "YouTube",
    en: "YouTube",
    "zh-TW": "YouTube",
    ko: "YouTube"
  },

  store_custom_link_type_line: {
    ja: "LINE",
    en: "LINE",
    "zh-TW": "LINE",
    ko: "LINE"
  },

  store_custom_link_type_other: {
    ja: "その他のリンク",
    en: "Other link",
    "zh-TW": "其他連結",
    ko: "기타 링크"
  },

  store_custom_save_button: {
    ja: "下書きを保存する",
    en: "Save menu, links and story",
    "zh-TW": "儲存草稿",
    ko: "초안 저장하기"
  },

  store_custom_saving_button: {
    ja: "保存しています…",
    en: "Saving…",
    "zh-TW": "儲存中…",
    ko: "저장 중…"
  },

  store_custom_saved: {
    ja: "保存しました。",
    en: "Saved.",
    "zh-TW": "已儲存。",
    ko: "저장했습니다."
  },

  store_custom_err_plan: {
    ja: "店舗カードの月額契約が無いため、この欄は保存できません。",
    en: "You cannot save this section because this shop has no store card contract.",
    "zh-TW": "因為沒有店家卡每月合約，無法儲存這個欄位。",
    ko: "가게 카드 월 계약이 없어 이 항목은 저장할 수 없습니다."
  },

  store_custom_err_menu: {
    ja: "メニュー・商品の内容を確認してください。",
    en: "Please check your menu items.",
    "zh-TW": "請確認菜單・商品的內容。",
    ko: "메뉴·상품 내용을 확인해 주세요."
  },

  store_custom_err_name: {
    ja: "{item}：商品名を入力してください（{max}字まで・改行なし）。",
    en: "{item}: enter a name (up to {max} characters, single line).",
    "zh-TW": "{item}：請輸入商品名稱（最多 {max} 個字・不可換行）。",
    ko: "{item}: 상품명을 입력해 주세요({max}자까지, 줄바꿈 없음)."
  },

  store_custom_err_description: {
    ja: "{item}：説明が長すぎます（{max}字まで）。",
    en: "{item}: the description is too long (up to {max} characters).",
    "zh-TW": "{item}：說明太長（最多 {max} 個字）。",
    ko: "{item}: 설명이 너무 깁니다({max}자까지)."
  },

  store_custom_err_price: {
    ja: "{item}：価格が長すぎます（{max}字まで・改行なし）。",
    en: "{item}: the price is too long (up to {max} characters, single line).",
    "zh-TW": "{item}：價格太長（最多 {max} 個字・不可換行）。",
    ko: "{item}: 가격이 너무 깁니다({max}자까지, 줄바꿈 없음)."
  },

  store_custom_err_photo: {
    ja: "{item}：写真をもう一度選んでください。",
    en: "{item}: please choose the photo again.",
    "zh-TW": "{item}：請重新選擇照片。",
    ko: "{item}: 사진을 다시 선택해 주세요."
  },

  store_custom_err_link: {
    ja: "リンク{n}：https:// で始まる正しいURLを入力してください（表示名は{max}字まで）。",
    en: "Link {n}: enter a valid URL starting with https:// (label up to {max} characters).",
    "zh-TW": "連結 {n}：請輸入以 https:// 開頭的正確網址（顯示名稱最多 {max} 個字）。",
    ko: "링크{n}: https:// 로 시작하는 올바른 URL을 입력해 주세요(표시명은 {max}자까지)."
  },

  store_custom_err_story: {
    ja: "ストーリーが長すぎるか、使えない文字が含まれています（{max}字まで）。",
    en: "The story is too long or contains characters that cannot be used (up to {max} characters).",
    "zh-TW": "故事太長，或包含無法使用的文字（最多 {max} 個字）。",
    ko: "스토리가 너무 길거나 사용할 수 없는 문자가 포함되어 있습니다({max}자까지)."
  },

  store_custom_err_content: {
    ja: "掲載できない可能性がある表現が含まれているため、保存できませんでした。内容を見直してください。",
    en: "Your text could not be saved because it may contain content we cannot publish. Please review it.",
    "zh-TW": "因為包含可能無法刊登的表現，無法儲存。請檢查內容。",
    ko: "게시할 수 없는 표현이 포함되어 있을 수 있어 저장하지 못했습니다. 내용을 다시 확인해 주세요."
  },

  store_custom_err_photo_content: {
    ja: "掲載できない可能性がある写真が含まれているため、保存できませんでした。写真を見直してください。",
    en: "A photo could not be saved because it may contain content we cannot publish. Please review your photos.",
    "zh-TW": "因為包含可能無法刊登的照片，無法儲存。請檢查照片。",
    ko: "게시할 수 없는 사진이 포함되어 있을 수 있어 저장하지 못했습니다. 사진을 다시 확인해 주세요."
  },

  store_custom_load_error: {
    ja: "店舗カードの契約の情報を読み込めませんでした。時間をおいて再読み込みしてください。",
    en: "Could not load the store card contract information. Please reload later.",
    "zh-TW": "無法載入店家卡合約資訊。請稍後重新載入。",
    ko: "가게 카드 계약 정보를 불러오지 못했습니다. 잠시 후 다시 불러와 주세요."
  },

  shop_custom_story_heading: {
    ja: "お店のこだわり・ストーリー",
    en: "Our story",
    "zh-TW": "店家的堅持・故事",
    ko: "가게의 고집·스토리"
  },

  shop_custom_menu_heading: {
    ja: "メニュー・商品",
    en: "Menu and products",
    "zh-TW": "菜單・商品",
    ko: "메뉴·상품"
  },

  shop_custom_allergens_heading: {
    ja: "含まれる原材料（アレルギー）",
    en: "Contains (allergens)",
    "zh-TW": "含有原料（過敏原）",
    ko: "포함된 원재료(알레르기)"
  },

  shop_custom_allergy_note: {
    ja: "原材料の一部を表示しています。詳しくはお店にご確認ください。",
    en: "Only some ingredients are listed. Please ask the shop for details.",
    "zh-TW": "僅標示部分原料，詳情請向店家確認。",
    ko: "원재료의 일부만 표시하고 있습니다. 자세한 내용은 가게에 확인해 주세요."
  },

  shop_allergen_shrimp: {
    ja: "えび",
    en: "Shrimp",
    "zh-TW": "蝦",
    ko: "새우"
  },

  shop_allergen_crab: {
    ja: "かに",
    en: "Crab",
    "zh-TW": "蟹",
    ko: "게"
  },

  shop_allergen_walnut: {
    ja: "くるみ",
    en: "Walnut",
    "zh-TW": "核桃",
    ko: "호두"
  },

  shop_allergen_wheat: {
    ja: "小麦",
    en: "Wheat",
    "zh-TW": "小麥",
    ko: "밀"
  },

  shop_allergen_buckwheat: {
    ja: "そば",
    en: "Buckwheat",
    "zh-TW": "蕎麥",
    ko: "메밀"
  },

  shop_allergen_egg: {
    ja: "卵",
    en: "Egg",
    "zh-TW": "雞蛋",
    ko: "계란"
  },

  shop_allergen_milk: {
    ja: "乳",
    en: "Milk",
    "zh-TW": "牛奶",
    ko: "우유"
  },

  shop_allergen_peanut: {
    ja: "落花生",
    en: "Peanut",
    "zh-TW": "花生",
    ko: "땅콩"
  },

  shop_custom_links_heading: {
    ja: "リンク",
    en: "Links",
    "zh-TW": "連結",
    ko: "링크"
  },

  store_profile_photos_heading: {
    ja: "写真",
    en: "Photos",
    "zh-TW": "照片",
    ko: "사진"
  },

  store_profile_photos_hint: {
    ja: "お店の写真は最大10枚まで登録できます（無料オーナーカードで表示されるのは3枚まで、有料店舗カードでは10枚まで表示されます）。1枚目はメイン写真として、お店が一覧に並ぶときのカードと、有料店舗カードではお店のページの先頭に出ます。見え方は、このページの下のほうにあるプレビューで確認できます。追加した写真は、下の『下書きを保存する』を押したときに登録されます。",
    en: "You can register up to 10 photos of your shop (up to 3 are shown on the free owner card, and up to 10 on the paid store card). The first photo is the main photo, shown on the card when your shop appears in listings and, on the paid store card, at the top of your shop page. You can check how they look in the preview near the bottom of this page. Added photos are registered when you press Save draft below.",
    "zh-TW": "店家照片最多可註冊 10 張（免費店主卡最多顯示 3 張，付費店家卡最多顯示 10 張）。第 1 張是主要照片，會顯示在店家出現在列表時的卡片上，付費店家卡則也會顯示在店家頁面的最上方。顯示方式可以在這個頁面下方的預覽中確認。新增的照片會在按下下方的「儲存草稿」時註冊。",
    ko: "가게 사진은 최대 10장까지 등록할 수 있습니다(무료 오너 카드에서는 3장까지, 유료 가게 카드에서는 10장까지 표시됩니다). 첫 번째 사진은 메인 사진으로, 가게가 목록에 나열될 때의 카드와 유료 가게 카드에서는 가게 페이지 맨 앞에 나옵니다. 보이는 모습은 이 페이지 아래쪽 미리보기에서 확인할 수 있습니다. 추가한 사진은 아래 '임시 저장하기'를 누를 때 등록됩니다."
  },

  store_profile_photos_count: {
    ja: "{n} / {max}枚",
    en: "{n} / {max} photos",
    "zh-TW": "{n} / {max} 張",
    ko: "{n} / {max}장"
  },

  store_profile_photos_add: {
    ja: "＋ 写真を追加",
    en: "+ Add photos",
    "zh-TW": "＋ 新增照片",
    ko: "＋ 사진 추가"
  },

  store_profile_photos_main_badge: {
    ja: "メイン",
    en: "Main",
    "zh-TW": "主要",
    ko: "메인"
  },

  store_profile_photos_make_main: {
    ja: "メインにする",
    en: "Make main",
    "zh-TW": "設為主要",
    ko: "메인으로 설정"
  },

  store_profile_photos_move_left: {
    ja: "◀ 前へ",
    en: "◀ Earlier",
    "zh-TW": "◀ 往前",
    ko: "◀ 앞으로"
  },

  store_profile_photos_move_right: {
    ja: "後へ ▶",
    en: "Later ▶",
    "zh-TW": "往後 ▶",
    ko: "뒤로 ▶"
  },

  store_profile_photos_remove: {
    ja: "削除",
    en: "Remove",
    "zh-TW": "刪除",
    ko: "삭제"
  },

  store_profile_photos_preparing: {
    ja: "準備中…",
    en: "Preparing…",
    "zh-TW": "準備中…",
    ko: "준비 중…"
  },

  store_profile_photos_progress_prepare: {
    ja: "写真を準備しています…",
    en: "Preparing photos…",
    "zh-TW": "正在準備照片…",
    ko: "사진을 준비하고 있습니다…"
  },

  store_profile_photos_progress_upload: {
    ja: "写真をアップロードしています（{done}/{total}枚）…",
    en: "Uploading photos ({done}/{total})…",
    "zh-TW": "正在上傳照片（{done}/{total} 張）…",
    ko: "사진을 업로드하고 있습니다({done}/{total}장)…"
  },

  store_profile_photos_progress_saving: {
    ja: "写真の安全確認と保存をしています…",
    en: "Checking the photos and saving…",
    "zh-TW": "正在進行照片的安全確認與儲存…",
    ko: "사진 안전 확인과 저장을 하고 있습니다…"
  },

  store_profile_progress_saving: {
    ja: "保存しています…",
    en: "Saving…",
    "zh-TW": "儲存中…",
    ko: "저장하고 있습니다…"
  },

  store_profile_saving_button: {
    ja: "保存中…（そのままお待ちください）",
    en: "Saving… (please wait)",
    "zh-TW": "儲存中…（請稍候）",
    ko: "저장 중…(그대로 기다려 주세요)"
  },

  store_profile_photos_err_type: {
    ja: "写真はJPEG・PNG・WebPで、1枚10MBまでのものを選んでください。",
    en: "Please choose JPEG, PNG or WebP photos up to 10 MB each.",
    "zh-TW": "請選擇 JPEG、PNG 或 WebP 格式的照片，每張不超過 10MB。",
    ko: "사진은 JPEG·PNG·WebP로, 1장당 10MB까지인 것을 선택해 주세요."
  },

  store_profile_photos_err_max: {
    ja: "写真は最大10枚までです。",
    en: "You can add up to 10 photos.",
    "zh-TW": "照片最多 10 張。",
    ko: "사진은 최대 10장까지입니다."
  },

  store_profile_photos_err_prepare: {
    ja: "写真を読み込めませんでした。別の写真をお試しください。",
    en: "This photo could not be read. Please try another photo.",
    "zh-TW": "無法讀取這張照片。請換一張照片試試。",
    ko: "사진을 불러오지 못했습니다. 다른 사진을 시도해 주세요."
  },

  store_profile_photos_err_upload: {
    ja: "写真をアップロードできませんでした。通信状況を確認して、もう一度保存してください。",
    en: "The photos could not be uploaded. Please check your connection and save again.",
    "zh-TW": "無法上傳照片。請確認連線狀況後，再儲存一次。",
    ko: "사진을 업로드하지 못했습니다. 통신 상태를 확인하고 다시 저장해 주세요."
  },

  store_profile_photos_err_content: {
    ja: "掲載できない可能性がある写真が含まれていたため、保存しませんでした。新しく追加した写真を見直してから、もう一度保存してください。",
    en: "Some photos may not be suitable for publishing, so nothing was saved. Please review the newly added photos and save again.",
    "zh-TW": "其中可能包含無法刊登的照片，因此未儲存。請檢視新加入的照片後，再儲存一次。",
    ko: "게시할 수 없는 사진이 포함되어 있을 수 있어 저장하지 않았습니다. 새로 추가한 사진을 다시 확인한 뒤 다시 저장해 주세요."
  },

  store_profile_publish_heading: {
    ja: "公開",
    en: "Publish",
    "zh-TW": "公開",
    ko: "공개"
  },

  store_profile_publish_state_draft: {
    ja: "非公開（下書き）",
    en: "Not public (draft)",
    "zh-TW": "未公開（草稿）",
    ko: "비공개(임시 저장)"
  },

  store_profile_publish_state_published: {
    ja: "公開中",
    en: "Public",
    "zh-TW": "公開中",
    ko: "공개 중"
  },

  store_profile_publish_state_blocked: {
    ja: "公開条件を満たしていないため表示されていません",
    en: "Not shown because the publishing conditions are not met",
    "zh-TW": "未符合公開條件，因此未顯示",
    ko: "공개 조건을 충족하지 않아 표시되지 않습니다"
  },

  store_profile_publish_note_draft: {
    ja: "公開するまで、この情報はお客さんに表示されません。",
    en: "Travelers won't see this information until you publish it.",
    "zh-TW": "在公開之前，這些資訊不會顯示給顧客看。",
    ko: "공개하기 전까지 이 정보는 손님에게 표시되지 않습니다."
  },

  store_profile_publish_note_published: {
    ja: "公開中です。お店の専用ページと、トップページのお店一覧に表示されています。",
    en: "Your shop is public. It appears on its own page and in the shop listings on the top page.",
    "zh-TW": "目前公開中。會顯示在店家的專屬頁面，以及首頁的店家列表中。",
    ko: "공개 중입니다. 가게 전용 페이지와 톱 페이지의 가게 목록에 표시되고 있습니다."
  },

  store_profile_publish_note_blocked: {
    ja: "下の条件をすべて満たすと、操作しなくても表示に戻ります。",
    en: "Once all the conditions below are met, it will be shown again automatically.",
    "zh-TW": "只要符合以下所有條件，就會自動恢復顯示，無需任何操作。",
    ko: "아래 조건을 모두 충족하면 조작하지 않아도 다시 표시됩니다."
  },

  store_profile_publish_checklist_intro: {
    ja: "✓はできていること、×はあと必要なことです。×の下に、直し方が書いてあります。",
    en: "✓ means done, × means still needed. How to fix each × is written under it.",
    "zh-TW": "✓ 表示已完成，× 表示還需要完成的事項。每個 × 的下方都寫有修正方法。",
    ko: "✓는 완료된 것, ×는 아직 필요한 것입니다. × 아래에 고치는 방법이 적혀 있습니다."
  },
  store_profile_publish_checklist_heading: {
    ja: "公開の条件（保存した内容で判定します）",
    en: "Conditions for publishing (checked against the saved content)",
    "zh-TW": "公開條件（依已儲存的內容判定）",
    ko: "공개 조건(저장한 내용으로 판단합니다)"
  },
  store_profile_publish_why_save: {
    ja: "なぜ保存がいるの？ 保存するときに、内容の自動チェック（不適切な内容がないかの確認）をします。チェック済みの内容だけを公開するため、上の条件は保存した内容で判定します。入力したら「下書きを保存する」を押してください。",
    en: "Why do you need to save? Saving runs an automatic check on your content (to make sure nothing inappropriate is included). Only checked content can be published, so the conditions above are judged on what you have saved. After editing, press “Save draft”.",
    "zh-TW": "為什麼需要儲存？儲存時會自動檢查內容（確認是否含有不適當的內容）。只有檢查過的內容才能公開，因此上方條件是以已儲存的內容判定。輸入後請按「儲存草稿」。",
    ko: "왜 저장이 필요한가요? 저장할 때 내용 자동 확인(부적절한 내용이 없는지 확인)을 합니다. 확인된 내용만 공개하기 위해 위 조건은 저장한 내용으로 판단합니다. 입력한 뒤 '임시 저장하기'를 눌러 주세요."
  },

  store_profile_publish_cond_photo: {
    ja: "写真が1枚以上保存されている",
    en: "At least one photo is saved",
    "zh-TW": "已儲存 1 張以上的照片",
    ko: "사진이 1장 이상 저장되어 있음"
  },

  store_profile_publish_cond_description: {
    ja: "紹介文が保存されている",
    en: "A description is saved",
    "zh-TW": "已儲存介紹文",
    ko: "소개글이 저장되어 있음"
  },

  store_profile_publish_cond_moderation: {
    ja: "自動チェック（不適切な内容が含まれていないかの確認）が済んでいる",
    en: "The automatic check (for inappropriate content) is done",
    "zh-TW": "已完成自動檢查（確認是否含有不適當內容）",
    ko: "자동 확인(부적절한 내용이 포함되지 않았는지 확인)이 완료됨"
  },

  store_profile_publish_cond_owner: {
    ja: "あなたがこのお店の管理者として登録されている",
    en: "You are registered as this shop's manager",
    "zh-TW": "您已註冊為這家店的管理者",
    ko: "당신이 이 가게의 관리자로 등록되어 있음"
  },

  store_profile_publish_cond_store_active: {
    ja: "お店の登録が有効になっている",
    en: "The shop's registration is active",
    "zh-TW": "店家的註冊已生效",
    ko: "가게 등록이 유효함"
  },

  store_profile_publish_cond_location: {
    ja: "お店の場所が地図で登録されている",
    en: "The shop's location is set on the map",
    "zh-TW": "店家的位置已在地圖上註冊",
    ko: "가게 위치가 지도에 등록되어 있음"
  },

  store_profile_publish_cond_country: {
    ja: "公開できる地域にある（現在は日本国内の店舗・施設のみ）",
    en: "In a supported area (currently businesses in Japan only)",
    "zh-TW": "位於可公開的地區（目前僅限日本國內的店家・設施）",
    ko: "공개할 수 있는 지역에 있음(현재는 일본 국내 점포·시설만)"
  },

  store_profile_publish_cond_duplicates: {
    ja: "同じお店の掲載が重なっていない",
    en: "There is no duplicate listing for this shop",
    "zh-TW": "沒有重複刊登同一家店",
    ko: "같은 가게 게시가 겹치지 않음"
  },

  store_profile_publish_cond_plan: {
    ja: "有料店舗カードの契約、または無料オーナーカード（同意＋カード登録）が有効",
    en: "A paid store card contract, or a free owner card (consent + card registration), is active",
    "zh-TW": "付費店家卡合約，或免費店主卡（同意＋信用卡登錄）有效",
    ko: "유료 가게 카드 계약, 또는 무료 오너 카드(동의＋카드 등록)가 유효함"
  },

  store_profile_publish_fix_photo: {
    ja: "『写真』に1枚以上追加して、『下書きを保存する』を押してください。",
    en: "Add at least one photo under Photos, then press Save draft.",
    "zh-TW": "請在「照片」加入 1 張以上的照片，然後按下「儲存草稿」。",
    ko: "'사진'에 1장 이상 추가하고 '임시 저장하기'를 눌러 주세요."
  },

  store_profile_publish_fix_description: {
    ja: "『紹介文』を入力して、『下書きを保存する』を押してください。",
    en: "Write a description, then press Save draft.",
    "zh-TW": "請輸入「介紹文」，然後按下「儲存草稿」。",
    ko: "'소개글'을 입력하고 '임시 저장하기'를 눌러 주세요."
  },

  store_profile_publish_fix_moderation: {
    ja: "『下書きを保存する』をもう一度押してください。",
    en: "Press Save draft once more.",
    "zh-TW": "請再按一次「儲存草稿」。",
    ko: "'임시 저장하기'를 다시 눌러 주세요."
  },

  store_profile_publish_fix_owner: {
    ja: "運営へお問い合わせください。",
    en: "Please contact the Machinau team.",
    "zh-TW": "請聯絡營運團隊。",
    ko: "운영 측에 문의해 주세요."
  },

  store_profile_publish_fix_store_active: {
    ja: "運営の確認が終わるまでお待ちください。停止中の場合は運営へお問い合わせください。",
    en: "Please wait until the Machinau team finishes its review. If the business is suspended, please contact the Machinau team.",
    "zh-TW": "請等候營運團隊確認完成。若目前處於停止狀態，請聯絡營運團隊。",
    ko: "운영 측 확인이 끝날 때까지 기다려 주세요. 중지 중인 경우 운영 측에 문의해 주세요."
  },

  store_profile_publish_fix_location: {
    ja: "運営へお問い合わせください。",
    en: "Please contact the Machinau team.",
    "zh-TW": "請聯絡營運團隊。",
    ko: "운영 측에 문의해 주세요."
  },

  store_profile_publish_fix_country: {
    ja: "現在は日本国内の店舗・施設だけを公開できます。",
    en: "Currently only businesses in Japan can be published.",
    "zh-TW": "目前僅能公開日本國內的店家・設施。",
    ko: "현재는 일본 국내 점포·시설만 공개할 수 있습니다."
  },

  store_profile_publish_fix_duplicates: {
    ja: "マチナウに掲載中の同じ店舗・施設がある可能性があります。お店の詳細画面の「このお店の方へ：お店の情報を管理する（引き継ぎ）」から「登録済みの自分の店舗につなぐ」を選ぶと解消できます。分からない場合は公式LINE（https://lin.ee/zjtyOaQ）でご相談ください。",
    en: "The same business may already be listed on Machinau. Open the listing's detail page, choose \"Own this business? Claim / manage this listing\", then link it to your registered business to resolve this. If you need help, contact us on LINE: https://lin.ee/zjtyOaQ",
    "zh-TW": "Machinau 上可能已有刊登中的相同店家・設施。請從店家詳細畫面的「這間店家的業者：管理店家資訊」選擇連結到已註冊的我的店家，即可解除。如需協助，請透過官方LINE（https://lin.ee/zjtyOaQ）聯絡我們。",
    ko: "Machinau에 게시 중인 같은 점포·시설이 있을 수 있습니다. 가게 상세 화면의 '이 가게 분께: 가게 정보 관리하기(인수)'에서 '등록된 내 점포에 연결하기'를 선택하면 해결할 수 있습니다. 모르겠으면 공식 LINE(https://lin.ee/zjtyOaQ)으로 상담해 주세요."
  },

  store_profile_publish_fix_plan: {
    ja: "下の無料オーナーカード（同意＋カード登録）で無料公開するか、有料店舗カード（初月800円のみ、2か月目から月額税込300円）を申し込んでください。",
    en: "Publish for free with the free owner card below (consent + card registration), or subscribe to the paid store card (¥800 for the first month only, then ¥300/month tax included).",
    "zh-TW": "可使用下方免費店主卡（同意＋信用卡登錄）免費公開，或申請付費店家卡（首月僅 800 日圓、第二個月起每月含稅 300 日圓）。",
    ko: "아래 무료 오너 카드(동의＋카드 등록)로 무료 공개하거나, 유료 가게 카드(첫 달은 800엔만, 2개월째부터 월 세금 포함 300엔)를 신청해 주세요."
  },
  store_profile_publish_fix_photo_unsaved: {
    ja: "写真は入っていますが、まだ保存されていません。『下書きを保存する』を押してください。",
    en: "Your photo is added but not saved yet. Press Save draft.",
    "zh-TW": "照片已加入，但尚未儲存。請按下「儲存草稿」。",
    ko: "사진은 들어 있지만 아직 저장되지 않았습니다. '임시 저장하기'를 눌러 주세요."
  },
  store_profile_publish_fix_photo_check: {
    ja: "写真は保存されていますが、確認が通っていません。『下書きを保存する』をもう一度押してください。",
    en: "Your photo is saved but has not passed the check. Press Save draft once more.",
    "zh-TW": "照片已儲存，但尚未通過確認。請再按一次「儲存草稿」。",
    ko: "사진은 저장되어 있지만 확인을 통과하지 못했습니다. '임시 저장하기'를 다시 눌러 주세요."
  },
  store_profile_publish_fix_description_unsaved: {
    ja: "紹介文は入力されていますが、まだ保存されていません。『下書きを保存する』を押してください。",
    en: "Your description is written but not saved yet. Press Save draft.",
    "zh-TW": "介紹文已輸入，但尚未儲存。請按下「儲存草稿」。",
    ko: "소개글은 입력되어 있지만 아직 저장되지 않았습니다. '임시 저장하기'를 눌러 주세요."
  },

  store_profile_publish_save_first: {
    ja: "保存していない変更があります。『下書きを保存する』を押してから、公開してください。",
    en: "You have unsaved changes. Press \"Save draft\" first, then publish.",
    "zh-TW": "有尚未儲存的變更。請先按下「儲存草稿」，然後再公開。",
    ko: "저장하지 않은 변경 사항이 있습니다. '임시 저장하기'를 누른 뒤 공개해 주세요."
  },


  store_claim_plan_label: {
    ja: "どちらのカードで引き継ぎますか",
    en: "Which card will you take over with?",
    "zh-TW": "要用哪一種卡接管？",
    ko: "어느 카드로 인수하시겠습니까"
  },
  store_claim_plan_free: {
    ja: "無料オーナーカード（無料・写真3枚まで・専用アドレスなし）",
    en: "Free owner card (free, up to 3 photos, no dedicated address)",
    "zh-TW": "免費店主卡（免費、最多 3 張照片、無專屬網址）",
    ko: "무료 오너 카드(무료·사진 3장까지·전용 주소 없음)"
  },
  store_claim_plan_paid: {
    ja: "有料店舗カード（初月800円のみ、2か月目から月額税込300円・専用アドレスと今だけ投稿）",
    en: "Paid store card (¥800 first month only, then ¥300/month tax included, dedicated address and Just for Now posts)",
    "zh-TW": "付費店家卡（首月僅 800 日圓、第二個月起每月含稅 300 日圓、專屬網址與「今日限定」投稿）",
    ko: "유료 가게 카드(첫 달은 800엔만, 2개월째부터 월 세금 포함 300엔·전용 주소와 지금만 게시물)"
  },
  store_free_card_heading: {
    ja: "無料オーナーカードで公開する",
    en: "Publish with a free owner card",
    "zh-TW": "使用免費店主卡公開",
    ko: "무료 오너 카드로 공개하기"
  },
  store_free_card_intro: {
    ja: "まず無料で、街を探している旅行者に知ってもらえます。写真は3枚まで、店名・住所・営業時間・電話番号と簡易紹介が表示されます。専用アドレスと今だけ投稿は有料店舗カード（初月800円のみ、2か月目から月額税込300円）の機能です。",
    en: "Start for free and be found by travelers exploring the town. Up to 3 photos, with your name, address, hours, phone number and a short introduction. A dedicated address and Just for Now posts are paid store card features (¥800 for the first month only, then ¥300/month tax included).",
    "zh-TW": "先免費讓正在探索街道的旅客認識您。最多 3 張照片，顯示店名、地址、營業時間、電話與簡短介紹。專屬網址與「今日限定」投稿為付費店家卡功能（首月僅 800 日圓、第二個月起每月含稅 300 日圓）。",
    ko: "먼저 무료로, 거리를 찾고 있는 여행자에게 알릴 수 있습니다. 사진은 3장까지, 가게명·주소·영업시간·전화번호와 간단한 소개가 표시됩니다. 전용 주소와 지금만 게시물은 유료 가게 카드(첫 달은 800엔만, 2개월째부터 월 세금 포함 300엔)의 기능입니다."
  },
  store_free_card_no_charge: {
    ja: "無料の間は一切課金しません。本人確認のためクレジットカードの登録が必要です（カード番号はマチナウに保存されません）。有料への移行は、あなたの同意なしには行いません。",
    en: "You will not be charged while on the free card. A credit card registration is required to verify your identity (your card number is not stored by Machinau). We will never move you to a paid plan without your consent.",
    "zh-TW": "免費期間絕不收費。為確認本人身分，需要登錄信用卡（卡號不會保存在 Machinau）。未經您的同意，絕不會轉為付費。",
    ko: "무료인 동안에는 일절 청구하지 않습니다. 본인 확인을 위해 신용카드 등록이 필요합니다(카드 번호는 Machinau에 저장되지 않습니다). 유료로 전환은 당신의 동의 없이 하지 않습니다."
  },
  store_free_card_consent_label: {
    ja: "無料オーナーカードの条件（写真3枚まで・専用アドレスなし・今だけ投稿なし・無料の間は課金なし）に同意します",
    en: "I agree to the free owner card terms (up to 3 photos, no dedicated address, no Just for Now posts, no charges while free)",
    "zh-TW": "我同意免費店主卡的條件（最多 3 張照片、無專屬網址、無「今日限定」投稿、免費期間不收費）",
    ko: "무료 오너 카드 조건(사진 3장까지·전용 주소 없음·지금만 게시물 없음·무료인 동안 청구 없음)에 동의합니다"
  },
  store_free_card_card_required: {
    ja: "公開にはクレジットカードの登録が必要です。",
    en: "Credit card registration is required to publish.",
    "zh-TW": "公開需要登錄信用卡。",
    ko: "공개에는 신용카드 등록이 필요합니다."
  },
  store_free_card_publish_button: {
    ja: "無料で公開する",
    en: "Publish for free",
    "zh-TW": "免費公開",
    ko: "무료로 공개하기"
  },
  store_free_card_active_note: {
    ja: "無料オーナーカードで公開中です。専用アドレスと今だけ投稿を使うには、下の有料店舗カードをお申し込みください。",
    en: "You are published with a free owner card. To use a dedicated address and Just for Now posts, subscribe to the paid store card below.",
    "zh-TW": "目前以免費店主卡公開中。如需專屬網址與「今日限定」投稿，請申請下方的付費店家卡。",
    ko: "무료 오너 카드로 공개 중입니다. 전용 주소와 지금만 게시물을 사용하려면 아래 유료 가게 카드를 신청해 주세요."
  },
  shop_free_owner_card_badge: {
    ja: "お店公式",
    en: "Official listing",
    "zh-TW": "店家官方",
    ko: "가게 공식"
  },

  store_profile_publish_button: {
    ja: "公開する",
    en: "Publish",
    "zh-TW": "公開",
    ko: "공개하기"
  },

  store_profile_unpublish_button: {
    ja: "非公開に戻す",
    en: "Make private",
    "zh-TW": "改回未公開",
    ko: "비공개로 되돌리기"
  },

  store_profile_publish_confirm: {
    ja: "保存済みの内容を旅行者に公開します。よろしいですか？",
    en: "Publish the saved content to travelers?",
    "zh-TW": "要將已儲存的內容公開給遊客看嗎？",
    ko: "저장된 내용을 여행자에게 공개합니다. 괜찮습니까?"
  },

  store_profile_unpublish_confirm: {
    ja: "旅行者への公開をやめて、非公開（下書き）に戻します。よろしいですか？",
    en: "Stop showing this to travelers and make it private (draft)?",
    "zh-TW": "要停止向遊客公開，改回未公開（草稿）嗎？",
    ko: "여행자에게 공개를 중지하고 비공개(임시 저장)로 되돌립니다. 괜찮습니까?"
  },

  store_profile_publishing_button: {
    ja: "確認しています…",
    en: "Checking…",
    "zh-TW": "確認中…",
    ko: "확인하고 있습니다…"
  },

  store_profile_published_message: {
    ja: "公開しました。",
    en: "Published.",
    "zh-TW": "已公開。",
    ko: "공개했습니다."
  },

  store_profile_unpublished_message: {
    ja: "非公開に戻しました。",
    en: "It is now private.",
    "zh-TW": "已改回未公開。",
    ko: "비공개로 되돌렸습니다."
  },

  store_profile_publish_err_conditions: {
    ja: "公開の条件を満たしていません。条件の一覧を確認してください。",
    en: "The publishing conditions are not met. Please check the list of conditions.",
    "zh-TW": "尚未符合公開條件。請確認條件列表。",
    ko: "공개 조건을 충족하지 않았습니다. 조건 목록을 확인해 주세요."
  },

  store_profile_publish_err_content: {
    ja: "店名または紹介文に、掲載できない可能性がある表現が含まれています。紹介文を見直して保存してください。店名については運営へお問い合わせください。",
    en: "The business name or description may contain content that can't be published. Please review the description and save. For the business name, please contact the Machinau team.",
    "zh-TW": "店名或介紹文中可能含有無法刊登的表述。請檢視介紹文後儲存。關於店名，請聯絡營運團隊。",
    ko: "가게명 또는 소개글에 게시할 수 없는 표현이 포함되어 있을 수 있습니다. 소개글을 다시 확인하고 저장해 주세요. 가게명에 대해서는 운영 측에 문의해 주세요."
  },

  store_profile_save_button_published: {
    ja: "変更を保存する",
    en: "Save changes",
    "zh-TW": "儲存變更",
    ko: "변경 사항 저장하기"
  },

  store_profile_saved_published: {
    ja: "変更を保存しました。",
    en: "Changes saved.",
    "zh-TW": "已儲存變更。",
    ko: "변경 사항을 저장했습니다."
  },

  store_claim_heading: {
    ja: "このお店を管理する（マチナウに掲載中のお店の引き継ぎ）",
    en: "Manage this business (take over a listing on Machinau)",
    "zh-TW": "管理這家店（接手 Machinau 刊登中的店家）",
    ko: "이 가게 관리하기(Machinau에 게시 중인 가게 인수)"
  },

  store_claim_linked_notice: {
    ja: "このお店は、すでに別の店舗アカウントが管理しているため、引き継げません。ご不明な点はマチナウ運営へお問い合わせください。",
    en: "This listing is already managed by another store account, so it cannot be taken over. Please contact Machinau if you have questions.",
    "zh-TW": "這家店已由另一個店家帳號管理，因此無法接手。如有任何疑問，請聯絡 Machinau 營運團隊。",
    ko: "이 가게는 이미 다른 점포 계정이 관리하고 있어 인수할 수 없습니다. 궁금한 점은 Machinau 운영 측에 문의해 주세요."
  },

  store_claim_process_note: {
    ja: "引き継ぎでは、無料オーナーカード（同意＋本人確認のためのカード登録、無料の間は課金なし）か、有料店舗カードの契約（初月800円のみ、2か月目から月額300円・税込）のどちらかを選べます。カード登録と下の同意が済むと、マチナウ運営の確認なしで、すぐに引き継ぎが完了します。掲載中の紹介文・営業時間などは、あなたの店舗情報（非公開の下書き）に引き継がれます。無料オーナーカードで公開する場合は専用アドレスはなく（写真3枚まで表示、今だけ投稿は使えません）、有料店舗カードで公開すると、お店専用の独自アドレス（URL）がもらえ、マップやSNSから直接リンクできます。旅行者への表示は、店舗情報を公開するまで変わりません（公開の瞬間に無料掲載と切り替わります）。引き継ぎは、そのお店を管理する正当な権限のある方だけが行えます。心当たりのない引き継ぎや間違いにお気づきの場合は、お問い合わせページまたは公式LINE（https://lin.ee/zjtyOaQ）へご連絡ください。運営で確認し、正当な権限のない引き継ぎは解除できます。",
    en: "When taking over a listing, you can choose either the free owner card (consent + card registration to verify your identity, no charges while free) or the paid store card plan (¥800 for the first month only, then ¥300/month from the second month, tax included). Once your card is registered and you agree below, the takeover completes immediately without Machinau's review. The published description, business hours, etc. are carried into your shop information (an unpublished draft). Publishing with a free owner card has no dedicated address (up to 3 photos shown, no Just for Now posts); publishing with a paid store card gives you your own unique address (URL) for your shop, which you can link directly from maps and social media. What travelers see does not change until you publish (the free listing switches over at the moment you publish). Only a person with proper authority to manage the shop may take over its listing. If you notice a takeover you do not recognize, or a mistake, please contact us via the contact page or our official LINE account (https://lin.ee/zjtyOaQ). We will check, and a takeover made without proper authority can be cancelled.",
    "zh-TW": "接手時可選擇免費店主卡（同意＋為確認本人身分註冊信用卡，免費期間不收費）或付費店家卡合約（首月僅 800 日圓、第二個月起每月 300 日圓，含稅）。完成信用卡註冊並同意下方條款後，無需 Machinau 營運方確認即可立即完成接手。刊登中的介紹文、營業時間等，將繼承至您的店家資訊（未公開的草稿）。以免費店主卡公開時無專屬網址（最多顯示 3 張照片、不能使用「今日限定」投稿）；以付費店家卡公開時，您將獲得店家專屬的獨特網址（URL），可從地圖或社群媒體直接連結。在公開店家資訊之前，旅客看到的內容不會改變（公開的瞬間會與免費刊登切換）。只有有正當權限管理該店家的人，才能接手刊登。如發現不認識的接手或錯誤，請透過聯絡我們頁面或官方LINE（https://lin.ee/zjtyOaQ）聯絡我們。我們會進行確認，沒有正當權限的接手可以解除。",
    ko: "인수에서는 무료 오너 카드(동의＋본인 확인을 위한 카드 등록, 무료인 동안 청구 없음)나 유료 가게 카드 계약(첫 달은 800엔만, 2개월째부터 월 300엔·세금 포함) 중 하나를 선택할 수 있습니다. 카드 등록과 아래 동의가 끝나면 Machinau 운영 측 확인 없이 바로 인수가 완료됩니다. 게시 중인 소개글·영업시간 등은 당신의 가게 정보(비공개 임시 저장)에 인수됩니다. 무료 오너 카드로 공개하는 경우 전용 주소는 없고(사진 3장까지 표시, 지금만 게시물은 사용할 수 없습니다), 유료 가게 카드로 공개하면 가게 전용 고유 주소(URL)를 받을 수 있어 지도나 SNS에서 직접 링크할 수 있습니다. 여행자에게 보이는 표시는 가게 정보를 공개하기 전까지 바뀌지 않습니다(공개하는 순간 무료 게시와 전환됩니다). 인수는 그 가게를 관리할 정당한 권한이 있는 분만 할 수 있습니다. 기억에 없는 인수나 잘못을 발견하신 경우 문의 페이지 또는 공식 LINE(https://lin.ee/zjtyOaQ)으로 연락해 주세요. 운영 측에서 확인하며, 정당한 권한이 없는 인수는 해제할 수 있습니다."
  },

  store_claim_target_label: {
    ja: "どのように引き継ぎますか",
    en: "How do you want to take it over?",
    "zh-TW": "您想如何接手？",
    ko: "어떻게 인수하시겠습니까"
  },

  store_claim_target_new: {
    ja: "新しい店舗として引き継ぐ",
    en: "As a new shop",
    "zh-TW": "以新店家的身分接手",
    ko: "새 점포로 인수하기"
  },

  store_claim_target_existing: {
    ja: "登録済みの自分の店舗につなぐ",
    en: "Connect it to a shop I already registered",
    "zh-TW": "連結到我已註冊的店家",
    ko: "등록된 내 점포에 연결하기"
  },

  store_claim_role_label: {
    ja: "お店でのお立場",
    en: "Your role at the shop",
    "zh-TW": "您在店裡的身分",
    ko: "가게에서의 입장"
  },

  store_claim_role_owner: {
    ja: "オーナー",
    en: "Owner",
    "zh-TW": "老闆",
    ko: "오너"
  },

  store_claim_role_manager: {
    ja: "店長・責任者",
    en: "Manager",
    "zh-TW": "店長・負責人",
    ko: "점장·책임자"
  },

  store_claim_url_label: {
    ja: "お店の公式サイト・公式SNS（任意）",
    en: "Official website or social media (optional)",
    "zh-TW": "店家的官方網站・官方社群帳號（選填）",
    ko: "가게 공식 사이트·공식 SNS(선택)"
  },

  store_claim_url_hint: {
    ja: "お店の公式サイト・公式SNSがあれば入力してください（記録として残します）。",
    en: "Enter your official website or social account if you have one (kept as a record).",
    "zh-TW": "如果店家有官方網站或官方社群帳號，請輸入（會保留為紀錄）。",
    ko: "가게 공식 사이트·공식 SNS가 있으면 입력해 주세요(기록으로 남깁니다)."
  },

  store_claim_note_label: {
    ja: "ひとこと（任意・200文字まで）",
    en: "Note (optional, up to 200 characters)",
    "zh-TW": "留言（選填・最多 200 字）",
    ko: "한마디(선택·200자까지)"
  },

  store_claim_note_hint: {
    ja: "電話番号やメールアドレスなどの連絡先は書かないでください。",
    en: "Please do not include phone numbers, email addresses or other contact details.",
    "zh-TW": "請勿填寫電話號碼、電子郵件地址等聯絡資訊。",
    ko: "전화번호나 이메일 주소 등 연락처는 쓰지 말아 주세요."
  },

  store_claim_submit: {
    ja: "このお店を引き継ぐ",
    en: "Take over this listing",
    "zh-TW": "接手這家店",
    ko: "이 가게 인수하기"
  },

  store_claim_code_title: {
    ja: "確認コード",
    en: "Verification code",
    "zh-TW": "確認代碼",
    ko: "확인 코드"
  },

  store_claim_code_hint: {
    ja: "マチナウ運営からお店の公式連絡先に確認の連絡が届いたら、その連絡がこのコードについてのものかどうかを確かめてください。このコードは、他の人に教えないでください。",
    en: "When Machinau contacts the shop through its official contact details, please check that the message is about this code. Do not share this code with anyone else.",
    "zh-TW": "當 Machinau 營運團隊透過店家的官方聯絡方式與您聯繫時，請確認該聯繫是否與此代碼有關。請勿將此代碼告訴任何人。",
    ko: "Machinau 운영 측에서 가게 공식 연락처로 확인 연락이 오면, 그 연락이 이 코드에 대한 것인지 확인해 주세요. 이 코드는 다른 사람에게 알려주지 말아 주세요."
  },

  store_claim_mine_heading: {
    ja: "引き継ぎの状況",
    en: "Takeover status",
    "zh-TW": "接手狀況",
    ko: "인수 상황"
  },

  store_claim_mine_empty: {
    ja: "引き継ぎはまだありません。",
    en: "No takeovers yet.",
    "zh-TW": "目前還沒有接手。",
    ko: "인수는 아직 없습니다."
  },

  store_claim_status_pending: {
    ja: "運営確認中",
    en: "Under review",
    "zh-TW": "營運團隊確認中",
    ko: "운영 확인 중"
  },

  store_claim_status_approved: {
    ja: "引き継ぎ完了",
    en: "Completed",
    "zh-TW": "接手完成",
    ko: "인수 완료"
  },

  store_claim_status_rejected: {
    ja: "承認されませんでした",
    en: "Not approved",
    "zh-TW": "未獲核准",
    ko: "승인되지 않았습니다"
  },

  store_claim_status_withdrawn: {
    ja: "取り下げ済み",
    en: "Withdrawn",
    "zh-TW": "已撤回",
    ko: "철회 완료"
  },

  store_claim_status_note_pending: {
    ja: "マチナウ運営が、お店の公式連絡先で確認しています。",
    en: "Machinau is checking with the shop's official contact details.",
    "zh-TW": "Machinau 營運團隊正在透過店家的官方聯絡方式確認。",
    ko: "Machinau 운영 측이 가게 공식 연락처로 확인하고 있습니다."
  },

  store_claim_status_note_approved: {
    ja: "このお店の正式な管理者になりました。お店の情報は「あなたの店舗・施設」から管理できます。旅行者への表示はまだ変わりません。",
    en: "You are now the official manager of this shop. Manage it from \"Your shops & facilities\". What travelers see has not changed yet.",
    "zh-TW": "您已成為這家店的正式管理者。您可以從「您的店家・設施」管理店家資訊。遊客看到的內容尚未改變。",
    ko: "이 가게의 정식 관리자가 되었습니다. 가게 정보는 '당신의 점포·시설'에서 관리할 수 있습니다. 여행자에게 보이는 표시는 아직 바뀌지 않습니다."
  },

  store_claim_status_note_rejected: {
    ja: "お店の公式連絡先で確認できなかったため、承認されませんでした。ご不明な点はマチナウ運営へお問い合わせください。",
    en: "We could not confirm this through the shop's official contact details. Please contact Machinau if you have questions.",
    "zh-TW": "由於無法透過店家的官方聯絡方式確認，因此未獲核准。如有任何疑問，請聯絡 Machinau 營運團隊。",
    ko: "가게 공식 연락처로 확인할 수 없어 승인되지 않았습니다. 궁금한 점은 Machinau 운영 측에 문의해 주세요."
  },

  store_claim_status_note_withdrawn: {
    ja: "この引き継ぎは取り下げられました。",
    en: "This takeover was withdrawn.",
    "zh-TW": "這次接手已撤回。",
    ko: "이 인수는 철회되었습니다."
  },

  store_claim_withdraw: {
    ja: "引き継ぎを取り下げる",
    en: "Withdraw takeover",
    "zh-TW": "撤回接手",
    ko: "인수 철회하기"
  },

  store_claim_withdraw_confirm: {
    ja: "この引き継ぎを取り下げますか？",
    en: "Withdraw this takeover?",
    "zh-TW": "要撤回這次接手嗎？",
    ko: "이 인수를 철회하시겠습니까?"
  },

  store_claim_withdrawn: {
    ja: "引き継ぎを取り下げました。",
    en: "The takeover was withdrawn.",
    "zh-TW": "已撤回接手。",
    ko: "인수를 철회했습니다."
  },

  store_claim_sent: {
    ja: "引き継ぎの申し出を送りました。マチナウ運営の確認をお待ちください。",
    en: "Your takeover details were sent. Please wait for Machinau to review them.",
    "zh-TW": "已送出接手資訊。請等候 Machinau 營運團隊確認。",
    ko: "인수 정보를 보냈습니다. Machinau 운영 측 확인을 기다려 주세요."
  },

  store_claim_pending_exists_info: {
    ja: "このお店の引き継ぎは、すでに運営確認中です。",
    en: "The takeover of this shop is already under review.",
    "zh-TW": "這家店的接手已在營運團隊確認中。",
    ko: "이 가게의 인수는 이미 운영 확인 중입니다."
  },

  // STEP 42-D｜カード登録 → 店舗の登録・引き継ぎ
  store_claim_completed: {
    ja: "引き継ぎが完了しました。「あなたの店舗・施設」の「店舗カードの編集・申し込み」から店舗情報を編集して公開すると、旅行者に表示されます。無料オーナーカードで公開する場合は専用アドレスはなく、有料店舗カードで公開する場合はお店専用の独自アドレス（URL）で表示されます。公開するまでは、運営による無料掲載がそのまま表示され、公開の瞬間に切り替わります。",
    en: "The takeover is complete. Edit your store details from \"Edit / subscribe to the store card\" under \"Your shops & venues\" and publish to show it to travelers. Publishing with a free owner card has no dedicated address; publishing with a paid store card shows it at your own unique address (URL). Until you publish, the free listing by Machinau stays as it is, and switches over at the moment you publish.",
    "zh-TW": "接手已完成。請從「您的店家・設施」中的「店家卡片的編輯・申請」編輯店家資訊並公開，即會顯示給遊客看。以免費店主卡公開時無專屬網址；以付費店家卡公開時，會以店家專屬的獨特網址（URL）顯示。在公開之前，營運團隊的免費刊登會維持原樣顯示，並在公開的瞬間切換。",
    ko: "인수가 완료되었습니다. '당신의 점포·시설'의 '가게 카드 편집·신청'에서 가게 정보를 편집해 공개하면 여행자에게 표시됩니다. 무료 오너 카드로 공개하는 경우 전용 주소는 없고, 유료 가게 카드로 공개하는 경우 가게 전용 고유 주소(URL)로 표시됩니다. 공개하기 전까지는 운영 측의 무료 게시가 그대로 표시되며, 공개하는 순간 전환됩니다."
  },

  store_claim_err_already_linked: {
    ja: "このお店は、すでに別の店舗アカウントが管理しているため、引き継げません。",
    en: "This listing is already managed by another store account and cannot be taken over.",
    "zh-TW": "這家店已由另一個店家帳號管理，因此無法接手。",
    ko: "이 가게는 이미 다른 점포 계정이 관리하고 있어 인수할 수 없습니다."
  },

  store_card_gate_needed: {
    ja: "引き継ぎの前に、クレジットカードの登録が必要です（1つのアカウントに1枚、すべての店舗で共通）。",
    en: "Please register a credit card before taking over a store (one card per account, shared by all your stores).",
    "zh-TW": "在接手店家之前，需要先註冊信用卡（每個帳號 1 張，所有店家共用）。",
    ko: "인수 전에 신용카드 등록이 필요합니다(1개 계정에 1장, 모든 점포 공통)."
  },

  store_card_gate_expired: {
    ja: "登録しているクレジットカードの有効期限が切れています。カードを変更してから、もう一度お試しください。",
    en: "Your registered card has expired. Please change the card and try again.",
    "zh-TW": "您註冊的信用卡已過期。請更換信用卡後再試一次。",
    ko: "등록한 신용카드의 유효기간이 지났습니다. 카드를 변경한 뒤 다시 시도해 주세요."
  },

  store_card_gate_unavailable: {
    ja: "現在、カードの登録を受け付けていないため、お店の登録・引き継ぎはできません。",
    en: "Store registration and takeover are not available because card registration is currently unavailable.",
    "zh-TW": "目前不受理信用卡註冊，因此無法註冊・接手店家。",
    ko: "현재 카드 등록을 받지 않고 있어 가게 등록·인수는 할 수 없습니다."
  },

  store_card_gate_link: {
    ja: "カードを登録する ↓",
    en: "Register a card ↓",
    "zh-TW": "註冊信用卡 ↓",
    ko: "카드 등록하기 ↓"
  },

  // STEP 47 / 47-B｜アカウントの削除(退会)。未請求・未払いがあれば退会を受け付け、ご請求とお支払いの後に削除する
  store_delete_heading: {
    ja: "アカウントの削除",
    en: "Delete account",
    "zh-TW": "刪除帳號",
    ko: "계정 삭제"
  },

  store_delete_intro: {
    ja: "この店舗・施設のアカウントと登録したクレジットカードを、ご自身で削除（退会）できます。まだご請求していない料金や、お支払いが済んでいないご請求がある場合は、退会を受け付けた後、翌月2日のご請求とお支払いが済んでから削除します。",
    en: "You can delete (close) this business account and its registered credit card yourself. If there are fees not yet billed or charges not yet paid, we accept your request first and delete the account after the billing on the 2nd of the following month and its payment are complete.",
    "zh-TW": "您可以自行刪除（退會）這個店家・設施的帳號以及註冊的信用卡。若有尚未收費的費用，或尚未付款的收費，我們會先受理您的退會申請，待隔月 2 日的收費與付款完成後再刪除。",
    ko: "이 점포·시설 계정과 등록한 신용카드를 직접 삭제(탈퇴)할 수 있습니다. 아직 청구하지 않은 요금이나 결제가 끝나지 않은 청구가 있는 경우, 탈퇴를 접수한 뒤 다음 달 2일 청구와 결제가 끝난 후 삭제합니다."
  },

  store_delete_check_button: {
    ja: "アカウントの削除へ進む",
    en: "Continue to delete account",
    "zh-TW": "前往刪除帳號",
    ko: "계정 삭제로 진행하기"
  },

  store_delete_confirm_lead: {
    ja: "このアカウントの現在の状況",
    en: "Current status of this account",
    "zh-TW": "這個帳號目前的狀況",
    ko: "이 계정의 현재 상황"
  },

  store_delete_summary_stores: {
    ja: "店舗・施設",
    en: "Businesses",
    "zh-TW": "店家・設施",
    ko: "점포·시설"
  },

  store_delete_summary_published: {
    ja: "公開中",
    en: "published",
    "zh-TW": "公開中",
    ko: "공개 중"
  },

  store_delete_summary_posts: {
    ja: "掲載中・審査待ちの今だけ投稿",
    en: "Live or pending Just for Now posts",
    "zh-TW": "刊登中・審核中的今日限定貼文",
    ko: "게시 중·심사 대기 중인 지금만 게시물"
  },

  store_delete_summary_card: {
    ja: "登録カード",
    en: "Registered card",
    "zh-TW": "已註冊的信用卡",
    ko: "등록 카드"
  },

  store_delete_summary_card_yes: {
    ja: "あり",
    en: "Yes",
    "zh-TW": "有",
    ko: "있음"
  },

  store_delete_summary_card_no: {
    ja: "なし",
    en: "None",
    "zh-TW": "無",
    ko: "없음"
  },

  store_delete_effects_lead: {
    ja: "削除すると、次のようになります。元に戻すことはできません。",
    en: "Deleting the account will do the following. This cannot be undone.",
    "zh-TW": "刪除後將會如下。無法復原。",
    ko: "삭제하면 다음과 같이 됩니다. 되돌릴 수 없습니다."
  },

  store_delete_effect_stores: {
    ja: "あなたの店舗・施設の情報は非公開になり、旅行者には表示されなくなります。",
    en: "Your business information becomes private and is no longer shown to travelers.",
    "zh-TW": "您的店家・設施資訊將變為未公開，不再顯示給遊客看。",
    ko: "당신의 점포·시설 정보는 비공개가 되어 여행자에게 표시되지 않게 됩니다."
  },

  store_delete_effect_posts: {
    ja: "掲載中・審査待ちの今だけ投稿は掲載を終了します。",
    en: "Live and pending Just for Now posts are ended.",
    "zh-TW": "刊登中・審核中的今日限定貼文將結束刊登。",
    ko: "게시 중·심사 대기 중인 지금만 게시물은 게시를 종료합니다."
  },

  store_delete_effect_plan: {
    ja: "新しい今だけ投稿・有料のご利用はできなくなります。ご契約中の有料のプランは解約します（その月の分はご請求します）。",
    en: "New Just for Now posts and paid features are no longer available. Any paid plan you have is canceled (that month is still billed).",
    "zh-TW": "將無法再發布新的今日限定貼文，也無法使用付費功能。合約中的付費方案將取消（當月費用仍會收費）。",
    ko: "새 지금만 게시물·유료 이용은 할 수 없게 됩니다. 계약 중인 유료 플랜은 해지합니다(그 달 분은 청구합니다)."
  },

  store_delete_effect_card: {
    ja: "登録したクレジットカードを削除します（カード番号はマチナウでは保持していません）。",
    en: "Your registered credit card is removed (Machinau does not keep card numbers).",
    "zh-TW": "將刪除您註冊的信用卡（Machinau 不會保存卡號）。",
    ko: "등록한 신용카드를 삭제합니다(카드 번호는 Machinau에서 보유하지 않습니다)."
  },

  store_delete_effect_photos: {
    ja: "店舗・施設の写真を削除します。",
    en: "Photos of your business are deleted.",
    "zh-TW": "將刪除店家・設施的照片。",
    ko: "점포·시설 사진을 삭제합니다."
  },

  store_delete_effect_login: {
    ja: "このアカウントではログインできなくなります。",
    en: "You will no longer be able to log in with this account.",
    "zh-TW": "將無法再用這個帳號登入。",
    ko: "이 계정으로는 로그인할 수 없게 됩니다."
  },

  store_delete_effect_records: {
    ja: "法令上必要な請求・取引の記録は保存します。",
    en: "Billing and transaction records required by law are kept.",
    "zh-TW": "法律上必要的收費・交易紀錄將會保存。",
    ko: "법령상 필요한 청구·거래 기록은 보관합니다."
  },

  store_delete_confirm_button: {
    ja: "アカウントを削除する",
    en: "Delete account",
    "zh-TW": "刪除帳號",
    ko: "계정 삭제하기"
  },

  store_delete_cancel_button: {
    ja: "キャンセル",
    en: "Cancel",
    "zh-TW": "取消",
    ko: "취소"
  },

  store_delete_running: {
    ja: "削除しています…",
    en: "Deleting...",
    "zh-TW": "刪除中…",
    ko: "삭제하고 있습니다…"
  },

  store_delete_done: {
    ja: "アカウントを削除しました。ご利用ありがとうございました。",
    en: "Your account has been deleted. Thank you for using Machinau.",
    "zh-TW": "已刪除帳號。感謝您的使用。",
    ko: "계정을 삭제했습니다. 이용해 주셔서 감사합니다."
  },

  store_delete_pending: {
    ja: "削除の手続きを進めています。登録カードの取り外しがまだ完了していないため、しばらくしてから「アカウントの削除へ進む」からもう一度お試しください。",
    en: "Deletion is in progress. Removal of your registered card has not finished yet, so please try again later from \"Continue to delete account\".",
    "zh-TW": "正在進行刪除手續。由於註冊信用卡的移除尚未完成，請稍後再從「前往刪除帳號」試一次。",
    ko: "삭제 절차를 진행하고 있습니다. 등록 카드 제거가 아직 끝나지 않았으므로, 잠시 후 '계정 삭제로 진행하기'에서 다시 시도해 주세요."
  },

  store_delete_settlement_note: {
    ja: "まだご請求していない料金、またはお支払いが済んでいないご請求があります。退会を受け付けた時点で店舗・施設の情報は非公開になり、残りのご請求とお支払いが済んだ後に、アカウントとカードを削除します。それまではログインして、ご請求の確認とカードの変更ができます。",
    en: "There are fees not yet billed or charges not yet paid. When we accept your request, your business information becomes private, and the account and card are deleted after the remaining charges are billed and paid. Until then you can log in to check charges and change your card.",
    "zh-TW": "有尚未收費的費用，或尚未付款的收費。在受理退會申請時，店家・設施資訊將變為未公開，待剩餘的收費與付款完成後，再刪除帳號與信用卡。在此之前，您可以登入確認收費並更換信用卡。",
    ko: "아직 청구하지 않은 요금, 또는 결제가 끝나지 않은 청구가 있습니다. 탈퇴를 접수한 시점에 점포·시설 정보는 비공개가 되고, 남은 청구와 결제가 끝난 후 계정과 카드를 삭제합니다. 그때까지는 로그인해 청구 확인과 카드 변경을 할 수 있습니다."
  },

  store_delete_request_button: {
    ja: "退会を申し込む（清算の後に削除）",
    en: "Request closure (deleted after settlement)",
    "zh-TW": "申請退會（結算後刪除）",
    ko: "탈퇴 신청하기(정산 후 삭제)"
  },

  store_delete_accepted: {
    ja: "退会を受け付けました。店舗・施設の情報は非公開にしました。残りのご請求とお支払いが済んだ後に、アカウントとカードを削除します。",
    en: "Your request has been accepted. Your business information is now private. The account and card will be deleted after the remaining charges are billed and paid.",
    "zh-TW": "已受理退會申請。店家・設施資訊已設為未公開。待剩餘的收費與付款完成後，將刪除帳號與信用卡。",
    ko: "탈퇴를 접수했습니다. 점포·시설 정보는 비공개로 했습니다. 남은 청구와 결제가 끝난 후 계정과 카드를 삭제합니다."
  },

  store_delete_status_awaiting: {
    ja: "退会の手続き中です。残りのご請求とお支払いが済んだ後に、アカウントとカードを削除します。",
    en: "Your account closure is in progress. The account and card will be deleted after the remaining charges are billed and paid.",
    "zh-TW": "退會手續進行中。待剩餘的收費與付款完成後，將刪除帳號與信用卡。",
    ko: "탈퇴 절차 중입니다. 남은 청구와 결제가 끝난 후 계정과 카드를 삭제합니다."
  },

  store_delete_status_operator: {
    ja: "登録カードの取り外しで問題が起きたため、運営が確認しています。確認が済み次第、削除の手続きを進めます。",
    en: "A problem occurred while removing your registered card, and our team is looking into it. We will continue the deletion once it is resolved.",
    "zh-TW": "移除註冊信用卡時發生問題，營運團隊正在確認。確認完成後，將繼續進行刪除手續。",
    ko: "등록 카드 제거에서 문제가 발생해 운영 측이 확인하고 있습니다. 확인이 끝나는 대로 삭제 절차를 진행합니다."
  },

  store_delete_resume_button: {
    ja: "手続きの状況を確認する",
    en: "Check the status",
    "zh-TW": "確認手續狀況",
    ko: "절차 상황 확인하기"
  },

  store_delete_err_operator: {
    ja: "運営のアカウントは、この画面からは削除できません。",
    en: "Operator accounts cannot be deleted from this page.",
    "zh-TW": "營運團隊的帳號無法從這個畫面刪除。",
    ko: "운영 계정은 이 화면에서 삭제할 수 없습니다."
  },

  // STEP 47-C ④｜退会の取り消し(最終削除の開始前だけ)
  store_delete_withdraw_button: {
    ja: "退会を取り消す",
    en: "Withdraw closure request",
    "zh-TW": "取消退會",
    ko: "탈퇴 취소하기"
  },

  store_delete_withdraw_confirm_lead: {
    ja: "退会の申し込みを取り消します。店舗・施設の情報は非公開のままです。終了した今だけ投稿・解約した有料のプランは元に戻りません。退会の前のご請求は、これまでどおりお支払いが必要です。",
    en: "This withdraws your closure request. Your business information stays private. Ended Just for Now posts and canceled paid plans are not restored. Charges from before the request still need to be paid.",
    "zh-TW": "要取消退會申請。店家・設施資訊將維持未公開。已結束的今日限定貼文、已取消的付費方案無法復原。退會之前的收費仍需照常付款。",
    ko: "탈퇴 신청을 취소합니다. 점포·시설 정보는 비공개 상태 그대로입니다. 종료된 지금만 게시물·해지한 유료 플랜은 되돌아가지 않습니다. 탈퇴 전 청구는 지금까지대로 결제가 필요합니다."
  },

  store_delete_withdraw_confirm_button: {
    ja: "取り消しを確定する",
    en: "Confirm withdrawal",
    "zh-TW": "確定取消",
    ko: "취소 확정하기"
  },

  store_delete_withdrawn: {
    ja: "退会の申し込みを取り消しました。引き続きご利用いただくには、次の操作をお願いします。",
    en: "Your closure request has been withdrawn. To continue using Machinau, please do the following.",
    "zh-TW": "已取消退會申請。若要繼續使用，請進行以下操作。",
    ko: "탈퇴 신청을 취소했습니다. 계속 이용하시려면 다음 조작을 해 주세요."
  },

  store_delete_withdraw_guide_profile: {
    ja: "店舗・施設の情報は非公開になっています。旅行者に表示するには、店舗の一覧の「お店の基本情報を編集する」から公開してください。",
    en: "Your business information is private. To show it to travelers, publish it from \"Edit shop profile\" in your business list.",
    "zh-TW": "店家・設施資訊目前為未公開。若要顯示給遊客看，請從店家列表的「編輯店家基本資訊」公開。",
    ko: "점포·시설 정보는 비공개 상태입니다. 여행자에게 표시하려면 점포 목록의 '가게 기본 정보 편집하기'에서 공개해 주세요."
  },

  store_delete_withdraw_guide_posts: {
    ja: "今だけ投稿は終了したままです。必要な場合は新しく投稿してください。",
    en: "Just for Now posts remain ended. Create a new post if needed.",
    "zh-TW": "今日限定貼文仍維持結束狀態。如有需要，請重新發布。",
    ko: "지금만 게시물은 종료된 상태 그대로입니다. 필요한 경우 새로 게시해 주세요."
  },

  store_delete_withdraw_guide_plan: {
    ja: "有料のプランをご契約だった場合は解約されています。続ける場合は、「お店の基本情報を編集する」の画面から申し込み直してください。",
    en: "If you had a paid plan, it has been canceled. To continue, sign up again from the \"Edit shop profile\" page.",
    "zh-TW": "若您曾簽約付費方案，該方案已取消。若要繼續，請從「編輯店家基本資訊」畫面重新申請。",
    ko: "유료 플랜을 계약하셨던 경우 해지되어 있습니다. 계속하려면 '가게 기본 정보 편집하기' 화면에서 다시 신청해 주세요."
  },

  store_delete_withdraw_guide_billing: {
    ja: "退会の前に発生したご請求は、これまでどおりお支払いが必要です。",
    en: "Charges incurred before the request still need to be paid as usual.",
    "zh-TW": "退會之前產生的收費，仍需照常付款。",
    ko: "탈퇴 전에 발생한 청구는 지금까지대로 결제가 필요합니다."
  },

  store_delete_withdraw_too_late: {
    ja: "削除の手続きがすでに始まっているため、取り消せませんでした。",
    en: "The deletion has already started, so the request could not be withdrawn.",
    "zh-TW": "刪除手續已經開始，因此無法取消。",
    ko: "삭제 절차가 이미 시작되어 취소할 수 없었습니다."
  },

  store_delete_blocked: {
    ja: "現在はアカウントを削除できません。次の点をご確認ください。",
    en: "This account cannot be deleted right now. Please check the following.",
    "zh-TW": "目前無法刪除帳號。請確認以下事項。",
    ko: "현재 계정을 삭제할 수 없습니다. 다음 점을 확인해 주세요."
  },

  store_delete_blocker_imadake_invoice: {
    ja: "今だけ投稿のご請求に、お支払いが済んでいないもの、または決済結果が確定していないものがあります。",
    en: "A Just for Now post charge is unpaid or its payment result is not yet confirmed.",
    "zh-TW": "今日限定貼文的收費中，有尚未付款，或付款結果尚未確定的項目。",
    ko: "지금만 게시물 청구 중 결제가 끝나지 않은 것, 또는 결제 결과가 확정되지 않은 것이 있습니다."
  },

  store_delete_blocker_imadake_unbilled: {
    ja: "今だけ投稿のまだご請求していない料金があります（月末に締め、翌月2日にご請求します）。",
    en: "There are Just for Now post fees not yet billed (closed at month end and billed on the 2nd of the following month).",
    "zh-TW": "今日限定貼文有尚未收費的費用（月底結算，隔月 2 日收費）。",
    ko: "지금만 게시물의 아직 청구하지 않은 요금이 있습니다(월말에 마감하고 다음 달 2일에 청구합니다)."
  },

  store_delete_blocker_plan_unbilled: {
    ja: "有料のプランのまだご請求していない料金があります（月末に締め、翌月2日にご請求します）。",
    en: "There are paid plan fees not yet billed (closed at month end and billed on the 2nd of the following month).",
    "zh-TW": "付費方案有尚未收費的費用（月底結算，隔月 2 日收費）。",
    ko: "유료 플랜의 아직 청구하지 않은 요금이 있습니다(월말에 마감하고 다음 달 2일에 청구합니다)."
  },

  store_delete_blocker_plan_invoice: {
    ja: "有料のプランのご請求に、お支払いが済んでいないもの、または決済結果が確定していないものがあります。",
    en: "A paid plan charge is unpaid or its payment result is not yet confirmed.",
    "zh-TW": "付費方案的收費中，有尚未付款，或付款結果尚未確定的項目。",
    ko: "유료 플랜 청구 중 결제가 끝나지 않은 것, 또는 결제 결과가 확정되지 않은 것이 있습니다."
  },

  store_delete_blocker_billing_locked: {
    ja: "ご請求の処理中です。",
    en: "A charge is being processed.",
    "zh-TW": "正在處理收費。",
    ko: "청구 처리 중입니다."
  },

  store_delete_blocker_card_unavailable: {
    ja: "現在、登録カードを取り外す手続きができません。お問い合わせください。",
    en: "Your registered card cannot be removed right now. Please contact us.",
    "zh-TW": "目前無法進行移除註冊信用卡的手續。請聯絡我們。",
    ko: "현재 등록 카드를 제거하는 절차를 할 수 없습니다. 문의해 주세요."
  },

  store_delete_blocker_other: {
    ja: "削除できない理由があります。お問い合わせください。",
    en: "The account cannot be deleted for another reason. Please contact us.",
    "zh-TW": "有其他無法刪除的原因。請聯絡我們。",
    ko: "삭제할 수 없는 이유가 있습니다. 문의해 주세요."
  },

  store_delete_err_generic: {
    ja: "アカウントを削除できませんでした。時間をおいてもう一度お試しください。",
    en: "The account could not be deleted. Please try again later.",
    "zh-TW": "無法刪除帳號。請稍後再試一次。",
    ko: "계정을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요."
  },

  store_delete_err_rate_limited: {
    ja: "続けて操作されたため、少し時間をおいてからお試しください。",
    en: "Too many attempts in a row. Please wait a moment and try again.",
    "zh-TW": "由於連續操作，請稍等片刻後再試。",
    ko: "계속 조작하셨으므로 잠시 시간을 두고 시도해 주세요."
  },

  store_steps_account: {
    ja: "① アカウントを作成",
    en: "1. Create an account",
    "zh-TW": "① 建立帳號",
    ko: "① 계정 만들기"
  },

  store_steps_email: {
    ja: "② メールアドレスを確認",
    en: "2. Verify your email",
    "zh-TW": "② 確認電子郵件地址",
    ko: "② 이메일 주소 확인"
  },

  store_steps_card: {
    ja: "④ クレジットカードを登録する（1つのアカウントに1枚。本人確認のため公開に必要です。登録時0円で、無料の間は課金しません）",
    en: "4. Register a credit card (one per account; needed to verify your identity when you publish. ¥0 to register, and no charges while you are on the free card)",
    "zh-TW": "④ 註冊信用卡（每個帳號 1 張。公開時為確認本人身分需要。登錄時 0 日圓，免費期間不收費）",
    ko: "④ 신용카드 등록하기(1개 계정에 1장. 본인 확인을 위해 공개에 필요합니다. 등록 시 0엔이며, 무료인 동안 청구하지 않습니다)"
  },

  store_steps_register: {
    ja: "③ お店を登録する、またはマチナウに掲載中のお店を引き継ぐ（下書きができます）",
    en: "3. Register a shop, or take over a listing on Machinau (starts as a draft)",
    "zh-TW": "③ 註冊店家，或接手 Machinau 刊登中的店家（可建立草稿）",
    ko: "③ 가게 등록하기, 또는 Machinau에 게시 중인 가게 인수하기(임시 저장이 생깁니다)"
  },

  // STEP 57｜手順の続き(月額プランの申し込みと公開)・店舗ごとの状態・引き継ぎの再開・管理の案内

  store_steps_publish: {
    ja: "⑤ 無料オーナーカードに同意して無料で公開するか、有料店舗カードの契約（初月800円のみ、2か月目から月額300円・税込）に同意して申し込み、お店を公開する",
    en: "5. Agree to the free owner card and publish for free, or agree to and subscribe to the paid store card plan (¥800 for the first month only, then ¥300/month from the second month, tax included) and publish your shop",
    "zh-TW": "⑤ 同意免費店主卡免費公開，或同意並申請付費店家卡合約（首月僅 800 日圓、第二個月起每月 300 日圓，含稅），公開您的店家",
    ko: "⑤ 무료 오너 카드에 동의해 무료로 공개하거나, 유료 가게 카드 계약(첫 달은 800엔만, 2개월째부터 월 300엔·세금 포함)에 동의해 신청하고 가게를 공개하기"
  },

  store_list_public_visible: {
    ja: "公開中",
    en: "Published",
    "zh-TW": "公開中",
    ko: "공개 중"
  },

  store_list_public_hidden: {
    ja: "まだ公開されていません",
    en: "Not published yet",
    "zh-TW": "尚未公開",
    ko: "아직 공개되지 않았습니다"
  },

  store_list_plan_managed_active: {
    ja: "運営管理プラン：契約中",
    en: "Managed plan: active",
    "zh-TW": "營運管理方案：合約中",
    ko: "운영 관리 플랜: 계약 중"
  },

  store_list_plan_managed_canceling: {
    ja: "運営管理プラン：解約済み（{date}まで）",
    en: "Managed plan: canceled (until {date})",
    "zh-TW": "營運管理方案：已取消（至{date}）",
    ko: "운영 관리 플랜: 해지 완료({date}까지)"
  },

  store_list_plan_active: {
    ja: "店舗カードプラン：契約中",
    en: "Store card plan: subscribed",
    "zh-TW": "店家卡方案：合約中",
    ko: "가게 카드 플랜: 계약 중"
  },

  store_list_plan_canceling: {
    ja: "店舗カードプラン：解約済み（{date}まで公開できます）",
    en: "Store card plan: canceled (can stay public until {date})",
    "zh-TW": "店家卡方案：已取消（可公開至{date}）",
    ko: "가게 카드 플랜: 해지 완료({date}까지 공개할 수 있습니다)"
  },

  store_list_plan_unpaid: {
    ja: "店舗カードプラン：未払いのため停止中です。下の「店舗カードのご請求」からお支払いください。",
    en: "Store card plan: paused because of an unpaid charge. Please pay under \"Store card charges\" below.",
    "zh-TW": "店家卡方案：因未付款而暫停。請從下方的「店家卡的收費」進行付款。",
    ko: "가게 카드 플랜: 미납으로 중지 중입니다. 아래 '가게 카드 청구'에서 결제해 주세요."
  },

  store_list_plan_none: {
    ja: "有料店舗カードプラン：未契約（店舗情報の編集はそのままできます。公開は「店舗カードの編集・申し込み」から、無料オーナーカードか有料店舗カードを選んで行えます）",
    en: "Paid store card plan: not subscribed (you can edit your shop details as-is; to publish, choose the free owner card or the paid store card from \"Edit store card / subscribe\")",
    "zh-TW": "付費店家卡方案：未簽約（可直接編輯店家資訊；公開時請從「店家卡的編輯・申請」選擇免費店主卡或付費店家卡）",
    ko: "유료 가게 카드 플랜: 미계약(가게 정보 편집은 그대로 할 수 있습니다. 공개는 '가게 카드 편집·신청'에서 무료 오너 카드나 유료 가게 카드를 선택해 할 수 있습니다)"
  },

  // 店主向け「この街のマチナウ利用状況」｜TOP の現在地ボタンの下の説明(計測のスイッチ ON の時だけ表示)。
  location_area_usage_note: {
    ja: "現在地から分かった市区町村名（座標は残しません）は、地域ごとの利用統計にも使います。",
    en: "The municipality name found from your location (your coordinates are not kept) is also used for area usage statistics.",
    "zh-TW": "由目前位置得知的市區町村名稱（不會保存座標），也會用於各區的使用統計。",
    ko: "현재 위치에서 알게 된 시구정촌명(좌표는 남기지 않습니다)은 지역별 이용 통계에도 사용합니다."
  },

  location_area_usage_note_link: {
    ja: "詳しく見る／利用を停止する",
    en: "Details / turn off",
    "zh-TW": "查看詳情／停止使用",
    ko: "자세히 보기 / 이용 중지하기"
  },

  // 店主向け「この街のマチナウ利用状況」(代表決定 2026-11-05)｜store-account.html の店舗管理画面の上部。
  area_usage_heading: {
    ja: "この街のマチナウ利用状況",
    en: "Machinau use in your town",
    "zh-TW": "這座城市的 Machinau 使用狀況",
    ko: "이 거리의 Machinau 이용 현황"
  },

  area_usage_intro: {
    ja: "この街で、マチナウがどれくらい利用されているかをご確認いただけます。地域の利用状況を参考に、お店の情報発信にお役立てください。",
    en: "See how much Machinau is being used in your town. Use it as a guide when sharing your shop's information.",
    "zh-TW": "您可以確認 Machinau 在這座城市的使用情況。請參考地區的使用狀況，運用於店家的資訊發布。",
    ko: "이 거리에서 Machinau가 얼마나 이용되고 있는지 확인하실 수 있습니다. 지역의 이용 현황을 참고해 가게 정보 발신에 활용해 주세요."
  },

  area_usage_store_label: {
    ja: "店舗・施設",
    en: "Shop / facility",
    "zh-TW": "店家・設施",
    ko: "가게·시설"
  },

  area_usage_period_today: {
    ja: "今日",
    en: "Today",
    "zh-TW": "今天",
    ko: "오늘"
  },

  area_usage_period_7days: {
    ja: "過去7日間",
    en: "Last 7 days",
    "zh-TW": "過去7天",
    ko: "지난 7일"
  },

  area_usage_period_30days: {
    ja: "過去30日間",
    en: "Last 30 days",
    "zh-TW": "過去30天",
    ko: "지난 30일"
  },

  area_usage_users_label: {
    ja: "利用人数",
    en: "People",
    "zh-TW": "使用人數",
    ko: "이용 인원"
  },

  area_usage_events_label: {
    ja: "利用回数",
    en: "Times",
    "zh-TW": "使用次數",
    ko: "이용 횟수"
  },

  area_usage_users_value: {
    ja: "{n}人",
    en: "{n}",
    "zh-TW": "{n}人",
    ko: "{n}명"
  },

  area_usage_events_value: {
    ja: "約{n}回",
    en: "About {n}",
    "zh-TW": "約{n}次",
    ko: "약 {n}회"
  },

  area_usage_events_zero: {
    ja: "0回",
    en: "0",
    "zh-TW": "0次",
    ko: "0회"
  },

  area_usage_users_under_min: {
    ja: "10人未満",
    en: "Fewer than 10",
    "zh-TW": "未滿10人",
    ko: "10명 미만"
  },

  area_usage_value_hidden: {
    ja: "表示なし",
    en: "Not shown",
    "zh-TW": "不顯示",
    ko: "표시 없음"
  },

  area_usage_range: {
    ja: "集計対象：{start}〜{end}",
    en: "Period: {start} – {end}",
    "zh-TW": "統計期間：{start}〜{end}",
    ko: "집계 대상: {start}〜{end}"
  },

  area_usage_range_from_start: {
    ja: "集計対象：{start}（計測の開始日）〜{end}",
    en: "Period: {start} (when measurement started) – {end}",
    "zh-TW": "統計期間：{start}（測量開始日）〜{end}",
    ko: "집계 대상: {start}(측정 시작일)〜{end}"
  },

  area_usage_updated: {
    ja: "最終更新：{time}",
    en: "Last updated: {time}",
    "zh-TW": "最後更新：{time}",
    ko: "최종 업데이트: {time}"
  },

  area_usage_status_loading: {
    ja: "利用状況を読み込んでいます…",
    en: "Loading…",
    "zh-TW": "正在載入使用狀況…",
    ko: "이용 현황을 불러오고 있습니다…"
  },

  area_usage_status_under_min: {
    ja: "人数が少ないため、人数は「10人未満」とだけ表示し、回数は表示していません。",
    en: "Because the number of people is small, we only show \"fewer than 10\" and do not show the number of times.",
    "zh-TW": "由於人數較少，人數僅顯示為「未滿10人」，次數不顯示。",
    ko: "인원이 적어 인원은 '10명 미만'으로만 표시하고, 횟수는 표시하지 않습니다."
  },

  area_usage_status_withheld: {
    ja: "集計の仕組み上、人数が少ない時などは数値が表示されないことがあります（0人という意味ではありません）。",
    en: "The figures may not be shown when, for example, the number of people is small (this does not mean zero).",
    "zh-TW": "由於統計方式的關係，在人數較少等情況下，數值可能不會顯示（並不代表是0人）。",
    ko: "집계 방식상 인원이 적은 경우 등에는 수치가 표시되지 않을 수 있습니다(0명이라는 뜻은 아닙니다)."
  },

  area_usage_status_stale: {
    ja: "集計の更新が遅れています。表示は最終更新の時点の数値です。",
    en: "Updates are running late. The figures are as of the last update.",
    "zh-TW": "統計更新延遲。目前顯示的是最後更新時間點的數值。",
    ko: "집계 업데이트가 지연되고 있습니다. 표시는 최종 업데이트 시점의 수치입니다."
  },

  area_usage_status_refresh_failed: {
    ja: "最新の集計を取得できませんでした。表示は最終更新の時点の数値です。",
    en: "We could not get the latest figures. The figures are as of the last update.",
    "zh-TW": "無法取得最新統計。目前顯示的是最後更新時間點的數值。",
    ko: "최신 집계를 가져오지 못했습니다. 표시는 최종 업데이트 시점의 수치입니다."
  },

  area_usage_status_not_started: {
    ja: "計測を始めたばかりで、まだ集計できる利用のデータがありません。データが集まると、ここに数値を表示します（Google Analyticsへの反映には数時間かかることがあります）。",
    en: "Measurement has just started and there is no usage data to count yet. Figures will appear here as data comes in (it can take a few hours to reach Google Analytics).",
    "zh-TW": "測量才剛開始，目前還沒有可統計的使用資料。資料累積後，數值會顯示在這裡（反映到 Google Analytics 可能需要數小時）。",
    ko: "측정을 막 시작해 아직 집계할 이용 데이터가 없습니다. 데이터가 모이면 여기에 수치를 표시합니다(Google Analytics에 반영되기까지 몇 시간 걸릴 수 있습니다)."
  },

  area_usage_status_preparing: {
    ja: "利用状況の集計は準備中です。集計が始まると、ここに数値を表示します。",
    en: "Usage figures are being prepared. They will appear here once counting starts.",
    "zh-TW": "使用狀況的統計正在準備中。統計開始後，數值會顯示在這裡。",
    ko: "이용 현황 집계를 준비 중입니다. 집계가 시작되면 여기에 수치를 표시합니다."
  },

  area_usage_status_not_covered: {
    ja: "{city}は、まだ集計の対象の地域ではありません。対象の地域は沖縄県の市区町村から順に広げていきます。",
    en: "{city} is not covered yet. We are starting with the municipalities of Okinawa and will expand from there.",
    "zh-TW": "{city}還不是統計對象地區。對象地區將從沖繩縣的市區町村開始依序擴大。",
    ko: "{city}은(는) 아직 집계 대상 지역이 아닙니다. 대상 지역은 오키나와현의 시정촌부터 차례로 넓혀 갑니다."
  },

  area_usage_status_area_unknown: {
    ja: "お店の所在地の市区町村を確認できないため、利用状況を表示できません。",
    en: "We cannot show usage because the municipality of your shop's address could not be confirmed.",
    "zh-TW": "由於無法確認店家所在地的市區町村，無法顯示使用狀況。",
    ko: "가게 소재지의 시정촌을 확인할 수 없어 이용 현황을 표시할 수 없습니다."
  },

  area_usage_status_load_failed: {
    ja: "利用状況を読み込めませんでした。時間をおいて、この画面を開き直してください。",
    en: "We could not load the usage figures. Please reopen this page later.",
    "zh-TW": "無法載入使用狀況。請稍後重新開啟此頁面。",
    ko: "이용 현황을 불러오지 못했습니다. 잠시 후 이 화면을 다시 열어 주세요."
  },

  area_usage_prefecture_area: {
    ja: "{prefecture} 全体",
    en: "All of {prefecture}",
    "zh-TW": "{prefecture} 全體",
    ko: "{prefecture} 전체"
  },

  area_usage_status_prefecture_fallback: {
    ja: "{city}の利用がまだ少ないため、{prefecture}全体の利用状況を表示しています。",
    en: "Usage in {city} is still small, so figures for all of {prefecture} are shown.",
    "zh-TW": "由於{city}的使用量還少，目前顯示{prefecture}全體的使用狀況。",
    ko: "{city}의 이용이 아직 적어 {prefecture} 전체의 이용 현황을 표시하고 있습니다."
  },

  area_usage_note_users: {
    ja: "利用人数は、表示中の地域でマチナウの現在地の取得に成功した方の人数です（同じ方は1人として数えます）。Google アナリティクスの集計による推定値です。",
    en: "People: the number of people whose current location was found in the area shown on Machinau (each person counted once). It is an estimate from Google Analytics.",
    "zh-TW": "使用人數是指在顯示的地區內，成功取得 Machinau 目前位置的人數（同一人只計算1次）。這是依據 Google Analytics 統計的推估值。",
    ko: "이용 인원은 표시 중인 지역에서 Machinau의 현재 위치 취득에 성공한 분의 인원입니다(같은 분은 1명으로 셉니다). Google 애널리틱스 집계에 따른 추정치입니다."
  },

  area_usage_note_events: {
    ja: "利用回数は、表示中の地域で現在地の判定に成功した回数です（同じ方の複数回を含みます）。",
    en: "Times: how many times a current location was found in the area shown (including repeat times by the same person).",
    "zh-TW": "使用次數是指在顯示的地區內，成功判定目前位置的次數（包含同一人的多次）。",
    ko: "이용 횟수는 표시 중인 지역에서 현재 위치 판정에 성공한 횟수입니다(같은 분의 여러 번 이용을 포함합니다)."
  },

  area_usage_note_not_visits: {
    ja: "表示される数値はマチナウの利用状況であり、実際の来店人数ではありません。来店の回数や、ページが見られた回数でもありません。",
    en: "These figures show how Machinau is used. They are not the number of visitors to your shop, store visits or page views.",
    "zh-TW": "顯示的數值是 Machinau 的使用狀況，並非實際的來店人數。也不是來店次數或頁面瀏覽次數。",
    ko: "표시되는 수치는 Machinau의 이용 현황이며, 실제 방문 인원이 아닙니다. 방문 횟수나 페이지가 조회된 횟수도 아닙니다."
  },

  area_usage_note_delay: {
    ja: "数値は30分ごとに更新しますが、集計に時間がかかるため、今日の数値は数時間遅れて反映されることがあります。",
    en: "Figures are updated every 30 minutes, but today's figures can take a few hours to appear because counting takes time.",
    "zh-TW": "數值每30分鐘更新一次，但由於統計需要時間，今天的數值可能延遲數小時才反映。",
    ko: "수치는 30분마다 업데이트하지만, 집계에 시간이 걸려 오늘 수치는 몇 시간 늦게 반영될 수 있습니다."
  },

  area_usage_note_small: {
    ja: "個人の行動が分からないよう、人数が10人未満の時は「10人未満」と表示し、回数は表示しません。回数は10回単位の概数です。",
    en: "To protect privacy, fewer than 10 people is shown as \"fewer than 10\" without the number of times. Times are rounded to the nearest 10.",
    "zh-TW": "為了不讓個人行為被辨識，人數未滿10人時顯示為「未滿10人」，且不顯示次數。次數為以10次為單位的概數。",
    ko: "개인 행동을 알 수 없도록 인원이 10명 미만일 때는 '10명 미만'으로 표시하고 횟수는 표시하지 않습니다. 횟수는 10회 단위의 대략적인 수입니다."
  },

  shop_usage_heading: {
    ja: "あなたのお店の反応",
    en: "Responses to your shop",
    "zh-TW": "您店家的反應",
    ko: "우리 가게의 반응"
  },

  shop_usage_intro: {
    ja: "お店の専用ページが見られた回数と、電話・地図などの行動の回数です。",
    en: "How many times your shop page was viewed, and actions such as calls and map taps.",
    "zh-TW": "店家專用頁面被瀏覽的次數，以及電話、地圖等行動的次數。",
    ko: "가게 전용 페이지를 본 횟수와 전화·지도 등 행동 횟수입니다."
  },

  shop_usage_views_label: {
    ja: "専用ページを見た回数",
    en: "Shop page views",
    "zh-TW": "專用頁面瀏覽次數",
    ko: "전용 페이지를 본 횟수"
  },

  shop_usage_actions_label: {
    ja: "電話・地図などの行動",
    en: "Calls, map taps and more",
    "zh-TW": "電話、地圖等行動",
    ko: "전화·지도 등 행동"
  },

  shop_usage_value: {
    ja: "{n}回",
    en: "{n}",
    "zh-TW": "{n}次",
    ko: "{n}회"
  },

  shop_usage_action_phone: {
    ja: "電話を押した",
    en: "Tapped to call",
    "zh-TW": "按下電話",
    ko: "전화를 눌렀음"
  },

  shop_usage_action_map: {
    ja: "地図を押した",
    en: "Tapped the map",
    "zh-TW": "按下地圖",
    ko: "지도를 눌렀음"
  },

  shop_usage_action_reservation: {
    ja: "予約を押した",
    en: "Tapped to reserve",
    "zh-TW": "按下預約",
    ko: "예약을 눌렀음"
  },

  shop_usage_action_purchase: {
    ja: "購入を押した",
    en: "Tapped to buy",
    "zh-TW": "按下購買",
    ko: "구매를 눌렀음"
  },

  shop_usage_action_share: {
    ja: "共有した",
    en: "Shared",
    "zh-TW": "分享",
    ko: "공유했음"
  },

  shop_usage_action_website: {
    ja: "公式サイトを押した",
    en: "Tapped the official site",
    "zh-TW": "按下官方網站",
    ko: "공식 사이트를 눌렀음"
  },

  shop_usage_action_social: {
    ja: "SNSを押した",
    en: "Tapped social media",
    "zh-TW": "按下社群連結",
    ko: "SNS를 눌렀음"
  },

  shop_usage_action_link: {
    ja: "リンクを押した",
    en: "Tapped a link",
    "zh-TW": "按下連結",
    ko: "링크를 눌렀음"
  },

  shop_usage_action_imadake: {
    ja: "今だけ投稿の続きを読んだ",
    en: "Read more of a limited-time post",
    "zh-TW": "閱讀限時貼文的後續",
    ko: "지금만 게시물의 계속을 읽었음"
  },

  shop_usage_next_none: {
    ja: "次の一手：専用ページのアドレスを、Instagramや店内のQRコード、Googleマップに載せると、見てもらえる入口が増えます。",
    en: "Next step: put your shop page address on Instagram, an in-store QR code, or Google Maps to add more ways in.",
    "zh-TW": "下一步：將專用頁面的網址放在 Instagram、店內 QR Code 或 Google 地圖上，增加被看見的入口。",
    ko: "다음 한 수: 전용 페이지 주소를 Instagram이나 가게 안 QR코드, Google 지도에 올리면 봐줄 입구가 늘어납니다."
  },

  shop_usage_next_views: {
    ja: "次の一手：見てくれた人がいます。今だけ投稿を出すと、今日来る理由が伝わります。",
    en: "Next step: people are looking. A limited-time post gives them a reason to come today.",
    "zh-TW": "下一步：已經有人在看了。發布限時貼文，能傳達今天就來的理由。",
    ko: "다음 한 수: 봐준 사람이 있습니다. 지금만 게시물을 올리면 오늘 올 이유가 전해집니다."
  },

  shop_usage_next_actions: {
    ja: "次の一手：電話・地図などの行動が出ています。今だけ投稿を続けると、反応が積み上がります。",
    en: "Next step: calls, map taps and other actions are happening. Keep posting limited-time updates to build on it.",
    "zh-TW": "下一步：已出現電話、地圖等行動。持續發布限時貼文，反應會累積。",
    ko: "다음 한 수: 전화·지도 등 행동이 나오고 있습니다. 지금만 게시물을 계속하면 반응이 쌓입니다."
  },

  shop_usage_status_loading: {
    ja: "お店の反応を読み込んでいます…",
    en: "Loading…",
    "zh-TW": "正在載入店家的反應…",
    ko: "가게 반응을 불러오고 있습니다…"
  },

  shop_usage_status_preparing: {
    ja: "お店の反応の集計は準備中です。集計が始まると、ここに数値を表示します。",
    en: "Response figures are being prepared. They will appear here once counting starts.",
    "zh-TW": "店家反應的統計正在準備中。統計開始後，數值會顯示在這裡。",
    ko: "가게 반응 집계를 준비 중입니다. 집계가 시작되면 여기에 수치를 표시합니다."
  },

  shop_usage_status_load_failed: {
    ja: "お店の反応を読み込めませんでした。時間をおいて、この画面を開き直してください。",
    en: "We could not load the response figures. Please reopen this page later.",
    "zh-TW": "無法載入店家的反應。請稍後重新開啟此頁面。",
    ko: "가게 반응을 불러오지 못했습니다. 잠시 후 이 화면을 다시 열어 주세요."
  },

  shop_usage_status_actions_unavailable: {
    ja: "電話・地図などの行動の集計は、まだ準備中です。閲覧の回数だけを表示しています。",
    en: "Counting of actions such as calls and map taps is still being prepared. Only views are shown.",
    "zh-TW": "電話、地圖等行動的統計仍在準備中。目前僅顯示瀏覽次數。",
    ko: "전화·지도 등 행동 집계는 아직 준비 중입니다. 조회 횟수만 표시하고 있습니다."
  },

  shop_usage_status_thresholded: {
    ja: "集計の仕組み上、人数が少ない時などは一部の数値が表示されないことがあります（0回という意味ではありません）。",
    en: "Some figures may not be shown when, for example, the number of people is small (this does not mean zero).",
    "zh-TW": "由於統計方式的關係，在人數較少等情況下，部分數值可能不會顯示（並不代表是0次）。",
    ko: "집계 방식상 인원이 적은 경우 등에는 일부 수치가 표시되지 않을 수 있습니다(0회라는 뜻은 아닙니다)."
  },

  shop_usage_note_method: {
    ja: "数値はGoogleアナリティクスの集計です。専用ページの閲覧と、電話・地図・予約・購入・共有などのボタンを押した回数を数えています。ご自身の閲覧・操作も含まれることがあります。",
    en: "Figures are from Google Analytics: shop page views and taps on buttons such as call, map, reserve, buy and share. Your own views and taps may be included.",
    "zh-TW": "數值來自 Google Analytics 統計：專用頁面的瀏覽，以及按下電話、地圖、預約、購買、分享等按鈕的次數。可能包含您自己的瀏覽與操作。",
    ko: "수치는 Google 애널리틱스 집계입니다. 전용 페이지 조회와 전화·지도·예약·구매·공유 등 버튼을 누른 횟수를 세고 있습니다. 본인의 조회·조작도 포함될 수 있습니다."
  },

  shop_usage_note_delay: {
    ja: "数値は30分ごとに更新しますが、集計に時間がかかるため、今日の数値は数時間遅れて反映されることがあります。実際の来店人数ではありません。",
    en: "Figures update every 30 minutes, but today's may take a few hours to appear. They are not the number of actual visitors.",
    "zh-TW": "數值每30分鐘更新一次，但由於統計需要時間，今天的數值可能延遲數小時才反映。這並非實際來店人數。",
    ko: "수치는 30분마다 업데이트하지만, 집계에 시간이 걸려 오늘 수치는 몇 시간 늦게 반영될 수 있습니다. 실제 방문 인원이 아닙니다."
  },

  store_management_help_note: {
    ja: "お店ごとの店舗情報の編集は、契約の前でもできます。公開と、プランの申し込み・解約は「店舗カードの編集・申し込み」から行えます。ご請求・領収書は「ご請求の履歴」と「店舗カードのご請求」から確認できます。カードの変更は「お支払い方法」から、退会は一番下の「アカウントの削除」から行えます。",
    en: "You can edit each shop's details even before subscribing. Publish a shop, and subscribe to or cancel its plan, from \"Edit / subscribe to the store card\". Check invoices and receipts under \"Billing history\" and \"Store card charges\". Change your card under \"Payment method\", and close your account from \"Delete account\" at the bottom.",
    "zh-TW": "每間店家的店家資訊，即使在簽訂合約前也可以編輯。公開以及方案的申請・取消，可從「店家卡的編輯・申請」進行。收費・收據可從「收費紀錄」和「店家卡的收費」確認。信用卡的變更可從「付款方式」進行，退會可從最下方的「刪除帳號」進行。",
    ko: "가게별 가게 정보 편집은 계약 전에도 할 수 있습니다. 공개와 플랜 신청·해지는 '가게 카드 편집·신청'에서 할 수 있습니다. 청구·영수증은 '청구 이력'과 '가게 카드 청구'에서 확인할 수 있습니다. 카드 변경은 '결제 방법'에서, 탈퇴는 맨 아래 '계정 삭제'에서 할 수 있습니다."
  },

  store_claim_resume_text: {
    ja: "マチナウに掲載中のお店の引き継ぎの途中です。",
    en: "You were in the middle of taking over a listing on Machinau.",
    "zh-TW": "您正在進行接手 Machinau 上刊登中店家的程序。",
    ko: "Machinau에 게재 중인 가게 인수인계 도중입니다."
  },

  store_claim_resume_link: {
    ja: "引き継ぎの手続きを続ける →",
    en: "Continue taking over the listing →",
    "zh-TW": "繼續接手程序 →",
    ko: "인수인계 절차 계속하기 →"
  },

  store_claim_resume_dismiss: {
    ja: "この案内を消す",
    en: "Dismiss",
    "zh-TW": "關閉這則提示",
    ko: "이 안내 숨기기"
  },

  modal_claim_link: {
    ja: "このお店の方へ：お店の情報を管理する（引き継ぎ） →",
    en: "Own this business? Claim / manage this listing →",
    "zh-TW": "這間店家的業者：接手・管理店家資訊 →",
    ko: "이 가게 분께: 가게 정보 관리하기(인수인계) →"
  },

  store_claim_err_listing_not_found: {
    ja: "このお店の掲載は見つかりませんでした。掲載が終了している可能性があります。",
    en: "This listing could not be found. It may no longer be listed.",
    "zh-TW": "找不到這間店家的刊登資訊。刊登可能已經結束。",
    ko: "이 가게의 게재를 찾지 못했습니다. 게재가 종료됐을 수 있습니다."
  },

  store_claim_err_pending_exists: {
    ja: "このお店の引き継ぎは、すでに運営確認中です。",
    en: "The takeover of this shop is already under review.",
    "zh-TW": "這家店的接手已在營運團隊確認中。",
    ko: "이 가게의 인수는 이미 운영 확인 중입니다."
  },

  store_claim_err_already_yours: {
    ja: "このお店は、すでにあなたの店舗に引き継がれています。",
    en: "This shop has already been taken over by your shop.",
    "zh-TW": "這間店家已經由您的店家接手。",
    ko: "이 가게는 이미 귀하의 가게로 인수인계됐습니다."
  },

  store_claim_err_target: {
    ja: "つなぐ店舗を選んでください（オーナーとして登録済みで、利用中の店舗だけ選べます）。",
    en: "Please choose a shop to connect (only active shops you own can be chosen).",
    "zh-TW": "請選擇要連結的店家（只能選擇已註冊為店主、且使用中的店家）。",
    ko: "연결할 가게를 선택해 주세요(오너로 등록돼 있고 이용 중인 가게만 선택할 수 있습니다)."
  },

  store_claim_err_too_many: {
    ja: "確認中の引き継ぎが多いため、これ以上進められません。結果をお待ちください。",
    en: "You have too many takeovers under review. Please wait for the results.",
    "zh-TW": "由於確認中的接手過多，無法再繼續。請等待結果。",
    ko: "확인 중인 인수가 많아 더 이상 진행할 수 없습니다. 결과를 기다려 주세요."
  },

  store_claim_err_url: {
    ja: "公式サイト・SNSのURLを確認してください（https:// から始まるURL）。",
    en: "Please check the website or social media URL (starting with https://).",
    "zh-TW": "請確認官方網站・SNS 的 URL（以 https:// 開頭的 URL）。",
    ko: "공식 사이트·SNS의 URL을 확인해 주세요(https:// 로 시작하는 URL)."
  },

  store_claim_err_note: {
    ja: "ひとことは1行・200文字以内で入力してください。",
    en: "Please keep the note to one line and 200 characters.",
    "zh-TW": "簡短留言請以1行、200個字以內輸入。",
    ko: "한마디는 1줄·200자 이내로 입력해 주세요."
  },

  // 今だけ投稿 STEP 2｜TOPの独立枠と詳細表示の固定文言。投稿の見出し・本文・店名・
  // 価格等(店舗が書いた内容)はここでは扱わず、原文のまま表示する。
  imadake_heading: {
    ja: "今だけ投稿",
    en: "Just for Now",
    "zh-TW": "今日限定貼文",
    ko: "지금만 게시물"
  },

  // TOPの今だけ投稿の枠の見出し(投稿がある時・0件の時で共通)。
  // imadake_heading(機能の名前)は店舗アカウント側のリンク文言にも使うため、枠の見出しはこちらで分ける。
  imadake_frame_heading: {
    ja: "店舗・施設・イベントからの<br>今だけ投稿",
    en: "Just for Now posts<br>from shops, facilities & events",
    "zh-TW": "來自店家、設施與活動的<br>今日限定貼文",
    ko: "가게·시설·이벤트에서 온<br>지금만 게시물"
  },

  imadake_live_count: {
    ja: "いま{count}件",
    en: "{count} live now",
    "zh-TW": "目前{count}則",
    ko: "지금 {count}건"
  },

  imadake_list_link: {
    ja: "今だけ投稿を一覧で見る",
    en: "See all posts",
    "zh-TW": "查看所有貼文",
    ko: "지금만 게시물을 목록으로 보기"
  },

  imadake_list_title: {
    ja: "今だけ投稿一覧",
    en: "Posts happening now",
    "zh-TW": "今日限定貼文一覽",
    ko: "지금만 게시물 목록"
  },

  imadake_list_count: {
    ja: "全{total}件中 {shown}件を表示",
    en: "Showing {shown} of {total}",
    "zh-TW": "全部{total}則，顯示{shown}則",
    ko: "전체 {total}건 중 {shown}건 표시"
  },

  imadake_list_more: {
    ja: "もっと見る",
    en: "Show more",
    "zh-TW": "顯示更多",
    ko: "더 보기"
  },

  imadake_list_empty: {
    ja: "近くの今だけ投稿はまだありません",
    en: "No posts near you right now",
    "zh-TW": "附近目前沒有今日限定貼文",
    ko: "가까운 지금만 게시물이 아직 없습니다"
  },

  imadake_list_all: {
    ja: "すべて",
    en: "All",
    "zh-TW": "全部",
    ko: "전체"
  },

  imadake_list_sort_label: {
    ja: "並び替え",
    en: "Sort",
    "zh-TW": "排序",
    ko: "정렬"
  },

  imadake_list_sort_distance: {
    ja: "近い順",
    en: "Nearest first",
    "zh-TW": "距離最近",
    ko: "가까운 순"
  },

  imadake_list_sort_newest: {
    ja: "新しい順",
    en: "Newest first",
    "zh-TW": "最新",
    ko: "최신순"
  },

  imadake_list_sort_ending: {
    ja: "終了が近い順",
    en: "Ending soon",
    "zh-TW": "即將結束",
    ko: "종료가 가까운 순"
  },

  imadake_list_location_button: {
    ja: "現在地を取得して探す",
    en: "Use my location",
    "zh-TW": "使用目前位置搜尋",
    ko: "현재 위치를 가져와 찾기"
  },

  imadake_list_location_note: {
    ja: "今いる場所から15km以内の今だけ投稿を表示します。",
    en: "Shows posts within 15 km of where you are now.",
    "zh-TW": "顯示距離目前位置15公里內的今日限定貼文。",
    ko: "지금 있는 곳에서 15km 이내의 지금만 게시물을 표시합니다."
  },

  imadake_list_loading: {
    ja: "読み込み中…",
    en: "Loading…",
    "zh-TW": "載入中…",
    ko: "불러오는 중…"
  },

  imadake_list_error: {
    ja: "読み込めませんでした。時間をおいてもう一度お試しください。",
    en: "Could not load. Please try again later.",
    "zh-TW": "無法載入，請稍後再試。",
    ko: "불러오지 못했습니다. 잠시 후 다시 시도해 주세요."
  },

  imadake_list_back_top: {
    ja: "トップへ戻る",
    en: "Back to top page",
    "zh-TW": "回到首頁",
    ko: "맨 위로 돌아가기"
  },

  imadake_lead: {
    ja: "近くのお店・施設が「今」を伝えています（掲載は最長24時間）。",
    en: "Nearby shops and places sharing what's on right now (posted for up to 24 hours).",
    "zh-TW": "附近的店家與設施正在分享「現況」（刊登時間最長24小時）。",
    ko: "가까운 가게·시설이 '지금'을 전하고 있습니다(게재는 최장 24시간)."
  },

  imadake_pr_label: {
    ja: "PR・お店の投稿",
    en: "PR · From the shop",
    "zh-TW": "PR・店家的貼文",
    ko: "PR·가게 게시물"
  },

  imadake_read_more: {
    ja: "続きを見る",
    en: "See more",
    "zh-TW": "查看更多",
    ko: "계속 보기"
  },

  imadake_original_language_note: {
    ja: "お店が書いた原文で表示しています",
    en: "Shown as written by the shop",
    "zh-TW": "以店家撰寫的原文顯示",
    ko: "가게가 쓴 원문으로 표시하고 있습니다"
  },

  // 今だけ投稿 カード翻訳 STEP 3｜タイトル・紹介文を自動翻訳で表示している時の表示と切り替え。
  imadake_auto_translated: {
    ja: "自動翻訳",
    en: "Automatically translated",
    "zh-TW": "自動翻譯",
    ko: "자동 번역"
  },

  imadake_show_original: {
    ja: "原文を見る",
    en: "See original",
    "zh-TW": "查看原文",
    ko: "원문 보기"
  },

  imadake_show_translation: {
    ja: "翻訳を見る",
    en: "See translation",
    "zh-TW": "查看翻譯",
    ko: "번역 보기"
  },

  imadake_expires_in_hours: {
    ja: "掲載あと{HOURS}時間",
    en: "{HOURS}h left",
    "zh-TW": "還剩{HOURS}小時",
    ko: "게재 {HOURS}시간 남음"
  },

  imadake_expires_in_minutes: {
    ja: "掲載あと{MINUTES}分",
    en: "{MINUTES} min left",
    "zh-TW": "還剩{MINUTES}分鐘",
    ko: "게재 {MINUTES}분 남음"
  },

  imadake_available_until: {
    ja: "{TIME}まで",
    en: "Until {TIME}",
    "zh-TW": "至{TIME}",
    ko: "{TIME}까지"
  },

  imadake_distance: {
    ja: "約{KM}km",
    en: "{KM} km away",
    "zh-TW": "約{KM}公里",
    ko: "약 {KM}km"
  },

  imadake_category_restaurant: {
    ja: "飲食店",
    en: "Restaurant",
    "zh-TW": "餐廳",
    ko: "음식점"
  },

  imadake_category_food_shop: {
    ja: "食品・テイクアウト",
    en: "Food & takeout",
    "zh-TW": "食品・外帶",
    ko: "식품·테이크아웃"
  },

  imadake_category_retail: {
    ja: "お店",
    en: "Shop",
    "zh-TW": "店家",
    ko: "가게"
  },

  imadake_category_event: {
    ja: "イベント",
    en: "Event",
    "zh-TW": "活動",
    ko: "이벤트"
  },

  imadake_category_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },

  imadake_live_stock_available: {
    ja: "在庫あり",
    en: "In stock",
    "zh-TW": "有庫存",
    ko: "재고 있음"
  },

  imadake_live_stock_few: {
    ja: "残りわずか",
    en: "Almost gone",
    "zh-TW": "數量所剩不多",
    ko: "얼마 남지 않음"
  },

  imadake_live_stock_sold_out: {
    ja: "売り切れ",
    en: "Sold out",
    "zh-TW": "售完",
    ko: "품절"
  },

  imadake_live_seats_available: {
    ja: "空席あり",
    en: "Seats available",
    "zh-TW": "有空位",
    ko: "빈자리 있음"
  },

  imadake_live_seats_few: {
    ja: "残り席わずか",
    en: "Few seats left",
    "zh-TW": "空位所剩不多",
    ko: "남은 자리 얼마 없음"
  },

  imadake_live_seats_full: {
    ja: "満席",
    en: "Full",
    "zh-TW": "客滿",
    ko: "만석"
  },

  imadake_live_tickets_available: {
    ja: "チケットあり",
    en: "Tickets available",
    "zh-TW": "有票券",
    ko: "티켓 있음"
  },

  imadake_live_tickets_few: {
    ja: "チケット残りわずか",
    en: "Few tickets left",
    "zh-TW": "票券所剩不多",
    ko: "티켓 얼마 남지 않음"
  },

  imadake_live_tickets_sold_out: {
    ja: "チケット売り切れ",
    en: "Tickets sold out",
    "zh-TW": "票券售完",
    ko: "티켓 품절"
  },

  imadake_live_quantity: {
    ja: "残り{COUNT}",
    en: "{COUNT} left",
    "zh-TW": "剩餘{COUNT}",
    ko: "{COUNT} 남음"
  },

  imadake_detail_loading: {
    ja: "読み込んでいます…",
    en: "Loading…",
    "zh-TW": "載入中…",
    ko: "불러오고 있습니다…"
  },

  imadake_detail_error: {
    ja: "読み込めませんでした。時間をおいて、もう一度お試しください。",
    en: "Couldn't load this post. Please try again later.",
    "zh-TW": "無法載入。請稍後再試一次。",
    ko: "불러오지 못했습니다. 잠시 후 다시 시도해 주세요."
  },

  imadake_detail_retry: {
    ja: "もう一度読み込む",
    en: "Try again",
    "zh-TW": "重新載入",
    ko: "다시 불러오기"
  },

  imadake_detail_ended: {
    ja: "この今だけ投稿の掲載は終了しました。",
    en: "This post is no longer available.",
    "zh-TW": "這則今日限定貼文已結束刊登。",
    ko: "이 지금만 게시물의 게재는 종료됐습니다."
  },

  imadake_detail_price_label: {
    ja: "価格",
    en: "Price",
    "zh-TW": "價格",
    ko: "가격"
  },

  imadake_detail_payment_label: {
    ja: "支払い方法",
    en: "Payment",
    "zh-TW": "付款方式",
    ko: "결제 방법"
  },

  imadake_detail_place_label: {
    ja: "場所",
    en: "Location",
    "zh-TW": "地點",
    ko: "장소"
  },

  imadake_detail_event_time_label: {
    ja: "時間",
    en: "Time",
    "zh-TW": "時間",
    ko: "시간"
  },

  imadake_detail_event_venue_label: {
    ja: "会場",
    en: "Venue",
    "zh-TW": "會場",
    ko: "회장"
  },

  imadake_detail_event_fee_label: {
    ja: "料金",
    en: "Fee",
    "zh-TW": "費用",
    ko: "요금"
  },

  imadake_detail_check_note: {
    ja: "価格・在庫・時間などの最新の情報は、お店にご確認ください。",
    en: "Please check the latest prices, availability and times with the shop.",
    "zh-TW": "價格、庫存、時間等最新資訊，請向店家確認。",
    ko: "가격·재고·시간 등 최신 정보는 가게에 확인해 주세요."
  },

  imadake_payment_cash: {
    ja: "現金",
    en: "Cash",
    "zh-TW": "現金",
    ko: "현금"
  },

  imadake_payment_card: {
    ja: "カード",
    en: "Card",
    "zh-TW": "信用卡",
    ko: "카드"
  },

  imadake_payment_qr: {
    ja: "QRコード決済",
    en: "QR code payment",
    "zh-TW": "QR Code 付款",
    ko: "QR코드 결제"
  },

  imadake_feature_takeout: {
    ja: "テイクアウト可",
    en: "Takeout available",
    "zh-TW": "可外帶",
    ko: "테이크아웃 가능"
  },

  imadake_feature_same_day_reservation: {
    ja: "当日予約可",
    en: "Same-day booking",
    "zh-TW": "可當日預約",
    ko: "당일 예약 가능"
  },

  imadake_feature_hold_available: {
    ja: "取り置き可",
    en: "Can be held for you",
    "zh-TW": "可預留",
    ko: "예약 보관 가능"
  },

  imadake_feature_new_arrival: {
    ja: "新入荷",
    en: "New arrival",
    "zh-TW": "新到貨",
    ko: "신규 입고"
  },

  imadake_action_phone: {
    ja: "📞 電話する",
    en: "📞 Call",
    "zh-TW": "📞 打電話",
    ko: "📞 전화하기"
  },

  imadake_action_reservation: {
    ja: "📅 予約する",
    en: "📅 Book",
    "zh-TW": "📅 預約",
    ko: "📅 예약하기"
  },

  imadake_action_website: {
    ja: "🌐 Webサイト",
    en: "🌐 Website",
    "zh-TW": "🌐 網站",
    ko: "🌐 웹사이트"
  },

  imadake_action_social: {
    ja: "📱 SNS",
    en: "📱 Social media",
    "zh-TW": "📱 SNS",
    ko: "📱 SNS"
  },

  imadake_action_order: {
    ja: "🛒 注文する",
    en: "🛒 Order",
    "zh-TW": "🛒 訂購",
    ko: "🛒 주문하기"
  },

  // 収益化 STEP 4-B｜店舗向け成果レポート(imadake-post.html)。
  imadake_report_heading: {
    ja: "📊 成果レポート",
    en: "📊 Results report",
    "zh-TW": "📊 成果報告",
    ko: "📊 성과 리포트"
  },

  imadake_report_lead: {
    ja: "今だけ投稿の「続きを見る」が押された件数（有効CV）を、当月を含む直近3か月分確認できます。",
    en: "See how many travelers opened your posts with “See more” (valid CVs) over the last 3 months, including this month.",
    "zh-TW": "可以確認今日限定貼文的「查看更多」被點擊的次數（有效 CV），包含本月在內的最近3個月。",
    ko: "지금만 게시물의 '계속 보기'가 눌린 건수(유효 CV)를 이번 달 포함 최근 3개월분 확인할 수 있습니다."
  },

  imadake_report_billing_stopped: {
    ja: "現在は課金停止中です。料金は発生しません。",
    en: "Billing is currently paused. No fees are charged.",
    "zh-TW": "目前停止收費。不會產生費用。",
    ko: "현재는 과금 중지 중입니다. 요금은 발생하지 않습니다."
  },

  imadake_report_loading: {
    ja: "集計しています…",
    en: "Loading the report…",
    "zh-TW": "統計中…",
    ko: "집계하고 있습니다…"
  },

  imadake_report_error: {
    ja: "成果レポートを取得できませんでした。時間をおいて、もう一度お試しください。",
    en: "Couldn't load the report. Please try again later.",
    "zh-TW": "無法取得成果報告。請稍後再試一次。",
    ko: "성과 리포트를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요."
  },

  imadake_report_retry: {
    ja: "もう一度読み込む",
    en: "Try again",
    "zh-TW": "重新載入",
    ko: "다시 불러오기"
  },

  imadake_report_valid_cv: {
    ja: "有効CV件数",
    en: "Valid CVs",
    "zh-TW": "有效 CV 件數",
    ko: "유효 CV 건수"
  },

  imadake_report_actual_charge: {
    ja: "実際の請求額",
    en: "Actual charges",
    "zh-TW": "實際收費金額",
    ko: "실제 청구액"
  },

  imadake_report_actual_charge_note_stopped: {
    ja: "課金停止中のため、請求はありません。",
    en: "Nothing is charged while billing is paused.",
    "zh-TW": "由於停止收費中，不會產生收費。",
    ko: "과금 중지 중이라 청구는 없습니다."
  },

  imadake_report_reference: {
    ja: "有料運用時の料金目安",
    en: "Estimated fee if billing were active",
    "zh-TW": "付費運作時的費用參考",
    ko: "유료 운용 시 요금 기준"
  },

  imadake_report_reference_note: {
    ja: "1店舗×日本時間の1日につき、有効CVが1件以上なら100円（投稿が複数でも1日100円が上限）。請求額ではありません。",
    en: "¥100 per shop per day (Japan time) with at least one valid CV (capped at ¥100 per day even with multiple posts). This is not a charge.",
    "zh-TW": "每間店家×日本時間1天，若有效 CV 達1件以上則為100日圓（即使有多則貼文，每天上限為100日圓）。這不是收費金額。",
    ko: "1개 가게×일본 시간 1일당 유효 CV가 1건 이상이면 100엔(게시물이 여러 개여도 1일 100엔이 상한). 청구액이 아닙니다."
  },

  imadake_report_posts_heading: {
    ja: "投稿ごとの内訳",
    en: "Breakdown by post",
    "zh-TW": "各貼文明細",
    ko: "게시물별 내역"
  },

  imadake_report_no_posts: {
    ja: "この月に掲載された今だけ投稿はありません。",
    en: "No posts were live in this month.",
    "zh-TW": "本月沒有刊登的今日限定貼文。",
    ko: "이 달에 게재된 지금만 게시물은 없습니다."
  },

  imadake_report_untitled: {
    ja: "（見出しなし）",
    en: "(No headline)",
    "zh-TW": "（無標題）",
    ko: "(제목 없음)"
  },

  imadake_report_status_published: {
    ja: "掲載中",
    en: "Live",
    "zh-TW": "刊登中",
    ko: "게재 중"
  },

  imadake_report_status_ended: {
    ja: "掲載終了",
    en: "Ended",
    "zh-TW": "刊登結束",
    ko: "게재 종료"
  },

  imadake_report_status_expired: {
    ja: "掲載期間終了",
    en: "Expired",
    "zh-TW": "刊登期間結束",
    ko: "게재 기간 종료"
  },

  imadake_report_period: {
    ja: "掲載期間",
    en: "Live period",
    "zh-TW": "刊登期間",
    ko: "게재 기간"
  },

  imadake_report_col_date: {
    ja: "日付",
    en: "Date",
    "zh-TW": "日期",
    ko: "날짜"
  },

  imadake_report_col_cv: {
    ja: "有効CV",
    en: "Valid CVs",
    "zh-TW": "有效 CV",
    ko: "유효 CV"
  },

  imadake_report_col_actual: {
    ja: "請求額",
    en: "Charged",
    "zh-TW": "收費金額",
    ko: "청구액"
  },

  imadake_report_col_reference: {
    ja: "料金目安",
    en: "Estimate",
    "zh-TW": "費用參考",
    ko: "요금 기준"
  },

  imadake_report_note_cv: {
    ja: "有効CV：旅行者が投稿の「続きを見る」を初めて押した件数です。同じ旅行者の2回目以降と、お店の方ご本人の閲覧は数えません。",
    en: "A valid CV is a traveler's first tap on “See more” for a post. Repeat views by the same traveler and views by your own shop account are not counted.",
    "zh-TW": "有效 CV：旅客第一次點擊貼文「查看更多」的次數。同一位旅客的第二次以後，以及店主本人的瀏覽不計算在內。",
    ko: "유효 CV: 여행자가 게시물의 '계속 보기'를 처음 누른 건수입니다. 같은 여행자의 2회째 이후와 가게 본인의 조회는 세지 않습니다."
  },

  imadake_report_note_dates: {
    ja: "日付・月は日本時間で集計しています。",
    en: "Dates and months are counted in Japan time (JST).",
    "zh-TW": "日期與月份以日本時間統計。",
    ko: "날짜·월은 일본 시간으로 집계하고 있습니다."
  },

  imadake_report_generated_at: {
    ja: "集計時点",
    en: "As of",
    "zh-TW": "統計截至",
    ko: "집계 시점"
  },

  imadake_report_truncated: {
    ja: "投稿が多いため、新しい200件だけを表示しています。",
    en: "Only the 200 most recent posts are shown.",
    "zh-TW": "由於貼文數量眾多，僅顯示最新的200則。",
    ko: "게시물이 많아 최신 200건만 표시하고 있습니다."
  },

  // 多言語化｜店舗の今だけ投稿画面(imadake-post.html)。日本語は従来の画面の文言と同じ。
  // {name} は画面側で値を差し込む(語順は言語ごとに訳の中で決める)。
  imadake_post_doc_title: {
    ja: "今だけ投稿｜マチナウ",
    en: "Just for Now | Machinau",
    "zh-TW": "今日限定貼文｜Machinau",
    ko: "지금만 게시물｜Machinau"
  },

  imadake_post_header_label: {
    ja: "マチナウ｜お店・施設の方へ",
    en: "Machinau | For shops and facilities",
    "zh-TW": "Machinau｜給店家與設施",
    ko: "Machinau｜가게·시설 분께"
  },

  imadake_post_header_lead: {
    ja: "「今、伝えたいこと」を、選んだ期間だけ旅行者へ届けます。",
    en: "Share what you want travelers to know right now, for the period you choose.",
    "zh-TW": "把「現在想傳達的訊息」，在所選期間內傳遞給旅客。",
    ko: "'지금 전하고 싶은 것'을 선택한 기간만 여행자에게 전합니다."
  },

  imadake_post_language_aria: {
    ja: "表示言語",
    en: "Display language",
    "zh-TW": "顯示語言",
    ko: "표시 언어"
  },

  imadake_post_loading: {
    ja: "読み込んでいます…",
    en: "Loading…",
    "zh-TW": "載入中…",
    ko: "불러오고 있습니다…"
  },

  imadake_post_invalid_url: {
    ja: "このURLでは今だけ投稿を開けません。店舗アカウントにログインして、店舗の「今だけ投稿」から開いてください。",
    en: "This link can't open Just for Now posting. Please sign in to your store account and open Just for Now from your store.",
    "zh-TW": "無法用這個 URL 開啟今日限定貼文。請登入店家帳號，從店家的「今日限定貼文」開啟。",
    ko: "이 URL로는 지금만 게시물을 열 수 없습니다. 가게 계정에 로그인해 가게의 '지금만 게시물'에서 열어 주세요."
  },

  imadake_post_invalid_url_hint: {
    ja: "旧方式の店舗専用URLは終了しました。",
    en: "The old shop URLs are no longer available.",
    "zh-TW": "舊方式的店家專用 URL 已停止使用。",
    ko: "구 방식의 가게 전용 URL은 종료됐습니다."
  },

  imadake_post_login_required: {
    ja: "店舗アカウントでログインしてから、もう一度お試しください。",
    en: "Please sign in to your shop account and try again.",
    "zh-TW": "請先登入店家帳號，再試一次。",
    ko: "가게 계정으로 로그인한 뒤 다시 시도해 주세요."
  },

  imadake_post_open_store_account: {
    ja: "店舗アカウント画面を開く",
    en: "Open the shop account page",
    "zh-TW": "開啟店家帳號頁面",
    ko: "가게 계정 화면 열기"
  },

  imadake_post_store_denied: {
    ja: "この店舗で今だけ投稿を操作する権限がありません。",
    en: "You don't have permission to manage Just for Now posts for this shop.",
    "zh-TW": "您沒有權限操作這間店家的今日限定貼文。",
    ko: "이 가게에서 지금만 게시물을 조작할 권한이 없습니다."
  },

  imadake_post_back_to_store_account: {
    ja: "店舗アカウント画面へ戻る",
    en: "Back to the shop account page",
    "zh-TW": "返回店家帳號頁面",
    ko: "가게 계정 화면으로 돌아가기"
  },

  imadake_post_location_label: {
    ja: "掲載場所：",
    en: "Listing location: ",
    "zh-TW": "刊登地點：",
    ko: "게재 장소:"
  },

  imadake_post_location_note: {
    ja: "掲載場所の変更はマチナウ運営へご連絡ください。",
    en: "To change the listing location, please contact Machinau.",
    "zh-TW": "如需變更刊登地點，請聯絡 Machinau 營運團隊。",
    ko: "게재 장소 변경은 Machinau 운영에 연락해 주세요."
  },

  imadake_post_location_unregistered: {
    ja: "未登録",
    en: "Not registered",
    "zh-TW": "尚未註冊",
    ko: "미등록"
  },

  // 決済 STEP 35-A｜今だけ投稿のカード登録必須
  imadake_post_error_card_required: {
    ja: "今だけ投稿の利用には、クレジットカードの登録が必要です。店舗アカウント画面でカードを登録してから、もう一度お試しください。",
    en: "A credit card is required to use Just for Now posts. Please register a card on your shop account page and try again.",
    "zh-TW": "使用今日限定貼文需要註冊信用卡。請先在店家帳號頁面註冊信用卡，再重新嘗試。",
    ko: "지금만 게시물 이용에는 신용카드 등록이 필요합니다. 가게 계정 화면에서 카드를 등록한 뒤 다시 시도해 주세요."
  },

  imadake_post_error_card_expired: {
    ja: "登録しているクレジットカードの有効期限が切れています。店舗アカウント画面でカードを変更してから、もう一度お試しください。",
    en: "Your registered credit card has expired. Please update your card on your shop account page and try again.",
    "zh-TW": "您註冊的信用卡已過期。請在店家帳號頁面變更信用卡，再重新嘗試。",
    ko: "등록한 신용카드의 유효기간이 지났습니다. 가게 계정 화면에서 카드를 변경한 뒤 다시 시도해 주세요."
  },

  imadake_post_error_card_unavailable: {
    ja: "ただいまカードの登録状態を確認できません。少し時間をおいてから、もう一度お試しください。",
    en: "We can't check your card status right now. Please wait a moment and try again.",
    "zh-TW": "目前無法確認您的信用卡註冊狀態。請稍後再重新嘗試。",
    ko: "지금은 카드 등록 상태를 확인할 수 없습니다. 잠시 후 다시 시도해 주세요."
  },

  imadake_post_card_setup_link: {
    ja: "店舗アカウント画面でカードを登録する",
    en: "Register a card on your shop account page",
    "zh-TW": "在店家帳號頁面註冊信用卡",
    ko: "가게 계정 화면에서 카드 등록하기"
  },

  imadake_post_no_location: {
    ja: "店舗の掲載場所がまだ登録されていません。運営へお問い合わせください。",
    en: "Your shop's listing location hasn't been registered yet. Please contact Machinau.",
    "zh-TW": "您的店家尚未註冊刊登地點。請聯絡營運團隊。",
    ko: "가게의 게재 장소가 아직 등록되지 않았습니다. 운영에 문의해 주세요."
  },

  imadake_post_badge_24h: {
    ja: "期間限定",
    en: "Limited time",
    "zh-TW": "限時刊登",
    ko: "기간 한정"
  },

  imadake_post_about_heading: {
    ja: "今だけ投稿とは",
    en: "About Just for Now",
    "zh-TW": "什麼是今日限定貼文",
    ko: "지금만 게시물이란"
  },

  imadake_post_about_1: {
    ja: "「今だから役立つ」情報を、近くの旅行者へ届けます",
    en: "Share timely, useful information with travelers nearby",
    "zh-TW": "將「現在才有用」的資訊，傳遞給附近的旅客",
    ko: "'지금이라 도움이 되는' 정보를 가까운 여행자에게 전합니다"
  },

  imadake_post_about_2: {
    ja: "公開から、選んだ掲載期間で自動的に終わります",
    en: "Posts end automatically after the period you choose",
    "zh-TW": "公開後，經過所選的刊登期間即自動結束",
    ko: "공개 후 선택한 게재 기간이 지나면 자동으로 끝납니다"
  },

  imadake_post_duration_label: {
    ja: "掲載期間",
    en: "How long to post",
    "zh-TW": "刊登期間",
    ko: "게재 기간"
  },

  imadake_post_duration_3: {
    ja: "3時間",
    en: "3 hours",
    "zh-TW": "3小時",
    ko: "3시간"
  },

  imadake_post_duration_6: {
    ja: "6時間",
    en: "6 hours",
    "zh-TW": "6小時",
    ko: "6시간"
  },

  imadake_post_duration_12: {
    ja: "12時間",
    en: "12 hours",
    "zh-TW": "12小時",
    ko: "12시간"
  },

  imadake_post_duration_24: {
    ja: "24時間",
    en: "24 hours",
    "zh-TW": "24小時",
    ko: "24시간"
  },

  imadake_post_spot_label: {
    ja: "今日の出店場所",
    en: "Today's sales location",
    "zh-TW": "今天的出店地點",
    ko: "오늘의 출점 장소"
  },

  imadake_post_spot_hint: {
    ja: "市区町村・番地や施設名まで入れると、探して来てもらえます。掲載が終わると、この場所も一緒に消えます。",
    en: "Adding the city, street address, or venue name helps people find you. This location disappears when the post ends.",
    "zh-TW": "填上市區町村、門牌或設施名稱，更容易被找到。貼文結束時，這個地點也會一起消失。",
    ko: "시정촌·번지나 시설명까지 넣으면 찾아와 줄 수 있습니다. 게재가 끝나면 이 장소도 함께 사라집니다."
  },

  imadake_post_spot_placeholder: {
    ja: "例：北谷町美浜9-1 公園前",
    en: "Example: 9-1 Mihama, Chatan — in front of the park",
    "zh-TW": "例：北谷町美浜9-1 公園前",
    ko: "예: 北谷町美浜9-1 公園前"
  },

  imadake_post_spot_required: {
    ja: "今日の出店場所を入力してください",
    en: "Please enter today's sales location.",
    "zh-TW": "請輸入今天的出店地點。",
    ko: "오늘의 출점 장소를 입력해 주세요"
  },

  imadake_post_spot_unresolved: {
    ja: "出店場所の住所を確認できませんでした。市区町村・番地まで入れて、もう一度お試しください",
    en: "We couldn't confirm that address. Please include the city and street address and try again.",
    "zh-TW": "無法確認這個地址。請填到市區町村與門牌後再試一次。",
    ko: "출점 장소 주소를 확인하지 못했습니다. 시정촌·번지까지 넣고 다시 시도해 주세요"
  },

  imadake_post_location_area_note: {
    ja: "掲載場所は、投稿ごとに入力する出店場所になります。",
    en: "Each post uses the sales location you enter for that post.",
    "zh-TW": "每篇貼文會使用您為該篇輸入的出店地點。",
    ko: "게재 장소는 게시물마다 입력하는 출점 장소가 됩니다."
  },

  imadake_post_duration_hint: {
    ja: "公開されてから、選んだ時間で自動的に終わります。",
    en: "Your post ends automatically once the chosen time has passed after it goes live.",
    "zh-TW": "公開後，經過所選時間即自動結束。",
    ko: "게시된 뒤 선택한 시간이 지나면 자동으로 종료됩니다."
  },

  imadake_post_about_3: {
    ja: "1店舗につき、同時に掲載できるのは3件までです",
    en: "Each shop can have up to 3 posts live at a time",
    "zh-TW": "每間店家同時最多可刊登3則",
    ko: "가게 1곳당 동시에 게시할 수 있는 것은 3건까지입니다"
  },

  imadake_post_about_4: {
    ja: "安全確認のうえ、原則すぐ公開します（内容によっては、運営が確認してから公開します）",
    en: "Posts are, in principle, published right away after a safety check (depending on the content, the Machinau team may review a post before publishing it)",
    "zh-TW": "安全確認後，原則上立即公開（視內容而定，可能會先由營運團隊確認再公開）",
    ko: "안전 확인을 거쳐 원칙적으로 바로 게시합니다(내용에 따라 운영자가 확인한 뒤 게시합니다)"
  },

  imadake_post_about_5: {
    ja: "利用料金は、投稿に有効な閲覧があった日だけ、1店舗につき1日100円（税込）です（投稿が複数でも上限は1日100円）。有効な閲覧とは、旅行者が「続きを見る」を初めて押すことです。店主本人の閲覧は数えません。請求は2026年12月3日に開始しました",
    en: "The fee is ¥100 (tax incl.) per shop per day, only on days a post receives a valid view (capped at ¥100 per day even with multiple posts). A valid view is when a traveler taps \"See more\" for the first time. Views by the shop owner are not counted. Billing started on December 3, 2026",
    "zh-TW": "費用僅於貼文獲得有效瀏覽的日子收取，每間店家每天100日圓（含稅）（即使有多則貼文，每天上限為100日圓）。有效瀏覽是指旅客首次按下「查看更多」。店主本人的瀏覽不計入。已於2026年12月3日開始收費",
    ko: "이용 요금은 게시물에 유효한 조회가 있었던 날에만 가게 1곳당 1일 100엔(세금 포함)입니다(게시물이 여러 개여도 상한은 1일 100엔). 유효한 조회란 여행자가 「계속 보기」를 처음 누르는 것입니다. 점주 본인의 조회는 세지 않습니다. 청구는 2026년 12월 3일에 시작했습니다"
  },

  imadake_post_current_heading: {
    ja: "今の今だけ投稿",
    en: "Your current post",
    "zh-TW": "目前的今日限定貼文",
    ko: "현재 지금만 게시물"
  },

  imadake_post_status_published: {
    ja: "公開中",
    en: "Live",
    "zh-TW": "公開中",
    ko: "게시 중"
  },

  imadake_post_status_pending: {
    ja: "運営確認中（まだ公開されていません）",
    en: "Under review (not live yet)",
    "zh-TW": "營運團隊確認中（尚未公開）",
    ko: "운영자 확인 중(아직 게시되지 않았습니다)"
  },

  imadake_post_meta_pending: {
    ja: "確認が終わると公開され、その時点から、選んだ掲載期間だけ掲載されます。",
    en: "Once the review is complete, it will go live for the period you chose.",
    "zh-TW": "確認完成後即會公開，並從該時間起刊登所選的期間。",
    ko: "확인이 끝나면 게시되며, 그 시점부터 선택한 게시 기간만큼 게시됩니다."
  },

  imadake_post_meta_published: {
    ja: "掲載終了予定：{time}",
    en: "Scheduled to end: {time}",
    "zh-TW": "預定結束刊登：{time}",
    ko: "게시 종료 예정: {time}"
  },

  imadake_post_end_button: {
    ja: "掲載を終了する",
    en: "End this post",
    "zh-TW": "結束刊登",
    ko: "게시 종료하기"
  },

  imadake_post_withdraw_button: {
    ja: "投稿を取り下げる",
    en: "Withdraw this post",
    "zh-TW": "撤下貼文",
    ko: "게시물 철회하기"
  },

  imadake_post_new_heading: {
    ja: "新しく投稿する",
    en: "Create a new post",
    "zh-TW": "新增貼文",
    ko: "새로 게시하기"
  },

  imadake_post_required: {
    ja: "必須",
    en: "Required",
    "zh-TW": "必填",
    ko: "필수"
  },

  imadake_post_optional: {
    ja: "任意",
    en: "Optional",
    "zh-TW": "選填",
    ko: "선택"
  },

  imadake_post_category_label: {
    ja: "どんなお店・催しですか？",
    en: "What kind of shop or event is this?",
    "zh-TW": "這是什麼樣的店家或活動呢？",
    ko: "어떤 가게·행사인가요?"
  },

  imadake_post_source_language_label: {
    ja: "投稿する言語",
    en: "Language of your post",
    "zh-TW": "發布使用的語言",
    ko: "게시할 언어"
  },

  imadake_post_source_language_hint: {
    ja: "見出しと説明を書いた言語を選んでください。旅行者の表示言語に合わせた自動翻訳に使います。",
    en: "Choose the language you wrote the headline and details in. It's used to translate your post automatically for travelers.",
    "zh-TW": "請選擇您撰寫標題和說明的語言。這將用於依旅客的顯示語言自動翻譯您的貼文。",
    ko: "제목과 설명을 쓴 언어를 선택해 주세요. 여행자의 표시 언어에 맞춘 자동 번역에 사용합니다."
  },

  imadake_post_category_aria: {
    ja: "カテゴリー",
    en: "Category",
    "zh-TW": "類別",
    ko: "카테고리"
  },

  imadake_post_category_restaurant: {
    ja: "飲食店",
    en: "Restaurant / café",
    "zh-TW": "餐飲店",
    ko: "음식점"
  },

  imadake_post_category_food_shop: {
    ja: "食品・スイーツ",
    en: "Food & sweets",
    "zh-TW": "食品・甜點",
    ko: "식품·디저트"
  },

  imadake_post_category_retail: {
    ja: "ショップ・物販",
    en: "Shop / retail",
    "zh-TW": "商店・零售",
    ko: "숍·판매"
  },

  imadake_post_category_event: {
    ja: "イベント",
    en: "Event",
    "zh-TW": "活動",
    ko: "이벤트"
  },

  imadake_post_category_other: {
    ja: "その他",
    en: "Other",
    "zh-TW": "其他",
    ko: "기타"
  },

  imadake_post_headline_label: {
    ja: "いちばん伝えたいこと",
    en: "Your main message",
    "zh-TW": "最想傳達的事",
    ko: "가장 전하고 싶은 것"
  },

  imadake_post_headline_placeholder: {
    ja: "例：本日まだ空席あります",
    en: "e.g. Seats still available today",
    "zh-TW": "例：今天還有空位",
    ko: "예: 오늘 아직 빈자리가 있습니다"
  },

  imadake_post_headline_hint: {
    ja: "例：「本日まだ空席あります」「タルト、あと6個です」「新作が入荷しました」「本日17時まで営業」「当日券あります」",
    en: "Examples: “Seats still available today”, “Only 6 tarts left”, “New items just arrived”, “Open until 5 pm today”, “Same-day tickets available”",
    "zh-TW": "例：「今天還有空位」「塔派只剩6個」「新品到貨」「今天營業到17點」「有當日票」",
    ko: "예: 「오늘 아직 빈자리가 있습니다」「타르트, 6개 남았습니다」「신제품이 입고됐습니다」「오늘 17시까지 영업」「당일권 있습니다」"
  },

  imadake_post_live_label_seats: {
    ja: "今の空席状況",
    en: "Seats right now",
    "zh-TW": "目前的空位狀況",
    ko: "현재 빈자리 상황"
  },

  imadake_post_live_label_stock: {
    ja: "今の在庫・残り状況",
    en: "Stock right now",
    "zh-TW": "目前的庫存・剩餘狀況",
    ko: "현재 재고·남은 상황"
  },

  imadake_post_live_label_tickets: {
    ja: "今の当日券の状況",
    en: "Same-day tickets right now",
    "zh-TW": "目前的當日票狀況",
    ko: "현재 당일권 상황"
  },

  imadake_post_live_none: {
    ja: "指定しない",
    en: "Not specified",
    "zh-TW": "不指定",
    ko: "지정하지 않음"
  },

  imadake_post_live_seats_available: {
    ja: "空席あり",
    en: "Seats available",
    "zh-TW": "有空位",
    ko: "빈자리 있음"
  },

  imadake_post_live_seats_few: {
    ja: "残りわずか",
    en: "Almost full",
    "zh-TW": "只剩少量",
    ko: "얼마 남지 않음"
  },

  imadake_post_live_seats_full: {
    ja: "満席",
    en: "Full",
    "zh-TW": "客滿",
    ko: "만석"
  },

  imadake_post_live_stock_available: {
    ja: "あり",
    en: "Available",
    "zh-TW": "有",
    ko: "있음"
  },

  imadake_post_live_stock_few: {
    ja: "残りわずか",
    en: "Only a few left",
    "zh-TW": "只剩少量",
    ko: "얼마 남지 않음"
  },

  imadake_post_live_stock_sold_out: {
    ja: "売り切れ",
    en: "Sold out",
    "zh-TW": "售完",
    ko: "품절"
  },

  imadake_post_live_tickets_available: {
    ja: "当日券あり",
    en: "Same-day tickets available",
    "zh-TW": "有當日票",
    ko: "당일권 있음"
  },

  imadake_post_live_tickets_few: {
    ja: "残りわずか",
    en: "Only a few left",
    "zh-TW": "只剩少量",
    ko: "얼마 남지 않음"
  },

  imadake_post_live_tickets_sold_out: {
    ja: "完売",
    en: "Sold out",
    "zh-TW": "售完",
    ko: "매진"
  },

  imadake_post_quantity_label: {
    ja: "残りの数",
    en: "Number left",
    "zh-TW": "剩餘數量",
    ko: "남은 수량"
  },

  imadake_post_quantity_placeholder: {
    ja: "例：6",
    en: "e.g. 6",
    "zh-TW": "例：6",
    ko: "예: 6"
  },

  imadake_post_photos_label: {
    ja: "写真",
    en: "Photos",
    "zh-TW": "照片",
    ko: "사진"
  },

  imadake_post_photos_optional: {
    ja: "任意・最大10枚",
    en: "Optional · up to 10",
    "zh-TW": "選填・最多10張",
    ko: "선택·최대 10장"
  },

  imadake_post_photo_add: {
    ja: "写真を選ぶ",
    en: "Choose photos",
    "zh-TW": "選擇照片",
    ko: "사진 선택하기"
  },

  imadake_post_photo_hint_basic: {
    ja: "1枚目がメインの写真になります。",
    en: "The first photo will be the main photo.",
    "zh-TW": "第1張照片將成為主要照片。",
    ko: "첫 번째 사진이 메인 사진이 됩니다."
  },

  imadake_post_photo_hint_count: {
    ja: "1枚目がメインの写真になります（{count} / 10枚）。",
    en: "The first photo will be the main photo ({count} / 10).",
    "zh-TW": "第1張照片將成為主要照片（{count} / 10張）。",
    ko: "첫 번째 사진이 메인 사진이 됩니다({count} / 10장)."
  },

  imadake_post_photo_hint_max: {
    ja: "写真は最大10枚までです。1枚目がメインの写真になります。",
    en: "You can add up to 10 photos. The first photo will be the main photo.",
    "zh-TW": "照片最多10張。第1張照片將成為主要照片。",
    ko: "사진은 최대 10장까지입니다. 첫 번째 사진이 메인 사진이 됩니다."
  },

  imadake_post_photo_main: {
    ja: "メイン",
    en: "Main",
    "zh-TW": "主要",
    ko: "메인"
  },

  imadake_post_photo_remove: {
    ja: "この写真を外す",
    en: "Remove this photo",
    "zh-TW": "移除這張照片",
    ko: "이 사진 제거하기"
  },

  imadake_post_photo_rules: {
    ja: "写真はjpeg・png・webpで1枚10MBまで、最大10枚まで選べます。",
    en: "Photos must be JPEG, PNG or WebP, up to 10 MB each. You can choose up to 10.",
    "zh-TW": "照片可使用 jpeg・png・webp，每張最多10MB，最多可選10張。",
    ko: "사진은 jpeg·png·webp로 1장당 10MB까지, 최대 10장까지 선택할 수 있습니다."
  },

  imadake_post_body_label: {
    ja: "くわしい説明",
    en: "Details",
    "zh-TW": "詳細說明",
    ko: "자세한 설명"
  },

  imadake_post_body_placeholder: {
    ja: "今日の様子、限定の内容、時間、おすすめなど",
    en: "Today's situation, what's limited, times, recommendations, etc.",
    "zh-TW": "今天的情況、限定內容、時間、推薦等",
    ko: "오늘의 상황, 한정 내용, 시간, 추천 등"
  },

  imadake_post_extra_summary: {
    ja: "追加情報（必要なものだけ）",
    en: "More details (only what you need)",
    "zh-TW": "追加資訊（只填需要的）",
    ko: "추가 정보(필요한 것만)"
  },

  imadake_post_field_takeout: {
    ja: "テイクアウトできる",
    en: "Takeout available",
    "zh-TW": "可外帶",
    ko: "테이크아웃 가능"
  },

  imadake_post_field_sameDayReservation: {
    ja: "当日予約できる",
    en: "Same-day reservations accepted",
    "zh-TW": "可當日預約",
    ko: "당일 예약 가능"
  },

  imadake_post_field_holdAvailable: {
    ja: "取り置きできる",
    en: "Items can be held",
    "zh-TW": "可保留商品",
    ko: "보관해 둘 수 있음"
  },

  imadake_post_field_newArrival: {
    ja: "新入荷",
    en: "New arrivals",
    "zh-TW": "新到貨",
    ko: "신규 입고"
  },

  imadake_post_field_startTime: {
    ja: "開始時刻",
    en: "Start time",
    "zh-TW": "開始時間",
    ko: "시작 시간"
  },

  imadake_post_field_endTime: {
    ja: "終了時刻",
    en: "End time",
    "zh-TW": "結束時間",
    ko: "종료 시간"
  },

  imadake_post_field_venue: {
    ja: "会場",
    en: "Venue",
    "zh-TW": "會場",
    ko: "행사장"
  },

  imadake_post_field_feeText: {
    ja: "料金",
    en: "Fee",
    "zh-TW": "費用",
    ko: "요금"
  },

  imadake_post_available_until_label: {
    ja: "何時まで",
    en: "Available until",
    "zh-TW": "到幾點為止",
    ko: "몇 시까지"
  },

  imadake_post_price_label: {
    ja: "価格",
    en: "Price",
    "zh-TW": "價格",
    ko: "가격"
  },

  imadake_post_price_placeholder: {
    ja: "例：1個 450円",
    en: "e.g. ¥450 each",
    "zh-TW": "例：1個 450 日圓",
    ko: "예: 1개 450엔"
  },

  imadake_post_payment_label: {
    ja: "お支払い",
    en: "Payment",
    "zh-TW": "付款方式",
    ko: "결제"
  },

  imadake_post_payment_cash: {
    ja: "現金",
    en: "Cash",
    "zh-TW": "現金",
    ko: "현금"
  },

  imadake_post_payment_card: {
    ja: "カード",
    en: "Card",
    "zh-TW": "信用卡",
    ko: "카드"
  },

  imadake_post_payment_qr: {
    ja: "QR決済",
    en: "QR code payment",
    "zh-TW": "QR 碼付款",
    ko: "QR 결제"
  },

  imadake_post_phone_label: {
    ja: "電話番号",
    en: "Phone number",
    "zh-TW": "電話號碼",
    ko: "전화번호"
  },

  imadake_post_phone_placeholder: {
    ja: "例：098-000-0000",
    en: "e.g. 098-000-0000",
    "zh-TW": "例：098-000-0000",
    ko: "예: 098-000-0000"
  },

  imadake_post_reservation_label: {
    ja: "予約ページ",
    en: "Reservation page",
    "zh-TW": "預約頁面",
    ko: "예약 페이지"
  },

  imadake_post_website_label: {
    ja: "お店のページ",
    en: "Shop website",
    "zh-TW": "店家頁面",
    ko: "가게 페이지"
  },

  imadake_post_social_label: {
    ja: "SNS",
    en: "Social media",
    "zh-TW": "SNS",
    ko: "SNS"
  },

  imadake_post_order_label: {
    ja: "注文ページ",
    en: "Order page",
    "zh-TW": "訂購頁面",
    ko: "주문 페이지"
  },

  imadake_post_submit: {
    ja: "今だけ投稿を届ける",
    en: "Publish your post",
    "zh-TW": "發布今日限定貼文",
    ko: "지금만 게시물 게시하기"
  },

  imadake_post_submitting: {
    ja: "送信しています…",
    en: "Sending…",
    "zh-TW": "傳送中…",
    ko: "전송 중…"
  },

  imadake_post_validation_category: {
    ja: "「どんなお店・催しですか？」を選んでください。",
    en: "Please choose “What kind of shop or event is this?”.",
    "zh-TW": "請選擇「這是什麼樣的店家或活動呢？」。",
    ko: "「어떤 가게·행사인가요?」를 선택해 주세요."
  },

  imadake_post_validation_headline: {
    ja: "「いちばん伝えたいこと」を入力してください。",
    en: "Please enter “Your main message”.",
    "zh-TW": "請輸入「最想傳達的事」。",
    ko: "「가장 전하고 싶은 것」을 입력해 주세요."
  },

  imadake_post_validation_headline_length: {
    ja: "「いちばん伝えたいこと」は40文字以内で入力してください。",
    en: "“Your main message” must be 40 characters or fewer.",
    "zh-TW": "「最想傳達的事」請在40個字以內輸入。",
    ko: "「가장 전하고 싶은 것」은 40자 이내로 입력해 주세요."
  },

  imadake_post_validation_body_length: {
    ja: "「くわしい説明」は3,000文字以内で入力してください。",
    en: "“Details” must be 3,000 characters or fewer.",
    "zh-TW": "「詳細說明」請在3,000個字以內輸入。",
    ko: "「자세한 설명」은 3,000자 이내로 입력해 주세요."
  },

  imadake_post_progress_upload: {
    ja: "写真をアップロードしています（{current} / {total}）…",
    en: "Uploading photos ({current} / {total})…",
    "zh-TW": "正在上傳照片（{current} / {total}）…",
    ko: "사진을 업로드 중입니다({current} / {total})…"
  },

  imadake_post_progress_safety: {
    ja: "安全確認をしています…",
    en: "Running the safety check…",
    "zh-TW": "正在進行安全確認…",
    ko: "안전 확인 중입니다…"
  },

  imadake_post_result_published: {
    ja: "今だけ投稿を公開しました。",
    en: "Your post is now live.",
    "zh-TW": "已公開今日限定貼文。",
    ko: "지금만 게시물을 게시했습니다."
  },

  imadake_post_result_pending: {
    ja: "内容を運営が確認しています。確認が終わると公開され、その時点から、選んだ掲載期間だけ掲載されます（まだ公開されていません）。",
    en: "Machinau is reviewing your post. Once the review is complete, it will go live for the period you chose (not live yet).",
    "zh-TW": "營運團隊正在確認內容。確認完成後即會公開，並從該時間起刊登所選的期間（尚未公開）。",
    ko: "운영자가 내용을 확인 중입니다. 확인이 끝나면 게시되며, 그 시점부터 선택한 게시 기간만큼 게시됩니다(아직 게시되지 않았습니다)."
  },

  imadake_post_result_rejected: {
    ja: "この内容は掲載できません。内容を見直して、もう一度投稿してください。",
    en: "This post can't be published. Please revise it and try again.",
    "zh-TW": "此內容無法刊登。請修改內容後重新發布。",
    ko: "이 내용은 게시할 수 없습니다. 내용을 다시 살펴보고 다시 게시해 주세요."
  },

  imadake_post_result_expires: {
    ja: "掲載終了予定：{time}",
    en: "Scheduled to end: {time}",
    "zh-TW": "預定結束刊登：{time}",
    ko: "게시 종료 예정: {time}"
  },

  imadake_post_error_active_exists: {
    ja: "掲載中・確認中の今だけ投稿が3件あります。同時に掲載できるのは3件までです。どれか終了してから新しく投稿できます。",
    en: "You already have 3 posts live or under review. Each shop can have up to 3 posts at a time. End one before creating a new one.",
    "zh-TW": "已有3則公開中或確認中的今日限定貼文。每間店家同時最多可刊登3則。結束其中一則後即可新增貼文。",
    ko: "게시 중·확인 중인 지금만 게시물이 3건 있습니다. 동시에 게시할 수 있는 것은 3건까지입니다. 하나를 종료한 뒤 새로 게시할 수 있습니다."
  },

  imadake_post_error_pending_exists: {
    ja: "運営が確認中の今だけ投稿があります。確認が終わるか、取り下げてから新しく投稿できます。",
    en: "You have a post under review. You can create a new one after the review is complete or after withdrawing it.",
    "zh-TW": "有一則今日限定貼文正在由營運團隊確認中。確認完成或撤下後即可新增貼文。",
    ko: "운영자가 확인 중인 지금만 게시물이 있습니다. 확인이 끝나거나 철회한 뒤 새로 게시할 수 있습니다."
  },

  imadake_post_error_safety_unavailable: {
    ja: "ただいま投稿を確認できません。少し時間をおいてから、もう一度お試しください（まだ公開されていません）。",
    en: "We can't check posts right now. Please try again in a little while (not live yet).",
    "zh-TW": "目前無法確認貼文。請稍後再重新嘗試（尚未公開）。",
    ko: "지금은 게시물을 확인할 수 없습니다. 잠시 후 다시 시도해 주세요(아직 게시되지 않았습니다)."
  },

  imadake_post_error_rate_limited: {
    ja: "少し時間をおいてから、もう一度お試しください。",
    en: "Please wait a moment and try again.",
    "zh-TW": "請稍後再重新嘗試。",
    ko: "잠시 후 다시 시도해 주세요."
  },

  imadake_post_error_invalid_url: {
    ja: "このURLでは今だけ投稿を開けません。店舗アカウントにログインして、店舗の「今だけ投稿」から開いてください。",
    en: "This link can't open Just for Now posting. Please sign in to your store account and open Just for Now from your store.",
    "zh-TW": "無法用此連結開啟今日限定貼文。請登入店家帳號，從店家的「今日限定貼文」開啟。",
    ko: "이 URL로는 지금만 게시물을 열 수 없습니다. 가게 계정에 로그인해 가게의 「지금만 게시물」에서 열어 주세요."
  },

  imadake_post_error_field: {
    ja: "入力内容を確認してください（{field}）。",
    en: "Please check what you entered ({field}).",
    "zh-TW": "請確認輸入內容（{field}）。",
    ko: "입력 내용을 확인해 주세요({field})."
  },

  imadake_post_error_post_failed: {
    ja: "投稿できませんでした。時間をおいて、もう一度お試しください。",
    en: "Couldn't publish your post. Please try again later.",
    "zh-TW": "無法發布。請稍後再重新嘗試。",
    ko: "게시할 수 없었습니다. 잠시 후 다시 시도해 주세요."
  },

  imadake_post_error_compress: {
    ja: "写真を軽量化できませんでした。",
    en: "Couldn't resize the photo.",
    "zh-TW": "無法壓縮照片。",
    ko: "사진 용량을 줄일 수 없었습니다."
  },

  imadake_post_error_upload_prepare: {
    ja: "写真のアップロードの準備ができませんでした。",
    en: "Couldn't prepare the photo upload.",
    "zh-TW": "無法準備照片上傳。",
    ko: "사진 업로드를 준비할 수 없었습니다."
  },

  imadake_post_error_upload: {
    ja: "写真をアップロードできませんでした。",
    en: "Couldn't upload the photo.",
    "zh-TW": "無法上傳照片。",
    ko: "사진을 업로드할 수 없었습니다."
  },

  imadake_post_confirm_end: {
    ja: "公開中の今だけ投稿の掲載を終了しますか？（旅行者から見えなくなります）",
    en: "End your live post? (Travelers will no longer see it.)",
    "zh-TW": "要結束公開中的今日限定貼文刊登嗎？（旅客將看不到）",
    ko: "게시 중인 지금만 게시물의 게시를 종료하시겠습니까?(여행자에게 보이지 않게 됩니다)"
  },

  imadake_post_confirm_withdraw: {
    ja: "確認中の投稿を取り下げますか？（公開されません）",
    en: "Withdraw the post under review? (It won't be published.)",
    "zh-TW": "要撤下確認中的貼文嗎？（將不會公開）",
    ko: "확인 중인 게시물을 철회하시겠습니까?(게시되지 않습니다)"
  },

  imadake_post_action_failed: {
    ja: "処理できませんでした。",
    en: "Couldn't complete this action.",
    "zh-TW": "無法處理。",
    ko: "처리할 수 없었습니다."
  },

  imadake_post_action_failed_retry: {
    ja: "処理できませんでした。時間をおいて、もう一度お試しください。",
    en: "Couldn't complete this action. Please try again later.",
    "zh-TW": "無法處理。請稍後再重新嘗試。",
    ko: "처리할 수 없었습니다. 잠시 후 다시 시도해 주세요."
  },

  imadake_post_withdrawn_done: {
    ja: "確認中の投稿を取り下げました。新しく投稿できます。",
    en: "Your post under review was withdrawn. You can create a new post.",
    "zh-TW": "已撤下確認中的貼文。可以新增貼文了。",
    ko: "확인 중인 게시물을 철회했습니다. 새로 게시할 수 있습니다."
  },

  imadake_post_ended_done: {
    ja: "今だけ投稿の掲載を終了しました。新しく投稿できます。",
    en: "Your post has ended. You can create a new post.",
    "zh-TW": "已結束今日限定貼文的刊登。可以新增貼文了。",
    ko: "지금만 게시물의 게시를 종료했습니다. 새로 게시할 수 있습니다."
  },

  imadake_post_colon: {
    ja: "：",
    en: ": ",
    "zh-TW": "：",
    ko: ": "
  },

  imadake_post_range_separator: {
    ja: " 〜 ",
    en: " – ",
    "zh-TW": " 〜 ",
    ko: " 〜 "
  },

  imadake_report_meta_separator: {
    ja: "・",
    en: " · ",
    "zh-TW": "・",
    ko: "·"
  },

  imadake_report_format_yen: {
    ja: "{amount}円",
    en: "¥{amount}",
    "zh-TW": "{amount} 日圓",
    ko: "{amount}엔"
  },

  imadake_report_format_count: {
    ja: "{count}件",
    en: "{count}",
    "zh-TW": "{count} 件",
    ko: "{count}건"
  },

  imadake_report_format_month: {
    ja: "{year}年{month}月",
    en: "{monthShort} {year}",
    "zh-TW": "{year}年{month}月",
    ko: "{year}년 {month}월"
  },

  imadake_report_format_day: {
    ja: "{month}/{day}",
    en: "{monthShort} {day}",
    "zh-TW": "{month}/{day}",
    ko: "{month}/{day}"
  },

  // STEP 48｜シェア(今だけ投稿の詳細・無料店舗の詳細)。共有するURLは https://machinau.jp の
  // 投稿・店舗のIDだけ(位置情報・利用者のIDは含めない)。
  share_button: {
    ja: "🔗 シェア",
    en: "🔗 Share",
    "zh-TW": "🔗 分享",
    ko: "🔗 공유"
  },

  share_copied: {
    ja: "リンクをコピーしました。LINEやメールなどに貼り付けて送れます。",
    en: "Link copied. Paste it into a message or email to send it.",
    "zh-TW": "已複製連結。可以貼到 LINE 或電子郵件等傳送。",
    ko: "링크를 복사했습니다. LINE이나 메일 등에 붙여 넣어 보낼 수 있습니다."
  },

  share_copy_failed: {
    ja: "リンクをコピーできませんでした。下のリンクを長押し（または選択）してコピーしてください。",
    en: "Couldn't copy the link. Press and hold (or select) the link below to copy it.",
    "zh-TW": "無法複製連結。請長按（或選取）下方連結來複製。",
    ko: "링크를 복사할 수 없었습니다. 아래 링크를 길게 누르거나 선택해 복사해 주세요."
  },

  share_link_label: {
    ja: "共有するリンク",
    en: "Link to share",
    "zh-TW": "要分享的連結",
    ko: "공유할 링크"
  },

  share_shop_unavailable: {
    ja: "共有された店舗・施設の情報は、現在掲載されていません。",
    en: "The shared place is not listed at the moment.",
    "zh-TW": "分享的店家・設施資訊目前未刊登。",
    ko: "공유된 가게·시설 정보는 현재 게시되어 있지 않습니다."
  },
  site_share_button: {
    ja: "🔗 マチナウをシェア",
    en: "🔗 Share Machinau",
    "zh-TW": "🔗 分享 Machinau",
    ko: "🔗 Machinau 공유"
  },
  site_share_title: {
    ja: "マチナウ",
    en: "Machinau",
    "zh-TW": "Machinau",
    ko: "Machinau"
  },
  site_share_text: {
    ja: "街の今を知れば、もっと、いい旅になる。\n\n今いる街のお店や、今日だけの情報、地元の発見が見つかる「マチナウ」。",
    en: "Know what's happening in town right now, and your trip gets even better.\n\nMachinau shows you shops, today-only news and local finds in the town you're in.",
    "zh-TW": "知道這座城市的現況，旅行就會變得更好。\n\n在「Machinau」可以找到您所在城市的店家、今日限定資訊和在地發現。",
    ko: "거리의 지금을 알면, 여행이 더 좋아집니다.\n\n지금 있는 거리의 가게와 오늘만의 정보, 현지 발견을 찾을 수 있는 「Machinau」."
  },
  share_post_unavailable: {
    ja: "共有された投稿の掲載は終了しました。",
    en: "The shared post is no longer listed.",
    "zh-TW": "分享的貼文已結束刊登。",
    ko: "공유된 게시물의 게시가 종료됐습니다."
  },

  share_notice_close: {
    ja: "閉じる",
    en: "Close",
    "zh-TW": "關閉",
    ko: "닫기"
  },

  // マチナウ内決済（ハンドメイド限定）｜編集画面の決済セクション・商品の販売項目・購入画面
  store_payment_heading: {
    ja: "マチナウ内決済（ハンドメイド限定）",
    en: "Machinau payments (handmade only)",
    "zh-TW": "Machinau 站內付款（僅限手作）",
    ko: "Machinau 내 결제(핸드메이드 한정)"
  },
  store_payment_intro: {
    ja: "お店のページで作品を販売できます。販売者は店主です。決済手数料（Stripe所定・実質3.96%）と運営取り分1%（合計の目安 約4.96%）がかかります。",
    en: "Sell your works on your shop page. You are the seller. Fees are Stripe's (effectively 3.96%) plus a 1% platform fee (about 4.96% total).",
    "zh-TW": "可在店家頁面販售作品。販售者是店主。手續費為 Stripe 規定（實質 3.96%）加營運抽成 1%（合計約 4.96%）。",
    ko: "가게 페이지에서 작품을 판매할 수 있습니다. 판매자는 점주입니다. 결제 수수료(Stripe 규정·실질 3.96%)와 운영 몫 1%(합계 기준 약 4.96%)가 부과됩니다."
  },
  store_payment_state_not_started: {
    ja: "本人確認はまだ始まっていません。",
    en: "Identity verification has not started yet.",
    "zh-TW": "尚未開始身分驗證。",
    ko: "본인 확인이 아직 시작되지 않았습니다."
  },
  store_payment_state_pending: {
    ja: "本人確認の手続き中・審査中です。",
    en: "Identity verification is in progress or under review.",
    "zh-TW": "身分驗證辦理中・審查中。",
    ko: "본인 확인 절차 중·심사 중입니다."
  },
  store_payment_state_requirements_due: {
    ja: "本人確認に追加情報が必要です。Stripeの画面で確認してください。",
    en: "More information is needed for identity verification. Please check on Stripe.",
    "zh-TW": "身分驗證需要補充資料。請在 Stripe 畫面確認。",
    ko: "본인 확인에 추가 정보가 필요합니다. Stripe 화면에서 확인해 주세요."
  },
  store_payment_state_active: {
    ja: "本人確認が完了し、カード決済が有効です。",
    en: "Identity verification is complete and card payments are active.",
    "zh-TW": "身分驗證已完成，信用卡付款已啟用。",
    ko: "본인 확인이 완료되어 카드 결제가 유효합니다."
  },
  store_payment_eligible: {
    ja: "購入ボタンが表示される条件がそろっています。",
    en: "All conditions for showing the buy button are met.",
    "zh-TW": "已符合顯示購買按鈕的條件。",
    ko: "구매 버튼이 표시될 조건이 갖춰져 있습니다."
  },
  store_payment_not_eligible: {
    ja: "購入ボタンの表示には、まだ条件がそろっていません。",
    en: "Some conditions for showing the buy button are not yet met.",
    "zh-TW": "尚未符合顯示購買按鈕的全部條件。",
    ko: "구매 버튼 표시에 아직 조건이 갖춰지지 않았습니다."
  },
  store_payment_start_button: {
    ja: "決済を始める（本人確認へ）",
    en: "Start payments (identity verification)",
    "zh-TW": "開始付款（前往身分驗證）",
    ko: "결제 시작하기(본인 확인으로)"
  },
  store_payment_continue_button: {
    ja: "本人確認の続きへ",
    en: "Continue identity verification",
    "zh-TW": "繼續身分驗證",
    ko: "본인 확인 이어서 하기"
  },
  store_payment_legal_heading: {
    ja: "特定商取引法に基づく表記",
    en: "Legal notice (Specified Commercial Transactions Act)",
    "zh-TW": "依特定商取引法之標示",
    ko: "특정 상거래법에 따른 표기"
  },
  store_payment_legal_seller: {
    ja: "販売者名（個人は戸籍上の氏名。屋号併記可）",
    en: "Seller name (legal name for individuals; trade name may be added)",
    "zh-TW": "販售者姓名（個人請填戶籍姓名，可併記商號）",
    ko: "판매자명(개인은 호적상 성명. 상호 병기 가능)"
  },
  store_payment_legal_address: {
    ja: "住所",
    en: "Address",
    "zh-TW": "地址",
    ko: "주소"
  },
  store_payment_legal_phone: {
    ja: "電話番号",
    en: "Phone number",
    "zh-TW": "電話號碼",
    ko: "전화번호"
  },
  store_payment_legal_email: {
    ja: "問い合わせ先メール",
    en: "Contact email",
    "zh-TW": "聯絡電子郵件",
    ko: "문의 이메일"
  },
  store_payment_legal_return: {
    ja: "返品条件（可否・期間・送料負担）",
    en: "Return policy (whether accepted, period, who pays shipping)",
    "zh-TW": "退貨條件（是否接受・期間・運費負擔）",
    ko: "반품 조건(가능 여부·기간·배송비 부담)"
  },
  store_payment_legal_lead_time: {
    ja: "発送期限（例：注文後3営業日以内に発送）",
    en: "Shipping time (e.g. ships within 3 business days)",
    "zh-TW": "出貨期限（例：訂購後3個工作天內出貨）",
    ko: "발송 기한(예: 주문 후 3영업일 이내 발송)"
  },
  store_payment_legal_disclosure: {
    ja: "住所・電話番号の表示方式",
    en: "How to show address and phone",
    "zh-TW": "地址・電話號碼的顯示方式",
    ko: "주소·전화번호 표시 방식"
  },
  store_payment_disclosure_display: {
    ja: "そのまま表示する",
    en: "Show as entered",
    "zh-TW": "直接顯示",
    ko: "그대로 표시하기"
  },
  store_payment_disclosure_on_request: {
    ja: "請求があれば遅滞なく提供する（請求開示方式）",
    en: "Provide without delay upon request",
    "zh-TW": "如有請求立即提供（請求揭露方式）",
    ko: "요청이 있으면 지체 없이 제공하기(청구 공개 방식)"
  },
  store_payment_terms_consent: {
    ja: "決済利用規約に同意します（販売者は店主であり、発送・返品・問い合わせ対応は店主が行います。禁止商品は販売しません）",
    en: "I agree to the payment terms (I am the seller and handle shipping, returns and inquiries. I will not sell prohibited items.)",
    "zh-TW": "我同意付款使用條款（販售者是店主，出貨・退貨・諮詢由店主處理。不販售禁止商品）",
    ko: "결제 이용 약관에 동의합니다(판매자는 점주이며, 발송·반품·문의 대응은 점주가 합니다. 금지 상품은 판매하지 않습니다)"
  },
  store_payment_save_button: {
    ja: "特商法表記と同意を保存する",
    en: "Save legal notice and consent",
    "zh-TW": "儲存法定標示與同意",
    ko: "특정 상거래법 표기와 동의 저장하기"
  },
  store_payment_saved: {
    ja: "保存しました。",
    en: "Saved.",
    "zh-TW": "已儲存。",
    ko: "저장했습니다."
  },
  store_payment_orders_heading: {
    ja: "注文一覧",
    en: "Orders",
    "zh-TW": "訂單列表",
    ko: "주문 목록"
  },
  store_payment_orders_empty: {
    ja: "まだ注文はありません。",
    en: "No orders yet.",
    "zh-TW": "尚無訂單。",
    ko: "아직 주문이 없습니다."
  },
  store_payment_orders_error: {
    ja: "注文一覧を読み込めませんでした。時間をおいて、もう一度開いてください。",
    en: "Could not load your orders. Please wait a moment and reopen this page.",
    "zh-TW": "無法載入訂單列表。請稍後重新開啟此頁面。",
    ko: "주문 목록을 불러올 수 없었습니다. 잠시 후 다시 열어 주세요."
  },
  store_payment_order_number: {
    ja: "注文番号",
    en: "Order no.",
    "zh-TW": "訂單編號",
    ko: "주문 번호"
  },
  store_payment_order_datetime: {
    ja: "注文日時",
    en: "Ordered",
    "zh-TW": "訂購時間",
    ko: "주문 일시"
  },
  store_payment_order_paid: {
    ja: "支払い済み",
    en: "Paid",
    "zh-TW": "已付款",
    ko: "결제 완료"
  },
  store_payment_order_refunded: {
    ja: "返金済み",
    en: "Refunded",
    "zh-TW": "已退款",
    ko: "환불 완료"
  },
  store_payment_order_partially_refunded: {
    ja: "一部返金",
    en: "Partially refunded",
    "zh-TW": "部分退款",
    ko: "일부 환불"
  },
  store_payment_err_generic: {
    ja: "決済の手続きに失敗しました。時間をおいてもう一度お試しください。",
    en: "Something went wrong. Please try again later.",
    "zh-TW": "付款手續失敗。請稍後再試。",
    ko: "결제 절차에 실패했습니다. 잠시 후 다시 시도해 주세요."
  },
  store_payment_err_legal: {
    ja: "特商法表記の必須項目がそろっていません。",
    en: "Required legal notice fields are missing.",
    "zh-TW": "法定標示的必填項目不完整。",
    ko: "특정 상거래법 표기의 필수 항목이 갖춰지지 않았습니다."
  },
  store_payment_err_plan: {
    ja: "有料店舗カード契約中のお店だけが利用できます。",
    en: "Only shops with an active paid shop card plan can use this.",
    "zh-TW": "僅限訂閱付費店家卡方案的店家使用。",
    ko: "유료 가게 카드 계약 중인 가게만 이용할 수 있습니다."
  },
  store_payment_sale_enabled: {
    ja: "この商品をマチナウで販売する",
    en: "Sell this item on Machinau",
    "zh-TW": "在 Machinau 販售此商品",
    ko: "이 상품을 Machinau에서 판매하기"
  },
  store_payment_sale_price: {
    ja: "販売価格（税込・円）",
    en: "Sale price (JPY, tax included)",
    "zh-TW": "販售價格（日圓・含稅）",
    ko: "판매 가격(세금 포함·엔)"
  },
  store_payment_stock: {
    ja: "在庫数（一点物は1）",
    en: "Stock (1 for one-of-a-kind)",
    "zh-TW": "庫存數量（獨一無二的作品填1）",
    ko: "재고 수량(하나뿐인 작품은 1)"
  },
  store_payment_shipping: {
    ja: "送料（全国一律・円。送料込みは0）",
    en: "Shipping (flat rate JPY; 0 if included)",
    "zh-TW": "運費（全國統一・日圓。免運填0）",
    ko: "배송비(전국 균일·엔. 배송비 포함은 0)"
  },
  store_payment_sale_hint: {
    ja: "価格・在庫・送料がそろい、決済の条件を満たした商品だけに購入ボタンが出ます。食品・酒・医薬品・動物・占い・長期の受注制作は販売できません。",
    en: "The buy button appears only when price, stock and shipping are set and payment conditions are met. Food, alcohol, medicine, animals, fortune-telling and long made-to-order items cannot be sold.",
    "zh-TW": "價格・庫存・運費齊全且符合付款條件的商品才會顯示購買按鈕。食品・酒・藥品・動物・占卜・長期訂製商品不可販售。",
    ko: "가격·재고·배송비가 갖춰지고 결제 조건을 충족한 상품에만 구매 버튼이 나타납니다. 식품·술·의약품·동물·점술·장기 주문 제작은 판매할 수 없습니다."
  },
  checkout_heading: {
    ja: "購入の最終確認",
    en: "Final confirmation",
    "zh-TW": "購買最終確認",
    ko: "구매 최종 확인"
  },
  checkout_intro: {
    ja: "内容を確認してから購入手続きへ進んでください。",
    en: "Please check the details before proceeding.",
    "zh-TW": "請確認內容後再進行購買手續。",
    ko: "내용을 확인한 뒤 구매 절차로 진행해 주세요."
  },
  checkout_item: {
    ja: "商品",
    en: "Item",
    "zh-TW": "商品",
    ko: "상품"
  },
  checkout_quantity: {
    ja: "数量",
    en: "Quantity",
    "zh-TW": "數量",
    ko: "수량"
  },
  checkout_price: {
    ja: "販売価格（税込）",
    en: "Price (tax included)",
    "zh-TW": "販售價格（含稅）",
    ko: "판매 가격(세금 포함)"
  },
  checkout_shipping: {
    ja: "送料",
    en: "Shipping",
    "zh-TW": "運費",
    ko: "배송비"
  },
  checkout_total: {
    ja: "支払総額",
    en: "Total",
    "zh-TW": "付款總額",
    ko: "결제 총액"
  },
  checkout_payment_method: {
    ja: "支払時期・方法",
    en: "Payment timing and method",
    "zh-TW": "付款時間・方式",
    ko: "결제 시기·방법"
  },
  checkout_payment_method_value: {
    ja: "クレジットカード決済（注文時に即時決済）",
    en: "Credit card (charged immediately at order)",
    "zh-TW": "信用卡付款（訂購時即時付款）",
    ko: "신용카드 결제(주문 시 즉시 결제)"
  },
  checkout_lead_time: {
    ja: "引渡時期（発送期限）",
    en: "Delivery timing (shipping time)",
    "zh-TW": "交付時間（出貨期限）",
    ko: "인도 시기(발송 기한)"
  },
  checkout_application_period: {
    ja: "申込み期間",
    en: "Application period",
    "zh-TW": "申請期間",
    ko: "신청 기간"
  },
  checkout_application_period_value: {
    ja: "在庫限り",
    en: "While stock lasts",
    "zh-TW": "售完為止",
    ko: "재고 소진 시까지"
  },
  checkout_return: {
    ja: "申込みの撤回・解除（返品条件）",
    en: "Cancellation and returns",
    "zh-TW": "撤回・解除申請（退貨條件）",
    ko: "신청 철회·해제(반품 조건)"
  },
  checkout_seller: {
    ja: "販売者",
    en: "Seller",
    "zh-TW": "販售者",
    ko: "판매자"
  },
  checkout_seller_note: {
    ja: "商品の販売者は店主であり、マチナウは販売者ではありません。売買契約は購入者と店主の間で成立します。",
    en: "The seller is the shop owner; Machinau is not the seller. The sales contract is between you and the shop owner.",
    "zh-TW": "商品販售者是店主，Machinau 不是販售者。買賣契約成立於購買者與店主之間。",
    ko: "상품 판매자는 점주이며, Machinau는 판매자가 아닙니다. 매매 계약은 구매자와 점주 사이에 성립합니다."
  },
  checkout_legal_heading: {
    ja: "特定商取引法に基づく表記",
    en: "Legal notice (Specified Commercial Transactions Act)",
    "zh-TW": "依特定商取引法之標示",
    ko: "특정 상거래법에 따른 표기"
  },
  checkout_buyer_heading: {
    ja: "購入者・配送先（国内のみ）",
    en: "Buyer and delivery address (Japan only)",
    "zh-TW": "購買者・配送地址（僅限日本國內）",
    ko: "구매자·배송지(일본 국내만)"
  },
  checkout_buyer_name: {
    ja: "氏名",
    en: "Name",
    "zh-TW": "姓名",
    ko: "성명"
  },
  checkout_buyer_email: {
    ja: "メールアドレス",
    en: "Email",
    "zh-TW": "電子郵件",
    ko: "이메일 주소"
  },
  checkout_buyer_phone: {
    ja: "電話番号",
    en: "Phone number",
    "zh-TW": "電話號碼",
    ko: "전화번호"
  },
  checkout_postal_code: {
    ja: "郵便番号",
    en: "Postal code",
    "zh-TW": "郵遞區號",
    ko: "우편번호"
  },
  checkout_address: {
    ja: "住所",
    en: "Address",
    "zh-TW": "地址",
    ko: "주소"
  },
  checkout_personal_info_consent: {
    ja: "氏名・住所・電話番号・メールアドレスを、発送と連絡のため販売者である店主へ提供することに同意します。",
    en: "I agree that my name, address, phone number and email will be provided to the shop owner (the seller) for shipping and contact.",
    "zh-TW": "我同意將姓名・地址・電話號碼・電子郵件提供給販售者店主，用於出貨與聯絡。",
    ko: "성명·주소·전화번호·이메일 주소를 발송과 연락을 위해 판매자인 점주에게 제공하는 데 동의합니다."
  },
  checkout_submit: {
    ja: "同意して購入手続きへ進む",
    en: "Agree and proceed to payment",
    "zh-TW": "同意並前往付款手續",
    ko: "동의하고 구매 절차로 진행하기"
  },
  checkout_loading: {
    ja: "読み込んでいます…",
    en: "Loading…",
    "zh-TW": "載入中…",
    ko: "불러오는 중…"
  },
  checkout_unavailable: {
    ja: "この商品は現在購入できません。",
    en: "This item cannot be purchased right now.",
    "zh-TW": "此商品目前無法購買。",
    ko: "이 상품은 현재 구매할 수 없습니다."
  },
  checkout_err_input: {
    ja: "入力内容を確認してください。",
    en: "Please check your entries.",
    "zh-TW": "請確認輸入內容。",
    ko: "입력 내용을 확인해 주세요."
  },
  checkout_err_consent: {
    ja: "個人情報の提供への同意が必要です。",
    en: "Consent to provide your personal information is required.",
    "zh-TW": "需要同意提供個人資訊。",
    ko: "개인정보 제공에 대한 동의가 필요합니다."
  },
  checkout_success_heading: {
    ja: "ご注文ありがとうございました",
    en: "Thank you for your order",
    "zh-TW": "感謝您的訂購",
    ko: "주문해 주셔서 감사합니다"
  },
  checkout_success_body: {
    ja: "決済が完了しました。領収書はStripeからメールで送られます。発送については販売者（店主）から連絡があります。",
    en: "Payment is complete. A receipt will be emailed by Stripe. The seller will contact you about shipping.",
    "zh-TW": "付款已完成。收據將由 Stripe 以電子郵件寄送。出貨事宜將由販售者（店主）聯絡。",
    ko: "결제가 완료됐습니다. 영수증은 Stripe에서 메일로 발송됩니다. 발송에 대해서는 판매자(점주)가 연락합니다."
  },
  checkout_cancel_heading: {
    ja: "購入手続きを中止しました",
    en: "Checkout canceled",
    "zh-TW": "已取消購買手續",
    ko: "구매 절차를 중단했습니다"
  },
  checkout_cancel_body: {
    ja: "決済は行われていません。",
    en: "No payment was made.",
    "zh-TW": "尚未付款。",
    ko: "결제는 이루어지지 않았습니다."
  },
  checkout_back_to_shop: {
    ja: "お店のページへ戻る",
    en: "Back to the shop page",
    "zh-TW": "回到店家頁面",
    ko: "가게 페이지로 돌아가기"
  }
};

// この配列に無い値は必ずMACHINAU_DEFAULT_LANGUAGEへフォールバックする。
const MACHINAU_SUPPORTED_LANGUAGES = ["ja", "en", "zh-TW", "ko"];

const MACHINAU_DEFAULT_LANGUAGE = "ja";

// key未定義・その言語の訳が未定義の場合は必ずjaへフォールバックする(空表示を避ける)。
function getMachinauTranslation(key, language) {
  const entry = MACHINAU_TRANSLATIONS[key];

  if (!entry) {
    return "";
  }

  if (typeof entry[language] === "string") {
    return entry[language];
  }

  return entry[MACHINAU_DEFAULT_LANGUAGE] || "";
}


// 2026-12-21 再調査｜初回表示の言語判定を全ページ共通にする。
// 優先順位: URLの ?lang= > 保存済みの選択 > ブラウザ言語 > 日本語。
// ?lang= とブラウザ由来の判定は保存し、遷移先でも同じ言語で表示する。
function resolveMachinauLanguage() {
  var supported = MACHINAU_SUPPORTED_LANGUAGES;
  try {
    var params = new URLSearchParams(window.location.search);
    var fromUrlRaw = String(params.get("lang") || "").toLowerCase();
    var fromUrl = fromUrlRaw.indexOf("zh") === 0 ? "zh-TW"
      : fromUrlRaw.indexOf("en") === 0 ? "en"
      : fromUrlRaw.indexOf("ko") === 0 ? "ko"
      : fromUrlRaw.indexOf("ja") === 0 ? "ja" : fromUrlRaw;
    if (fromUrl && supported.includes(fromUrl)) {
      try { localStorage.setItem("machinauLanguage", fromUrl); } catch (e) {}
      return fromUrl;
    }
  } catch (e) {}
  try {
    var stored = localStorage.getItem("machinauLanguage");
    if (typeof stored === "string" && supported.includes(stored)) {
      return stored;
    }
  } catch (e) {}
  var candidates = [];
  try {
    candidates = (navigator.languages && navigator.languages.length)
      ? navigator.languages : [navigator.language];
  } catch (e) { candidates = []; }
  var detected = null;
  for (var i = 0; i < candidates.length; i++) {
    var tag = String(candidates[i] || "").toLowerCase();
    if (!tag) continue;
    if (tag.indexOf("ja") === 0) { detected = "ja"; break; }
    if (tag.indexOf("zh-tw") === 0 || tag.indexOf("zh-hk") === 0 || tag.indexOf("zh-hant") === 0) { detected = "zh-TW"; break; }
    if (tag.indexOf("ko") === 0) { detected = "ko"; break; }
    if (tag.indexOf("en") === 0) { detected = "en"; break; }
    if (tag.indexOf("zh") === 0) { detected = "zh-TW"; break; }
    detected = "en"; break;
  }
  if (detected) {
    try { localStorage.setItem("machinauLanguage", detected); } catch (e) {}
    return detected;
  }
  return MACHINAU_DEFAULT_LANGUAGE;
}
