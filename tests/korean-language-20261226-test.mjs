// 全点検No.22｜韓国語追加（4言語化）のテスト（2026-12-26追加）
// - 辞書の全キーに ko があり、プレースホルダが ja と一致する
// - 対応言語・言語判定（?lang=ko / ブラウザ言語 ko）が ko を返す
// - 言語切替ボタン（トップ・掲示板・投稿・アカウント・編集）に한국어がある
// - 専用ページのラベル辞書に ko があり、en と同じキー構成
// - 店舗紹介・今だけカードの自動翻訳の対応言語に ko が入っている
// run: node tests/korean-language-20261226-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

function loadTranslations(search, languages) {
  const src = read("translations.js") +
    "\n;globalThis.__T = MACHINAU_TRANSLATIONS; globalThis.__S = MACHINAU_SUPPORTED_LANGUAGES; globalThis.__R = resolveMachinauLanguage;";
  const ctx = { console, URLSearchParams };
  ctx.window = { location: { search: search || "" } };
  ctx.document = { documentElement: {} };
  ctx.localStorage = { getItem: () => null, setItem: () => {} };
  ctx.navigator = { languages: languages || ["ja"], language: (languages || ["ja"])[0] };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return ctx;
}

const ctx = loadTranslations("");
const T = ctx.__T;
const keys = Object.keys(T);
t("辞書キーが2000件以上", keys.length > 2000, keys.length);
t("対応言語にko", ctx.__S.includes("ko"), ctx.__S);

const placeholders = (s) => [...String(s).matchAll(/\{[^}]+\}|%[sd]/g)].map((m) => m[0]).sort().join(",");
const missing = [], empty = [], placeholderMismatch = [];
for (const key of keys) {
  const entry = T[key];
  if (!entry || !("ko" in entry)) { missing.push(key); continue; }
  // store_account_agree_prefix は ja / zh-TW も空文字（リンク前の接頭辞）
  if (typeof entry.ko !== "string" || (entry.ko.trim() === "" && entry.ja.trim() !== "")) empty.push(key);
  if (placeholders(entry.ja) !== placeholders(entry.ko)) placeholderMismatch.push(key);
}
t("全キーにkoがある", missing.length === 0, missing.slice(0, 10));
t("koが空のキーが無い（jaも空の接頭辞を除く）", empty.length === 0, empty.slice(0, 10));
t("koのプレースホルダがjaと一致", placeholderMismatch.length === 0, placeholderMismatch.slice(0, 10));

// 既存3言語が残っている
const brokenExisting = keys.filter((k) => !["ja", "en", "zh-TW"].every((l) => typeof T[k][l] === "string"));
t("既存3言語が全キーに残っている", brokenExisting.length === 0, brokenExisting.slice(0, 10));

// 言語判定
t("?lang=ko で ko", loadTranslations("?lang=ko").__R() === "ko");
t("?lang=ko-KR で ko", loadTranslations("?lang=ko-KR").__R() === "ko");
t("ブラウザ言語 ko で ko", loadTranslations("", ["ko-KR", "en"]).__R() === "ko");
t("ブラウザ言語 ja で ja（従来どおり）", loadTranslations("", ["ja-JP"]).__R() === "ja");
t("ブラウザ言語 zh-TW で zh-TW（従来どおり）", loadTranslations("", ["zh-TW"]).__R() === "zh-TW");
t("ブラウザ言語 en で en（従来どおり）", loadTranslations("", ["en-US"]).__R() === "en");
t("?lang=fr は日本語へ落ちる（従来どおり）", loadTranslations("?lang=fr").__R() === "ja");

// 言語切替ボタン
t("トップに한국어ボタン", read("index.html").includes('data-language="ko"'));
t("掲示板に한국어ボタン", read("board.html").includes('data-board-lang="ko"'));
for (const page of ["post.html", "store-account.html", "store-profile.html"]) {
  t(`${page} に한국어ボタン`, read(page).includes('data-language="ko"'));
}

// 専用ページのラベル辞書（テキストとして読み、en と ko のキー構成を比べる）
const storePage = read("api/_lib/store-page.js");
const labelsStart = storePage.indexOf("export const STORE_PAGE_LABELS = ");
const labelsEnd = storePage.indexOf("\n};", labelsStart);
const labelsSrc = "globalThis.__L = " + storePage.slice(labelsStart + "export const STORE_PAGE_LABELS = ".length, labelsEnd) + "};";
const lctx = {};
vm.createContext(lctx);
vm.runInContext(labelsSrc, lctx);
const flatten = (o, p, out) => {
  for (const [k, v] of Object.entries(o)) {
    const key = p ? p + "." + k : k;
    if (v && typeof v === "object") flatten(v, key, out);
    else out[key] = v;
  }
  return out;
};
const enLabels = flatten(lctx.__L.en, "", {});
const koLabels = flatten(lctx.__L.ko || {}, "", {});
t("専用ページラベルにkoがある", Object.keys(koLabels).length > 400, Object.keys(koLabels).length);
t("専用ページラベル ko のキーが en と一致",
  JSON.stringify(Object.keys(koLabels).sort()) === JSON.stringify(Object.keys(enLabels).sort()));
const labelPlaceholderMismatch = Object.keys(enLabels).filter(
  (k) => placeholders(enLabels[k]) !== placeholders(koLabels[k] || "")
);
t("専用ページラベル ko のプレースホルダが en と一致", labelPlaceholderMismatch.length === 0, labelPlaceholderMismatch.slice(0, 10));
t("専用ページの言語判定にko", storePage.includes('if (tag.indexOf("ko") === 0) return "ko";'));
t("専用ページの言語ナビに한국어", storePage.includes('hreflang=\\"ko\\"'));
t("専用ページの翻訳読み込みにko", storePage.includes('includeDescriptionTranslations: ["en", "zh-TW", "ko"]'));

// 自動翻訳の対応言語
t("店舗紹介翻訳の対応言語にko（サーバー）", read("api/_lib/store-profile-translation.js").includes('["en", "zh-TW", "ko"]'));
t("今だけカード翻訳の対応言語にko（サーバー）", read("api/_lib/imadake.js").includes('["en", "zh-TW", "ko"]'));
t("翻訳プロンプトの言語名にKorean", read("api/_lib/store-profile-translation.js").includes('"Korean"') &&
  read("api/_lib/imadake-translation.js").includes('"Korean"'));
const appJs = read("app.js");
t("店舗紹介翻訳の対応言語にko（画面）", appJs.includes('["en", "zh-TW", "ko"]'));
t("トップmetaのko URLとlocale", appJs.includes("https://machinau.jp/?lang=ko") && appJs.includes('ko: "ko_KR"'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
