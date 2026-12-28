// 全面調査プラン項目19・20｜トップ表示待ち（2026-12-28追加）
// - 掲載データが届いた時点で街の発見（下部）の「用意しています…」が消えるよう、
//   読込完了フラグを renderShops() より先に立てる
// - 取得失敗時もフラグを立てて下部を描き直し、待ち表示を残さない
// run: node tests/top-loading-20261228-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const app = readFileSync(join(ROOT, "app.js"), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

// applyLoadedSubmissions 本体だけを切り出す
const applyStart = app.indexOf("function applyLoadedSubmissions(");
const applyEnd = app.indexOf("async function loadApprovedSubmissions()");
t("applyLoadedSubmissions が存在する", applyStart >= 0 && applyEnd > applyStart);
const applyBody = app.slice(applyStart, applyEnd);

const markAt = applyBody.indexOf("markShopsLoadedForMachinauSuggestion();");
const renderAt = applyBody.indexOf("renderShops();");
t("読込完了フラグが renderShops() より先", markAt >= 0 && renderAt >= 0 && markAt < renderAt,
  { markAt, renderAt });
t("applyLoadedSubmissions 内のフラグ設定は1回だけ",
  applyBody.split("markShopsLoadedForMachinauSuggestion();").length - 1 === 1);
t("shops への反映はフラグより先（空のまま完了にしない）",
  applyBody.indexOf("shops =") >= 0 && applyBody.indexOf("shops =") < markAt);

// loadApprovedSubmissions の catch 本体だけを切り出す
const catchStart = app.indexOf("掲載情報の読み込みに失敗しました。");
t("取得失敗時の catch が存在する", catchStart >= 0);
const catchBody = app.slice(catchStart, catchStart + 1200);
const errorAt = catchBody.indexOf("renderLoadError(");
const catchMarkAt = catchBody.indexOf("markShopsLoadedForMachinauSuggestion();");
const catchRenderAt = catchBody.indexOf("renderStreetDiscoverySection();");
t("失敗時も読込完了フラグを立てる", catchMarkAt > errorAt && errorAt >= 0,
  { errorAt, catchMarkAt });
t("失敗時は街の発見（下部）を描き直す", catchRenderAt > catchMarkAt,
  { catchMarkAt, catchRenderAt });

// 待ち表示の条件と、消えた後の空の案内は従来どおり
t("下部の待ち表示条件は不変",
  app.includes("nearbyStreetItems.length === 0 && !isShopsLoadedForMachinauSuggestion"));
t("待ち表示の文言キーは不変", app.includes('getMachinauTranslation("feed_day_loading", currentLanguage)'));
t("0件時の空の案内は不変",
  app.includes('"street_discovery_empty_region"') && app.includes('"street_discovery_empty"'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
