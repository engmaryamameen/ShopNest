export function ProductDescriptionPoints({ points }: { points: string[] }) {
  return (
    <ul className="grid grid-cols-1 gap-x-7 gap-y-5 sm:grid-cols-2">
      {points.map((point, index) => (
        <li key={`${index}-${point}`} className="flex items-start gap-3 text-[15px] leading-6 text-slate-900">
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="mt-1 size-4 shrink-0 text-[#1D5DF6]">
            <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.7" />
            <path d="m6.5 10 2.2 2.2 4.8-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>{point}</span>
        </li>
      ))}
    </ul>
  );
}
