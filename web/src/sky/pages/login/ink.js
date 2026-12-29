/* The texts of the login pages that stand in the open sky and take their colour from it. The scene changes without a new
   page, so they are looked up again whenever something else is drawn. */
const IN_THE_SKY =
  ".keadaan h1, .keadaan > p, .keadaan .tenang, .keadaan .isian-s, .keadaan .salah-s, .satu-guna p, .gratis";

export function ink(W) {
  const { $, $$, ukur } = W.Situs,
    known = new WeakSet();
  const look = () => {
    const fresh = $$(IN_THE_SKY).filter((e) => !known.has(e));
    fresh.forEach((e) => known.add(e));
    if (fresh.length) W.Ruang.tinta(fresh);
  };
  look();
  new W.MutationObserver(() => {
    look();
    ukur();
  }).observe($("main"), { childList: true, subtree: true });
}
