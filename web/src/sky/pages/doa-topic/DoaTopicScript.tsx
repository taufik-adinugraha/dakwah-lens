"use client";

import { baca } from "@/sky/reading/baca";
import { skyScript } from "@/sky/SkyScript";

import { start } from "./script";

export const DoaTopicScript = skyScript((W) => {
  baca(W);
  start(W);
});
