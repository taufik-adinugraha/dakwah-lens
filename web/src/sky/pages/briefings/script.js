/* /briefings: the week's objects (stage.js), its numbers (numbers.js), the two books in their light (light_books.js). */
import { batang } from "@/sky/engine/batang";
import { ikon } from "@/sky/engine/ikon";

import { lightBooks } from "./light_books";
import { numbers } from "./numbers";
import { stage } from "./stage";

export function start(W) {
  ikon(W);
  batang(W);
  const { $, $$, TENANG } = W.Situs;
  const graphs = numbers(W);
  W.Ruang.tinta([$("#nama"), ...$$(".jenis a span, .jaga")].filter(Boolean));
  W.Ruang.pasang({
    rapat: [2.0, 5],
    bulanRendah: true,
    lukis: (_, dt) => graphs.draw(W.Ruang.jam, dt),
  });

  /* the way into the briefing follows the object in the middle */
  const name = $("#h-brif");
  let shown = null;
  stage(W, {
    onTheme(theme) {
      if (!theme || theme === shown) return;
      shown = theme;
      graphs.show(theme.tone);
      name.textContent = name.dataset.kata.replace("{theme}", theme.name);
      const threads = $("#benang");
      threads.textContent = theme.threads;
      threads.hidden = !theme.threads;
      $("#ke-pekan").href = $(".nada-r").href = theme.href;
      for (const a of $$(".isi-b a")) a.href = `${theme.href}#${a.dataset.b}`;
    },
  });

  /* the scroll opens when it is reached */
  const scroll = $("#lembar");
  if (scroll) {
    if (TENANG || !window.IntersectionObserver) scroll.classList.remove("tutup");
    else
      new W.IntersectionObserver(
        (e, o) => {
          if (!e.some((x) => x.isIntersecting)) return;
          scroll.classList.remove("tutup");
          o.disconnect();
        },
        { rootMargin: "0px 0px -26% 0px" },
      ).observe(scroll);
  }

  lightBooks(W);
  void stillWarm(W, $(".hangat"));
}

/**
 * "Diskusi kamu masih hangat": somebody who wrote in a campus room (its page keeps that on this device, as `dl_watched`)
 * is told when others have written there since. At most one room, the newest; closed, it stays away for this visit.
 */
async function stillWarm(W, note) {
  const CLOSED = "dl_nudge_dismissed:";
  try {
    const mine = JSON.parse(localStorage.getItem("dl_watched") || "{}"),
      slugs = Object.keys(mine);
    if (!note || !slugs.length) return;
    const answer = await fetch(`/api/m/rooms/activity?slugs=${encodeURIComponent(slugs.join(","))}`, {
      cache: "no-store",
    });
    if (!answer.ok || !W.alive) return;
    const { rooms } = await answer.json();
    const [room] = rooms
      .map((r) => ({ slug: r.slug, total: r.approvedTotal, at: Date.parse(r.lastActivityAt ?? "") }))
      // A minute in hand: the reader's own words also count as news.
      .filter((r) => r.at > (mine[r.slug] ?? 0) + 60_000 && !(+sessionStorage.getItem(CLOSED + r.slug) >= r.at))
      .sort((a, b) => b.at - a.at);
    if (!room) return;
    const count = note.querySelector("[data-kata]");
    count.textContent = count.dataset.kata.replace("{count}", room.total);
    const link = note.querySelector("a");
    link.href = link.href.replace(/discussions$/, `m/${room.slug}`);
    note.hidden = false;
    W.on(note.querySelector("button"), "click", () => {
      note.hidden = true;
      sessionStorage.setItem(CLOSED + room.slug, String(room.at));
    });
  } catch {
    /* no storage, no connection: nothing to tell */
  }
}
