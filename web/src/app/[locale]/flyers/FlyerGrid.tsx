"use client";

/* eslint-disable @next/next/no-img-element */

import { ChevronDown, Download, Eye, X } from "lucide-react";
import { useEffect, useState } from "react";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export type FlyerTileData = {
  id: string;
  headline: string;
  createdAt: string;
  pngUrl: string;
};

type Labels = {
  openLarge: string;
  download: string;
  type: string;
  topic: string;
  all: string;
  empty: string;
};

/**
 * The gallery of /flyers/public: the cards of the week's briefings. The type and topic filters are
 * in the address (?type=…&topic=…) and the server applies them before it cuts the pages, so picking
 * a topic on page 1 finds the cards of page 3 as well.
 */
export function FlyerGrid({
  flyers,
  typeOptions,
  topicOptions,
  selected,
  labels,
}: {
  flyers: FlyerTileData[];
  /** Every type and topic of the whole result, not only of this page. */
  typeOptions: string[];
  topicOptions: string[];
  /** "" = all */
  selected: { type: string; topic: string };
  labels: Labels;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function pick(key: "type" | "topic", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "all") params.delete(key);
    else params.set(key, value);
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2">
        {typeOptions.length > 0 && (
          <FilterSelect
            label={labels.type}
            value={selected.type || "all"}
            onChange={(v) => pick("type", v)}
            allLabel={labels.all}
            options={typeOptions}
          />
        )}
        {topicOptions.length > 0 && (
          <FilterSelect
            label={labels.topic}
            value={selected.topic || "all"}
            onChange={(v) => pick("topic", v)}
            allLabel={labels.all}
            options={topicOptions}
          />
        )}
      </div>

      {flyers.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-hairline bg-white px-6 py-10 text-center text-sm text-ink-faint">
          {labels.empty}
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {flyers.map((flyer) => (
            <FlyerTile key={flyer.id} flyer={flyer} labels={labels} />
          ))}
        </ul>
      )}
    </>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  allLabel,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  allLabel: string;
  options: string[];
}) {
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none rounded-full border border-hairline bg-white py-1.5 pl-3.5 pr-8 text-xs font-semibold text-ink-muted shadow-sm focus:border-forest/50 focus:outline-none focus:ring-2 focus:ring-hairline"
      >
        <option value="all">
          {label}: {allLabel}
        </option>
        {options.map((o) => (
          <option key={o} value={o}>
            {label}: {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
    </div>
  );
}

function FlyerTile({ flyer, labels }: { flyer: FlyerTileData; labels: Labels }) {
  const [zoomed, setZoomed] = useState(false);

  return (
    <li className="overflow-hidden rounded-2xl border border-hairline bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setZoomed(true)}
        aria-label={labels.openLarge}
        className="block aspect-square w-full overflow-hidden bg-paper-deep"
      >
        <img
          src={flyer.pngUrl}
          alt={flyer.headline}
          loading="lazy"
          className="h-full w-full object-cover transition hover:scale-[1.02]"
        />
      </button>
      <div className="space-y-2 p-3">
        <p className="line-clamp-2 text-sm font-semibold text-ink">{flyer.headline}</p>
        <p className="text-[11px] text-ink-faint">
          {new Date(flyer.createdAt).toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setZoomed(true)}
            className="inline-flex items-center gap-1 rounded-full border border-hairline bg-white px-2.5 py-1 text-[11px] font-semibold text-ink-muted hover:bg-paper-deep"
          >
            <Eye className="h-3 w-3" />
            {labels.openLarge}
          </button>
          <a
            href={flyer.pngUrl}
            download={`dakwah-lens-flyer-${flyer.id}.png`}
            className="inline-flex items-center gap-1 rounded-full border border-hairline bg-white px-2.5 py-1 text-[11px] font-semibold text-ink-muted hover:bg-paper-deep"
          >
            <Download className="h-3 w-3" />
            {labels.download}
          </a>
        </div>
      </div>

      {zoomed && (
        <ZoomOverlay
          src={flyer.pngUrl}
          alt={flyer.headline}
          downloadName={`dakwah-lens-flyer-${flyer.id}.png`}
          downloadLabel={labels.download}
          closeLabel={labels.openLarge}
          onClose={() => setZoomed(false)}
        />
      )}
    </li>
  );
}

function ZoomOverlay({
  src,
  alt,
  downloadName,
  downloadLabel,
  closeLabel,
  onClose,
}: {
  src: string;
  alt: string;
  downloadName: string;
  downloadLabel: string;
  closeLabel: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-forest/80 p-4 backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={closeLabel}
        className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink shadow-md transition hover:bg-white"
      >
        <X className="h-5 w-5" />
      </button>
      <div
        className="relative flex max-h-[92vh] max-w-[92vw] flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={src}
          alt={alt}
          className="max-h-[80vh] max-w-[88vw] rounded-2xl shadow-2xl"
        />
        <a
          href={src}
          download={downloadName}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-4 py-2 text-xs font-semibold text-ink shadow-md transition hover:bg-white"
        >
          <Download className="h-3.5 w-3.5" />
          {downloadLabel}
        </a>
      </div>
    </div>
  );
}
