import type { ProfileVisibility } from "@/shared/lib/privacy/profileVisibility"
import { recordAction } from "@/entities/activity-history/model/historyStore"
import { records } from "@/entities/wish/model/wishStore"
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useWishStore, useWishes } from '@/entities/wish'
import type { Wish } from '@/entities/wish'
type Booking = { user: string; anonymous: boolean }
export type WishComment = { id: string; author: 'owner' | 'guest'; text: string }
type Social = {
    guest: boolean
    bookings: Record<string, Booking>
    wishComments: Record<string, WishComment[]>
    addWishComment: (wishId: string, text: string) => boolean
    copies: Wish[]
    guestSaved: string[]
    saved: string[]
    notices: string[]
    franchises: string[]
    franchiseVisibility: Record<string, ProfileVisibility>
    avatar: string
    wallpaper: string
    patch: (value: Partial<Omit<Social, 'patch' | 'finish' | 'book' | 'addWishComment'>>) => void
    book: (wish: Wish, anonymous: boolean) => void
    finish: (wish: Wish, remove: boolean) => Promise<boolean>
}
export const useSocial = create<Social>()(
    persist(
        (set, get) => ({
            guest: false,
            bookings: {
                'demo-2': { user: 'Марк', anonymous: false },
                'demo-3': { user: 'Ирина', anonymous: true },
            },
            wishComments: {},
            addWishComment: (wishId, text) => {
                const clean = text.trim()
                if (!clean || clean.length > 1000) return false
                const { guest } = get()
                set((state) => ({
                    wishComments: {
                        ...state.wishComments,
                        [wishId]: [
                            ...(state.wishComments[wishId] ?? []),
                            { id: crypto.randomUUID(), author: guest ? 'guest' : 'owner', text: clean },
                        ],
                    },
                }))
                return true
            },
            copies: [],
            guestSaved: [],
            saved: [],
            notices: [],
            franchises: [],
            franchiseVisibility: {},
            avatar: '',
            wallpaper: 'ruins',
            patch: (value) => {
                const before=get()
                set(value)
                if(!before.guest && !get().guest && value.saved) {
                    const state=useWishStore.getState()
                    if (state.connected) return
                    for(const id of value.saved.filter(id=>!before.saved.includes(id))){
                        const wish=records(state).find(w=>w.id===id)
                        if(wish)recordAction({kind:"bookmark",objectId:wish.catalogId??id,objectType:wish.catalogId?"catalog":"wish",title:wish.title,scope:"private",contextId:wish.wishlistId,metadata:{wishId:id}})
                    }
                }
            },
            book: (wish, anonymous) => {
                const { guest, bookings } = get()
                if (!guest || wish.status !== 'wanted') return
                const next = { ...bookings }
                if (next[wish.id]?.user === 'Вы') delete next[wish.id]
                else if (!next[wish.id]) next[wish.id] = { user: 'Вы', anonymous }
                set({ bookings: next })
            },
            finish: async (wish, remove) => {
                if (get().guest) return false
                const store = useWishStore.getState()
                if (remove) {
                    if (!await store.removeWish(wish.id)) return false
                } else if (await store.toggleStatus(wish.id) === false) return false
                if (store.connected) return true
                const { bookings, notices, wishComments } = get()
                const next = { ...bookings }
                const mine = next[wish.id]?.user === 'Вы'
                delete next[wish.id]
                const nextComments = { ...wishComments }
                if (remove) delete nextComments[wish.id]
                set({
                    wishComments: nextComments,
                    bookings: next,
                    notices: mine
                        ? [
                              '«' +
                                  wish.title +
                                  '» ' +
                                  (remove
                                      ? 'удалено. Бронь отменена.'
                                      : 'отмечено как полученное. Бронь завершена.'),
                              ...notices,
                          ]
                        : notices,
                })
                return true
            },
        }),
        { name: 'wishly-social-v21' },
    ),
)
export function useVisible() {
    const guest = useSocial((s) => s.guest)
    const all = useWishes()
    const lists = useWishStore((s) => s.lists).filter((l) => !guest || l.visibility === 'public' || l.visibility === 'friends')
    return {
        guest,
        lists,
        wishes: all.filter(
            (w) => lists.some((l) => l.id === w.wishlistId) && (!guest || w.status === 'wanted'),
        ),
    }
}
export async function readPhoto(file: File) {
    const image = await createImageBitmap(file)
    const canvas = document.createElement('canvas'),
        scale = Math.min(1, 800 / Math.max(image.width, image.height))
    canvas.width = Math.max(1, image.width * scale)
    canvas.height = Math.max(1, image.height * scale)
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    image.close()
    return canvas.toDataURL('image/webp', 0.8)
}
