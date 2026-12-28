import type { Wish, WishFilter, WishDraft, WishOverrides, WishSort } from './types'

export function resolveWishes(wishes: readonly Wish[], overrides: WishOverrides): Wish[] {
    return wishes.map((wish) => ({
        ...wish,
        ...overrides[wish.id],
    }))
}

export function getWishCounts(wishes: readonly Wish[]): Record<WishFilter, number> {
    return wishes.reduce<Record<WishFilter, number>>(
        (counts, wish) => {
            counts.all += 1
            counts[wish.status] += 1

            if (wish.favorite) {
                counts.favorites += 1
            }

            return counts
        },
        { all: 0, wanted: 0, purchased: 0, favorites: 0 },
    )
}

export function filterAndSortWishes(wishes: readonly Wish[], filter: WishFilter, sort: WishSort): Wish[] {
    const visible = wishes.filter((wish) => {
        if (filter === 'all') return true
        if (filter === 'favorites') return wish.favorite

        return wish.status === filter
    })

    const byNewest = (a: Wish, b: Wish) =>
        Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.id.localeCompare(b.id)

    return visible.sort((a, b) => {
        switch (sort) {
            case 'oldest':
                return -byNewest(a, b)
            case 'title':
                return (
                    a.title.localeCompare(b.title, 'ru', {
                        sensitivity: 'base',
                    }) || byNewest(a, b)
                )
            case 'favorite':
                return Number(b.favorite) - Number(a.favorite) || byNewest(a, b)
            case 'newest':
                return byNewest(a, b)
        }
    })
}

export function toggleWishOverride(
    wishes: readonly Wish[],
    overrides: WishOverrides,
    id: string,
    field: 'status' | 'favorite',
): WishOverrides {
    const wish = wishes.find((item) => item.id === id)

    if (!wish) {
        return overrides
    }

    const current = { ...wish, ...overrides[id] }

    const change =
        field === 'status'
            ? {
                  status: current.status === 'wanted' ? ('purchased' as const) : ('wanted' as const),
              }
            : { favorite: !current.favorite }

    return {
        ...overrides,
        [id]: {
            ...overrides[id],
            ...change,
        },
    }
}

export function activeWishBases(
    demo: readonly Wish[],
    created: readonly Wish[],
    removedIds: readonly string[],
): Wish[] {
    const removed = new Set(removedIds)
    return [...demo, ...created].filter((wish) => !removed.has(wish.id))
}

export function editWishOverride(
    wishes: readonly Wish[],
    overrides: WishOverrides,
    id: string,
    draft: WishDraft,
): WishOverrides {
    if (!wishes.some((wish) => wish.id === id)) return overrides
    return { ...overrides, [id]: { ...overrides[id], ...draft } }
}
