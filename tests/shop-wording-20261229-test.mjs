// shop.html 代行招き文言テスト（2026-12-29 追加）
// 全面再調査で見つかった問題：shop.html の「お店の情報の変更や、写真などの素材の送付、
// ご相談は、公式LINEでも受け付けています」が、2026-12-21代表決定
// 「店主ページの直しは運営ではやらない」と食い違い、運営の代行編集を招いていた。
// 店主自身が編集する形に合わせ、公式LINEは相談先としてだけ残す。
// run: node tests/shop-wording-20261229-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

const html = read("shop.html");

// 代行を招く旧文言が消えている
t("S1 旧文言「素材の送付」が無い", !html.includes("素材の送付"));
t("S2 旧文言「でも受け付けています」が無い", !html.includes("でも受け付けています"));

// 店主自身が編集する形になっている
t("S3 ご自身で編集できることが書かれている",
  html.includes("お店の情報の変更や写真の追加は、ログイン後の店舗管理画面から、ご自身でいつでも行えます。"));

// 公式LINEは相談先として残り、代行の約束になっていない
t("S4 公式LINEは相談先として残っている",
  html.includes('操作や登録でお困りのときは、<a href="https://lin.ee/zjtyOaQ" target="_blank" rel="noopener">公式LINE</a>でご相談ください。'));
t("S5 運営が代わりに編集すると約束していない",
  !html.includes("運営が代わり") && !html.includes("代行します") && !html.includes("送ってください"));

// 料金・区別・表示順の公約は不変
t("S6 料金表記が不変",
  html.includes("初月800円のみ（税込）、2か月目から月額300円（税込）"));
t("S7 無料掲載／無料オーナーカード／有料店舗カードの区別が不変",
  html.includes("運営の無料掲載と、店主自身が登録する無料オーナーカードや有料店舗カードは別のものです。"));
t("S8 表示順の公約が不変",
  html.includes("料金によってトップページでの表示順が上がることはありません"));

// 引き継ぎ案内（PR #233）は不変
t("S9 引き継ぎ案内が不変",
  html.includes("心当たりのない引き継ぎや間違いにお気づきの場合は、") &&
  html.includes("運営で確認し、正当な権限のない引き継ぎは解除できます。"));

// 運営無料掲載の修正・停止の連絡先は残す（運営掲載分は運営の責任範囲）
t("S10 掲載内容の修正・停止の連絡先が残っている",
  html.includes("掲載内容の修正や掲載の停止をご希望の場合は、"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
