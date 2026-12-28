import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Filter,
  Pin,
  Search,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useDesktopViewport } from "@/shared/lib/responsive/useDesktopViewport";
import { TopicChip, topicCatalogLink } from "@/shared/ui/topic-chip/TopicChip";
import {
  fitInterestPreview,
  QUICK_INTEREST_LIMIT,
  searchInterests,
  uniqueInterests,
} from "@/shared/lib/interests/interestModel";
import s from "./InterestPicker.module.css";

interface PickerProps {
  items: readonly string[];
  selected?: readonly string[];
  title: string;
  trigger: ReactNode;
  mode: "filter" | "edit" | "view";
  onPick?: (item: string) => void;
  pins?: readonly string[];
  onPin?: (item: string) => boolean;
  links?: boolean;
}

export function InterestPicker({
  items,
  selected = [],
  title,
  trigger,
  mode,
  onPick,
  pins = [],
  onPin,
  links,
}: PickerProps) {
  const desktop = useDesktopViewport();
  const anchor = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [opened, setOpened] = useState(false);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const visible = searchInterests(items, query);
  const close = () => dialog.current?.close();

  useLayoutEffect(() => {
    if (!opened || !desktop) return;
    const update = () => {
      const box = dialog.current;
      const button = anchor.current;
      if (!box || !button) return;
      const rect = button.getBoundingClientRect();
      const availableBelow = window.innerHeight - rect.bottom - 12;
      const availableAbove = rect.top - 12;
      const below =
        availableBelow >= Math.min(box.scrollHeight + 20, 380) ||
        availableBelow >= availableAbove;
      box.style.setProperty(
        "--picker-max-height",
        Math.max(140, below ? availableBelow : availableAbove) + "px",
      );
      box.style.left =
        Math.max(
          10,
          Math.min(rect.left, window.innerWidth - box.offsetWidth - 10),
        ) + "px";
      box.style.top =
        (below
          ? rect.bottom + 7
          : Math.max(10, rect.top - box.offsetHeight - 7)) + "px";
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [desktop, opened, query]);

  return (
    <div className={s.picker}>
      <button
        type="button"
        ref={anchor}
        className={s.trigger}
        aria-haspopup="dialog"
        aria-expanded={opened}
        onClick={() => {
          setQuery("");
          setNotice("");
          dialog.current?.showModal();
          setOpened(true);
        }}
      >
        {trigger}
      </button>
      <dialog
        ref={dialog}
        className={s.dialog}
        data-desktop={desktop}
        aria-labelledby={id}
        onClose={() => {
          setOpened(false);
          setQuery("");
          setNotice("");
        }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const rect = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            close();
        }}
      >
        <div className={s.body}>
          <div className={s.heading}>
            <strong id={id}>{title}</strong>
            <button
              className={s.iconButton}
              type="button"
              onClick={close}
              aria-label="Закрыть список интересов"
            >
              <X size={20} />
            </button>
          </div>
          <label className={s.search} data-search-surface>
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              aria-label="Поиск интересов"
              placeholder="Поиск интересов…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {onPin && (
            <small className={s.muted}>
              Закреплено {pins.length} из {QUICK_INTEREST_LIMIT}
            </small>
          )}
          {notice && (
            <small role="status" className={s.muted}>
              {notice}
            </small>
          )}
          <div className={s.options}>
            {mode === "filter" && !query.trim() && (
              <button
                className={s.option}
                type="button"
                aria-pressed={!selected.length}
                onClick={() => {
                  onPick?.("");
                  close();
                }}
              >
                <span>Все интересы</span>
                {!selected.length && <Check size={18} />}
              </button>
            )}
            {visible.map((item) => (
              <div className={s.optionRow} key={item}>
                {mode === "view" ? (
                  links ? (
                    <Link
                      className={s.option}
                      to={topicCatalogLink(item)}
                      onClick={close}
                    >
                      {item}
                    </Link>
                  ) : (
                    <span className={s.option}>{item}</span>
                  )
                ) : mode === "filter" ? (
                  <TopicChip
                    label={item}
                    pressed={selected.includes(item)}
                    onClick={() => {
                      onPick?.(item);
                      close();
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className={s.option}
                    aria-pressed={selected.includes(item)}
                    onClick={() => {
                      onPick?.(item);
                    }}
                  >
                    <span>{item}</span>
                    {selected.includes(item) && (
                      <Check size={18} aria-hidden="true" />
                    )}
                  </button>
                )}
                {onPin && (
                  <button
                    type="button"
                    className={s.iconButton}
                    aria-pressed={pins.includes(item)}
                    aria-label={`${pins.includes(item) ? "Открепить" : "Закрепить"} интерес ${item}`}
                    title={pins.includes(item) ? "Открепить" : "Закрепить"}
                    onClick={() => {
                      setNotice(
                        onPin(item)
                          ? ""
                          : "Можно закрепить не более четырёх интересов.",
                      );
                    }}
                  >
                    <Pin
                      size={17}
                      fill={pins.includes(item) ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                  </button>
                )}
              </div>
            ))}
            {!visible.length && query.trim() && (
              <div className={s.empty}>Интересы не найдены</div>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}

export function InterestFilter({
  items,
  quick,
  selected,
  pinned,
  onSelect,
  onPin,
}: {
  items: readonly string[];
  quick: readonly string[];
  selected: string;
  pinned: readonly string[];
  onSelect: (item: string) => void;
  onPin: (item: string) => boolean;
}) {
  return (
    <div className={s.filter}>
      <div className={s.row} role="group" aria-label="Фильтр по интересам">
        <InterestPicker
          items={items}
          title="Выбрать интерес"
          mode="filter"
          selected={selected ? [selected] : []}
          pins={pinned}
          onPin={onPin}
          onPick={onSelect}
          trigger={
            <>
              <Filter size={15} aria-hidden="true" />
              Все интересы
              <ChevronDown size={15} aria-hidden="true" />
            </>
          }
        />
        {quick.map((item) => (
          <TopicChip
            key={item}
            label={item}
            pressed={selected === item}
            onClick={() => onSelect(selected === item ? "" : item)}
          />
        ))}
      </div>
      {selected && (
        <div className={s.current}>
          <span>Текущий фильтр: {selected}</span>
          <button
            type="button"
            onClick={() => onSelect("")}
            aria-label="Сбросить фильтр интересов"
          >
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

export function InterestPreview({
  items,
  links = false,
  empty,
}: {
  items: readonly string[];
  links?: boolean;
  empty?: ReactNode;
}) {
  const values = uniqueInterests(items);
  const preview = values.slice(0, 6);
  const row = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);
  useLayoutEffect(() => {
    const update = () => {
      if (!row.current || !measure.current) return;
      const children = [...measure.current.children] as HTMLElement[];
      const last = children.pop();
      if (!last) return;
      setCount(
        fitInterestPreview(
          row.current.clientWidth,
          children.map((item) => item.getBoundingClientRect().width),
          last.getBoundingClientRect().width,
          values.length,
        ),
      );
    };
    update();
    const observer = new ResizeObserver(update);
    if (row.current) observer.observe(row.current);
    if (measure.current) observer.observe(measure.current);
    return () => observer.disconnect();
  }, [values.join("\u0000")]);
  if (!values.length) return <>{empty}</>;
  const shown = Math.min(count, preview.length);
  return (
    <div className={s.preview}>
      <div className={s.measure} ref={measure} aria-hidden="true">
        {preview.map((item) => (
          <TopicChip key={item} label={item} />
        ))}
        <span className={s.trigger}>
          Ещё {values.length}
          <ChevronRight size={15} />
        </span>
      </div>
      <div
        className={s.row}
        ref={row}
        role="group"
        aria-label="Интересы профиля"
      >
        {preview
          .slice(0, shown)
          .map((item) =>
            links ? (
              <TopicChip key={item} label={item} to={topicCatalogLink(item)} />
            ) : (
              <TopicChip key={item} label={item} />
            ),
          )}
        {shown < values.length && (
          <InterestPicker
            items={values}
            title="Интересы"
            mode="view"
            links={links}
            trigger={
              <>
                Ещё {values.length - shown}
                <ChevronRight size={15} aria-hidden="true" />
              </>
            }
          />
        )}
      </div>
    </div>
  );
}
