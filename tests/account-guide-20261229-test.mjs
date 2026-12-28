// 全面調査プラン項目27（指摘11）アカウント作成画面の案内重複（2026-12-29）
// 作成前画面（signupView）の「次にすること：届いた確認メールのリンクを開き…」
// （store_signup_next_note）段落だけを外す。他の案内3件と、作成後・メール未確認
// 画面の「次にすること」（store_account_verify_next_note）は残す。
// 登録の流れ・カード登録そのものは変えない。
// run: node tests/account-guide-20261229-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 300) : ""}`); };

const account = read("store-account.html");
const signupStart = account.indexOf('id="signupView"');
const signupEnd = account.indexOf('id="signupForm"', signupStart);
t("signupView が見つかる", signupStart >= 0 && signupEnd > signupStart);
const signupHead = account.slice(signupStart, signupEnd);

t("作成前に料金なし・確認メールの案内が残る", signupHead.includes('data-i18n="store_signup_free_note"'));
t("作成前に手順の案内が残る", signupHead.includes('data-i18n="store_signup_steps"'));
t("作成前にカード登録の理由が残る", signupHead.includes('data-i18n="store_signup_card_note"'));
t("作成前に「次にすること」案内が無い", !signupHead.includes("store_signup_next_note"));
t("作成前案内は3件だけ", (signupHead.match(/class="note"/g) || []).length === 3, (signupHead.match(/class="note"/g) || []).length);
t("画面全体にも next_note 配線が無い", !account.includes('data-i18n="store_signup_next_note"'));
t("作成後・メール未確認画面の案内は残る", account.includes('data-i18n="store_account_verify_next_note"'));
t("登録フォームは残っている", account.includes('id="signupForm"') && account.includes('id="signupEmail"') && account.includes('id="signupPassword"'));

const ctx = { console };
ctx.window = ctx;
ctx.document = { documentElement: {} };
ctx.localStorage = { getItem: () => null, setItem: () => {} };
vm.createContext(ctx);
vm.runInContext(read("translations.js") + "\n;globalThis.__T = MACHINAU_TRANSLATIONS;", ctx);
const T = ctx.__T;
const LANGS = ["ja", "en", "zh-TW", "ko"];
t("辞書から store_signup_next_note が削除済み", !("store_signup_next_note" in T));
for (const k of ["store_signup_free_note", "store_signup_steps", "store_signup_card_note", "store_account_verify_next_note"]) {
  t(`${k} が4言語そろい空でない`, LANGS.every((l) => typeof T[k]?.[l] === "string" && T[k][l].length > 0));
}
t("作成後の案内が確認メールと状態更新を案内", /確認メール/.test(T.store_account_verify_next_note.ja) && /状態を更新/.test(T.store_account_verify_next_note.ja));
t("案内に料金の誤表記が無い", ["store_signup_free_note", "store_signup_steps", "store_signup_card_note", "store_account_verify_next_note"].every((k) => !/初回800円/.test(T[k].ja)));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
