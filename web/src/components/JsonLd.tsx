/**
 * Renders a JSON-LD structured-data block. Google reads
 * `<script type="application/ld+json">` from the SSR HTML. `data` may be a
 * single schema object or an array of them. Allowed under our CSP because
 * `script-src` includes 'unsafe-inline' (and ld+json is inert data, not
 * executed script).
 */
export function JsonLd({
  data,
}: {
  data: Record<string, unknown> | Array<Record<string, unknown>>;
}) {
  return (
    <script
      type="application/ld+json"
      // "<" is escaped so no text in it can close the script: a video's
      // title and description come from YouTube, not from our own DB.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
