// 外部レビュー指摘①②の再発防止テスト（2026-12-21 追加）
// ① 空の「本日〜」帯が隠れている時は上余白も残さない
// ② 未選択時は案内文を小さくし「現在地を使う」を大きく、
//    「街を選ぶ」を小さめにし、「距離順・新しい順」を隠す
// run: node tests/today-hero-unselected-20261221-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };
const app = read("app.js"), index = read("index.html"), style = read("style.css"), tr = read("translations.js");

// ① 空帯の余白
t("帯が空なら隠れる", app.includes("ticker.hidden = true;") && style.includes(".today-ticker[hidden]"));
t("帯が隠れている時はmainの上余白を詰める", style.includes(".today-ticker[hidden] + main"));
t("帯が隠れている時はフィードの上marginを消す", style.includes("body:has(#todayTicker[hidden]) .today-feed-section"));

// ② 未選択時の表示
t("未選択の案内文が3言語ある",
  tr.includes('ja: "街がまだ選ばれていません"') &&
  tr.includes('en: "No town selected yet"') &&
  tr.includes('"zh-TW": "尚未選擇地區"'));
t("特大太字の旧案内文が残っていない", !tr.includes("現在地か街を選んでください"));
t("現在地を使う／街を選ぶが3言語ある",
  tr.includes('ja: "現在地を使う"') && tr.includes('en: "Use my location"') && tr.includes('"zh-TW": "使用目前位置"') &&
  tr.includes('ja: "街を選ぶ"') && tr.includes('en: "Pick a town"') && tr.includes('"zh-TW": "選擇地區"'));
t("初期表示が未選択状態", index.includes('class="today-hero-radius is-unselected" id="todayFeedRadius"'));
t("距離順の注記は初期状態で隠れている", index.includes('id="todayFeedOrderNote" data-i18n="feed_order_note" hidden'));
t("現在地ボタンは既存の現在地取得につながる",
  index.includes('class="today-hero-use-location" data-location-trigger data-i18n="feed_use_location"'));
t("街を選ぶボタンがある", index.includes('id="todayFeedPickTownButton"'));
t("街を選ぶは既存の地域選択を開く",
  app.includes('"todayFeedPickTownButton"') && app.includes('heroActionAreaButtonElement.click();'));
t("未選択判定は街選択・現在地取得の両方を見る",
  app.includes("!selectedShopRegion &&") && app.includes("!isMachinauLocationAcquired()"));
t("未選択クラスと注記・ボタンの表示を切り替える",
  app.includes('"is-unselected"') &&
  app.includes('getElementById("todayFeedOrderNote")') &&
  app.includes('"todayFeedUnselectedActions"'));
t("未選択時の案内文は小さい", style.includes(".today-hero-radius.is-unselected .today-hero-km") && style.includes("font-size: 15px;"));
t("現在地ボタンは大きく、街を選ぶは小さい",
  style.includes(".today-hero-use-location {") && style.includes("min-height: 52px;") &&
  style.includes(".today-hero-pick-town {") && style.includes("font-size: 13.5px;"));

// 版番号
t("資産の版番号が揃っている",
  index.includes('href="style.css?v=20261222a"') &&
  index.includes('src="translations.js?v=20261222a"') &&
  index.includes('src="app.js?v=20261222a"'));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
