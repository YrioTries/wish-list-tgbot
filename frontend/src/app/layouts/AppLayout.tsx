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
import { useState, useEffect } from 'react'
import { useSocial } from '@/features/social/store'
import './AppLayout.css'
import { FilledNavIcon } from './FilledNavIcon'
import { useActivityStore } from '@/entities/activity'
import { isMiniAppMode, syncTelegramColors, bindTelegramBack } from '@/shared/lib/telegram'
import { useWishlyTheme, initializeTheme } from '@/shared/lib/wishlyTheme'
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
export function AppLayout() {
    const { pathname, search } = useLocation()
    const navigate = useNavigate()
    const miniApp = isMiniAppMode()
    const theme = useWishlyTheme()
    const detailPage = /^\/wishlists\/wishes\/[^/]+$/.test(pathname)
    const currentList = new URLSearchParams(search).get('list')
    const nestedPage =
        detailPage ||
        pathname.endsWith('/edit') ||
        pathname === '/create' ||
        (pathname === '/wishlists' && Boolean(currentList))
    useEffect(() => {
        if (miniApp) void syncTelegramColors()
    }, [miniApp, theme])
    useEffect(() => {
        if (!miniApp) return
        return bindTelegramBack(
            nestedPage
                ? () => {
                      if (window.history.state?.idx > 0) navigate(-1)
                      else navigate('/wishlists', { replace: true })
                  }
                : undefined,
        )
    }, [miniApp, nestedPage, pathname, currentList, navigate])
    const profilePage = /^\/profile\/?$/i.test(pathname)
    const compactHeader = /^\/(create|profile)\/?$/i.test(pathname)
    const { guest, patch, notices, wallpaper, avatar } = useSocial()
    const profileName = useActivityStore((state) => state.profile.name)
    const [open, set] = useState(() => innerWidth > 850 && localStorage.getItem('sidebar') !== 'off')
    const [bell, show] = useState(false)
    useEffect(() => {
        window.scrollTo(0, 0)
        if (innerWidth <= 850) set(false)
        show(false)
    }, [pathname, guest])
    const toggle = () => {
        set(!open)
        if (innerWidth > 850) localStorage.setItem('sidebar', open ? 'off' : 'on')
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
            data-profile-palette={profilePage ? wallpaper : undefined}
        >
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
            {open && (
                <>
                    <button className="veil" aria-label="Закрыть" onClick={toggle} />
                    <aside id="wishly-sidebar">
                        <div className="brand">
                            Wishly <span>✦</span>
                        </div>
                        {links.map(([path, label, Icon]) => (
                            <NavLink
                                key={path}
                                to={path}
                                onClick={() => {
                                    if (innerWidth <= 850) set(false)
                                }}
                            >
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
                </>
            )}
            <main className={profilePage ? 'fullProfileMain' : undefined}>
                <header className="top">
                    <Link className="mobileBrand" to={miniApp && !guest ? '/' : '/wishlists'}>
                        Wishly ✦
                    </Link>
                    {guest ? (
                        <button onClick={() => patch({ guest: false })}>Режим друга · Выйти</button>
                    ) : (
                        !compactHeader && (
                            <Link className="search" to="/search">
                                <Search size={19} /> Поиск по Wishly
                            </Link>
                        )
                    )}
                    <div className="spacer" />
                    {!guest && miniApp && (
                        <div className="miniHeaderActions">
                            <button aria-label="Уведомления" aria-expanded={bell} onClick={() => show(!bell)}>
                                <Bell size={22} />
                            </button>
                            <Link className="miniAvatar" to="/profile" aria-label="Открыть профиль">
                                {avatar ? <img src={avatar} alt="" /> : profileName.charAt(0)}
                            </Link>
                        </div>
                    )}
                    {guest && (
                        <button aria-label="Уведомления" onClick={() => show(!bell)}>
                            <Bell />
                            {notices.length || ''}
                        </button>
                    )}
                    {bell && (guest || miniApp) && (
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
