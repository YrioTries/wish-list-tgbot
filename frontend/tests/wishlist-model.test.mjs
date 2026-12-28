import test from 'node:test'
import assert from 'node:assert/strict'

import {
    filterAndSortWishes,
    getWishCounts,
    resolveWishes,
    toggleWishOverride,
} from '../src/entities/wish/model/wishModel.ts'

const wishes = Object.freeze([
    Object.freeze({
        id: 'a', title: 'Вещь', category: 'Книги', image: '',
        createdAt: '2026-12-01T10:00:00Z', status: 'wanted', favorite: false,
    }),
    Object.freeze({
        id: 'b', title: 'Альбом', category: 'Искусство', image: '',
        createdAt: '2026-12-02T10:00:00Z', status: 'purchased', favorite: true,
    }),
    Object.freeze({
        id: 'c', title: 'Книга', category: 'Книги', image: '',
        createdAt: '2026-12-03T10:00:00Z', status: 'wanted', favorite: true,
    }),
])

const ids = (items) => items.map((item) => item.id)

test('counts statuses and favorites independently', () => {
    assert.deepEqual(getWishCounts(wishes), {
        all: 3, wanted: 2, purchased: 1, favorites: 2,
    })
})

test('applies each filter and keeps counts independent', () => {
    assert.deepEqual(ids(filterAndSortWishes(wishes, 'all', 'newest')), ['c', 'b', 'a'])
    assert.deepEqual(ids(filterAndSortWishes(wishes, 'wanted', 'newest')), ['c', 'a'])
    assert.deepEqual(ids(filterAndSortWishes(wishes, 'purchased', 'newest')), ['b'])
    assert.deepEqual(ids(filterAndSortWishes(wishes, 'favorites', 'newest')), ['c', 'b'])
})

test('sorts by date, title and favorites without changing source', () => {
    assert.deepEqual(ids(filterAndSortWishes(wishes, 'all', 'oldest')), ['a', 'b', 'c'])
    assert.deepEqual(ids(filterAndSortWishes(wishes, 'all', 'title')), ['b', 'a', 'c'])
    assert.deepEqual(ids(filterAndSortWishes(wishes, 'all', 'favorite')), ['c', 'b', 'a'])
    assert.deepEqual(ids(wishes), ['a', 'b', 'c'])
})

test('toggles purchase and updates counts and home filter', () => {
    const changed = toggleWishOverride(wishes, {}, 'c', 'status')
    const result = resolveWishes(wishes, changed)
    assert.equal(result.find((wish) => wish.id === 'c').status, 'purchased')
    assert.deepEqual(getWishCounts(result), {
        all: 3, wanted: 1, purchased: 2, favorites: 2,
    })
    assert.deepEqual(ids(filterAndSortWishes(result, 'wanted', 'newest')), ['a'])

    const reverted = toggleWishOverride(wishes, changed, 'c', 'status')
    assert.equal(resolveWishes(wishes, reverted)[2].status, 'wanted')
})

test('favorite remains independent of purchase status', () => {
    const changed = toggleWishOverride(wishes, {}, 'a', 'status')
    const favorite = toggleWishOverride(wishes, changed, 'a', 'favorite')
    assert.deepEqual(favorite.a, { status: 'purchased', favorite: true })
    assert.deepEqual(changed.a, { status: 'purchased' })
    assert.equal(resolveWishes(wishes, favorite)[0].favorite, true)
    assert.equal(wishes[0].favorite, false)
})

test('empty wishlist has no counts and no results', () => {
    assert.deepEqual(getWishCounts([]), {
        all: 0, wanted: 0, purchased: 0, favorites: 0,
    })
    assert.deepEqual(filterAndSortWishes([], 'wanted', 'newest'), [])
})

test('unknown wish id leaves overrides unchanged', () => {
    const existing = { a: { favorite: true } }
    assert.equal(toggleWishOverride(wishes, existing, 'missing', 'status'), existing)
})
