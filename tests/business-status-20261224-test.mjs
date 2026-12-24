// 全点検No.16（2026-12-24代表承認）｜営業時間判定と臨時休業・臨時営業時間入力。
// - 対象は店主管理店舗（無料オーナーカード＋有料店舗カード）だけ。
//   運営の無料掲載・一般投稿の判定（getBusinessStatus）は停止状態のまま。
// - 言い方は「営業時間内」で断定しない。開店ちょうど=営業時間内、閉店ちょうど=終了。
// - 判定は日本時間。日跨ぎ（前日分含む）・24時間・定休日・臨時上書き・期限切れ・
//   年跨ぎ・不正値（判定なし）・未入力店（表示不変）を固定する。
// - 一覧（app.js）・専用ページ（store-page.js）・編集画面プレビュー（store-profile.html）
//   の3実装に同じケースを流し、判定がずれないことを確かめる。
// run: node --import ./tests/mockfa-occ/register.mjs tests/business-status-20261224-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 500) : ""}`); };

globalThis.__MOCK_DB = { docs: new Map(), writes: [], failAddFor: null, seq: 0 };
const PG = await import("../api/_lib/store-page.js");
const SP = await import("../api/_lib/store-profile.js");

// app.js の判定関数を取り出す（ブラウザ全体は動かさない）。
function extractAppEvaluator() {
  const app = read("app.js");
  const start = app.indexOf("const STORE_HOURS_WEEKDAY_CODES");
  const end = app.indexOf("function getBusinessStatusFromHours(");
  if (start < 0 || end < 0 || end <= start) throw new Error("app evaluator not found");
  const src = "const JST_OFFSET_MILLISECONDS = 9 * 60 * 60 * 1000;\n" +
    app.slice(start, end) + "\n;globalThis.__fn = getStoreBusinessStatus;";
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return ctx.__fn;
}

// 編集画面プレビューの判定関数を取り出す。
function extractEditorEvaluator() {
  const html = read("store-profile.html");
  const start = html.indexOf("function evaluateTodayBusinessStatus(");
  const end = html.indexOf("function todayBusinessStatusText(");
  if (start < 0 || end < 0 || end <= start) throw new Error("editor evaluator not found");
  const src = 'const WEEKDAY_CODES = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];\n' +
    html.slice(start, end) + "\n;globalThis.__fn = evaluateTodayBusinessStatus;";
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return ctx.__fn;
}

const evaluators = [
  ["app.js", extractAppEvaluator()],
  ["store-page.js", PG.evaluateStoreBusinessStatus],
  ["store-profile.html", extractEditorEvaluator()]
];

const jst = (text) => Date.parse(text + "+09:00");
const R = (open, close) => ({ open, close });
// 全曜日10:00–18:00、月曜定休、金曜18:00–02:00（日跨ぎ）の基本形。
const weekly = (over = {}) => ({
  weekly: {
    mon: [],
    tue: [R("10:00", "18:00")],
    wed: [R("10:00", "18:00")],
    thu: [R("10:00", "18:00")],
    fri: [R("18:00", "02:00")],
    sat: [R("10:00", "18:00")],
    sun: [R("10:00", "18:00")],
    ...over
  },
  note: ""
});
const allDay = () => weekly({
  mon: [R("00:00", "24:00")], tue: [R("00:00", "24:00")], wed: [R("00:00", "24:00")],
  thu: [R("00:00", "24:00")], fri: [R("00:00", "24:00")], sat: [R("00:00", "24:00")],
  sun: [R("00:00", "24:00")]
});

// [名前, businessHours, specialHours, nowMillis, 期待 {state,time,special,closeNextDay} | null]
// 2026-12-24は木曜、25日金曜、26日土曜、21日月曜、31日木曜、2027-01-01金曜。
const cases = [
  ["営業時間内", weekly(), [], jst("2026-12-24T12:00:00"), { state: "within", time: "18:00", special: null, closeNextDay: false }],
  ["開店ちょうどは営業時間内", weekly(), [], jst("2026-12-24T10:00:00"), { state: "within", time: "18:00", special: null, closeNextDay: false }],
  ["閉店ちょうどは終了", weekly(), [], jst("2026-12-24T18:00:00"), { state: "ended", time: "", special: null, closeNextDay: false }],
  ["開店前は本日は○時から", weekly(), [], jst("2026-12-24T09:59:00"), { state: "before", time: "10:00", special: null, closeNextDay: false }],
  ["合間は次は○時から", weekly({ thu: [R("10:00", "14:00"), R("17:00", "22:00")] }), [], jst("2026-12-24T15:00:00"), { state: "between", time: "17:00", special: null, closeNextDay: false }],
  ["合間の始まり（1帯目の閉店ちょうど）", weekly({ thu: [R("10:00", "14:00"), R("17:00", "22:00")] }), [], jst("2026-12-24T14:00:00"), { state: "between", time: "17:00", special: null, closeNextDay: false }],
  ["日跨ぎ・前日分は深夜も営業時間内", weekly(), [], jst("2026-12-26T01:00:00"), { state: "within", time: "02:00", special: null, closeNextDay: true }],
  ["日跨ぎ・閉店ちょうどで終わり今日の判定へ", weekly(), [], jst("2026-12-26T02:00:00"), { state: "before", time: "10:00", special: null, closeNextDay: false }],
  ["日跨ぎ・当日の夜", weekly(), [], jst("2026-12-25T20:00:00"), { state: "within", time: "02:00", special: null, closeNextDay: true }],
  ["24時間・深夜", allDay(), [], jst("2026-12-24T03:00:00"), { state: "within", time: "24:00", special: null, closeNextDay: false }],
  ["24時間・0時ちょうど", allDay(), [], jst("2026-12-24T00:00:00"), { state: "within", time: "24:00", special: null, closeNextDay: false }],
  ["定休日", weekly(), [], jst("2026-12-21T12:00:00"), { state: "closed_day", time: "", special: null, closeNextDay: false }],
  ["臨時休業が曜日別を上書き", weekly(), [{ date: "2026-12-24", type: "closed" }], jst("2026-12-24T12:00:00"), { state: "special_closed", time: "", special: "closed", closeNextDay: false }],
  ["臨時営業時間・時間内", weekly(), [{ date: "2026-12-24", type: "hours", ranges: [R("10:00", "15:00")] }], jst("2026-12-24T12:00:00"), { state: "within", time: "15:00", special: "hours", closeNextDay: false }],
  ["臨時営業時間・短縮で終了", weekly(), [{ date: "2026-12-24", type: "hours", ranges: [R("10:00", "15:00")] }], jst("2026-12-24T16:00:00"), { state: "ended", time: "", special: "hours", closeNextDay: false }],
  ["臨時営業時間が定休日を上書き", weekly(), [{ date: "2026-12-21", type: "hours", ranges: [R("10:00", "15:00")] }], jst("2026-12-21T12:00:00"), { state: "within", time: "15:00", special: "hours", closeNextDay: false }],
  ["前日の臨時営業時間の日跨ぎ", weekly(), [{ date: "2026-12-24", type: "hours", ranges: [R("18:00", "02:00")] }], jst("2026-12-25T01:00:00"), { state: "within", time: "02:00", special: null, closeNextDay: true }],
  ["年跨ぎ・臨時休業でも前日深夜は続く", weekly({ thu: [R("18:00", "02:00")] }), [{ date: "2027-01-01", type: "closed" }], jst("2027-01-01T01:00:00"), { state: "within", time: "02:00", special: "closed", closeNextDay: true }],
  ["年跨ぎ・前日営業が終われば臨時休業", weekly({ thu: [R("18:00", "02:00")] }), [{ date: "2027-01-01", type: "closed" }], jst("2027-01-01T03:00:00"), { state: "special_closed", time: "", special: "closed", closeNextDay: false }],
  ["期限切れの臨時設定は無視", weekly(), [{ date: "2026-12-20", type: "closed" }], jst("2026-12-24T12:00:00"), { state: "within", time: "18:00", special: null, closeNextDay: false }],
  ["JST切替・UTC15時は日本時間の翌日0時", weekly({ thu: [R("18:00", "02:00")] }), [], Date.parse("2026-12-24T15:00:00Z"), { state: "within", time: "02:00", special: null, closeNextDay: true }],
  ["JST切替・UTC14:59は日本時間23:59", weekly(), [], Date.parse("2026-12-24T14:59:00Z"), { state: "ended", time: "", special: null, closeNextDay: false }],
  ["不正な臨時設定は落として曜日別で判定", weekly(), [{ date: "2026-13-40", type: "closed" }], jst("2026-12-24T12:00:00"), { state: "within", time: "18:00", special: null, closeNextDay: false }],
  ["同じ日付の臨時設定は最初の件", weekly(), [{ date: "2026-12-24", type: "closed" }, { date: "2026-12-24", type: "hours", ranges: [R("10:00", "15:00")] }], jst("2026-12-24T12:00:00"), { state: "special_closed", time: "", special: "closed", closeNextDay: false }],
  ["未入力（null）は判定なし", null, [], jst("2026-12-24T12:00:00"), null],
  ["曜日が欠けたら判定なし", { weekly: { thu: [R("10:00", "18:00")] }, note: "" }, [], jst("2026-12-24T12:00:00"), null],
  ["不正な時刻は判定なし", weekly({ thu: [R("25:00", "26:00")] }), [], jst("2026-12-24T12:00:00"), null],
  ["重なる時間帯は判定なし", weekly({ thu: [R("10:00", "15:00"), R("14:00", "18:00")] }), [], jst("2026-12-24T12:00:00"), null],
  ["開店=閉店は判定なし", weekly({ thu: [R("10:00", "10:00")] }), [], jst("2026-12-24T12:00:00"), null],
  ["3帯は判定なし", weekly({ thu: [R("08:00", "10:00"), R("11:00", "14:00"), R("17:00", "20:00")] }), [], jst("2026-12-24T12:00:00"), null],
  ["臨時設定が配列でなければ判定なし", weekly(), "closed", jst("2026-12-24T12:00:00"), null]
];

for (const [name, hours, special, now, expected] of cases) {
  for (const [label, fn] of evaluators) {
    const got = fn(hours, special, now);
    const normalized = got === null ? null : {
      state: got.state, time: got.time, special: got.special, closeNextDay: got.closeNextDay
    };
    t(`A ${name}（${label}）`, JSON.stringify(normalized) === JSON.stringify(expected), { got: normalized, expected });
  }
}

// B. サーバーの入力検証（readSpecialHours）
{
  const now = jst("2026-12-24T12:00:00");
  t("B1 送られてこなければ変えない（undefined）",
    SP.readSpecialHours(undefined, now).specialHours === undefined &&
    SP.readSpecialHours(null, now).specialHours === undefined);
  const sorted = SP.readSpecialHours([
    { date: "2027-01-02", type: "hours", ranges: [R("10:00", "15:00")] },
    { date: "2026-12-31", type: "closed", ranges: [R("10:00", "15:00")] }
  ], now);
  t("B2 日付順に並び、休業の時間帯は落とす",
    sorted.ok && sorted.specialHours.length === 2 &&
    sorted.specialHours[0].date === "2026-12-31" && !("ranges" in sorted.specialHours[0]) &&
    sorted.specialHours[1].date === "2027-01-02", sorted);
  const expired = SP.readSpecialHours([
    { date: "2026-12-22", type: "closed" },
    { date: "2026-12-23", type: "closed" }
  ], now);
  t("B3 前日より前は落とし、前日分は残す",
    expired.ok && expired.specialHours.length === 1 && expired.specialHours[0].date === "2026-12-23", expired);
  t("B4 同じ日付の重複はエラー",
    !SP.readSpecialHours([{ date: "2026-12-31", type: "closed" }, { date: "2026-12-31", type: "closed" }], now).ok);
  const many = Array.from({ length: 21 }, (_, i) => ({
    date: "2027-01-" + String(i + 1).padStart(2, "0"), type: "closed"
  }));
  t("B5 21件はエラー、20件は通る",
    !SP.readSpecialHours(many, now).ok && SP.readSpecialHours(many.slice(0, 20), now).ok);
  t("B6 1年先ちょうどは通り、その翌日はエラー",
    SP.readSpecialHours([{ date: "2027-12-24", type: "closed" }], now).ok &&
    !SP.readSpecialHours([{ date: "2027-12-25", type: "closed" }], now).ok);
  t("B7 実在しない日付・空の時間帯・重なり・知らないtypeはエラー",
    !SP.readSpecialHours([{ date: "2026-02-30", type: "closed" }], now).ok &&
    !SP.readSpecialHours([{ date: "2026-12-31", type: "hours", ranges: [] }], now).ok &&
    !SP.readSpecialHours([{ date: "2026-12-31", type: "hours", ranges: [R("10:00", "15:00"), R("14:00", "18:00")] }], now).ok &&
    !SP.readSpecialHours([{ date: "2026-12-31", type: "open" }], now).ok &&
    !SP.readSpecialHours("closed", now).ok);
  t("B8 空配列は全消しとして通る",
    SP.readSpecialHours([], now).ok && SP.readSpecialHours([], now).specialHours.length === 0);
}

// C. 保存入力（validateStoreProfileInput）の配線
{
  const now = jst("2026-12-24T12:00:00");
  const base = {
    categoryCode: "cafe_sweets", description: "紹介文", businessHours: null,
    phone: "", websiteUrl: "", reservationUrl: "", socialLinks: [], paymentMethodCodes: []
  };
  const without = SP.validateStoreProfileInput(base, now);
  t("C1 項目が無ければ保存対象に入らない（古い画面で消えない）",
    without.ok && !("specialHours" in without.fields), without);
  const withSpecial = SP.validateStoreProfileInput(
    { ...base, specialHours: [{ date: "2026-12-31", type: "closed" }] }, now);
  t("C2 項目があれば保存対象に入る",
    withSpecial.ok && withSpecial.fields.specialHours.length === 1, withSpecial);
  const invalid = SP.validateStoreProfileInput(
    { ...base, specialHours: [{ date: "2026-12-31", type: "hours", ranges: [] }] }, now);
  t("C3 不正なら field=specialHours で止まる",
    !invalid.ok && invalid.field === "specialHours", invalid);
}

// D. 公開整形（readPublicSpecialHours）
{
  const now = jst("2026-12-24T12:00:00");
  const shaped = SP.readPublicSpecialHours([
    { date: "2027-01-02", type: "hours", ranges: [R("10:00", "15:00")] },
    { date: "2026-12-20", type: "closed" },
    { date: "2026-13-40", type: "closed" },
    { date: "2026-12-31", type: "closed" },
    { date: "2026-12-31", type: "hours", ranges: [R("10:00", "15:00")] },
    { date: "2028-06-01", type: "closed" },
    "junk"
  ], now);
  t("D1 妥当な件だけ・期限切れと不正は落とす・重複は最初・日付順",
    shaped.length === 2 && shaped[0].date === "2026-12-31" && shaped[0].type === "closed" &&
    shaped[1].date === "2027-01-02", shaped);
  t("D2 配列でなければ空", SP.readPublicSpecialHours(null, now).length === 0);
  const src = read("api/_lib/store-profile.js");
  t("D3 公開APIは無料・有料どちらにも返す（無料で落とす一覧に入っていない）",
    src.includes("specialHours: readPublicSpecialHours(profile.specialHours)") &&
    !src.slice(src.indexOf('if (planTier === "free")')).slice(0, 1200).includes("specialHours"));
}

// E. 専用ページの今日の行（判定併記・3言語・未入力は不変）
{
  const now = jst("2026-12-24T12:00:00");
  const store = {
    storeName: "テスト店", categoryCode: "cafe_sweets", description: "紹介文です",
    photos: [], location: { prefecture: "沖縄県", city: "那覇市", formattedAddress: "沖縄県那覇市" },
    contact: {}, paymentMethodCodes: [], featureCodes: [], businessFormCodes: [],
    businessHours: weekly(), specialHours: []
  };
  const ja = PG.buildStorePageHtml("S1", store, null, "ja", { nowMillis: now });
  t("E1 今日の行に判定と注記が併記される",
    ja.includes("今日の営業時間") && ja.includes("10:00–18:00") &&
    ja.includes("営業時間内（本日は18:00まで）") &&
    ja.includes("登録の営業時間による表示です。臨時休業などはお店にご確認ください"));
  const closedJa = PG.buildStorePageHtml("S1",
    { ...store, specialHours: [{ date: "2026-12-24", type: "closed" }] }, null, "ja", { nowMillis: now });
  t("E2 臨時休業の日は今日の行が臨時休業になる",
    closedJa.includes("<strong>臨時休業</strong>") &&
    closedJa.includes("本日は臨時休業です（店主のお知らせ）"));
  const en = PG.buildStorePageHtml("S1", store, null, "en", { nowMillis: now });
  const zh = PG.buildStorePageHtml("S1", store, null, "zh-TW", { nowMillis: now });
  t("E3 英・繁でも判定と注記が出る",
    en.includes("Within opening hours (until 18:00 today)") &&
    en.includes("Based on the registered opening hours") &&
    zh.includes("營業時間內（今天到 18:00）") &&
    zh.includes("此為依登記營業時間顯示"));
  const noHours = PG.buildStorePageHtml("S1",
    { ...store, businessHours: null, specialHours: [] }, null, "ja", { nowMillis: now });
  t("E4 営業時間未入力の店は判定も注記も出ない（表示不変）",
    !noHours.includes("営業時間内") && !noHours.includes("登録の営業時間による表示です"));
  const invalid = PG.buildStorePageHtml("S1",
    { ...store, businessHours: weekly({ thu: [R("25:00", "26:00")] }) }, null, "ja", { nowMillis: now });
  t("E5 不正な営業時間では判定を出さない（従来の時間表示のまま）",
    invalid.includes("25:00–26:00") && !invalid.includes("営業時間内（"));
  t("E6 「営業中」と言い切る文言を判定に使っていない",
    !ja.includes("営業中") && !closedJa.includes("営業中"));
}

// F. 配線（app.js・編集画面・翻訳キー・停止状態の維持）
{
  const app = read("app.js");
  t("F1 一覧カードに判定チップ、無料モーダルに判定行＋注記＋定休日表示",
    app.includes("info-chip-hours-status") &&
    app.includes("getStoreBusinessStatusDetailText(freeStatus") &&
    app.includes("shop_hours_status_notice") &&
    app.includes("shop_hours_closed_day_label"));
  t("F2 運営掲載・一般投稿の判定は停止状態のまま",
    /function getBusinessStatus\(\s*shop\s*\) \{\s*return \{\s*text: "",\s*isOpen: null\s*\};\s*\}/.test(app));
  t("F3 一覧の店舗形に specialHours を渡す",
    app.includes("specialHours: Array.isArray(store.specialHours) ? store.specialHours : []"));
  const editor = read("store-profile.html");
  t("F4 編集画面に臨時設定の入力行・保存・プレビュー判定がある",
    editor.includes('id="specialRows"') && editor.includes('id="addSpecialButton"') &&
    editor.includes("specialHours: specialHours.value") &&
    editor.includes("renderSpecialHours(profile.specialHours)") &&
    editor.includes("store_profile_preview_today_status"));
  const translations = read("translations.js");
  const keys = [
    "shop_hours_status_within", "shop_hours_status_before", "shop_hours_status_next",
    "shop_hours_status_ended", "shop_hours_status_closed_day", "shop_hours_status_special_closed",
    "shop_hours_status_notice", "shop_hours_closed_day_label",
    "store_profile_special_hours_heading", "store_profile_special_hours_add",
    "store_profile_err_special_hours"
  ];
  t("F5 翻訳キーがそろっている（構造は translations-structure-test で確認）",
    keys.every((key) => translations.includes(key + ": {")), keys.filter((k) => !translations.includes(k + ": {")));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
