import { requestJson } from '@/shared/api/client'
import { isId, parseOwnerSnapshot, type OwnerSnapshot, type OwnerCommand, type OwnerResult } from './ownerWishlistModel'
export type { OwnerSnapshot, OwnerCommand, OwnerResult } from './ownerWishlistModel'

function path(owner: string, command = false) {
    if (!isId(owner)) throw new Error('Invalid account')
    // Extra account binding protects against a session changed in another tab;
    // server still derives the actor solely from the authenticated principal.
    return '/api/me/wishlists' + (command ? '/commands' : '') + '?account=' + encodeURIComponent(owner)
}

export async function fetchOwnerWishlists(owner: string, signal?: AbortSignal): Promise<OwnerSnapshot> {
    return parseOwnerSnapshot(await requestJson<unknown>(path(owner), { signal }))
}

export async function executeOwnerCommand(owner: string, command: OwnerCommand, signal?: AbortSignal): Promise<OwnerResult> {
    const value = await requestJson<unknown>(path(owner, true), { method: 'POST', body: command, signal }) as Partial<OwnerResult> | null
    if (!value || (value.id != null && !isId(value.id))) throw new Error('Invalid result')
    return { snapshot: parseOwnerSnapshot(value.snapshot), id: value.id ?? null }
}
