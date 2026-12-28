export const QUICK_INTEREST_LIMIT = 4;
export const DEFAULT_QUICK_INTERESTS = ["Игры", "Книги", "Кино", "Творчество"];

export function uniqueInterests(items: readonly string[]) {
  return [...new Set(items)];
}

export function quickInterests(
  known: readonly string[],
  pinned: readonly string[],
) {
  return uniqueInterests([...pinned, ...DEFAULT_QUICK_INTERESTS, ...known])
    .filter((item) => known.includes(item))
    .slice(0, QUICK_INTEREST_LIMIT);
}

export function changeInterestPin(
  known: readonly string[],
  pinned: readonly string[],
  item: string,
) {
  const current = uniqueInterests(pinned).filter((value) =>
    known.includes(value),
  );
  if (!known.includes(item)) return null;
  if (current.includes(item)) return current.filter((value) => value !== item);
  if (current.length >= QUICK_INTEREST_LIMIT) return null;
  return [...current, item];
}

export function searchInterests(items: readonly string[], query: string) {
  const normalize = (value: string) =>
    value.trim().toLocaleLowerCase("ru").replaceAll("ё", "е");
  return uniqueInterests(items).filter((item) =>
    normalize(item).includes(normalize(query)),
  );
}

/** Keep at most two rows, including the control for hidden interests. */
export function fitInterestPreview(
  width: number,
  widths: readonly number[],
  moreWidth: number,
  total: number,
  gap = 7,
) {
  for (let count = Math.min(widths.length, total); count >= 0; count--) {
    const elements = [
      ...widths.slice(0, count),
      ...(count < total ? [moreWidth] : []),
    ];
    let rows = 1;
    let used = 0;
    for (const raw of elements) {
      const size = Math.min(raw, width);
      if (used && used + gap + size > width) {
        rows++;
        used = size;
      } else used += (used ? gap : 0) + size;
    }
    if (rows <= 2) return count;
  }
  return 0;
}
