import { useSyncExternalStore } from 'react'

import { PALETTES, normalizePalette, type Palette } from './theme/palette'

export const WISHLY_THEMES = PALETTES
export type WishlyTheme = Palette

const STORAGE_KEY = 'wishly-theme'
const GUEST_STORAGE_KEY = 'wishly-demo-guest-theme'
const listeners = new Set<() => void>()

function readStoredTheme(key = STORAGE_KEY): WishlyTheme {
    try {
        return normalizePalette(localStorage.getItem(key))
    } catch {
        return 'twilight'
    }
}

let currentTheme: WishlyTheme = readStoredTheme()
let guestTheme: WishlyTheme = readStoredTheme(GUEST_STORAGE_KEY)

function updateOwnerTheme(theme: WishlyTheme) {
    const changed = currentTheme !== theme
    currentTheme = theme
    if (changed) listeners.forEach((listener) => listener())
}

function updateGuestTheme(theme: WishlyTheme) {
    const changed = guestTheme !== theme
    guestTheme = theme
    if (changed) listeners.forEach((listener) => listener())
}

export function initializeTheme() {
    updateOwnerTheme(readStoredTheme())
    updateGuestTheme(readStoredTheme(GUEST_STORAGE_KEY))
}

export function setWishlyTheme(theme: WishlyTheme) {
    updateOwnerTheme(theme)
    try {
        localStorage.setItem(STORAGE_KEY, theme)
    } catch {
        // The current selection still applies if persistent storage is unavailable.
    }
}

/** Local friend preview has independent preferences, not another authenticated account. */
export function setDemoGuestTheme(theme: WishlyTheme) {
    updateGuestTheme(theme)
    try {
        localStorage.setItem(GUEST_STORAGE_KEY, theme)
    } catch {
        // Keep the preview preference in memory.
    }
}

export function getDemoGuestTheme() {
    return guestTheme
}

function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

export function getWishlyTheme() {
    return currentTheme
}

if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY || event.key === null) updateOwnerTheme(readStoredTheme())
        if (event.key === GUEST_STORAGE_KEY || event.key === null) updateGuestTheme(readStoredTheme(GUEST_STORAGE_KEY))
    })
}

export function useWishlyTheme() {
    return useSyncExternalStore(subscribe, getWishlyTheme, getWishlyTheme)
}


export function useDemoGuestTheme() {
    return useSyncExternalStore(subscribe, getDemoGuestTheme, getDemoGuestTheme)
}
