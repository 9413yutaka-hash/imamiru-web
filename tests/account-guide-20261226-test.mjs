// 全点検No.23 アカウント作成の案内（2026-12-26）
// 「次に何が来るか」「なぜカードが要るか」を先に書く案内が4言語で配線されていること。
// 登録の流れ・カード登録そのものは変えない。
// run: node tests/account-guide-20261226-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 300) : ""}`); };

const ctx = { console };
ctx.window = ctx;
ctx.document = { documentElement: {} };
ctx.localStorage = { getItem: () => null, setItem: () => {} };
vm.createContext(ctx);
vm.runInContext(read("translations.js") + "\n;globalThis.__T = MACHINAU_TRANSLATIONS;", ctx);
const T = ctx.__T;
const LANGS = ["ja", "en", "zh-TW", "ko"];
const KEYS = ["store_signup_free_note", "store_signup_next_note", "store_account_verify_next_note", "store_profile_publish_next_note"];

for (const k of KEYS) {
  t(`${k} が辞書にある`, k in T);
  t(`${k} が4言語そろい空でない`, LANGS.every((l) => typeof T[k]?.[l] === "string" && T[k][l].length > 0));
}
t("signup_free_note の日本語は従来文言のまま", T.store_signup_free_note.ja === "登録しただけでは料金はかかりません。アカウントを作成すると、次に確認メールが届きます。");
t("signup_next_note が確認メールと状態更新を案内", /確認メール/.test(T.store_signup_next_note.ja) && /状態を更新/.test(T.store_signup_next_note.ja));
t("signup_next_note がカードは公開・引き継ぎ時だけと案内", /カード登録は、お店を公開・引き継ぐときだけ/.test(T.store_signup_next_note.ja));
t("verify_next_note が戻り方とカード時期を案内", /状態を更新/.test(T.store_account_verify_next_note.ja) && /登録時0円/.test(T.store_account_verify_next_note.ja));
t("publish_next_note が本人確認・0円・同意後移行を案内", /本人確認/.test(T.store_profile_publish_next_note.ja) && /登録時0円/.test(T.store_profile_publish_next_note.ja) && /明示的な同意の後にだけ/.test(T.store_profile_publish_next_note.ja));
t("案内に料金の誤表記が無い", KEYS.every((k) => !/初回800円/.test(T[k].ja)));

const account = read("store-account.html");
const profile = read("store-profile.html");
t("signupFreeNote が辞書配線済み（日本語固定でない）", account.includes('id="signupFreeNote"') && account.includes('data-i18n="store_signup_free_note"'));
t("新規登録に next_note 配線", account.includes('data-i18n="store_signup_next_note"'));
t("メール未確認欄に verify_next_note 配線", account.includes('data-i18n="store_account_verify_next_note"'));
t("公開欄に publish_next_note 配線", profile.includes('data-i18n="store_profile_publish_next_note"'));
t("signupFreeNote の旧インライン上書きが無い（辞書一本化）", !account.includes("SIGNUP_FREE_NOTE_TEXTS"));
t("publish_next_note は未公開・カード未登録の時だけ表示", profile.includes('id="publishNextNote" hidden') && profile.includes('document.getElementById("publishNextNote").hidden = isPublished() || !publication || publication.cardRegistered === true;'));
t("publish_next_note がボタン名を引用しない", !/「公開する」を押/.test(T.store_profile_publish_next_note.ja));
t("既存の手順・カード説明は残っている", account.includes('data-i18n="store_signup_steps"') && account.includes('data-i18n="store_signup_card_note"'));
t("translations.js版番号20261226c（両画面）", account.includes("translations.js?v=20261226c") && profile.includes("translations.js?v=20261226c"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
