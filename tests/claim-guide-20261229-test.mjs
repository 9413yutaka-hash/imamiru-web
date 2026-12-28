// 引き継ぎ案内テスト（2026-12-29 追加）
// 外部レビュー指摘1：引き継ぎ案内に「心当たりのない引き継ぎの連絡先・解除できること」が無かった。
// 規約第15条（正当な権限のある場合に限り引き継ぎ可／運営は解除できる）の範囲内の文言を
// shop.html・shop-guide.html・引き継ぎ画面（store_claim_process_note、4言語）に入れたことの確認。
// 「他人に取られない仕組みがある」とは言わない（防止はなく、追跡と解除のみ）。
// run: node tests/claim-guide-20261229-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

const JA = "引き継ぎは、そのお店を管理する正当な権限のある方だけが行えます。心当たりのない引き継ぎや間違いにお気づきの場合は、";
const JA_TAIL = "運営で確認し、正当な権限のない引き継ぎは解除できます。";

for (const page of ["shop.html", "shop-guide.html"]) {
  const html = read(page);
  t(`C1 ${page} に正当な権限と心当たりのない引き継ぎの案内がある`, html.includes(JA));
  t(`C2 ${page} に解除できることが書かれている`, html.includes(JA_TAIL));
  t(`C3 ${page} の案内に問い合わせと公式LINEのリンクがある`,
    html.includes('<a href="contact.html">お問い合わせ</a>または<a href="https://lin.ee/zjtyOaQ"'));
}

const dict = read("translations.js");
const noteStart = dict.indexOf("store_claim_process_note:");
const note = dict.slice(noteStart, dict.indexOf("\n  },", noteStart));
t("C4 引き継ぎ画面の案内（ja）に連絡先と解除がある",
  note.includes(JA) && note.includes("お問い合わせページまたは公式LINE（https://lin.ee/zjtyOaQ）") && note.includes(JA_TAIL));
t("C5 引き継ぎ画面の案内（en）に連絡先と解除がある",
  note.includes("Only a person with proper authority") && note.includes("can be cancelled") && note.includes("https://lin.ee/zjtyOaQ"));
t("C6 引き継ぎ画面の案内（zh-TW）に連絡先と解除がある",
  note.includes("只有有正當權限") && note.includes("可以解除") && note.includes("https://lin.ee/zjtyOaQ"));
t("C7 引き継ぎ画面の案内（ko）に連絡先と解除がある",
  note.includes("정당한 권한이 있는 분만") && note.includes("해제할 수 있습니다") && note.includes("https://lin.ee/zjtyOaQ"));

for (const page of ["shop.html", "shop-guide.html"]) {
  const html = read(page);
  t(`C8 ${page} が「他人に取られない」と約束していない`,
    !html.includes("他人に取られ") && !html.includes("なりすましを防") && !html.includes("防止"));
}
t("C9 辞書が「他人に取られない」と約束していない", !note.includes("他人に取られ"));

const account = read("store-account.html");
t("C10 引き継ぎ画面が store_claim_process_note を表示する", account.includes('data-i18n="store_claim_process_note"'));
t("C11 translations.js の版番号が更新されている", account.includes("translations.js?v=20261229a"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
