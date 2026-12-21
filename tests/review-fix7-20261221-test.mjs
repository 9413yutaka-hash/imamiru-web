// 7回目外部レビュー指摘の再発防止テスト（2026-12-21 追加）
// 1. 英語読み物カード説明文が単語の途中で切れる
// 2. 英語・繁體中文の見出しに日本語の地名が混ざる
// 3. 繁體中文固定文言の「市区町村」
// 4. zh-TW用語集（宿泊・発信・マチナウ等）と翻訳キャッシュ再生成
// run: node tests/review-fix7-20261221-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

const api = read("api/moderate-submission.js");
const app = read("app.js");
const translations = read("translations.js");
const index = read("index.html");
const placeNames = read("japan-place-names-i18n.js");

// 1. 読み物カード切断
t("読み物翻訳上限が言語別", api.includes("COLUMN_ARTICLE_TRANSLATED_SUMMARY_MAX_LENGTHS"));
t("英語description上限が600", /COLUMN_ARTICLE_TRANSLATED_SUMMARY_MAX_LENGTHS[\s\S]*?en:\s*\{[^}]*description:\s*600/.test(api));
t("読み物翻訳組み立てが安全弁を使う", api.includes("truncateTranslatedRegionTodayInfoText(\n          aiItem.description"));
t("読み物プロンプトに上限を伝えている", api.includes("Never end a title or description in the middle"));
t("summaryキャッシュ無効化の版数が入っている", api.includes("version: 2,"));

// 2. 地名変換
t("地名変換ファイルがindexで読み込まれる", index.includes("japan-place-names-i18n.js"));
t("app.jsが見出し地名を変換する", (app.match(/formatPlaceNameForCurrentLanguage\(/g) || []).length >= 10);
t("半径表示の地名も変換する", app.includes('formatPlaceNameForCurrentLanguage(selectedShopRegion.prefectureName)'));
const formatPlace = new Function(placeNames + "; return formatMachinauPlaceNameForLanguage;")();
t("那覇市→Naha", formatPlace("那覇市", "en") === "Naha", formatPlace("那覇市", "en"));
t("恩納村→Onna", formatPlace("恩納村", "en") === "Onna");
t("沖縄県→Okinawa", formatPlace("沖縄県", "en") === "Okinawa");
t("沖縄県恩納村→Onna, Okinawa", formatPlace("沖縄県恩納村", "en") === "Onna, Okinawa");
t("那覇市→那霸市(zh)", formatPlace("那覇市", "zh-TW") === "那霸市");
t("沖縄県→沖繩縣(zh)", formatPlace("沖縄県", "zh-TW") === "沖繩縣");
t("日本語はそのまま", formatPlace("那覇市", "ja") === "那覇市");
t("表に無い地名は推測しない", formatPlace("未知の街", "en") === "未知の街");

// 3. 固定文言
t("zh-TWに市区町村が残っていない", !translations.split("\n").some((l) => l.includes('"zh-TW"') && l.includes("市区町村")));

// 4. 用語集とキャッシュ再生成
t("zh用語集に宿泊=住宿", api.includes("宿泊 = 住宿"));
t("zh用語集に発信=發布", api.includes("発信 = 發布"));
t("用語集にマチナウ=Machinau", (api.match(/マチナウ = Machinau/g) || []).length >= 2);
t("既知誤訳にzh用語が入っている", api.includes("宿泊和") && api.includes("井戶信仰"));
t("既知誤訳にMachiNauが入っている", api.includes("MachiNau|"));

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
