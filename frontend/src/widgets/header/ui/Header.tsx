import { Link } from 'react-router-dom'
import {
    Bell,
    Moon,
    Sun,
    UserRound,
} from 'lucide-react'

import { Logo } from '@/shared/ui/logo'
import { IconButton } from '@/shared/ui/icon-button'
import { useThemeStore } from '@/shared/config/theme'

import styles from './Header.module.css'

export function Header() {
    const theme = useThemeStore((state) => state.theme)

    const toggleTheme = useThemeStore(
        (state) => state.toggleTheme,
    )

    return (
        <header className={styles.header}>
            <div className={styles.container}>

                <Link to="/" aria-label="Wishly — главная">
                    <Logo />
                </Link>

                <div className={styles.actions}>

                    <IconButton
                        variant="ghost"
                        label="Переключить тему"
                        icon={
                            theme === 'light'
                                ? <Moon size={21} />
                                : <Sun size={21} />
                        }
                        onClick={toggleTheme}
                    />

                    <IconButton
                        variant="ghost"
                        label="Уведомления пока недоступны"
                        icon={<Bell size={23} />}
                        disabled
                    />

                    <Link
                        to="/profile"
                        className={styles.avatar}
                        aria-label="Профиль"
                    >
                        <UserRound size={23} />
                    </Link>

                </div>
            </div>
        </header>
    )
}