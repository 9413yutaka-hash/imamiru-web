// 掲示板 自動公開（2026-12-28代表決定）
// - 一般投稿も街の発見と同じく、AI審査SAFE＋安全キーワードなしなら自動公開
// - 安全・災害・交通キーワード／審査REVIEW／審査ERRORは人間確認（pending）
// - 案内文が「確認のうえ掲載」のままになっていない
// run: node tests/board-auto-publish-20261228-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const api = readFileSync(join(ROOT, "api/moderate-submission.js"), "utf8");
const post = readFileSync(join(ROOT, "community-board-post.html"), "utf8");
const board = readFileSync(join(ROOT, "board.html"), "utf8");
const contribute = readFileSync(join(ROOT, "contribute.html"), "utf8");
const translations = readFileSync(join(ROOT, "translations.js"), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

// 一般投稿ハンドラだけを切り出す（運営投稿と混ぜない）
const start = api.indexOf("async function handleCommunityBoardPostCreateRequest(");
const end = api.indexOf("async function handleAdminCommunityBoardPostCreateRequest(");
t("一般投稿ハンドラが存在する", start >= 0 && end > start);
const body = api.slice(start, end);

t("OpenAI Moderationを呼ぶ", body.includes("callOpenAiModeration("));
t("安全キーワード判定をする", body.includes("matchesSafetyCriticalKeywords("));
t("審査結果が空ならSAFEにしない",
  body.includes("Array.isArray(moderationResults)") && body.includes("moderationResults.length > 0"));
t("SAFEかつ安全キーワードなしでpublished",
  body.includes('const published =\n      aiReviewStatus === "SAFE";'));
t("statusはpublishedでapproved、それ以外pending",
  body.includes('published ? "approved" : "pending"'));
t("approvedAtは公開時だけ入る",
  body.includes("published ? FieldValue.serverTimestamp() : null"));
t("審査エラーはERRORで人間確認へ",
  body.includes('aiReviewStatus =\n        "ERROR";'));
t("安全キーワード時は人間確認の理由を残す",
  body.includes("安全・災害・交通に関する情報の可能性があるため、内容を人間が確認します。"));
t("pending固定の旧仕様コメントが残っていない",
  !body.includes("絶対に") && !body.includes('"pending"固定'));
t("保存は審査の後（審査→addの順）",
  body.indexOf("callOpenAiModeration(") < body.indexOf('.collection("communityBoardPosts")'));
t("応答にpublishedを返す", body.includes("published: published,"));
t("一般投稿はリンクにしないまま", body.includes("operatorLinksEnabled:\n              false"));
t("URL拒否は不変", body.includes('reason: "url_not_allowed"'));

// 案内文
for (const [name, text] of [["投稿ページ", post], ["掲示板ページ", board], ["投稿案内", contribute], ["辞書", translations]]) {
  t(`${name}に旧「確認のうえ掲載」が残っていない`,
    !text.includes("内容を確認のうえ") && !text.includes("掲示板の一般投稿は、運営が確認してから公開します"));
}
t("辞書に即時掲載の案内がある", translations.includes("安全確認で問題がなければ、すぐに街の掲示板に掲載されます"));
t("辞書に掲載済み完了文キーがある（4言語）",
  translations.includes("board_post_done_published:") &&
  translations.includes("街の掲示板に掲載しました") &&
  translations.includes("Your post is now on the board") &&
  translations.includes("已刊登在城市留言板上") &&
  translations.includes("거리 게시판에 게재했습니다"));
t("完了表示はpublishedで切り替える",
  post.includes('responseData.published === true') && post.includes('tr("board_post_done_published")'));
t("人間確認時の完了文は従来どおり",
  translations.includes("内容を確認後、街の掲示板に掲載します"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
