import { PageHeading } from "@/shared/ui/page-heading/PageHeading";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, ListOrdered, Plus } from "lucide-react";
import { getCatalogObject } from "@/entities/catalog";
import { useCollectionStore, type Collection } from "@/entities/collection";
import { SearchField } from "@/shared/ui/search-bar/SearchBar";
import { matchesSearch } from "@/shared/lib/search/searchModel";
import { TopicChip, TopicRail } from "@/shared/ui/topic-chip/TopicChip";
import { AdaptiveDialog } from "@/shared/ui/adaptive-dialog/AdaptiveDialog";
import s from "@/shared/ui/discovery/Discovery.module.css";
import styles from "./Collections.module.css";
export function CollectionsPage() {
  const collections = useCollectionStore((state) => state.collections);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | Collection["kind"]>("all");
  const [create, setCreate] = useState(false);
  const navigate = useNavigate();
  const visible = collections.filter(
    (c) =>
      (kind === "all" || c.kind === kind) &&
      matchesSearch(
        query,
        c.title,
        c.description,
        ...c.items.flatMap((i) => getCatalogObject(i.catalogId)?.themes ?? []),
      ),
  );
  return (
    <section className={s.page}>
      <PageHeading
        title="Подборки и тир-листы"
        actions={
          <button className={s.primary} onClick={() => setCreate(true)}>
            <Plus size={18} /> Создать
          </button>
        }
        search={
          <SearchField
            value={query}
            onChange={setQuery}
            label="Поиск по подборкам и тир-листам"
          />
        }
      />
      <TopicRail wrap label="Тип работы">
        {(["all", "bundle", "tierlist"] as const).map((value, i) => (
          <TopicChip
            key={value}
            label={["Все", "Подборки", "Тир-листы"][i]}
            pressed={kind === value}
            onClick={() => setKind(value)}
          />
        ))}
      </TopicRail>
      <section className={s.section}>
        <h2>Мои работы</h2>
        {visible.length ? (
          <div className={styles.grid}>
            {visible.map((c) => (
              <Link
                data-hover-card
                className={styles.work}
                key={c.id}
                to={"/collections/" + c.id + "/edit"}
              >
                <div className={styles.preview}>
                  {c.items.slice(0, 4).map((i) => {
                    const o = getCatalogObject(i.catalogId);
                    return o && <img key={i.catalogId} src={o.image} alt="" />;
                  })}
                  {!c.items.length &&
                    (c.kind === "bundle" ? (
                      <BookOpen size={42} />
                    ) : (
                      <ListOrdered size={42} />
                    ))}
                </div>
                <div className={styles.workText}>
                  <strong>{c.title}</strong>
                  <small>
                    {c.kind === "bundle" ? "Подборка" : "Тир-лист"} ·{" "}
                    {c.items.length} объектов
                  </small>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className={s.muted}>
            {query.trim() || kind !== "all"
              ? "Ничего не найдено."
              : "У вас пока нет работ. Создайте первую подборку или тир-лист."}
          </p>
        )}
      </section>
      <section className={s.section}>
        <h2>Популярное в сообществе</h2>
        <p className={s.muted}>Пока нет доступных работ сообщества.</p>
      </section>
      {create && (
        <AdaptiveDialog title="Создать" onClose={() => setCreate(false)}>
          {(["bundle", "tierlist"] as const).map((value, i) => (
            <button
              key={value}
              className={styles.format}
              onClick={() => {
                setCreate(false);
                navigate("/collections/new/" + value);
              }}
            >
              {i ? <ListOrdered size={36} /> : <BookOpen size={36} />}
              <span>
                <strong>{i ? "Тир-лист" : "Подборка"}</strong>
                <small>
                  {i
                    ? "Распределите объекты по уровням"
                    : "Соберите упорядоченный список объектов"}
                </small>
              </span>
            </button>
          ))}
        </AdaptiveDialog>
      )}
    </section>
  );
}
