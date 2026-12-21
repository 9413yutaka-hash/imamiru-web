// 11回目外部レビュー指摘（店主登録フロー）の再発防止テスト（2026-12-21 追加）
// run: node tests/review-fix11-20261221-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };
const app = read("app.js"), account = read("store-account.html"), tr = read("translations.js");

// 1. 言語切替で引き継ぎ見出し・案内文を作り直す
t("applyLanguageが引き継ぎ入口を再描画する",
  /function applyLanguage\(\) \{[\s\S]*?renderClaimEntryNotice\(\);[\s\S]*?signupFreeNote/.test(account));

// 2・5. 登録画面にカード登録の案内と手順がある（3言語キー）
t("登録画面に手順の案内がある", account.includes('data-i18n="store_signup_steps"'));
t("登録画面にカード登録の案内がある", account.includes('data-i18n="store_signup_card_note"'));
for (const key of ["store_signup_steps", "store_signup_card_note", "store_claim_entry_text_login"]) {
  const block = tr.match(new RegExp(key + ": \\{([\\s\\S]*?)\\n  \\},"));
  t(`${key} が3言語ある`, !!block && block[1].includes("ja:") && block[1].includes("en:") && block[1].includes('"zh-TW":'));
}
t("カード案内に0円・無料の間は課金なしと明記", tr.includes("登録時0円・無料の間は課金なし"));
t("手順にアカウント作成→メール確認→カード登録→公開", tr.includes("① アカウント作成 → ② メール確認 → ③ お店の情報とカード登録 → 公開"));

// 3. ログイン画面ではログイン用の案内文
t("引き継ぎ案内文が画面で切り替わる",
  account.includes('t(currentView === "signup" ? "store_claim_entry_text" : "store_claim_entry_text_login")'));
t("ログイン用案内文がある", tr.includes("ログインすると、このお店の引き継ぎに進めます"));

// 4. 同じ手続きの呼び方を揃える（詳細側にも「引き継ぎ」）
t("詳細側リンクに引き継ぎと入っている", tr.includes("このお店の方へ：お店の情報を管理する（引き継ぎ） →"));
t("詳細側リンク英語にもClaimと入っている", tr.includes("Own this business? Claim / manage this listing →"));
for (const f of ["shop.html", "shop-guide.html", "shop-apply.html"]) {
  t(`${f}の引用が新しい呼び方`, read(f).includes("「このお店の方へ：お店の情報を管理する（引き継ぎ）」"));
}

// 細かい: グルメ表記の統一
t("カードのグルメ表記がボタンと一致", !app.includes('"グルメ・飲食店"') && app.includes('グルメ: {\n      categoryText:\n        "グルメ",'));
t("見本カードのグルメ表記も一致", read("shop.html").includes('<p class="sample-category">グルメ</p>'));

// 細かい: Now on Machinau → Listed on Machinau
t("英語ラベルがListed on Machinau", tr.includes('en: "⚡ Listed on Machinau"') && !tr.includes("Now on Machinau"));

// 細かい: 住所の全角数字を半角に（日本語以外の表示）
t("住所表示で全角数字を半角化する", app.includes("normalizeAddressDigits") && app.includes("0xFEE0"));
t("番地部分にも半角化が効く", app.includes("escapeHtml(normalizeAddressDigits(restPart))"));
t("住所全体表示にも半角化が効く", app.includes("escapeHtml(normalizeAddressDigits(address))"));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
