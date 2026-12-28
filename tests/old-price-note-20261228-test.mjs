// 全面調査プラン項目25｜旧料金注記の削除（2026-12-28追加）
// 100円契約は代表自身のテスト契約のみで、外部の店主との契約はない（代表明言）。
// run: node tests/old-price-note-20261228-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };

const shop = read("shop.html");
const terms = read("terms.html");
const tok = read("tokushoho.html");
const guide = read("shop-guide.html");

t("shop.htmlに旧料金注記がない", !shop.includes("それより前に成立した契約は、月額100円（税込）のままです") && !shop.includes("plan-billing-start"));
t("規約本文に旧料金注記がない", !terms.includes("2026年12月2日以前に成立した月額契約については、従前の料金"));
t("特商法本文に旧料金注記がない", !tok.includes("2026年12月2日以前に成立した月額契約は、月額100円"));
t("案内ページに旧料金注記がない", !guide.includes("月額100円（税込）のまま") && !guide.includes("2026年12月2日以前に成立"));
t("shop.htmlの料金表記不変", shop.includes("初月800円のみ（税込）、2か月目から月額300円（税込）"));
t("規約の料金表記不変", terms.includes("料金は、1つのお店・施設につき初月800円のみ（税込）、2か月目から月額300円（税込）"));
t("特商法の料金表記不変", tok.includes("1つのお店・施設につき初月800円のみ（税込）、2か月目から月額300円（税込）"));
t("今だけ投稿100円の表記は残る", shop.includes("1店舗100円（税込）") && terms.includes("1日に有効な閲覧が1件以上あった日ごとに100円（税込）") && tok.includes("1日に有効な閲覧（旅行者がその投稿の「続きを見る」を初めて押したこと）が1件以上あった日ごとに100円（税込）"));
t("無料掲載／無料オーナーカード／有料店舗カードの区別不変", shop.includes("運営の無料掲載と、店主自身が登録する無料オーナーカードや有料店舗カードは別のものです"));
t("表示順の約束不変", shop.includes("料金によってトップページでの表示順が上がることはありません"));
t("規約の改定履歴に削除を記録", terms.includes("第17条第1項から旧料金に関する記載を削除") && terms.includes("最終更新日：2026年12月28日"));
t("特商法の改定履歴に削除を記録", tok.includes("販売価格から旧料金に関する記載を削除") && tok.includes("最終更新日：2026年12月28日"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
