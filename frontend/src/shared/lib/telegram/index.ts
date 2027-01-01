interface TelegramBackButton {
    isVisible?: boolean
    show: () => void
    hide: () => void
    onClick: (callback: () => void) => void
    offClick: (callback: () => void) => void
}
interface TelegramWebApp {
    initData: string
    platform?: string
    isVersionAtLeast?: (version: string) => boolean
    ready: () => void
    expand?: () => void
    setHeaderColor?: (color: string) => void
    setBackgroundColor?: (color: string) => void
    setBottomBarColor?: (color: string) => void
    enableClosingConfirmation?: () => void
    disableClosingConfirmation?: () => void
    BackButton?: TelegramBackButton
}

export function getTelegramWebApp(): TelegramWebApp | undefined {
    if (typeof window === 'undefined') return undefined
    return (window as Window & { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp
}

let nativeLaunch = false
let hostPromise: Promise<TelegramWebApp | undefined> | undefined

function launchParams() {
    const hash = new URLSearchParams(window.location.hash.slice(1))
    const search = new URLSearchParams(window.location.search)
    return ['tgWebAppData', 'tgWebAppVersion', 'tgWebAppPlatform'].some(
        (key) => hash.has(key) || search.has(key),
    )
}

// Preview is only a presentation switch. Neither this switch nor host detection authenticates an account.
export function initializeMiniAppMode() {
    const host = getTelegramWebApp()
    nativeLaunch = Boolean(
        host?.initData || (host?.platform && host.platform !== 'unknown') || launchParams(),
    )
    const preview = new URLSearchParams(window.location.search).get('miniapp')
    let previewMode = preview === '1'
    try {
        if (nativeLaunch) sessionStorage.setItem('wishly-telegram-host', '1')
        nativeLaunch = nativeLaunch || sessionStorage.getItem('wishly-telegram-host') === '1'
        if (preview === '1' || preview === '0') sessionStorage.setItem('wishly-mini-preview', preview)
        previewMode = sessionStorage.getItem('wishly-mini-preview') === '1'
    } catch {
        // The current launch remains usable without session storage.
    }
    if (nativeLaunch || previewMode) document.documentElement.dataset.miniApp = 'true'
    else delete document.documentElement.dataset.miniApp
}

export function isMiniAppMode() {
    return document.documentElement.dataset.miniApp === 'true'
}

export function isTelegramLaunch() {
    return nativeLaunch
}

export function connectTelegram(): Promise<TelegramWebApp | undefined> {
    if (!nativeLaunch) return Promise.resolve(undefined)
    if (!hostPromise) {
        hostPromise = new Promise((resolve) => {
            const app = getTelegramWebApp()
            if (app) {
                resolve(app)
                return
            }
            // Only a Telegram launch needs the official SDK; ordinary browser use remains offline-capable.
            const script = document.createElement('script')
            script.src = 'https://telegram.org/js/telegram-web-app.js?65'
            script.async = true
            const timeout = window.setTimeout(() => {
                script.remove()
                resolve(undefined)
            }, 10000)
            script.onload = () => {
                window.clearTimeout(timeout)
                resolve(getTelegramWebApp())
            }
            script.onerror = () => {
                window.clearTimeout(timeout)
                resolve(undefined)
            }
            document.head.append(script)
        })
    }
    return hostPromise.then((host) => {
        if (!host) hostPromise = undefined
        return host
    })
}

export async function notifyTelegramReady() {
    const app = await connectTelegram()
    try {
        app?.ready()
        app?.expand?.()
    } catch {
        // The browser UI remains usable.
    }
}

export async function syncTelegramColors() {
    const app = await connectTelegram()
    if (!app) return
    const colors = getComputedStyle(document.documentElement)
    const background = colors.getPropertyValue('--color-bg').trim()
    const navigation = colors.getPropertyValue('--color-navigation').trim()
    // Older clients may reject custom colors or lack some methods.
    for (const apply of [
        () => app.setHeaderColor?.(background),
        () => app.setBackgroundColor?.(background),
        () => app.setBottomBarColor?.(navigation),
    ]) {
        try {
            apply()
        } catch {
            // Keep the theme active inside the app.
        }
    }
}

export function bindTelegramBack(callback?: () => void, onVisibleChange?: (visible: boolean) => void) {
    let cancelled = false
    let button: TelegramBackButton | undefined
    let registered = false
    void connectTelegram().then((app) => {
        if (cancelled) return
        if (!app?.BackButton || app.isVersionAtLeast?.('6.1') === false) {
            onVisibleChange?.(false)
            return
        }
        try {
            button = app.BackButton
            if (callback) {
                button.onClick(callback)
                registered = true
                button.show()
                onVisibleChange?.(button.isVisible !== false)
            } else {
                button.hide()
                onVisibleChange?.(false)
            }
        } catch {
            // In-app navigation is still available if the native button cannot be shown.
            onVisibleChange?.(false)
        }
    })
    return () => {
        cancelled = true
        if (!button || !callback || !registered) return
        try {
            button.offClick(callback)
            button.hide()
        } catch {
            // The host may not implement BackButton.
        }
    }
}


// Telegram can close the WebView without a browser navigation event.
export function bindTelegramClosingConfirmation() {
    let cancelled = false
    let enabledHost: TelegramWebApp | undefined
    void connectTelegram().then((app) => {
        if (cancelled || !app?.enableClosingConfirmation || !app.disableClosingConfirmation) return
        try {
            app.enableClosingConfirmation()
            enabledHost = app
        } catch {
            // Hosts lacking closing confirmation still use the in-app navigation guard.
        }
    })
    return () => {
        cancelled = true
        try {
            enabledHost?.disableClosingConfirmation?.()
        } catch {
            // Older clients may not implement closing confirmation.
        }
    }
}
