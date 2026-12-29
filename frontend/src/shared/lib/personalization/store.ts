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
    type Presentation,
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

let transitionFrame = 0

/** Apply effective tokens and artwork together, without touching either preference store. */
export function applyPresentation(presentation: Pick<Presentation, 'palette' | 'panels' | 'background'>) {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    const { palette, panels, background } = presentation
    if (root.dataset.theme === palette && root.dataset.panelDecoration === panels &&
        root.dataset.backgroundDecoration === background) return
    root.dataset.appearanceSwitching = 'true'
    root.dataset.theme = palette
    root.dataset.panelDecoration = panels
    root.dataset.backgroundDecoration = background
    // Keep transitions off through the first painted frame, even when switching rapidly.
    cancelAnimationFrame(transitionFrame)
    transitionFrame = requestAnimationFrame(() => {
        transitionFrame = requestAnimationFrame(() => {
            delete root.dataset.appearanceSwitching
        })
    })
}

export function applyAppDecorations(palette: Palette, appearance = current) {
    applyPresentation({ palette, ...resolveAppDecorations(appearance, palette) })
}

if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY || event.key === null) commit(read(), false)
    })
}
