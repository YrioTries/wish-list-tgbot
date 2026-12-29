import test from 'node:test'
import assert from 'node:assert/strict'
import { PALETTES, normalizePalette } from '../src/shared/lib/theme/palette.ts'
import {
    COSMETIC_SLOTS, COSMETICS, BASE, emptyAppearance, canEquip, equip,
    equipWishlistCard, normalizeAppearance, resolveAppDecorations, resolveEquipped,
    resolveWishlistCard, resolvePublishedCosmetic, resolveProfileWallpaper, frameTone, cosmeticOptions,
} from '../src/shared/lib/personalization/model.ts'

// Fixtures only, not available in the live item catalog or shop.
const card = { id: 'test-card', slot: 'card', title: 'Test card', access: 'unlockable', renderer: 'edge-frame', tone: 'accent' }
const avatar = { id: 'test-avatar', slot: 'avatar', title: 'Test avatar', access: 'unlockable', renderer: 'edge-frame', tone: 'primary' }
const catalog = [...COSMETICS, card, avatar]
const owned = { ...emptyAppearance(), inventory: [{ itemId: card.id, source: 'reward' }, { itemId: avatar.id, source: 'purchase' }] }

test('legacy automatic combinations preserve all three palettes', () => {
    const original = [
        { panels: BASE, background: BASE },
        { panels: 'panels-lantern', background: 'background-evening' },
        { panels: 'panels-branches', background: 'background-twilight' },
    ]
    assert.deepEqual(PALETTES.filter(p => p !== 'rosewood').map(p => resolveAppDecorations(emptyAppearance(), p)), original)
})

test('explicit decoration is independent of palette and other slots', () => {
    const a = equip(emptyAppearance(), 'panels', 'panels-lantern')
    for (const p of PALETTES) assert.equal(resolveAppDecorations(a, p).panels, 'panels-lantern')
    assert.equal(resolveAppDecorations(a, 'twilight').background, 'background-twilight')
    const b = equip(a, 'background', BASE)
    for (const p of PALETTES) assert.equal(resolveAppDecorations(b, p).background, BASE)
    assert.equal(resolveAppDecorations(equip(b, 'panels', null), 'twilight').panels, 'panels-branches')
})

test('base is always available and wrong-slot or unowned items are rejected', () => {
    for (const slot of COSMETIC_SLOTS) assert.equal(canEquip(slot, BASE, [], catalog), true)
    assert.equal(equip(emptyAppearance(), 'card', card.id, catalog), null)
    assert.deepEqual(cosmeticOptions('card', [], catalog), [{ id: BASE, title: 'Базовое оформление', available: true }, { id: card.id, title: card.title, available: false }])
    assert.equal(cosmeticOptions('card', owned.inventory, catalog)[1].available, true)
    assert.equal(equip(owned, 'avatar', card.id, catalog), null)
    assert.equal(equip(owned, 'card', 'unknown', catalog), null)
    assert.equal(equip(owned, 'card', card.id, catalog).equipped.card, card.id)
    assert.equal(equip(owned, 'avatar', avatar.id, catalog).equipped.avatar, avatar.id)
})

test('wishlist overrides do not affect other cards and can explicitly reset to base or inherit', () => {
    const a = equip(owned, 'card', card.id, catalog)
    const b = equipWishlistCard(a, 'one', BASE, catalog)
    assert.equal(resolveWishlistCard(b, 'one', catalog), BASE)
    assert.equal(resolveWishlistCard(b, 'two', catalog), card.id)
    assert.equal(resolveWishlistCard(equipWishlistCard(b, 'one', null, catalog), 'one', catalog), card.id)
    assert.equal(equipWishlistCard(emptyAppearance(), 'two', card.id, catalog), null)
    assert.equal(resolveWishlistCard(a, '__proto__', catalog), card.id)
    assert.equal(resolveWishlistCard(equipWishlistCard(a, '__proto__', BASE, catalog), '__proto__', catalog), BASE)
})

test('reward and purchase grants normalize, persist and revoke without leaking other inventory', () => {
    const a = equip(equip(owned, 'card', card.id, catalog), 'avatar', avatar.id, catalog)
    const b = equipWishlistCard(a, 'one', card.id, catalog)
    assert.deepEqual(normalizeAppearance(JSON.parse(JSON.stringify(b)), catalog), b)
    const revoked = normalizeAppearance({ ...b, inventory: [{ itemId: avatar.id, source: 'purchase' }, { itemId: avatar.id, source: 'purchase' }, { itemId: 'made-up', source: 'reward' }] }, catalog)
    assert.deepEqual(revoked.inventory, [{ itemId: avatar.id, source: 'purchase' }])
    assert.equal(resolveWishlistCard(revoked, 'one', catalog), BASE)
    assert.equal(resolveWishlistCard(revoked, 'two', catalog), BASE)
    assert.equal(resolveEquipped(revoked, 'avatar', BASE, catalog), avatar.id)
})

test('corrupt, unknown-version and cross-slot selections safely fall back', () => {
    assert.deepEqual(normalizeAppearance(null), emptyAppearance())
    assert.deepEqual(normalizeAppearance({ version: 99, equipped: { panels: 'panels-lantern' } }), emptyAppearance())
    const state = normalizeAppearance({ version: 1, inventory: 7, equipped: { panels: 'profile-book', avatar: 'bad' }, wishlistCards: { one: 42, two: 'panels-lantern' } }, catalog)
    assert.deepEqual(state.equipped, { panels: BASE, avatar: BASE })
    assert.deepEqual(state.wishlistCards, { one: BASE, two: BASE })
    assert.equal(resolveAppDecorations(state, 'dark').panels, BASE)
})

test('owner publication is resolved independently of viewer inventory and unknown renderers are rejected', () => {
    assert.equal(resolvePublishedCosmetic('card', card.id, catalog), card.id)
    assert.equal(resolvePublishedCosmetic('avatar', card.id, catalog), BASE)
    assert.equal(resolvePublishedCosmetic('card', 'unregistered', catalog), BASE)
    assert.equal(frameTone('card', card.id, catalog), 'accent')
    assert.equal(frameTone('avatar', card.id, catalog), undefined)
    assert.equal(frameTone('card', BASE, catalog), undefined)
})

test('existing profile wallpaper is preserved, independently editable, and base returns to default', () => {
    const a = emptyAppearance()
    assert.equal(resolveProfileWallpaper(a, 'cottage'), 'cottage')
    assert.equal(resolveProfileWallpaper(a, 'bad'), 'ruins')
    assert.equal(resolveProfileWallpaper(equip(a, 'profile', 'profile-book'), 'cottage'), 'book')
    assert.equal(resolveProfileWallpaper(equip(a, 'profile', BASE), 'cottage'), 'ruins')
})

test('rosewood is a persistent palette with plain default surfaces and preserves explicit decorations', () => {
    assert.equal(normalizePalette('rosewood'), 'rosewood')
    assert.equal(normalizePalette('unknown'), 'twilight')
    assert.deepEqual(resolveAppDecorations(emptyAppearance(), 'rosewood'), { panels: BASE, background: BASE })
    const explicit = equip(emptyAppearance(), 'panels', 'panels-branches')
    assert.equal(resolveAppDecorations(explicit, 'rosewood').panels, 'panels-branches')
})

import { resolveOwnerPresentation, resolvePublicPresentation } from '../src/shared/lib/personalization/model.ts'

test('owner profile wallpaper is independent of every app palette', () => {
    const appearance = equip(equip(emptyAppearance(), 'profile', 'profile-book'), 'panels', 'panels-lantern')
    for (const palette of PALETTES) {
        const presentation = resolveOwnerPresentation(palette, appearance, 'cottage')
        assert.equal(presentation.palette, palette)
        assert.equal(presentation.wallpaper, 'book')
        assert.equal(presentation.panels, 'panels-lantern')
    }
    assert.equal(appearance.equipped.profile, 'profile-book')
})

test('published presentation isolates palette and cosmetics from the visitor preferences', () => {
    const viewer = equip(equip(owned, 'profile', 'profile-cottage', catalog), 'panels', 'panels-branches', catalog)
    const snapshot = JSON.stringify(viewer)
    const published = { palette: 'rosewood', equipped: {
        profile: 'profile-book', panels: 'panels-lantern', background: BASE,
        avatar: avatar.id, card: card.id,
    } }
    assert.deepEqual(resolvePublicPresentation('rosewood', published, catalog), {
        palette: 'rosewood', panels: 'panels-lantern', background: BASE,
        wallpaper: 'book', avatar: avatar.id, card: card.id,
    })
    assert.equal(JSON.stringify(viewer), snapshot)
    assert.equal(resolveOwnerPresentation('light', viewer).palette, 'light')
    assert.equal(resolveOwnerPresentation('light', viewer).wallpaper, 'cottage')
})

test('public defaults use published palette, not viewer defaults or malformed renderer IDs', () => {
    assert.deepEqual(resolvePublicPresentation('dark', {}), {
        palette: 'dark', panels: 'panels-lantern', background: 'background-evening',
        wallpaper: 'ruins', avatar: BASE, card: BASE,
    })
    assert.deepEqual(resolvePublicPresentation('twilight', { equipped: {
        panels: 'profile-book', background: 'invalid', profile: 'url(javascript:bad)',
        avatar: 'unregistered', card: '__proto__',
    } }), {
        palette: 'twilight', panels: BASE, background: BASE, wallpaper: 'ruins', avatar: BASE, card: BASE,
    })
})
