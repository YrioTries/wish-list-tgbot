import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAccount } from '@/features/session/AccountSession'
import { usePersonalization, resolveProfileWallpaper, resolveEquipped } from '@/shared/lib/personalization'
import { useSocial } from '@/features/social/store'
import { useWishStore } from '@/entities/wish'
import { ProfileSurface, ProfileAvatar } from './ProfileSurface'

export function ConnectedProfile() {
    const account = useAccount()!
    const lists = useWishStore(s => s.lists)
    const appearance = usePersonalization()
    const legacyWallpaper = useSocial(s => s.wallpaper)
    const wallpaper = resolveProfileWallpaper(appearance, legacyWallpaper)
    const cosmetic = resolveEquipped(appearance, 'avatar')
    const [editing, setEditing] = useState(false)
    const [name, setName] = useState(account.user.displayName)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    async function save() {
        if (!name.trim() || name.length > 100 || busy) return
        setBusy(true)
        setError('')
        try {
            await account.rename(name.trim())
            setEditing(false)
        } catch {
            setError('Не удалось сохранить имя. Попробуйте ещё раз.')
        } finally {
            setBusy(false)
        }
    }
    return (
        <ProfileSurface wallpaper={wallpaper}>
            <header>
                <ProfileAvatar name={account.user.displayName} cosmetic={cosmetic} />
                <div>
                    <h1>{account.user.displayName}</h1>
                    <p>Аккаунт Telegram подключён</p>
                    <button onClick={() => {
                        setName(account.user.displayName); setError(''); setEditing(!editing)
                    }}>{editing ? 'Закрыть' : 'Настроить профиль'}</button>
                </div>
            </header>
            <div className="columns">
                <div className="stack">
                    {editing && (
                        <form className="box stack" onSubmit={e => { e.preventDefault(); void save() }}>
                            <label>Имя
                                <input aria-label="Имя" maxLength={100} required value={name}
                                    onChange={e => setName(e.target.value)} />
                            </label>
                            {error && <p role="alert">{error}</p>}
                            <button className="cta" disabled={busy || !name.trim()} type="submit">
                                {busy ? 'Сохранение…' : 'Сохранить имя'}
                            </button>
                        </form>
                    )}
                    <section className="box stack">
                        <h2>Мои вишлисты</h2>
                        {lists.map(list => <Link key={list.id} to={'/wishlists?list=' + encodeURIComponent(list.id)}>{list.title} ↗</Link>)}
                        <Link to="/wishlists">Все вишлисты ↗</Link>
                        <p>Интересы и оформление пока не синхронизируются. Старые демонстрационные данные не импортированы.</p>
                    </section>
                </div>
                <section className="box stack">
                    <h2>Аккаунт</h2>
                    <p>Один аккаунт для сайта и Telegram</p>
                    <Link to="/settings">Настройки ↗</Link>
                </section>
            </div>
        </ProfileSurface>
    )
}
