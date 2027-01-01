/* Ketentuan: what is welcome and what is not, each with its own point of the full text. */
import { bagian } from "@/sky/engine/bagian";
import { ikon } from "@/sky/engine/ikon";
import { choices } from "@/sky/pages/privacy/choose";

export function start(W) {
  ikon(W);
  bagian(W);
  const { $, $$ } = W.Situs,
    { line } = choices(W);
  W.Ruang.pasang({ rapat: [1.9, 2.3], awan: 1, bulanRendah: true });
  W.Ruang.tinta($$(".ayat-tutup, .arti-tutup, .lanjut a"));
  line($("#boleh"));
  line($("#jangan"));
}
