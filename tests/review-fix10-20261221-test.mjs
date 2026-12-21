// 10回目外部レビュー指摘の再発防止テスト（2026-12-21 追加）
// run: node tests/review-fix10-20261221-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };
const app = read("app.js"), api = read("api/moderate-submission.js");
const terms = read("terms.html"), tokushoho = read("tokushoho.html");

// ジャンル表示キャッシュ：復元・描画のたびに現在言語で再計算する
t("ジャンル再計算ヘルパーがある", app.includes("function recalculateShopCategoryTextForCurrentLanguage(shop)"));
t("キャッシュ復元経路(applyLoadedSubmissions)で再計算する",
  /function applyLoadedSubmissions[\s\S]*?shops\.forEach\(recalculateShopCategoryTextForCurrentLanguage\)/.test(app));
t("描画(renderShops)直前にも再計算する",
  /function renderShops\(\) \{\s*\/\/ 表示直前にも再計算[\s\S]*?recalculateShopCategoryTextForCurrentLanguage/.test(app));
t("言語切替でも同じヘルパーを使う",
  /function refreshShopCategoryTextForCurrentLanguage\(\) \{\s*shops\.forEach\(function \(shop\) \{\s*recalculateShopCategoryTextForCurrentLanguage\(shop\);/.test(app));

// お店カード地名・位置：見出しの地名を出さず、info-rowチップで変換表示
t("titleが市区町村名だけの時は見出しに出さない",
  app.includes('shop.badge.trim() !== (typeof shop.area === "string" ? shop.area.trim() : "")'));
t("運営掲載カードにも地名チップ(info-chip-area)がある",
  (app.match(/info-chip info-chip-area/g) || []).length >= 2);
t("地名チップは表示言語に変換する",
  app.includes("formatPlaceNameForCurrentLanguage(shop.area.trim())"));
t("住所の都道府県・市区町村部分も変換する",
  app.includes("addressPrefixMatch") && app.includes("convertedCity !== cityPart"));

// てだこライナー：翻訳でkindを引き継ぎ、表記を揃える
t("翻訳findingsがkindを引き継ぐ",
  api.includes('kind: originalFinding.kind === "notice" ? "notice" : "event"'));
t("kind無し旧訳キャッシュを無効化する版数v5", api.includes("region-today-info-translation-v5:"));
t("てだこライナーの表記指示がある", api.includes("Tedako Liner") && api.includes("never TeDaKo"));
t("TeDaKo表記を決定的に直す", api.includes('.replace(/TeDaKo/g, "Tedako")'));
t("胡屋の英語表記指示がある", api.includes("胡屋 = Goya"));

// 改定履歴文言
for (const [name, html] of [["規約", terms], ["特商法", tokushoho]]) {
  t(`${name}改定履歴が「案内していました」`, html.includes("1日100円と案内していました"));
  t(`${name}改定履歴が「12月21日までの分」`, html.includes("2026年12月21日までの分は、1事業者につき1日100円を超えて請求しません"));
  t(`${name}改定履歴に旧文言が残っていない`, !html.includes("案内してきました") && !html.includes("12月21日以前の分"));
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
