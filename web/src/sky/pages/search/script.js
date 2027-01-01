import { ketik } from "@/sky/engine/ketik";

/* Cari: the field and the results are React's (Search.tsx). This gives them the sky, the light of the hour whenever other
 * results come, and the cursor in the field for whoever came with a keyboard to look for something. */
export function start(W) {
  const S = W.Situs,
    D = document;
  ketik(W);
  W.Ruang.pasang({ rapat: [3, 4], bulanRendah: true });
  W.on(D, "hasil-cari", () => {
    W.Ruang.gambar(S.$("#awal"));
    S.ukur();
  });
  const q = S.$("#q");
  if (!q.value && !location.hash && matchMedia("(hover: hover) and (pointer: fine)").matches)
    q.focus({ preventScroll: true });
}
