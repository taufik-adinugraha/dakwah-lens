import type { ReactNode } from "react";

import { CardSound } from "@/components/kosakata/CardSound";

/** The Kosakata pages: a card plays its word when it opens, and the tap that opens it lets it (CardSound). */
export default function KosakataLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <CardSound />
    </>
  );
}
