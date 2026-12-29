import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Boxes,
  Castle,
  Ghost,
  Rocket,
  Search,
  Theater,
  X,
  Check,
  Clapperboard,
  Compass,
  Crown,
  Dices,
  Filter,
  Gamepad2,
  Heart,
  Landmark,
  Paintbrush,
  Palette,
  Plus,
  Shield,
  Sparkles,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import styles from "./TopicChip.module.css";

type Tone = "lavender" | "peach" | "violet" | "pink";
type Appearance = { icon: LucideIcon; tone: Tone };
const interests: Record<string, Appearance> = {
  Игры: { icon: Gamepad2, tone: "lavender" },
  Книги: { icon: BookOpen, tone: "peach" },
  Кино: { icon: Clapperboard, tone: "violet" },
  "Кино и сериалы": { icon: Clapperboard, tone: "violet" },
  Техника: { icon: Rocket, tone: "lavender" },
  Подборки: { icon: BookOpen, tone: "peach" },
  "Тир-листы": { icon: Crown, tone: "pink" },
  "Новые желания друзей": { icon: Heart, tone: "pink" },
  "Мои бронирования": { icon: Boxes, tone: "violet" },
  Творчество: { icon: Paintbrush, tone: "pink" },
  Искусство: { icon: Palette, tone: "pink" },
  История: { icon: Landmark, tone: "peach" },
  Коллекционирование: { icon: Boxes, tone: "violet" },
  Магия: { icon: WandSparkles, tone: "violet" },
  Путешествия: { icon: Compass, tone: "lavender" },
  "Ролевые игры": { icon: Dices, tone: "lavender" },
  "Ролевые миры": { icon: Dices, tone: "lavender" },
  Космос: { icon: Rocket, tone: "violet" },
  Мифология: { icon: Castle, tone: "pink" },
  Романтика: { icon: Heart, tone: "pink" },
  Фэнтези: { icon: Sparkles, tone: "violet" },
  Шахматы: { icon: Crown, tone: "peach" },
  "Все интересы": { icon: Filter, tone: "lavender" },
  "Выбрать интересы": { icon: Plus, tone: "lavender" },
};
const franchises: Record<string, Appearance> = {
  "Хроники руин": { icon: Castle, tone: "violet" },
  "Алый двор": { icon: Crown, tone: "pink" },
  "Тёмный орден": { icon: Shield, tone: "lavender" },
};
const genres: Record<string, Appearance> = {
  Фэнтези: { icon: WandSparkles, tone: "violet" },
  "Научная фантастика": { icon: Rocket, tone: "lavender" },
  Хоррор: { icon: Ghost, tone: "pink" },
  Детектив: { icon: Search, tone: "peach" },
  Приключения: { icon: Compass, tone: "lavender" },
  Драма: { icon: Theater, tone: "pink" },
  Романтика: { icon: Heart, tone: "peach" },
  Мистика: { icon: Sparkles, tone: "violet" },
};
const categories: Record<string, Appearance> = {
  "Настольные игры": { icon: Dices, tone: "lavender" },
  Книги: { icon: BookOpen, tone: "peach" },
  Искусство: { icon: Palette, tone: "pink" },
  Игры: { icon: Gamepad2, tone: "violet" },
  Видеоигры: { icon: Gamepad2, tone: "violet" },
  Коллекции: { icon: Boxes, tone: "peach" },
  Фильмы: { icon: Clapperboard, tone: "pink" },
  Сериалы: { icon: Clapperboard, tone: "lavender" },
};
export type TopicKind =
  "interest" | "theme" | "franchise" | "genre" | "category";
interface BaseProps {
  label: string;
  kind?: TopicKind;
  disabled?: boolean;
  title?: string;
}
type ChipProps = BaseProps &
  (
    | { to: string; onClick?: never; pressed?: never; remove?: never }
    | { onClick: () => void; pressed?: boolean; to?: never; remove?: boolean }
    | { to?: never; onClick?: never; pressed?: never; remove?: never }
  );

export function topicCatalogLink(
  label: string,
  kind: BaseProps["kind"] = "interest",
) {
  return (
    "/catalog?" +
    new URLSearchParams({
      [kind ?? "interest"]: label,
    }).toString()
  );
}

export function TopicChip({
  label,
  kind = "interest",
  to,
  onClick,
  pressed,
  remove,
  disabled,
  title,
}: ChipProps) {
  const all = label === "Все";
  const { icon: Icon, tone } = (kind === "franchise"
    ? franchises
    : kind === "genre"
      ? genres
      : kind === "category"
        ? categories
        : interests)[label] ?? {
    icon: all ? Filter : kind === "franchise" ? Shield : Sparkles,
    tone: "lavender",
  };
  const content = (
    <>
      <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
      <span>{label}</span>
      {remove ? (
        <X
          className={styles.marker}
          size={14}
          strokeWidth={2.2}
          aria-hidden="true"
        />
      ) : (
        pressed !== undefined && (
          <Check
            className={styles.marker}
            data-visible={pressed}
            size={14}
            strokeWidth={2.2}
            aria-hidden="true"
          />
        )
      )}
    </>
  );
  if (to)
    return (
      <Link className={styles.chip} data-tone={tone} to={to}>
        {content}
      </Link>
    );
  if (onClick)
    return (
      <button
        type="button"
        className={styles.chip}
        data-tone={all ? "neutral" : tone}
        data-remove={remove || undefined}
        aria-label={remove ? "Удалить фильтр «" + label + "»" : undefined}
        aria-pressed={remove ? undefined : pressed}
        title={title}
        disabled={disabled}
        onClick={onClick}
      >
        {content}
      </button>
    );
  return (
    <span className={styles.chip} data-tone={tone}>
      {content}
    </span>
  );
}

export function TopicRail({
  children,
  label,
  wrap = false,
}: {
  children: ReactNode;
  label?: string;
  wrap?: boolean;
}) {
  return (
    <div
      className={styles.rail}
      data-wrap={wrap || undefined}
      role={label ? "group" : undefined}
      aria-label={label}
    >
      {children}
    </div>
  );
}
