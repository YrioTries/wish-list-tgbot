import type { Wish, WishOverrides, Wishlist, WishlistVisibility } from './types'

export const DEFAULT_WISHLIST_ID = 'default'
export const defaultWishlist: Wishlist = {
    id: DEFAULT_WISHLIST_ID,
    title: 'Мои желания',
    visibility: 'private',
    mode: 'personal',
}
export const visibilityLabels: Record<WishlistVisibility, string> = {
    private: 'Приватный',
    friends: 'Для друзей',
    link: 'По ссылке',
    public: 'Публичный',
}

export function wishlistIdOf(wish: Wish): string {
    return wish.wishlistId || DEFAULT_WISHLIST_ID
}
export function wishesInList(wishes: readonly Wish[], listId: string): Wish[] {
    return wishes.filter((wish) => wishlistIdOf(wish) === listId)
}
export function validListTitle(title: string, lists: readonly Wishlist[], except?: string) {
    const clean = title.trim()
    return (
        clean.length > 0 &&
        clean.length <= 60 &&
        !lists.some(
            (list) =>
                list.id !== except && list.title.toLocaleLowerCase('ru') === clean.toLocaleLowerCase('ru'),
        )
    )
}
export function validListSettings(visibility: WishlistVisibility, mode: Wishlist['mode']) {
    return ['private', 'friends', 'link', 'public'].includes(visibility) && ['personal', 'shared'].includes(mode)
}

export function preferredWishlist(lists: readonly Wishlist[], excludedId?: string) {
    return (
        lists.find((list) => list.id === DEFAULT_WISHLIST_ID && list.id !== excludedId) ??
        lists.find((list) => list.id !== excludedId)
    )
}

export function moveDeletedListWishes(
    wishes: readonly Wish[],
    overrides: WishOverrides,
    deletedId: string,
    destinationId = DEFAULT_WISHLIST_ID,
): WishOverrides {
    const next = { ...overrides }
    for (const wish of wishes)
        if (wishlistIdOf(wish) === deletedId) next[wish.id] = { ...next[wish.id], wishlistId: destinationId }
    return next
}
