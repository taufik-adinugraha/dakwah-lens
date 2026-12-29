/**
 * Does anything on the page shake while one scrolls? The canvas behind the page (#langit) stands still on
 * the screen and is painted one picture later than the browser scrolls. So whatever has its place in the
 * page (ground, clouds between two parts, a globe, the moon on a phone) must not be painted there: this
 * scrolls a little at many places and names what the canvas moves together with the page. Every page must
 * say "steady". Afterwards the page is stopped, and what stays behind is named too.
 *
 *   node scripts/sky-preview/scroll.mjs about          laptop and phone, afternoon and night
 */
import { openBrowser } from "./browser.mjs";

const open = await openBrowser();
for (const name of process.argv.slice(2))
  for (const size of ["laptop", "phone"])
    for (const light of ["sore", "malam"]) {
      const { page, id } = await open(name, { size, light, wait: 1700 });
      const found = await page.evaluate(async () => {
        const S = document.getElementById("panggung").sky?.Situs;
        if (!S?.lukis) return "no canvas behind the page";
        const H = innerHeight;
        const T = document.documentElement.scrollHeight;
        const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        /** What the canvas painted last: [name, height on the screen, how far it reaches]. */
        const painted = () => {
          const { lapang: l = {}, langit } = S.o ?? {};
          const things = [];
          for (const c of l.awan ?? []) things.push([`cloud ${c.n}`, c.y, c.w * 0.4]);
          for (const b of l.benda ?? []) things.push([b.n ?? "object", b.y, 50]);
          if (l.darat) things.push(["ground", l.darat.y, 60]);
          if (l.mt && l.mtKuat > 0.02 && !l.bulanLuar && langit.mt[1] > 0.02) things.push(["sun or moon", l.mt[1], 20]);
          if (S.bumi && S.bumi.ada > 0 && !S.bumi.lapis) things.push(["globe", S.bumi.y, S.bumi.r]);
          return things;
        };
        const shaking = {};
        const places = [0, 20, 60, 120, 0.3 * H, 0.7 * H, 1.1 * H, 1.6 * H, 2.4 * H, T / 2, T - H - 300, T - H - 60];
        for (const y of places.map(Math.round).filter((y) => y >= 0 && y < T - H - 20)) {
          scrollTo(0, y);
          await frame();
          const before = painted();
          scrollTo(0, y + 16);
          await frame();
          const after = painted();
          const moved = scrollY - y;
          if (moved < 8) continue;
          before.forEach(([what, top, reach], i) => {
            if (after[i]?.[0] !== what) return;
            const speed = (top - after[i][1]) / moved;
            if (speed > 0.9 && speed < 1.1 && after[i][1] > -reach && after[i][1] < H + reach)
              shaking[what] = (shaking[what] ?? 0) + 1;
          });
        }
        return Object.entries(shaking).map(([what, n]) => `${what} x${n}`).join(", ") || "steady";
      });
      const left = await page.evaluate(async () => {
        const stage = document.getElementById("panggung");
        const W = stage.sky;
        if (!W) return "nothing ran";
        W.stop();
        await new Promise((done) => setTimeout(done, 200));
        const canvases = document.querySelectorAll("#panggung *, .lapis, .awan-sela, .bulan-sela, .darat-kaki").length;
        return canvases || stage.sky ? `${canvases} canvases LEFT after stop` : "stops clean";
      });
      console.log(id, found, "·", left);
      await page.close();
    }
process.exit(0);
