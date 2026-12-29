export type Tier = "S" | "A" | "B" | "C" | "D";
export const tiers: readonly Tier[] = ["S", "A", "B", "C", "D"];
export const levelColors = [
  "pink",
  "peach",
  "lavender",
  "violet",
  "mint",
] as const;
export type LevelColor = (typeof levelColors)[number];
export interface Level {
  id: string;
  label: string;
  color: LevelColor;
}
export interface CollectionItem {
  catalogId: string;
  tier: string | null;
}
export interface Collection {
  id: string;
  title: string;
  kind: "bundle" | "tierlist";
  items: CollectionItem[];
  description?: string;
  visibility?: "private" | "friends" | "public";
  levels?: Level[];
}
export const defaultLevels = (): Level[] =>
  tiers.map((id, i) => ({ id, label: id, color: levelColors[i] }));
export function normalizeCollection(collection: Collection): Collection {
  const levels = collection.levels ?? defaultLevels();
  return {
    ...collection,
    description: collection.description ?? "",
    visibility: collection.visibility ?? "private",
    levels,
    items: collection.items.map((item) => ({
      ...item,
      tier:
        collection.kind === "tierlist" && levels.some((l) => l.id === item.tier)
          ? item.tier
          : null,
    })),
  };
}
export function moveCollectionItem(
  items: readonly CollectionItem[],
  id: string,
  direction: -1 | 1,
): CollectionItem[] {
  const index = items.findIndex((item) => item.catalogId === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= items.length) return [...items];
  const result = [...items];
  [result[index], result[target]] = [result[target], result[index]];
  return result;
}
export function addCollectionItem(
  items: readonly CollectionItem[],
  catalogId: string,
): CollectionItem[] {
  return items.some((item) => item.catalogId === catalogId)
    ? [...items]
    : [...items, { catalogId, tier: null }];
}
export function addCollectionItems(
  items: readonly CollectionItem[],
  ids: readonly string[],
) {
  return ids.reduce((result, id) => addCollectionItem(result, id), [...items]);
}
export function removeLevel(collection: Collection, id: string): Collection {
  return {
    ...collection,
    levels: (collection.levels ?? defaultLevels()).filter((l) => l.id !== id),
    items: collection.items.map((item) =>
      item.tier === id ? { ...item, tier: null } : item,
    ),
  };
}
export function placeCollectionItem(
  items: readonly CollectionItem[],
  id: string,
  tier: string | null,
  before?: string,
): CollectionItem[] {
  const item = items.find((i) => i.catalogId === id);
  if (!item || before === id) return [...items];
  const next = items.filter((i) => i.catalogId !== id);
  const index = next.findIndex(
    (i) => i.catalogId === before && i.tier === tier,
  );
  next.splice(index < 0 ? next.length : index, 0, { ...item, tier });
  return next;
}
export function collectionText(
  collection: Collection,
  titleOf: (id: string) => string,
): string {
  const lines = [collection.title];
  if (collection.kind === "bundle")
    collection.items.forEach((item, index) =>
      lines.push(`${index + 1}. ${titleOf(item.catalogId)}`),
    );
  else
    for (const level of [
      ...(collection.levels ?? defaultLevels()),
      { id: null, label: "Без уровня" },
    ]) {
      const entries = collection.items
        .filter((item) => item.tier === level.id)
        .map((item) => titleOf(item.catalogId));
      if (entries.length) lines.push(`${level.label}: ${entries.join(", ")}`);
    }
  return lines.join("\n");
}

/** A template is a catalog-only independent copy; the original is never mutated. */
export function copyTierTemplate(template: Collection, id: string): Collection {
  const source = normalizeCollection(template);
  return {
    ...source,
    id,
    visibility: "private",
    levels: source.levels?.map((l) => ({ ...l })),
    items: source.items.map((i) => ({ ...i, tier: null })),
  };
}
