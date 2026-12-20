// マチナウ読み物 一覧(/column-list.html)のページ。SEO改善 STEP 2 で静的な column-list.html から移した。
// vercel.json の書き換えで /column-list.html は api/moderate-submission.js の renderColumnList へ届き、そこで
// buildColumnListPageHtml() が公開中の記事のカード(題名・記事へのリンク・公開日)と一覧の構造化データを入れて返す
// (JavaScript を実行しない検索エンジン・SNS・AI でも記事の一覧が読める)。画面の見た目・絞り込み・英語の表示・
// 記事の URL は従来の column-list.html と同じ(ページ内のスクリプトがそのまま一覧を描き直す)。
// ページの文言・スタイル・スクリプトを変える時は、このファイルを編集する。

// サーバーで記事を読めなかった時の一覧の中身(従来の column-list.html と同じ「読み込んでいます…」)。
export const COLUMN_LIST_LOADING_HTML =
  '      <div class="empty-state" data-i18n="column_list_loading">読み込んでいます…</div>';

const PAGE_BEFORE_STRUCTURED_DATA =
  String.raw`<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">

  <meta
    name="viewport"
    content="width=device-width, initial-scale=1.0"
  >

  <meta
    name="theme-color"
    content="#0788c9"
  >

  <meta
    name="description"
    content="マチナウ読み物の一覧です。掲載年月とカテゴリーから、旅や街をもっと楽しむための読み物を探せます。"
  >

  <title>
    マチナウ読み物 一覧｜マチナウ
  </title>

  <link
    rel="canonical"
    href="https://machinau.jp/column-list.html"
  >

  <!-- SEO改善 STEP 2｜SNS のプレビュー(OGP)。画像は TOP と同じ承認済みの横長の写真(文字なし)。 -->
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="マチナウ">
  <meta property="og:title" content="マチナウ読み物 一覧｜マチナウ">
  <meta property="og:description" content="マチナウ読み物の一覧です。掲載年月とカテゴリーから、旅や街をもっと楽しむための読み物を探せます。">
  <meta property="og:url" content="https://machinau.jp/column-list.html">
  <meta property="og:image" content="https://machinau.jp/machinau-hero-bg.png">
  <meta property="og:image:width" content="2035">
  <meta property="og:image:height" content="773">
  <meta property="og:image:alt" content="沖縄の海と橋を眺める旅行者">
  <meta name="twitter:card" content="summary_large_image">
`;

const PAGE_BEFORE_ARTICLE_CARDS =
  String.raw`

  <link
    rel="icon"
    type="image/png"
    href="/favicon.png?v=2"
  >

  <style>
    :root {
      --navy: #071a33;
      --blue: #0788c9;
      --cyan: #04b7d7;
      --white: #ffffff;
      --text: #15233a;
      --subtext: #697386;
      --border: #e7edf3;
      --background: #f4f8fb;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      padding: 0 0 60px;
      font-family:
        "Yu Gothic",
        "Hiragino Kaku Gothic ProN",
        "Meiryo",
        sans-serif;
      background: var(--background);
      color: var(--text);
    }

    .page-header {
      padding: 28px 18px;
      background: linear-gradient(135deg, #0788c9, #04b7d7);
      color: var(--white);
      text-align: center;
    }

    .brand-mini {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-weight: 900;
      font-size: 15px;
      margin-bottom: 10px;
    }

    .brand-mini-icon {
      width: 28px;
      height: 28px;
      display: grid;
      place-items: center;
      border-radius: 9px;
      background: rgba(255, 255, 255, 0.2);
      font-size: 15px;
    }

    .page-header h1 {
      margin: 0;
      font-size: 20px;
    }

    main {
      width: min(100%, 720px);
      margin: -20px auto 0;
      padding: 0 18px;
    }

    .card {
      background: var(--white);
      border-radius: 22px;
      box-shadow: 0 16px 45px rgba(20, 52, 82, 0.12);
      padding: 22px;
      margin-bottom: 18px;
    }

    .filter-form {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .filter-form .field-full {
      grid-column: 1 / -1;
    }

    .filter-form label {
      display: block;
      margin: 0 0 5px;
      color: var(--navy);
      font-size: 12px;
      font-weight: 700;
    }

    .filter-form input,
    .filter-form select {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 12px;
      font-size: 14px;
      font-family: inherit;
    }

    .filter-actions {
      grid-column: 1 / -1;
      display: flex;
      gap: 10px;
      margin-top: 4px;
    }

    .search-button {
      flex: 1;
      min-height: 44px;
      border: none;
      border-radius: 999px;
      color: var(--white);
      background: linear-gradient(135deg, var(--blue), var(--cyan));
      font-size: 13px;
      font-weight: 900;
      cursor: pointer;
    }

    .reset-button {
      min-height: 44px;
      padding: 0 16px;
      border: 1px solid var(--border);
      border-radius: 999px;
      background: var(--white);
      color: var(--text);
      font-size: 13px;
      cursor: pointer;
    }

    .article-card {
      display: block;
      text-decoration: none;
      color: inherit;
    }

    .article-card-image {
      /* 画像UX改善Phase2｜140pxはリストサムネイルとして低すぎたため
         引き上げ(一覧性を保つためcoverは維持)。 */
      display: block;
      width: 100%;
      height: 170px;
      object-fit: cover;
      border-radius: 16px 16px 0 0;
      background: #e9f1f5;
    }

    .article-card-body {
      padding: 16px 4px 4px;
    }

    .article-card-date {
      margin: 8px 0 0;
      font-size: 11px;
      color: var(--subtext);
    }

    .article-card-category {
      display: inline-block;
      margin: 0 0 8px;
      padding: 3px 10px;
      border-radius: 999px;
      background: #eef7fb;
      color: var(--blue);
      font-size: 10px;
      font-weight: 900;
    }

    .article-card-title {
      margin: 0 0 6px;
      font-size: 15px;
      font-weight: 900;
      color: var(--navy);
    }

    .article-card-description {
      margin: 0;
      font-size: 12px;
      line-height: 1.7;
      color: var(--subtext);
    }

    .empty-state {
      padding: 30px 18px;
      border: 1px dashed var(--border);
      border-radius: 17px;
      color: var(--subtext);
      background: #f9fbfc;
      font-size: 12px;
      text-align: center;
    }

    .list-language-note {
      margin: 14px 0 0;
      color: var(--subtext, #697386);
      font-size: 13px;
      line-height: 1.7;
    }

    .back-link {
      display: inline-block;
      margin-top: 20px;
      font-size: 13px;
      font-weight: 700;
      color: var(--blue);
      text-decoration: none;
    }
  </style>
  <!-- サイト全体改善 第2弾｜公開ページの共通の基準(見出し・押せる高さ・帯の色)。このページのスタイルの後に読む。 -->
  <link rel="stylesheet" href="machinau-pages.css">
</head>
<body class="machinau-page">

  <div class="page-header">
    <div class="brand-mini" data-i18n="column_list_brand">
      マチナウ読み物
    </div>
    <h1 data-i18n="column_list_heading">読み物を探す</h1>
  </div>

  <main>

    <div class="card">
      <form id="filterForm" class="filter-form">

        <!-- 読みもの一覧の整理(2026-10-07 代表決定)｜読みものは地域ではなく
             「いつの記事か(掲載年月＝publishedAt・初回公開日) × 何についての
             記事か(カテゴリー)」で探す。年月の選択肢は公開記事から自動生成する。 -->
        <div>
          <label for="filterMonthInput" data-i18n="column_list_month_label">掲載年月</label>
          <select id="filterMonthInput">
            <option value="" data-i18n="column_list_all">すべて</option>
            <!--MONTH_OPTIONS-->
          </select>
        </div>

        <div>
          <label for="filterCategoryInput" data-i18n="column_list_category_label">カテゴリー</label>
          <select id="filterCategoryInput">
            <option value="" data-i18n="column_list_all">すべて</option>
            <option value="街を知る">街を知る</option>
            <option value="街を歩く">街を歩く</option>
            <option value="食べる・飲む">食べる・飲む</option>
            <option value="見る・遊ぶ">見る・遊ぶ</option>
            <option value="地元のくらし">地元のくらし</option>
            <option value="旅のヒント">旅のヒント</option>
            <option value="ちょっと深掘り">ちょっと深掘り</option>
          </select>
        </div>

        <div class="filter-actions">
          <button type="button" id="resetButton" class="reset-button" data-i18n="column_list_reset">条件をリセット</button>
        </div>

      </form>
    </div>

    <!-- SEO改善 STEP 2｜サーバー(renderColumnList)が公開中の記事のカード(題名・記事へのリンク・公開日)を最初から入れる
         (JavaScript なしでも読める・検索エンジンが記事へのリンクをたどれる)。読み込み後は下のスクリプトが同じ一覧で描き直し、
         絞り込み・英語の表示を行う。サーバーで記事を読めなかった時は従来どおり「読み込んでいます…」から始まる。 -->
    <div id="articleList">
`;

const PAGE_AFTER_ARTICLE_CARDS =
  String.raw`
    </div>

    <p class="list-language-note" id="listLanguageNote" hidden data-i18n="column_list_language_note"></p>

    <a class="back-link" href="/" data-i18n="column_list_back">← マチナウTOPへ戻る</a>

  </main>

  <script src="translations.js"></script>
  <script>
    // サイト全体改善 第3弾｜TOP で選んだ言語(machinauLanguage)を引き継ぐ。値が無い・不正なら日本語。
    function readMachinauLanguage() {
      let stored = null;
      try {
        stored = localStorage.getItem("machinauLanguage");
      } catch (error) {
        stored = null;
      }
      return typeof stored === "string" && MACHINAU_SUPPORTED_LANGUAGES.includes(stored) ? stored : MACHINAU_DEFAULT_LANGUAGE;
    }

    // 固定の文言だけを訳す。記事の題名・紹介文は原文(日本語)のまま(一覧のために翻訳を新たに呼ばない)。
    // 記事を開くと、詳細ページの既存の英語の表示(?lang=en・保存済みの訳と原文の予備)に移る。
    const currentLanguage = readMachinauLanguage();
    function t(key) {
      return getMachinauTranslation(key, currentLanguage);
    }
    // カテゴリーの表示名(サーバーの COLUMN_CATEGORY_DISPLAY_LABELS と同じ訳)。値(絞り込みの条件)は日本語のまま。
    function categoryLabel(category) {
      const label = getMachinauTranslation("column_category_" + category, currentLanguage);
      return label !== "" ? label : category;
    }
    function applyColumnListLanguage() {
      if (currentLanguage === MACHINAU_DEFAULT_LANGUAGE) {
        return;
      }
      document.documentElement.lang = currentLanguage;
      document.title = t("column_list_doc_title");
      document.querySelectorAll("[data-i18n]").forEach(function(element) {
        element.textContent = t(element.getAttribute("data-i18n"));
      });
      Array.from(document.getElementById("filterCategoryInput").options).forEach(function(option) {
        if (option.value !== "") {
          option.textContent = categoryLabel(option.value);
        }
      });
    }
    function updateListLanguageNote() {
      document.getElementById("listLanguageNote").hidden =
        currentLanguage === MACHINAU_DEFAULT_LANGUAGE || loadedArticles.every(function(article) { return readArticleTranslation(article) !== null; });
    }
    applyColumnListLanguage();

    function escapeHtml(value) {
      return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
    }

    // 画像UX改善Phase2｜app.js/api/moderate-submission.jsと同じロジック。
    // このページはapp.jsを読み込まない単独ページのため、同じ小さな
    // 純関数をそのまま複製している(共通化のための新規スクリプト読み込みは
    // 今回の範囲では見送り、既存の構成を変えない)。
    function buildOptimizedImageUrl(url, options) {
      if (typeof url !== "string" || url === "") {
        return url;
      }
      const uploadMarker = "/image/upload/";
      const uploadIndex = url.indexOf(uploadMarker);
      if (!url.includes("res.cloudinary.com") || uploadIndex === -1) {
        return url;
      }
      const width = options && Number.isFinite(options.width) && options.width > 0
        ? Math.round(options.width) : null;
      const transformationParts = ["f_auto", "q_auto", "c_limit"];
      if (width) {
        transformationParts.push("w_" + width);
      }
      const insertPosition = uploadIndex + uploadMarker.length;
      return url.slice(0, insertPosition) + transformationParts.join(",") + "/" + url.slice(insertPosition);
    }

    const filterForm = document.getElementById("filterForm");
    const filterMonthInput = document.getElementById("filterMonthInput");
    const filterCategoryInput = document.getElementById("filterCategoryInput");
    const resetButton = document.getElementById("resetButton");
    const articleList = document.getElementById("articleList");

    // 公開中の読みもの(publishedAtの新しい順)。最初に1回だけ取得し、
    // 掲載年月・カテゴリーの絞り込みはこの配列に対して行う(条件を変えるたびに
    // 再取得しない)。
    let loadedArticles = [];

    // "2026-10" → "2026年10月"(英語は "October 2026")。
    function formatMonthLabel(monthKey) {
      const parts = String(monthKey).split("-");
      if (parts.length !== 2) {
        return monthKey;
      }
      if (currentLanguage === "en") {
        return new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, 1)).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
      }
      if (currentLanguage === "zh-TW") {
        return new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, 1)).toLocaleString("zh-TW", { month: "long", year: "numeric", timeZone: "UTC" });
      }
      return Number(parts[0]) + "年" + Number(parts[1]) + "月";
    }

    // 掲載年月の選択肢は、公開記事に実際に存在する年月だけを新しい順に並べる
    // (HTMLへ年月を書き足し続けない)。
    function populateMonthOptions(articles) {
      const monthKeys = Array.from(
        new Set(
          articles
            .map(function(article) { return typeof article.publishedMonth === "string" ? article.publishedMonth : ""; })
            .filter(function(monthKey) { return monthKey !== ""; })
        )
      ).sort().reverse();

      filterMonthInput.innerHTML =
        '<option value="">' + escapeHtml(t("column_list_all")) + '</option>' +
        monthKeys
          .map(function(monthKey) {
            return '<option value="' + escapeHtml(monthKey) + '">' + escapeHtml(formatMonthLabel(monthKey)) + '</option>';
          })
          .join("");
    }

    // 保存済みの訳(一覧の API が返すもの)があれば使う。無ければ原文(日本語)のまま。
    function readArticleTranslation(article) {
      if (currentLanguage === MACHINAU_DEFAULT_LANGUAGE || !article || !article.translations) {
        return null;
      }
      const translation = article.translations[currentLanguage];
      return translation && typeof translation.title === "string" && typeof translation.description === "string" ? translation : null;
    }

    function renderArticleCard(article) {
      const slug = typeof article.slug === "string" ? article.slug : "";
      const translation = readArticleTranslation(article);
      const originalLang = translation || currentLanguage === MACHINAU_DEFAULT_LANGUAGE ? "" : ' lang="ja"';

      if (slug === "") {
        return "";
      }

      return (
        '<a class="card article-card" href="column/' + encodeURIComponent(slug) + '.html' + (currentLanguage !== MACHINAU_DEFAULT_LANGUAGE ? "?lang=" + encodeURIComponent(currentLanguage) : "") + '">' +
          (article.imageUrl ? '<img class="article-card-image" src="' + escapeHtml(buildOptimizedImageUrl(article.imageUrl, { width: 600 })) + '" alt="" loading="lazy" onerror="this.remove()">' : "") +
          '<div class="article-card-body">' +
            (article.category ? '<span class="article-card-category">' + escapeHtml(categoryLabel(article.category)) + '</span>' : "") +
            '<p class="article-card-title"' + originalLang + '>' + escapeHtml(translation ? translation.title : article.title) + '</p>' +
            '<p class="article-card-description"' + originalLang + '>' + escapeHtml(translation ? translation.description : article.description) + '</p>' +
            (article.publishedDate ? '<p class="article-card-date">' + escapeHtml(article.publishedDate) + '</p>' : "") +
          '</div>' +
        '</a>'
      );
    }

    function renderFilteredArticles() {
      if (loadedArticles.length === 0 && articleList.querySelector("[data-ssr-article]")) {
        return;
      }
      const month = filterMonthInput.value;
      const category = filterCategoryInput.value;

      const filteredArticles = loadedArticles.filter(function(article) {
        return (
          (month === "" || article.publishedMonth === month) &&
          (category === "" || article.category === category)
        );
      });

      if (filteredArticles.length === 0) {
        articleList.innerHTML = '<div class="empty-state">' + escapeHtml(t("column_list_no_match")) + '</div>';
        return;
      }

      articleList.innerHTML = filteredArticles.map(renderArticleCard).join("");
    }

    async function loadArticles() {
      // SEO改善 STEP 2｜サーバーが入れた記事のカード(data-ssr-article)があれば、読み込み中の表示に置き換えない。
      const hasServerCards = !!articleList.querySelector("[data-ssr-article]");
      if (!hasServerCards) {
        articleList.innerHTML = '<div class="empty-state">' + escapeHtml(t("column_list_loading")) + '</div>';
      }

      const searchParams = new URLSearchParams({ mode: "publicListPublishedColumns" });

      try {
        const response = await fetch("/api/moderate-submission?" + searchParams.toString());
        const responseData = await response.json();

        if (!response.ok || !responseData || responseData.success !== true || !Array.isArray(responseData.articles)) {
          throw new Error("読み物一覧を取得できませんでした。");
        }

        loadedArticles = responseData.articles;
        updateListLanguageNote();
        populateMonthOptions(loadedArticles);
        renderFilteredArticles();
      } catch (error) {
        console.error("読み物一覧の取得に失敗しました：", error);
        // サーバーのカードがある時は、それを残す(題名・リンクは読める)。
        if (!hasServerCards) {
          articleList.innerHTML = '<div class="empty-state">' + escapeHtml(t("column_list_load_error")) + '</div>';
        }
      }
    }

    filterForm.addEventListener("submit", function(event) {
      event.preventDefault();
      renderFilteredArticles();
    });

    filterMonthInput.addEventListener("change", renderFilteredArticles);
    filterCategoryInput.addEventListener("change", renderFilteredArticles);

    resetButton.addEventListener("click", function() {
      filterMonthInput.value = "";
      filterCategoryInput.value = "";
      renderFilteredArticles();
    });

    loadArticles();
  </script>

</body>
</html>
`;

// structuredDataHtml：head に入れる構造化データ(無ければ空)。articleCardsHtml：#articleList の中身(エスケープ済み)。
export function buildColumnListPageHtml(
  structuredDataHtml,
  articleCardsHtml,
  monthOptionsHtml
) {
  return (
    PAGE_BEFORE_STRUCTURED_DATA +
    (structuredDataHtml || "") +
    PAGE_BEFORE_ARTICLE_CARDS.replace(
      "<!--MONTH_OPTIONS-->",
      monthOptionsHtml || ""
    ) +
    (articleCardsHtml || COLUMN_LIST_LOADING_HTML) +
    PAGE_AFTER_ARTICLE_CARDS
  );
}
