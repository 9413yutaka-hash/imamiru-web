// 全点検No.19｜トップのhreflangと英・繁title/metaのテスト（2026-12-26追加）
// - hreflang（ja/en/zh-TW/x-default）が揃い、URLが言語切替の実URLと一致する
// - index.html head内の早期スクリプトの文言がtranslations.jsの正本と完全一致する
//   （ずれたら検索・SNSと画面で違うtitle/metaになる）
// - app.jsが言語切替時にtitle/meta/canonical/ogを付け替える配線がある
// - 日本語の静的title/metaは従来どおり（日本語表示を壊さない）
// run: node tests/top-hreflang-20261226-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

const indexHtml = read("index.html");
const appJs = read("app.js");

// 辞書の正本を読む
const src = read("translations.js") + "\n;globalThis.__T = MACHINAU_TRANSLATIONS;";
const ctx = { console };
ctx.window = ctx;
ctx.document = { documentElement: {} };
ctx.localStorage = { getItem: () => null, setItem: () => {} };
vm.createContext(ctx);
vm.runInContext(src, ctx);
const T = ctx.__T;

const LANGS = ["ja", "en", "zh-TW", "ko"];
for (const key of ["top_page_title", "top_meta_description"]) {
  t(`${key} が4言語ある`, !!T[key] && LANGS.every((l) => typeof T[key][l] === "string" && T[key][l].length > 0), T[key]);
}

// hreflang
const alternates = [...indexHtml.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)]
  .map((m) => [m[1], m[2]]);
const altMap = Object.fromEntries(alternates);
t("hreflang ja", altMap["ja"] === "https://machinau.jp/", alternates);
t("hreflang en", altMap["en"] === "https://machinau.jp/?lang=en", alternates);
t("hreflang zh-TW", altMap["zh-TW"] === "https://machinau.jp/?lang=zh-TW", alternates);
t("hreflang ko", altMap["ko"] === "https://machinau.jp/?lang=ko", alternates);
t("hreflang x-default", altMap["x-default"] === "https://machinau.jp/", alternates);
t("hreflangは5件だけ", alternates.length === 5, alternates);

// 日本語の静的title/metaは辞書のjaと一致（従来表示を変えない）
t("静的titleが辞書jaと一致", indexHtml.includes(T.top_page_title.ja));
t("静的descriptionが辞書jaと一致", indexHtml.includes(`content="${T.top_meta_description.ja}"`));
t("canonical初期値は日本語URL", /<link\s+rel="canonical"\s+href="https:\/\/machinau\.jp\/"\s*>/.test(indexHtml));

// og:locale
t("og:locale ja_JP", indexHtml.includes('<meta property="og:locale" content="ja_JP">'));
t("og:locale:alternate en_US", indexHtml.includes('<meta property="og:locale:alternate" content="en_US">'));
t("og:locale:alternate zh_TW", indexHtml.includes('<meta property="og:locale:alternate" content="zh_TW">'));
t("og:locale:alternate ko_KR", indexHtml.includes('<meta property="og:locale:alternate" content="ko_KR">'));

// head早期スクリプトの文言が辞書と完全一致（en/zh-TWのtitle/description）
for (const lang of ["en", "zh-TW", "ko"]) {
  t(`head早期スクリプト ${lang} titleが辞書と一致`, indexHtml.includes(`title: "${T.top_page_title[lang]}"`));
  t(`head早期スクリプト ${lang} descriptionが辞書と一致`, indexHtml.includes(`description: "${T.top_meta_description[lang]}"`));
}
t("head早期スクリプトはlang指定なしでは何もしない", indexHtml.includes('if (!language || language === "ja")'));
t("head早期スクリプトがcanonicalを付け替える", indexHtml.includes("canonical.setAttribute(\"href\", meta.url)"));

// 構造化データのinLanguageにzh-TWが入っている
t("JSON-LD inLanguageにzh-TWとko", indexHtml.includes('"inLanguage": ["ja", "en", "zh-TW", "ko"]'));

// app.js配線
t("app.jsにupdateTopPageMetaForLanguageがある", appJs.includes("function updateTopPageMetaForLanguage(language)"));
t("applyMachinauLanguageがmeta付け替えを呼ぶ", /function applyMachinauLanguage\(language\) \{\s+document\.documentElement\.lang = language;\s+updateTopPageMetaForLanguage\(language\);/.test(appJs));
t("app.jsが辞書のtop_page_titleを使う", appJs.includes('getMachinauTranslation("top_page_title", language)'));
t("app.jsが辞書のtop_meta_descriptionを使う", appJs.includes('getMachinauTranslation("top_meta_description", language)'));
for (const url of ["https://machinau.jp/", "https://machinau.jp/?lang=en", "https://machinau.jp/?lang=zh-TW", "https://machinau.jp/?lang=ko"]) {
  t(`app.js canonical候補 ${url}`, appJs.includes(`"${url}"`));
}

// 変更したスクリプトのキャッシュ版番号が上がっている
t("translations.js版番号20261226b", indexHtml.includes("translations.js?v=20261226b"));
t("app.js版番号20261226b", indexHtml.includes("app.js?v=20261226b"));

// canonical/og:urlは表示言語でなくURLの?lang=基準（管理部チェック指摘）
// ?lang=なしの「/」が保存言語で英表示になってもcanonicalはja版自身を指す
const metaFn = appJs.slice(appJs.indexOf("function updateTopPageMetaForLanguage"), appJs.indexOf("function applyMachinauLanguage"));
t("canonicalはURLのlang基準", metaFn.includes("const url = urlByLanguage[urlLanguage];") && metaFn.includes('new URLSearchParams(window.location.search).get("lang")'));
t("canonicalを表示言語で決めていない", !metaFn.includes("urlByLanguage[language]"));

// 約束文言を入れていない（順位保証・店名でGoogleに出る等）
const added = [T.top_page_title.en, T.top_meta_description.en, T.top_page_title["zh-TW"], T.top_meta_description["zh-TW"]].join(" ");
t("順位保証の文言なし", !/guarantee|rank|排名|保證/.test(added), added);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
