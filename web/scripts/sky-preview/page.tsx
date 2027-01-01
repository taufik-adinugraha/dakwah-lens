/* What `(sky)/layout.tsx` puts around a page, with example data instead of session and database. */
import type { ComponentType } from "react";
import { NextIntlClientProvider, type Messages } from "next-intl";

import { Frame, type FrameProps } from "@/sky/chrome/Frame";
import { SkyHtml } from "@/sky/chrome/SkyHtml";
import { fontClasses } from "@/sky/fonts";

type Data = Omit<FrameProps, "children" | "now"> & {
  path: string;
  now?: string;
  props: Record<string, unknown>;
  messages: Messages;
};

export function Page({ View, data }: { View: ComponentType<Record<string, unknown>>; data: Data }) {
  const { visitor, notice, flash, deploy, props, messages, now = "2026-12-29T09:00:00Z" } = data;
  return (
    <SkyHtml lang="id" fonts={fontClasses}>
      <NextIntlClientProvider locale="id" messages={messages} timeZone="Asia/Jakarta">
        <Frame visitor={visitor} notice={notice} flash={flash} deploy={deploy} now={Date.parse(now)}>
          <View {...props} />
        </Frame>
      </NextIntlClientProvider>
    </SkyHtml>
  );
}
