/**
 * The light of the page: morning, day, evening or night, by the clock of the reader's own device.
 * It is never named on the screen. The head script (`headScript`) sets it on <html data-cahaya="…">
 * before the first paint, and the engine asks again every half minute, so this is the one place
 * that knows the hours.
 */
export const LIGHTS = ["pagi", "siang", "sore", "malam"] as const;
export type Light = (typeof LIGHTS)[number];

/** [from hour, light]; before the first one it is still night. */
const FROM: readonly (readonly [number, Light])[] = [
  [5, "pagi"],
  [10, "siang"],
  [16, "sore"],
  [18.5, "malam"],
];

/** The light at an hour of the day (18.5 = 18.30). */
export function lightAt(hour: number): Light {
  let light: Light = "malam";
  for (const [from, name] of FROM) if (hour >= from) light = name;
  return light;
}

/** `?cahaya=malam` in the address wins over the clock: to look at a page in every light. */
export function lightNow(search: string = location.search, now: Date = new Date()): Light {
  const asked = new URLSearchParams(search).get("cahaya");
  if (LIGHTS.includes(asked as Light)) return asked as Light;
  return lightAt(now.getHours() + now.getMinutes() / 60);
}

/** The colour of the browser's bar: the top of the sky (`--l-atas` in styles/lapang.css). */
export const BAR_COLOUR: Record<Light, string> = {
  pagi: "#394aa7",
  siang: "#0b42a0",
  sore: "#1d2062",
  malam: "#070b27",
};

/**
 * The script in the head, as text. It runs before anything is drawn:
 * the light, the class `hidup` (= scripts work: buttons and moving parts take their place at once
 * instead of jumping there later), and the colour of the browser's bar. If the engine doesn't start
 * within eight seconds, `hidup` goes away again and the page is the one a reader without scripts gets.
 */
export function headScript(): string {
  const hours = JSON.stringify(FROM);
  const colours = JSON.stringify(BAR_COLOUR);
  return (
    `(function(d){var e=d.documentElement,q=/[?&]cahaya=(${LIGHTS.join("|")})(?![^&#])/.exec(location.search),` +
    `n=new Date,h=n.getHours()+n.getMinutes()/60,c="malam";` +
    `if(q)c=q[1];else ${hours}.forEach(function(f){if(h>=f[0])c=f[1]});` +
    `e.dataset.cahaya=c;e.classList.add("hidup");` +
    `var m=d.createElement("meta");m.name="theme-color";m.content=${colours}[c];d.head.appendChild(m);` +
    `setTimeout(function(){if(!e.classList.contains("siap")&&!e.classList.contains("tanpa-gl"))e.classList.remove("hidup")},8000)` +
    `})(document)`
  );
}
