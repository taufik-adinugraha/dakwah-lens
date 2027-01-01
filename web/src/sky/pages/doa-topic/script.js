/* Copy and share of one du'a: its Arabic, how it is read, what it means, where it stands, and the way back to it. */
import { copyText } from "@/sky/reading/copy-text";

export function start(W) {
  const { $$ } = W.Situs,
    B = W.B,
    { title, url } = W.data.reading;
  $$(".doa-d").forEach((li) => {
    const alamat = `${url}#${li.id}`,
      salin = (b) => B.salin(`${copyText(li)}\n\n${alamat}`, b);
    W.on(li.querySelector(".salin-d"), "click", (e) => salin(e.currentTarget));
    W.on(li.querySelector(".bagi-d"), "click", async (e) => {
      const b = e.currentTarget;
      if (!navigator.share) return salin(b);
      try {
        await navigator.share({ title, text: copyText(li), url: alamat });
      } catch (err) {
        if (err?.name !== "AbortError") await salin(b);
      }
    });
  });
}
