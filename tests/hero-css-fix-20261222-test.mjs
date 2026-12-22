// 全点検No.1 ヒーロー写真CSSの再発防止テスト（2026-12-22 追加）
// コメントが途中で閉じてTOPの写真指定が無効になり、
// 約2.33MBの machinau-hero-bg.png をスマホでも読んでいた問題の修正確認。
// run: node tests/hero-css-fix-20261222-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };
const css = read("style.css"), index = read("index.html");

// コメントの外に説明文が漏れていない（漏れると直後の指定が無効になる）
t("コメント外に説明文が漏れていない",
  !css.includes("旧写真は photo 12077392。 */") &&
  css.includes("旧写真は photo 12077392。\n   machinau-hero-bg.png 自体は"));

// TOPの写真指定がコメントの外で有効に書かれている
const heroRule = css.slice(css.indexOf("body:has(#todayFeedSection) .hero-background {"));
t("TOPヒーローはPexels写真を指定",
  heroRule.startsWith("body:has(#todayFeedSection) .hero-background {") &&
  heroRule.includes("images.pexels.com/photos/4870659") &&
  heroRule.includes("w=1920&h=1080"));

// スマホでは同じ写真の小さい版を読む
t("スマホ用に幅960の版がある",
  css.includes("@media (max-width: 719px)") &&
  css.includes("images.pexels.com/photos/4870659/pexels-photo-4870659.jpeg?auto=compress&cs=tinysrgb&w=960&h=540&fit=crop"));

// 従来表示用のPNG指定自体は残っている（他ページ・フォールバック）
t("従来のPNG指定は残っている", css.includes('background-image: url("machinau-hero-bg.png")'));

// 版番号
t("資産の版番号が揃っている",
  index.includes('href="style.css?v=20261222c"') &&
  index.includes('src="translations.js?v=20261222c"') &&
  index.includes('src="app.js?v=20261222c"'));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
