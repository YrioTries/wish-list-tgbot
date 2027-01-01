export type Tier = "S" | "A" | "B" | "C" | "D";
export const tiers: readonly Tier[] = ["S", "A", "B", "C", "D"];
export const levelColors = [
  "#F3A5AA",
  "#F5BE98",
  "#F4D88C",
  "#B6D7A8",
  "#A9CDE9",
] as const;
export type LevelColor = string;
const legacyColors: Record<string, string> = {
  pink: "#F3A5AA",
  peach: "#F5BE98",
  lavender: "#DCC8E5",
  violet: "#CDC5E3",
  mint: "#B6D7A8",
};
export function normalizeLevelColor(
  color: string,
  fallback: string = levelColors[0],
): string {
  return /^#[0-9a-f]{6}$/i.test(color)
    ? color
    : (legacyColors[color] ?? fallback);
}
export function levelInk(color: string): "#000000" | "#FFFFFF" {
  const hex = normalizeLevelColor(color);
  const channels = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const luminance =
    0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05)
    ? "#000000"
    : "#FFFFFF";
}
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
  visibility?: "private" | "friends" | "link" | "public";
  levels?: Level[];
  showTitles?: boolean;
  labelWidth?: number; // Logical desktop design units, not viewport pixels.
}
export const tierLabelWidth = { min: 72, default: 92, max: 280 } as const;
export function normalizeTierLabelWidth(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(
        tierLabelWidth.min,
        Math.min(tierLabelWidth.max, Math.round(value)),
      )
    : tierLabelWidth.default;
}
export function moveLevelBefore(
  levels: readonly Level[],
  id: string,
  before: string | null,
): Level[] {
  const level = levels.find((l) => l.id === id);
  if (
    !level ||
    before === id ||
    (before !== null && !levels.some((l) => l.id === before))
  )
    return [...levels];
  const next = levels.filter((l) => l.id !== id);
  next.splice(
    before === null ? next.length : next.findIndex((l) => l.id === before),
    0,
    level,
  );
  return next;
}
export const defaultLevels = (): Level[] =>
  tiers.map((id, i) => ({ id, label: id, color: levelColors[i] }));
export function normalizeCollection(collection: Collection): Collection {
  const levels = (collection.levels ?? defaultLevels()).map((l, i) => ({
    ...l,
    color: normalizeLevelColor(l.color, levelColors[i % levelColors.length]),
  }));
  return {
    ...collection,
    description: collection.description ?? "",
    visibility: collection.visibility ?? "private",
    levels,
    ...(collection.kind === "tierlist"
      ? {
          showTitles: collection.showTitles === true,
          labelWidth: normalizeTierLabelWidth(collection.labelWidth),
        }
      : {}),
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
