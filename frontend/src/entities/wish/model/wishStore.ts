import { recordAction } from "@/entities/activity-history/model/historyStore"
import { useMemo } from 'react'
import { create } from 'zustand'
import { ApiError } from '@/shared/api/client'
import { createJSONStorage, persist } from 'zustand/middleware'
import { executeOwnerCommand, fetchOwnerWishlists, type OwnerCommand, type OwnerResult, type OwnerSnapshot } from './ownerWishlistApi'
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
    connected: boolean
    syncBusy: boolean
    syncError: string
    syncAuthLost: boolean

    addWish: (draft: WishDraft, listId?: string, catalogId?: string) => string | null | Promise<string | null>
    updateWish: (
        id: string,
        draft: WishDraft,
        placement?: { listId: string; catalogId: string | null },
    ) => boolean | Promise<boolean>
    removeWish: (id: string) => boolean | Promise<boolean>
    toggleStatus: (id: string) => void | Promise<boolean>
    toggleFavorite: (id: string) => void | Promise<boolean>
    addList: (draft: Omit<Wishlist, 'id'>) => string | null | Promise<string | null>
    updateList: (id: string, draft: Omit<Wishlist, 'id'>) => boolean | Promise<boolean>
    removeList: (id: string) => boolean | Promise<boolean>
    moveWish: (id: string, listId: string) => boolean | Promise<boolean>
    linkCatalog: (id: string, catalogId: string | null) => boolean | Promise<boolean>
}

const bases = (state: WishData & { connected?: boolean }) => activeWishBases(state.connected ? [] : demoWishes, state.created, state.removedIds)
export const records = (state: WishData & { connected?: boolean }) => resolveWishes(bases(state), state.overrides)
const listExists = (state: WishData, id: string) => state.lists.some((list) => list.id === id)

// Never overwrite the old demo storage with authenticated data.
let connectedMode = false
let owner: string | null = null
let inFlight: AbortController | null = null
let epoch = 0

export const useWishStore = create<WishState>()(
    persist(
        (set, get) => ({
            connected: false,
            syncBusy: false,
            syncError: "",
            syncAuthLost: false,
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
                if (get().connected) return remote({ operation: 'addWish', listId, wish: { ...result.value, catalogId: catalogId ?? null }, requestId: id }).then(r => r?.id ?? null)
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
                if (state.connected) {
                    const existing = records(state).find(w => w.id === id)!
                    return remote({ operation: 'updateWish', id, listId: placement?.listId ?? existing.wishlistId, wish: { ...result.value, catalogId: placement ? placement.catalogId : existing.catalogId ?? null } }).then(Boolean)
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
                if (state.connected) return remote({ operation: 'removeWish', id }).then(Boolean)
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
                if (get().connected) return before ? remote({ operation: 'setStatus', id, flag: before.status === 'wanted' }).then(Boolean) : Promise.resolve(false)
                set((state) => ({
                    overrides: toggleWishOverride(bases(state), state.overrides, id, 'status'),
                }))
                if(before?.status==='wanted' && records(get()).find(w=>w.id===id)?.status==='purchased')
                    recordAction({kind:"received",objectId:before.catalogId??id,objectType:before.catalogId?"catalog":"wish",title:before.title,scope:"private",contextId:wishlistIdOf(before),metadata:{wishId:id}})
            },
            toggleFavorite: (id) => {
                if (get().connected) {
                    const wish = records(get()).find(w => w.id === id)
                    return wish ? remote({ operation: 'setFavorite', id, flag: !wish.favorite }).then(Boolean) : Promise.resolve(false)
                }
                set((state) => ({ overrides: toggleWishOverride(bases(state), state.overrides, id, 'favorite') }))
            },
            addList: (draft) => {
                if (
                    !validListTitle(draft.title, get().lists) ||
                    !validListSettings(draft.visibility, draft.mode)
                )
                    return null
                const id = crypto.randomUUID()
                if (get().connected) return remote({ operation: 'addList', list: draft, requestId: id }).then(r => r?.id ?? null)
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
                if (state.connected) return remote({ operation: 'updateList', id, list: draft }).then(Boolean)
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
                if (state.connected) return remote({ operation: 'removeList', id, listId: destination.id }).then(Boolean)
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
                if (state.connected) return remote({ operation: 'moveWish', id, listId }).then(Boolean)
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
                if (state.connected) return remote({ operation: 'linkCatalog', id, catalogId }).then(Boolean)
                set({ overrides: { ...state.overrides, [id]: { ...state.overrides[id], catalogId } } })
                return true
            },
        }),
        {
            name: 'wishly-demo-wishes',
            storage: createJSONStorage(() => ({
                getItem: name => connectedMode ? null : localStorage.getItem(name),
                setItem: (name, value) => { if (!connectedMode) localStorage.setItem(name, value) },
                removeItem: name => { if (!connectedMode) localStorage.removeItem(name) },
            })),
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
    const connected = useWishStore((state) => state.connected)
    const overrides = useWishStore((state) => state.overrides)
    const created = useWishStore((state) => state.created)
    const removedIds = useWishStore((state) => state.removedIds)
    const lists = useWishStore((state) => state.lists)
    return useMemo(
        () =>
            resolveWishes(activeWishBases(connected ? [] : demoWishes, created, removedIds), overrides).map((wish) => ({
                ...wish,
                wishlistId: lists.some((list) => list.id === wishlistIdOf(wish))
                    ? wishlistIdOf(wish)
                    : (preferredWishlist(lists)?.id ?? DEFAULT_WISHLIST_ID),
                image: wish.photo || wish.image || getCatalogObject(wish.catalogId)?.image || '',
            })),
        [connected, overrides, created, removedIds, lists],
    )
}

function publish(snapshot: OwnerSnapshot) {
    useWishStore.setState({ lists: snapshot.lists, created: snapshot.wishes, overrides: {}, removedIds: [] })
}

export function suspendOwnerWishlists() {
    connectedMode = true
    owner = null
    epoch++
    inFlight?.abort()
    inFlight = null
    useWishStore.setState({ connected: true, syncBusy: false, syncError: '', syncAuthLost: false, lists: [], created: [], overrides: {}, removedIds: [] })
}

export async function activateOwnerWishlists(accountId: string) {
    suspendOwnerWishlists()
    owner = accountId
    await refreshOwnerWishlists(true)
}

function start() {
    if (!owner || inFlight) return null
    const operation = new AbortController()
    inFlight = operation
    const account = owner
    const version = epoch
    useWishStore.setState({ syncBusy: true, syncError: '' })
    const current = () => epoch === version && owner === account && inFlight === operation && !operation.signal.aborted
    return { account, operation, current, finish: () => {
        if (inFlight === operation) {
            inFlight = null
            useWishStore.setState({ syncBusy: false })
        }
    }}
}

export async function refreshOwnerWishlists(initialize = false): Promise<void> {
    const task = start()
    if (!task) return
    const timeout = setTimeout(() => task.operation.abort(), 20000)
    try {
        let snapshot = await fetchOwnerWishlists(task.account, task.operation.signal)
        if (initialize && !snapshot.lists.length && task.current()) {
            snapshot = (await executeOwnerCommand(task.account, {operation: 'ensureDefault'}, task.operation.signal)).snapshot
        }
        if (task.current()) publish(snapshot)
    } catch (failure) {
        if (inFlight === task.operation) {
            if (failure instanceof ApiError && failure.status === 401) loseOwnerSession()
            else useWishStore.setState({ syncError: 'Не удалось загрузить вишлисты. Повторите синхронизацию.' })
        }
    } finally { clearTimeout(timeout); task.finish() }
}

async function remote(command: OwnerCommand): Promise<OwnerResult | null> {
    if (useWishStore.getState().syncError) return null
    const task = start()
    if (!task) return null
    const timeout = setTimeout(() => task.operation.abort(), 20000)
    try {
        const result = await executeOwnerCommand(task.account, command, task.operation.signal)
        if (!task.current()) return null
        publish(result.snapshot)
        return result
    } catch (failure) {
        // A timeout may happen after a commit. Never replay a mutation blindly.
        if (inFlight === task.operation) {
            if (failure instanceof ApiError && failure.status === 401) loseOwnerSession()
            else useWishStore.setState({ syncError: 'Сохранение не подтверждено. Повторите синхронизацию перед новой попыткой.' })
        }
        return null
    } finally { clearTimeout(timeout); task.finish() }
}

function loseOwnerSession() {
    suspendOwnerWishlists()
    useWishStore.setState({ syncAuthLost: true, syncError: 'Аккаунт изменился или сессия истекла. Откройте Wishly заново.' })
}
