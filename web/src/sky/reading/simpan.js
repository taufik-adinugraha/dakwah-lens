/* Save a text on this device: every [data-simpan] button of the page. `ref` is the address it is kept under, `saved` its name and
   first words (ReadingData in ReadingParts.tsx), `kata` what the button says. */
import { changeSaved, readSaved } from "@/lib/saved-readings";

export function simpan(W, { ref, saved, words: kata }) {
  const tombol = W.Situs.$$("[data-simpan]");
  /* what was just let go: for a while the button offers to put it back as it was */
  let lepas = null,
    jamL = 0;
  const rupaS = () => {
    const ada = Object.hasOwn(readSaved(), ref);
    tombol.forEach((b) => {
      b.setAttribute("aria-pressed", ada);
      b.textContent = ada ? kata.saved : lepas ? kata.putBack : kata.save;
    });
  };
  tombol.forEach((b) =>
    W.on(b, "click", (e) => {
      e.stopPropagation();
      const ada = Object.hasOwn(readSaved(), ref) ? readSaved()[ref] : null;
      const ok = changeSaved(ref, ada ? null : (lepas ?? { ...saved, when: Date.now(), kind: "bacaan" }));
      clearTimeout(jamL);
      lepas = ok ? ada : null;
      if (lepas)
        jamL = W.setTimeout(() => {
          lepas = null;
          rupaS();
        }, 8000);
      rupaS();
      if (!ok) b.textContent = kata.cantSave;
    }),
  );
  W.on(window, "storage", rupaS);
  W.on(window, "pageshow", rupaS);
  rupaS();
}
