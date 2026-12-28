import type { CatalogObject } from "./types";

export const normalize = (value: string) =>
  value.trim().toLocaleLowerCase("ru").replace(/\s+/g, " ");

export function findCatalog(
  objects: readonly CatalogObject[],
  query: string,
  tag = "",
) {
  const words = normalize(query).split(" ").filter(Boolean);
  return objects.filter((object) => {
    const text = normalize(
      [
        object.title,
        object.category,
        object.description,
        ...object.tags,
        ...(object.genres ?? []),
        ...(object.themes ?? []),
      ].join(" "),
    );
    return (
      (!tag || object.tags.includes(tag)) &&
      words.every((word) => text.includes(word))
    );
  });
}

// A tiny co-occurrence graph of tags; demo, not population statistics.
export function rankCatalogGifts(
  objects: readonly CatalogObject[],
  tags: readonly string[],
) {
  const chosen = [...new Set(tags)];
  const edges = new Map<string, Set<string>>();
  for (const object of objects) {
    for (const a of object.tags) {
      const neighbors = edges.get(a) ?? new Set<string>();
      for (const b of object.tags) if (a !== b) neighbors.add(b);
      edges.set(a, neighbors);
    }
  }
  return objects
    .map((object) => {
      const direct = chosen.filter((tag) => object.tags.includes(tag));
      const indirect = chosen.filter(
        (tag) =>
          !direct.includes(tag) &&
          object.tags.some((candidate) => edges.get(tag)?.has(candidate)),
      );
      return {
        object,
        direct,
        indirect,
        score: direct.length * 3 + indirect.length,
      };
    })
    .filter((result) => result.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.direct.length - a.direct.length ||
        a.object.title.localeCompare(b.object.title, "ru"),
    );
}
