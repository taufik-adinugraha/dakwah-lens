import { ink } from "./ink";

/* The sky of a page that says one thing: the link from a mail, an address nobody has a page for. */
export function start(W) {
  W.Ruang.pasang({ rapat: [3, 3.1], awan: 1, bulanRendah: true });
  ink(W);
}
