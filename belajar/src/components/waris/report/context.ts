"use client";

import { createContext, useContext, type MouseEvent } from "react";

import type { DalilCard } from "@/lib/waris/report";

/** Every dalil card of the current report, by record id (for "Lihat dalil" links). */
export const CardsContext = createContext<ReadonlyMap<string, DalilCard>>(new Map());

export function useCards(): ReadonlyMap<string, DalilCard> {
  return useContext(CardsContext);
}

/** DOM id of a dalil card ("dalil-Q-4-11"). */
export const cardAnchor = (id: string) => `dalil-${id.replace(/[^A-Za-z0-9_-]+/g, "-")}`;

/** The table of shares, and the "Dasar" link of one heir in it. */
export const TABLE_ID = "tabel";
export const DASAR_LINK = "tabel-";

const smooth = (): ScrollBehavior => {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  } catch {
    return "smooth";
  }
};

/** Back from "Dasar bagian …" to the table, with the focus on the link the reader came from. */
export function backToTable(e: MouseEvent<HTMLAnchorElement>, anchor: string) {
  const table = document.getElementById(TABLE_ID);
  if (!table) return;
  e.preventDefault();
  table.scrollIntoView({ behavior: smooth(), block: "start" });
  document.getElementById(`${DASAR_LINK}${anchor}`)?.focus({ preventScroll: true });
}

/** Take the reader to a place on the page (the numbers after "Hitung dalam rupiah", or the reason there are none). */
export function goTo(id: string, block: ScrollLogicalPosition = "start") {
  document.getElementById(id)?.scrollIntoView({ behavior: smooth(), block });
}

/**
 * Follow an in-report link without touching location.hash (a share link's answers live in the
 * hash, plan D9): open every enclosing <details>, scroll there, and move focus to it.
 */
export function revealTarget(e: MouseEvent<HTMLAnchorElement>, id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  for (let p: HTMLElement | null = el; p; p = p.parentElement) {
    if (p instanceof HTMLDetailsElement) p.open = true;
  }
  el.scrollIntoView({ behavior: smooth(), block: "start" });
  const target = el instanceof HTMLDetailsElement ? el.querySelector("summary") : el;
  if (target instanceof HTMLElement) target.focus({ preventScroll: true });
}
