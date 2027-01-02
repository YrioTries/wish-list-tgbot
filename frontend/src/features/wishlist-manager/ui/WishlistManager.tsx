import { useState } from 'react'
import { useWishStore, DEFAULT_WISHLIST_ID, visibilityLabels } from '@/entities/wish'
import type { Wishlist, WishlistVisibility } from '@/entities/wish'
import s from '@/shared/ui/discovery/Discovery.module.css'

interface Props {
    list: Wishlist
    onSelect: (id: string) => void
}

export function WishlistManager({ list, onSelect }: Props) {
    const lists = useWishStore((state) => state.lists)
    const add = useWishStore((state) => state.addList)
    const update = useWishStore((state) => state.updateList)
    const remove = useWishStore((state) => state.removeList)
    const [mode, setMode] = useState<'new' | 'edit' | null>(null)
    const [title, setTitle] = useState('')
    const [visibility, setVisibility] = useState<WishlistVisibility>('private')
    const [shared, setShared] = useState(false)
    const [error, setError] = useState('')
    const [confirm, setConfirm] = useState(false)
    function open(next: 'new' | 'edit') {
        setMode(next)
        setTitle(next === 'edit' ? list.title : '')
        setVisibility(next === 'edit' ? list.visibility : 'private')
        setShared(next === 'edit' && list.mode === 'shared')
        setError('')
        setConfirm(false)
    }
    async function save() {
        const draft = { title, visibility, mode: shared ? ('shared' as const) : ('personal' as const) }
        if (mode === 'edit') {
            if (!await update(list.id, draft)) {
                setError('Введите уникальное название до 60 символов.')
                return
            }
        } else {
            const id = await add(draft)
            if (!id) {
                setError('Введите уникальное название до 60 символов.')
                return
            }
            onSelect(id)
        }
        setMode(null)
    }
    return (
        <section className={s.panel} aria-label="Управление списками">
            <div className={s.row}>
                <label className={s.field} style={{ flex: 1, minWidth: 160 }}>
                    Вишлист
                    <select
                        value={list.id}
                        onChange={(event) => {
                            onSelect(event.target.value)
                            setMode(null)
                            setConfirm(false)
                        }}
                        className={s.control}
                    >
                        {lists.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.title}
                            </option>
                        ))}
                    </select>
                </label>
                <button type="button" className={s.button} onClick={() => open('new')}>
                    + Новый список
                </button>
                <button type="button" className={s.button} onClick={() => open('edit')}>
                    Настроить
                </button>
            </div>
            <div className={s.row}>
                <span className={s.tag}>{visibilityLabels[list.visibility]}</span>
                <span className={s.tag}>{list.mode === 'shared' ? 'Совместный (демо)' : 'Личный'}</span>
            </div>
            {mode && (
                <form
                    className={s.section}
                    onSubmit={(event) => {
                        event.preventDefault()
                        save()
                    }}
                >
                    <div className={s.formGrid}>
                        <label className={s.field}>
                            Название
                            <input
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                                required
                                maxLength={60}
                            />
                        </label>
                        <label className={s.field}>
                            Видимость
                            <select
                                value={visibility}
                                onChange={(event) => setVisibility(event.target.value as WishlistVisibility)}
                            >
                                {Object.entries(visibilityLabels).map(([id, label]) => (
                                    <option key={id} value={id}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <label className={s.row}>
                        <input
                            type="checkbox"
                            checked={shared}
                            onChange={(event) => setShared(event.target.checked)}
                        />{' '}
                        Совместный список
                    </label>
                    <p className={s.notice}>
                        Видимость и совместность сохраняются как настройки демо. Реальный доступ и приглашения
                        обеспечит сервер.
                    </p>
                    {error && (
                        <p role="alert" className={s.error}>
                            {error}
                        </p>
                    )}
                    <div className={s.row}>
                        <button className={s.primary} type="submit">
                            Сохранить
                        </button>
                        <button className={s.button} type="button" onClick={() => setMode(null)}>
                            Отмена
                        </button>
                        {mode === 'edit' && list.id !== DEFAULT_WISHLIST_ID && (
                            <button
                                className={s.danger}
                                type="button"
                                onClick={() => {
                                    setConfirm(true)
                                    setMode(null)
                                }}
                            >
                                Удалить список
                            </button>
                        )}
                    </div>
                </form>
            )}
            {confirm && (
                <div className={s.section}>
                    <p>
                        Удалить список? Все его желания переместятся в основной список, ничего не потеряется.
                    </p>
                    <div className={s.row}>
                        <button
                            className={s.danger}
                            type="button"
                            onClick={async () => {
                                if (await remove(list.id)) onSelect(useWishStore.getState().lists[0]?.id ?? DEFAULT_WISHLIST_ID)
                                setConfirm(false)
                            }}
                        >
                            Удалить
                        </button>
                        <button className={s.button} type="button" onClick={() => setConfirm(false)}>
                            Отмена
                        </button>
                    </div>
                </div>
            )}
        </section>
    )
}
