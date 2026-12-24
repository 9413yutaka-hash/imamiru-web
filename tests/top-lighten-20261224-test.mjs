// 全点検No.17 トップ読み込み軽量化の再発防止テスト（2026-12-24 追加）
// ヒーロー写真の先読み(preload)がstyle.cssの指定とURL・境目で一致すること、
// 外部scriptが全てdeferで実行順が従来どおりであることを固定する。
// run: node tests/top-lighten-20261224-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };
const css = read("style.css"), index = read("index.html");

// CSS側のヒーローURL(スマホ/PC)を実ファイルから取り出す
const cssUrls = [...css.matchAll(/url\("(https:\/\/images\.pexels\.com[^"]+)"\)/g)].map(m => m[1]);
const mobileUrl = cssUrls.find(u => u.includes("w=960"));
const desktopUrl = cssUrls.find(u => u.includes("w=1920"));
t("CSSにスマホ/PC両方のヒーローURLがある", !!mobileUrl && !!desktopUrl);

// preloadのhref(&amp;を戻した形)がCSSのURLと完全一致し、
// mediaとhrefの対応(スマホ用mediaにスマホ用URL)も取り違えていない
const preloadTags = [...index.matchAll(/<link\s+rel="preload"[\s\S]*?>/g)].map(m => m[0]);
const preloadFor = (media) => {
  const tag = preloadTags.find(x => x.includes(`media="${media}"`));
  const href = tag && tag.match(/href="([^"]+)"/);
  return href ? href[1].replaceAll("&amp;", "&") : null;
};
t("スマホ用preloadがCSSのスマホURLと対応して一致",
  preloadFor("(max-width: 719px)") === mobileUrl);
t("PC用preloadがCSSのPC URLと対応して一致",
  preloadFor("(min-width: 720px)") === desktopUrl);

// 境目はCSSのメディアクエリ(max-width: 719px)と揃い、重ならない
t("preloadの境目が719px/720pxでCSSと一致",
  css.includes("@media (max-width: 719px)") &&
  index.includes('media="(max-width: 719px)"') &&
  index.includes('media="(min-width: 720px)"'));

// 先読みはstyle.cssより前に置き、CSS読み込みを待たず発見される
t("preloadがstyle.cssより前にある",
  index.indexOf('rel="preload"') > -1 &&
  index.indexOf('rel="preload"') < index.indexOf('href="style.css'));

// 写真とFirebase配信元への事前接続
t("pexels/gstaticへpreconnectしている",
  index.includes('<link rel="preconnect" href="https://images.pexels.com">') &&
  index.includes('<link rel="preconnect" href="https://www.gstatic.com">'));

// 外部scriptは全てdeferで、順序は従来どおり
const order = [
  "firebase-app-compat.js",
  "firebase-firestore-compat.js",
  "firebase-auth-compat.js",
  'src="firebase.js?',
  'src="translations.js?',
  'src="japan-municipalities.js?',
  'src="japan-place-names-i18n.js?',
  'src="saved-items.js?',
  'src="app.js?',
];
const positions = order.map(s => index.indexOf(s));
t("外部scriptの順序が従来どおり",
  positions.every(p => p > -1) &&
  positions.every((p, i) => i === 0 || p > positions[i - 1]));
t("外部script全てにdeferが付いている",
  order.every(s => {
    const at = index.indexOf(s);
    const tagEnd = index.indexOf(">", at);
    return index.slice(at, tagEnd).includes(" defer");
  }));

// asyncが併記されるとdeferより優先され順序保証が崩れるため禁止。
// 外部script(src付き)が増えたらこのテストのorderにも足すこと。
const externalScriptTags = [...index.matchAll(/<script[^>]*\ssrc="[^"]+"[^>]*>/g)].map(m => m[0]);
t("外部scriptは9件で全てdefer・asyncなし",
  externalScriptTags.length === order.length &&
  externalScriptTags.every(tag => /\sdefer[\s>]/.test(tag) && !/\sasync[\s>]/.test(tag)));

// 現在地ボタンの早押し記録script(head側)はそのまま残っている
t("現在地ボタンの早押し記録が残っている",
  index.includes("machinauPendingLocationRequest") &&
  index.includes("[data-location-trigger]"));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
