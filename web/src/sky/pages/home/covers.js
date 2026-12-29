/* The three screens of the ring show the covers of the newest videos. They come from YouTube once the page is there and are put
   side by side in one picture, as engine/orbit.js wants them: three cells of 288x512. The screens are dark glass until
   their cover is there, and stay so when it doesn't come: the ring never waits for YouTube. */
const CELL = 288,
  HIGH = 512;

/** @param {{ cover: string, wide?: boolean }[]} films three, or none
 *  @param {(picture: HTMLCanvasElement) => void} put */
export function drawCovers(films, put) {
  const c = document.createElement("canvas"),
    x = c.getContext("2d");
  c.width = CELL * 3;
  c.height = HIGH;
  const dark = x.createLinearGradient(0, 0, 0, HIGH);
  dark.addColorStop(0, "#16264a");
  dark.addColorStop(1, "#060c1f");
  x.fillStyle = dark;
  x.fillRect(0, 0, c.width, HIGH);
  put(c);
  films.forEach((film, i) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      const w = im.naturalWidth,
        h = im.naturalHeight,
        at = i * CELL;
      if (film.wide) {
        const b = (CELL * h) / w;
        x.drawImage(im, at, (HIGH - b) / 2, CELL, b);
      } else {
        /* YouTube keeps an upright cover whole in the middle of a wide picture; a hair is left out at both sides */
        const b = (h * 5) / 9;
        x.drawImage(im, (w - b) / 2, 0, b, h, at, 0, CELL, HIGH);
      }
      put(c);
    };
    im.src = film.cover;
  });
}
