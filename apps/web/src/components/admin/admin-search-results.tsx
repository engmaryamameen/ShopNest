'use client';

import { ADMIN_SEARCH_GROUPS, type useAdminSearch } from './use-admin-search';

type SearchState = ReturnType<typeof useAdminSearch>;
export function AdminSearchResults({ search }: { search: SearchState }) {
  if (!search.visible) return null;
  const groups = Object.keys(ADMIN_SEARCH_GROUPS) as Array<keyof typeof ADMIN_SEARCH_GROUPS>;
  return (
    <div className="absolute top-[calc(100%+8px)] right-0 z-50 max-h-[min(65dvh,480px)] w-[min(520px,calc(100vw-32px))] overflow-y-auto rounded-xl border border-[#e3e7eb] bg-white p-2 shadow-[0_12px_32px_rgb(15_23_42/14%)]">
      <div
        id={search.listId}
        role="listbox"
        aria-label="Admin search results"
        aria-busy={search.loading}
      >
        {groups.map((kind) => {
          const items = search.matches.filter((item) => item.kind === kind);
          return items.length > 0 ? (
            <div
              key={kind}
              role="group"
              aria-label={ADMIN_SEARCH_GROUPS[kind]}
              className="mb-1 last:mb-0"
            >
              <p
                aria-hidden="true"
                className="px-3 pt-2 pb-1 text-[11px] font-medium text-slate-500"
              >
                {ADMIN_SEARCH_GROUPS[kind]}
              </p>
              {items.map((item) => {
                const index = search.matches.indexOf(item);
                return (
                  <button
                    key={`${kind}:${item.id}`}
                    id={`${search.listId}-${index}`}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={search.active === index}
                    title={item.title}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => search.select(item)}
                    className={`block w-full rounded-lg px-3 py-2 text-left hover:bg-[#f0f6fa] focus-visible:outline-2 focus-visible:outline-[#0077b6] ${search.active === index ? 'bg-[#edf5fa]' : 'bg-white'}`}
                  >
                    <span className="block truncate text-[13px] font-medium text-slate-800">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-slate-500">
                      {item.description}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null;
        })}
      </div>
      {search.loading && (
        <p role="status" className="px-3 py-3 text-xs text-slate-500">
          Searching records…
        </p>
      )}
      {search.error && (
        <div className="flex items-center justify-between gap-3 px-3 py-3 text-xs text-slate-500">
          <span role="status">Records couldn’t be searched.</span>
          <button
            type="button"
            onClick={search.retry}
            onMouseDown={(event) => event.preventDefault()}
            className="rounded px-2 py-1 font-medium text-[#0077b6] focus-visible:outline-2 focus-visible:outline-[#0077b6]"
          >
            Try again
          </button>
        </div>
      )}
      {!search.loading && !search.error && search.matches.length === 0 && (
        <p role="status" className="px-3 py-4 text-sm text-slate-500">
          {search.term.length < 2
            ? 'Type at least 2 characters to search records.'
            : 'No matches found.'}
        </p>
      )}
    </div>
  );
}
