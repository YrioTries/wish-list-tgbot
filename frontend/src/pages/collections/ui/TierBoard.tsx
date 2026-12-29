import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { GripHorizontal, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getCatalogObject } from "@/entities/catalog";
import {
  defaultLevels,
  levelColors,
  levelInk,
  moveLevelBefore,
  normalizeTierLabelWidth,
  tierLabelWidth,
  placeCollectionItem,
  removeLevel,
  type Collection,
  type CollectionItem,
  type Level,
} from "@/entities/collection/model/collectionModel";
import s from "@/shared/ui/discovery/Discovery.module.css";
import styles from "./TierBoard.module.css";

type Target = { tier: string | null; before?: string; trash?: boolean };
type Gesture = {
  id: string;
  x: number;
  y: number;
  startX: number;
  startY: number;
  active: boolean;
  timer?: number;
};
type LevelGesture = {
  id: string;
  pointer: number;
  x: number;
  y: number;
  startY: number;
  active: boolean;
};
type LevelTarget = { before: string | null };
type ResizeGesture = {
  pointer: number;
  startX: number;
  base: number;
  scale: number;
  max: number;
  width: number;
  changed: boolean;
};
type Undo = { item: CollectionItem; before?: string };
export function TierBoard({
  draft,
  onChange,
  onAdd,
}: {
  draft: Collection;
  onChange: (patch: Partial<Collection>) => void;
  onAdd: () => void;
}) {
  const levels = draft.levels ?? defaultLevels();
  const navigate = useNavigate();
  const board = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  const levelGesture = useRef<LevelGesture | null>(null);
  const levelFrame = useRef(0);
  const [levelDrag, setLevelDrag] = useState<{
    id: string;
    target: LevelTarget | null;
  } | null>(null);
  const resizeGesture = useRef<ResizeGesture | null>(null);
  const [previewWidth, setPreviewWidth] = useState<number | null>(null);
  const width = normalizeTierLabelWidth(draft.labelWidth);
  const latest = useRef({ draft, onChange });
  latest.current = { draft, onChange };
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(0);
  const frame = useRef(0);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(
    null,
  );
  const [target, setTarget] = useState<Target | null>(null);
  const [popup, setPopup] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const menuButton = useRef<HTMLButtonElement | null>(null);
  const [menuPosition, setMenuPosition] = useState({
    left: 8,
    top: 8,
    maxHeight: 300,
  });
  const [undo, setUndo] = useState<Undo | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const undoTimer = useRef(0);
  function positionMenu(button: HTMLButtonElement) {
    const r = button.getBoundingClientRect(),
      bottom = innerHeight - (innerWidth <= 650 ? 82 : 12),
      above = r.top - 64,
      below = bottom - r.bottom;
    const up = below < 305 && above > below,
      maxHeight = Math.max(100, Math.min(305, up ? above : below));
    setMenuPosition({
      left: Math.max(8, Math.min(r.right - 190, innerWidth - 198)),
      top: Math.max(
        8,
        Math.min(up ? r.top - maxHeight : r.bottom, bottom - maxHeight),
      ),
      maxHeight,
    });
  }
  function deleteItem(id: string) {
    const { draft, onChange } = latest.current;
    const item = draft.items.find((i) => i.catalogId === id);
    if (!item) return;
    const group = draft.items.filter((i) => i.tier === item.tier);
    setUndo({
      item,
      before: group[group.findIndex((i) => i.catalogId === id) + 1]?.catalogId,
    });
    clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndo(null), 6500);
    onChange({ items: draft.items.filter((i) => i.catalogId !== id) });
    setAnnouncement("Объект удалён из тир-листа. Доступна отмена.");
  }
  function restore() {
    if (!undo) return;
    const tier = levels.some((l) => l.id === undo.item.tier)
      ? undo.item.tier
      : null;
    if (!draft.items.some((i) => i.catalogId === undo.item.catalogId))
      onChange({
        items: placeCollectionItem(
          [...draft.items, undo.item],
          undo.item.catalogId,
          tier,
          undo.before,
        ),
      });
    setUndo(null);
    clearTimeout(undoTimer.current);
    setAnnouncement("Объект восстановлен.");
  }
  function hit(x: number, y: number): Target | null {
    const el = document.elementFromPoint(x, y);
    if (!el || !board.current?.contains(el)) return null;
    if (el.closest("[data-tier-trash]")) return { tier: null, trash: true };
    const row = el.closest<HTMLElement>("[data-tier-row]");
    if (!row) return null;
    const tier = row.dataset.tierRow || null;
    const tile = el.closest<HTMLElement>("[data-tier-tile]");
    if (tile) {
      const id = tile.dataset.tierTile!;
      const box = tile.getBoundingClientRect();
      if (x < box.left + box.width / 2) return { tier, before: id };
      const items = latest.current.draft.items.filter((i) => i.tier === tier);
      return {
        tier,
        before:
          items[items.findIndex((i) => i.catalogId === id) + 1]?.catalogId,
      };
    }
    return { tier };
  }
  function paint() {
    const g = gesture.current;
    if (!g?.active) return;
    setDrag({ id: g.id, x: g.x, y: g.y });
    setTarget(hit(g.x, g.y));
  }
  function scrollNearEdge(y: number) {
    const edge = 90;
    const dy =
      y < edge
        ? -Math.ceil((edge - y) / 5)
        : y > innerHeight - edge - 45
          ? Math.ceil((y - (innerHeight - edge - 45)) / 5)
          : 0;
    if (!dy) return false;
    let node = board.current?.parentElement;
    while (
      node &&
      !(
        node.scrollHeight > node.clientHeight &&
        /auto|scroll/.test(getComputedStyle(node).overflowY)
      )
    )
      node = node.parentElement;
    if (node) node.scrollBy(0, dy);
    else window.scrollBy(0, dy);
    return true;
  }
  function autoScroll() {
    const g = gesture.current;
    if (!g?.active) return;
    if (scrollNearEdge(g.y)) paint();
    frame.current = requestAnimationFrame(autoScroll);
  }
  function levelHit(g: LevelGesture): LevelTarget | null {
    if (!rowsRef.current) return null;
    const bounds = rowsRef.current.getBoundingClientRect();
    if (
      g.x < bounds.left - 24 ||
      g.x > bounds.right + 24 ||
      g.y < bounds.top - 24 ||
      g.y > bounds.bottom + 24
    )
      return null;
    const rows = Array.from(
      rowsRef.current.querySelectorAll<HTMLElement>("[data-tier-row]"),
    );
    const next = rows.find((row) => {
      const r = row.getBoundingClientRect();
      return row.dataset.tierRow !== g.id && g.y < r.top + r.height / 2;
    });
    return { before: next?.dataset.tierRow ?? null };
  }
  function paintLevel() {
    const g = levelGesture.current;
    if (g?.active) setLevelDrag({ id: g.id, target: levelHit(g) });
  }
  function scrollLevel() {
    const g = levelGesture.current;
    if (!g?.active) return;
    if (scrollNearEdge(g.y)) paintLevel();
    levelFrame.current = requestAnimationFrame(scrollLevel);
  }
  function startLevel(e: ReactPointerEvent<HTMLButtonElement>, id: string) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      gesture.current ||
      levelGesture.current ||
      resizeGesture.current
    )
      return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    levelGesture.current = {
      id,
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startY: e.clientY,
      active: false,
    };
    setMenu(null);
    setPopup(null);
  }
  function moveLevel(e: ReactPointerEvent<HTMLButtonElement>) {
    const g = levelGesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    g.x = e.clientX;
    g.y = e.clientY;
    if (!g.active && Math.abs(g.y - g.startY) >= 5) {
      g.active = true;
      levelFrame.current = requestAnimationFrame(scrollLevel);
    }
    paintLevel();
  }
  function finishLevel(commit: boolean, pointer?: number) {
    const g = levelGesture.current;
    if (!g || (pointer !== undefined && g.pointer !== pointer)) return;
    const target = commit && g.active ? levelHit(g) : null;
    levelGesture.current = null;
    cancelAnimationFrame(levelFrame.current);
    setLevelDrag(null);
    if (target) {
      const { draft, onChange } = latest.current;
      const levels = draft.levels ?? defaultLevels();
      const next = moveLevelBefore(levels, g.id, target.before);
      if (next.some((l, i) => l.id !== levels[i].id)) {
        onChange({ levels: next });
        setAnnouncement("Уровень перемещён.");
      }
    }
  }
  function startResize(e: ReactPointerEvent<HTMLDivElement>) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      gesture.current ||
      levelGesture.current ||
      resizeGesture.current
    )
      return;
    const label = e.currentTarget.parentElement;
    const row = label?.parentElement;
    if (!label || !row || !board.current) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    const css = getComputedStyle(board.current);
    const scale = Number(css.getPropertyValue("--tier-label-scale")) || 1;
    const tileSize =
      board.current.querySelector<HTMLElement>(
        "[data-tier-tile], [data-tier-add-tile]",
      )?.offsetWidth ?? 74;
    const controls = parseFloat(css.getPropertyValue("--tier-controls-width"));
    const max = Math.min(
      tierLabelWidth.max,
      Math.max(
        tierLabelWidth.min,
        Math.floor((row.clientWidth - controls - tileSize - 12) / scale),
      ),
    );
    const base = label.getBoundingClientRect().width / scale;
    resizeGesture.current = {
      pointer: e.pointerId,
      startX: e.clientX,
      base,
      scale,
      max,
      width,
      changed: false,
    };
    setMenu(null);
    setPopup(null);
  }
  function moveResize(e: ReactPointerEvent<HTMLDivElement>) {
    const g = resizeGesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    const delta = e.clientX - g.startX;
    if (!g.changed && Math.abs(delta) < 2) return;
    g.changed = true;
    g.width = normalizeTierLabelWidth(
      Math.min(g.max, g.base + delta / g.scale),
    );
    setPreviewWidth(g.width);
  }
  function finishResize(commit: boolean, pointer?: number) {
    const g = resizeGesture.current;
    if (!g || (pointer !== undefined && pointer !== g.pointer)) return;
    resizeGesture.current = null;
    setPreviewWidth(null);
    if (
      commit &&
      g.changed &&
      g.width !== normalizeTierLabelWidth(latest.current.draft.labelWidth)
    )
      latest.current.onChange({ labelWidth: g.width });
  }
  function activate() {
    const g = gesture.current;
    if (!g || g.active) return;
    g.active = true;
    setPopup(null);
    setMenu(null);
    paint();
    frame.current = requestAnimationFrame(autoScroll);
  }
  function start(id: string, x: number, y: number, touch: boolean) {
    if (gesture.current || levelGesture.current || resizeGesture.current)
      return;
    suppressClick.current = 0;
    gesture.current = { id, x, y, startX: x, startY: y, active: false };
    if (touch) gesture.current.timer = window.setTimeout(activate, 360);
  }
  function move(x: number, y: number, touch: boolean) {
    const g = gesture.current;
    if (!g) return;
    g.x = x;
    g.y = y;
    if (!g.active && Math.hypot(x - g.startX, y - g.startY) > 8) {
      if (touch) {
        end(false);
        return;
      }
      activate();
    }
    if (g.active) paint();
  }
  function end(commit: boolean) {
    const g = gesture.current;
    if (!g) return;
    clearTimeout(g.timer);
    cancelAnimationFrame(frame.current);
    if (g.active) {
      suppressClick.current = Date.now() + 500;
      const t = commit ? hit(g.x, g.y) : null;
      if (t?.trash) deleteItem(g.id);
      else if (t) {
        const { draft, onChange } = latest.current;
        onChange({
          items: placeCollectionItem(draft.items, g.id, t.tier, t.before),
        });
        setAnnouncement("Объект перемещён.");
      }
    }
    gesture.current = null;
    setDrag(null);
    setTarget(null);
  }
  useEffect(() => {
    const mouseMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || e.pointerType === "pen")
        move(e.clientX, e.clientY, false);
    };
    const mouseUp = (e: PointerEvent) => {
      if (e.pointerType !== "touch") end(true);
    };
    const touchMove = (e: TouchEvent) => {
      if (!gesture.current || !e.touches[0]) return;
      move(e.touches[0].clientX, e.touches[0].clientY, true);
      if (gesture.current?.active && e.cancelable) e.preventDefault();
    };
    const touchEnd = (e: TouchEvent) => {
      if (gesture.current?.active && e.cancelable) e.preventDefault();
      end(true);
    };
    const cancel = () => {
      end(false);
      finishLevel(false);
      finishResize(false);
    };
    const outside = (e: PointerEvent) => {
      const el = e.target as HTMLElement;
      if (!el.closest("[data-tier-popup],[data-tier-tile]")) setPopup(null);
      if (!el.closest("[data-level-menu]")) setMenu(null);
    };
    const escape = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        cancel();
        setPopup(null);
        setMenu(null);
      }
    };
    const scroll = (e: Event) => {
      // A scheduled scroll (including focusing a tile on mobile) must not
      // immediately dismiss a just-opened popup. Keep it anchored while visible.
      setPopup((current) => {
        if (!current) return null;
        const tile = Array.from(
          board.current?.querySelectorAll<HTMLElement>("[data-tier-tile]") ??
            [],
        ).find((el) => el.dataset.tierTile === current.id);
        if (!tile) return null;
        const r = tile.getBoundingClientRect();
        if (
          r.bottom < 0 ||
          r.top > innerHeight ||
          r.right < 0 ||
          r.left > innerWidth
        )
          return null;
        return {
          id: current.id,
          x: Math.min(Math.max(8, r.left), innerWidth - 248),
          y: Math.max(8, Math.min(r.bottom + 6, innerHeight - 220)),
        };
      });
      if (!(
        e.target instanceof Element && e.target.closest("[data-level-menu]")
      )) {
        const button = menuButton.current;
        if (
          button?.isConnected &&
          button.getAttribute("aria-expanded") === "true"
        )
          positionMenu(button);
      }
    };
    window.addEventListener("pointermove", mouseMove);
    window.addEventListener("pointerup", mouseUp);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("touchmove", touchMove, { passive: false });
    window.addEventListener("touchend", touchEnd, { passive: false });
    window.addEventListener("touchcancel", cancel);
    window.addEventListener("blur", cancel);
    window.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", scroll);
    return () => {
      window.removeEventListener("pointermove", mouseMove);
      window.removeEventListener("pointerup", mouseUp);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("touchend", touchEnd);
      window.removeEventListener("touchcancel", cancel);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", scroll);
      cancelAnimationFrame(frame.current);
      cancelAnimationFrame(levelFrame.current);
      clearTimeout(gesture.current?.timer);
      clearTimeout(undoTimer.current);
    };
  }, []);
  function keyboard(e: KeyboardEvent<HTMLButtonElement>, item: CollectionItem) {
    if (e.key === "Delete") {
      e.preventDefault();
      deleteItem(item.catalogId);
      board.current?.focus();
      return;
    }
    if (
      !e.altKey ||
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
    )
      return;
    e.preventDefault();
    const group = draft.items.filter((i) => i.tier === item.tier),
      i = group.findIndex((i) => i.catalogId === item.catalogId);
    let next: Target | undefined;
    if (e.key === "ArrowLeft" && i > 0)
      next = { tier: item.tier, before: group[i - 1].catalogId };
    if (e.key === "ArrowRight" && i < group.length - 1)
      next = { tier: item.tier, before: group[i + 2]?.catalogId };
    const rows = [...levels.map((l) => l.id), null],
      index = rows.indexOf(item.tier);
    const dest = index + (e.key === "ArrowUp" ? -1 : 1);
    if (
      (e.key === "ArrowUp" || e.key === "ArrowDown") &&
      dest >= 0 &&
      dest < rows.length
    )
      next = { tier: rows[dest] };
    if (next) {
      onChange({
        items: placeCollectionItem(
          draft.items,
          item.catalogId,
          next.tier,
          next.before,
        ),
      });
      setAnnouncement(
        "Объект перемещён: " +
          (levels.find((l) => l.id === next.tier)?.label ?? "Нераспределённые"),
      );
      requestAnimationFrame(() =>
        Array.from(
          board.current?.querySelectorAll<HTMLButtonElement>(
            "[data-tier-tile]",
          ) ?? [],
        )
          .find((el) => el.dataset.tierTile === item.catalogId)
          ?.focus(),
      );
    }
  }
  function editLevel(id: string, patch: Partial<Level>) {
    onChange({
      levels: levels.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    });
  }
  function levelKeyboard(e: KeyboardEvent<HTMLButtonElement>, id: string) {
    if (levelGesture.current || !["ArrowUp", "ArrowDown"].includes(e.key))
      return;
    e.preventDefault();
    const i = levels.findIndex((l) => l.id === id);
    if (e.key === "ArrowUp" && i > 0)
      onChange({ levels: moveLevelBefore(levels, id, levels[i - 1].id) });
    else if (e.key === "ArrowDown" && i < levels.length - 1)
      onChange({
        levels: moveLevelBefore(levels, id, levels[i + 2]?.id ?? null),
      });
    else return;
    setAnnouncement("Уровень перемещён.");
  }
  function tile(item: CollectionItem) {
    const object = getCatalogObject(item.catalogId),
      title = object?.title ?? "Недоступный объект";
    return (
      <button
        type="button"
        key={item.catalogId}
        className={styles.tile}
        data-tier-tile={item.catalogId}
        data-moving={drag?.id === item.catalogId}
        data-insert={
          target?.before === item.catalogId && drag?.id !== item.catalogId
        }
        aria-label={title}
        aria-describedby="tier-keyboard-help"
        onPointerDown={(e) => {
          if (e.pointerType !== "touch" && e.button === 0)
            start(item.catalogId, e.clientX, e.clientY, false);
        }}
        onTouchStart={(e) => {
          if (e.touches.length === 1)
            start(
              item.catalogId,
              e.touches[0].clientX,
              e.touches[0].clientY,
              true,
            );
        }}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => keyboard(e, item)}
        onClick={(e) => {
          if (e.detail !== 0 && Date.now() < suppressClick.current) return;
          const r = e.currentTarget.getBoundingClientRect();
          setPopup((p) =>
            p?.id === item.catalogId
              ? null
              : {
                  id: item.catalogId,
                  x: Math.min(Math.max(8, r.left), innerWidth - 248),
                  y: Math.max(8, Math.min(r.bottom + 6, innerHeight - 220)),
                },
          );
        }}
      >
        {object ? (
          <img src={object.image} alt="" draggable={false} />
        ) : (
          <span className={styles.missing}>?</span>
        )}
        {draft.showTitles && <span className={styles.caption}>{title}</span>}
      </button>
    );
  }
  function row(tier: string | null, level?: Level) {
    return (
      <div
        key={tier ?? "unranked"}
        data-tier-row={tier ?? ""}
        data-level-moving={!!level && levelDrag?.id === level.id}
        data-level-insert={
          level && levelDrag?.target
            ? levelDrag.target.before === level.id
              ? "before"
              : levelDrag.target.before === null &&
                  levels.filter((l) => l.id !== levelDrag.id).at(-1)?.id ===
                    level.id
                ? "after"
                : undefined
            : undefined
        }
        data-target={
          !!drag && !!target && !target.trash && target.tier === tier
        }
        className={level ? styles.level : styles.unranked}
        style={
          level
            ? { background: level.color, color: levelInk(level.color) }
            : undefined
        }
      >
        {level ? (
          <div className={styles.label}>
            <strong data-long-label={level.label.length > 6}>
              {level.label}
            </strong>
            <div
              className={styles.separator}
              role="separator"
              tabIndex={0}
              aria-label="Ширина колонки названий уровней"
              aria-orientation="vertical"
              aria-valuemin={tierLabelWidth.min}
              aria-valuemax={tierLabelWidth.max}
              aria-valuenow={previewWidth ?? width}
              onPointerDown={startResize}
              onPointerMove={moveResize}
              onPointerUp={(e) => finishResize(true, e.pointerId)}
              onPointerCancel={(e) => finishResize(false, e.pointerId)}
              onLostPointerCapture={(e) => finishResize(false, e.pointerId)}
              onKeyDown={(e) => {
                if (
                  resizeGesture.current ||
                  !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)
                )
                  return;
                e.preventDefault();
                const next =
                  e.key === "Home"
                    ? tierLabelWidth.min
                    : e.key === "End"
                      ? tierLabelWidth.max
                      : normalizeTierLabelWidth(
                          width + (e.key === "ArrowRight" ? 8 : -8),
                        );
                onChange({ labelWidth: next });
              }}
            />
          </div>
        ) : (
          <h2>Нераспределённые</h2>
        )}
        <div className={styles.tiles} data-tier-tiles="">
          {draft.items.filter((i) => i.tier === tier).map(tile)}
          {!level && (
            <button
              type="button"
              className={styles.addTile}
              data-tier-add-tile=""
              aria-label="Добавить объекты"
              onClick={onAdd}
            >
              <Plus size={25} />
            </button>
          )}
        </div>
        {level && (
          <div className={styles.levelControls}>
            <div data-level-menu className={styles.menuAnchor}>
              <button
                type="button"
                className={styles.menuTrigger}
                aria-label={"Настройки уровня " + level.label}
                aria-expanded={menu === level.id}
                onClick={(e) => {
                  menuButton.current = e.currentTarget;
                  positionMenu(e.currentTarget);
                  setMenu(menu === level.id ? null : level.id);
                }}
              >
                <MoreHorizontal size={19} />
              </button>
              {menu === level.id &&
                createPortal(
                  <div
                    data-level-menu
                    className={styles.menu}
                    style={menuPosition}
                  >
                    <label>
                      Название
                      <input
                        aria-label="Название уровня"
                        maxLength={24}
                        value={level.label}
                        onChange={(e) =>
                          editLevel(level.id, { label: e.target.value })
                        }
                      />
                    </label>
                    <label className={styles.color}>
                      Цвет{" "}
                      <input
                        type="color"
                        aria-label={"Цвет уровня " + level.label}
                        value={level.color}
                        onChange={(e) =>
                          editLevel(level.id, { color: e.target.value })
                        }
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(removeLevel(draft, level.id));
                        setMenu(null);
                      }}
                    >
                      <Trash2 size={15} /> Удалить уровень
                    </button>
                    <button type="button" onClick={() => setMenu(null)}>
                      Готово
                    </button>
                  </div>,
                  document.body,
                )}
            </div>
            <button
              type="button"
              className={styles.levelHandle}
              aria-label={"Переместить уровень " + level.label}
              aria-keyshortcuts="ArrowUp ArrowDown"
              onPointerDown={(e) => startLevel(e, level.id)}
              onPointerMove={moveLevel}
              onPointerUp={(e) => finishLevel(true, e.pointerId)}
              onPointerCancel={(e) => finishLevel(false, e.pointerId)}
              onLostPointerCapture={(e) => finishLevel(false, e.pointerId)}
              onKeyDown={(e) => levelKeyboard(e, level.id)}
            >
              <GripHorizontal size={17} />
            </button>
          </div>
        )}
      </div>
    );
  }
  const dragged = drag && getCatalogObject(drag.id);
  const selected = popup && getCatalogObject(popup.id);
  return (
    <div
      ref={board}
      className={styles.board}
      tabIndex={-1}
      style={
        {
          "--tier-label-width": (previewWidth ?? width) + "px",
        } as CSSProperties
      }
      data-resizing={previewWidth !== null}
    >
      <div className={s.heading}>
        <h2>Уровни</h2>
        <div className={s.row}>
          <button
            className={s.button}
            onClick={() =>
              onChange({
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
          <button className={s.button} onClick={onAdd}>
            <Plus size={16} /> Объекты
          </button>
        </div>
      </div>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={!!draft.showTitles}
          onChange={(e) => onChange({ showTitles: e.target.checked })}
        />{" "}
        Показывать названия объектов
      </label>
      <p id="tier-keyboard-help" className={styles.help}>
        Перетащите объект. На клавиатуре: Alt + стрелки — перемещение, Delete —
        удаление.
      </p>
      <div className={styles.ranking}>
        <div ref={rowsRef} className={styles.rows}>
          {levels.map((l) => row(l.id, l))}
        </div>
        <div
          className={styles.trash}
          data-tier-trash=""
          data-dragging={!!drag}
          data-target={!!target?.trash}
        >
          <Trash2 size={24} />
          <span>Убрать</span>
        </div>
      </div>
      {row(null)}
      {undo && (
        <div className={styles.undo} role="status">
          Объект убран{" "}
          <button type="button" onClick={restore}>
            Отменить
          </button>
        </div>
      )}
      <span className={styles.visuallyHidden} aria-live="polite">
        {announcement}
      </span>
      {drag &&
        createPortal(
          <div
            className={styles.ghost}
            style={{ left: drag.x, top: drag.y } as CSSProperties}
          >
            {dragged && <img src={dragged.image} alt="" />}
          </div>,
          document.body,
        )}
      {popup &&
        createPortal(
          <div
            data-tier-popup=""
            className={styles.popup}
            style={{ left: Math.max(8, popup.x), top: popup.y }}
            role="dialog"
            aria-label="Объект"
          >
            <strong>{selected?.title ?? "Недоступный объект"}</strong>
            {selected && (
              <>
                <p>Перейти к карточке объекта?</p>
                <button
                  className={s.primary}
                  type="button"
                  onClick={() => {
                    setPopup(null);
                    navigate(
                      "/catalog?object=" + encodeURIComponent(selected.id),
                    );
                  }}
                >
                  Перейти
                </button>
              </>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
