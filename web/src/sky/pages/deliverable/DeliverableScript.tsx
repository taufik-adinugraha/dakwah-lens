"use client";

import { baca } from "@/sky/reading/baca";
import { prompter } from "@/sky/reading/prompter";
import { skyScript } from "@/sky/SkyScript";

export const DeliverableScript = skyScript((W) => {
  baca(W);
  prompter(W);
});
