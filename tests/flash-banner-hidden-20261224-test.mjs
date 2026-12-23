// 全点検No.12「ゲリラ情報」枠が該当なしでも約束だけ残る（2026-12-24 追加）
// 該当する情報が無い時は枠を隠し、約束だけの文言を初期表示・辞書・
// 更新処理のどこにも残さない。該当がある時だけ実在の速報を入れる。
// run: node tests/flash-banner-hidden-20261224-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}`); };

const index = read("index.html");
const app = read("app.js");
const dict = read("translations.js");

// 約束だけの文言がどこにも残っていない
for (const [name, src] of [["index.html", index], ["app.js", app], ["translations.js", dict]]) {
  t(`${name}に約束文（見逃さない）が無い`, !src.includes("今日だけの沖縄を、見逃さない"));
  t(`${name}に約束文（配信します）が無い`, !src.includes("今しか出会えない情報を配信します"));
  t(`${name}に旧既定キーが無い`, !src.includes("flash_banner_default_"));
}

// 初期表示は隠れていて、見出し・本文は空
t("初期表示の枠がhidden", index.includes('<section id="flashBannerSection" class="flash-banner" hidden>'));
t("初期表示の見出しが空", index.includes('<h2 id="flashBannerTitle"></h2>'));
t("初期表示の本文が空", index.includes('<p id="flashBannerMessage"></p>'));

// 更新処理：該当なしで隠して文言を消し、該当ありで表示状態にする
const fn = app.slice(app.indexOf("function updateFlashBanner()"), app.indexOf("// 「今、近くで楽しめる場所」"));
t("枠要素を取得している", fn.includes('getElementById(\n      "flashBannerSection"\n    )'));
t("該当なしで枠を隠す", /matchingShops\.length === 0\) \{\s+flashBannerSection\.hidden =\s+true;/.test(fn));
t("該当なしで見出しを消す", fn.includes('flashBannerTitle.textContent =\n      "";'));
t("該当なしで本文を消す", fn.includes('flashBannerMessage.textContent =\n      "";'));
t("該当ありで表示状態にする", fn.includes("flashBannerSection.hidden =\n    false;"));
t("該当ありでは実在の速報を入れる", fn.includes('"flash_banner_breaking_prefix"') && fn.includes("featuredShop.title"));

// 旅行者向け表示は「今、知っておきたいこと」へ統合済み（CSS非表示は不変）
t("CSS側の非表示は不変", index.includes(".flash-banner {\n      display: none !important;\n    }"));

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
