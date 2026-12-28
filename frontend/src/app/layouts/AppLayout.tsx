import { NavLink, Outlet, Link, useLocation, useNavigate, Navigate } from 'react-router-dom'
import {
    Star,
    House,
    Menu,
    LayoutGrid,
    CalendarDays,
    Bookmark,
    Settings,
    User,
    Gift,
    MessagesSquare,
    BookOpen,
    Trophy,
    Bell,
    Search,
    Plus,
} from 'lucide-react'
import { useState, useEffect, useCallback, useLayoutEffect } from 'react'
import { useSocial, useVisible } from '@/features/social/store'
import { wishlistIdOf } from '@/entities/wish'
import './AppLayout.css'
import { FilledNavIcon } from './FilledNavIcon'
import { TopAppBar } from './TopAppBar'
import { resolveMiniScreen } from './topAppBarModel'
import { isMiniAppMode, syncTelegramColors, bindTelegramBack } from '@/shared/lib/telegram'
import { useDesktopViewport } from '@/shared/lib/responsive/useDesktopViewport'
import { SearchBar } from '@/shared/ui/search-bar/SearchBar'
import { hasLayoutSearch, searchDestination } from '@/shared/lib/search/searchModel'
import { useWishlyTheme, initializeTheme, getWishlyTheme } from '@/shared/lib/wishlyTheme'
import {
    applyAppDecorations,
    usePersonalization,
    resolveProfileWallpaper,
} from '@/shared/lib/personalization'
const routes = [
    ['/', 'Главная', House],
    ['/wishlists', 'Вишлисты', Star],
    ['/catalog', 'Каталог', LayoutGrid],
    ['/events', 'События', CalendarDays],
    ['/profile', 'Профиль', User],
    ['/saved', 'Закладки', Bookmark],
    ['/gifts', 'Подарки', Gift],
    ['/tests', 'Тесты', Trophy],
    ['/collections', 'Подборки', BookOpen],
    ['/chats', 'Чаты', MessagesSquare],
    ['/settings', 'Настройки', Settings],
] as const
initializeTheme()
applyAppDecorations(getWishlyTheme())
export function AppLayout() {
    const { pathname, search, hash } = useLocation()
    const navigate = useNavigate()
    const miniApp = isMiniAppMode()
    const desktop = useDesktopViewport()
    const theme = useWishlyTheme()
    const appearance = usePersonalization()
    useLayoutEffect(() => applyAppDecorations(theme, appearance), [theme, appearance])
    const currentList = new URLSearchParams(search).get('list')
    const { guest, patch, notices, wallpaper } = useSocial()
    const { lists, wishes } = useVisible()
    const wish = wishes.find((item) => pathname.replace(/\/$/, '') === '/wishlists/wishes/' + item.id)
    const screen = resolveMiniScreen({
        pathname,
        list: lists.find((item) => item.id === currentList),
        wishListId: wish ? wishlistIdOf(wish) : undefined,
        guest,
    })
    const detailPage = screen.mode === 'hidden'
    const [nativeBack, setNativeBack] = useState(false)
    const goBack = useCallback(() => {
        if (window.history.state?.idx > 0) navigate(-1)
        else navigate(screen.backTo ?? (guest ? '/wishlists' : '/'), { replace: true })
    }, [navigate, screen.backTo, guest])
    useEffect(() => {
        if (miniApp) void syncTelegramColors()
    }, [miniApp, theme])
    useEffect(() => {
        setNativeBack(false)
        if (!miniApp) return
        return bindTelegramBack(screen.backTo ? goBack : undefined, setNativeBack)
    }, [miniApp, pathname, currentList, screen.backTo, goBack])
    const profilePage = /^\/profile\/?$/i.test(pathname)
    const layoutSearch = hasLayoutSearch(pathname, desktop, guest)
    const searchPage = /^\/search\/?$/.test(pathname)
    const dedicatedSearch = searchPage || /^\/catalog\/?$/.test(pathname)
    const [desktopOpen, setDesktopOpen] = useState(() => {
        try {
            return localStorage.getItem('sidebar') !== 'off'
        } catch {
            return true
        }
    })
    const open = desktop && desktopOpen
    const [bell, show] = useState(false)
    useEffect(() => {
        window.scrollTo(0, 0)
        show(false)
        if (!hash) return
        const frame = requestAnimationFrame(() => {
            const target = document.getElementById(hash.slice(1))
            target?.scrollIntoView({ block: 'start' })
        })
        return () => cancelAnimationFrame(frame)
    }, [pathname, currentList, guest, hash])
    const toggle = () => {
        if (!desktop) return
        const next = !desktopOpen
        setDesktopOpen(next)
        try {
            localStorage.setItem('sidebar', next ? 'on' : 'off')
        } catch {
            // The desktop menu is still usable without persistent storage.
        }
    }
    const links = routes.filter(
        ([path]) => !guest || ['/wishlists', '/settings', '/saved', '/profile'].includes(path),
    )
    const miniLinks = [
        ['/', 'Главная', House],
        ['/search', 'Поиск', Search],
        [
            currentList && pathname === '/wishlists'
                ? '/create?list=' + encodeURIComponent(currentList)
                : '/create',
            'Добавить',
            Plus,
        ],
        ['/chats', 'Чаты', MessagesSquare],
        ['/profile', 'Профиль', User],
    ] as const
    const dockLinks = miniApp && !guest ? miniLinks : links.slice(0, 5)
    const allowed =
        !guest ||
        ['/wishlists', '/profile', '/settings', '/saved'].includes(pathname) ||
        /^\/wishlists\/wishes\/[^/]+$/.test(pathname)
    return (
        <div
            className={[
                'shell',
                open && 'opened',
                profilePage && 'profileShell',
                miniApp && 'miniApp',
                detailPage && 'wishDetailShell',
            ]
                .filter(Boolean)
                .join(' ')}
            data-profile-palette={profilePage ? resolveProfileWallpaper(appearance, wallpaper) : undefined}
            data-native-back={miniApp && nativeBack ? 'true' : undefined}
            data-mini-replace-heading={miniApp && screen.replaceHeading ? 'true' : undefined}
        >
            {desktop && (
                <button
                    type="button"
                    className="menuToggle"
                    aria-label={open ? 'Скрыть меню' : 'Открыть меню'}
                    aria-expanded={open}
                    aria-controls={open ? 'wishly-sidebar' : undefined}
                    onClick={toggle}
                >
                    <Menu size={24} strokeWidth={1.8} />
                </button>
            )}
            {open && (
                <aside id="wishly-sidebar">
                    <div className="brand">
                        Wishly <span>✦</span>
                    </div>
                    {links.map(([path, label, Icon]) => (
                        <NavLink key={path} to={path}>
                            {({ isActive }) => (
                                <>
                                    {isActive ? (
                                        <FilledNavIcon path={path} />
                                    ) : (
                                        <Icon size={21} aria-hidden="true" />
                                    )}
                                    {label}
                                </>
                            )}
                        </NavLink>
                    ))}
                </aside>
            )}
            <main className={profilePage ? 'fullProfileMain' : undefined}>
                <header className={'top' + (!guest && (layoutSearch || dedicatedSearch) ? ' searchHeader' : '')}>
                    {!desktop && !miniApp && !guest && searchPage ? (
                        <span className="mobileBrand" aria-hidden="true">{screen.title}</span>
                    ) : (
                        <Link className="mobileBrand" to="/wishlists">
                            Wishly ✦
                        </Link>
                    )}
                    {guest && <button onClick={() => patch({ guest: false })}>Режим друга · Выйти</button>}
                    <div className="spacer" />
                    {!desktop && !miniApp && !guest && (
                        <>
                            {pathname !== '/settings' && !/^\/create\/?$/i.test(pathname) && (
                                <Link className="mobileHeaderAction" to="/settings" aria-label="Настройки">
                                    <Settings size={22} strokeWidth={1.8} aria-hidden="true" />
                                </Link>
                            )}
                        </>
                    )}
                    {guest && (
                        <button aria-label="Уведомления" onClick={() => show(!bell)}>
                            <Bell />
                            {notices.length || ''}
                        </button>
                    )}
                    {bell && guest && (
                        <div className="pop">
                            {guest && notices.length
                                ? notices.map((n, i) => <p key={i}>{n}</p>)
                                : 'Новых уведомлений нет'}
                            <button
                                onClick={() => {
                                    if (guest) patch({ notices: [] })
                                    show(false)
                                }}
                            >
                                {guest ? 'Закрыть и очистить' : 'Закрыть'}
                            </button>
                        </div>
                    )}
                </header>
                {miniApp && allowed && (
                    <TopAppBar
                        key={pathname + ':' + (currentList ?? '') + ':' + guest}
                        screen={screen}
                        nativeBack={nativeBack}
                        onBack={goBack}
                        guest={guest}
                        onExitGuest={() => patch({ guest: false })}
                        notices={notices}
                        onClearNotices={() => patch({ notices: [] })}
                    />
                )}
                {allowed && layoutSearch && (
                    <div className="layoutSearch">
                        <SearchBar key={pathname} onSearch={(query) => {
                            if (query) navigate(searchDestination('global', query))
                        }} />
                    </div>
                )}
                {allowed ? <Outlet /> : <Navigate replace to="/wishlists" />}
            </main>
            <nav className="dock" aria-label="Нижняя навигация">
                {dockLinks.map(([path, label, Icon]) => {
                    const filledPath = routes.find(([route]) => route === path)?.[0]
                    return (
                        <NavLink
                            key={path}
                            to={path}
                            end={path === '/'}
                            className={path.startsWith('/create') && miniApp ? 'miniAdd' : undefined}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && filledPath ? (
                                        <FilledNavIcon path={filledPath} />
                                    ) : (
                                        <Icon size={21} aria-hidden="true" />
                                    )}
                                    {label}
                                </>
                            )}
                        </NavLink>
                    )
                })}
            </nav>
        </div>
    )
}
