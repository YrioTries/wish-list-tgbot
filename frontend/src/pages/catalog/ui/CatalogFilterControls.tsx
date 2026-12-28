import {
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  SlidersHorizontal,
  RotateCcw,
  X,
  ChevronDown,
  Search,
} from "lucide-react";
import { TopicChip, TopicRail } from "@/shared/ui/topic-chip/TopicChip";
import { series } from "@/features/social/series";
import { searchInterests } from "@/shared/lib/interests/interestModel";
import {
  type CatalogFilters,
  type FilterGroup,
  FILTER_GROUPS,
  catalogFilterCount,
  emptyCatalogFilters,
  franchiseAncestors,
  normalizeCatalogFilters,
  toggleCatalogFilter,
} from "@/entities/catalog/model/catalogFilterModel";
import { filterOptions, groupLabels } from "../model/catalogFilterConfig";
import styles from "./CatalogPage.module.css";
import s from "@/shared/ui/discovery/Discovery.module.css";

export function FilterGroupControl({
  group,
  filters,
  onChange,
  all = true,
  query = "",
}: {
  group: FilterGroup;
  filters: CatalogFilters;
  onChange: (group: FilterGroup, value: string) => void;
  all?: boolean;
  query?: string;
}) {
  const selected = filters[group];
  const matches = searchInterests(filterOptions[group], query);
  const visible = new Set(matches);
  if (group === "franchise" && query.trim()) {
    // Keep parent context for a matched child, and descendants of a matching parent.
    for (const value of matches) {
      for (const parent of franchiseAncestors(value, series))
        visible.add(parent);
    }
    for (const item of series) {
      if (
        franchiseAncestors(item.name, series).some((parent) =>
          matches.includes(parent),
        )
      )
        visible.add(item.name);
    }
  }
  function chip(value: string) {
    const inherited =
      group === "franchise" &&
      franchiseAncestors(value, series).some((parent) =>
        selected.includes(parent),
      );
    return (
      <TopicChip
        key={value}
        kind={group}
        label={value}
        pressed={selected.includes(value) || inherited}
        disabled={inherited}
        title={inherited ? "Включено родительской франшизой" : undefined}
        onClick={() => onChange(group, value)}
      />
    );
  }
  const nested = group === "franchise" && series.some((f) => f.parent);
  function branch(parent: string, visited: Set<string>) {
    if (visited.has(parent) || !visible.has(parent)) return null;
    const seen = new Set([...visited, parent]);
    const children = series.filter(
      (item) => item.parent === parent && visible.has(item.name),
    );
    return (
      <div key={parent} className={styles.franchiseBranch}>
        {chip(parent)}
        {!!children.length && (
          <div className={styles.franchiseChildren}>
            {children.map((item) => branch(item.name, seen))}
          </div>
        )}
      </div>
    );
  }
  return (
    <TopicRail label={groupLabels[group]} wrap>
      {all && !query.trim() && (
        <TopicChip
          kind={group}
          label="Все"
          pressed={!selected.length}
          onClick={() => onChange(group, "")}
        />
      )}
      {nested ? (
        <div className={styles.franchiseTree}>
          {series
            .filter(
              (item) =>
                !item.parent || !series.some((f) => f.name === item.parent),
            )
            .map((item) => branch(item.name, new Set()))}
        </div>
      ) : (
        matches.map(chip)
      )}
      {!matches.length && (
        <span className={styles.noFilterMatches} role="status">
          Ничего не найдено
        </span>
      )}
    </TopicRail>
  );
}

function FilterAccordion({
  group,
  filters,
  onChange,
  searchSession,
}: {
  group: FilterGroup;
  filters: CatalogFilters;
  onChange: (group: FilterGroup, value: string) => void;
  searchSession: number;
}) {
  const panelId = useId();
  const headingId = useId();
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [previousSession, setPreviousSession] = useState(searchSession);
  if (searchSession !== previousSession) {
    setPreviousSession(searchSession);
    setQuery("");
  }
  const selected = filters[group];
  const count = selected.length;
  const searchable = group === "theme" || group === "franchise";
  return (
    <section className={styles.accordion} aria-labelledby={headingId}>
      <h3 id={headingId}>
        <button
          className={styles.accordionTrigger}
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setExpanded((current) => !current)}
        >
          <span className={styles.accordionText}>
            <span className={styles.accordionTitle}>{groupLabels[group]}</span>
            {!expanded && count > 0 && (
              <span className={styles.accordionSummary}>
                {selected.slice(0, 3).join(", ")}
                {count > 3 ? ` · +${count - 3}` : ""}
              </span>
            )}
          </span>
          {count > 0 && (
            <span
              className={styles.accordionCount}
              aria-label={`Выбрано: ${count}`}
            >
              {count}
            </span>
          )}
          <ChevronDown
            className={styles.accordionChevron}
            size={19}
            aria-hidden="true"
          />
        </button>
      </h3>
      <div id={panelId} className={styles.accordionContent} hidden={!expanded}>
        {searchable && (
          <label className={styles.sectionSearch} data-search-surface>
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              aria-label={group === "theme" ? "Поиск тематик" : "Поиск франшиз"}
              placeholder="Поиск…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button
                type="button"
                aria-label="Очистить поиск в секции"
                onClick={() => setQuery("")}
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </label>
        )}
        <FilterGroupControl
          group={group}
          filters={filters}
          onChange={onChange}
          query={query}
        />
      </div>
    </section>
  );
}

export function CatalogFiltersButton({
  filters,
  onApply,
  openRef,
}: {
  filters: CatalogFilters;
  onApply: (value: CatalogFilters) => void;
  openRef: RefObject<(() => void) | null>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [opened, setOpened] = useState(false);
  const [draft, setDraft] = useState(filters);
  const [searchSession, setSearchSession] = useState(0);
  const count = catalogFilterCount(filters);
  const open = () => {
    setDraft(filters);
    setSearchSession((current) => current + 1);
    dialog.current?.showModal();
    setOpened(true);
  };
  useImperativeHandle(openRef, () => open, [filters]);
  function close() {
    dialog.current?.close();
  }
  function toggle(group: FilterGroup, value: string) {
    setDraft((current) =>
      normalizeCatalogFilters(
        toggleCatalogFilter(current, group, value),
        filterOptions,
        series,
      ),
    );
  }
  return (
    <>
      <button
        className={s.primary + " " + styles.filterButton}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={opened}
        onClick={open}
      >
        <SlidersHorizontal size={17} aria-hidden="true" /> Фильтры
        {!!count && (
          <span
            className={styles.filterCount}
            aria-label={`Выбрано фильтров: ${count}`}
          >
            {count}
          </span>
        )}
      </button>
      <dialog
        ref={dialog}
        className={styles.filterDialog}
        aria-labelledby={title}
        onClose={() => setOpened(false)}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const rect = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            close();
        }}
      >
        <div className={styles.filterDialogBody}>
          <header className={styles.filterHeader}>
            <h2 id={title}>Фильтры</h2>
            <button
              className={styles.iconControl}
              type="button"
              aria-label="Закрыть фильтры"
              onClick={close}
            >
              <X size={21} />
            </button>
          </header>
          <div className={styles.filterGroups}>
            {FILTER_GROUPS.map((group) => (
              <FilterAccordion
                key={group}
                group={group}
                filters={draft}
                onChange={toggle}
                searchSession={searchSession}
              />
            ))}
          </div>
          <footer className={styles.filterFooter}>
            <button
              type="button"
              className={s.button}
              onClick={() => {
                setDraft(emptyCatalogFilters());
                setSearchSession((current) => current + 1);
              }}
              disabled={!catalogFilterCount(draft)}
            >
              Сбросить
            </button>
            <button
              type="button"
              className={s.primary}
              onClick={() => {
                onApply(draft);
                close();
              }}
            >
              Применить
            </button>
          </footer>
        </div>
      </dialog>
    </>
  );
}

export function ActiveCatalogFilters({
  filters,
  onRemove,
  onReset,
  onOpen,
}: {
  filters: CatalogFilters;
  onRemove: (group: FilterGroup, value: string) => void;
  onReset: () => void;
  onOpen: () => void;
}) {
  if (!catalogFilterCount(filters)) return null;
  return (
    <div className={styles.applied}>
      <div className={styles.appliedGroups}>
        {FILTER_GROUPS.filter(
          (group) => group !== "category" && filters[group].length,
        ).map((group) => (
          <div key={group} className={styles.appliedGroup}>
            <span className={styles.appliedLabel}>{groupLabels[group]}</span>
            <TopicRail
              label={"Применённые фильтры: " + groupLabels[group]}
              wrap
            >
              {filters[group].slice(0, 4).map((value) => (
                <TopicChip
                  key={value}
                  kind={group}
                  label={value}
                  remove
                  onClick={() => onRemove(group, value)}
                />
              ))}
              {filters[group].length > 4 && (
                <button
                  className={styles.moreFilters}
                  type="button"
                  onClick={onOpen}
                >
                  Ещё {filters[group].length - 4}
                </button>
              )}
            </TopicRail>
          </div>
        ))}
      </div>
      <button
        className={styles.resetFilters}
        type="button"
        title="Сбросить все фильтры"
        aria-label="Сбросить все фильтры"
        onClick={onReset}
      >
        <RotateCcw size={19} aria-hidden="true" />
      </button>
    </div>
  );
}
