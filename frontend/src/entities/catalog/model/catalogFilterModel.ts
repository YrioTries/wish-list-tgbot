import type { CatalogObject } from "./types";

export const FILTER_GROUPS = [
  "category",
  "genre",
  "theme",
  "franchise",
] as const;
export type FilterGroup = (typeof FILTER_GROUPS)[number];
export type CatalogFilters = Record<FilterGroup, string[]>;
export interface Franchise {
  name: string;
  ids: readonly string[];
  parent?: string | null;
}
export type FilterOptions = Record<FilterGroup, readonly string[]>;

export const emptyCatalogFilters = (): CatalogFilters => ({
  category: [],
  genre: [],
  theme: [],
  franchise: [],
});

/** The visited set also protects against malformed/cyclic API data. */
export function franchiseAncestors(
  name: string,
  franchises: readonly Franchise[],
) {
  const ancestors: string[] = [];
  const visited = new Set([name]);
  let parent = franchises.find((f) => f.name === name)?.parent;
  while (
    parent &&
    !visited.has(parent) &&
    franchises.some((f) => f.name === parent)
  ) {
    ancestors.push(parent);
    visited.add(parent);
    parent = franchises.find((f) => f.name === parent)?.parent;
  }
  return ancestors;
}

/** Remove redundant descendants when an ancestor is explicitly selected. */
export function normalizeCatalogFilters(
  filters: CatalogFilters,
  options: FilterOptions,
  franchises: readonly Franchise[],
) {
  const result = emptyCatalogFilters();
  for (const group of FILTER_GROUPS) {
    result[group] = options[group].filter((value) =>
      filters[group].includes(value),
    );
  }
  const selected = result.franchise;
  result.franchise = selected.filter(
    (value) =>
      !franchiseAncestors(value, franchises).some(
        (parent) =>
          selected.includes(parent) &&
          !franchiseAncestors(parent, franchises).includes(value),
      ),
  );
  return result;
}

/**
 * Translate old profile links and Stage 56 bookmarks on read only.
 * Never mutate the profile, stored interests, or historic activity records.
 */
export function legacyInterestFilters(value: string, options: FilterOptions) {
  const result = emptyCatalogFilters();
  if (value === "Игры") {
    result.category = ["Видеоигры", "Настольные игры"].filter((item) =>
      options.category.includes(item),
    );
  } else if (value === "Кино") {
    result.category = ["Фильмы", "Сериалы"].filter((item) =>
      options.category.includes(item),
    );
  } else if (value === "Коллекционирование") {
    result.category = ["Коллекции"].filter((item) =>
      options.category.includes(item),
    );
  } else if (options.category.includes(value)) {
    result.category = [value];
  } else if (options.genre.includes(value)) {
    result.genre = [value];
  } else {
    const theme = value === "Ролевые игры" ? "Ролевые миры" : value;
    if (options.theme.includes(theme)) result.theme = [theme];
  }
  return result;
}

export function readCatalogFilters(
  params: URLSearchParams,
  options: FilterOptions,
  franchises: readonly Franchise[],
) {
  const filters = emptyCatalogFilters();
  for (const group of FILTER_GROUPS) filters[group] = params.getAll(group);
  filters.category = filters.category.map((value) =>
    value === "Игры" ? "Видеоигры" : value,
  );
  for (const value of params.getAll("interest")) {
    const legacy = legacyInterestFilters(value, options);
    for (const group of FILTER_GROUPS) filters[group].push(...legacy[group]);
  }
  return normalizeCatalogFilters(filters, options, franchises);
}

export function catalogFilterParams(
  previous: URLSearchParams,
  filters: CatalogFilters,
) {
  const next = new URLSearchParams(previous);
  next.delete("interest");
  for (const group of FILTER_GROUPS) {
    next.delete(group);
    for (const value of [...new Set(filters[group])]) next.append(group, value);
  }
  return next;
}

export function toggleCatalogFilter(
  filters: CatalogFilters,
  group: FilterGroup,
  item: string,
) {
  return {
    ...filters,
    [group]: !item
      ? []
      : filters[group].includes(item)
        ? filters[group].filter((value) => value !== item)
        : [...filters[group], item],
  };
}

export function catalogFilterCount(filters: CatalogFilters) {
  return FILTER_GROUPS.reduce(
    (total, group) => total + filters[group].length,
    0,
  );
}

export function filterCatalogObjects(
  objects: readonly CatalogObject[],
  filters: CatalogFilters,
  franchises: readonly Franchise[],
) {
  const franchiseIds = new Set(
    franchises
      .filter(
        (f) =>
          filters.franchise.includes(f.name) ||
          franchiseAncestors(f.name, franchises).some((parent) =>
            filters.franchise.includes(parent),
          ),
      )
      .flatMap((f) => f.ids),
  );
  const matches = (selection: readonly string[], values: readonly string[]) =>
    !selection.length || selection.some((value) => values.includes(value));
  return objects.filter(
    (object) =>
      matches(filters.category, [object.category]) &&
      matches(filters.genre, object.genres ?? []) &&
      matches(filters.theme, object.themes ?? []) &&
      (!filters.franchise.length || franchiseIds.has(object.id)),
  );
}

export function validFranchiseHierarchy(franchises: readonly Franchise[]) {
  const names = new Set(franchises.map((item) => item.name));
  if (names.size !== franchises.length) return false;
  return franchises.every((item) => {
    const visited = new Set([item.name]);
    let parent = item.parent;
    while (parent) {
      if (!names.has(parent) || visited.has(parent)) return false;
      visited.add(parent);
      parent = franchises.find((f) => f.name === parent)?.parent;
    }
    return true;
  });
}
