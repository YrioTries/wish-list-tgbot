import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getCatalogObject } from '@/entities/catalog'
import { addCollectionItem, moveCollectionItem, tiers } from './collectionModel'
import type { Collection, Tier } from './collectionModel'
interface State {
    collections: Collection[]
    createCollection: (title: string, kind: Collection['kind']) => string | null
    rename: (id: string, title: string) => boolean
    remove: (id: string) => void
    addItem: (id: string, catalogId: string) => void
    removeItem: (id: string, catalogId: string) => void
    moveItem: (id: string, catalogId: string, direction: -1 | 1) => void
    setTier: (id: string, catalogId: string, tier: Tier) => void
}
export const useCollectionStore = create<State>()(
    persist(
        (set, get) => ({
            collections: [],
            createCollection: (title, kind) => {
                const cleaned = title.trim()
                if (!cleaned || cleaned.length > 80 || !['bundle', 'tierlist'].includes(kind)) return null
                const id = crypto.randomUUID()
                set((state) => ({
                    collections: [...state.collections, { id, title: cleaned, kind, items: [] }],
                }))
                return id
            },
            rename: (id, title) => {
                const cleaned = title.trim()
                if (!cleaned || cleaned.length > 80 || !get().collections.some((item) => item.id === id))
                    return false
                set((state) => ({
                    collections: state.collections.map((item) =>
                        item.id === id ? { ...item, title: cleaned } : item,
                    ),
                }))
                return true
            },
            remove: (id) =>
                set((state) => ({ collections: state.collections.filter((item) => item.id !== id) })),
            addItem: (id, catalogId) => {
                if (getCatalogObject(catalogId))
                    set((state) => ({
                        collections: state.collections.map((item) =>
                            item.id === id
                                ? { ...item, items: addCollectionItem(item.items, catalogId) }
                                : item,
                        ),
                    }))
            },
            removeItem: (id, catalogId) =>
                set((state) => ({
                    collections: state.collections.map((item) =>
                        item.id === id
                            ? { ...item, items: item.items.filter((entry) => entry.catalogId !== catalogId) }
                            : item,
                    ),
                })),
            moveItem: (id, catalogId, direction) =>
                set((state) => ({
                    collections: state.collections.map((item) =>
                        item.id === id
                            ? { ...item, items: moveCollectionItem(item.items, catalogId, direction) }
                            : item,
                    ),
                })),
            setTier: (id, catalogId, tier) => {
                if (tiers.includes(tier))
                    set((state) => ({
                        collections: state.collections.map((item) =>
                            item.id === id
                                ? {
                                      ...item,
                                      items: item.items.map((entry) =>
                                          entry.catalogId === catalogId ? { ...entry, tier } : entry,
                                      ),
                                  }
                                : item,
                        ),
                    }))
            },
        }),
        { name: 'wishly-demo-collections', partialize: (state) => ({ collections: state.collections }) },
    ),
)
