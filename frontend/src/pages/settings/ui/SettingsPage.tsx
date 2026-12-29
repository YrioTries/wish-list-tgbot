import { PageHeading } from '@/shared/ui/page-heading/PageHeading'
import { useHistoryStore } from "@/entities/activity-history/model/historyStore"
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
    const { personalization, setPersonalization } = useHistoryStore()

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
            {!guest && <section className={styles.panel} aria-labelledby="personalization-heading">
                <h2 id="personalization-heading" className={styles.heading}>Социальная персонализация</h2>
                <label style={{display:"flex",gap:10,alignItems:"center"}}>
                    <input type="checkbox" checked={personalization} onChange={e=>setPersonalization(e.target.checked)} style={{width:18,height:18,accentColor:"var(--color-primary)"}} />
                    Учитывать мои интересы и действия для подбора участников
                </label>
                <p className={styles.description}>История значимых действий доступна только вам. Реальный подбор требует сервера; при отключении просмотры очищаются, подбор останавливается.</p>
            </section>}
            <section className={styles.panel} aria-labelledby="demo-heading">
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
            </section>
        </section>
    )
}
