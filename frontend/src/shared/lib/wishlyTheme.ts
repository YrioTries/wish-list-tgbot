import { useSyncExternalStore } from 'react'

import { PALETTES, normalizePalette, type Palette } from './theme/palette'

export const WISHLY_THEMES = PALETTES
export type WishlyTheme = Palette

const STORAGE_KEY = 'wishly-theme'
const listeners = new Set<() => void>()

function readStoredTheme(): WishlyTheme {
    try {
        return normalizePalette(localStorage.getItem(STORAGE_KEY))
    } catch {
        return 'twilight'
    }
}

let currentTheme: WishlyTheme = readStoredTheme()

function applyTheme(theme: WishlyTheme) {
    const changed = currentTheme !== theme
    currentTheme = theme
    document.documentElement.dataset.theme = theme
    if (changed) listeners.forEach((listener) => listener())
}

export function initializeTheme() {
    applyTheme(readStoredTheme())
}

export function setWishlyTheme(theme: WishlyTheme) {
    applyTheme(theme)
    try {
        localStorage.setItem(STORAGE_KEY, theme)
    } catch {
        // The current selection still applies if persistent storage is unavailable.
    }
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
        if (event.key === STORAGE_KEY || event.key === null) applyTheme(readStoredTheme())
    })
}

export function useWishlyTheme() {
    return useSyncExternalStore(subscribe, getWishlyTheme, getWishlyTheme)
}
