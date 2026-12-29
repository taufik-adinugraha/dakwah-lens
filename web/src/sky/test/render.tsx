/* A sky page as the server sends it, for tests: html with all texts, before any script runs. */
import type { ReactNode } from "react";
import { NextIntlClientProvider, type Messages } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";

import messages from "../../../messages/id.json";

export { messages };

export const renderSky = (node: ReactNode) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="id"
      timeZone="Asia/Jakarta"
      messages={messages as unknown as Messages}
      onError={(error) => {
        throw error; // a text that isn't in messages/id.json
      }}
    >
      {node}
    </NextIntlClientProvider>,
  );

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#x27": "'", nbsp: "\u00a0" };

/** What one reads: without tags, spaces made one. */
export const textOf = (html: string) =>
  html
    .replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#?\w+);/g, (all, name: string) => ENTITIES[name] ?? all)
    .replace(/\s+/g, " ")
    .trim();
