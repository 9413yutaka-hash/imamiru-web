// 日付カード見本反映の再発防止テスト（2026-12-24 追加）
// 日付は写真の上の小さいチップ、写真は投稿からランダム、
// 投稿写真が無い時は今の海の写真、現在地ボタンは一番大きく、流れは不変。
// run: node tests/top-date-card-20261224-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };
const app = read("app.js"), index = read("index.html"), style = read("style.css");

// 構造: 写真面の中に日付チップと見出し、表示範囲はその下
t("写真面がある", index.includes('class="today-hero-photo" id="todayHeroPhoto"'));
t("日付と見出しが写真面の中にある",
  index.indexOf('id="todayHeroPhoto"') < index.indexOf('id="todayFeedDate"') &&
  index.indexOf('id="todayFeedDate"') < index.indexOf('id="todayFeedHeading"') &&
  index.indexOf('id="todayFeedHeading"') < index.indexOf('id="todayFeedRadius"'));
t("流れは表示範囲→現在地→街を選ぶのまま",
  index.indexOf('id="todayFeedRadius"') < index.indexOf("today-hero-use-location") &&
  index.indexOf("today-hero-use-location") < index.indexOf('id="todayFeedPickTownButton"'));

// 日付チップは小さい
t("日付は小さいチップ表示",
  style.includes(".today-hero-photo .today-hero-date {") &&
  style.includes("border-radius: 999px;") &&
  style.includes(".today-hero-photo .today-hero-md {") &&
  style.includes("font-size: 15px;"));

// 写真: 既定は今の海の写真（ヒーローと同じURL）
t("投稿が無い時の既定は海の写真",
  style.includes(".today-hero-photo {") &&
  style.includes("4870659/pexels-photo-4870659.jpeg?auto=compress&cs=tinysrgb&w=960&h=540&fit=crop"));

// 写真: 投稿からランダム、候補なしで既定へ戻す
t("投稿写真からランダムに選ぶ",
  app.includes("function updateTodayHeroPhoto(items)") &&
  app.includes('item.type === "imadake" || item.type === "discovery"') &&
  app.includes("Math.floor(Math.random() * candidates.length)"));
t("候補が無ければ既定の海の写真へ戻す",
  app.includes("if (candidates.length === 0)") &&
  app.includes('photoElement.removeAttribute("data-photo-url");') &&
  app.includes('photoElement.style.backgroundImage = "";'));
t("読み込めた写真だけ差し替え、失敗したら選び直す",
  app.includes("preload.onload") && app.includes("preload.onerror") &&
  app.includes("todayHeroPhotoFailedUrls[chosenUrl] = true;"));
t("フィード描画で写真を更新する", app.includes("updateTodayHeroPhoto(allItems);"));

// 現在地ボタンは一番大きく、街を選ぶは小さい
t("現在地ボタンが大きく街を選ぶが小さい",
  style.includes("min-height: 60px;") &&
  style.includes("font-size: 19px;") &&
  style.includes("body:has(#todayFeedSection) .today-hero-pick-town {") &&
  style.includes("font-size: 15px;"));

// 資産の版番号
t("style/appの版番号が揃っている",
  index.includes('href="style.css?v=20261224c"') &&
  index.includes('src="app.js?v=20261224c"'));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
