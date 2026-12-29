import { PageHeading } from '@/shared/ui/page-heading/PageHeading'
import discovery from '@/shared/ui/discovery/Discovery.module.css'
import { getCatalogObject } from '@/entities/catalog'
import { SearchField } from '@/shared/ui/search-bar/SearchBar'
import { matchesSearch } from '@/shared/lib/search/searchModel'
import { useState, useRef, useEffect, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { observeCardMotion } from '@/shared/lib/card-interactions'
import { Link, useNavigate } from 'react-router-dom'
import { Bookmark, Ellipsis, LockKeyhole } from 'lucide-react'
import { WishImage, type Wish } from '@/entities/wish'
import { useSocial, useVisible } from './store'
export const money = (price?: number | null) =>
    price == null ? 'Цена не указана' : price.toLocaleString('ru') + ' ₽'
export function Save({ id }: { id: string }) {
    const { guest, patch, saved, guestSaved } = useSocial()
    const key = guest ? 'guestSaved' : 'saved',
        ids = guest ? guestSaved : saved,
        active = ids.includes(id)
    return (
        <button
            aria-label={active ? 'Убрать из закладок' : 'В закладки'}
            aria-pressed={active}
            onClick={() => patch({ [key]: active ? ids.filter((x) => x !== id) : [...ids, id] })}
        >
            <Bookmark fill={active ? 'currentColor' : 'none'} />
        </button>
    )
}
export function Art({ w }: { w: Wish }) {
    const { guest, bookings } = useSocial()
    const booking = guest ? bookings[w.id] : undefined
    const mine = booking?.user === 'Вы'
    const [note, set] = useState(false)
    useEffect(() => {
        if (!note) return
        function hide() {
            set(false)
        }
        window.addEventListener('click', hide, true)
        window.addEventListener('scroll', hide, true)
        return () => {
            window.removeEventListener('click', hide, true)
            window.removeEventListener('scroll', hide, true)
        }
    }, [note])
    return (
        <div className="art">
            <WishImage image={w.image} customImageUrl={w.photo || w.customImageUrl} />
            {booking &&
                (note ? (
                    <button className="hint" onClick={() => set(false)}>
                        {mine
                            ? 'Вы забронировали' + (booking.anonymous ? ' анонимно' : '')
                            : booking.anonymous
                              ? 'Анонимная бронь'
                              : 'Бронь · ' + booking.user}
                    </button>
                ) : (
                    <button type="button" aria-label="Информация о брони" className="lock"
                        data-booking={mine ? 'mine' : 'taken'} onClick={() => set(true)}>
                        <LockKeyhole size={25} strokeWidth={2} fill="none" aria-hidden="true" />
                    </button>
                ))}
        </div>
    )
}
export function Actions({ w, detail = false }: { w: Wish; detail?: boolean }) {
    const { guest, bookings, book, finish, patch, copies } = useSocial()
    const [open, set] = useState(false),
        [message, say] = useState(''),
        [anon, anonymous] = useState(false)
    const ref = useRef<HTMLDivElement>(null),
        popupRef = useRef<HTMLDivElement>(null),
        buttonRef = useRef<HTMLButtonElement>(null),
        dialog = useRef<HTMLDialogElement>(null)
    const nav = useNavigate()
    useLayoutEffect(() => {
        const popup = popupRef.current
        if (!open || !popup) return
        function position() {
            if (!popup || !ref.current) return
            const pos = (buttonRef.current ?? ref.current).getBoundingClientRect()
            const bottom = window.innerHeight - (window.innerWidth <= 850 ? 80 : 8)
            const top =
                pos.bottom + popup.offsetHeight + 6 < bottom
                    ? pos.bottom + 5
                    : pos.top - popup.offsetHeight - 5
            popup.style.top = Math.max(8, top) + 'px'
            popup.style.left =
                Math.max(
                    8,
                    Math.min(window.innerWidth - popup.offsetWidth - 8, pos.right - popup.offsetWidth),
                ) + 'px'
        }
        position()
        const stopMotion = observeCardMotion(ref.current, position)
        window.addEventListener('resize', position)
        window.addEventListener('scroll', position, true)
        return () => {
            stopMotion()
            window.removeEventListener('scroll', position, true)
            window.removeEventListener('resize', position)
        }
    }, [open, message])
    const booking = guest ? bookings[w.id] : undefined
    useEffect(() => {
        if (!open) return
        popupRef.current?.querySelector<HTMLElement>('button, a')?.focus({ preventScroll: true })
        function close(e: Event) {
            if (!ref.current?.contains(e.target as Node) && !popupRef.current?.contains(e.target as Node)) set(false)
        }
        document.addEventListener('pointerdown', close)
        return () => document.removeEventListener('pointerdown', close)
    }, [open])
    return (
        <div
            className="actions"
            ref={ref}
            onKeyDown={(e) => {
                if (e.key === 'Escape' && open) {
                    set(false)
                    buttonRef.current?.focus({ preventScroll: true })
                }
            }}
        >
            <button
                ref={buttonRef}
                aria-label="Действия"
                aria-expanded={open}
                onClick={() => {
                    set(!open)
                    say('')
                }}
            >
                <Ellipsis />
            </button>
            {open && createPortal(
                <div ref={popupRef} className="pop cardActionsPopup">
                    <button
                        onClick={async () => {
                            const url = location.origin + '/wishlists/wishes/' + w.id
                            try {
                                await navigator.clipboard.writeText(url)
                                say('Ссылка скопирована')
                            } catch {
                                say(url)
                            }
                        }}
                    >
                        Поделиться
                    </button>
                    {guest ? (
                        <>
                            {!copies.some((x) => x.id === w.id) && (
                                <button
                                    onClick={() => {
                                        patch({ copies: [...copies, w] })
                                        say('Добавлено · Откройте «Закладки»')
                                    }}
                                >
                                    Добавить в свой вишлист
                                </button>
                            )}
                            {!booking && (
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={anon}
                                        onChange={(e) => anonymous(e.target.checked)}
                                    />{' '}
                                    Анонимно
                                </label>
                            )}
                            {(!booking || booking.user === 'Вы') && (
                                <button
                                    onClick={() => {
                                        book(w, anon)
                                        set(false)
                                    }}
                                >
                                    {booking ? 'Отменить бронь' : 'Забронировать'}
                                </button>
                            )}
                        </>
                    ) : (
                        <>
                            <Link to={'/wishlists/wishes/' + w.id + '/edit'}>Редактировать</Link>
                            {detail && (
                                <button
                                    className="danger"
                                    onClick={() => {
                                        set(false)
                                        dialog.current?.showModal()
                                    }}
                                >
                                    Удалить желание
                                </button>
                            )}
                        </>
                    )}
                    {message && <small role="status">{message}</small>}
                </div>,
                document.body,
            )}
            {detail && !guest && (
                <dialog ref={dialog}>
                    <h2>Удалить желание?</h2>
                    <p>Это действие нельзя отменить.</p>
                    <div className="line">
                        <button
                            className="cta"
                            onClick={() => {
                                finish(w, true)
                                nav('/wishlists?list=' + w.wishlistId, { replace: true })
                            }}
                        >
                            Да
                        </button>
                        <button onClick={() => dialog.current?.close()}>Отменить</button>
                    </div>
                </dialog>
            )}
        </div>
    )
}
export function Card({ w }: { w: Wish }) {
    return (
        <article className="tile" data-hover-card>
            <Art w={w} />
            <div className="caption">
                <small>{w.category}</small>
                <Link className="stretch" data-card-title data-card-focus to={'/wishlists/wishes/' + w.id}>
                    {w.title}
                </Link>
                <div className="line">
                    <strong>{money(w.price)}</strong>
                    <Actions w={w} />
                </div>
            </div>
        </article>
    )
}
export function Saved() {
    const { guest, wishes } = useVisible()
    const { saved, guestSaved, copies, patch } = useSocial()
    const [query, setQuery] = useState('')
    const allSaved = wishes.filter((w) => (guest ? guestSaved : saved).includes(w.id))
    const items = allSaved.filter(w => { const object = w.catalogId ? getCatalogObject(w.catalogId) : undefined; return matchesSearch(query, w.title, w.category, ...(object?.genres ?? []), ...(object?.themes ?? [])) })
    return (
        <section className={discovery.page}>
            <PageHeading title="Закладки" size="standard"
                search={<SearchField value={query} onChange={setQuery} label="Поиск по закладкам" />} />
            {items.length ? (
                <div className="tiles">
                    {items.map((w) => (
                        <Card key={w.id} w={w} />
                    ))}
                </div>
            ) : (
                <p role="status">{query.trim() ? 'Ничего не найдено.' : 'Откройте желание и нажмите на закладку, чтобы вернуться к нему позже.'}</p>
            )}
            {guest && !query.trim() && (
                <>
                    <h2>Мой вишлист</h2>
                    {copies.map((w) => (
                        <div key={w.id} className="box line">
                            <strong>{w.title}</strong>
                            {money(w.price)}
                            <button onClick={() => patch({ copies: copies.filter((x) => x.id !== w.id) })}>
                                Убрать
                            </button>
                        </div>
                    ))}
                </>
            )}
        </section>
    )
}
