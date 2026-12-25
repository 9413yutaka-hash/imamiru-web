// 全点検No.21｜条件検索の仕組み(rain_ok / solo_friendly + 対応言語軸)のテスト。
// 旅行者向け検索画面は出さない。ここで確かめるのは「仕組み」だけ:
// - サーバー許可code・app.js許可code・編集画面グループ・翻訳・専用ページ表示名が一貫している
// - 既存codeの並び・意味が変わっていない(append-only)
// - 保存検証(許可/不正値)・公開整形で新codeが落ちない
// - 条件判定 storeMatchesConditionCodes の一致/不一致/空条件/言語条件
// Firebase等の外部接続は使わない(ソースから定数と純粋関数だけを取り出して評価する)。
// run: node tests/condition-codes-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 400) : ""}`); };

// 既存code(No.21以前)の並び。これが変わったら append-only 違反。
const EXISTING_CODES = [
  "parking", "free_wifi", "power_outlets", "wheelchair_accessible", "kid_friendly",
  "pet_friendly", "dine_in", "takeout", "delivery", "store_pickup", "tax_free",
  "parking_free", "parking_paid", "barrier_free", "no_smoking", "smoking",
  "table_seats", "counter_seats", "terrace_seats", "tatami_seats", "private_room",
  "kids_menu", "baby_chair", "diaper_changing", "reservations_ok", "private_rental",
  "english_menu", "allergy_friendly", "shared_kitchen", "laundry", "shared_bath",
  "meals_available", "shuttle_service", "long_stay", "women_only"
];
const NEW_CODES = ["rain_ok", "solo_friendly"];

// ソースから `const NAME = [ ... ];` の配列リテラルを取り出して評価する。
function extractArray(src, name) {
  const m = src.match(new RegExp("(?:export )?const " + name + " = (\\[[\\s\\S]*?\\]);"));
  if (!m) return null;
  return vm.runInNewContext(m[1]);
}

const serverSrc = read("api/_lib/store-profile.js");
const appSrc = read("app.js");
const editSrc = read("store-profile.html");
const pageSrc = read("api/_lib/store-page.js");

const serverCodes = extractArray(serverSrc, "STORE_FEATURE_CODES");
const appCodes = extractArray(appSrc, "STORE_PROFILE_FEATURE_CODES");
const serverLangs = extractArray(serverSrc, "STORE_LANGUAGE_CODES");
const appLangs = extractArray(appSrc, "STORE_PROFILE_LANGUAGE_CODES");

t("C1 サーバー許可codeが読める", Array.isArray(serverCodes), serverCodes);
t("C2 既存codeの並びが不変で、新codeは末尾追加のみ",
  JSON.stringify(serverCodes) === JSON.stringify([...EXISTING_CODES, ...NEW_CODES]),
  serverCodes);
t("C3 app.js許可codeがサーバーと同並び・同code",
  JSON.stringify(appCodes) === JSON.stringify(serverCodes), appCodes);
t("C4 対応言語codeがサーバーとapp.jsで一致(英語対応はこの軸)",
  Array.isArray(serverLangs) && JSON.stringify(appLangs) === JSON.stringify(serverLangs)
    && serverLangs.includes("en") && serverLangs.includes("zh-Hant"),
  { serverLangs, appLangs });
t("C5 english_support等の重複codeを作っていない",
  !serverCodes.includes("english_support") && !serverCodes.includes("chinese_support"));

// 保存検証: readOptionalCodeList を取り出して評価する(validateStoreProfileInput が使う部品)。
const fnMatch = serverSrc.match(/function readOptionalCodeList\(value, allowedCodes\) \{[\s\S]*?\n\}/);
t("C6 readOptionalCodeListが取り出せる", !!fnMatch);
const readOptionalCodeList = vm.runInNewContext("(" + fnMatch[0].replace(/^function readOptionalCodeList/, "function") + ")");
t("C7 新codeを含む保存が許可され、許可一覧の並びで返る",
  JSON.stringify(readOptionalCodeList(["solo_friendly", "parking", "rain_ok"], serverCodes))
    === JSON.stringify(["parking", "rain_ok", "solo_friendly"]));
t("C8 不正codeは保存エラー(null)になる",
  readOptionalCodeList(["rain_ok", "not_a_code"], serverCodes) === null);
t("C9 送られてこない(undefined)時は未指定のまま=既存値を消さない方式",
  readOptionalCodeList(undefined, serverCodes) === undefined
    && serverSrc.includes("if (featureCodes !== undefined)"));
t("C10 空配列はそのまま空(全て外す保存が可能)",
  JSON.stringify(readOptionalCodeList([], serverCodes)) === "[]");

// 公開整形: readPublicCodes + 公開プロフィールが STORE_FEATURE_CODES で絞っていること。
const pubMatch = serverSrc.match(/function readPublicCodes\(value, allowedCodes\) \{[\s\S]*?\n\}/);
const readPublicCodes = vm.runInNewContext("(" + pubMatch[0].replace(/^function readPublicCodes/, "function") + ")");
t("C11 公開整形で新codeが落ちず、不正codeだけ落ちる",
  JSON.stringify(readPublicCodes(["rain_ok", "bogus", "solo_friendly"], serverCodes))
    === JSON.stringify(["rain_ok", "solo_friendly"]));
t("C12 公開APIが featureCodes を STORE_FEATURE_CODES で返している",
  serverSrc.includes("featureCodes: readPublicCodes(profile.featureCodes, STORE_FEATURE_CODES)"));
t("C13 編集画面の選択肢はサーバー応答(options.featureCodes)から作る",
  serverSrc.includes("featureCodes: STORE_FEATURE_CODES,")
    && editSrc.includes("options.featureCodes"));
t("C14 編集画面グループに新codeがあり、どのカテゴリでも選べる(全グループ常時表示)",
  NEW_CODES.every((c) => new RegExp('key: "other", codes: \\[[^\\]]*"' + c + '"').test(editSrc)));
t("C15 編集画面の保存payloadに featureCodes が入る(読み戻しは profile.featureCodes)",
  editSrc.includes('featureCodes: readCheckedCodes("data-feature"')
    && editSrc.includes("featureCodes.includes(code)"));

// 翻訳(日英繁)と専用ページ表示名(日英繁)。
const transSrc = read("translations.js") + "\n;globalThis.__T = MACHINAU_TRANSLATIONS;";
const ctx = { console };
ctx.window = ctx;
ctx.document = { documentElement: {} };
ctx.localStorage = { getItem: () => null, setItem: () => {} };
vm.createContext(ctx);
vm.runInContext(transSrc, ctx);
const T = ctx.__T;
for (const code of NEW_CODES) {
  const entry = T["store_feature_" + code];
  t(`C16 翻訳 store_feature_${code} が日英繁そろっている`,
    !!entry && ["ja", "en", "zh-TW"].every((l) => typeof entry[l] === "string" && entry[l] !== ""),
    entry);
  t(`C17 専用ページ表示名 ${code} が3言語ある`,
    (pageSrc.match(new RegExp(code + ": \"", "g")) || []).length === 3);
}

// 条件判定関数を app.js から取り出して評価する。
const condMatch = appSrc.match(/function storeMatchesConditionCodes\(shop, conditionCodes\) \{[\s\S]*?\n\}/);
t("C18 storeMatchesConditionCodes が app.js にある", !!condMatch);
const condCtx = vm.createContext({ console });
vm.runInContext(
  "const STORE_PROFILE_FEATURE_CODES = " + JSON.stringify(appCodes) + ";\n"
  + "const STORE_PROFILE_LANGUAGE_CODES = " + JSON.stringify(appLangs) + ";\n"
  + condMatch[0] + "\n;globalThis.__match = storeMatchesConditionCodes;",
  condCtx
);
const match = condCtx.__match;
const shop = { featureCodes: ["parking", "rain_ok"], supportedLanguageCodes: ["ja", "en"] };
t("C19 空条件は一致(絞り込みなし)", match(shop, []) === true && match(shop, undefined) === true);
t("C20 条件を満たせば一致", match(shop, ["rain_ok"]) === true);
t("C21 条件を満たさなければ不一致", match(shop, ["solo_friendly"]) === false);
t("C22 複数条件は全て満たす時だけ一致",
  match(shop, ["rain_ok", "parking"]) === true
    && match(shop, ["rain_ok", "solo_friendly"]) === false);
t("C23 対応言語条件 lang:en / lang:zh-Hant",
  match(shop, ["lang:en"]) === true && match(shop, ["lang:zh-Hant"]) === false);
t("C24 設備と言語の混在条件", match(shop, ["rain_ok", "lang:en"]) === true);
t("C25 知らないcode・空文字は不一致", match(shop, ["bogus"]) === false && match(shop, [""]) === false);
t("C26 店データが欠けていても落ちない",
  match(null, []) === true && match(null, ["rain_ok"]) === false && match({}, ["lang:en"]) === false);
t("C27 判定関数は画面に配線されていない(定義とコメント以外で呼ばれていない)",
  (appSrc.match(/storeMatchesConditionCodes\(/g) || []).length === 1);
t("C28 一覧整形が supportedLanguageCodes を条件判定用に運ぶ",
  appSrc.includes("supportedLanguageCodes: Array.isArray(store.supportedLanguageCodes)"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
