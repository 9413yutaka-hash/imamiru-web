// 全面調査プラン項目13〜15｜条件明記3画面（2026-12-27追加）
// - 投稿画面：店主ボタンの下に有料条件の一言（4言語）
// - アカウント冒頭：「今だけ投稿（有料店舗カードの機能）」（4言語）
// - 今だけ投稿画面：料金行に「有効な閲覧」の定義（4言語）
// run: node tests/condition-note-20261227-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

const post = read("post.html");
t("post.html 店主ボタン名は不変", post.includes('data-i18n="post_mode_shop"') && post.includes("お店・施設からのお知らせ"));
t("post.html ボタン下に有料条件の一言", post.includes('data-i18n="post_mode_shop_note"') &&
  post.includes("有料店舗カードの機能です。有効な閲覧があった日だけ、1店舗につき1日100円（税込）が上限です"));

const tr = read("translations.js");
for (const s of [
  "Shop posts are made with Just for Now posts from your store account (a paid store card feature.",
  "店家貼文可從店家帳號的「今日限定貼文」發布（為付費店家卡功能。",
  "가게 게시물은 가게 계정의 「지금만 게시물」로 올릴 수 있습니다(유료 가게 카드 기능입니다.",
  "今だけ投稿（有料店舗カードの機能）ができます。",
  "make Just for Now posts (a paid store card feature).",
  "發布今日限定貼文（付費店家卡功能）。",
  "지금만 게시물(유료 가게 카드 기능)을 할 수 있습니다.",
  "有効な閲覧とは、旅行者が「続きを見る」を初めて押すことです。店主本人の閲覧は数えません。",
  "for the first time. Views by the shop owner are not counted.",
  "有效瀏覽是指旅客首次按下「查看更多」。店主本人的瀏覽不計入。",
  "유효한 조회란 여행자가 「계속 보기」를 처음 누르는 것입니다. 점주 본인의 조회는 세지 않습니다.",
]) t(`translations.js: ${s.slice(0, 30)}…`, tr.includes(s));

const imadake = read("imadake-post.html");
t("imadake-post.html 料金行に定義（初期表示）",
  imadake.includes("有効な閲覧とは、旅行者が「続きを見る」を初めて押すことです。店主本人の閲覧は数えません。"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
