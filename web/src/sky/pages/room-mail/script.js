/* The mailbox under a wide, calm sky. */
export function start(W) {
  W.Ruang.pasang({
    rapat: [1.9, 2.9],
    awan: 1,
    tinggi: 1.5,
    bulanRendah: true,
    // On a phone the moon stands beside the mailbox, not behind it.
    bulanDi: (light, y, w, h, scrolled) => (light === "malam" && w < 760 ? [w * 0.13, h * 0.15 - scrolled] : null),
  });
}
