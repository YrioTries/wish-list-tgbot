import { Link, NavLink } from 'react-router-dom'

import {
    House,
    Sparkles,
    UsersRound,
    Trophy,
    BookOpen,
    MessageSquare,
    Settings,
    UserRound,
} from 'lucide-react'

import { Logo } from '@/shared/ui/logo'

import styles from './DesktopSidebar.module.css'

const navigationItems = [
    {
        path: '/',
        label: 'Главная',
        icon: House,
    },
    {
        path: '/wishlists',
        label: 'Мои желания',
        icon: Sparkles,
    },
    {
        path: '/events',
        label: 'Ивенты',
        icon: UsersRound,
    },
    {
        path: '/tests',
        label: 'Тесты',
        icon: Trophy,
    },
    {
        path: '/collections',
        label: 'Подборки',
        icon: BookOpen,
    },
    {
        path: '/chats',
        label: 'Чаты',
        icon: MessageSquare,
    },
]

export function DesktopSidebar() {
    return (
        <aside className={styles.sidebar}>

            <Link
                to="/"
                className={styles.logo}
                aria-label="Wishly — главная"
            >
                <Logo />
            </Link>

            <Link
                to="/profile"
                className={styles.profile}
            >
                <div className={styles.avatar}>
                    <UserRound size={64} strokeWidth={1.2} />
                </div>

                <span className={styles.name}>
                    Мой профиль
                </span>
            </Link>

            <div className={styles.separator} />

            <nav
                className={styles.navigation}
                aria-label="Основная навигация"
            >
                {navigationItems.map((item) => {
                    const Icon = item.icon

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === '/'}
                            className={({ isActive }) =>
                                [
                                    styles.link,
                                    isActive && styles.active,
                                ].filter(Boolean).join(' ')
                            }
                        >
                            <Icon
                                size={24}
                                strokeWidth={1.8}
                                aria-hidden="true"
                            />

                            <span>{item.label}</span>
                        </NavLink>
                    )
                })}
            </nav>

            <div className={styles.footer}>
                <div className={styles.separator} />

                <NavLink
                    to="/settings"
                    className={({ isActive }) =>
                        [
                            styles.link,
                            isActive && styles.active,
                        ].filter(Boolean).join(' ')
                    }
                >
                    <Settings
                        size={24}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />

                    <span>Настройки</span>
                </NavLink>
            </div>

        </aside>
    )
}