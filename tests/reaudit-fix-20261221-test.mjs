import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function t(name, cond) { if (cond) { pass++; console.log("PASS", name); } else { fail++; console.log("FAIL", name); } }

const apply = read("shop-apply.html");
t("shop-apply free card", apply.includes("無料オーナーカード（無料）") && !apply.includes("お店を公開するには、クレジットカードの登録と店舗カードの契約が必要です"));
t("billing unit terms", read("terms.html").includes("1つのお店・施設につき1日100円が上限") && !read("terms.html").includes("1つの事業者につき1日100円"));
t("billing unit tokushoho", read("tokushoho.html").includes("1つのお店・施設につき1日100円が上限"));
for (const f of ["terms.html","tokushoho.html","privacy.html"]) {
  t("zh legal note " + f, read(f).includes("本頁正式文本為日文版"));
}
const tr = read("translations.js");
t("legal ja only zh", tr.includes("使用條款與隱私權政策僅提供日文版"));
t("fee en first month", tr.includes("the ¥300 monthly fee is not charged in the first month"));
t("fee zh first month", tr.includes("首月不收取每月 300 日圓的費用"));
t("language resolver", tr.includes("function resolveMachinauLanguage") && tr.includes("navigator.languages"));
t("old keys removed", !tr.includes("store_account_legal_correction") && !tr.includes("shop_permanent_ad_badge"));
t("app resolver", read("app.js").includes("resolveMachinauLanguage()"));
const board = read("board.html");
t("board switch+picker", board.includes("data-board-lang") && board.includes("boardAreaPicker") && board.includes("japan-place-names-i18n.js"));
t("column list resolver", read("api/_lib/column-list-page.js").includes("resolveMachinauLanguage"));
t("shop lang notice", read("shop.html").includes("shopLangNotice") && read("shop-guide.html").includes("shopLangNotice"));
const mod = read("api/moderate-submission.js");
t("sitemap shop", mod.includes("https://machinau.jp/shop.html"));
t("glossary zh", mod.includes("公車 (never 公交)") && mod.includes("Umikaji Terrace"));
t("mistranslation list", mod.includes("海風陽台") && mod.includes("Omya"));
t("heading h2", !mod.includes("'<h3 class=\"article-heading\">'"));
t("privacy past record", read("privacy.html").includes("過去に受け付けた無料投稿のお申し込みの記録"));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
