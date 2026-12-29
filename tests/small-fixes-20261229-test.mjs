// 表示順の説明と小さい直しテスト（2026-12-29 追加）
// 全面再調査の残り：①shop.html表示順説明と実態の食い違い ②今だけ一覧が?lang=を読まない
// ③広告フォーム・掲示板投稿に言語切替ボタンが無い ④規約・プライバシー末尾の相互リンク非対称
// run: node tests/small-fixes-20261229-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

const shop = read("shop.html");
const imadake = read("imadake-list.html");
const ad = read("ad-contact.html");
const boardPost = read("community-board-post.html");
const terms = read("terms.html");
const privacy = read("privacy.html");
const tokushoho = read("tokushoho.html");

// ① 表示順の説明が実態（距離＋新しさ、現在地なし・地域選択時は新しい順など）に合っている
t("F1 旧説明「利用者の現在地から近い順です」が無い",
  !shop.includes("利用者の現在地から近い順です"));
t("F2 表示順の説明が実態に合っている",
  shop.includes("表示順は、現在地があるときは近い順を基本に、現在地がないときや地域を選んだときは新しい順など、距離と新しさで決まります。"));
t("F3 料金で表示順が上がらない公約が残っている",
  shop.includes("料金によってトップページでの表示順が上がることはありません。"));
t("F4 料金表記が不変",
  shop.includes("初月800円のみ（税込）、2か月目から月額300円（税込）"));
t("F5 無料掲載／無料オーナーカード／有料店舗カードの区別が不変",
  shop.includes("運営の無料掲載と、店主自身が登録する無料オーナーカードや有料店舗カードは別のものです。"));

// ② 今だけ一覧が ?lang= を読む（resolveMachinauLanguage 経由）
t("F6 今だけ一覧が resolveMachinauLanguage を使う",
  imadake.includes('typeof resolveMachinauLanguage === "function"') &&
  imadake.includes("pageLanguage = resolveMachinauLanguage();"));
t("F7 今だけ一覧の保存言語フォールバックが残っている",
  imadake.includes('localStorage.getItem("machinauLanguage")'));

// ③ 広告フォーム・掲示板投稿に言語切替ボタン（4言語）と切替処理がある
for (const [name, html] of [["広告フォーム", ad], ["掲示板投稿", boardPost]]) {
  t(`F8 ${name}に4言語の切替ボタンがある`,
    ["ja", "en", "zh-TW", "ko"].every((lang) => html.includes(`data-page-lang="${lang}"`)));
  t(`F9 ${name}の切替が言語を保存して lang を差し替える`,
    html.includes('localStorage.setItem("machinauLanguage", lang)') &&
    html.includes('url.searchParams.set("lang", lang)') &&
    html.includes('url.searchParams.delete("lang")'));
  t(`F10 ${name}の切替が他のクエリを保つ（現在のURLを土台にする）`,
    html.includes("new URL(window.location.href)"));
}

t("F15 言語切替は同一言語を無視し、入力がある時だけ確認する",
  [ad, boardPost].every((html) =>
    html.includes("if (lang === PAGE_LANGUAGE) { return; }") &&
    html.includes("pageFormDirty") &&
    html.includes("入力中の内容は消えます。言語を切り替えますか？")));

// ④ 規約・プライバシー・特商法の末尾に関連リンクがそろっている
t("F11 規約末尾に関連リンクがある",
  terms.includes('関連：<a href="privacy.html">プライバシーポリシー</a>・<a href="tokushoho.html">特定商取引法に基づく表記</a>'));
t("F12 プライバシー末尾に関連リンクがある",
  privacy.includes('関連：<a href="terms.html">利用規約</a>・<a href="tokushoho.html">特定商取引法に基づく表記</a>'));
t("F13 特商法末尾の関連リンクが不変",
  tokushoho.includes('関連：<a href="terms.html">利用規約</a>・<a href="privacy.html">プライバシーポリシー</a>'));
t("F14 規約・プライバシーの改定履歴に今回の追加を混ぜていない（リンク追加のみ）",
  !terms.includes('data-revision="2026-12-29"') && !privacy.includes('data-revision="2026-12-29"'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
