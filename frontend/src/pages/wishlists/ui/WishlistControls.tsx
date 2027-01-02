import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { observeCardMotion } from '@/shared/lib/card-interactions'
import { Ellipsis } from 'lucide-react'
import { useWishStore, preferredWishlist, visibilityLabels } from '@/entities/wish'
import type { Wishlist, WishlistVisibility } from '@/entities/wish'
import styles from './WishlistCover.module.css'

export type EditorState = { kind: 'new' } | { kind: 'edit' | 'delete'; list: Wishlist }

export function WishlistActions({
    list,
    guest,
    onEdit,
}: {
    list: Wishlist
    guest: boolean
    onEdit: (state: EditorState) => void
}) {
    const [open, setOpen] = useState(false)
    const [message, setMessage] = useState('')
    const anchor = useRef<HTMLDivElement>(null)
    const button = useRef<HTMLButtonElement>(null)
    const popup = useRef<HTMLDivElement>(null)
    useLayoutEffect(() => {
        if (!open) return
        const position = () => {
            if (!popup.current || !button.current) return
            const rect = button.current.getBoundingClientRect()
            const menu = popup.current
            const bottom = window.innerHeight - (window.innerWidth <= 850 ? 80 : 8)
            const below = rect.bottom + menu.offsetHeight + 6 <= bottom
            menu.style.top = Math.max(8, below ? rect.bottom + 5 : rect.top - menu.offsetHeight - 5) + 'px'
            menu.style.left =
                Math.max(
                    8,
                    Math.min(window.innerWidth - menu.offsetWidth - 8, rect.right - menu.offsetWidth),
                ) + 'px'
        }
        position()
        const stopMotion = observeCardMotion(anchor.current, position)
        window.addEventListener('resize', position)
        window.addEventListener('scroll', position, true)
        return () => {
            stopMotion()
            window.removeEventListener('resize', position)
            window.removeEventListener('scroll', position, true)
        }
    }, [open, message])
    useEffect(() => {
        if (!open) return
        popup.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
        const close = (e: PointerEvent) => {
            if (!anchor.current?.contains(e.target as Node) && !popup.current?.contains(e.target as Node)) setOpen(false)
        }
        const escape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpen(false)
                button.current?.focus()
            }
        }
        document.addEventListener('pointerdown', close)
        document.addEventListener('keydown', escape)
        return () => {
            document.removeEventListener('pointerdown', close)
            document.removeEventListener('keydown', escape)
        }
    }, [open])
    async function share() {
        if (list.visibility === 'link') {
            setMessage('Доступ по ссылке будет доступен после серверной интеграции.')
            return
        }
        const url = new URL('/wishlists', window.location.origin)
        url.searchParams.set('list', list.id)
        try {
            await navigator.clipboard.writeText(url.href)
            setMessage(
                list.visibility === 'private'
                    ? 'Ссылка скопирована. Список приватный.'
                    : 'Ссылка скопирована',
            )
        } catch {
            setMessage(url.href)
        }
    }
    function edit(kind: 'edit' | 'delete') {
        setOpen(false)
        onEdit({ kind, list })
    }
    return (
        <div ref={anchor} className={'actions ' + styles.listActions}>
            <button
                type="button"
                ref={button}
                className={styles.iconButton}
                aria-label={'Действия: ' + list.title}
                aria-expanded={open}
                onClick={() => {
                    setOpen(!open)
                    setMessage('')
                }}
            >
                <Ellipsis size={24} />
            </button>
            {open && createPortal(
                <div ref={popup} className="pop cardActionsPopup">
                    <button type="button" onClick={share}>
                        Поделиться
                    </button>
                    {!guest && (
                        <>
                            <button type="button" onClick={() => edit('edit')}>
                                Изменить
                            </button>
                            <button type="button" className="danger" onClick={() => edit('delete')}>
                                Удалить
                            </button>
                        </>
                    )}
                    {message && (
                        <small className={styles.shareMessage} role="status">
                            {message}
                        </small>
                    )}
                </div>,
                document.body,
            )}
        </div>
    )
}

export function WishlistDialog({ editor, onClose }: { editor: EditorState; onClose: () => void }) {
    const initial = editor.kind === 'new' ? undefined : editor.list
    const [title, setTitle] = useState(initial?.title ?? '')
    const [visibility, setVisibility] = useState<WishlistVisibility>(initial?.visibility ?? 'private')
    const [shared, setShared] = useState(initial?.mode === 'shared')
    const [error, fail] = useState('')
    const dialog = useRef<HTMLDialogElement>(null)
    const lists = useWishStore((s) => s.lists)
    const busy = useWishStore(s => s.syncBusy)
    const { addList, updateList, removeList } = useWishStore()
    const destination = initial ? preferredWishlist(lists, initial.id) : undefined
    useEffect(() => {
        dialog.current?.showModal()
    }, [])
    const heading =
        editor.kind === 'new'
            ? 'Новый вишлист'
            : editor.kind === 'edit'
              ? 'Изменить вишлист'
              : 'Удалить вишлист?'
    const close = () => dialog.current?.close()
    async function save() {
        const draft = { title, visibility, mode: shared ? ('shared' as const) : ('personal' as const) }
        const ok = editor.kind === 'new' ? await addList(draft) : initial && await updateList(initial.id, draft)
        if (ok) close()
        else fail('Введите уникальное название до 60 символов.')
    }
    return (
        <dialog
            ref={dialog}
            onClose={onClose}
            className={styles.dialog}
            aria-labelledby="wishlist-dialog-heading"
        >
            <h2 id="wishlist-dialog-heading">{heading}</h2>
            {editor.kind === 'delete' ? (
                <>
                    {destination ? (
                        <p>
                            Удалить «{initial?.title}»? Все желания будут перенесены в «{destination.title}» (
                            {visibilityLabels[destination.visibility].toLowerCase()}).
                        </p>
                    ) : (
                        <p>Чтобы сохранить желания, сначала создайте ещё один вишлист.</p>
                    )}
                    {error && <p role="alert">{error}</p>}
                    <div className={styles.dialogButtons}>
                        <button type="button" autoFocus onClick={close}>
                            Отменить
                        </button>
                        <button
                            type="button"
                            className="cta"
                            disabled={!destination || busy}
                            onClick={async () => {
                                if (initial && await removeList(initial.id)) close()
                                else fail('Не удалось удалить вишлист.')
                            }}
                        >
                            Да
                        </button>
                    </div>
                </>
            ) : (
                <form
                    className={styles.fields}
                    onSubmit={(e) => {
                        e.preventDefault()
                        save()
                    }}
                >
                    <label>
                        Название
                        <input
                            autoFocus
                            required
                            value={title}
                            maxLength={60}
                            onChange={(e) => setTitle(e.target.value)}
                        />
                    </label>
                    <label>
                        Видимость
                        <select
                            value={visibility}
                            onChange={(e) => setVisibility(e.target.value as WishlistVisibility)}
                        >
                            {Object.entries(visibilityLabels).map(([id, label]) => (
                                <option value={id} key={id}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </label>
                    {visibility !== 'private' && <small>Настройка сохраняется, но доступ приглашённых и других пользователей ещё не подключён.</small>}
                    <label className={styles.checkbox}>
                        <input
                            type="checkbox"
                            checked={shared}
                            onChange={(e) => setShared(e.target.checked)}
                        />{' '}
                        Совместный список
                    </label>
                    {error && <p role="alert">{error}</p>}
                    <div className={styles.dialogButtons}>
                        <button type="button" onClick={close}>
                            Отмена
                        </button>
                        <button className="cta" type="submit" disabled={busy}>
                            {editor.kind === 'new' ? 'Создать' : 'Сохранить'}
                        </button>
                    </div>
                </form>
            )}
        </dialog>
    )
}
