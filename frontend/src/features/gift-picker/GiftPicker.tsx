import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AdaptiveDialog } from "@/shared/ui/adaptive-dialog/AdaptiveDialog";
import { SearchField } from "@/shared/ui/search-bar/SearchBar";
import { TopicChip, TopicRail } from "@/shared/ui/topic-chip/TopicChip";
import {
  broadInterests,
  refinements,
  normalizeGiftFilters,
  emptyGiftFilters,
  giftFilterError,
  giftParams,
  refinementCount,
  type GiftFilters,
} from "@/entities/gift/model/giftFilters";
import s from "@/shared/ui/discovery/Discovery.module.css";
import styles from "./GiftPicker.module.css";
export function GiftPickerTrigger({
  className,
  children,
  initial,
  initialQuery,
  previous,
  onOpen,
  shortcut,
}: {
  className?: string;
  children: ReactNode;
  initial?: GiftFilters;
  initialQuery?: string;
  previous?: URLSearchParams;
  onOpen?: () => void;
  shortcut?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className ?? s.primary}
        data-shortcut={shortcut}
        onClick={() => {
          onOpen?.();
          setOpen(true);
        }}
      >
        {children}
      </button>
      {open && (
        <GiftPicker
          initial={initial}
          initialQuery={initialQuery}
          previous={previous}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
function GiftPicker({
  initial,
  initialQuery = "",
  previous,
  onClose,
}: {
  initial?: GiftFilters;
  initialQuery?: string;
  previous?: URLSearchParams;
  onClose: () => void;
}) {
  const [f, setF] = useState(initial ?? emptyGiftFilters);
  const [query, setQuery] = useState(initialQuery);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState("");
  const nav = useNavigate();
  const toggle = (items: readonly string[], v: string) =>
    items.includes(v) ? items.filter((i) => i !== v) : [...items, v];
  function change(next: GiftFilters) {
    setF(normalizeGiftFilters(next));
    setError("");
  }
  function submit() {
    const message = giftFilterError(f);
    if (message) {
      setError(message);
      return;
    }
    const params = giftParams(f, query, previous);
    onClose();
    nav("/catalog?" + params.toString());
  }
  return (
    <AdaptiveDialog
      title="Подобрать подарок"
      drawer
      onClose={onClose}
      footer={
        <>
          <button
            className={s.button}
            onClick={() => {
              setF(emptyGiftFilters());
              setQuery("");
              setExpanded(false);
              setError("");
            }}
          >
            Сбросить
          </button>
          <button className={s.primary} onClick={submit}>
            Показать результаты
          </button>
        </>
      }
    >
      <SearchField
        value={query}
        onChange={setQuery}
        label="Название, жанр или тематика"
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          }
        }}
      />
      <section className={styles.group}>
        <h3>Интересы</h3>
        <TopicRail wrap label="Основные интересы">
          {broadInterests.map((v) => (
            <TopicChip
              key={v}
              label={v}
              pressed={f.interests.includes(v)}
              onClick={() =>
                change({
                  ...f,
                  interests: toggle(f.interests, v) as GiftFilters["interests"],
                })
              }
            />
          ))}
        </TopicRail>
      </section>
      {!!f.interests.length && (
        <section className={styles.group}>
          <button
            type="button"
            className={styles.accordion}
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            <span>
              Уточнить интересы{" "}
              {refinementCount(f) > 0 && "(" + refinementCount(f) + ")"}
            </span>
            <span>{expanded ? "⌃" : "⌄"}</span>
          </button>
          {expanded &&
            broadInterests
              .filter((v) => f.interests.includes(v))
              .map((v) => (
                <section className={styles.refinement} key={v}>
                  <h3>{v}</h3>
                  {refinements
                    .filter(
                      (r) =>
                        r.group === v &&
                        (!("parent" in r) ||
                          f.refinements[r.parent]?.includes(r.requires)),
                    )
                    .map((r) => (
                      <div key={r.id} className={styles.group}>
                        <small>{r.label}</small>
                        <TopicRail wrap label={v + " — " + r.label}>
                          {r.values.map((value) => (
                            <TopicChip
                              key={value}
                              label={value}
                              kind={
                                r.id.endsWith("Genre")
                                  ? "genre"
                                  : r.id === "gameType" || r.id === "filmFormat"
                                    ? "category"
                                    : "interest"
                              }
                              pressed={Boolean(
                                f.refinements[r.id]?.includes(value),
                              )}
                              onClick={() =>
                                change({
                                  ...f,
                                  refinements: {
                                    ...f.refinements,
                                    [r.id]: toggle(
                                      f.refinements[r.id] ?? [],
                                      value,
                                    ),
                                  },
                                })
                              }
                            />
                          ))}
                        </TopicRail>
                      </div>
                    ))}
                </section>
              ))}
        </section>
      )}
      <div className={styles.two}>
        <label className={s.field}>
          Возраст
          <input
            inputMode="numeric"
            type="number"
            min={0}
            step={1}
            placeholder="Необязательно"
            value={f.age}
            onChange={(e) => change({ ...f, age: e.target.value })}
          />
        </label>
        <label className={s.field}>
          Пол
          <select
            value={f.gender}
            onChange={(e) =>
              change({ ...f, gender: e.target.value as GiftFilters["gender"] })
            }
          >
            <option value="">Неважно</option>
            <option value="male">Мужской</option>
            <option value="female">Женский</option>
          </select>
        </label>
      </div>
      <section className={styles.group}>
        <h3>Бюджет</h3>
        <div className={styles.two}>
          {(["min", "max"] as const).map((v, i) => (
            <label className={s.field} key={v}>
              {i ? "До, ₽" : "От, ₽"}
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                placeholder="Без ограничения"
                value={f[v]}
                onChange={(e) => change({ ...f, [v]: e.target.value })}
              />
            </label>
          ))}
        </div>
      </section>
      {error && (
        <p role="alert" className={s.error}>
          {error}
        </p>
      )}
    </AdaptiveDialog>
  );
}
