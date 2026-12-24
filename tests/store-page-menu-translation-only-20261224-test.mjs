// 専用ページのメニュー翻訳（2026-12-24 代表承認）
// - 訳がある項目は訳だけを表示し、日本語原文を併記しない。
// - 訳が無い項目は日本語原文を表示する。
// - 訳の説明文が空で原文に説明がある時は、原文の説明だけ残す。
// run: node tests/store-page-menu-translation-only-20261224-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };

const page = read("api/_lib/store-page.js");

// 併記ブロックが残っていない
t("併記ブロック translationHtml が無い", !page.includes("translationHtml"));
t("併記用クラス tr-name / tr-desc が無い",
  !page.includes("tr-name") && !page.includes("tr-desc"));

// 表示名・表示説明を訳で置き換える
t("表示名を訳で置き換える",
  page.includes("displayName = readText(translated.name);"));
t("表示説明を訳で置き換える",
  page.includes("displayDescription = readText(translated.description);"));
t("訳の説明が空なら原文の説明を残す",
  page.includes('if (readText(translated.description) !== "")'));
t("品名は displayName を出す",
  page.includes('escapeStorePageHtml(displayName)'));
t("説明は displayDescription を出す",
  page.includes('escapeStorePageHtml(displayDescription)'));
t("写真の代替文も表示名を使う",
  page.includes("fillLabel(labels.menuPhotoAlt, { name: displayName"));

// 訳が無い項目は原文（初期値が原文）
t("表示名の初期値は原文",
  page.includes("let displayName = readText(item.name);"));
t("表示説明の初期値は原文",
  page.includes("let displayDescription = readText(item.description);"));

// 対応づけは原文ハッシュのまま（訳の取り違え防止）
t("対応づけは原文ハッシュ",
  page.includes("computeStoreMenuItemSourceHash(readText(item.name), readText(item.description))") &&
  page.includes("entry.sourceHash === itemHash"));

// メニュー描画ブロック内に原文を直接出す経路が無い
const menuAt = page.indexOf("const menuHtml = displayMenuItems.map");
const menuBlock = menuAt >= 0 ? page.slice(menuAt, menuAt + 6000) : "";
t("メニュー描画ブロックがある", menuAt >= 0);
t("原文の品名を直接出さない", !menuBlock.includes("escapeStorePageHtml(item.name)"));
t("原文の説明を直接出さない", !menuBlock.includes("escapeStorePageHtml(item.description)"));
// 言語属性：原文の時だけ lang="ja"、訳の時は付けない。ul 全体には付けない
t("品名・説明ごとに言語属性を付ける",
  page.includes('name\\"" + nameLangAttribute') &&
  page.includes('desc\\"" + descriptionLangAttribute'));
t("訳に置き換えたら言語属性を外す",
  page.includes('nameLangAttribute = "";') &&
  page.includes('descriptionLangAttribute = "";'));
t("ul 全体に lang=ja を付けない",
  page.includes('"<ul class=\\"menu\\">" + menuHtml'));

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
