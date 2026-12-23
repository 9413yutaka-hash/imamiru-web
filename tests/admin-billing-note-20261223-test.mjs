// 全点検No.7 管理画面の請求説明（2026-12-23 追加）
// admin.html が「見るだけで、操作はしません」と案内していたが、
// admin-billing.html には締め・請求実行ボタンがあるため、実態に合わせた確認。
// run: node tests/admin-billing-note-20261223-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(ROOT, "admin.html"), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };

t("請求画面へのリンクがある", html.includes('href="admin-billing.html"'));
t("見出しが締め・請求実行を含む", html.includes("請求の確認・締め・請求実行"));
t("説明が締め・請求の実行を明記している",
  html.includes("請求の確認と、店舗カード月額の締め・請求の実行を行う画面です（本番では実際の請求になります）"));
t("旧説明「見るだけで、操作はしません」が残っていない",
  !html.includes("見るだけで、操作はしません"));
t("旧見出し「今だけ投稿の請求確認」が残っていない",
  !html.includes("今だけ投稿の請求確認"));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
