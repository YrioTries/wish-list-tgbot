import { recordAction } from "@/entities/activity-history/model/historyStore"
import { useMemo } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getCatalogObject } from '@/entities/catalog'
import { demoWishes } from './demoWishes'
import { makeWish, validateWishDraft } from './wishDraft'
import { activeWishBases, editWishOverride, resolveWishes, toggleWishOverride } from './wishModel'
import {
    DEFAULT_WISHLIST_ID,
    defaultWishlist,
    preferredWishlist,
    wishlistIdOf,
    validListTitle,
    validListSettings,
    moveDeletedListWishes,
} from './wishlistModel'
import type { Wish, WishDraft, WishOverrides, Wishlist } from './types'

interface WishData {
    overrides: WishOverrides
    created: Wish[]
    removedIds: string[]
    lists: Wishlist[]
}
interface WishState extends WishData {
    addWish: (draft: WishDraft, listId?: string, catalogId?: string) => string | null
    updateWish: (
        id: string,
        draft: WishDraft,
        placement?: { listId: string; catalogId: string | null },
    ) => boolean
    removeWish: (id: string) => boolean
    toggleStatus: (id: string) => void
    toggleFavorite: (id: string) => void
    addList: (draft: Omit<Wishlist, 'id'>) => string | null
    updateList: (id: string, draft: Omit<Wishlist, 'id'>) => boolean
    removeList: (id: string) => boolean
    moveWish: (id: string, listId: string) => boolean
    linkCatalog: (id: string, catalogId: string | null) => boolean
}

const bases = (state: WishData) => activeWishBases(demoWishes, state.created, state.removedIds)
export const records = (state: WishData) => resolveWishes(bases(state), state.overrides)
const listExists = (state: WishData, id: string) => state.lists.some((list) => list.id === id)

export const useWishStore = create<WishState>()(
    persist(
        (set, get) => ({
            overrides: {},
            created: [],
            removedIds: [],
            lists: [defaultWishlist],
            addWish: (draft, requestedListId, catalogId) => {
                const listId = requestedListId ?? preferredWishlist(get().lists)?.id ?? DEFAULT_WISHLIST_ID
                const result = validateWishDraft(draft)
                if (!result.ok || !listExists(get(), listId) || (catalogId && !getCatalogObject(catalogId)))
                    return null
                if (
                    catalogId &&
                    records(get()).some(
                        (wish) => wish.catalogId === catalogId && wishlistIdOf(wish) === listId,
                    )
                )
                    return null
                const id = crypto.randomUUID()
                const wish = {
                    ...makeWish(result.value, id, new Date().toISOString()),
                    wishlistId: listId,
                    catalogId: catalogId ?? null,
                }
                set((state) => ({ created: [...state.created, wish] }))
                recordAction({kind:"wishlist",objectId:wish.catalogId??id,objectType:wish.catalogId?"catalog":"wish",title:wish.title,scope:get().lists.find(l=>l.id===listId)?.visibility??"private",contextId:listId,metadata:{wishId:id}})
                return id
            },
            updateWish: (id, draft, placement) => {
                const result = validateWishDraft(draft)
                const state = get()
                if (!result.ok || !bases(state).some((wish) => wish.id === id)) return false
                if (placement) {
                    const { listId, catalogId } = placement
                    if (!listExists(state, listId) || (catalogId && !getCatalogObject(catalogId)))
                        return false
                    if (
                        catalogId &&
                        records(state).some(
                            (wish) =>
                                wish.id !== id &&
                                wish.catalogId === catalogId &&
                                wishlistIdOf(wish) === listId,
                        )
                    )
                        return false
                }
                const overrides = editWishOverride(bases(state), state.overrides, id, result.value)
                if (placement) {
                    overrides[id] = {
                        ...overrides[id],
                        wishlistId: placement.listId,
                        catalogId: placement.catalogId,
                    }
                }
                set({ overrides })
                return true
            },
            removeWish: (id) => {
                const state = get()
                if (!bases(state).some((wish) => wish.id === id)) return false
                const overrides = { ...state.overrides }
                delete overrides[id]
                set({
                    overrides,
                    created: state.created.filter((wish) => wish.id !== id),
                    removedIds: demoWishes.some((wish) => wish.id === id)
                        ? [...state.removedIds, id]
                        : state.removedIds,
                })
                return true
            },
            toggleStatus: (id) => {
                const before=records(get()).find(w=>w.id===id)
                set((state) => ({
                    overrides: toggleWishOverride(bases(state), state.overrides, id, 'status'),
                }))
                if(before?.status==='wanted' && records(get()).find(w=>w.id===id)?.status==='purchased')
                    recordAction({kind:"received",objectId:before.catalogId??id,objectType:before.catalogId?"catalog":"wish",title:before.title,scope:get().lists.find(l=>l.id===wishlistIdOf(before))?.visibility??"private",contextId:wishlistIdOf(before),metadata:{wishId:id}})
            },
            toggleFavorite: (id) =>
                set((state) => ({
                    overrides: toggleWishOverride(bases(state), state.overrides, id, 'favorite'),
                })),
            addList: (draft) => {
                if (
                    !validListTitle(draft.title, get().lists) ||
                    !validListSettings(draft.visibility, draft.mode)
                )
                    return null
                const id = crypto.randomUUID()
                set((state) => ({ lists: [...state.lists, { ...draft, title: draft.title.trim(), id }] }))
                return id
            },
            updateList: (id, draft) => {
                const state = get()
                if (
                    !listExists(state, id) ||
                    !validListTitle(draft.title, state.lists, id) ||
                    !validListSettings(draft.visibility, draft.mode)
                )
                    return false
                set({
                    lists: state.lists.map((list) =>
                        list.id === id ? { ...draft, title: draft.title.trim(), id } : list,
                    ),
                })
                return true
            },
            removeList: (id) => {
                const state = get()
                const destination = preferredWishlist(state.lists, id)
                if (!destination || !listExists(state, id)) return false
                const overrides = moveDeletedListWishes(records(state), state.overrides, id, destination.id)
                set({ lists: state.lists.filter((list) => list.id !== id), overrides })
                return true
            },
            moveWish: (id, listId) => {
                const state = get()
                const wish = records(state).find((item) => item.id === id)
                if (!wish || !listExists(state, listId)) return false
                if (
                    wish.catalogId &&
                    records(state).some(
                        (item) =>
                            item.id !== id &&
                            item.catalogId === wish.catalogId &&
                            wishlistIdOf(item) === listId,
                    )
                )
                    return false
                set({
                    overrides: { ...state.overrides, [id]: { ...state.overrides[id], wishlistId: listId } },
                })
                return true
            },
            linkCatalog: (id, catalogId) => {
                const state = get()
                const wish = records(state).find((item) => item.id === id)
                if (!wish || (catalogId && !getCatalogObject(catalogId))) return false
                if (
                    catalogId &&
                    records(state).some(
                        (item) =>
                            item.id !== id &&
                            item.catalogId === catalogId &&
                            wishlistIdOf(item) === wishlistIdOf(wish),
                    )
                )
                    return false
                set({ overrides: { ...state.overrides, [id]: { ...state.overrides[id], catalogId } } })
                return true
            },
        }),
        {
            name: 'wishly-demo-wishes',
            partialize: ({ overrides, created, removedIds, lists }) => ({
                overrides,
                created,
                removedIds,
                lists,
            }),
        },
    ),
)

export function useWishes() {
    const overrides = useWishStore((state) => state.overrides)
    const created = useWishStore((state) => state.created)
    const removedIds = useWishStore((state) => state.removedIds)
    const lists = useWishStore((state) => state.lists)
    return useMemo(
        () =>
            resolveWishes(activeWishBases(demoWishes, created, removedIds), overrides).map((wish) => ({
                ...wish,
                wishlistId: lists.some((list) => list.id === wishlistIdOf(wish))
                    ? wishlistIdOf(wish)
                    : (preferredWishlist(lists)?.id ?? DEFAULT_WISHLIST_ID),
                image: wish.photo || wish.image || getCatalogObject(wish.catalogId)?.image || '',
            })),
        [overrides, created, removedIds, lists],
    )
}
