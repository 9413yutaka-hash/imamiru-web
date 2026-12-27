// 全面調査プラン項目18｜特商法の決済記載（2026-12-28追加）
// run: node tests/tokushoho-payment-20261228-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };

const tok = read("tokushoho.html");
t("ハンドメイド・工房限定と試験導入", tok.includes("有料店舗カードを契約中のハンドメイド・工房カテゴリの事業者のみです（マチナウ内決済は試験導入中です）"));
t("販売者は店主・運営は販売者でない", tok.includes("運営は集客と決済の場を提供する者で、販売者ではありません"));
t("運営取り分1%", tok.includes("運営取り分として取引額（商品価格と送料の合計）の1%（円未満切り捨て）を負担します"));
t("商品代金の支払時期", tok.includes("商品の購入代金（商品価格と送料の合計）は、購入時にクレジットカードで決済されます"));
t("返品・返金の主体", tok.includes("返品・返金は、事業者が表示した返品条件に従い、事業者の判断と負担で行います"));
t("最終更新日と改定履歴", tok.includes("最終更新日：2026年12月28日") && tok.includes('data-revision="2026-12-28"'));
t("料金表記不変", tok.includes("初月800円のみ（税込）、2か月目から月額300円（税込）"));
t("無料オーナーカードと今だけの区別不変", tok.includes("専用アドレスと今だけ投稿は利用できません") && tok.includes("今だけ投稿：有料店舗カード（店舗カードの月額契約）の機能であり、無料オーナーカードでは利用できません"));
t("韓国語注意書き不変", tok.includes("이 페이지의 공식 문서는 일본어판입니다"));

const terms = read("terms.html");
t("規約第19条の2と一致（限定・試験導入）", terms.includes("有料店舗カードを契約中のハンドメイド・工房カテゴリの事業者が、商品を販売できる場合があります（試験導入中です）"));
t("規約第19条の2と一致（取り分1%）", terms.includes("運営取り分として取引額（商品価格と送料の合計）の1%（円未満切り捨て）を負担します"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
