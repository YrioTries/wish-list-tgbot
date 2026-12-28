import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { reserveGift, cancelGift } from './giftModel'
import type { GiftReservation } from './giftModel'
export const demoFriendGifts = [
    { id: 'gift-alisa-book', owner: 'Алиса', catalogId: 'cat-romance' },
    { id: 'gift-alisa-art', owner: 'Алиса', catalogId: 'cat-ruins' },
    { id: 'gift-mark-chess', owner: 'Марк', catalogId: 'cat-chess' },
]
interface State {
    reservations: readonly GiftReservation[]
    reserve: (id: string, anonymous: boolean) => void
    cancel: (id: string) => void
}
export const useGiftStore = create<State>()(
    persist(
        (set) => ({
            reservations: [],
            reserve: (id, anonymous) => {
                if (demoFriendGifts.some((item) => item.id === id))
                    set((state) => ({
                        reservations: reserveGift(
                            state.reservations,
                            id,
                            anonymous,
                            new Date().toISOString(),
                        ),
                    }))
            },
            cancel: (id) => set((state) => ({ reservations: cancelGift(state.reservations, id) })),
        }),
        { name: 'wishly-demo-gifts', partialize: (state) => ({ reservations: state.reservations }) },
    ),
)
