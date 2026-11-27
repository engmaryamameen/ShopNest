import Link from 'next/link';

export function AdminSearchFocus({ active, clearHref }: { active: boolean; clearHref: string }) {
  if (!active) return null;
  return (
    <div
      className="mb-4 flex items-center gap-3 text-xs text-slate-500"
      aria-label="Search selection"
    >
      <span>Showing selected search result</span>
      <Link
        href={clearHref}
        className="rounded text-[#0077b6] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-[#0077b6]"
      >
        Show all
      </Link>
    </div>
  );
}
