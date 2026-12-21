// 8回目外部レビュー指摘の再発防止テスト（2026-12-21 追加）
// 1. 見出し以外のカード地名表示が日本語のまま
// 2. 中国語読み物で否定が落ちて意味が逆になる
// 3. 中国語イベント名に「井戶信仰」が残る
// run: node tests/review-fix8-20261221-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

const api = read("api/moderate-submission.js");
const app = read("app.js");

// 1. カード地名表示
t("お店カード地名チップを変換する", app.includes("formatPlaceNameForCurrentLanguage(shop.locationCity, shop.locationPrefecture)"));
t("お店カード地名の生表示が残っていない", !app.includes("escapeHtml(shop.locationCity)"));
t("今日の街フィードカード地名を変換する", app.includes("escapeHtml(formatPlaceNameForCurrentLanguage(item.area))"));
t("地域おすすめカード地名を変換する", app.includes("escapeHtml(formatPlaceNameForCurrentLanguage(article.regionName))"));
t("スレッド注記の地名を変換する", /setTownNowThreadsAreaNote[\s\S]*?formatPlaceNameForCurrentLanguage\(\s*regionName\s*\)/.test(app));
t("スレッド注記が言語切替で描き直される", app.includes("lastTownNowThreadsAreaNoteRegionName"));
t("街の発見カードの場所を変換する", /placeParts\.push\(\s*formatPlaceNameForCurrentLanguage\(\s*shop\.address/.test(app));

// 2. 中国語誤訳（否定落ち）
t("既知誤訳に搭車遊覽觀光景點が入っている", api.includes("搭車遊覽觀光景點"));
t("否定保持ルールが読み物プロンプト2か所にある", (api.match(/Preserve every negation exactly/g) || []).length >= 2);
t("zh用語集に車なし=不開車がある", (api.match(/車なし = 不開車/g) || []).length >= 2);
t("生成直後にsummary誤訳チェックがある", /translatedDescription === "" \|\|\s*hasKnownColumnTranslationMistranslation/.test(api));
t("生成直後に本文誤訳チェックがある", api.includes("読み物本文の翻訳に既知の誤訳が含まれていました"));

// 3. イベント翻訳
t("イベント翻訳キャッシュ版数がv5", api.includes("region-today-info-translation-v5:"));
t("イベント用語集に井戸=水井がある", /buildRegionTodayInfoTranslationPrompt[\s\S]*?井戸 = 水井/.test(api));
t("イベント用語集に宿泊=住宿がある", /buildRegionTodayInfoTranslationPrompt[\s\S]*?宿泊 = 住宿/.test(api));
t("井戶信仰の決定的置換がある", api.includes('.replace(/井戶信仰/g, "水井信仰")'));
t("イベントにも否定保持ルールがある", (api.match(/Preserve every negation exactly/g) || []).length >= 3);

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
