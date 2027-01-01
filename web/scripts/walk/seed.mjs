/**
 * Fills the empty tables for the walk: three editions of this week from texts that the site published (src/test/published
 * and the fixtures of the page previews), one older briefing, headlines for the radar, the passages of the previews in
 * Qdrant, and people who don't exist. Nothing here comes from the site's own database.
 *
 *   DATABASE_URL=… QDRANT_URL=… node scripts/walk/seed.mjs
 *
 * The people and their passwords are made in the workflow, new for every run (WALK_SECRETS, a file outside the repo).
 */
import fs from "node:fs";
import path from "node:path";
import { hash } from "bcrypt-ts";
import postgres from "postgres";

const HERE = import.meta.dirname;
const fixture = (name) => JSON.parse(fs.readFileSync(path.join(HERE, `../sky-preview/fixtures/${name}.json`), "utf8")).props;
const published = (name) =>
  fs.readFileSync(path.join(HERE, `../../src/test/published/2026-12-24-${name}.md`), "utf8");
const sql = postgres(process.env.DATABASE_URL, { onnotice: () => {} });
const HOUR = 3_600_000;
const ago = (hours) => new Date(Date.now() - hours * HOUR);

/* ---------- the passages that the briefings quote ---------- */
const CORPUS = [
  [/^QS\./, "quran"],
  [/^Sahih al-Bukhari/, "bukhari"],
  [/^Sahih Muslim/, "muslim"],
  [/^Riyad/, "riyad_as_salihin"],
  [/^Bulugh/, "bulugh_al_maram"],
  [/^Tafsir/, "tafsir_ibn_kathir"],
];
const corpusOf = (citation) => CORPUS.find(([starts]) => starts.test(citation))?.[1] ?? "adab_alim_mutaallim";
const refs = (list) =>
  list.map((r, i) => ({
    corpus: corpusOf(r.source ?? r.citation),
    citation: r.source ?? r.citation,
    score: 0.6 - i / 100,
    arabic: r.arabic,
    translation_id: r.translation ?? null,
    translation_en: r.other ?? null,
    ref_id: String(1000 + i),
  }));

/* ---------- one whole briefing, put together again from the pages it was cut into ---------- */
function family() {
  const b = fixture("briefing");
  const body = (name) => {
    const { title, body: text } = fixture(`deliverable${name}`);
    return [title, text];
  };
  const chapter = (name, [title, text]) => `### ${name} — "${title}"\n\n${text}\n`;
  const room = fixture("room");
  const md = [
    `## Ringkasan Eksekutif\n\n${b.chapters.summary}\n`,
    `## Numerik & Tren Pekan Ini\n\n${b.chapters.numbers}\n`,
    `## Tema Utama & Pola Yang Muncul\n\n${b.chapters.themes.themes.map((t) => `**${t.title}.** ${t.text}`).join("\n\n")}\n`,
    `## Poin Kunci\n\n${b.chapters.points.points.map((p) => `- **Masalah:** ${p.problem} **Aksi:** ${p.action}`).join("\n")}\n`,
    "## Strategi & Aksi Dakwah\n",
    chapter("Khutbah Jumat", body("")),
    chapter("Kultum", body(".kultum")),
    chapter("Kajian Ibu-ibu & Majelis Taklim", body(".kajian")),
    chapter("Kisah Pendek", body(".kisah")),
    chapter("Pengajaran di Rumah", body(".home")),
    chapter("Kreator Konten Digital", body(".content")),
    chapter("Mahasiswa: Poster, Artikel & Diskusi", [
      "Siapa Ikut Menanggung Hukuman Itu?",
      [
        `**Poster Question:** "${room.question}"`,
        `#### Artikel\n\n${room.article}`,
        `#### Q&A\n\n${room.qa.map((q) => `**Q:** ${q.question}\n**A:** ${q.answer}`).join("\n\n")}`,
      ].join("\n\n"),
    ]),
    chapter("Aksi Sosial & Khidmah Umat", body(".action")),
    `## Dalil & Sumber\n\n${b.references.slice(0, 6).map((r) => `**${r.source}**`).join("\n\n")}\n`,
    "## Pesan Flyer\n",
    ...b.flyers.map(
      ({ kind, name, text }, i) =>
        `### Pesan Flyer ${i + 1} — ${kind}\n**Headline:** "${name}"\n**Dalil:** ${text[1]}\n\n${text[0]}\n`,
    ),
  ].join("\n");
  const n = b.numbers;
  const stats = {
    totals: { posts_7d: n.posts, posts_prev_7d: n.prevPosts, delta_pct: n.deltaPct },
    sentiment: {
      current_pct_negative: n.sentiment.negative,
      current_pct_neutral: n.sentiment.neutral,
      current_pct_positive: n.sentiment.positive,
      baseline_pct_negative: n.baselineNegative,
      delta_pp_negative: n.deltaPpNegative,
    },
    platform_stats: n.platforms.map((p) => ({
      platform: p.key,
      posts: p.posts,
      sentiment: {
        pct_negative: p.sentiment.negative,
        pct_neutral: p.sentiment.neutral,
        pct_positive: p.sentiment.positive,
      },
    })),
    top_topics: n.topics.map((t) => ({ label: t.label, post_count: t.posts, sample_headlines: t.headlines })),
  };
  // The page shows both lists as one; the flyers look for the week's prayer in the second.
  const prayer = (r) => /^(Sahih al-Bukhari (6389|6368|6377)|Riyad as-Salihin 1483|Sahih Muslim (918a|2191c|660a))$/.test(r.source);
  return { md, stats, references: refs(b.references.filter((r) => !prayer(r))), prayers: refs(b.references.filter(prayer)) };
}

async function briefings() {
  const whole = family();
  const evidence = whole.references;
  const rows = [
    ["Sosial & Keluarga", whole.md, whole.stats, evidence, 3],
    ["Ekonomi & Bisnis", published("ekonomi-bisnis"), whole.stats, evidence, 3.1],
    ["Fiqh Pekan Ini", published("fiqh-pekan-ini"), {}, evidence, 2.8],
    ["Tafsir Pekan Ini", published("tafsir-pekan-ini"), {}, evidence, 2.7],
    // An edition of a week ago and one that is no longer listed.
    ["Ekonomi & Bisnis", published("ekonomi-bisnis"), whole.stats, evidence, 7 * 24 + 3],
    ["Sosial & Keluarga", whole.md, whole.stats, evidence, 21 * 24],
  ];
  for (const [theme, md, stats, daleel, hours] of rows) {
    const at = ago(hours);
    await sql`
      INSERT INTO briefings (generated_at, period_start, period_end, summary_md, headline_stats, model, theme_group, daleel_refs, adhkar_refs)
      VALUES (${at}, ${ago(hours + 7 * 24)}, ${at}, ${md}, ${sql.json(stats)}, 'seed', ${theme}, ${sql.json(daleel)}, ${sql.json(whole.prayers)})`;
  }
}

/* ---------- headlines ---------- */
const THEMES = [
  [/hukum|sidang|kematian|showroom/i, "Hukum & Keadilan"],
  [/lingkungan|longsor|tsunami/i, "Lingkungan & Bencana"],
  [/ekonomi/i, "Ekonomi & Bisnis"],
  [/pemerintahan|partai/i, "Pemerintahan & Kebijakan"],
  [/kesehatan/i, "Kesehatan & Kehidupan"],
  [/sosial/i, "Sosial & Keluarga"],
  [/teknologi/i, "Teknologi & AI"],
  [/pendidikan/i, "Pendidikan & SDM"],
];
const QUIET = [
  "Kesehatan & Kehidupan",
  "Pendidikan & SDM",
  "Patologi Sosial Digital",
  "Teknologi & AI",
  "Pekerja & Pertanian Rakyat",
  "Konflik & Geopolitik",
  "Toleransi & Lintas-Iman",
];
async function headlines() {
  const radar = fixture("radar");
  let n = 0;
  const youtube = [...fixture("radar-source.youtube").stories, ...fixture("radar-source.youtube").watched];
  const post = async (p, { platform, theme, topic = null, region = null, views = null, hours = (n * 7.3) % (6 * 24) }) => {
    n++;
    await sql`
      INSERT INTO social_posts (platform, external_id, author, url, text, language, posted_at, created_at, sentiment_label,
        sentiment_score, dawah_opportunity, theme_group, topic_id, region, engagement_views, engagement_likes, engagement_score)
      VALUES (${platform}, ${`seed-${n}`}, ${p.author ?? p.channel ?? "Antara"}, ${p.url}, ${p.title}, 'id', ${ago(hours)}, ${ago(hours)},
        ${p.tone ?? "neutral"}, 0.9, ${0.4 + (n % 5) / 10}, ${theme}, ${topic}, ${region}, ${views && Math.round(views)},
        ${views && Math.round(views / 50)}, ${views && Math.log10(views + 1)})`;
  };
  for (const [i, t] of radar.topics.entries()) {
    const theme = THEMES.find(([fits]) => fits.test(t.name))?.[1] ?? "Lainnya";
    const [{ id }] = await sql`
      INSERT INTO topics (platform, cluster_id, label, keywords, post_count, first_seen, last_seen)
      VALUES ('all', ${i}, ${t.full ?? t.name}, ${t.keywords ?? []}, ${t.posts.length}, ${ago(6 * 24)}, ${ago(2)}) RETURNING id`;
    for (const p of t.posts)
      await post(p, { platform: /youtube/.test(p.url) ? "youtube" : "mainstream", theme, topic: id, region: i % 3 ? null : "sumatera" });
  }
  for (const p of fixture("topic").posts) await post({ ...p, title: p.title }, { platform: "mainstream", theme: "Sosial & Keluarga" });
  for (const p of youtube) await post(p, { platform: "youtube", theme: p.theme ?? "Lainnya", views: p.views ?? 12_000 });
  // The other themes have a quiet week: a few articles and videos, each on other days.
  for (const [i, theme] of QUIET.entries())
    for (const [platform, days] of [["mainstream", [i % 5, i % 5, (i * 3) % 6]], ["youtube", i % 2 ? [(i * 2) % 6] : [(i + 1) % 6, (i + 1) % 6, (i + 1) % 6]]])
      for (const [k, day] of days.entries())
        await post(
          { title: `Contoh kabar ${k + 1} tentang ${theme}`, url: `https://example.com/${platform}/${i}-${k}`, author: "Contoh" },
          { platform, theme, hours: day * 24 + 2 + k },
        );
}

/* ---------- passages for /kitab: looked up by their number, so their vectors mean nothing ---------- */
const COLLECTIONS =
  "quran bukhari muslim riyad_as_salihin bulugh_al_maram tafsir_ibn_kathir bidayat_al_hidayah al_umm al_bidayah_wan_nihayah nashaihul_ibad fiqh_as_sunnah fath_al_muin fath_al_qarib adab_alim_mutaallim aqidah_awam thalathat_al_usul syamail_muhammadiyyah sirah_ibn_hisham hayat_as_sahabah".split(
    " ",
  );
const VERSES = { "QS. Al-Baqara: 153": [2, 153], "QS. Ar-Room: 21": [30, 21], "QS. An-Nisaa: 36": [4, 36], "QS. An-Nisaa: 1": [4, 1] };
async function passages() {
  const url = process.env.QDRANT_URL;
  if (!url) return;
  const put = async (where, body) => {
    const got = await fetch(`${url}${where}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!got.ok) throw new Error(`Qdrant ${where}: ${got.status} ${await got.text()}`);
  };
  for (const name of COLLECTIONS) await put(`/collections/${name}`, { vectors: { size: 4, distance: "Cosine" } });
  const all = [
    ...fixture("kitab.number").answer.passages,
    ...fixture("kitab.results").answer.passages,
    ...fixture("briefing").references.map((r) => ({ citation: r.source, arabic: r.arabic, translation: r.translation, language: "id" })),
  ];
  const points = {};
  for (const [i, p] of all.entries()) {
    const corpus = corpusOf(p.citation);
    if (corpus === "adab_alim_mutaallim") continue;
    const verse = VERSES[p.citation];
    if (corpus === "quran" && !verse) continue;
    const own = verse
      ? { arabic: p.arabic, id: p.translation, en: "", citation_id: p.citation, surah: verse[0], ayah: verse[1] }
      : { ar: p.arabic, ...(p.language === "id" ? { id: p.translation, en: "" } : { en: p.translation }), hadithnumber: 1 };
    (points[corpus] ??= []).push({ id: 1000 + i, vector: [1, i, 0, 1], payload: { ...own, citation_en: p.citation } });
  }
  for (const [name, list] of Object.entries(points)) await put(`/collections/${name}/points?wait=true`, { points: list });
}

/* ---------- people who don't exist ---------- */
async function people() {
  const file = process.env.WALK_SECRETS;
  if (!file) return;
  const secrets = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const { email, password, name, role, status = "approved" } of Object.values(secrets.seeded))
    await sql`
      INSERT INTO users (name, email, email_verified, password_hash, status, role)
      VALUES (${name}, ${email}, now(), ${await hash(password, 10)}, ${status}, ${role})`;
}

await briefings();
await headlines();
await people();
await passages();
const [counts] = await sql`
  SELECT (SELECT count(*) FROM briefings) AS briefings, (SELECT count(*) FROM social_posts) AS posts,
    (SELECT count(*) FROM topics) AS topics, (SELECT count(*) FROM users) AS users`;
console.log("seeded", counts);
/* The migrations enter 17 pictures for flyers under names that were changed or deleted by hand on 28 May 2026, in the repo and
 * in the site's database (commits d1fa14f5 and 3af27490). Those entries go here too; every other one must have its file. */
const RENAMED = /^\/flyer-assets\/photos\/(uploads\/(children-learning|writing-hands)-|mosque-night\.jpg$|open-book\.jpg$)/;
for (const { id, src } of await sql`select id, src from flyer_assets`)
  if (RENAMED.test(src) && !fs.existsSync(path.join(HERE, "../../public", src))) await sql`delete from flyer_assets where id = ${id}`;

await sql.end();
