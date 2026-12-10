import { jsonLdHtml, type Json } from "@/lib/jsonld";

/** A JSON-LD block (lib/jsonld.ts). Data, not script: the CSP and the browser never run it. */
export function JsonLd({ data }: { data: Json | Json[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(data) }} />;
}
