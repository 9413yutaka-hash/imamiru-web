// 全面調査プラン項目26｜プライバシーのAI表現を現行運用に合わせる（2026-12-28追加）
// AIコンシェルジュ（提案・会話）は停止設定で止まっており、現行のAIは
// 翻訳・投稿内容の安全性確認・地域情報の生成のみ。
// run: node tests/privacy-ai-20261228-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };

const privacy = read("privacy.html");

t("行動提案の表現が残っていない", !privacy.includes("行動提案"));
t("周辺情報の表現が残っていない", !privacy.includes("周辺情報"));
t("利用目的に地域情報の生成がある", privacy.includes("AIにより地域の情報を生成して表示するため"));
t("利用目的に翻訳がある", privacy.includes("投稿・店舗情報等を翻訳して表示するため"));
t("利用目的に安全性確認が残る", privacy.includes("投稿内容の安全性を確認するため"));
t("委託先表が現行運用どおり", privacy.includes("投稿内容（テキスト・画像）の安全性確認、AIによる地域情報の生成、翻訳</th><td>OpenAI</td>"));
t("最終更新日が2026年12月28日", privacy.includes("最終更新日：2026年12月28日"));
t("改定履歴に2026年12月28日の明確化を記録", privacy.includes('data-revision="2026-12-28"') && privacy.includes("現行の運用である翻訳・投稿内容の安全性確認・地域情報の生成に合わせて明確化"));
t("正式文章は日本語版の案内不変", privacy.includes("本ページの正式な文章は日本語版とします"));
t("位置情報の約束不変", privacy.includes("マチナウ自身のデータベースへ、利用者個人の位置情報として保存することはありません"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
