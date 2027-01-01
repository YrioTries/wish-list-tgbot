import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_WISHLIST_ID,
  defaultWishlist,
  validListTitle,
  validListSettings,
  wishlistIdOf,
  wishesInList,
  moveDeletedListWishes,
} from "../src/entities/wish/model/wishlistModel.ts";
import {
  findCatalog,
  rankCatalogGifts,
} from "../src/entities/catalog/model/catalogModel.ts";
import {
  eventMatch,
  canCompleteEvent,
} from "../src/entities/activity/model/activityModel.ts";
import {
  addCollectionItem,
  moveCollectionItem,
  collectionText,
} from "../src/entities/collection/model/collectionModel.ts";
import {
  reserveGift,
  cancelGift,
} from "../src/entities/gift/model/giftModel.ts";
import { requestJson, ApiError } from "../src/shared/api/client.ts";
const w = (id, wishlistId) => ({
  id,
  wishlistId,
  title: id,
  category: "cat",
  image: "",
  createdAt: "2026-01-01",
  status: "wanted",
  favorite: false,
});
const a = {
  id: "a",
  title: "Фэнтези книга",
  category: "Книги",
  description: "Драконы",
  image: "",
  action: "Читаю",
  tags: ["Книги", "Фэнтези"],
};
const b = {
  id: "b",
  title: "Драконьи шахматы",
  category: "Игры",
  description: "Стратегия",
  image: "",
  action: "Сыграл",
  tags: ["Фэнтези", "Шахматы"],
};
const c = {
  id: "c",
  title: "Просто книга",
  category: "Книги",
  description: "История",
  image: "",
  action: "Читаю",
  tags: ["Книги"],
};
const event = {
  id: "e",
  title: "Event",
  tags: ["Фэнтези", "Книги"],
  catalogIds: ["a"],
  action: "Читаю",
  description: "",
  image: "",
  question: "",
  answers: ["a", "b"],
  correct: 1,
  reward: "x",
};
test("stage 19 wishes default to the main list", () => {
  assert.equal(wishlistIdOf(w("a")), DEFAULT_WISHLIST_ID);
  assert.deepEqual(
    wishesInList([w("a"), w("b", "list2")], DEFAULT_WISHLIST_ID).map(
      (item) => item.id,
    ),
    ["a"],
  );
});
test("list names unique, trimmed and bounded", () => {
  assert.equal(validListTitle(" ", [defaultWishlist]), false);
  assert.equal(validListTitle(" мои желания ", [defaultWishlist]), false);
  assert.equal(
    validListTitle("Мои желания", [defaultWishlist], DEFAULT_WISHLIST_ID),
    true,
  );
  assert.equal(validListTitle("x".repeat(61), []), false);
  assert.equal(validListTitle("Книги", []), true);
});
test("valid list settings", () => {
  assert.equal(validListSettings("friends", "shared"), true);
  assert.equal(validListSettings("fake", "shared"), false);
  assert.equal(validListSettings("public", "fake"), false);
});
test("deleting a list preserves all wishes and flags", () => {
  const overrides = { a: { favorite: true }, b: { status: "purchased" } };
  const result = moveDeletedListWishes(
    [w("a", "deleted"), w("b", "other")],
    overrides,
    "deleted",
  );
  assert.deepEqual(result, {
    a: { favorite: true, wishlistId: DEFAULT_WISHLIST_ID },
    b: { status: "purchased" },
  });
  assert.deepEqual(overrides, {
    a: { favorite: true },
    b: { status: "purchased" },
  });
});
test("catalog search combines tokens and tag filter", () => {
  assert.deepEqual(
    findCatalog([a, b, c], " ДРАКОНЫ книга ").map((o) => o.id),
    ["a"],
  );
  assert.deepEqual(
    findCatalog([a, b, c], "", "Шахматы").map((o) => o.id),
    ["b"],
  );
});
test("gift ranking favors intersections and explains indirect graph links", () => {
  const result = rankCatalogGifts([a, b, c], ["Книги", "Фэнтези", "Книги"]);
  assert.equal(result[0].object.id, "a");
  assert.deepEqual(result[0].direct, ["Книги", "Фэнтези"]);
  assert.equal(result[0].score, 6);
  assert.ok(
    result.find((row) => row.object.id === "b").indirect.includes("Книги"),
  );
  assert.deepEqual(rankCatalogGifts([a, b, c], ["Нет такой темы"]), []);
});
test("same catalog action outranks interests alone", () => {
  const matching = eventMatch(
    event,
    ["Фэнтези"],
    [{ catalogId: "a", action: "Читаю", tags: ["Книги"], at: "now" }],
  );
  const wrong = eventMatch(
    event,
    ["Фэнтези"],
    [{ catalogId: "a", action: "Сыграл", tags: ["Книги"], at: "now" }],
  );
  assert.equal(matching.score, 5);
  assert.equal(wrong.score, 1);
});
test("event completion requires joining, correct answer and no duplicate reward", () => {
  assert.equal(canCompleteEvent([], [], "e", 1, 1), false);
  assert.equal(canCompleteEvent(["e"], [], "e", 0, 1), false);
  assert.equal(canCompleteEvent(["e"], [], "e", 1, 1), true);
  assert.equal(canCompleteEvent(["e"], ["e"], "e", 1, 1), false);
});
test("collection addition deduplicates cards, preserves order", () => {
  const items = addCollectionItem(addCollectionItem([], "a"), "b");
  assert.equal(addCollectionItem(items, "a").length, 2);
  assert.deepEqual(
    moveCollectionItem(items, "b", -1).map((item) => item.catalogId),
    ["b", "a"],
  );
  assert.deepEqual(moveCollectionItem(items, "a", -1), items);
  assert.equal(items[0].catalogId, "a");
});
test("collection text formats ordered bundles and tiers", () => {
  const items = [
    { catalogId: "a", tier: "S" },
    { catalogId: "b", tier: "C" },
  ];
  const name = (id) => id.toUpperCase();
  assert.equal(
    collectionText({ id: "c", title: "Books", kind: "bundle", items }, name),
    "Books\n1. A\n2. B",
  );
  assert.equal(
    collectionText({ id: "c", title: "Books", kind: "tierlist", items }, name),
    "Books\nS: A\nC: B",
  );
});
test("booking once and canceling do not mutate source", () => {
  const first = reserveGift([], "a", true, "date");
  const second = reserveGift(first, "a", false, "after");
  assert.strictEqual(second, first);
  assert.equal(second[0].anonymous, true);
  assert.deepEqual(cancelGift(second, "a"), []);
  assert.equal(first.length, 1);
});
test("api rejects cross-origin and path escape without making requests", async () => {
  for (const path of [
    "https://other.invalid/api/a",
    "//other.invalid/api/a",
    "/api/../public",
    "/api/%2e%2e/public",
    "/internal/identities/telegram",
  ])
    await assert.rejects(requestJson(path), /Invalid API path/);
});
test("api uses same-origin credentials, JSON and reports HTTP errors", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, options });
    const data = url === "/api/auth/csrf" ? { token: "masked-fixture-token", headerName: "X-CSRF-TOKEN" } : { ok: true };
    return new Response(JSON.stringify(data), { status: 200, headers: { "Content-Type": "application/json" } });
  });
  assert.deepEqual(
    await requestJson("/api/example", { method: "POST", body: { value: 1 } }),
    { ok: true },
  );
  assert.equal(calls[0].url, "/api/auth/csrf");
  assert.equal(calls[0].options.method, "GET");
  assert.equal(calls[1].url, "/api/example");
  assert.equal(calls[1].options.credentials, "same-origin");
  assert.equal(calls[1].options.body, '{"value":1}');
  assert.equal(calls[1].options.headers["X-CSRF-TOKEN"], "masked-fixture-token");
  assert.equal(calls[1].options.cache, "no-store");
  t.mock.restoreAll();
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("", { status: 403 }),
  );
  await assert.rejects(
    requestJson("/api/example"),
    (error) => error instanceof ApiError && error.status === 403,
  );
});

test("deleting old default can transfer its wishes to another list", () => {
  const overrides = moveDeletedListWishes(
    [w("a", DEFAULT_WISHLIST_ID), w("b", "second")],
    {},
    DEFAULT_WISHLIST_ID,
    "second",
  );
  assert.equal(overrides.a.wishlistId, "second");
  assert.equal(overrides.b, undefined);
});

test("Telegram top bar has route-specific modes and controls", async () => {
  const { resolveMiniScreen } =
    await import("../src/app/layouts/topAppBarModel.ts");
  const screen = (pathname, extra = {}) =>
    resolveMiniScreen({ pathname, guest: false, ...extra });
  assert.deepEqual(
    [screen("/").title, screen("/").mode],
    ["Главная", "collapsible"],
  );
  assert.equal(screen("/catalog").title, "Каталог");
  assert.equal(screen("/search").mode, screen("/").mode);
  assert.equal(screen("/chats").title, "Круг общения");
  assert.equal(screen("/chats").mode, screen("/events").mode);
  assert.equal(screen("/chats").replaceHeading, true);
  assert.equal(screen("/settings").settings, false);
  assert.equal(screen("/settings").mode, "compact");
  assert.equal(screen("/settings", { guest: true }).backTo, "/wishlists");
  assert.equal(screen("/create").mode, "compact");
  assert.equal(screen("/create").settings, false);
  assert.equal(screen("/create").notifications, false);
  assert.equal(
    screen("/wishlists/wishes/demo-1/edit").backTo,
    "/wishlists/wishes/demo-1",
  );
  assert.equal(screen("/wishlists/wishes/demo-1").mode, "hidden");
  assert.equal(
    screen("/wishlists/wishes/demo-1", { wishListId: "list-1" }).backTo,
    "/wishlists?list=list-1",
  );
  assert.equal(
    screen("/wishlists", { list: { id: "list-1", title: "Книги" } }).title,
    "Книги",
  );
  assert.equal(
    screen("/wishlists", { list: { id: "list-1", title: "Книги" } }).backTo,
    "/wishlists",
  );
  assert.equal(screen("/wishlists", { guest: true }).title, "Вишлисты друга");
});

test("Telegram top bar collapse has hysteresis and expands at the top", async () => {
  const { isCompactAtScroll } =
    await import("../src/app/layouts/topAppBarModel.ts");
  assert.equal(isCompactAtScroll(0, false), false);
  assert.equal(isCompactAtScroll(55, false), false);
  assert.equal(isCompactAtScroll(56, false), true);
  assert.equal(isCompactAtScroll(40, true), true);
  assert.equal(isCompactAtScroll(24, true), false);
});

import {
  quickInterests,
  changeInterestPin,
  searchInterests,
  fitInterestPreview,
} from "../src/shared/lib/interests/interestModel.ts";

test("interest shortcuts are bounded, stable and put valid manual pins first", () => {
  const known = ["Игры", "Книги", "Кино", "Творчество", "Фэнтези", "Шахматы"];
  assert.deepEqual(quickInterests(known, []), known.slice(0, 4));
  assert.deepEqual(
    quickInterests(known, ["Фэнтези", "Шахматы", "Фэнтези", "Missing"]),
    ["Фэнтези", "Шахматы", "Игры", "Книги"],
  );
  assert.equal(changeInterestPin(known, known.slice(0, 4), "Фэнтези"), null);
  assert.deepEqual(changeInterestPin(known, ["Книги"], "Книги"), []);
  assert.deepEqual(changeInterestPin(known, ["Книги"], "Фэнтези"), [
    "Книги",
    "Фэнтези",
  ]);
});
test("search finds case-insensitive Russian interests and supports large lists", () => {
  const items = [
    "Фэнтези",
    "Путешествия",
    "Ёлки",
    "Фэнтези",
    ...Array.from({ length: 1000 }, (_, i) => "Интерес " + i),
  ];
  assert.deepEqual(searchInterests(items, " ФЭН "), ["Фэнтези"]);
  assert.deepEqual(searchInterests(items, "елки"), ["Ёлки"]);
  assert.deepEqual(searchInterests(items, "интерес 999"), ["Интерес 999"]);
  assert.equal(searchInterests(items, "").length, 1003);
});
test("profile preview includes the more button within two rows", () => {
  assert.equal(fitInterestPreview(200, [90, 90, 90, 90, 90, 90], 80, 104), 3);
  assert.equal(fitInterestPreview(1000, [90, 90, 90, 90, 90, 90], 80, 104), 6);
  assert.equal(fitInterestPreview(100, [90, 90], 80, 2), 2);
});

import { hasLayoutSearch, matchesSearch, searchDestination, searchParamsWithQuery } from '../src/shared/lib/search/searchModel.ts'
test('search destinations preserve the submitted query and encode special characters', () => {
    assert.equal(searchDestination('global', '   '), '/search')
    const result = new URL(searchDestination('catalog', ' книги & кино '), 'https://example.test')
    assert.equal(result.pathname, '/catalog')
    assert.equal(result.searchParams.get('q'), 'книги & кино')
})
test('catalog search retains other filters and clears only the query', () => {
    const params = new URLSearchParams({ q: 'a', franchise: 'Алый двор', interest: 'Книги' })
    assert.deepEqual(Object.fromEntries(searchParamsWithQuery(params, 'б')), { q: 'б', franchise: 'Алый двор', interest: 'Книги' })
    assert.equal(searchParamsWithQuery(params, '').has('q'), false)
    assert.equal(params.get('q'), 'a')
})
test('only one global/catalog search bar; contextual forms and mobile detail stay clear', () => {
    assert.equal(hasLayoutSearch('/', true, false), true)
    assert.equal(hasLayoutSearch('/', false, false), true)
    for (const path of ['/catalog', '/create', '/profile', '/wishlists/wishes/a/edit']) {
        assert.equal(hasLayoutSearch(path, true, false), false)
        assert.equal(hasLayoutSearch(path, false, false), false)
    }
    assert.equal(hasLayoutSearch('/wishlists/wishes/a', false, false), false)
    assert.equal(hasLayoutSearch('/', true, true), false)
})
test('global search matches tokens across local entity fields and Russian variants', () => {
    assert.equal(matchesSearch('  РУИНЫ  фэнтези ', 'Руины', 'Фэнтези'), true)
    assert.equal(matchesSearch('темный', 'Тёмный орден'), true)
    assert.equal(matchesSearch('неизвестно', 'Руины'), false)
})

import { readSearchFilter, searchParamsWithFilter, nextSearchBatch, searchPreviewCount } from '../src/shared/lib/search/searchModel.ts'
test('result filters preserve search terms, default to all, and validate selection', () => {
    const params = new URLSearchParams({ q: 'Фолиант' })
    assert.equal(readSearchFilter(null), 'all')
    assert.equal(readSearchFilter('future-category'), 'all')
    assert.equal(readSearchFilter('wishes'), 'wishes')
    assert.equal(readSearchFilter('catalog'), 'catalog')
    const wishes = searchParamsWithFilter(params, 'wishes')
    assert.equal(wishes.get('q'), 'Фолиант')
    assert.equal(wishes.get('filter'), 'wishes')
    assert.equal(searchParamsWithFilter(wishes, 'all').has('filter'), false)
    assert.equal(params.has('filter'), false)
})
test('preview size follows the actual number of CSS grid tracks', () => {
    assert.equal(searchPreviewCount('190px 190.5px 200px'), 3)
    assert.equal(searchPreviewCount('138px 138px'), 2)
    assert.equal(searchPreviewCount('none'), 1)
    assert.equal(searchPreviewCount(''), 1)
})
test('filtered searches progressively reveal all matches without a fixed result cap', () => {
    let count = 0
    assert.equal(nextSearchBatch(count, 1000), 24)
    assert.equal(nextSearchBatch(990, 1000), 1000)
    for (let i = 0; i < 50; i++) count = nextSearchBatch(count, 1000)
    assert.equal(count, 1000)
})

import { carouselDirections, carouselStep, franchisePreview, popularPreviewLimit, nextPopularBatch } from '../src/pages/catalog/model/catalogLayoutModel.ts'
test('carousel arrows appear only for available scrolling directions', () => {
    assert.deepEqual(carouselDirections(0, 1000, 600), { previous: false, next: true })
    assert.deepEqual(carouselDirections(150, 1000, 600), { previous: true, next: true })
    assert.deepEqual(carouselDirections(399.5, 1000, 600), { previous: true, next: false })
    assert.deepEqual(carouselDirections(0, 600, 600), { previous: false, next: false })
    assert.deepEqual(carouselDirections(0, 601, 600), { previous: false, next: false })
    assert.equal(carouselStep(600, 190, 15), 615)
})
test('franchise preview keeps its selected filter visible and preserves original items', () => {
    const items = Array.from({ length: 10 }, (_, i) => 'Series ' + i)
    assert.deepEqual(franchisePreview(items, ''), items.slice(0, 6))
    assert.deepEqual(franchisePreview(items, 'Series 9'), [...items.slice(0, 5), 'Series 9'])
    assert.deepEqual(franchisePreview(items.slice(0, 3), 'Series 9'), items.slice(0, 3))
})
test('popular preview follows two grid rows and can reveal all items incrementally', () => {
    assert.equal(popularPreviewLimit(4), 8)
    assert.equal(popularPreviewLimit(2), 4)
    assert.equal(nextPopularBatch(24, 100), 48)
    assert.equal(nextPopularBatch(96, 100), 100)
})

import {
  emptyCatalogFilters, FILTER_GROUPS, catalogFilterCount, catalogFilterParams,
  readCatalogFilters, filterCatalogObjects, toggleCatalogFilter, normalizeCatalogFilters,
  validFranchiseHierarchy, legacyInterestFilters,
} from "../src/entities/catalog/model/catalogFilterModel.ts";
const filterFixtureOptions = {
  category: ["Книги", "Видеоигры", "Настольные игры", "Фильмы", "Коллекции", "Искусство"],
  genre: ["Фэнтези", "Детектив"],
  theme: ["Магия", "Шахматы", "История", "Ролевые миры"],
  franchise: ["Мир", "Север", "Юг", "Независимая"],
};
const franchiseFixtures = [
  {name: "Мир", ids: []},
  {name: "Север", parent: "Мир", ids: ["a"]},
  {name: "Юг", parent: "Мир", ids: ["b"]},
  {name: "Независимая", ids: ["c", "a"]},
];
const catalogFixture = [
  {...a, genres:["Фэнтези"], themes:["Магия"]},
  {...b, category:"Видеоигры", genres:["Фэнтези", "Детектив"], themes:["Шахматы"]},
  {...c, genres:["Детектив"], themes:["История"]},
];
test("catalog multi-filters use OR within groups and AND between groups", () => {
  const filters = {category:["Книги","Видеоигры"], genre:["Фэнтези"], theme:["Магия","Шахматы"], franchise:["Север","Юг"]};
  assert.deepEqual(filterCatalogObjects(catalogFixture, filters, franchiseFixtures).map(x=>x.id), ["a","b"]);
  assert.deepEqual(filterCatalogObjects(catalogFixture, {...filters, category:["Книги"]}, franchiseFixtures).map(x=>x.id), ["a"]);
  assert.deepEqual(filterCatalogObjects(findCatalog(catalogFixture,"шахматы"), filters, franchiseFixtures).map(x=>x.id), ["b"]);
  assert.equal(filterCatalogObjects(catalogFixture, {...filters, genre:["Детектив"], franchise:["Север"]}, franchiseFixtures).length,0);
});
test("all clears only one filter group and last deselection is unrestricted", () => {
  let filters = emptyCatalogFilters();
  filters=toggleCatalogFilter(filters,"category","Книги");
  filters=toggleCatalogFilter(filters,"genre","Фэнтези");
  filters=toggleCatalogFilter(filters,"category","Видеоигры");
  assert.equal(catalogFilterCount(filters),3);
  assert.deepEqual(toggleCatalogFilter(filters,"category","").category,[]);
  assert.deepEqual(toggleCatalogFilter(filters,"category","").genre,["Фэнтези"]);
  filters=toggleCatalogFilter(filters,"genre","Фэнтези");
  assert.deepEqual(filters.genre,[]);
});
test("filter URL supports repeated values, older single links, unknown options and query persistence", () => {
  const query = new URLSearchParams("q=фолиант&miniapp=1");
  const filters={category:["Книги","Видеоигры"],genre:["Фэнтези"],theme:["Магия"],franchise:["Север"]};
  const url = catalogFilterParams(query, filters);
  assert.deepEqual(readCatalogFilters(url,filterFixtureOptions,franchiseFixtures),filters);
  assert.equal(url.get("q"),"фолиант");
  assert.equal(url.get("miniapp"),"1");
  url.append("theme","unknown");
  url.append("theme","Магия");
  assert.deepEqual(readCatalogFilters(url,filterFixtureOptions,franchiseFixtures).theme,["Магия"]);
  assert.deepEqual([...catalogFilterParams(url,emptyCatalogFilters())], [...query]);
  assert.deepEqual(readCatalogFilters(new URLSearchParams("interest=Книги"),filterFixtureOptions,franchiseFixtures).category,["Книги"]);
});
test("parent franchise covers descendants, collapses duplicate selections and results", () => {
  const filters={...emptyCatalogFilters(),franchise:["Мир","Север","Независимая"]};
  const normalized=normalizeCatalogFilters(filters,filterFixtureOptions,franchiseFixtures);
  assert.deepEqual(normalized.franchise,["Мир","Независимая"]);
  assert.deepEqual(filterCatalogObjects(catalogFixture,normalized,franchiseFixtures).map(x=>x.id),["a","b","c"]);
  assert.deepEqual(filterCatalogObjects(catalogFixture,{...emptyCatalogFilters(),franchise:["Мир"]},franchiseFixtures).map(x=>x.id),["a","b"]);
  assert.equal(validFranchiseHierarchy(franchiseFixtures),true);
  assert.equal(validFranchiseHierarchy([{name:"a",ids:[],parent:"b"},{name:"b",ids:[],parent:"a"}]),false);
  assert.equal(validFranchiseHierarchy([{name:"a",ids:[],parent:"missing"}]),false);
});
test("non-genre catalog objects remain visible without genre restrictions", () => {
  assert.deepEqual(filterCatalogObjects([a],emptyCatalogFilters(),franchiseFixtures),[a]);
  assert.deepEqual(filterCatalogObjects([a],{...emptyCatalogFilters(),genre:["Фэнтези"]},franchiseFixtures),[]);
});

test("legacy profile-interest URLs resolve to the independent taxonomy without rewriting stored interests", () => {
  const values = ["Книги","Игры","Кино","Фэнтези","Магия","Ролевые игры","Коллекционирование"];
  const before = values.slice();
  assert.deepEqual(legacyInterestFilters("Игры",filterFixtureOptions).category,["Видеоигры","Настольные игры"]);
  assert.deepEqual(legacyInterestFilters("Кино",filterFixtureOptions).category,["Фильмы"]);
  assert.deepEqual(legacyInterestFilters("Фэнтези",filterFixtureOptions).genre,["Фэнтези"]);
  assert.deepEqual(legacyInterestFilters("Магия",filterFixtureOptions).theme,["Магия"]);
  assert.deepEqual(legacyInterestFilters("Ролевые игры",filterFixtureOptions).theme,["Ролевые миры"]);
  assert.deepEqual(legacyInterestFilters("Коллекционирование",filterFixtureOptions).category,["Коллекции"]);
  assert.deepEqual(values,before);
  const old = new URLSearchParams("q=фолиант&miniapp=1&interest=Фэнтези&interest=Магия&category=Игры");
  const effective = readCatalogFilters(old,filterFixtureOptions,franchiseFixtures);
  assert.deepEqual(effective, {category:["Видеоигры"],genre:["Фэнтези"],theme:["Магия"],franchise:[]});
  const canonical = catalogFilterParams(old,effective);
  assert.equal(canonical.has("interest"),false);
  assert.equal(canonical.get("q"),"фолиант");
  assert.equal(canonical.get("miniapp"),"1");
  assert.deepEqual(readCatalogFilters(canonical,filterFixtureOptions,franchiseFixtures),effective);
  assert.deepEqual([...catalogFilterParams(old,emptyCatalogFilters())],[["q","фолиант"],["miniapp","1"]]);
});
test("catalog themes are independent from persisted social tags and are searchable", () => {
  const obj = {...a, tags:["Магия","Книги","Фэнтези"], themes:["Мифология"], genres:["Фэнтези"]};
  const filters = {...emptyCatalogFilters(), theme:["Магия"]};
  assert.deepEqual(filterCatalogObjects([obj],filters,franchiseFixtures),[]);
  assert.deepEqual(filterCatalogObjects([obj],{...filters,theme:["Мифология"]},franchiseFixtures),[obj]);
  assert.deepEqual(findCatalog([obj],"мифология"),[obj]);
  assert.deepEqual(obj.tags,["Магия","Книги","Фэнтези"]);
});

import { defaultLevels, addCollectionItems, normalizeCollection, removeLevel, placeCollectionItem, copyTierTemplate } from '../src/entities/collection/model/collectionModel.ts'
import { emptyGiftFilters, normalizeGiftFilters, giftFilterError, giftParams, readGiftParams, clearGiftParams, filterGiftObjects } from '../src/entities/gift/model/giftFilters.ts'
import { visibleFriendGifts } from '../src/entities/gift/model/friendGiftModel.ts'
test('global search is limited to home, wishlist overview and global results', () => {
    for (const desktop of [true,false]) {
        assert.equal(hasLayoutSearch('/wishlists',desktop,false),true)
        assert.equal(hasLayoutSearch('/search',desktop,false),true)
        assert.equal(hasLayoutSearch('/search',desktop,true),false)
        assert.equal(hasLayoutSearch('/wishlists',desktop,false,true),false)
        for(const path of ['/events','/saved','/collections','/collections/new/tierlist','/collections/x/edit','/tests','/chats','/gifts','/settings','/wishlists/wishes/a']) assert.equal(hasLayoutSearch(path,desktop,false),false)
    }
})
test('new tiers are pastel and legacy assignments survive; batch add is unranked and unique', () => {
    const original={id:'a',kind:'tierlist',title:'Test',items:[{catalogId:'x',tier:'A'}]}
    const migrated=normalizeCollection(original)
    assert.equal(migrated.visibility,'private')
    assert.deepEqual(migrated.levels.map(l=>l.label),['S','A','B','C','D'])
    const items=addCollectionItems(migrated.items,['x','y','z','y'])
    assert.deepEqual(items,[{catalogId:'x',tier:'A'},{catalogId:'y',tier:null},{catalogId:'z',tier:null}])
    const ranked=placeCollectionItem(items,'z','A','x')
    assert.deepEqual(ranked.map(i=>i.catalogId),['z','x','y'])
    assert.deepEqual(removeLevel({...migrated,items:ranked},'A').items.map(i=>i.tier),[null,null,null])
    const template=copyTierTemplate({...migrated,items:ranked},'new')
    assert.equal(template.id,'new');assert.equal(template.items[0].tier,null)
    assert.equal(ranked[0].tier,'A')
    assert.notEqual(template.levels,migrated.levels)
})
test('gift refinements clear only descendants and round-trip through catalog URL', () => {
    const all={...emptyGiftFilters(),interests:['Игры','Книги'],refinements:{gameType:['Видеоигры','Настольные игры'],videoGenre:['RPG'],boardType:['Карточные'],bookGenre:['Фэнтези']},age:'18',gender:'female',min:'0',max:'100'}
    const reduced=normalizeGiftFilters({...all,refinements:{...all.refinements,gameType:['Настольные игры']}})
    assert.deepEqual(reduced.refinements,{gameType:['Настольные игры'],boardType:['Карточные'],bookGenre:['Фэнтези']})
    const after=normalizeGiftFilters({...reduced,interests:['Книги']})
    assert.deepEqual(after.refinements,{bookGenre:['Фэнтези']})
    const params=giftParams(all,'  руины ',new URLSearchParams('genre=Фэнтези'))
    assert.equal(params.get('q'),'руины')
    assert.deepEqual(readGiftParams(params),normalizeGiftFilters(all))
    assert.equal(clearGiftParams(params).get('genre'),'Фэнтези')
    assert.equal(clearGiftParams(params).has('gift'),false)
    assert.ok(giftFilterError({...all,age:'-1'}))
    assert.ok(giftFilterError({...all,age:'1.5'}))
    assert.ok(giftFilterError({...all,min:'101'}))
})
test('gift filtering uses actual metadata, OR across interests and no gender stereotyping',()=>{
    const make=(id,category,extra={})=>({id,title:id,category,tags:[],image:'',description:'',action:'',...extra})
    const objects=[make('v','Видеоигры',{genres:['RPG'],price:20}),make('b','Настольные игры',{formats:['Карточные'],price:30}),make('book','Книги',{genres:['Фэнтези'],price:40,minimumAge:18}),make('unknown','Книги',{genres:['Фэнтези']})]
    const f={...emptyGiftFilters(),interests:['Игры','Книги'],refinements:{gameType:['Видеоигры','Настольные игры'],videoGenre:['RPG'],boardType:['Карточные'],bookGenre:['Фэнтези']}}
    assert.equal(filterGiftObjects(objects,f).length,4)
    assert.deepEqual(filterGiftObjects(objects,{...f,age:'12',max:'40',gender:'female'}).map(o=>o.id),['v','b'])
    assert.deepEqual(filterGiftObjects(objects,{...f,gender:'male'}),filterGiftObjects(objects,{...f,gender:'female'}))
})
test('friend gift feed excludes private, deleted, purchased and sorts by original date',()=>{
    const g=(id,createdAt,extra={})=>({id,createdAt,title:id,author:'friend',booking:'available',status:'wanted',visibility:'friends',...extra})
    const old=g('old','2025-01-01'),recent=g('recent','2025-01-02',{booking:'taken'})
    assert.deepEqual(visibleFriendGifts([old,recent,g('private','2025-01-03',{visibility:'private'}),g('deleted','2025-01-04',{status:'deleted'}),g('received','2025-01-05',{status:'purchased'})]).map(x=>x.id),['recent','old'])
})

import { levelInk, normalizeLevelColor } from '../src/entities/collection/model/collectionModel.ts'
import { addAction, significantActions, parseAuthorizedMatches } from '../src/entities/activity-history/model/historyModel.ts'
test('tier visuals preserve precise custom colours and readable label contrast',()=>{
    assert.equal(normalizeLevelColor('#12aBcF'),'#12aBcF')
    assert.match(normalizeLevelColor('pink'),/^#[0-9A-F]{6}$/i)
    assert.equal(normalizeLevelColor('invalid'),'#F3A5AA')
    assert.equal(levelInk('#000000'),'#FFFFFF')
    assert.equal(levelInk('#FFFFFF'),'#000000')
    assert.equal(levelInk('#777777'),'#000000')
    const migrated=normalizeCollection({id:'a',kind:'tierlist',title:'a',items:[{catalogId:'x',tier:'A'}],levels:[{id:'A',label:'A',color:'pink'}],showTitles:true})
    assert.equal(migrated.showTitles,true)
    assert.equal(migrated.items[0].tier,'A')
})
test('repeat views are bounded and never included in significant history',()=>{
    const r={id:'a',userId:'owner',objectId:'cat',objectType:'catalog',title:'Book',scope:'private',at:'2026-01-01',kind:'view'}
    const entries=addAction(addAction(addAction([],r),{...r,id:'b'}),{...r,id:'c',kind:'bookmark'})
    assert.equal(entries.length,2)
    assert.deepEqual(significantActions(entries,'owner').map(a=>a.kind),['bookmark'])
    assert.equal(significantActions(entries,'other').length,0)
})
test('matching projection rejects unauthorized participants, private actions and views',()=>{
    const base={participantId:'p',displayName:'Person',authorized:true,sharedThemes:['Книги'],sharedActions:[
      {kind:'view',title:'secret',authorized:true,scope:'public'},
      {kind:'received',title:'private',authorized:true,scope:'private'},
      {kind:'bookmark',title:'missing consent',scope:'public'},
      {kind:'tier',title:'authorized',authorized:true,scope:'friends'},
      {kind:'received',title:'unknown scope',authorized:true},
    ]}
    const result=parseAuthorizedMatches([base,{...base,participantId:'q',authorized:false}])
    assert.equal(result.length,1)
    assert.deepEqual(result[0].sharedActions,[{kind:'tier',title:'authorized'}])
    assert.deepEqual(parseAuthorizedMatches(undefined),[])
})

import { normalizeTierLabelWidth, tierLabelWidth, moveLevelBefore } from '../src/entities/collection/model/collectionModel.ts'
test('tier label width migrates, clamps and is inherited independently by copies', () => {
    const source={id:'a',kind:'tierlist',title:'Test',items:[]}
    assert.equal(normalizeCollection(source).labelWidth, tierLabelWidth.default)
    assert.equal(normalizeTierLabelWidth(NaN),tierLabelWidth.default)
    assert.equal(normalizeTierLabelWidth('200'),tierLabelWidth.default)
    assert.equal(normalizeTierLabelWidth(-1),tierLabelWidth.min)
    assert.equal(normalizeTierLabelWidth(9999),tierLabelWidth.max)
    const original=normalizeCollection({...source,labelWidth:173})
    const copy=copyTierTemplate(original,'copy')
    assert.equal(copy.labelWidth,173)
    copy.labelWidth=110
    assert.equal(original.labelWidth,173)
})
test('moving entire levels preserves stable item assignments and leaves the source unchanged', () => {
    const original=normalizeCollection({id:'a',kind:'tierlist',title:'Test',items:[{catalogId:'x',tier:'A'},{catalogId:'y',tier:'A'},{catalogId:'z',tier:'S'}]})
    const moved=moveLevelBefore(original.levels,'A',null)
    assert.deepEqual(moved.map(l=>l.id),['S','B','C','D','A'])
    assert.deepEqual(moveLevelBefore(moved,'A','S').map(l=>l.id),['A','S','B','C','D'])
    assert.deepEqual(normalizeCollection({...original,levels:moved}).items,original.items)
    assert.deepEqual(original.levels.map(l=>l.id),['S','A','B','C','D'])
    assert.deepEqual(moveLevelBefore(original.levels,'A','missing'),original.levels)
    assert.deepEqual(moveLevelBefore(original.levels,'A','A'),original.levels)
    assert.deepEqual(moveLevelBefore(original.levels,'missing',null),original.levels)
})

test("API rejects a successful HTML response instead of simulating a session", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("<html/>", { headers: { "Content-Type": "text/html" } }));
  await assert.rejects(requestJson("/api/session"), (e) => e instanceof ApiError && e.status === 502);
});
test("four list access levels and per-topic visibility are independent", async () => {
  const { visibleProfileValues } = await import("../src/shared/lib/privacy/profileVisibility.ts");
  for (const scope of ["private", "friends", "link", "public"]) assert.equal(validListSettings(scope, "personal"), true);
  const items = ["public", "friends", "private", "unset"];
  const scopes = { public: "public", friends: "friends", private: "private" };
  assert.deepEqual(visibleProfileValues(items, scopes, "owner"), items);
  assert.deepEqual(visibleProfileValues(items, scopes, "friend"), ["public", "friends"]);
  assert.deepEqual(visibleProfileValues(items, scopes, "visitor"), ["public"]);
});
test("received wishes, views and link-only data are not projected as shared activity", async () => {
  const { addAction, parseAuthorizedMatches } = await import("../src/entities/activity-history/model/historyModel.ts");
  const action = { id: "1", userId: "u", at: "2026-01-01", kind: "received", objectId: "x", objectType: "wish", title: "x", scope: "public" };
  assert.equal(addAction([], action)[0].scope, "private");
  assert.equal(addAction([], { ...action, kind: "view" })[0].scope, "private");
  const matches = parseAuthorizedMatches([{ authorized: true, participantId: "p", displayName: "P", sharedThemes: ["Books"], sharedActions: ["received", "view", "wishlist", "bookmark"].map((kind) => ({ kind, title: kind, authorized: true, scope: kind === "wishlist" ? "link" : "public" })) }]);
  assert.deepEqual(matches[0].sharedActions, [{ kind: "bookmark", title: "bookmark" }]);
});
test("friend gift discovery excludes received and link-only wishes", async () => {
  const { visibleFriendGifts } = await import("../src/entities/gift/model/friendGiftModel.ts");
  const gift = { id: "gift", author: "A", title: "G", createdAt: "2026-01-01", status: "wanted", booking: "available", visibility: "friends" };
  assert.deepEqual(visibleFriendGifts([gift, { ...gift, id: "link", visibility: "link" }, { ...gift, id: "purchased", status: "purchased" }]), [gift]);
});

test("an invalid CSRF response stops a potentially unsafe fetch", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({url, options});
    return new Response(JSON.stringify({ token: "fixture", headerName: "X-Untrusted" }), {headers: {"Content-Type": "application/json"}});
  });
  await assert.rejects(requestJson("/api/session", {method:"DELETE"}), (error) => error instanceof ApiError && error.status === 502);
  assert.deepEqual(calls.map(c => c.url), ["/api/auth/csrf"]);
});

test("each modifying request obtains a fresh CSRF token without replaying a failed write", async (t) => {
  const calls = [];
  let generation = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({url, options});
    if (url === "/api/auth/csrf") return new Response(JSON.stringify({token: "token-" + ++generation, headerName:"X-CSRF-TOKEN"}), {headers:{"Content-Type":"application/json"}});
    return new Response(null, {status: generation === 1 ? 204 : 403});
  });
  await requestJson("/api/session", {method:"DELETE"});
  await assert.rejects(requestJson("/api/session", {method:"PATCH", body:{displayName:"Example"}}), error => error instanceof ApiError && error.status === 403);
  assert.equal(calls[1].options.headers["X-CSRF-TOKEN"], "token-1");
  assert.equal(calls[3].options.headers["X-CSRF-TOKEN"], "token-2");
  assert.equal(calls.length, 4);
});
