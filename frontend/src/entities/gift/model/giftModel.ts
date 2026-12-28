export interface GiftReservation {
    giftId: string
    anonymous: boolean
    reservedAt: string
}
export function reserveGift(
    reservations: readonly GiftReservation[],
    giftId: string,
    anonymous: boolean,
    at: string,
) {
    if (reservations.some((item) => item.giftId === giftId)) return reservations
    return [...reservations, { giftId, anonymous, reservedAt: at }]
}
export function cancelGift(reservations: readonly GiftReservation[], giftId: string) {
    return reservations.filter((item) => item.giftId !== giftId)
}
