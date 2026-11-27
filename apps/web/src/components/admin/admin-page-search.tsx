'use client';

import { SearchIcon } from '@/assets/icons';
import { useAdminSearch } from './use-admin-search';
import { AdminSearchResults } from './admin-search-results';

export function AdminPageSearch(props: { isSuperAdmin: boolean; demoEnabled: boolean }) {
  const search = useAdminSearch(props);
  return (
    <div
      ref={search.root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) search.close();
      }}
      className="relative w-[340px] min-w-0 max-w-full max-[1100px]:w-56 max-[900px]:col-start-2 max-[900px]:col-end-5 max-[900px]:row-start-2 max-[900px]:w-full max-[900px]:pl-2"
    >
      <label className="group flex h-10 items-center gap-1.5 rounded-full bg-[#f5f7f9] p-1.5 font-lato transition-[background-color,box-shadow,border-color] duration-200 ease-out focus-within:bg-white focus-within:shadow-[0_0_0_2px_#fff,0_0_0_3px_#cbd5e1,0_4px_12px_rgb(15_23_42/10%)] motion-reduce:transition-none max-[900px]:rounded-xl max-[900px]:border max-[900px]:border-slate-200 max-[900px]:bg-white">
        <input
          ref={search.input}
          type="search"
          role="combobox"
          autoComplete="off"
          maxLength={80}
          aria-label="Search admin"
          aria-autocomplete="list"
          aria-expanded={search.visible}
          aria-controls={search.visible ? search.listId : undefined}
          aria-activedescendant={
            search.visible && search.active >= 0 ? `${search.listId}-${search.active}` : undefined
          }
          placeholder="Search admin…"
          value={search.query}
          onChange={(event) => search.change(event.target.value)}
          onFocus={search.focus}
          onKeyDown={search.keyDown}
          className="h-7 min-w-0 flex-1 rounded-full border-0 bg-transparent px-4 text-sm text-[#232b34] outline-none placeholder:text-slate-500 max-[700px]:px-3"
        />
        <SearchIcon
          aria-hidden="true"
          className="mr-1 size-5 shrink-0 text-slate-500 [&_path]:stroke-current"
        />
      </label>
      <AdminSearchResults search={search} />
    </div>
  );
}
