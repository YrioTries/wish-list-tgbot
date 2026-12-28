import { NavLink } from 'react-router-dom'
import {
    BookOpen, CalendarDays, ClipboardCheck, Gift, House,
    Layers, Settings, Sparkle, Star, UserRound, Users,
} from 'lucide-react'
import { DesktopSidebar } from '@/widgets/desktop-sidebar'
import { useTwilightTheme } from '@/shared/lib/theme/useTwilightTheme'
import branches from '@/shared/assets/twilight/sidebar-branches.webp'
import styles from './TwilightDesktopSidebar.module.css'

const mainLinks = [
    { to: '/', label: 'Главная', icon: House, end: true },
    { to: '/wishlists', label: 'Мой вишлист', icon: Star, end: false },
    { to: '/catalog', label: 'Каталог', icon: BookOpen, end: false },
    { to: '/events', label: 'События', icon: CalendarDays, end: false },
    { to: '/tests', label: 'Тесты', icon: ClipboardCheck, end: false },
    { to: '/chats', label: 'Сообщество', icon: Users, end: false },
]

const otherLinks = [
    { to: '/collections', label: 'Подборки', icon: Layers },
    { to: '/gifts', label: 'Подарки', icon: Gift },
    { to: '/profile', label: 'Профиль и награды', icon: UserRound },
    { to: '/settings', label: 'Настройки', icon: Settings },
]

export function TwilightDesktopSidebar() {
    const twilight = useTwilightTheme()

    // All non-Twilight themes render the original component, without a wrapper.
    if (!twilight) return <DesktopSidebar />

    return (
        <aside className={styles.sidebar} aria-label="Боковая панель">
            <img className={styles.branches} src={branches} alt="" aria-hidden="true" />
            <NavLink to="/" end className={styles.brand} aria-label="Wishly — главная">
                <Sparkle size={30} strokeWidth={1.5} aria-hidden="true" />
                <span>Wishly</span>
            </NavLink>
            <nav className={styles.navigation} aria-label="Основная навигация">
                {mainLinks.map(({ to, label, icon: Icon, end }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={end}
                        className={({ isActive }) => isActive ? styles.active : styles.link}
                    >
                        <Icon size={22} strokeWidth={2} aria-hidden="true" />
                        <span>{label}</span>
                    </NavLink>
                ))}
                <div className={styles.divider} aria-hidden="true" />
                {otherLinks.map(({ to, label, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={({ isActive }) => isActive ? styles.active : styles.link}
                    >
                        <Icon size={22} strokeWidth={2} aria-hidden="true" />
                        <span>{label}</span>
                    </NavLink>
                ))}
            </nav>
        </aside>
    )
}
