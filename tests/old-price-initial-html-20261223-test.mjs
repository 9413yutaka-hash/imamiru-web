// 初期HTMLの旧料金表記テスト（2026-12-23 追加、全点検リストNo.6）
// JS実行前・読み込み失敗時に旧料金「月額100円」が見えないこと。
// 2026-12-02以前契約の月額100円自体は請求側で維持され、ここでは見出し表記だけを検証する。
// run: node tests/old-price-initial-html-20261223-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };

const profile = read("store-profile.html");
const account = read("store-account.html");

// 表示される見出し（コメント内の旧表記は対象外）
t("P1 編集画面見出しが現行料金", profile.includes('<h2 data-i18n="store_custom_heading">店舗カード（初月800円のみ、2か月目から月額300円・税込）</h2>'));
t("P2 編集画面見出しに旧料金が無い", !profile.includes('data-i18n="store_custom_heading">店舗カード（月額100円'));
t("A1 アカウント請求見出しが辞書表記（料金なし）", account.includes('<h3 data-i18n="store_plan_pay_heading">店舗カードのご請求</h3>'));
t("A2 アカウント請求見出しに旧料金が無い", !account.includes('data-i18n="store_plan_pay_heading">店舗カード（月額100円'));
t("A3 引き継ぎ申込の現行料金表記が残る", account.includes("有料店舗カード（初月800円のみ、2か月目から月額税込300円・専用アドレスと今だけ投稿）"));

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
