import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseOwnerSnapshot } from '../src/entities/wish/model/ownerWishlistModel.ts'

const list = { id: '9007199254740993', title: 'Книги', visibility: 'private', mode: 'personal' }
const wish = { id: '7', wishlistId: list.id, title: 'Книга', category: 'Книги',
    price: 250, status: 'wanted', favorite: false, createdAt: '2027-01-02T00:00:00Z', image: '' }
test('owner snapshot preserves 64-bit IDs, server data and an empty collection', () => {
    assert.deepEqual(parseOwnerSnapshot({ lists: [list], wishes: [wish] }), { lists: [list], wishes: [wish] })
    assert.deepEqual(parseOwnerSnapshot({ lists: [], wishes: [] }), { lists: [], wishes: [] })
})
test('owner snapshot rejects demo, foreign-list, duplicate and malformed records', () => {
    for (const invalid of [
        { lists: [{ ...list, id: 'default' }], wishes: [] },
        { lists: [list], wishes: [{ ...wish, wishlistId: '4' }] },
        { lists: [list], wishes: [wish, wish] },
        { lists: [list], wishes: [{ ...wish, id: 7 }] },
        { lists: [list], wishes: [{ ...wish, price: -1 }] },
        { lists: [list], wishes: [{ ...wish, createdAt: 'invalid' }] },
    ]) assert.throws(() => parseOwnerSnapshot(invalid))
})
