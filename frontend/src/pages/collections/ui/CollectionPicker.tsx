import { useState } from "react";
import { catalogObjects } from "@/entities/catalog";
import { useCollectionStore } from "@/entities/collection";
import { useWishes } from "@/entities/wish";
import { useSocial } from "@/features/social/store";
import { AdaptiveDialog } from "@/shared/ui/adaptive-dialog/AdaptiveDialog";
import { SearchField } from "@/shared/ui/search-bar/SearchBar";
import { matchesSearch } from "@/shared/lib/search/searchModel";
import { TopicRail, TopicChip } from "@/shared/ui/topic-chip/TopicChip";
import s from "@/shared/ui/discovery/Discovery.module.css";
import styles from "./Collections.module.css";
export function CollectionPicker({
  existing,
  onAdd,
  onClose,
}: {
  existing: string[];
  onAdd: (ids: string[]) => void;
  onClose: () => void;
}) {
  const wishes = useWishes();
  const saved = useSocial((state) => state.saved);
  const collections = useCollectionStore((state) => state.collections);
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("Каталог");
  const [selected, setSelected] = useState<string[]>([]);
  const sourceIds =
    source === "Вишлисты"
      ? wishes.map((w) => w.catalogId)
      : source === "Закладки"
        ? wishes.filter((w) => saved.includes(w.id)).map((w) => w.catalogId)
        : source === "Мои работы"
          ? collections.flatMap((c) => c.items.map((i) => i.catalogId))
          : null;
  const objects = catalogObjects.filter(
    (o) =>
      (!sourceIds || sourceIds.includes(o.id)) &&
      matchesSearch(
        query,
        o.title,
        o.category,
        o.description,
        ...o.tags,
        ...(o.genres ?? []),
        ...(o.themes ?? []),
      ),
  );
  return (
    <AdaptiveDialog
      title="Добавить объекты"
      drawer
      onClose={onClose}
      footer={
        <>
          <button className={s.button} onClick={onClose}>
            Отмена
          </button>
          <button
            className={s.primary}
            disabled={!selected.length}
            onClick={() => onAdd(selected)}
          >
            Добавить ({selected.length})
          </button>
        </>
      }
    >
      <SearchField value={query} onChange={setQuery} label="Поиск объектов" />
      <TopicRail wrap label="Источник">
        {["Каталог", "Вишлисты", "Закладки", "Мои работы"].map((v) => (
          <TopicChip
            key={v}
            label={v}
            pressed={v === source}
            onClick={() => setSource(v)}
          />
        ))}
      </TopicRail>
      {!objects.length && (
        <p className={s.muted}>Нет подходящих официальных объектов.</p>
      )}
      <div className={styles.pickerList}>
        {objects.map((o) => (
          <label key={o.id} className={styles.pick}>
            <img src={o.image} alt="" />
            <span>
              <strong>{o.title}</strong>
              <small>
                {existing.includes(o.id) ? "Уже добавлен" : o.category}
              </small>
            </span>
            <input
              type="checkbox"
              disabled={existing.includes(o.id)}
              checked={existing.includes(o.id) || selected.includes(o.id)}
              onChange={(e) =>
                setSelected((v) =>
                  e.target.checked
                    ? [...v, o.id]
                    : v.filter((id) => id !== o.id),
                )
              }
            />
          </label>
        ))}
      </div>
    </AdaptiveDialog>
  );
}
