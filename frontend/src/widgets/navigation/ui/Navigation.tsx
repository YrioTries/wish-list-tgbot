import { NavLink } from 'react-router-dom'

import {
    House,
    Search,
    Plus,
    MessageCircle,
    UserRound,
} from 'lucide-react'

import styles from './Navigation.module.css'

const navigationItems = [
    {
        path: '/',
        label: 'Главная',
        icon: House,
    },
    {
        path: '/search',
        label: 'Поиск',
        icon: Search,
    },
    {
        path: '/create',
        label: 'Добавить',
        icon: Plus,
    },
    {
        path: '/chats',
        label: 'Чаты',
        icon: MessageCircle,
    },
    {
        path: '/profile',
        label: 'Профиль',
        icon: UserRound,
    },
]

export function Navigation() {
    return (
        <nav
            className={styles.navigation}
            aria-label="Основная навигация"
        >
            {navigationItems.map((item) => {
                const Icon = item.icon
                const isCreate = item.path === '/create'

                return (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === '/'}
                        className={({ isActive }) =>
                            [
                                styles.link,
                                isActive && styles.active,
                                isCreate && styles.create,
                            ].filter(Boolean).join(' ')
                        }
                    >
                        <span className={styles.icon}>
                            <Icon
                                size={24}
                                strokeWidth={1.8}
                                aria-hidden="true"
                            />
                        </span>

                        <span className={styles.label}>
                            {item.label}
                        </span>
                    </NavLink>
                )
            })}
        </nav>
    )
}