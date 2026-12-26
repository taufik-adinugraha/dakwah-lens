"use client";

import { useEffect } from "react";

import { openedBriefing } from "@/lib/briefing-record";
import { changeBriefingRecord } from "@/lib/use-stored";

/** Remembers in this browser that a briefing, or one part of it, was opened. Draws nothing. */
export function BriefingOpened({ slug, name, part = null }: { slug: string; name: string; part?: string | null }) {
  useEffect(() => {
    changeBriefingRecord((rec) => openedBriefing(rec, { slug, name, part }, Date.now()));
  }, [slug, name, part]);
  return null;
}
