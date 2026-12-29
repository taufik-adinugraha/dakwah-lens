import { Link } from "@/i18n/navigation";

export function HubHeading({ title, more }: { title: string; more?: { href: string; label: string } }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <h2 className="text-balance font-display text-[clamp(1.55rem,3vw,2rem)] font-semibold leading-[1.15] tracking-[-0.012em]">
        {title}
      </h2>
      {more && (
        <Link
          href={more.href}
          className="inline-flex min-h-11 items-center text-[15px] font-semibold text-forest underline-offset-4 hover:underline"
        >
          {more.label}
        </Link>
      )}
    </div>
  );
}
