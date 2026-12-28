import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Bell, LogOut, Settings } from 'lucide-react'
import { Link } from 'react-router-dom'
import { isCompactAtScroll, type MiniScreen } from './topAppBarModel'
import './TopAppBar.css'

type Props = {
    screen: MiniScreen
    nativeBack: boolean
    onBack: () => void
    guest: boolean
    onExitGuest: () => void
    notices: string[]
    onClearNotices: () => void
}

export function TopAppBar({
    screen,
    nativeBack,
    onBack,
    guest,
    onExitGuest,
    notices,
    onClearNotices,
}: Props) {
    const [scrolled, setScrolled] = useState(false)
    const [bell, setBell] = useState(false)
    const notificationArea = useRef<HTMLDivElement>(null)
    const collapsible = screen.mode === 'collapsible'

    useEffect(() => {
        if (!collapsible) return
        const update = () => setScrolled((wasCompact) => isCompactAtScroll(window.scrollY, wasCompact))
        update()
        window.addEventListener('scroll', update, { passive: true })
        return () => window.removeEventListener('scroll', update)
    }, [collapsible])

    useEffect(() => {
        if (!bell) return
        const outside = (event: PointerEvent) => {
            if (!notificationArea.current?.contains(event.target as Node)) setBell(false)
        }
        const escape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setBell(false)
        }
        document.addEventListener('pointerdown', outside)
        document.addEventListener('keydown', escape)
        return () => {
            document.removeEventListener('pointerdown', outside)
            document.removeEventListener('keydown', escape)
        }
    }, [bell])

    if (screen.mode === 'hidden') return null
    const compact = !collapsible || scrolled
    return (
        <header
            className="topAppBar"
            aria-label="Верхняя панель"
            data-mode={screen.mode}
            data-compact={compact}
        >
            <div className="topAppBarSurface">
                {screen.backTo && !nativeBack && (
                    <button className="topAppBarAction" type="button" aria-label="Назад" onClick={onBack}>
                        <ArrowLeft size={23} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                )}
                <span className="topAppBarTitle" title={screen.title}>
                    {screen.title}
                </span>
                {guest && (
                    <button
                        className="topAppBarAction"
                        type="button"
                        aria-label="Выйти из режима друга"
                        onClick={onExitGuest}
                    >
                        <LogOut size={21} aria-hidden="true" />
                    </button>
                )}
                {screen.notifications && (
                    <div className="topAppBarNotifications" ref={notificationArea}>
                        <button
                            className="topAppBarAction"
                            type="button"
                            aria-label="Уведомления"
                            aria-expanded={bell}
                            onClick={() => setBell(!bell)}
                        >
                            <Bell size={22} strokeWidth={1.8} aria-hidden="true" />
                            {guest && notices.length > 0 && (
                                <span className="topAppBarDot" aria-hidden="true" />
                            )}
                        </button>
                        {bell && (
                            <div className="pop topAppBarNotice" aria-label="Уведомления">
                                {guest && notices.length ? (
                                    notices.map((n, i) => <p key={i}>{n}</p>)
                                ) : (
                                    <p>Новых уведомлений нет</p>
                                )}
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (guest) onClearNotices()
                                        setBell(false)
                                    }}
                                >
                                    {guest ? 'Закрыть и очистить' : 'Закрыть'}
                                </button>
                            </div>
                        )}
                    </div>
                )}
                {screen.settings && (
                    <Link className="topAppBarAction" to="/settings" aria-label="Настройки">
                        <Settings size={23} strokeWidth={1.8} aria-hidden="true" />
                    </Link>
                )}
            </div>
        </header>
    )
}
