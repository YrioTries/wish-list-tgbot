import type { Wish, Wishlist, WishDraft } from "./types"

export interface OwnerSnapshot { lists: Wishlist[]; wishes: Wish[] }
export interface OwnerCommand {
    operation: 'ensureDefault' | 'addList' | 'updateList' | 'removeList' | 'addWish' |
        'updateWish' | 'removeWish' | 'setStatus' | 'setFavorite' | 'moveWish' | 'linkCatalog'
    id?: string
    listId?: string
    list?: Omit<Wishlist, 'id'>
    wish?: WishDraft & { catalogId: string | null }
    catalogId?: string | null
    flag?: boolean
    requestId?: string
}
export interface OwnerResult { snapshot: OwnerSnapshot; id: string | null }

export function isId(value: unknown): value is string {
    return typeof value === 'string' && /^[1-9]\d*$/.test(value)
}

/** Reject malformed server responses rather than falling back to demo data. */
export function parseOwnerSnapshot(value: unknown): OwnerSnapshot {
    const data = value as Partial<OwnerSnapshot> | null
    if (!data || !Array.isArray(data.lists) || !Array.isArray(data.wishes)) throw new Error('Invalid snapshot')
    const lists = new Set<string>()
    for (const list of data.lists) {
        if (!list || !isId(list.id) || lists.has(list.id) || typeof list.title !== 'string' ||
            !['private', 'friends', 'link', 'public'].includes(list.visibility) ||
            !['personal', 'shared'].includes(list.mode)) throw new Error('Invalid wishlist')
        lists.add(list.id)
    }
    const ids = new Set<string>()
    for (const wish of data.wishes) {
        if (!wish || !isId(wish.id) || ids.has(wish.id) || !wish.wishlistId || !lists.has(wish.wishlistId) ||
            typeof wish.title !== 'string' || typeof wish.category !== 'string' ||
            typeof wish.createdAt !== 'string' || !Number.isFinite(Date.parse(wish.createdAt)) ||
            !['wanted', 'purchased'].includes(wish.status) || typeof wish.favorite !== 'boolean' ||
            (wish.price != null && (!Number.isSafeInteger(wish.price) || wish.price < 0)) ||
            [wish.photo, wish.url, wish.customImageUrl, wish.note, wish.image].some(x => x != null && typeof x !== 'string'))
            throw new Error('Invalid wish')
        ids.add(wish.id)
    }
    return { lists: data.lists, wishes: data.wishes }
}
