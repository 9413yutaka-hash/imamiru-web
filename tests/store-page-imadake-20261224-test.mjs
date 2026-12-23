// 全点検No.14 店舗専用ページにその店の今だけ投稿を出す（2026-12-24代表承認）
// - 出すのは公開中(published)かつ期限内(expiresAt>現在)の、その店の投稿だけ。
//   期限切れ・審査中・審査落ち・終了・他店の投稿は出さない。並びは新しい順。
// - ページHTMLに入るのは「続きを見る」前の公開プレビュー（見出し・本文の冒頭80文字・
//   写真1枚・状態・期限・保存済みカード訳）だけ。本文の全文・住所・連絡先・価格は入れない。
// - 「続きを見る」は専用一覧ページと同じ /?imadakePost={postId} 遷移で、トップの既存の
//   openImadakeDetail（POST imadakeDetailOpen）が初回閲覧=CVを記録してから詳細を返す。
// - 投稿が無い店では見出しごと出さない。日・英・繁の3言語。
// run: node --import ./tests/mockfa-occ/register.mjs tests/store-page-imadake-20261224-test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let pass = 0, fail = 0;
const t = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok ? " :: " + JSON.stringify(d).slice(0, 500) : ""}`); };

globalThis.__MOCK_DB = { docs: new Map(), writes: [], failAddFor: null, seq: 0 };
const { Timestamp } = await import("firebase-admin/firestore");
const IM = await import("../api/_lib/imadake.js");
const PG = await import("../api/_lib/store-page.js");

const NOW = Date.parse("2026-12-24T12:00:00+09:00");
const HOUR = 3600000;
const CLD = "https://res.cloudinary.com/cdhyctnp/image/upload/v1/machinau_submissions/";

// ---- 偽Firestore（slot＋投稿だけ） ----
function fakeDb(slot, posts) {
  return {
    collection(name) {
      return {
        doc(id) {
          return {
            __name: name,
            __id: id,
            async get() {
              if (name === "imadakeStoreSlots") {
                return slot ? { exists: true, id, data: () => slot } : { exists: false, id, data: () => undefined };
              }
              const post = posts[id];
              return post ? { exists: true, id, data: () => post } : { exists: false, id, data: () => undefined };
            }
          };
        }
      };
    },
    async getAll(...refs) {
      return Promise.all(refs.map((ref) => ref.get()));
    }
  };
}

const basePost = (over = {}) => ({
  storeId: "S1",
  storeNameSnapshot: "テスト店",
  categoryCode: "restaurant",
  headline: "今日の見出し",
  body: "本文の冒頭です。" + "あ".repeat(200) + "全文の末尾マーカー",
  sourceLanguage: "ja",
  imageUrls: [CLD + "a.webp", CLD + "b.webp"],
  latitude: 26.2,
  longitude: 127.7,
  address: "沖縄県那覇市秘密1-1",
  actionTargets: { phone: "090-0000-0000" },
  priceText: "999円",
  categoryFields: { venue: "秘密の会場" },
  liveState: { type: "stock", status: "few", quantity: 3 },
  availableUntil: "15:00",
  status: "published",
  publishedAt: Timestamp.fromMillis(NOW - HOUR),
  expiresAt: Timestamp.fromMillis(NOW + 5 * HOUR),
  cvBillingEnabled: true,
  ...over
});

// A. 適格条件：公開中・期限内・自店だけ、新しい順
{
  const posts = {
    old1: basePost({ headline: "古い投稿", publishedAt: Timestamp.fromMillis(NOW - 3 * HOUR) }),
    new1: basePost({ headline: "新しい投稿", publishedAt: Timestamp.fromMillis(NOW - HOUR) }),
    exp1: basePost({ headline: "期限切れ", expiresAt: Timestamp.fromMillis(NOW - 1000) }),
    pen1: basePost({ headline: "審査中", status: "pending" }),
    rej1: basePost({ headline: "審査落ち", status: "rejected" }),
    end1: basePost({ headline: "終了済み", status: "ended" }),
    oth1: basePost({ headline: "他店の投稿", storeId: "S2" })
  };
  // 同時掲載上限3件で切るため、適格な2件＋不適格が混ざる枠を分けて確かめる
  const db1 = fakeDb({ activePostIds: ["old1", "new1", "exp1"] }, posts);
  const list1 = await IM.readPublicImadakePostsForStore(db1, "S1", NOW);
  t("A1 公開中・期限内だけを新しい順に返す（期限切れは除く）",
    list1.length === 2 && list1[0].postId === "new1" && list1[1].postId === "old1", list1.map((p) => p.postId));

  const db2 = fakeDb({ activePostIds: ["pen1", "rej1", "end1"] }, posts);
  t("A2 審査中・審査落ち・終了済みは出さない",
    (await IM.readPublicImadakePostsForStore(db2, "S1", NOW)).length === 0);

  const db3 = fakeDb({ activePostIds: ["oth1"] }, posts);
  t("A3 枠が指していても他店の投稿は出さない",
    (await IM.readPublicImadakePostsForStore(db3, "S1", NOW)).length === 0);

  t("A4 枠が無い店は空", (await IM.readPublicImadakePostsForStore(fakeDb(null, posts), "S1", NOW)).length === 0);
  t("A5 旧・単一フィールド(activePostId)だけでも読める",
    (await IM.readPublicImadakePostsForStore(fakeDb({ activePostId: "new1" }, posts), "S1", NOW)).length === 1);

  const preview = list1[0];
  t("A6 返すのは公開プレビューだけ（本文全文・住所・連絡先・価格・座標なし、写真1枚・冒頭80文字）",
    preview.body === "" && !("address" in preview) && !("actionTargets" in preview) &&
    !("priceText" in preview) && !("latitude" in preview) &&
    preview.imageUrls.length === 1 && Array.from(preview.excerpt).length === 80 &&
    preview.excerptTruncated === true, Object.keys(preview));
}

// B. 専用ページのHTML
const pageStore = {
  storeName: "テスト店", categoryCode: "restaurant", description: "紹介文です",
  photos: [], location: { prefecture: "沖縄県", city: "那覇市", formattedAddress: "沖縄県那覇市" },
  contact: {}, paymentMethodCodes: [], featureCodes: [], businessFormCodes: []
};

{
  const db = fakeDb({ activePostIds: ["new1"] }, { new1: basePost({ headline: "今日だけ<限定>" }) });
  const imadakePosts = await IM.readPublicImadakePostsForStore(db, "S1", NOW);
  const html = PG.buildStorePageHtml("S1", pageStore, null, "ja", { imadakePosts, nowMillis: NOW });

  t("B1 見出し「今だけ投稿」とカード（PR表記・見出し・冒頭・状態・期限）が出る",
    html.includes("<h2>今だけ投稿</h2>") && html.includes("PR・お店の投稿") &&
    html.includes("今日だけ&lt;限定&gt;") && html.includes("本文の冒頭です。") &&
    html.includes("残りわずか・残り3") && html.includes("15:00まで") && html.includes("掲載あと5時間"));
  t("B2 本文の全文・住所・電話・価格はHTMLに入らない",
    !html.includes("全文の末尾マーカー") && !html.includes("秘密1-1") &&
    !html.includes("090-0000-0000") && !html.includes("999円") && !html.includes("秘密の会場"));
  t("B3 「続きを見る」は専用一覧ページと同じ /?imadakePost= 遷移（既存CV経路）",
    html.includes('href="/?imadakePost=new1"') && html.includes(">続きを見る</a>"));
  t("B4 紹介より前に出る",
    html.indexOf("<h2>今だけ投稿</h2>") >= 0 &&
    html.indexOf("<h2>今だけ投稿</h2>") < html.indexOf("<h2>お店・施設の紹介</h2>"));
  t("B5 期限切れを消す仕掛け（data-imadake-expires-atと定期確認）がある",
    html.includes("data-imadake-expires-at=") && html.includes("hideExpiredImadake"));
}

{
  const html = PG.buildStorePageHtml("S1", pageStore, null, "ja", { imadakePosts: [], nowMillis: NOW });
  t("B6 投稿が無い店では見出しごと出さない",
    !html.includes("<h2>今だけ投稿</h2>") && !html.includes('id="imadake"'));
  const html2 = PG.buildStorePageHtml("S1", pageStore, null, "ja", { nowMillis: NOW });
  t("B7 imadakePosts未指定でも壊れず見出しを出さない",
    !html2.includes("<h2>今だけ投稿</h2>"));
}

// C. 3言語とカード訳
{
  const translated = basePost({
    headline: "今日の見出し",
    translations: {
      en: { card: { status: "ready", sourceHash: "", headline: "Today only", excerpt: "Fresh today" } },
      "zh-TW": { card: { status: "ready", sourceHash: "", headline: "今日限定", excerpt: "今天很新鮮" } }
    }
  });
  // 原文ハッシュを合わせて保存済み訳として使える形にする
  const hash = IM.computeImadakeCardSourceHash(IM.getImadakeCardSource(translated));
  translated.translations.en.card.sourceHash = hash;
  translated.translations["zh-TW"].card.sourceHash = hash;
  const db = fakeDb({ activePostIds: ["new1"] }, { new1: translated });
  const imadakePosts = await IM.readPublicImadakePostsForStore(db, "S1", NOW);

  const en = PG.buildStorePageHtml("S1", pageStore, null, "en", { imadakePosts, nowMillis: NOW });
  t("C1 英語：見出し・訳・自動翻訳注記・See more",
    en.includes("<h2>Just for Now</h2>") && en.includes("Today only") &&
    en.includes("Fresh today") && en.includes("Automatically translated") &&
    en.includes(">See more</a>") && en.includes("5h left"));
  const zh = PG.buildStorePageHtml("S1", pageStore, null, "zh-TW", { imadakePosts, nowMillis: NOW });
  t("C2 繁體中文：見出し・訳・自動翻譯注記・查看更多",
    zh.includes("<h2>今日限定貼文</h2>") && zh.includes("今日限定") &&
    zh.includes("自動翻譯") && zh.includes(">查看更多</a>"));

  const dbNoTr = fakeDb({ activePostIds: ["new1"] }, { new1: basePost() });
  const postsNoTr = await IM.readPublicImadakePostsForStore(dbNoTr, "S1", NOW);
  const enNoTr = PG.buildStorePageHtml("S1", pageStore, null, "en", { imadakePosts: postsNoTr, nowMillis: NOW });
  t("C3 訳が無い時は原文＋原文注記（訳を生成しに行かない）",
    enNoTr.includes("今日の見出し") && enNoTr.includes("Shown as written by the shop"));
}

// D. 配線（既存CV経路を変えていないこと）
{
  const moderate = read("api/moderate-submission.js");
  t("D1 renderStorePageのdepsに読み取りが配線されている",
    moderate.includes("readPublicImadakePostsForStore: function(database, storeId)"));
  const storePage = read("api/_lib/store-page.js");
  t("D2 専用ページ側はCV記録・課金に触れない（imadakeDetailOpenを直接呼ばない）",
    !storePage.includes("imadakeDetailOpen\"") && !storePage.includes("imadakeCvViews"));
  const app = read("app.js");
  t("D3 遷移先は既存のopenImadakeDetail（POST imadakeDetailOpen）で開く",
    app.includes('params.get("imadakePost")') && app.includes("openImadakeDetail(imadakePostId)"));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
