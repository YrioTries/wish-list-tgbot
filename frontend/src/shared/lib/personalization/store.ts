import { useSyncExternalStore } from 'react'
import type { Palette } from '../theme/palette'
import {
    type Appearance,
    type CosmeticSlot,
    type Entitlement,
    emptyAppearance,
    normalizeAppearance,
    equip,
    equipWishlistCard,
    resolveAppDecorations,
} from './model'

const STORAGE_KEY = 'wishly-personalization-v1'
const listeners = new Set<() => void>()

function read(): Appearance {
    try {
        return normalizeAppearance(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'))
    } catch {
        return emptyAppearance()
    }
}

let current = read()
function commit(next: Appearance, persist = true) {
    current = next
    if (persist) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        } catch {
            // In-memory selection is still functional when storage is disabled.
        }
    }
    for (const listener of listeners) listener()
}
function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}
export function getPersonalization() {
    return current
}
export function usePersonalization() {
    return useSyncExternalStore(subscribe, getPersonalization, getPersonalization)
}

export function selectCosmetic(slot: CosmeticSlot, id: string | null): boolean {
    const next = equip(current, slot, id)
    if (!next) return false
    commit(next)
    return true
}

export function selectWishlistCard(wishlistId: string, id: string | null): boolean {
    const next = equipWishlistCard(current, wishlistId, id)
    if (!next) return false
    commit(next)
    return true
}

/** Future authenticated backend adapter, not a local buy/unlock command.
 * The server must determine ownership, purchases and rewards. The browser cache is not proof.
 */
export function syncCosmeticInventory(entitlements: readonly Entitlement[]) {
    commit(normalizeAppearance({ ...current, inventory: entitlements }))
}

export function applyAppDecorations(palette: Palette, appearance = current) {
    if (typeof document === 'undefined') return
    const { panels, background } = resolveAppDecorations(appearance, palette)
    document.documentElement.dataset.panelDecoration = panels
    document.documentElement.dataset.backgroundDecoration = background
}

if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY || event.key === null) commit(read(), false)
    })
}
