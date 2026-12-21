// 街の掲示板 地域解決の言語固定テスト（2026-12-21 追加）
// 外部レビュー指摘の再発防止：
// Google Maps JSにlanguage指定が無いと、英語ブラウザではGeocoderの住所要素が
// 「Okinawa」「Onna」のように返り、日本語名（沖縄県・恩納村）との完全一致で
// 地域解決する掲示板が「読み込めませんでした」になる。
// 地域名を使う画面のMaps読み込みURLは language=ja&region=JP 固定であること。
// run: node tests/board-geocoder-language-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

// 地域名（都道府県・市区町村）をGeocoder結果から取り出して使う画面
const PAGES = ["app.js", "community-board-post.html", "town-now-post.html"];

for (const page of PAGES) {
  const src = read(page);
  const urls = [...src.matchAll(/https:\/\/maps\.googleapis\.com\/maps\/api\/js\?[^"'\s]+/g)].map((m) => m[0]);
  t(`${page} Maps読み込みURLがある`, urls.length >= 1, urls.length);
  const bad = urls.filter((u) => !u.includes("language=ja") || !u.includes("region=JP"));
  t(`${page} 全URLに language=ja&region=JP がある`, bad.length === 0, bad.map((u) => u.replace(/key=[^&]+/, "key=REDACTED")));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
