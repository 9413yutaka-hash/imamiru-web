// 全画面チェック指摘の再発防止テスト（2026-12-21 追加）
// run: node tests/fullcheck-fix-20261221-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };
const tr = read("translations.js"), api = read("api/moderate-submission.js");
t("編集は契約中だけという旧文が無い", !tr.includes("店舗情報の保存・編集は、このお店の店舗カードの契約中だけできます"));
t("登録・引き継ぎができないという旧文が無い", !tr.includes("登録・引き継ぎができません"));
t("試験運用・請求されません文言が無い", !tr.includes("申し込んでも料金は請求されません"));
t("準備中文言が無い", !tr.includes("明日・週末は準備中です") && !tr.includes("店舗・施設からの投稿は現在準備中です"));
t("同意文は別々に請求", tr.includes("翌月2日に、それぞれ別々に請求") && !tr.includes("翌月まとめて請求"));
t("広告枠は広域エリアごと", read("ad-contact.html").includes("広告枠は広域エリアごとに最大3社") && !read("ad-contact.html").includes("広告枠は都道府県ごと"));
t("プライバシー括弧重複が無い", !read("privacy.html").includes("備考）（店舗・施設名"));
t("プライバシーに公式LINE記載", read("privacy.html").includes("公式LINEを通じて送っていただく情報"));
t("規約に無料カード終了・失効", read("terms.html").includes("非公開に戻して公開を終了できます") && read("terms.html").includes("日本国内の店舗・施設のみ"));
t("特商法に無料カード終了・失効", read("tokushoho.html").includes("無料オーナーカード：契約期間の定めはなく"));
for (const f of ["shop.html", "shop-guide.html", "shop-apply.html"])
  t(f + " 公開条件明記", read(f).includes("日本国内の店舗・施設のみ") && read(f).includes("重複掲載はできません"));
t("今だけ課金条件が正確", read("shop.html").includes("初めて押した日だけ") && read("shop.html").includes("店主ご本人の閲覧は数えません"));
t("失礼な英訳ガード", api.includes("lokals") && api.includes("放慢腳步"));
t("発送文言が丁寧", !tr.includes('ja: "発送できる"') && !read("api/_lib/store-page.js").includes('"発送できない"'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
