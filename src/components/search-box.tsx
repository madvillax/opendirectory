import { Search } from "lucide-react";
import { SearchForm } from "./search-form";

interface Props {
  defaultValue?: string;
  size?: "hero" | "page";
  placeholder?: string;
  /** Extra filters to carry along with the query. */
  hidden?: Record<string, string | undefined>;
}

export function SearchBox({ defaultValue, size = "page", placeholder, hidden }: Props) {
  const hero = size === "hero";
  return (
    <SearchForm role="search" className="w-full">
      {hidden &&
        Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <label htmlFor={`q-${size}`} className="sr-only">
        Search apps
      </label>
      <div
        className={`flex items-center gap-3 rounded-xl border border-line bg-paper transition-shadow focus-within:border-ink/60 focus-within:ring-4 focus-within:ring-blue/10 ${
          hero ? "py-1.5 pl-4 pr-1.5 lift" : "py-1 pl-3.5 pr-1"
        }`}
      >
        <Search size={hero ? 19 : 17} strokeWidth={1.7} className="shrink-0 text-muted" aria-hidden="true" />
        <input
          id={`q-${size}`}
          name="q"
          type="search"
          defaultValue={defaultValue}
          autoComplete="off"
          placeholder={placeholder ?? "Search apps, or name one you want to replace"}
          className={`min-w-0 flex-1 bg-transparent outline-none placeholder:text-faint ${hero ? "py-2 text-[1.05rem]" : "py-1.5 text-[0.95rem]"}`}
        />
        <button
          type="submit"
          className={`shrink-0 rounded-lg bg-ink font-medium text-paper transition-opacity hover:opacity-85 ${
            hero ? "px-4 py-2 text-[0.95rem]" : "px-3.5 py-1.5 text-[0.88rem]"
          }`}
        >
          Search
        </button>
      </div>
    </SearchForm>
  );
}
