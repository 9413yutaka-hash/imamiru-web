import assert from "node:assert";
import fs from "node:fs";
const read = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
let pass = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); pass++; };

const manifest = read("manifest.json");
ok(!manifest.includes("コンシェルジュ"), "manifestに旧コンシェルジュ説明がない");
ok(manifest.includes("街の今を知れば、もっと、いい旅になる"), "manifestに理念がある");

for (const f of ["store-profile.html", "store-account.html", "checkout.html"]) {
  const s = read(f);
  ok(!s.includes('textContent = "(" + code + ")"'), f + "に生コード表示がない");
  ok(s.includes("error_support_code"), f + "がお問い合わせコード案内を使う");
}

const profile = read("store-profile.html");
ok((profile.match(/data-save-note/g) || []).length >= 3, "保存注記2か所＋切替処理がある");
ok(profile.includes("store_profile_save_all_note_published"), "公開中の保存注記キーを使う");

const board = read("board.html");
ok(board.includes("board_rules_heading") && board.includes("board_rules_body"), "掲示板にルール提示がある");
ok(board.includes('href="contact.html"') && board.includes("board_report_link"), "掲示板に通報導線がある");
const boardPost = read("community-board-post.html");
ok(boardPost.includes("board_rules_body"), "投稿ページにもルール提示がある");

const ad = read("ad-contact.html");
ok(ad.includes("電話番号（任意）・業種・掲載希望エリア"), "広告フォーム注記が全項目を挙げる");

const tr = read("translations.js");
for (const key of ["error_support_code", "board_rules_heading", "board_rules_body", "board_report_link", "store_profile_save_all_note_published"]) {
  ok(tr.includes(key + ":"), "辞書に " + key + " がある");
}
ok(tr.includes("電話番号（任意）・業種・掲載希望エリア"), "辞書の広告注記が全項目を挙げる");
ok(!tr.includes("flash_banner_default_title"), "No.12の削除キーが戻っていない");

console.log(pass + " PASS / 0 FAIL");
