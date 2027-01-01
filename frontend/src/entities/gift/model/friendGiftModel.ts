export interface FriendGift {
  id: string;
  author: string;
  createdAt: string;
  title: string;
  image?: string;
  price?: number;
  status: "wanted" | "purchased" | "deleted";
  visibility: "friends" | "public" | "link" | "private";
  booking: "available" | "mine" | "taken";
}
export interface FriendGiftSnapshot {
  wishes: FriendGift[];
  reservations: FriendGift[];
}
/** Only the server can decide which friendships and wishes this viewer can access. */
export interface FriendGiftSource {
  load: (signal?: AbortSignal) => Promise<FriendGiftSnapshot>;
  reserveAnonymous: (wishId: string) => Promise<void>;
  cancelReservation: (wishId: string) => Promise<void>;
}
let source: FriendGiftSource | undefined;
export function configureFriendGiftSource(next: FriendGiftSource | undefined) {
  source = next;
}
export function getFriendGiftSource() {
  return source;
}
export function visibleFriendGifts(items: readonly FriendGift[]) {
  return items
    .filter(
      (g) =>
        g.status === "wanted" &&
        (g.visibility === "friends" || g.visibility === "public") &&
        Number.isFinite(Date.parse(g.createdAt)),
    )
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
