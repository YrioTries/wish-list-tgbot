import { PageHeading } from "@/shared/ui/page-heading/PageHeading";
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
  addCollectionItems,
  moveCollectionItem,
  placeCollectionItem,
  collectionText,
  type Collection,
  type CollectionItem,
} from "@/entities/collection";
import { bindTelegramClosingConfirmation } from "@/shared/lib/telegram";
import { AdaptiveDialog } from "@/shared/ui/adaptive-dialog/AdaptiveDialog";
import { TierBoard } from "./TierBoard";
import tierStyles from "./TierBoard.module.css";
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
    if (!dirty) return;
    const listener = (e: BeforeUnloadEvent) => {
      if (!skip.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", listener);
    const unbindTelegram = bindTelegramClosingConfirmation();
    return () => {
      window.removeEventListener("beforeunload", listener);
      unbindTelegram();
    };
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
  const isTier = draft.kind === "tierlist";
  function update(patch: Partial<Collection>) {
    setDraft((d) => ({ ...d, ...patch }));
    setStatus("");
    setError("");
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
          if (drag) place(drag, null, item.catalogId);
        }}
        data-drop-item={item.catalogId}
        data-drop-tier={item.tier ?? ""}
        data-drop={zone === item.catalogId}
      >
        <span
          className={styles.grip}
          aria-hidden="true"
          draggable={false}
          onDragStart={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            setDrag(item.catalogId);
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const target = touchTarget(e);
            setZone(
              target?.dataset.dropItem ?? target?.dataset.dropLevel ?? "",
            );
            if (e.clientY < 65) window.scrollBy(0, -18);
            else if (e.clientY > window.innerHeight - 85)
              window.scrollBy(0, 18);
          }}
          onPointerUp={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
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
            {index + 1 + ". "}
            {title}
          </strong>
          <small>{o?.category}</small>
        </div>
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
                items: moveCollectionItem(draft.items, item.catalogId, 1),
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
  function dropGroup(tier: string | null, label: string) {
    const group = draft.items;
    return (
      <div
        key={tier ?? "unranked"}
        className={styles.level}
        data-ranked={false}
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
        <h2>{label}</h2>
        {group.map((item, index) => itemCard(item, index, group))}
        {!group.length && <p className={styles.empty}>Нет объектов.</p>}
      </div>
    );
  }
  function saveDraft(): boolean {
    try {
      save(draft);
      setBaseline(JSON.stringify(draft));
      setError("");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось сохранить работу.");
      return false;
    }
  }
  function persist() {
    if (!saveDraft()) return;
    skip.current = true;
    navigate("/collections", { replace: true });
  }
  return (
    <section className={s.page}>
      {isTier && (
        <button
          className={s.button}
          style={{ justifySelf: "start" }}
          onClick={() => navigate("/collections")}
        >
          <ArrowLeft size={17} /> Подборки и тир-листы
        </button>
      )}
      <div className={isTier ? tierStyles.workspace : styles.bundleWorkspace}>
        <PageHeading
          title={
            existing
              ? "Редактирование"
              : isTier
                ? "Новый тир-лист"
                : "Новая подборка"
          }
          actions={
            <div className={s.row}>
              {!isTier && (
                <button
                  className={s.button + " " + styles.editorBack}
                  onClick={() => navigate("/collections")}
                >
                  <ArrowLeft size={17} /> Назад
                </button>
              )}
              <button className={s.primary} onClick={persist}>
                Сохранить
              </button>
            </div>
          }
        />
        <div className={isTier ? tierStyles.settings : s.panel}>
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
                update({
                  visibility: e.target.value as Collection["visibility"],
                })
              }
            >
              <option value="private">Приватный</option>
              <option value="friends">Для друзей</option>
              <option value="link">По ссылке</option>
              <option value="public">Публичный</option>
            </select>
          </label>
          <small className={s.muted}>
            Работа сохраняется на этом устройстве. Публикация в сообществе ещё
            не подключена.
          </small>
        </div>
        {error && (
          <p role="alert" className={s.error}>
            {error}
          </p>
        )}
        {isTier ? (
          <TierBoard
            draft={draft}
            onChange={update}
            onAdd={() => setPicker(true)}
          />
        ) : (
          <>
            <div className={s.heading}>
              <h2>Объекты</h2>
              <div className={s.row}>
                <button className={s.primary} onClick={() => setPicker(true)}>
                  <Plus size={16} /> Объекты
                </button>
              </div>
            </div>
            <p className={s.muted}>
              Приобретено:{" "}
              {
                draft.items.filter((i) =>
                  wishes.some(
                    (w) =>
                      w.catalogId === i.catalogId && w.status === "purchased",
                  ),
                ).length
              }
              /{draft.items.length}
            </p>
            {dropGroup(null, "Порядок объектов")}
          </>
        )}
      </div>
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
      {blocker.state === "blocked" && (
        <AdaptiveDialog
          title="Сохранить изменения?"
          centered
          onClose={() => blocker.reset()}
          footer={
            <>
              <button
                type="button"
                className={s.button}
                onClick={() => {
                  skip.current = true;
                  blocker.proceed();
                }}
              >
                Не сохранять
              </button>
              <button
                type="button"
                className={s.primary}
                onClick={() => {
                  if (saveDraft()) {
                    skip.current = true;
                    blocker.proceed();
                  }
                }}
              >
                Сохранить
              </button>
            </>
          }
        >
          <p>Перед выходом можно сохранить внесённые изменения.</p>
          {error && (
            <p role="alert" className={s.error}>
              {error}
            </p>
          )}
        </AdaptiveDialog>
      )}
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
