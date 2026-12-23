// 全点検No.11 広告の約束を実態に合わせる（2026-12-23 追加）
// 広告枠の実装はトップページ（index.html）の1枠だけで、他ページへの配信も
// スライド（ローテーション）表示も無い（全リポジトリ横断で確認、U6）。
// 募集文言が「全ページにスライド」と約束しないことを固定する。
// run: node tests/ad-slot-wording-20261223-test.mjs
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };

const index = read("index.html");
const app = read("app.js");
const dict = read("translations.js");

// 旧約束（全ページ・スライド／ローテーション）が表示文言に残っていない
for (const [name, src] of [["index.html", index], ["app.js", app], ["translations.js", dict]]) {
  t(`${name}に「全ページにスライド」が無い`, !src.includes("全ページにスライド"));
  t(`${name}に英語の全ページ約束が無い`, !src.includes("every Machinau page"));
  t(`${name}に繁體中文の全ページ約束が無い`, !src.includes("所有頁面輪播"));
}

// 新文言は実態（トップページの1枠）どおりで、初期表示と辞書の日本語が一致する
const ja = "この広告枠は、沖縄県のマチナウのトップページに出ます。";
t("index.html初期表示が新文言", index.includes(`data-i18n="ad_slot_recruit_text_audience">${ja}</p>`));
t("辞書の日本語が新文言", dict.includes(`ja: "${ja}"`));
t("辞書の英語が新文言", dict.includes("en: \"This ad slot appears on Machinau's top page for Okinawa.\""));
t("辞書の繁體中文が新文言", dict.includes("\"zh-TW\": \"這個廣告版位會顯示在沖繩縣的 Machinau 首頁。\""));

// エリア差し替え（app.js）も同じ実態文言で、エリア名が落ちていない
t("app.js日本語の差し替え文言", app.includes('"この広告枠は、" + areaName + "のマチナウのトップページに出ます。"'));
t("app.js英語の差し替え文言", app.includes("\"This ad slot appears on Machinau's top page for \" + displayAreaName"));
t("app.js繁體中文の差し替え文言", app.includes('"這個廣告版位會顯示在" + displayAreaName + "的 Machinau 首頁。"'));

// 広告枠のマークアップはトップページだけにある（U6横断確認の固定）
const pagesWithSlot = readdirSync(ROOT)
  .filter((f) => f.endsWith(".html"))
  .filter((f) => read(f).includes('id="adSlotSection"'));
t("広告枠はindex.htmlだけにある", pagesWithSlot.length === 1 && pagesWithSlot[0] === "index.html");

// 料金・期間は未決定のため募集文言に金額を書かない
const slotBlock = index.slice(index.indexOf('id="adSlotSection"'), index.indexOf('id="adSlotSection"') + 1200);
t("広告枠に料金表示が無い", !/円|¥|\$/.test(slotBlock));

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
