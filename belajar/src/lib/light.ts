/**
 * The light of the page: morning, day, evening or night, by the clock of the visitor's own device
 * (owner 2026-12-29). It is never named on the screen. The script in the head (app/[locale]/layout.tsx)
 * puts it on <html data-cahaya="…"> before the first paint, SkyClock keeps it right while the page stays
 * open, and app/light.css holds the colours of each.
 *
 * The main site has the same four lights at the same hours and under the same attribute
 * (web/src/sky/light.ts): walking from one app to the other, the sky must not jump. The two apps share no
 * code, so scripts/check-token-parity.mjs compares the hours.
 */
export const LIGHTS = ["pagi", "siang", "sore", "malam"] as const;
export type Light = (typeof LIGHTS)[number];

/** [from hour, light]; before the first one it is still night. */
export const FROM: readonly (readonly [number, Light])[] = [
  [5, "pagi"],
  [10, "siang"],
  [16, "sore"],
  [18.5, "malam"],
];

/** The colour of the browser's own bar: the top of the sky (--sky-1 in app/light.css). */
export const BAR_COLOUR: Record<Light, string> = {
  pagi: "#2a1f70",
  siang: "#072c6b",
  sore: "#2b1858",
  malam: "#040a24",
};

/** The light at an hour of the day (18.5 = 18.30). */
export function lightAt(hour: number): Light {
  let light: Light = "malam";
  for (const [from, name] of FROM) if (hour >= from) light = name;
  return light;
}

/** `?cahaya=malam` in the address wins over the clock: to look at a page in every light. */
export function lightNow(search: string = window.location.search, now: Date = new Date()): Light {
  const asked = new URLSearchParams(search).get("cahaya");
  return LIGHTS.find((l) => l === asked) ?? lightAt(now.getHours() + now.getMinutes() / 60);
}

/** Puts a light on the page. light.css fades from the old one to the new one. */
export function applyLight(light: Light, doc: Document = document): void {
  if (doc.documentElement.dataset.cahaya === light) return;
  doc.documentElement.dataset.cahaya = light;
  doc.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR_COLOUR[light]);
}

/** The head's script, as text: it runs before anything is drawn, so no page shows the wrong light first. */
export const LIGHT_SCRIPT =
  `(function(d){var e=d.documentElement,c="malam";try{var q=/[?&]cahaya=(${LIGHTS.join("|")})(?![^&#])/.exec(location.search),` +
  `n=new Date,h=n.getHours()+n.getMinutes()/60;if(q)c=q[1];else ${JSON.stringify(FROM)}.forEach(function(f){if(h>=f[0])c=f[1]})}catch(x){}` +
  `e.dataset.cahaya=c;var m=d.createElement("meta");m.name="theme-color";m.content=${JSON.stringify(BAR_COLOUR)}[c];d.head.appendChild(m)})(document);`;
