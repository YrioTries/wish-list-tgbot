import { Link, useSearchParams } from "react-router-dom";
import { useState, useRef } from "react";
import { ArrowLeft, Plus, LayoutGrid, List, ChevronDown } from "lucide-react";
import {
  WishImage,
  visibilityLabels,
  type Wish,
  type Wishlist,
} from "@/entities/wish";
import {
  WishlistActions,
  WishlistDialog,
  type EditorState,
} from "./WishlistControls";
import { useVisible } from "@/features/social/store";
import { Card, money } from "@/features/social/Cards";
import cover from "@/shared/assets/home/cottage.png";
import styles from "./WishlistCover.module.css";
import filters from "./WishlistFilters.module.css";
import {
  usePersonalization,
  resolveWishlistCard,
  frameTone,
} from "@/shared/lib/personalization";

function getWishlistImage(wishes: Wish[], id: string) {
  const first = wishes.find(
    (wish) => wish.wishlistId === id && wish.status === "wanted",
  );
  return {
    image: first?.image || cover,
    customImageUrl: first?.photo || first?.customImageUrl,
  };
}

function WishlistOverview({
  guest,
  lists,
  wishes,
}: {
  guest: boolean;
  lists: Wishlist[];
  wishes: Wish[];
}) {
  const [editor, setEditor] = useState<EditorState | null>(null);
  const appearance = usePersonalization();
  return (
    <section className="stack">
      <div className={guest ? "hero" : "hero " + styles.overviewHero}>
        <h1>{guest ? "Вишлисты друга" : "Мои вишлисты"}</h1>
        <p>Мечтать — тоже план ✧</p>
      </div>
      {!guest && (
        <div className={styles.toolbar}>
          <h2 className={styles.overviewCount}>Вишлисты — {lists.length}</h2>
          <button
            className={styles.addButton}
            type="button"
            aria-label="Добавить вишлист"
            title="Добавить вишлист"
            onClick={() => setEditor({ kind: "new" })}
          >
            <Plus size={24} />
            <span className={styles.addLabel}>Создать вишлист</span>
          </button>
        </div>
      )}
      {lists.length ? (
        <div className={styles.overviewGrid}>
          {lists.map((l) => {
            const count = wishes.filter(
              (w) => w.wishlistId === l.id && w.status === "wanted",
            ).length;
            const cosmetic = resolveWishlistCard(appearance, l.id);
            return (
              <article key={l.id} className={styles.listCard} data-hover-card>
                <Link
                  className={"listRow " + styles.listLink}
                  data-card-title
                  data-card-focus
                  data-cosmetic-card={cosmetic}
                  data-cosmetic-frame={frameTone("card", cosmetic)}
                  to={"?list=" + encodeURIComponent(l.id)}
                >
                  <WishImage {...getWishlistImage(wishes, l.id)} />
                  <div>
                    <h2>{l.title}</h2>
                    <small>
                      {visibilityLabels[l.visibility]} ·{" "}
                      {l.mode === "shared" ? "Совместный" : "Личный"}
                    </small>
                    <p>Желаний · {count}</p>
                  </div>
                </Link>
                <WishlistActions list={l} guest={guest} onEdit={setEditor} />
              </article>
            );
          })}
        </div>
      ) : (
        <p>Нет доступных вишлистов.</p>
      )}
      {editor && (
        <WishlistDialog editor={editor} onClose={() => setEditor(null)} />
      )}
    </section>
  );
}

export function WishlistsPage() {
  const [params] = useSearchParams();
  const { guest, lists, wishes } = useVisible();
  const list = lists.find((l) => l.id === params.get("list"));
  if (!list)
    return <WishlistOverview guest={guest} lists={lists} wishes={wishes} />;
  return (
    <section className="stack">
      <Link className="line" to="/wishlists" data-mini-app-back>
        <ArrowLeft size={18} /> Все вишлисты
      </Link>
      <div className={styles.banner}>
        <WishImage
          {...getWishlistImage(wishes, list.id)}
          className={styles.picture}
        />
        <div className={styles.content}>
          <h1>{list.title}</h1>
          <p>Мечтать — тоже план ✧</p>
        </div>
      </div>
      <Grid
        key={list.id}
        all={wishes.filter((w) => w.wishlistId === list.id)}
        guest={guest}
        id={list.id}
      />
    </section>
  );
}
function Grid({ all, guest, id }: { all: Wish[]; guest: boolean; id: string }) {
  const [category, setCat] = useState(""),
    [query, search] = useState(""),
    [rows, view] = useState(false);
  const active = all
    .filter((w) => w.status === "wanted")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const max = Math.max(0, ...active.map((w) => w.price ?? 0));
  const [low, setLow] = useState(0),
    [high, setHigh] = useState<number | null>(null);
  const upper = high ?? max;
  const priceLabel =
    low || high != null ? money(low) + " – " + money(upper) : "Цена";
  const subset = active.filter(
    (w) =>
      (!category || w.category === category) &&
      w.title.toLowerCase().includes(query.toLowerCase()),
  );
  const filtered = subset.filter(
    (w) =>
      (low === 0 && high === null) ||
      (w.price != null && w.price >= low && w.price <= upper),
  );
  const dragging = useRef<{
    x: number;
    lo: number;
    hi: number;
    width: number;
  } | null>(null);
  function reset() {
    setLow(0);
    setHigh(null);
  }
  function update(i: number, v: number) {
    if (i === 0) setLow(Math.min(upper, Math.max(0, v)));
    else setHigh(v >= max ? null : Math.max(low, v));
  }
  return (
    <>
      <div className={filters.container}>
        <div className={filters.toolbar} data-guest={guest}>
          {!guest && (
            <input
              className={filters.search}
              data-search-surface
              type="search"
              aria-label="Поиск по списку"
              placeholder="Поиск по списку"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          )}
          <div className={filters.fields}>
            <div className={filters.category}>
              <select
                className={filters.categorySelect}
                aria-label="Категория"
                value={category}
                onChange={(e) => setCat(e.target.value)}
              >
                <option value="">Все категории</option>
                {[...new Set(active.map((w) => w.category))].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <ChevronDown
                className={filters.selectArrow}
                size={16}
                aria-hidden="true"
              />
            </div>
            <details className={filters.price}>
              <summary
                className={filters.priceSummary}
                title={priceLabel}
                aria-label={
                  priceLabel === "Цена" ? "Цена" : "Цена: " + priceLabel
                }
              >
                <span>{priceLabel}</span>
                <ChevronDown
                  className={filters.priceArrow}
                  size={16}
                  aria-hidden="true"
                />
              </summary>
              <div className={"pop " + filters.pricePopup}>
                {max > 0 ? (
                  <>
                    <div className="line">
                      {[low, upper].map((n, i) => (
                        <label key={i}>
                          {i ? "До" : "От"} ₽
                          <input
                            type="number"
                            min={0}
                            max={max}
                            key={n}
                            defaultValue={n}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") e.currentTarget.blur();
                            }}
                            onBlur={(e) => {
                              const val = e.target.value
                                ? Math.round(+e.target.value)
                                : i
                                  ? max
                                  : 0;
                              update(i, val);
                              e.target.value = String(
                                i
                                  ? Math.min(max, Math.max(low, val))
                                  : Math.min(upper, Math.max(0, val)),
                              );
                            }}
                          />
                        </label>
                      ))}
                    </div>
                    <div className="range">
                      <div
                        title="Перетащите диапазон"
                        onPointerDown={(event) => {
                          event.currentTarget.setPointerCapture(
                            event.pointerId,
                          );
                          dragging.current = {
                            x: event.clientX,
                            lo: low,
                            hi: upper,
                            width:
                              event.currentTarget.parentElement!.clientWidth,
                          };
                        }}
                        onLostPointerCapture={() => (dragging.current = null)}
                        onPointerMove={(event) => {
                          const d = dragging.current;
                          if (!d) return;
                          const delta = Math.max(
                            -d.lo,
                            Math.min(
                              max - d.hi,
                              Math.round(
                                ((event.clientX - d.x) * max) / d.width,
                              ),
                            ),
                          );
                          setLow(d.lo + delta);
                          setHigh(d.hi + delta === max ? null : d.hi + delta);
                        }}
                        style={{
                          left: (low / max) * 100 + "%",
                          right: 100 - (upper / max) * 100 + "%",
                        }}
                      />
                      {[low, upper].map((n, i) => (
                        <input
                          key={i}
                          style={{
                            zIndex: !i && upper === max && low === max ? 2 : 1,
                          }}
                          aria-label={i ? "Верхняя граница" : "Нижняя граница"}
                          type="range"
                          min={0}
                          max={max}
                          value={n}
                          onChange={(e) => update(i, +e.target.value)}
                        />
                      ))}
                    </div>
                    <button onClick={reset}>Сбросить цену</button>
                  </>
                ) : (
                  <p>Нет цен для фильтрации</p>
                )}
              </div>
            </details>
          </div>
          <div className={filters.actions}>
            <button
              type="button"
              className={filters.viewButton}
              aria-label="Сменить вид"
              onClick={() => view(!rows)}
            >
              {rows ? <LayoutGrid /> : <List />}
            </button>
            {!guest && (
              <Link
                className={"cta " + filters.addButton}
                to={"/create?list=" + encodeURIComponent(id)}
              >
                <Plus size={18} /> Добавить
              </Link>
            )}
          </div>
        </div>
      </div>
      {!filtered.length && <p>По этим условиям желаний нет.</p>}
      {!filtered.length && category && subset.length > 0 && (
        <h2>В этой категории за пределами бюджета или без цены</h2>
      )}
      <div className={rows ? "tiles rows" : "tiles"}>
        {(filtered.length || !category ? filtered : subset).map((w) => (
          <Card key={w.id} w={w} />
        ))}
      </div>
    </>
  );
}
