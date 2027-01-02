import { bagian } from "@/sky/engine/bagian";

export function start(W) {
  // a link to a du'a of the page that stood here before: on to where it is now
  const baru = W.data.old[decodeURIComponent(location.hash.slice(1))];
  if (baru) {
    const bahasa = /^\/(id|en)(?=\/)/.exec(location.pathname)?.[0] ?? "";
    location.replace(bahasa + baru);
    return;
  }
  bagian(W);
}
