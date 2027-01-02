import { PageHeading } from "@/shared/ui/page-heading/PageHeading";
import { recordAction } from "@/entities/activity-history/model/historyStore";
import { GiftPickerTrigger } from "@/features/gift-picker/GiftPicker";
import {
  readGiftParams,
  filterGiftObjects,
  clearGiftParams,
  refinementCount,
} from "@/entities/gift/model/giftFilters";
import { useSocial } from "@/features/social/store";
import { TopicChip, TopicRail } from "@/shared/ui/topic-chip/TopicChip";
import { series } from "@/features/social/series";
import { useEffect } from "react";
import { useRef } from "react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SearchBar } from "@/shared/ui/search-bar/SearchBar";
import { searchParamsWithQuery } from "@/shared/lib/search/searchModel";
import {
  catalogObjects,
  findCatalog,
  catalogCategories,
  normalize,
} from "@/entities/catalog";
import {
  DEFAULT_WISHLIST_ID,
  preferredWishlist,
  toWishDraft,
  useWishes,
  useWishStore,
  wishlistIdOf,
} from "@/entities/wish";
import { useActivityStore } from "@/entities/activity";
import s from "@/shared/ui/discovery/Discovery.module.css";
import styles from "./CatalogPage.module.css";
import { CatalogRecommendations } from "./CatalogRecommendations";
import { CatalogFranchises } from "./CatalogFranchises";
import { CatalogPopular } from "./CatalogPopular";
import {
  ActiveCatalogFilters,
  CatalogFiltersButton,
  FilterGroupControl,
} from "./CatalogFilterControls";
import { filterOptions, groupLabels } from "../model/catalogFilterConfig";
import {
  catalogFilterCount,
  catalogFilterParams,
  emptyCatalogFilters,
  filterCatalogObjects,
  normalizeCatalogFilters,
  readCatalogFilters,
  toggleCatalogFilter,
  type CatalogFilters,
  type FilterGroup,
} from "@/entities/catalog/model/catalogFilterModel";

// Fixture order until the catalog API provides popularity statistics.
const popularity = [
  "cat-lost",
  "cat-romance",
  "cat-dark",
  "cat-sword",
  "cat-cottage",
  "cat-club",
  "cat-chess",
  "cat-grim",
  "cat-tea",
  "cat-ruins",
];
export function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const filters = readCatalogFilters(params, filterOptions, series);
  const filterCount = catalogFilterCount(filters);
  const filterPanel = useRef<(() => void) | null>(null);
  function applyFilters(next: CatalogFilters) {
    setParams((previous) =>
      catalogFilterParams(
        previous,
        normalizeCatalogFilters(next, filterOptions, series),
      ),
    );
  }
  function toggleFilter(group: FilterGroup, item: string) {
    applyFilters(toggleCatalogFilter(filters, group, item));
  }
  function openProposal() {
    setTitle(query);
    setProposalError("");
    setProposalOpen(true);
  }
  const [listId, setListId] = useState(
    () => params.get("list") ?? DEFAULT_WISHLIST_ID,
  );
  const [message, setMessage] = useState("");
  const [proposalOpen, setProposalOpen] = useState(params.has("propose"));
  const [title, setTitle] = useState(params.get("propose") ?? "");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [proposalFilters, setProposalFilters] = useState(emptyCatalogFilters);
  const proposalForm = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (proposalOpen)
      proposalForm.current?.scrollIntoView({
        block: "nearest",
        behavior: "instant",
      });
  }, [proposalOpen]);
  useEffect(() => {
    if (params.has("propose")) {
      setTitle(params.get("propose") ?? "");
      setProposalOpen(true);
    }
  }, [params.get("propose")]);
  const [proposalError, setProposalError] = useState("");
  const lists = useWishStore((state) => state.lists);
  const addWish = useWishStore((state) => state.addWish);
  const wishes = useWishes();
  const activities = useActivityStore((state) => state.activities);
  const mark = useActivityStore((state) => state.markActivity);
  const unmark = useActivityStore((state) => state.unmarkActivity);
  const propose = useActivityStore((state) => state.propose);
  const proposals = useActivityStore((state) => state.proposals);
  const selected = lists.some((item) => item.id === listId)
    ? listId
    : (preferredWishlist(lists)?.id ?? DEFAULT_WISHLIST_ID);
  const interests = useActivityStore((s) => s.profile.interests);
  const favorites = useSocial((s) => s.franchises);
  const gift = readGiftParams(params);
  const filteredObjects = filterCatalogObjects(
    findCatalog(catalogObjects, query),
    filters,
    series,
  );
  const objects = gift
    ? filterGiftObjects(filteredObjects, gift)
    : filteredObjects;
  const possibleDuplicates =
    title.trim().length >= 3
      ? [...catalogObjects, ...proposals]
          .filter((item) => normalize(item.title).includes(normalize(title)))
          .slice(0, 3)
      : [];
  const owned = new Set(wishes.map((w) => w.catalogId));
  const liked = catalogObjects.filter(
    (o) => owned.has(o.id) || activities.some((a) => a.catalogId === o.id),
  );
  function score(o: (typeof catalogObjects)[number]) {
    return (
      (series.some((f) => favorites.includes(f.name) && f.ids.includes(o.id))
        ? 8
        : 0) +
      o.tags.reduce(
        (sum, t) =>
          sum +
          (interests.includes(t) ? 3 : 0) +
          liked.filter((x) => x.tags.includes(t)).length,
        0,
      ) +
      wishes.filter(
        (w) =>
          (w.category === "Игры" ? "Видеоигры" : w.category) === o.category,
      ).length
    );
  }
  const recommended = objects
    .filter(
      (o) =>
        !owned.has(o.id) &&
        !wishes.some((w) => w.title === o.title) &&
        !activities.some((a) => a.catalogId === o.id),
    )
    .sort((a, b) => score(b) - score(a))
    .slice(0, 6);
  const browse = !query.trim() && !filterCount && !gift;
  const popular = objects
    .filter((o) => !recommended.includes(o))
    .sort((a, b) => popularity.indexOf(a.id) - popularity.indexOf(b.id));
  const [selectedId, open] = useState("");
  const focus = catalogObjects.find((o) => o.id === selectedId);
  const modal = useRef<HTMLDialogElement>(null);
  function openObject(id: string) {
    const object = catalogObjects.find((o) => o.id === id);
    if (!object) return;
    open(id);
    if (!modal.current?.open) modal.current?.showModal();
    recordAction({
      kind: "view",
      objectId: id,
      objectType: "catalog",
      title: object.title,
      scope: "private",
    });
  }
  const routeObject = params.get("object");
  useEffect(() => {
    if (routeObject) openObject(routeObject);
  }, [routeObject]);

  function tile(o: (typeof objects)[number]) {
    return (
      <button
        className="object"
        data-hover-card
        key={o.id}
        onClick={() => {
          openObject(o.id);
        }}
      >
        <img src={o.image} alt="" loading="lazy" decoding="async" />
        <span>
          <small>{o.category}</small>
          <b>{o.title}</b>
        </span>
      </button>
    );
  }
  return (
    <section className={s.page + " " + styles.page}>
      <PageHeading
        title="Каталог"
        actions={
          <CatalogFiltersButton
            filters={filters}
            onApply={applyFilters}
            openRef={filterPanel}
          />
        }
        search={
          <SearchBar
            initialQuery={query}
            scope="catalog"
            onSearch={(value) =>
              setParams((previous) => searchParamsWithQuery(previous, value))
            }
          />
        }
      />
      {proposalOpen && (
        <form
          ref={proposalForm}
          className={s.panel}
          onSubmit={(event) => {
            event.preventDefault();
            if (
              !propose({
                title,
                category,
                description,
                genres: proposalFilters.genre,
                themes: proposalFilters.theme,
                franchises: proposalFilters.franchise,
              })
            ) {
              setProposalError(
                "Проверь поля: название должно быть уникальным.",
              );
              return;
            }
            setTitle("");
            setCategory("");
            setDescription("");
            setProposalFilters(emptyCatalogFilters());
            setProposalError("");
            setProposalOpen(false);
            if (params.has("propose"))
              setParams(
                (previous) => {
                  const next = new URLSearchParams(previous);
                  next.delete("propose");
                  return next;
                },
                { replace: true },
              );
            setMessage(
              "Предложение сохранено локально. На сервер модерации ещё не отправлено.",
            );
          }}
        >
          <h2>Предложение официальной карточки</h2>
          <div className={s.formGrid}>
            <label className={s.field}>
              Название
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                maxLength={120}
              />
            </label>
            <label className={s.field}>
              Тип объекта
              <select
                required
                aria-label="Тип объекта"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="">Выбрать тип объекта</option>
                {catalogCategories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>
          {!!possibleDuplicates.length && (
            <div className={s.muted} role="status">
              Возможные совпадения:{" "}
              {possibleDuplicates.map((item) => item.title).join(" · ")}
            </div>
          )}
          <div className={styles.proposalTaxonomy}>
            {(["genre", "theme", "franchise"] as const).map((group) => (
              <section key={group} className={styles.filterGroup}>
                <h3>{groupLabels[group]}</h3>
                <FilterGroupControl
                  group={group}
                  filters={proposalFilters}
                  all={false}
                  onChange={(kind, value) =>
                    setProposalFilters((current) =>
                      normalizeCatalogFilters(
                        toggleCatalogFilter(current, kind, value),
                        filterOptions,
                        series,
                      ),
                    )
                  }
                />
              </section>
            ))}
          </div>
          <label className={s.field}>
            Описание
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={1000}
              rows={3}
            />
          </label>
          {proposalError && (
            <p role="alert" className={s.error}>
              {proposalError}
            </p>
          )}
          <div className={s.row}>
            <button type="submit" className={s.primary}>
              Сохранить предложение
            </button>
            <button
              type="button"
              className={s.button}
              onClick={() => {
                setProposalOpen(false);
                if (params.has("propose"))
                  setParams(
                    (previous) => {
                      const next = new URLSearchParams(previous);
                      next.delete("propose");
                      return next;
                    },
                    { replace: true },
                  );
              }}
            >
              Отмена
            </button>
          </div>
        </form>
      )}
      <FilterGroupControl
        group="category"
        filters={filters}
        onChange={toggleFilter}
      />
      {gift && (
        <section className={s.panel} aria-label="Подбор подарка">
          <div className={s.heading}>
            <h2>Подбор подарка</h2>
            <div className={s.row}>
              <GiftPickerTrigger
                className={s.button}
                initial={gift}
                initialQuery={query}
                previous={params}
              >
                Изменить параметры
              </GiftPickerTrigger>
              <button
                type="button"
                className={s.button}
                onClick={() => setParams((p) => clearGiftParams(p))}
              >
                Сбросить подбор
              </button>
            </div>
          </div>
          <p className={s.muted}>
            {[
              ...gift.interests,
              refinementCount(gift)
                ? "Уточнений: " + refinementCount(gift)
                : "",
              gift.age !== "" ? "Возраст: " + gift.age : "",
              gift.gender
                ? "Пол: " + (gift.gender === "male" ? "Мужской" : "Женский")
                : "",
              gift.min !== "" ? "От " + gift.min + " ₽" : "",
              gift.max !== "" ? "До " + gift.max + " ₽" : "",
            ]
              .filter(Boolean)
              .join(" · ") || "Все направления"}
          </p>
          {(gift.min !== "" || gift.max !== "") && (
            <p className={s.notice}>
              Объекты без подтверждённой цены не включены в результаты с
              бюджетом.
            </p>
          )}
          {gift.age !== "" && (
            <p className={s.muted}>
              Учитывается известный минимальный возраст; неизвестная возрастная
              пригодность не подтверждена.
            </p>
          )}
        </section>
      )}
      {message && <p role="status">{message}</p>}
      {browse ? (
        <>
          {recommended.length > 0 && (
            <CatalogRecommendations count={recommended.length}>
              {recommended.map(tile)}
            </CatalogRecommendations>
          )}
          <CatalogFranchises
            items={series.map((item) => item.name)}
            selected=""
            onSelect={(value) => toggleFilter("franchise", value)}
          />
          {popular.length > 0 && (
            <CatalogPopular items={popular} render={tile} />
          )}
        </>
      ) : (
        <>
          <ActiveCatalogFilters
            filters={filters}
            onRemove={toggleFilter}
            onReset={() => applyFilters(emptyCatalogFilters())}
            onOpen={() => filterPanel.current?.()}
          />
          <section className="stack" aria-label="Результаты поиска">
            <p className={styles.resultCount} role="status">
              Найдено объектов: {objects.length}
            </p>
            {!objects.length ? (
              <div className={styles.emptyResults}>
                <h2>Объект не найден</h2>
                {!!filterCount && (
                  <>
                    <p>Попробуйте изменить или сбросить фильтры.</p>
                    <button
                      type="button"
                      className={s.button}
                      onClick={() => filterPanel.current?.()}
                    >
                      Изменить фильтры
                    </button>
                  </>
                )}
                {!!query.trim() && (
                  <>
                    <p>
                      Если нужного объекта нет в каталоге, предложите добавить
                      его.
                    </p>
                    <button
                      className={s.primary}
                      type="button"
                      onClick={openProposal}
                    >
                      Предложить объект
                    </button>
                  </>
                )}
              </div>
            ) : (
              <>
                <div className={styles.grid}>{objects.map(tile)}</div>
                {!!query.trim() && (
                  <button
                    className={styles.proposalLink}
                    type="button"
                    onClick={openProposal}
                  >
                    Не нашли нужный объект?
                  </button>
                )}
              </>
            )}
          </section>
        </>
      )}
      <dialog
        className="catalogModal"
        ref={modal}
        onClose={() => {
          open("");
          if (routeObject)
            setParams(
              (previous) => {
                const next = new URLSearchParams(previous);
                next.delete("object");
                return next;
              },
              { replace: true },
            );
        }}
      >
        <button onClick={() => modal.current?.close()}>Закрыть ×</button>
        {focus && (
          <label className={s.field}>
            Вишлист
            <select
              value={selected}
              onChange={(e) => setListId(e.target.value)}
            >
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
          </label>
        )}
        {[focus].map((object) => {
          if (!object) return null;
          const existing = wishes.find(
            (wish) =>
              wish.catalogId === object.id && wishlistIdOf(wish) === selected,
          );
          const marked = activities.some(
            (activity) => activity.catalogId === object.id,
          );
          return (
            <article className={s.card} key={object.id}>
              <img
                className={s.image}
                src={object.image}
                alt=""
                loading="lazy"
              />
              <div className={s.content}>
                <span className={s.muted}>{object.category}</span>
                <h3>{object.title}</h3>
                <p>{object.description}</p>
                {(
                  [
                    ["genre", object.genres ?? []],
                    ["theme", object.themes ?? []],
                    [
                      "franchise",
                      series
                        .filter((item) => item.ids.includes(object.id))
                        .map((item) => item.name),
                    ],
                  ] as const
                ).map(
                  ([group, values]) =>
                    values.length > 0 && (
                      <TopicRail key={group} label={groupLabels[group]} wrap>
                        {values.map((item) => (
                          <TopicChip
                            key={item}
                            kind={group}
                            label={item}
                            onClick={() => {
                              modal.current?.close();
                              applyFilters({
                                ...filters,
                                [group]: [
                                  ...new Set([...filters[group], item]),
                                ],
                              });
                            }}
                          />
                        ))}
                      </TopicRail>
                    ),
                )}
                {existing ? (
                  <Link
                    className={s.button}
                    to={`/wishlists/wishes/${existing.id}`}
                  >
                    В списке · открыть
                  </Link>
                ) : (
                  <button
                    className={s.primary}
                    type="button"
                    onClick={async () => {
                      const id = await addWish(
                        {
                          ...toWishDraft(),
                          title: object.title,
                          category: object.category,
                        },
                        selected,
                        object.id,
                      );
                      setMessage(
                        id
                          ? `«${object.title}» добавлено в список.`
                          : "Не удалось добавить карточку.",
                      );
                    }}
                  >
                    + В вишлист
                  </button>
                )}
                <button
                  className={s.button}
                  type="button"
                  aria-pressed={marked}
                  onClick={() => (marked ? unmark(object.id) : mark(object.id))}
                >
                  {marked ? `${object.action} ✓` : object.action}
                </button>
              </div>
            </article>
          );
        })}
      </dialog>
      {proposals.length > 0 && (browse || proposalOpen) && (
        <section className={s.panel}>
          <h2>Мои предложения</h2>
          <ul className={s.list}>
            {proposals.map((item) => (
              <li className={s.item} key={item.id}>
                <strong>{item.title}</strong>
                <span className={s.tag}>Локальный черновик</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
