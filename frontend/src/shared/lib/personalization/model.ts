/** Appearance metadata, not domain objects, payments, or navigation state. */
import type { Palette } from '../theme/palette'

export const COSMETIC_SLOTS = ['panels', 'background', 'profile', 'card', 'avatar'] as const
export type CosmeticSlot = (typeof COSMETIC_SLOTS)[number]
export const BASE = 'base'
export type FrameTone = 'border' | 'primary' | 'accent'
export type CosmeticItem = {
    id: string
    title: string
    access: 'included' | 'unlockable'
} & (
    | { slot: 'panels' | 'background'; renderer: 'scene' }
    | { slot: 'profile'; renderer: 'profile-wallpaper'; wallpaper: 'ruins' | 'cottage' | 'book' }
    | { slot: 'card' | 'avatar'; renderer: 'edge-frame'; tone: FrameTone }
)

/** Only registered, reviewed renderers are supported. No arbitrary CSS or user HTML. */
export const COSMETICS: readonly CosmeticItem[] = [
    { id: 'panels-branches', title: 'Ветви', slot: 'panels', access: 'included', renderer: 'scene' },
    { id: 'panels-lantern', title: 'Фонарь', slot: 'panels', access: 'included', renderer: 'scene' },
    {
        id: 'background-evening',
        title: 'Вечерний пейзаж',
        slot: 'background',
        access: 'included',
        renderer: 'scene',
    },
    {
        id: 'background-twilight',
        title: 'Сумерки',
        slot: 'background',
        access: 'included',
        renderer: 'scene',
    },
    {
        id: 'profile-ruins',
        title: 'Лунные руины',
        slot: 'profile',
        access: 'included',
        renderer: 'profile-wallpaper',
        wallpaper: 'ruins',
    },
    {
        id: 'profile-cottage',
        title: 'Коттедж',
        slot: 'profile',
        access: 'included',
        renderer: 'profile-wallpaper',
        wallpaper: 'cottage',
    },
    {
        id: 'profile-book',
        title: 'Розы',
        slot: 'profile',
        access: 'included',
        renderer: 'profile-wallpaper',
        wallpaper: 'book',
    },
]
export type Entitlement = { itemId: string; source: 'reward' | 'purchase' }
export type Equipped = Partial<Record<CosmeticSlot, string>>
export type Appearance = {
    version: 1
    inventory: Entitlement[]
    equipped: Equipped
    /** Optional owner-selected overrides for individual wishlist cards. */
    wishlistCards: Record<string, string>
}
export const emptyAppearance = (): Appearance => ({
    version: 1,
    inventory: [],
    equipped: {},
    wishlistCards: {},
})

/** Omitted = legacy preset/automatic. Explicit base = always-available plain variant. */
const automatic: Record<Palette, Pick<Record<CosmeticSlot, string>, 'panels' | 'background'>> = {
    light: { panels: BASE, background: BASE },
    dark: { panels: 'panels-lantern', background: 'background-evening' },
    twilight: { panels: 'panels-branches', background: 'background-twilight' },
    rosewood: { panels: BASE, background: BASE },
}

function record(value: unknown): Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : {}
}

export function cosmeticItem(slot: CosmeticSlot, id: unknown, catalog = COSMETICS) {
    return typeof id === 'string' ? catalog.find((item) => item.slot === slot && item.id === id) : undefined
}

export function canEquip(
    slot: CosmeticSlot,
    id: unknown,
    inventory: readonly Entitlement[],
    catalog = COSMETICS,
) {
    if (id === BASE) return true
    const item = cosmeticItem(slot, id, catalog)
    return !!item && (item.access === 'included' || inventory.some((grant) => grant.itemId === item.id))
}

/** The future picker can show locked items and the permanently available base. */
export function cosmeticOptions(slot: CosmeticSlot, inventory: readonly Entitlement[], catalog = COSMETICS) {
    return [
        { id: BASE, title: 'Базовое оформление', available: true },
        ...catalog
            .filter((item) => item.slot === slot)
            .map((item) => ({
                id: item.id,
                title: item.title,
                available: canEquip(slot, item.id, inventory, catalog),
            })),
    ]
}

export function sanitizeInventory(value: unknown, catalog = COSMETICS): Entitlement[] {
    if (!Array.isArray(value)) return []
    const result = new Map<string, Entitlement>()
    for (const raw of value) {
        const grant = record(raw)
        if (typeof grant.itemId !== 'string' || (grant.source !== 'reward' && grant.source !== 'purchase'))
            continue
        if (!catalog.some((item) => item.id === grant.itemId && item.access === 'unlockable')) continue
        result.set(grant.itemId, { itemId: grant.itemId, source: grant.source })
    }
    return [...result.values()]
}

export function normalizeAppearance(value: unknown, catalog = COSMETICS): Appearance {
    const raw = record(value)
    if (raw.version !== 1) return emptyAppearance()
    const inventory = sanitizeInventory(raw.inventory, catalog)
    const equipped: Equipped = {}
    const selections = record(raw.equipped)
    for (const slot of COSMETIC_SLOTS) {
        if (!Object.hasOwn(selections, slot)) continue
        const id = selections[slot]
        // A missing/revoked/invalid item returns to base, not another paid item.
        equipped[slot] = canEquip(slot, id, inventory, catalog) ? (id as string) : BASE
    }
    const wishlistCards = Object.fromEntries(
        Object.entries(record(raw.wishlistCards))
            .filter(([id]) => id.length > 0 && id.length <= 200)
            .map(([id, item]) => [id, canEquip('card', item, inventory, catalog) ? (item as string) : BASE]),
    )
    return { version: 1, inventory, equipped, wishlistCards }
}

export function equip(
    appearance: Appearance,
    slot: CosmeticSlot,
    id: string | null,
    catalog = COSMETICS,
): Appearance | null {
    if (id !== null && !canEquip(slot, id, appearance.inventory, catalog)) return null
    const equipped = { ...appearance.equipped }
    if (id === null) delete equipped[slot]
    else equipped[slot] = id
    return { ...appearance, equipped }
}

export function equipWishlistCard(
    appearance: Appearance,
    wishlistId: string,
    id: string | null,
    catalog = COSMETICS,
): Appearance | null {
    if (
        !wishlistId ||
        wishlistId.length > 200 ||
        (id !== null && !canEquip('card', id, appearance.inventory, catalog))
    )
        return null
    const wishlistCards = { ...appearance.wishlistCards }
    if (id === null) delete wishlistCards[wishlistId]
    else
        Object.defineProperty(wishlistCards, wishlistId, {
            value: id,
            writable: true,
            enumerable: true,
            configurable: true,
        })
    return { ...appearance, wishlistCards }
}

export function resolveEquipped(
    appearance: Appearance,
    slot: CosmeticSlot,
    fallback = BASE,
    catalog = COSMETICS,
): string {
    const id = appearance.equipped[slot] ?? fallback
    return canEquip(slot, id, appearance.inventory, catalog) ? id : BASE
}

/** Palette changes affect only automatic presets, never an explicit selection. */
export function resolveAppDecorations(appearance: Appearance, palette: Palette) {
    return {
        panels: resolveEquipped(appearance, 'panels', automatic[palette].panels),
        background: resolveEquipped(appearance, 'background', automatic[palette].background),
    }
}

export function resolveWishlistCard(appearance: Appearance, wishlistId: string, catalog = COSMETICS) {
    const override = Object.hasOwn(appearance.wishlistCards, wishlistId)
        ? appearance.wishlistCards[wishlistId]
        : undefined
    if (override !== undefined)
        return canEquip('card', override, appearance.inventory, catalog) ? override : BASE
    return resolveEquipped(appearance, 'card', BASE, catalog)
}

/**
 * The owner's published cosmetics, not the viewer's inventory/theme.
 * Future backend must validate ownership when saving a published selection.
 * Reading an unknown ID cannot introduce a renderer or acquire an item.
 */
export function resolvePublishedCosmetic(slot: CosmeticSlot, id: unknown, catalog = COSMETICS) {
    return cosmeticItem(slot, id, catalog)?.id ?? BASE
}

export function resolveProfileWallpaper(appearance: Appearance, legacyWallpaper: unknown = 'ruins') {
    const legacy = typeof legacyWallpaper === 'string' ? 'profile-' + legacyWallpaper : 'profile-ruins'
    const id = resolveEquipped(
        appearance,
        'profile',
        cosmeticItem('profile', legacy) ? legacy : 'profile-ruins',
    )
    const item = cosmeticItem('profile', id)
    return item?.renderer === 'profile-wallpaper' ? item.wallpaper : 'ruins'
}

export function frameTone(slot: 'card' | 'avatar', id: string, catalog = COSMETICS): FrameTone | undefined {
    const item = cosmeticItem(slot, id, catalog)
    return item?.renderer === 'edge-frame' ? item.tone : undefined
}

/** Public projection: no inventory, entitlements, private preferences or executable CSS. */
export type PublicAppearance = {
    palette: Palette
    equipped?: Equipped
}
export type Presentation = {
    palette: Palette
    panels: string
    background: string
    wallpaper: 'ruins' | 'cottage' | 'book'
    avatar: string
    card: string
}

export function resolveOwnerPresentation(palette: Palette, appearance: Appearance, legacyWallpaper?: unknown): Presentation {
    return {
        palette,
        ...resolveAppDecorations(appearance, palette),
        wallpaper: resolveProfileWallpaper(appearance, legacyWallpaper),
        avatar: resolveEquipped(appearance, 'avatar'),
        card: resolveEquipped(appearance, 'card'),
    }
}

/** Resolve a validated public palette and published cosmetics without the visitor's inventory.
 * Missing choices use the profile's own theme defaults; invalid choices use base.
 */
export function resolvePublicPresentation(palette: Palette, published: unknown, catalog = COSMETICS): Presentation {
    const selection = record(record(published).equipped)
    const resolve = (slot: CosmeticSlot, fallback = BASE) =>
        Object.hasOwn(selection, slot) ? resolvePublishedCosmetic(slot, selection[slot], catalog) : fallback
    const wallpaper = cosmeticItem('profile', resolve('profile', 'profile-ruins'), catalog)
    return {
        palette,
        panels: resolve('panels', automatic[palette].panels),
        background: resolve('background', automatic[palette].background),
        wallpaper: wallpaper?.renderer === 'profile-wallpaper' ? wallpaper.wallpaper : 'ruins',
        avatar: resolve('avatar'),
        card: resolve('card'),
    }
}
