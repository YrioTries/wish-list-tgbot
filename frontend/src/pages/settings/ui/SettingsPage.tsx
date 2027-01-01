import { PageHeading } from '@/shared/ui/page-heading/PageHeading'
import { useAccount } from "@/features/session/AccountSession"
import { useState } from "react"
import { Link } from "react-router-dom"
import { Flower2, Moon, Sparkles, Sun } from 'lucide-react'
import { useSocial } from '@/features/social/store'
import { setWishlyTheme, useWishlyTheme, setDemoGuestTheme, useDemoGuestTheme, type WishlyTheme } from '@/shared/lib/wishlyTheme'
import styles from './SettingsPage.module.css'

const themes = [
    { id: 'light', label: 'Светлая', Icon: Sun },
    { id: 'dark', label: 'Ночная', Icon: Moon },
    { id: 'twilight', label: 'Сумерки', Icon: Sparkles },
    { id: 'rosewood', label: 'Малиновое дерево', Icon: Flower2 },
] as const satisfies readonly { id: WishlyTheme; label: string; Icon: typeof Sun }[]

export function SettingsPage() {
    const ownerTheme = useWishlyTheme()
    const guestTheme = useDemoGuestTheme()
    const { guest, patch } = useSocial()
    const theme = guest ? guestTheme : ownerTheme
    const account = useAccount()
    const [exitBusy, setExitBusy] = useState(false)
    const [exitError, setExitError] = useState('')
    async function signOut() {
        if (!account || exitBusy) return
        setExitBusy(true)
        setExitError('')
        try { await account.logout() }
        catch { setExitError('Не удалось выйти. Попробуйте ещё раз.') }
        finally { setExitBusy(false) }
    }

    return (
        <section className={styles.page}>
            <PageHeading title="Настройки" size="standard" />
            <section className={styles.panel} aria-labelledby="appearance-heading">
                <h2 id="appearance-heading" className={styles.heading}>
                    Оформление
                </h2>
                <div className={styles.themes} role="group" aria-labelledby="appearance-heading">
                    {themes.map(({ id, label, Icon }) => (
                        <button
                            key={id}
                            type="button"
                            className={styles.themeButton}
                            aria-pressed={theme === id}
                            onClick={() => guest ? setDemoGuestTheme(id) : setWishlyTheme(id)}
                        >
                            <Icon size={20} aria-hidden="true" />
                            <span>{label}</span>
                        </button>
                    ))}
                </div>
            </section>
            {account && <section className={styles.panel} aria-labelledby="account-heading">
                <h2 id="account-heading" className={styles.heading}>Аккаунт</h2>
                <Link to="/profile">{account.user.displayName}</Link>
                <p className={styles.description}>Вход через Telegram подтверждён сервером. Привязка почты будет доступна позднее.</p>
                {exitError && <p role="alert">{exitError}</p>}
                <button type="button" className={styles.demoButton} disabled={exitBusy} onClick={() => void signOut()}>
                    {exitBusy ? 'Выходим…' : 'Выйти из аккаунта'}
                </button>
            </section>}
            {!account && <section className={styles.panel} aria-labelledby="demo-heading">
                <h2 id="demo-heading" className={styles.heading}>
                    Локальная демонстрация
                </h2>
                <p className={styles.description}>
                    Чтобы проверить бронь, откройте доступ к списку для друзей и переключитесь на роль друга.
                    Обе роли используют этот браузер.
                </p>
                <button type="button" className={styles.demoButton} onClick={() => patch({ guest: !guest })}>
                    {guest ? 'Вернуться к владельцу' : 'Посмотреть как друг'}
                </button>
            </section>}
        </section>
    )
}
