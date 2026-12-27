// 全面調査プラン項目17・23｜規約の旧表現と申請表現の言い換え（2026-12-28追加）
// run: node tests/terms-wording-20261228-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };

const terms = read("terms.html");
t("第14条第3項 有料店舗カードの機能と明記", terms.includes("今だけ投稿は有料店舗カードの機能であり（第16条）、カードを登録しただけでは利用できません"));
t("第14条第3項 旧表現なし", !terms.includes("今だけ投稿の利用にもカードの登録が必要です"));
t("第15条第5項 無料・有料の契約成立を明記", terms.includes("無料オーナーカードで引き継ぐ場合、第17条の店舗カードの月額契約は成立しません。有料店舗カードを選んで明示的に同意した場合は、その時点で第17条の月額契約が成立します"));
t("最終更新日と改定履歴", terms.includes("最終更新日：2026年12月28日") && terms.includes('data-revision="2026-12-28"'));
t("料金表記不変", terms.includes("初月800円のみ（税込）、2か月目から月額300円（税込）"));

const tr = read("translations.js");
for (const s of ["確認コード","Verification code","確認代碼","확인 코드","引き継ぎの状況","Takeover status","接手狀況","인수 상황","引き継ぎを取り下げる","このお店の引き継ぎは、すでに運営確認中です。"]) {
  t(`辞書に「${s}」`, tr.includes(s));
}
t("辞書に店主向け申請表現なし", !/(オーナー申請|申請コード|申請を取り下げ|この申請|確認中の申請|店主申請|申請代碼|오너 신청|신청 코드|owner request|Request code)/.test(tr));

const acct = read("store-account.html");
t("アカウント画面の初期表示も言い換え済み", acct.includes('data-i18n="store_claim_code_title">確認コード') && acct.includes('data-i18n="store_claim_mine_heading">引き継ぎの状況'));
t("アカウント画面に旧初期表示なし", !acct.includes(">オーナー申請") && !acct.includes(">申請コード<") && !acct.includes(">あなたのオーナー申請<"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
