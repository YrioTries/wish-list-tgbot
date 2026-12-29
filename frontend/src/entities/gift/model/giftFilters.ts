import type { CatalogObject } from "../../catalog/model/types";
export const broadInterests = [
  "Игры",
  "Кино и сериалы",
  "Книги",
  "Техника",
  "Творчество",
  "Коллекционирование",
] as const;
export type BroadInterest = (typeof broadInterests)[number];
const genres = [
  "Фэнтези",
  "Научная фантастика",
  "Драма",
  "Комедия",
  "Хоррор",
  "Романтика",
  "Детектив",
  "Триллер",
  "Приключения",
  "Повседневность",
];
export const refinements = [
  {
    id: "gameType",
    group: "Игры",
    label: "Тип игры",
    values: ["Видеоигры", "Настольные игры"],
  },
  {
    id: "videoGenre",
    group: "Игры",
    parent: "gameType",
    requires: "Видеоигры",
    label: "Жанры видеоигр",
    values: [
      "Шутеры",
      "RPG",
      "Тактические",
      "Стратегии",
      "Симуляторы",
      "Приключения",
      "Повседневность",
      "Хоррор",
    ],
  },
  {
    id: "boardType",
    group: "Игры",
    parent: "gameType",
    requires: "Настольные игры",
    label: "Типы настольных игр",
    values: [
      "Варгеймы",
      "Карточные",
      "Стратегические",
      "Кооперативные",
      "Ролевые",
      "Детективные",
    ],
  },
  {
    id: "filmFormat",
    group: "Кино и сериалы",
    label: "Формат",
    values: [
      "Фильмы",
      "Сериалы",
      "Аниме",
      "Мультфильмы",
      "Дорамы",
      "Документальное кино",
    ],
  },
  {
    id: "filmGenre",
    group: "Кино и сериалы",
    label: "Жанры",
    values: [...genres.filter((g) => g !== "Приключения"), "Роуд-муви"],
  },
  {
    id: "bookFormat",
    group: "Книги",
    label: "Формат",
    values: [
      "Художественная",
      "Нон-фикшн",
      "Манга",
      "Манхва",
      "Комиксы",
      "Графические романы",
    ],
  },
  { id: "bookGenre", group: "Книги", label: "Жанры", values: genres },
  {
    id: "techType",
    group: "Техника",
    label: "Направление",
    values: [
      "Компьютеры",
      "Комплектующие",
      "Периферия",
      "Аудиотехника",
      "Смартфоны",
      "Фототехника",
      "Умный дом",
      "Гаджеты",
    ],
  },
  {
    id: "creativeType",
    group: "Творчество",
    label: "Направление",
    values: [
      "Рисование",
      "Вязание",
      "Вышивка",
      "Лепка",
      "Моделирование",
      "Фотография",
      "3D-печать",
    ],
  },
  {
    id: "collectType",
    group: "Коллекционирование",
    label: "Направление",
    values: [
      "Фигурки",
      "Миниатюры",
      "Карты",
      "Коллекционные издания",
      "Модели",
      "Мерч",
    ],
  },
] as const;
export type RefinementId = (typeof refinements)[number]["id"];
export interface GiftFilters {
  interests: BroadInterest[];
  refinements: Partial<Record<RefinementId, string[]>>;
  age: string;
  gender: "" | "male" | "female";
  min: string;
  max: string;
}
export const emptyGiftFilters = (): GiftFilters => ({
  interests: [],
  refinements: {},
  age: "",
  gender: "",
  min: "",
  max: "",
});
export function normalizeGiftFilters(input: GiftFilters): GiftFilters {
  const interests = broadInterests.filter((v) => input.interests.includes(v));
  const result: GiftFilters = { ...input, interests, refinements: {} };
  for (const group of refinements) {
    if (
      !interests.includes(group.group) ||
      ("parent" in group &&
        !result.refinements[group.parent]?.includes(group.requires))
    )
      continue;
    const values = (group.values as readonly string[]).filter((v) =>
      input.refinements[group.id]?.includes(v),
    );
    if (values.length) result.refinements[group.id] = values;
  }
  return result;
}
export function giftFilterError(f: GiftFilters) {
  if (
    f.age !== "" &&
    (!/^\d+$/.test(f.age) || !Number.isSafeInteger(Number(f.age)))
  )
    return "Возраст должен быть целым неотрицательным числом.";
  for (const n of [f.min, f.max])
    if (n !== "" && (!/^\d+(\.\d+)?$/.test(n) || !Number.isFinite(Number(n))))
      return "Бюджет должен быть неотрицательным числом.";
  if (f.min !== "" && f.max !== "" && Number(f.min) > Number(f.max))
    return "Минимальный бюджет не должен превышать максимальный.";
  return "";
}
export function giftParams(
  f: GiftFilters,
  query: string,
  previous = new URLSearchParams(),
) {
  const p = clearGiftParams(previous);
  const clean = normalizeGiftFilters(f);
  p.set("gift", "1");
  if (query.trim()) p.set("q", query.trim());
  else p.delete("q");
  clean.interests.forEach((v) => p.append("giftInterest", v));
  for (const group of refinements)
    clean.refinements[group.id]?.forEach((v) =>
      p.append("gift_" + group.id, v),
    );
  for (const k of ["age", "gender", "min", "max"] as const)
    if (clean[k]) p.set("gift_" + k, clean[k]);
  return p;
}
export function clearGiftParams(previous: URLSearchParams) {
  const p = new URLSearchParams(previous);
  for (const key of [...p.keys()])
    if (key === "gift" || key === "giftInterest" || key.startsWith("gift_"))
      p.delete(key);
  return p;
}
export function readGiftParams(p: URLSearchParams): GiftFilters | null {
  if (p.get("gift") !== "1") return null;
  const f = emptyGiftFilters();
  f.interests = broadInterests.filter((v) =>
    p.getAll("giftInterest").includes(v),
  );
  for (const g of refinements) f.refinements[g.id] = p.getAll("gift_" + g.id);
  for (const k of ["age", "min", "max"] as const)
    f[k] = p.get("gift_" + k) ?? "";
  const gender = p.get("gift_gender");
  if (gender === "male" || gender === "female") f.gender = gender;
  if (giftFilterError(f)) {
    f.age = "";
    f.min = "";
    f.max = "";
  }
  return normalizeGiftFilters(f);
}
export const refinementCount = (f: GiftFilters) =>
  Object.values(f.refinements).reduce((n, v) => n + v.length, 0);
const broadCategories: Record<BroadInterest, readonly string[]> = {
  Игры: ["Видеоигры", "Настольные игры"],
  "Кино и сериалы": [
    "Фильмы",
    "Сериалы",
    "Аниме",
    "Мультфильмы",
    "Дорамы",
    "Документальное кино",
  ],
  Книги: ["Книги"],
  Техника: ["Техника"],
  Творчество: ["Искусство", "Творчество"],
  Коллекционирование: ["Коллекции", "Коллекционирование"],
};
function broadMatch(o: CatalogObject, group: BroadInterest) {
  return (
    broadCategories[group].includes(o.category) ||
    ((group === "Творчество" || group === "Коллекционирование") &&
      [...o.tags, ...(o.themes ?? [])].includes(group))
  );
}
function matchesGroup(o: CatalogObject, group: BroadInterest, f: GiftFilters) {
  if (!broadMatch(o, group)) return false;
  const formats = [o.category, ...(o.formats ?? [])];
  const valuesFor = (id: RefinementId): readonly string[] => {
    if (id.endsWith("Genre")) return o.genres ?? [];
    if (id === "creativeType" || id === "collectType") return [...formats, ...(o.themes ?? []), ...o.tags];
    return formats;
  };
  if (group === "Игры") {
    const types = f.refinements.gameType ?? [];
    if (types.length && !types.includes(o.category)) return false;
    const subtype = o.category === "Видеоигры" ? "videoGenre" : "boardType";
    return (
      !f.refinements[subtype]?.length ||
      f.refinements[subtype]!.some((v) => valuesFor(subtype).includes(v))
    );
  }
  return refinements
    .filter((r) => r.group === group)
    .every(
      (r) =>
        !f.refinements[r.id]?.length ||
        f.refinements[r.id]!.some((v) => valuesFor(r.id).includes(v)),
    );
}
export function filterGiftObjects<T extends CatalogObject>(
  objects: readonly T[],
  f: GiftFilters,
): T[] {
  const clean = normalizeGiftFilters(f);
  return objects.filter((o) => {
    if (
      clean.interests.length &&
      !clean.interests.some((g) => matchesGroup(o, g, clean))
    )
      return false;
    if (clean.min !== "" || clean.max !== "") {
      if (
        typeof o.price !== "number" ||
        !Number.isFinite(o.price) ||
        o.price < 0
      )
        return false;
      if (
        (clean.min !== "" && o.price < Number(clean.min)) ||
        (clean.max !== "" && o.price > Number(clean.max))
      )
        return false;
    }
    if (
      clean.age !== "" &&
      typeof o.minimumAge === "number" &&
      o.minimumAge > Number(clean.age)
    )
      return false;
    // No gender exclusions or demographic ranking; unknown age suitability is not inferred.
    return true;
  });
}
