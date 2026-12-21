// 6回目外部レビュー指摘の再発防止テスト（2026-12-21 追加）
// 1. 英語イベント説明が単語・時刻の途中で切れて保存される
// 2. 「半径15km」表示と県内全域イベントのずれ
// 3. 現在地未取得でも「現在地のおすすめに戻る」が出る／
//    英語掲示板の日付・原文注記
// run: node tests/review-fix6-20261221-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

const api = read("api/moderate-submission.js");
const app = read("app.js");
const translations = read("translations.js");
const index = read("index.html");

// 1. 翻訳上限は言語別で、英語descriptionは日本語200より広い
t("翻訳上限が言語別に定義されている", api.includes("REGION_TODAY_INFO_TRANSLATED_FIELD_MAX_LENGTHS"));
const enDesc = api.match(/en:\s*\{[^}]*description:\s*(\d+)/s);
t("英語description上限が600", enDesc && enDesc[1] === "600", enDesc && enDesc[1]);
t("翻訳プロンプトに上限を伝えている", api.includes("LENGTH LIMITS") && api.includes("Never end a field in the middle"));
t("文末・単語の切れ目で切る安全弁がある", api.includes("function truncateTranslatedRegionTodayInfoText"));
t("翻訳組み立てが安全弁を使う", (api.match(/truncateTranslatedRegionTodayInfoText\(/g) || []).length >= 6);
t("旧キャッシュ無効化の版数が入っている", api.includes("region-today-info-translation-v3:"));

// 安全弁の実挙動（関数を抜き出して実行）
const fnSrc = api.match(/function truncateTranslatedRegionTodayInfoText\([\s\S]*?\n\}\n/)[0];
const truncate = new Function(fnSrc + "; return truncateTranslatedRegionTodayInfoText;")();
const longEn = "The bus departs Tedako-Uranishi Station at 19:30 and returns late at night after the show ends for everyone.";
const cut = truncate(longEn, 60);
t("時刻の途中で終わらない", !/\d{1,2}:$/.test(cut) && !cut.endsWith("19:"), cut);
t("単語の途中で終わらない", cut.endsWith("…") || /[.!?。]$/.test(cut), cut);
t("上限内はそのまま", truncate("Open from 9:00.", 600) === "Open from 9:00.");
const sentenceCut = truncate("First sentence here. Second sentence is much longer and keeps going on and on and on.", 40);
t("文末が後半にあれば文末で切る", truncate("This is a fairly long first sentence here. And more follows after it.", 50) === "This is a fairly long first sentence here.", sentenceCut);

// 2. 半径表示
t("半径表示にidがある", index.includes('id="todayFeedRadiusValue"'));
t("状態別ラベル更新がある", app.includes("function updateTodayFeedRadiusLabel") && app.includes("updateTodayFeedRadiusLabel();"));
for (const key of ["feed_radius_value_location", "feed_radius_value_region", "feed_radius_value_none"]) {
  t(`翻訳キー ${key} がある`, translations.includes(key + ":"));
}

// 3. 現在地ボタン・掲示板
t("戻るボタンは現在地取得済みが条件（2か所）",
  (app.match(/isMachinauLocationAcquired\(\)\s*\n?\s*\? ""/g) || []).length >= 2);
t("原文注記の翻訳キーがある", translations.includes("community_board_original_japanese:") && translations.includes("Original text in Japanese"));
t("投稿項目に原文注記を出す", app.includes("community-board-original-note"));
t("言語切替で掲示板一覧を描き直す", app.includes("communityBoardLastRender") && app.includes("renderCommunityBoardForCurrentArea(\n      lastRender.regionName"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
