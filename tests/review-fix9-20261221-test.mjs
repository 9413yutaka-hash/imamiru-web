// 9回目外部レビュー指摘の再発防止テスト（2026-12-21 追加）
// run: node tests/review-fix9-20261221-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };
const terms = read("terms.html"), tokushoho = read("tokushoho.html");
const app = read("app.js"), api = read("api/moderate-submission.js");
for (const [name, html] of [["規約", terms], ["特商法", tokushoho]]) {
  t(`${name}改定履歴に請求開始時からの案内がある`, html.includes("請求開始時から1つのお店・施設につき1日100円と案内してきました"));
  t(`${name}改定履歴に12月21日以前の上限約束がある`, html.includes("2026年12月21日以前の分は、1事業者につき1日100円を超えて請求しません"));
  t(`${name}改定履歴に「料金の変更はありません」が残っていない`, !html.includes("料金の変更はありません"));
}
const cancelIdx = tokushoho.indexOf("店舗カードの月額契約は、店舗アカウントの画面からいつでも解約できます");
const freeIdx = tokushoho.indexOf("無料オーナーカード：契約期間の定めはなく");
t("特商法の解約段落に主語がある", cancelIdx >= 0);
t("特商法は解約段落の後に無料カード段落が来る", cancelIdx >= 0 && freeIdx > cancelIdx);
for (const f of ["shop.html", "shop-guide.html"]) {
  t(`${f}が?lang=jaを受け付ける`, read(f).includes('p==="ja"||p==="en"||p==="zh-TW"'));
}
t("住所が市区町村名だけなら地名変換する", /getShopAddressHtml[\s\S]*?formatPlaceNameForCurrentLanguage\(trimmedAddress\)/.test(app));
t("イベント名の公式名称保持指示がある", api.includes("never replace an official name"));
t("イベント翻訳キャッシュ版数がv4", api.includes("region-today-info-translation-v4:"));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
