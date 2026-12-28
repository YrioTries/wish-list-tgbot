import cottage from "@/shared/assets/home/cottage.png";
import sword from "@/shared/assets/wishlist/rose-and-sword.png";
import tea from "@/shared/assets/home/book-and-tea.png";
import club from "@/shared/assets/home/observatory.png";
import chess from "@/shared/art/chess-dragon";
import dark from "@/shared/assets/home/dark-tome.png";
import lost from "@/shared/art/lost-tome";
import grim from "@/shared/art/necronomicon";
import romance from "@/shared/assets/home/romantic-book.png";
import ruins from "@/shared/assets/home/ruins.png";
import type { CatalogObject } from "./types";

// Only demo official cards. These are not verified real products.
export const catalogObjects: readonly CatalogObject[] = [
  {
    id: "cat-chess",
    genres: ["Фэнтези"],
    themes: ["Шахматы"],
    title: "Драконьи шахматы",
    category: "Настольные игры",
    description: "Фэнтезийный шахматный набор для любителей стратегии.",
    tags: ["Шахматы", "Фэнтези", "Коллекционирование", "Игры"],
    image: chess,
    action: "Сыграл",
  },
  {
    id: "cat-dark",
    themes: ["Магия", "Творчество"],
    genres: ["Фэнтези"],
    title: "Фолиант тёмного фэнтези",
    category: "Книги",
    description: "Атмосферное иллюстрированное фэнтези-издание.",
    tags: ["Книги", "Фэнтези", "Искусство", "Магия", "Творчество"],
    image: dark,
    action: "Читаю",
  },
  {
    id: "cat-lost",
    themes: ["История"],
    genres: ["Фэнтези", "Приключения"],
    title: "Потерянный фолиант",
    category: "Книги",
    description: "История о старинных рукописях и забытых мирах.",
    tags: ["Книги", "История", "Фэнтези"],
    image: lost,
    action: "Читаю",
  },
  {
    id: "cat-grim",
    themes: ["Магия", "Ролевые миры", "Творчество"],
    title: "Иллюстрированный гримуар",
    category: "Книги",
    description: "Волшебный артбук с фантастическими символами и рисунками.",
    tags: ["Книги", "Магия", "Искусство", "Ролевые игры", "Игры", "Творчество"],
    image: grim,
    action: "Изучаю",
  },
  {
    id: "cat-romance",
    themes: [],
    genres: ["Романтика"],
    title: "Роман в подарочном издании",
    category: "Книги",
    description: "Романтическая история в коллекционном оформлении.",
    tags: ["Книги", "Романтика", "Коллекционирование"],
    image: romance,
    action: "Читаю",
  },
  {
    id: "cat-ruins",
    genres: ["Фэнтези"],
    themes: ["История", "Путешествия", "Творчество"],
    title: "Арт-принт «Забытые руины»",
    category: "Искусство",
    description: "Пейзаж с таинственными архитектурными руинами.",
    tags: ["История", "Путешествия", "Фэнтези", "Искусство", "Творчество"],
    image: ruins,
    action: "Изучаю",
  },
  {
    id: "cat-cottage",
    themes: ["Путешествия"],
    genres: ["Фэнтези", "Приключения"],
    title: "Дом на краю леса",
    category: "Видеоигры",
    tags: ["Фэнтези", "Путешествия", "Игры"],
    image: cottage,
    description: "Исследуйте лес и обустройте дом на холме.",
    action: "Играю",
  },
  {
    id: "cat-sword",
    genres: ["Романтика"],
    themes: [],
    title: "Роза и клинок",
    category: "Коллекции",
    tags: ["Романтика", "Коллекционирование"],
    image: sword,
    description: "Коллекционная композиция по мотивам старинной легенды.",
    action: "Собираю",
  },
  {
    id: "cat-tea",
    genres: ["Романтика"],
    themes: [],
    title: "Истории за чаем",
    category: "Книги",
    tags: ["Романтика", "Книги"],
    image: tea,
    description: "Сборник коротких рассказов для тихих вечеров.",
    action: "Читаю",
  },
  {
    id: "cat-club",
    themes: ["История", "Магия"],
    genres: ["Детектив", "Мистика"],
    title: "Полуночный клуб",
    category: "Фильмы",
    tags: ["История", "Магия", "Кино"],
    image: club,
    description: "Тайна литературного общества маленького города.",
    action: "Смотрю",
  },
];

const featuredInterests = ["Игры", "Книги", "Кино", "Творчество"];
export const interestTags = [
  ...featuredInterests,
  ...[...new Set(catalogObjects.flatMap((object) => object.tags))]
    .filter((tag) => !featuredInterests.includes(tag))
    .sort((a, b) => a.localeCompare(b, "ru")),
];
// Initial demo taxonomy; full classification lists are to be agreed separately.
export const catalogCategories = [
  ...new Set(catalogObjects.map((object) => object.category)),
];
export const catalogGenres = [
  "Фэнтези",
  "Научная фантастика",
  "Хоррор",
  "Детектив",
  "Приключения",
  "Драма",
  "Романтика",
  "Мистика",
];
// Separate subject vocabulary, not derived from profile interests or genres.
export const catalogThemes = [
  "Магия",
  "Космос",
  "История",
  "Мифология",
  "Путешествия",
  "Творчество",
  "Ролевые миры",
  "Шахматы",
];
export const getCatalogObject = (id?: string | null) =>
  catalogObjects.find((object) => object.id === id);
