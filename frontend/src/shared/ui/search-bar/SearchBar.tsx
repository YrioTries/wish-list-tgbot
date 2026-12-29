import { useLayoutEffect, useRef, useState, type KeyboardEventHandler, type RefObject } from "react";
import { Search, X } from "lucide-react";
import type { SearchScope } from "@/shared/lib/search/searchModel";
import styles from "./SearchBar.module.css";

interface SearchContentsProps {
  input: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  label: string;
  placeholder: string;
  id?: string;
  submit?: boolean;
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
}

/** Same field, icon, clear affordance and spacing in every search context. */
function SearchContents({
  input, value, onChange, onClear, label, placeholder, id, submit, onKeyDown,
}: SearchContentsProps) {
  const icon = <Search size={20} strokeWidth={1.8} aria-hidden="true" />;
  return (
    <>
      {submit ? (
        <button type="submit" className={styles.action} aria-label="Искать" title="Искать">
          {icon}
        </button>
      ) : (
        <span className={styles.icon} aria-hidden="true">{icon}</span>
      )}
      <input
        ref={input}
        id={id}
        type="search"
        data-search-input
        enterKeyHint="search"
        autoComplete="off"
        className={styles.input}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {value && (
        <button
          className={styles.clear}
          type="button"
          aria-label="Очистить запрос"
          title="Очистить запрос"
          onClick={() => {
            onClear();
            input.current?.focus();
          }}
        >
          <X size={17} aria-hidden="true" />
        </button>
      )}
    </>
  );
}

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  id?: string;
  className?: string;
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
}

/** Live/local search — intentionally not a form, so it can also be used inside forms. */
export function SearchField({
  value, onChange, label, placeholder = label, id, className, onKeyDown,
}: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div
      className={[styles.bar, className].filter(Boolean).join(" ")}
      data-search-surface
      onClick={(event) => {
        if (event.target === event.currentTarget) input.current?.focus();
      }}
    >
      <SearchContents
        input={input}
        value={value}
        onChange={onChange}
        onClear={() => onChange("")}
        label={label}
        placeholder={placeholder}
        id={id}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}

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
  // Synchronize URL changes before paint, not after the next keystroke.
  useLayoutEffect(() => {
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
      <SearchContents
        input={input}
        value={query}
        onChange={setQuery}
        onClear={() => {
          setQuery("");
          if (scope === "catalog") onSearch("");
        }}
        label={scope === "catalog" ? "Поиск по каталогу" : "Поиск по Wishly"}
        placeholder={scope === "catalog" ? "Название, жанр или тематика" : "Поиск по Wishly"}
        submit
      />
    </form>
  );
}
