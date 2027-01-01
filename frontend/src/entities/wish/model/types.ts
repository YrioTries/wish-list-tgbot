export type WishStatus = 'wanted' | 'purchased'
export type WishPriority = 'low' | 'normal' | 'high'

export interface WishDraft {
    price?: number | null
    photo?: string
    title: string
    category: string
    url: string
    customImageUrl: string
    note: string
    priority: WishPriority
}

export interface Wish {
    id: string
    price?: number | null
    photo?: string
    title: string
    category: string
    image: string
    createdAt: string
    status: WishStatus
    favorite: boolean
    url?: string
    customImageUrl?: string
    note?: string
    priority?: WishPriority
    wishlistId?: string
    catalogId?: string | null
}

export type WishFilter = 'all' | WishStatus | 'favorites'
export type WishSort = 'newest' | 'oldest' | 'title' | 'favorite'
export type WishView = 'grid' | 'list'

export type WishOverride = Partial<Pick<Wish, 'status' | 'favorite' | 'wishlistId' | 'catalogId'> & WishDraft>
export type WishOverrides = Record<string, WishOverride>

export type WishlistVisibility = 'private' | 'friends' | 'link' | 'public'
export interface Wishlist {
    id: string
    title: string
    visibility: WishlistVisibility
    mode: 'personal' | 'shared'
}
