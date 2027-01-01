/* src/sky/messages.tsx without Next: the page has all texts already. */
import type { ReactNode } from "react";

export const WithMessages = ({ children }: { names: readonly string[]; children: ReactNode }) => children;
