// 13回目外部レビュー指摘（街の発見の原文注記・保存箱の分離）の再発防止テスト（2026-12-21 追加）
// run: node tests/review-fix13-20261221-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };
const app = read("app.js"), index = read("index.html"), style = read("style.css"), tr = read("translations.js");

// 1. 街の発見に原文注記（日本語以外）
t("注記文言が3言語ある", tr.includes('en: "Original text in Japanese"') && tr.includes('"zh-TW": "以日文原文顯示"'));
t("街の発見セクションで日本語以外に注記を出す",
  app.includes('class="street-discovery-original-note" data-i18n="community_board_original_japanese"') &&
  app.includes('currentLanguage !== "ja"'));
t("注記は題名の前に出る",
  app.indexOf("originalNoteHtml +") < app.indexOf('\'<h3 class="street-discovery-title">\''));
t("注記の見た目がある", index.includes(".street-discovery-original-note {"));
t("今日のフィードの街の発見にも注記フラグが付く",
  app.includes('isOriginalJapanese: language !== "ja",'));
t("フィードカードで注記を出す",
  app.includes('class="feed-original-note" data-i18n="community_board_original_japanese"') &&
  app.includes("item.isOriginalJapanese === true"));
t("フィード注記の見た目がある", style.includes(".feed-card-body .feed-original-note {"));

// 2. 保存箱をジャンルと分ける
t("保存箱ボタンに専用クラスが付く", index.includes('class="category-button category-button-saved"'));
t("保存箱の動作は従来どおり", index.includes(`onclick="selectCategory('お気に入り', this)"`));
t("保存箱の印はしおり", index.includes('<path d="M7 3.8h10a1 1 0 0 1 1 1V20l-6-3.8L6 20V4.8a1 1 0 0 1 1-1z"/></svg> <span data-i18n="category_favorite">'));
const separators = (index.match(/class="category-separator"/g) || []).length;
t("区切り線が保存箱の両側にある", separators === 2);
const savedAt = index.indexOf("category-button-saved");
t("区切り線が保存箱の前後にある",
  index.indexOf('class="category-separator"') < savedAt &&
  index.lastIndexOf('class="category-separator"') > savedAt);
t("区切り線が太く濃い", style.includes("width: 2px;") && style.includes("background: #9db8cc;"));
t("保存箱は紺の枠・角の小さい四角",
  style.includes(".category-button.category-button-saved {") &&
  style.includes("border: 2px solid var(--navy, #0b3556);") &&
  style.includes("border-radius: 12px;"));
t("保存箱の選択中は紺地", style.includes(".category-button.category-button-saved.active {"));

// 3. 版番号（古い画面対策）
t("app.js の版番号が新しい", index.includes('src="app.js?v=20261221v"'));
t("translations.js の版番号が揃っている", index.includes('src="translations.js?v=20261221v"'));
t("style.css の版番号が新しい", index.includes('href="style.css?v=20261221w"'));
t("imadake-list の style.css にも版番号", read("imadake-list.html").includes('href="style.css?v=20261221w"'));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
