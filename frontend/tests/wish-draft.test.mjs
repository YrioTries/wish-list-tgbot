import test from 'node:test'
import assert from 'node:assert/strict'
import { isWebUrl, makeWish, toWishDraft, validateWishDraft } from '../src/entities/wish/model/wishDraft.ts'
import { activeWishBases, editWishOverride, resolveWishes, toggleWishOverride, filterAndSortWishes } from '../src/entities/wish/model/wishModel.ts'

const draft = { ...toWishDraft(), title: 'Телескоп', category: 'Астрономия' }
const existing = makeWish(draft, 'old', '2026-12-01T10:00:00Z')
const later = makeWish({ ...draft, title: 'Книга' }, 'new', '2026-12-02T10:00:00Z')

test('blank name rejected', () => {
    const result = validateWishDraft({ ...draft, title: '   ' })
    assert.equal(result.ok, false)
    assert.ok(result.errors.title)
})
test('trim fields and default category', () => {
    const result = validateWishDraft({ ...draft, title: '  Телескоп  ', category: ' ', note: ' текст ' })
    assert.equal(result.ok, true)
    assert.deepEqual(result.value, { ...draft, category: 'Без категории', note: 'текст' })
})
test('optional product and image links are accepted and validated', () => {
    assert.equal(validateWishDraft(draft).ok, true)
    assert.equal(validateWishDraft({ ...draft, url: 'https://example.com/product', customImageUrl: 'https://example.com/image.jpg' }).ok, true)
    assert.equal(isWebUrl('javascript:alert(1)'), false)
    assert.equal(isWebUrl('data:image/png;base64,abc'), false)
    assert.equal(isWebUrl('https://user:password@example.com'), false)
    assert.equal(isWebUrl('not a url'), false)
    const result = validateWishDraft({ ...draft, url: 'bad', customImageUrl: 'ftp://example.com/a' })
    assert.equal(result.ok, false)
    assert.ok(result.errors.url)
    assert.ok(result.errors.customImageUrl)
})
test('limits and priority enforced', () => {
    const result = validateWishDraft({ ...draft, title: 'x'.repeat(121), category: 'x'.repeat(61), note: 'x'.repeat(1001), priority: 'invalid' })
    assert.equal(result.ok, false)
    assert.deepEqual(Object.keys(result.errors).sort(), ['category', 'note', 'priority', 'title'])
})
test('new wish starts wanted, not favorite, no generated image', () => {
    assert.deepEqual(existing, {
        ...draft, id: 'old', createdAt: '2026-12-01T10:00:00Z', image: '', status: 'wanted', favorite: false,
    })
})
test('edit preserves previous flags, creation date, built-in artwork and id', () => {
    const base = [{ ...existing, image: '/assets/existing.png' }]
    const prior = { old: { status: 'purchased', favorite: true } }
    const next = editWishOverride(base, prior, 'old', { ...draft, title: 'Новый заголовок', priority: 'high' })
    const [wish] = resolveWishes(base, next)
    assert.equal(wish.title, 'Новый заголовок')
    assert.equal(wish.priority, 'high')
    assert.equal(wish.status, 'purchased')
    assert.equal(wish.favorite, true)
    assert.equal(wish.createdAt, existing.createdAt)
    assert.equal(wish.image, '/assets/existing.png')
    assert.equal(wish.id, 'old')
    assert.equal(prior.old.title, undefined)
})
test('old overrides and new records work together, newest first', () => {
    const base = activeWishBases([existing], [later], [])
    const records = resolveWishes(base, { old: { favorite: true } })
    assert.equal(records[0].favorite, true)
    assert.deepEqual(filterAndSortWishes(records, 'wanted', 'newest').map((wish) => wish.id), ['new', 'old'])
})
test('removed wishes excluded; mutations of missing targets ignored', () => {
    const base = activeWishBases([existing], [later], ['old'])
    assert.deepEqual(base.map((wish) => wish.id), ['new'])
    const prior = { old: { favorite: true } }
    assert.equal(editWishOverride(base, prior, 'old', draft), prior)
    assert.equal(toggleWishOverride(base, prior, 'old', 'status'), prior)
})
test('old fixtures convert to editable drafts with sensible defaults', () => {
    const old = { id: 'a', title: 'Книга', category: 'Книги', image: '/assets/existing.png', createdAt: '2026-12-01', status: 'wanted', favorite: false }
    assert.deepEqual(toWishDraft(old), {
        title: 'Книга', category: 'Книги', price: null, photo: '', url: '', customImageUrl: '', note: '', priority: 'normal',
    })
})
