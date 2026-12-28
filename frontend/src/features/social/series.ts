import type { Franchise } from "@/entities/catalog/model/catalogFilterModel";

export const series: (Franchise & { mark: string })[] = [
  {
    name: "Хроники руин",
    mark: "ХР",
    ids: ["cat-ruins", "cat-lost", "cat-cottage"],
  },
  {
    name: "Алый двор",
    mark: "АД",
    ids: ["cat-romance", "cat-sword", "cat-tea"],
  },
  {
    name: "Тёмный орден",
    mark: "ТО",
    ids: ["cat-dark", "cat-grim", "cat-chess", "cat-club"],
  },
];
