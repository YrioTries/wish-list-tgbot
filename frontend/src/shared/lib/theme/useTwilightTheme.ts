import { useSyncExternalStore } from 'react'

function getSnapshot() {
    // ThemeProvider already sets data-theme. Do not introduce a second theme state.
    if (typeof document === 'undefined') return false
    const themeRoot = document.documentElement.hasAttribute('data-theme')
        ? document.documentElement
        : document.querySelector('[data-theme]')
    return themeRoot?.getAttribute('data-theme') === 'twilight'
}

function subscribe(onChange: () => void) {
    const observer = new MutationObserver(onChange)
    observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
        childList: true,
        subtree: true,
    })
    return () => observer.disconnect()
}

export function useTwilightTheme() {
    return useSyncExternalStore(subscribe, getSnapshot, () => false)
}
