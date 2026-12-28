import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { SearchScope } from "@/shared/lib/search/searchModel";
import styles from "./SearchBar.module.css";

interface SearchBarProps {
  initialQuery?: string;
  scope?: SearchScope;
  onSearch: (query: string) => void;
}

export function SearchBar({
  initialQuery = "",
  scope = "global",
  onSearch,
}: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);
  return (
    <form
      className={styles.bar}
      data-search-surface
      data-scope={scope}
      role="search"
      aria-label={scope === "catalog" ? "Поиск в каталоге" : "Глобальный поиск"}
      onClick={(event) => {
        if (event.target === event.currentTarget) input.current?.focus();
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const clean = query.trim();
        setQuery(clean);
        if (!clean) input.current?.focus();
        onSearch(clean);
      }}
    >
      <button
        type="submit"
        className={styles.action}
        aria-label="Искать"
        title="Искать"
      >
        <Search size={20} strokeWidth={1.8} aria-hidden="true" />
      </button>
      <input
        ref={input}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        className={styles.input}
        aria-label={
          scope === "catalog" ? "Поиск по каталогу" : "Поиск по Wishly"
        }
        placeholder={
          scope === "catalog"
            ? "Название, жанр или тематика"
            : "Поиск по Wishly"
        }
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {query && (
        <button
          className={styles.clear}
          type="button"
          aria-label="Очистить запрос"
          title="Очистить запрос"
          onClick={() => {
            setQuery("");
            if (scope === "catalog") onSearch("");
            input.current?.focus();
          }}
        >
          <X size={17} aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
