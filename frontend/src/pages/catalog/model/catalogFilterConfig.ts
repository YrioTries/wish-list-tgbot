import {
  catalogCategories,
  catalogGenres,
  catalogThemes,
} from "@/entities/catalog";
import { series } from "@/features/social/series";
import type {
  FilterGroup,
  FilterOptions,
} from "@/entities/catalog/model/catalogFilterModel";

export const filterOptions: FilterOptions = {
  category: catalogCategories,
  genre: catalogGenres,
  theme: catalogThemes,
  franchise: series.map((item) => item.name),
};
export const groupLabels: Record<FilterGroup, string> = {
  category: "Тип объекта",
  genre: "Жанры",
  theme: "Тематика",
  franchise: "Франшизы",
};
