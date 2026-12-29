import { useState, useEffect, useRef, type PointerEvent } from "react";
import { useBlocker, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  GripVertical,
} from "lucide-react";
import { getCatalogObject } from "@/entities/catalog";
import { useWishes } from "@/entities/wish";
import {
  useCollectionStore,
  defaultLevels,
  normalizeCollection,
  levelColors,
  addCollectionItems,
  moveCollectionItem,
  placeCollectionItem,
  removeLevel,
  collectionText,
  type Collection,
  type CollectionItem,
  type Level,
} from "@/entities/collection";
import { CollectionPicker } from "./CollectionPicker";
import s from "@/shared/ui/discovery/Discovery.module.css";
import styles from "./Collections.module.css";
export function CollectionEditorPage() {
  const { id, kind } = useParams();
  const current = useCollectionStore((state) =>
    state.collections.find((c) => c.id === id),
  );
  if ((id && !current) || (!id && kind !== "bundle" && kind !== "tierlist"))
    return (
      <p>
        Работа не найдена. <a href="/collections">К подборкам</a>
      </p>
    );
  return (
    <CollectionEditor
      key={id ?? kind}
      initial={
        current ?? {
          id: crypto.randomUUID(),
          kind: kind as Collection["kind"],
          title: "",
          items: [],
          visibility: "private",
          levels: defaultLevels(),
        }
      }
      existing={Boolean(current)}
    />
  );
}
function CollectionEditor({
  initial,
  existing,
}: {
  initial: Collection;
  existing: boolean;
}) {
  const [draft, setDraft] = useState(() => normalizeCollection(initial));
  const [baseline, setBaseline] = useState(() =>
    JSON.stringify(normalizeCollection(initial)),
  );
  const dirty = JSON.stringify(draft) !== baseline;
  const skip = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      !skip.current &&
      currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (blocker.state === "blocked") {
      if (window.confirm("Выйти без сохранения изменений?")) blocker.proceed();
      else blocker.reset();
    }
  }, [blocker]);
  useEffect(() => {
    if (!dirty) return;
    const listener = (e: BeforeUnloadEvent) => {
      if (!skip.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", listener);
    return () => window.removeEventListener("beforeunload", listener);
  }, [dirty]);
  const navigate = useNavigate();
  const save = useCollectionStore((state) => state.saveCollection);
  const remove = useCollectionStore((state) => state.remove);
  const wishes = useWishes();
  const [picker, setPicker] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [drag, setDrag] = useState("");
  const [zone, setZone] = useState("");
  const levels = draft.levels ?? defaultLevels();
  const isTier = draft.kind === "tierlist";
  function update(patch: Partial<Collection>) {
    setDraft((d) => ({ ...d, ...patch }));
    setStatus("");
    setError("");
  }
  function editLevel(id: string, patch: Partial<Level>) {
    update({
      levels: levels.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    });
  }
  function moveLevel(id: string, direction: -1 | 1) {
    const a = levels.findIndex((l) => l.id === id),
      b = a + direction;
    if (b < 0 || b >= levels.length) return;
    const next = [...levels];
    [next[a], next[b]] = [next[b], next[a]];
    update({ levels: next });
  }
  function place(id: string, tier: string | null, before?: string) {
    update({ items: placeCollectionItem(draft.items, id, tier, before) });
    setDrag("");
    setZone("");
  }
  function touchTarget(e: PointerEvent<HTMLElement>) {
    return document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>("[data-drop-item],[data-drop-level]");
  }
  function itemCard(
    item: CollectionItem,
    index: number,
    group: CollectionItem[],
  ) {
    const o = getCatalogObject(item.catalogId);
    const title = o?.title ?? "Недоступный объект";
    return (
      <article
        className={styles.editorItem}
        key={item.catalogId}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("text/plain", item.catalogId);
          e.dataTransfer.effectAllowed = "move";
          setDrag(item.catalogId);
        }}
        onDragEnd={() => {
          setDrag("");
          setZone("");
        }}
        onDragOver={(e) => {
          if (drag) {
            e.preventDefault();
            e.stopPropagation();
            setZone(item.catalogId);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (drag) place(drag, isTier ? item.tier : null, item.catalogId);
        }}
        data-drop-item={item.catalogId}
        data-drop-tier={item.tier ?? ""}
        data-drop={zone === item.catalogId}
      >
        <span
          className={styles.grip}
          aria-hidden="true"
          draggable={false}
          onDragStart={e => { e.preventDefault(); e.stopPropagation() }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            setDrag(item.catalogId);
          }}
          onPointerMove={(e) => {
            if (
              !e.currentTarget.hasPointerCapture(e.pointerId)
            )
              return;
            const target = touchTarget(e);
            setZone(
              target?.dataset.dropItem ?? target?.dataset.dropLevel ?? "",
            );
            if (e.clientY < 65) window.scrollBy(0, -18);
            else if (e.clientY > window.innerHeight - 85)
              window.scrollBy(0, 18);
          }}
          onPointerUp={(e) => {
            if (
              !e.currentTarget.hasPointerCapture(e.pointerId)
            )
              return;
            const target = touchTarget(e);
            if (target) {
              const tier = target.dataset.dropTier ?? target.dataset.dropLevel;
              place(
                item.catalogId,
                tier && tier !== "unranked" ? tier : null,
                target.dataset.dropItem,
              );
            } else {
              setDrag("");
              setZone("");
            }
          }}
          onPointerCancel={() => {
            setDrag("");
            setZone("");
          }}
        >
          <GripVertical size={18} />
        </span>
        {o && <img src={o.image} alt="" />}
        <div className={styles.itemTitle}>
          <strong>
            {!isTier && index + 1 + ". "}
            {title}
          </strong>
          <small>{o?.category}</small>
        </div>
        {isTier && (
          <select
            aria-label={"Уровень: " + title}
            value={item.tier ?? ""}
            onChange={(e) => place(item.catalogId, e.target.value || null)}
          >
            <option value="">Не распределено</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        )}
        <div className={styles.tools}>
          <button
            type="button"
            aria-label={"Выше: " + title}
            disabled={index === 0}
            onClick={() =>
              place(item.catalogId, item.tier, group[index - 1]?.catalogId)
            }
          >
            <ArrowUp size={17} />
          </button>
          <button
            type="button"
            aria-label={"Ниже: " + title}
            disabled={index === group.length - 1}
            onClick={() =>
              update({
                items: isTier
                  ? placeCollectionItem(
                      draft.items,
                      item.catalogId,
                      item.tier,
                      group[index + 2]?.catalogId,
                    )
                  : moveCollectionItem(draft.items, item.catalogId, 1),
              })
            }
          >
            <ArrowDown size={17} />
          </button>
          <button
            type="button"
            aria-label={"Убрать: " + title}
            onClick={() =>
              update({
                items: draft.items.filter(
                  (i) => i.catalogId !== item.catalogId,
                ),
              })
            }
          >
            <Trash2 size={17} />
          </button>
        </div>
      </article>
    );
  }
  function dropGroup(tier: string | null, label: string, level?: Level) {
    const group = isTier
      ? draft.items.filter((i) => i.tier === tier)
      : draft.items;
    return (
      <div
        key={tier ?? "unranked"}
        className={styles.level}
        data-ranked={isTier}
        data-drop-level={tier ?? "unranked"}
        data-drop={zone === (tier ?? "unranked")}
        onDragOver={(e) => {
          if (drag) {
            e.preventDefault();
            setZone(tier ?? "unranked");
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          if (drag) place(drag, tier);
        }}
      >
        {level ? (
          <div className={styles.levelHeader} data-tone={level.color}>
            <input
              aria-label="Название уровня"
              maxLength={24}
              value={level.label}
              onChange={(e) => editLevel(level.id, { label: e.target.value })}
            />
            <select
              aria-label={"Цвет уровня " + level.label}
              value={level.color}
              onChange={(e) =>
                editLevel(level.id, { color: e.target.value as Level["color"] })
              }
            >
              {levelColors.map((c, i) => (
                <option key={c} value={c}>
                  {
                    [
                      "Розовый",
                      "Персиковый",
                      "Лавандовый",
                      "Сиреневый",
                      "Мятный",
                    ][i]
                  }
                </option>
              ))}
            </select>
            <div className={styles.tools}>
              <button
                aria-label={"Поднять уровень " + level.label}
                disabled={levels[0].id === level.id}
                onClick={() => moveLevel(level.id, -1)}
              >
                <ArrowUp size={17} />
              </button>
              <button
                aria-label={"Опустить уровень " + level.label}
                disabled={levels.at(-1)?.id === level.id}
                onClick={() => moveLevel(level.id, 1)}
              >
                <ArrowDown size={17} />
              </button>
              <button
                aria-label={"Удалить уровень " + level.label}
                onClick={() => {
                  setDraft((d) => removeLevel(d, level.id));
                  setStatus("");
                }}
              >
                <Trash2 size={17} />
              </button>
            </div>
          </div>
        ) : (
          <h2>{label}</h2>
        )}
        {group.map((item, index) => itemCard(item, index, group))}
        {!group.length && (
          <p className={styles.empty}>
            Нет объектов{isTier ? " — перетащите или выберите уровень" : ""}.
          </p>
        )}
        {isTier && tier === null && (
          <button className={s.button} onClick={() => setPicker(true)}>
            <Plus size={16} /> Добавить объекты
          </button>
        )}
      </div>
    );
  }
  function persist() {
    try {
      save(draft);
      skip.current = true;
      setBaseline(JSON.stringify(draft));
      navigate("/collections", { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось сохранить работу.");
    }
  }
  return (
    <section className={s.page}>
      <header className={s.heading}>
        <h1>
          {existing
            ? "Редактирование"
            : isTier
              ? "Новый тир-лист"
              : "Новая подборка"}
        </h1>
        <div className={s.row}>
          <button
            className={s.button + " " + styles.editorBack}
            onClick={() => navigate("/collections")}
          >
            <ArrowLeft size={17} /> Назад
          </button>
          <button className={s.primary} onClick={persist}>
            Сохранить
          </button>
        </div>
      </header>
      <div className={s.panel}>
        <label className={s.field}>
          Название *
          <input
            maxLength={80}
            value={draft.title}
            placeholder="Название работы"
            onChange={(e) => update({ title: e.target.value })}
          />
        </label>
        <label className={s.field}>
          Описание
          <textarea
            rows={2}
            maxLength={1000}
            value={draft.description ?? ""}
            onChange={(e) => update({ description: e.target.value })}
          />
        </label>
        <label className={s.field}>
          Видимость
          <select
            value={draft.visibility}
            onChange={(e) =>
              update({ visibility: e.target.value as Collection["visibility"] })
            }
          >
            <option value="private">Только я</option>
            <option value="friends">Друзья</option>
            <option value="public">Все</option>
          </select>
        </label>
        <small className={s.muted}>
          Работа сохраняется на этом устройстве. Публикация в сообществе ещё не
          подключена.
        </small>
      </div>
      {error && (
        <p role="alert" className={s.error}>
          {error}
        </p>
      )}
      <div className={s.heading}>
        <h2>{isTier ? "Уровни" : "Объекты"}</h2>
        <div className={s.row}>
          {isTier && (
            <button
              className={s.button}
              onClick={() =>
                update({
                  levels: [
                    ...levels,
                    {
                      id: crypto.randomUUID(),
                      label: "Новый",
                      color: levelColors[levels.length % levelColors.length],
                    },
                  ],
                })
              }
            >
              <Plus size={16} /> Уровень
            </button>
          )}
          <button className={s.primary} onClick={() => setPicker(true)}>
            <Plus size={16} /> Объекты
          </button>
        </div>
      </div>
      {!isTier && (
        <p className={s.muted}>
          Приобретено:{" "}
          {
            draft.items.filter((i) =>
              wishes.some(
                (w) => w.catalogId === i.catalogId && w.status === "purchased",
              ),
            ).length
          }
          /{draft.items.length}
        </p>
      )}
      {isTier ? (
        <>
          {levels.map((l) => dropGroup(l.id, l.label, l))}
          {dropGroup(null, "Нераспределённые")}
        </>
      ) : (
        dropGroup(null, "Порядок объектов")
      )}
      <div className={s.row}>
        <button
          className={s.button}
          onClick={() => {
            setExportOpen((v) => !v);
            setStatus("");
          }}
        >
          Поделиться текстом
        </button>
        {existing && (
          <button
            className={s.danger}
            onClick={() => {
              if (window.confirm("Удалить эту работу?"))
                try {
                  remove(draft.id);
                  skip.current = true;
                  navigate("/collections", { replace: true });
                } catch {
                  setError("Не удалось удалить работу.");
                }
            }}
          >
            Удалить
          </button>
        )}
      </div>
      {exportOpen && (
        <label className={s.field}>
          Текст для отправки
          <textarea
            readOnly
            rows={5}
            value={collectionText(
              draft,
              (id) => getCatalogObject(id)?.title ?? id,
            )}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button
            className={s.button}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  collectionText(
                    draft,
                    (id) => getCatalogObject(id)?.title ?? id,
                  ),
                );
                setStatus("Текст скопирован.");
              } catch {
                setStatus("Скопируйте текст из поля.");
              }
            }}
          >
            Копировать
          </button>
        </label>
      )}
      {status && <p role="status">{status}</p>}
      {picker && (
        <CollectionPicker
          existing={draft.items.map((i) => i.catalogId)}
          onAdd={(ids) => {
            update({ items: addCollectionItems(draft.items, ids) });
            setPicker(false);
          }}
          onClose={() => setPicker(false)}
        />
      )}
    </section>
  );
}
