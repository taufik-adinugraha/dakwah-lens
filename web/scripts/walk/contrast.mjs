/**
 * How well words can be read where they stand. The screen is photographed with and without their letters (the shadow
 * stays): where the two differ, the second shows what lies behind a letter. Gives `[words, contrast]` for everything that
 * matches and can be seen, the contrast being that of the poorest tenth; 4.5 is what WCAG asks for text of this size.
 */
export async function contrasts(page, selector) {
  const words = await page.evaluate((css) => {
    const seen = [...document.querySelectorAll(css)].filter((e) => getComputedStyle(e).opacity > 0.9 && e.textContent.trim());
    return seen.map((e) => {
      const range = document.createRange();
      range.selectNodeContents(e);
      const { left: x, top: y, width, height } = range.getBoundingClientRect();
      return { text: e.textContent.trim(), colour: getComputedStyle(e).color, x, y, width, height };
    });
  }, selector);
  if (!words.length) return [];
  // Only the part of the screen with the words in it.
  const x = Math.floor(Math.min(...words.map((w) => w.x)));
  const y = Math.floor(Math.min(...words.map((w) => w.y)));
  const clip = { x, y, width: Math.ceil(Math.max(...words.map((w) => w.x + w.width)) - x), height: Math.ceil(Math.max(...words.map((w) => w.y + w.height)) - y) };
  const letters = (colour) =>
    page.evaluate((css, c) => document.querySelectorAll(css).forEach((e) => e.style.setProperty("-webkit-text-fill-color", c)), selector, colour);
  const [left, top] = await page.evaluate(() => [scrollX, scrollY]);
  const picture = () => page.screenshot({ encoding: "base64", type: "png", clip: { ...clip, x: x + left, y: y + top }, captureBeyondViewport: false });
  const written = await picture();
  await letters("transparent");
  const blank = await picture();
  await letters("");
  return page.evaluate(
    async (pictures, all, part) => {
      const [on, off] = await Promise.all(
        pictures.map(async (png) => {
          const image = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))]));
          const g = new OffscreenCanvas(image.width, image.height).getContext("2d", { willReadFrequently: true });
          g.drawImage(image, 0, 0);
          return g;
        }),
      );
      const scale = on.canvas.width / part.width;
      const light = (colour) => {
        const [r, g, b] = [...colour].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      // Any way of writing a colour, as the browser paints it.
      const pen = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
      return all.map(({ text, colour, x, y, width, height }) => {
        pen.fillStyle = colour;
        pen.fillRect(0, 0, 1, 1);
        const own = light(pen.getImageData(0, 0, 1, 1).data.subarray(0, 3));
        const [a, b] = [on, off].map((g) => g.getImageData((x - part.x) * scale, (y - part.y) * scale, Math.max(1, width * scale), Math.max(1, height * scale)).data);
        const each = [];
        for (let i = 0; i < a.length; i += 4) {
          if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) < 90) continue;
          const behind = light(b.subarray(i, i + 3));
          each.push((Math.max(own, behind) + 0.05) / (Math.min(own, behind) + 0.05));
        }
        each.sort((p, q) => p - q);
        // Letters that change nothing can't be seen at all.
        return [text, each.length < 20 ? 1 : Number(each[Math.floor(each.length / 10)].toFixed(1))];
      });
    },
    [written, blank],
    words,
    clip,
  );
}
