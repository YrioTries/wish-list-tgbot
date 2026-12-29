export type TopBarMode = 'collapsible' | 'compact' | 'hidden'

export type MiniScreen = {
    title: string
    mode: TopBarMode
    backTo?: string
    notifications: boolean
    settings: boolean
    replaceHeading: boolean
}

const topLevel: Record<string, { title: string; mode: TopBarMode; replaceHeading?: boolean }> = {
    '/': { title: 'Главная', mode: 'collapsible' },
    '/wishlists': { title: 'Вишлисты', mode: 'collapsible' },
    '/catalog': { title: 'Каталог', mode: 'collapsible', replaceHeading: true },
    '/events': { title: 'События', mode: 'collapsible', replaceHeading: true },
    '/profile': { title: 'Профиль', mode: 'compact' },
    '/saved': { title: 'Закладки', mode: 'collapsible', replaceHeading: true },
    '/gifts': { title: 'Подарки', mode: 'collapsible', replaceHeading: true },
    '/tests': { title: 'Тесты', mode: 'collapsible', replaceHeading: true },
    '/collections': { title: 'Подборки и тир-листы', mode: 'collapsible', replaceHeading: true },
    '/chats': { title: 'Круг общения', mode: 'collapsible', replaceHeading: true },
    '/search': { title: 'Поиск', mode: 'collapsible', replaceHeading: true },
}

export function resolveMiniScreen({
    pathname,
    list,
    wishListId,
    guest,
}: {
    pathname: string
    list?: { id: string; title: string }
    wishListId?: string
    guest: boolean
}): MiniScreen {
    const path = pathname.replace(/\/+$/, '') || '/'
    const mainList = list ? '/wishlists?list=' + encodeURIComponent(list.id) : '/wishlists'
    const defaults = {
        notifications: true,
        settings: true,
        replaceHeading: false,
    }
    if (/^\/wishlists\/wishes\/[^/]+$/.test(path)) {
        return {
            ...defaults,
            title: 'Желание',
            mode: 'hidden',
            backTo: wishListId ? '/wishlists?list=' + encodeURIComponent(wishListId) : '/wishlists',
            notifications: false,
        }
    }
    if (/^\/wishlists\/wishes\/[^/]+\/edit$/.test(path)) {
        return {
            ...defaults,
            title: 'Редактирование желания',
            mode: 'compact',
            backTo: path.slice(0, -5),
            notifications: false,
            replaceHeading: true,
        }
    }
    if (/^\/collections\/(new\/[^/]+|[^/]+\/edit)$/.test(path)) {
        return { ...defaults, title: path.endsWith('/edit') ? 'Редактирование' : path.endsWith('tierlist') ? 'Новый тир-лист' : 'Новая подборка', mode: 'compact', backTo: '/collections', notifications: false, settings: false, replaceHeading: true }
    }
    if (/^\/profile\/[^/]+$/i.test(path)) {
        return { ...defaults, title: 'Профиль', mode: 'compact', backTo: '/chats', notifications: false }
    }
    if (path === '/create') {
        return {
            ...defaults,
            title: 'Новое желание',
            mode: 'compact',
            backTo: mainList,
            notifications: false,
            settings: false,
            replaceHeading: true,
        }
    }
    if (path === '/settings') {
        return {
            ...defaults,
            title: 'Настройки',
            mode: 'compact',
            backTo: guest ? '/wishlists' : '/',
            settings: false,
            notifications: guest,
            replaceHeading: true,
        }
    }
    if (path === '/wishlists' && list) {
        return {
            ...defaults,
            title: list.title,
            mode: 'collapsible',
            backTo: '/wishlists',
        }
    }
    if (path === '/wishlists' && guest) {
        return { ...defaults, title: 'Вишлисты друга', mode: 'collapsible' }
    }
    return {
        ...defaults,
        ...(topLevel[path] ?? { title: 'Страница не найдена', mode: 'compact' }),
    }
}

// Hysteresis prevents jumping between heights when scrolling around the boundary.
export function isCompactAtScroll(scrollY: number, wasCompact: boolean) {
    return wasCompact ? scrollY > 24 : scrollY >= 56
}
