import { useSyncExternalStore } from 'react'

/** Same breakpoint as the mobile layout in CSS. No sidebar in any narrow viewport. */
const mobileQuery = '(max-width: 850px)'

function desktopSnapshot() {
    return typeof window !== 'undefined' && !window.matchMedia(mobileQuery).matches
}

function subscribe(listener: () => void) {
    const media = window.matchMedia(mobileQuery)
    media.addEventListener('change', listener)
    return () => media.removeEventListener('change', listener)
}

export function useDesktopViewport() {
    return useSyncExternalStore(subscribe, desktopSnapshot, () => false)
}
