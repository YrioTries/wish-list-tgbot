import { NavLink, Outlet, Link, useLocation, useNavigate, Navigate } from 'react-router-dom'
import { Menu, Settings, Bell } from 'lucide-react'
import { useState, useEffect, useCallback, useLayoutEffect } from 'react'
import { useSocial, useVisible } from '@/features/social/store'
import { wishlistIdOf } from '@/entities/wish'
import { useWishStore, refreshOwnerWishlists } from '@/entities/wish/model/wishStore'
import './AppLayout.css'
import { NavigationIcon } from './FilledNavIcon'
import { SidebarNavigation, type SidebarRoute } from './SidebarNavigation'
import { TopAppBar } from './TopAppBar'
import { resolveMiniScreen } from './topAppBarModel'
import { isMiniAppMode, syncTelegramColors, bindTelegramBack } from '@/shared/lib/telegram'
import { useDesktopViewport } from '@/shared/lib/responsive/useDesktopViewport'
import { SearchBar } from '@/shared/ui/search-bar/SearchBar'
import { hasLayoutSearch, searchDestination, searchParamsWithQuery } from '@/shared/lib/search/searchModel'
import { useWishlyTheme, initializeTheme, getWishlyTheme, useDemoGuestTheme, getDemoGuestTheme } from '@/shared/lib/wishlyTheme'
import {
    applyPresentation,
    usePersonalization,
    getPersonalization,
    resolveOwnerPresentation,
    emptyAppearance,
} from '@/shared/lib/personalization'
import { useAccount } from '@/features/session/AccountSession'
import { findPublicProfile } from '@/entities/profile/model/publicProfiles'
const routes = [
    ['/', 'Главная'],
    ['/wishlists', 'Вишлисты'],
    ['/catalog', 'Каталог'],
    ['/events', 'События'],
    ['/profile', 'Профиль'],
    ['/saved', 'Закладки'],
    ['/gifts', 'Подарки'],
    ['/tests', 'Тесты'],
    ['/collections', 'Подборки'],
    ['/chats', 'Чаты'],
    ['/settings', 'Настройки'],
] as const satisfies readonly SidebarRoute[]
const isOwnerProfile = (pathname: string) => /^\/profile\/?$/i.test(pathname)

initializeTheme()
// Direct visits start with the correct effective palette before React paints.
const initialSocial = useSocial.getState()
const initialPublic = !initialSocial.guest ? findPublicProfile(window.location.pathname) : undefined
applyPresentation(initialPublic?.presentation ??
    (initialSocial.guest && !isOwnerProfile(window.location.pathname)
        ? resolveOwnerPresentation(getDemoGuestTheme(), emptyAppearance())
        : resolveOwnerPresentation(getWishlyTheme(), getPersonalization(), initialSocial.wallpaper)))
export function AppLayout() {
    const { pathname, search, hash } = useLocation()
    const account = useAccount()
    const wishlistSyncError = useWishStore(s => s.syncError)
    const wishlistSyncBusy = useWishStore(s => s.syncBusy)
    const wishlistAuthLost = useWishStore(s => s.syncAuthLost)
    useEffect(() => {
        if (!account) return
        const refresh = () => { if (document.visibilityState === 'visible') void refreshOwnerWishlists(true) }
        window.addEventListener('focus', refresh)
        document.addEventListener('visibilitychange', refresh)
        return () => { window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh) }
    }, [account?.user.id])
    const navigate = useNavigate()
    const miniApp = isMiniAppMode()
    const desktop = useDesktopViewport()
    const theme = useWishlyTheme()
    const guestTheme = useDemoGuestTheme()
    const appearance = usePersonalization()
    const currentList = new URLSearchParams(search).get('list')
    const { guest, patch, notices, wallpaper } = useSocial()
    const publicProfile = !guest ? findPublicProfile(pathname) : undefined
    const presentation = publicProfile?.presentation ??
        (guest && !isOwnerProfile(pathname)
            ? resolveOwnerPresentation(guestTheme, emptyAppearance())
            : resolveOwnerPresentation(theme, appearance, wallpaper))
    const { palette, panels, background } = presentation
    useLayoutEffect(() => {
        applyPresentation({ palette, panels, background })
        if (miniApp) void syncTelegramColors()
    }, [miniApp, palette, panels, background])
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
        const dialog = Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]')).at(-1)
        if (dialog) {
            if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close()
            return
        }
        if (window.history.state?.idx > 0) navigate(-1)
        else navigate(screen.backTo ?? (guest ? '/wishlists' : '/'), { replace: true })
    }, [navigate, screen.backTo, guest])
    useEffect(() => {
        setNativeBack(false)
        if (!miniApp) return
        return bindTelegramBack(screen.backTo ? goBack : undefined, setNativeBack)
    }, [miniApp, pathname, currentList, screen.backTo, goBack])
    const profilePage = isOwnerProfile(pathname) || Boolean(publicProfile)
    const layoutSearch = hasLayoutSearch(pathname, desktop, guest, lists.some(item => item.id === currentList))
    const searchPage = /^\/search\/?$/.test(pathname)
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
        ['/', 'Главная'],
        ['/search', 'Поиск'],
        ['/create', 'Добавить'],
        ['/chats', 'Чаты'],
        ['/profile', 'Профиль'],
    ] as const satisfies readonly SidebarRoute[]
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
            {open && <SidebarNavigation links={links} />}
            <main className={profilePage ? 'fullProfileMain' : undefined}>
                {(!desktop || guest) && <header className="top">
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
                </header>}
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
                        <SearchBar key={pathname}
                            initialQuery={searchPage ? new URLSearchParams(search).get('q')?.trim() ?? '' : ''}
                            onSearch={(query) => {
                                if (searchPage) {
                                    const next = searchParamsWithQuery(new URLSearchParams(search), query)
                                    navigate({ pathname, search: next.toString() }, { flushSync: true })
                                } else if (query) navigate(searchDestination('global', query), { flushSync: true })
                            }}
                        />
                    </div>
                )}
                {account && !isOwnerProfile(pathname) && pathname !== '/settings' && <p className="accountDemoNotice" role="status">
                    Аккаунт подключён. Этот раздел пока использует локальные демо-данные.
                </p>}
                {account && wishlistSyncError && <div role="alert" className="box stack">
                    <p>{wishlistSyncError}</p>
                    <button disabled={wishlistSyncBusy} onClick={() => { if (wishlistAuthLost) window.location.reload(); else void refreshOwnerWishlists(true) }}>{wishlistAuthLost ? "Войти заново" : "Повторить синхронизацию"}</button>
                </div>}
                {allowed ? <Outlet /> : <Navigate replace to="/wishlists" />}
            </main>
            <nav className="dock" aria-label="Нижняя навигация">
                {dockLinks.map(([path, label]) => {
                    const to = path === '/create' && currentList && pathname === '/wishlists'
                        ? path + '?list=' + encodeURIComponent(currentList)
                        : path
                    return (
                        <NavLink
                            key={path}
                            to={to}
                            end={path === '/'}
                            className={path === '/create' && miniApp ? 'miniAdd' : undefined}
                        >
                            {({ isActive }) => (
                                <>
                                    <NavigationIcon path={path} active={isActive} />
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
