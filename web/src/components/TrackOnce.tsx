"use client";

import { useEffect } from "react";

import type { ActivityEvent } from "@/lib/activity";
import { track } from "@/lib/track";

/** Counts that this part of a page was shown, e.g. a search without a result. */
export function TrackOnce({ event, target }: { event: ActivityEvent; target: string }) {
  useEffect(() => track(event, target), [event, target]);
  return null;
}
