/**
 * The little line drawing (engine/ikon.js) of a fiqh or tafsir article, found by what its name, title or
 * question speaks of. It only decorates: the name stands under it, and an article about anything else gets
 * a pen or a book.
 */
const ABOUT: readonly [drawing: string, words: RegExp][] = [
  ["gelas", /\b(minum\w*|khamr|khamar|miras|oplosan|alkohol)\b/i],
  ["kabah", /\b(haji|umrah|dam|t[h]?awaf|ka'?bah|[kq]iblat)\b/i],
  ["ramal", /\b(ramal\w*|dukun|zodiak)\b/i],
  ["duarumah", /\b(tetangga|warga|mengungsi|pengungsi)\b/i],
  ["nyamuk", /\bnyamuk\b/i],
  ["timbangan", /\b(adil|keadilan|hakim|pidana)\b/i],
  ["koin", /\b(uang\w*|utang|zakat|riba|harga|upah|gaji|nafkah|bansos|jual|beli|wakaf|sedekah|infak|harta|belanja)\b/i],
  ["berdua", /\b(nikah|menikah|suami|istri|cerai|talak)\b/i],
  ["hati", /\b(ibu|kasih|sayang|cinta|ampun\w*|maaf\w*|damai|perdamaian)\b/i],
  ["rumah", /\b(rumah|keluarga)\b/i],
  ["tangan", /\b(doa|tolong|menolong|sakit|disabilitas)\b/i],
  ["cerah", /\b(kemudahan|kesulitan|sabar|hujan|awan|angin|cuaca)\b/i],
  ["sumur", /\b(air|wudhu|bersuci)\b/i],
  ["gadget", /\b(gadget|digital|internet|media sosial|AI)\b/],
  ["nikmat", /\b(bumi|pohon|tanaman|lingkungan)\b/i],
];

/** One drawing per article, none twice: `texts` holds what each of them says, the most telling words first. */
export function drawingsFor(articles: readonly (readonly (string | null)[])[]): string[] {
  const used = new Set<string>();
  const spare = ["pena", "kisah", "tahukah", "label"];
  return articles.map((texts) => {
    const found = texts
      .flatMap((text) => ABOUT.filter(([, words]) => text && words.test(text)).map(([drawing]) => drawing))
      .find((drawing) => !used.has(drawing));
    const drawing = found ?? spare.find((d) => !used.has(d)) ?? "pena";
    used.add(drawing);
    return drawing;
  });
}
