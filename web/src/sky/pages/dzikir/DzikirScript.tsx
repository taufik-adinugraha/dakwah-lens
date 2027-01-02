"use client";

import { baca } from "@/sky/reading/baca";
import { skyScript } from "@/sky/SkyScript";

import { start } from "./script";

export const DzikirScript = skyScript((W) => {
  baca(W);
  start(W);
});
