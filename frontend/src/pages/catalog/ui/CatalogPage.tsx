import { useSocial } from '@/features/social/store'
import { TopicChip, TopicRail } from '@/shared/ui/topic-chip/TopicChip'
import { series } from '@/features/social/series'
import { ArrowRight, ArrowLeft, Search, Plus } from 'lucide-react'
import { useRef } from 'react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { catalogObjects, findCatalog, interestTags } from '@/entities/catalog'
import {
    DEFAULT_WISHLIST_ID,
    preferredWishlist,
    toWishDraft,
    useWishes,
    useWishStore,
    wishlistIdOf,
} from '@/entities/wish'
import { useActivityStore } from '@/entities/activity'
import s from '@/shared/ui/discovery/Discovery.module.css'

// Fixture order until the catalog API provides popularity statistics.
const popularity = [
    'cat-lost',
    'cat-romance',
    'cat-dark',
    'cat-sword',
    'cat-cottage',
    'cat-club',
    'cat-chess',
    'cat-grim',
    'cat-tea',
    'cat-ruins',
]
export function CatalogPage() {
    const [params, setParams] = useSearchParams()
    const query = params.get('q') ?? ''
    const tag = interestTags.find((interest) => interest === params.get('interest')) ?? ''
    const franchise = series.find((item) => item.name === params.get('franchise'))?.name ?? ''
    function updateFilter(key: string, value: string) {
        setParams(
            (previous) => {
                const next = new URLSearchParams(previous)
                if (value) next.set(key, value)
                else next.delete(key)
                return next
            },
            { replace: true },
        )
    }
    const [listId, setListId] = useState(() => params.get('list') ?? DEFAULT_WISHLIST_ID)
    const [message, setMessage] = useState('')
    const [proposalOpen, setProposalOpen] = useState(params.has('propose'))
    const [title, setTitle] = useState(params.get('propose') ?? '')
    const [category, setCategory] = useState('')
    const [description, setDescription] = useState('')
    const [proposalError, setProposalError] = useState('')
    const lists = useWishStore((state) => state.lists)
    const addWish = useWishStore((state) => state.addWish)
    const wishes = useWishes()
    const activities = useActivityStore((state) => state.activities)
    const mark = useActivityStore((state) => state.markActivity)
    const unmark = useActivityStore((state) => state.unmarkActivity)
    const propose = useActivityStore((state) => state.propose)
    const proposals = useActivityStore((state) => state.proposals)
    const selected = lists.some((item) => item.id === listId)
        ? listId
        : (preferredWishlist(lists)?.id ?? DEFAULT_WISHLIST_ID)
    const [kind, choose] = useState('')
    const interests = useActivityStore((s) => s.profile.interests)
    const favorites = useSocial((s) => s.franchises)
    const rail = useRef<HTMLDivElement>(null)
    const objects = findCatalog(catalogObjects, query, tag).filter(
        (o) =>
            (!kind || o.category === kind) &&
            (!franchise || series.some((f) => f.name === franchise && f.ids.includes(o.id))),
    )
    const owned = new Set(wishes.map((w) => w.catalogId))
    const liked = catalogObjects.filter(
        (o) => owned.has(o.id) || activities.some((a) => a.catalogId === o.id),
    )
    function score(o: (typeof catalogObjects)[number]) {
        return (
            (series.some((f) => favorites.includes(f.name) && f.ids.includes(o.id)) ? 8 : 0) +
            o.tags.reduce(
                (sum, t) =>
                    sum + (interests.includes(t) ? 3 : 0) + liked.filter((x) => x.tags.includes(t)).length,
                0,
            ) +
            wishes.filter((w) => w.category === o.category).length
        )
    }
    const recommended = objects
        .filter(
            (o) =>
                !owned.has(o.id) &&
                !wishes.some((w) => w.title === o.title) &&
                !activities.some((a) => a.catalogId === o.id),
        )
        .sort((a, b) => score(b) - score(a))
        .slice(0, 6)
    const browse = !query && !tag && !franchise && !kind
    const popular = objects
        .filter((o) => !recommended.includes(o))
        .sort((a, b) => popularity.indexOf(a.id) - popularity.indexOf(b.id))
    const [selectedId, open] = useState('')
    const focus = objects.find((o) => o.id === selectedId)
    const modal = useRef<HTMLDialogElement>(null)
    function tile(o: (typeof objects)[number]) {
        return (
            <button
                className="object"
                key={o.id}
                onClick={() => {
                    open(o.id)
                    modal.current?.showModal()
                }}
            >
                <img src={o.image} alt="" />
                <span>
                    <small>{o.category}</small>
                    <b>{o.title}</b>
                </span>
            </button>
        )
    }
    return (
        <section className={s.page}>
            <header className={s.heading}>
                <div>
                    <h1>Каталог</h1>
                </div>
                <button className={s.primary} type="button" onClick={() => setProposalOpen(!proposalOpen)}>
                    <Plus size={16} /> Предложить
                </button>
            </header>
            {proposalOpen && (
                <form
                    className={s.panel}
                    onSubmit={(event) => {
                        event.preventDefault()
                        if (!propose({ title, category, description })) {
                            setProposalError('Проверь поля: название должно быть уникальным.')
                            return
                        }
                        setTitle('')
                        setCategory('')
                        setDescription('')
                        setProposalError('')
                        setProposalOpen(false)
                        setMessage('Предложение сохранено локально. На сервер модерации ещё не отправлено.')
                    }}
                >
                    <h2>Предложение официальной карточки</h2>
                    <div className={s.formGrid}>
                        <label className={s.field}>
                            Название
                            <input
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                                required
                                maxLength={120}
                            />
                        </label>
                        <label className={s.field}>
                            Категория
                            <input
                                value={category}
                                onChange={(event) => setCategory(event.target.value)}
                                required
                                maxLength={60}
                            />
                        </label>
                    </div>
                    <label className={s.field}>
                        Описание
                        <textarea
                            value={description}
                            onChange={(event) => setDescription(event.target.value)}
                            maxLength={1000}
                            rows={3}
                        />
                    </label>
                    {proposalError && (
                        <p role="alert" className={s.error}>
                            {proposalError}
                        </p>
                    )}
                    <div className={s.row}>
                        <button type="submit" className={s.primary}>
                            Сохранить предложение
                        </button>
                        <button type="button" className={s.button} onClick={() => setProposalOpen(false)}>
                            Отмена
                        </button>
                    </div>
                </form>
            )}
            <div className="catalogSearch">
                <Search size={19} />
                <input
                    aria-label="Поиск по каталогу"
                    placeholder="Название, жанр или интерес"
                    type="search"
                    value={query}
                    onChange={(e) => updateFilter('q', e.target.value)}
                />
            </div>
            <div className="chips">
                {['', ...new Set(catalogObjects.map((o) => o.category))].map((k) => (
                    <button key={k} aria-pressed={kind === k} onClick={() => choose(k)}>
                        {k || 'Все'}
                    </button>
                ))}
            </div>
            <section className="stack">
                <h2>Интересы</h2>
                <TopicRail label="Фильтр по интересам">
                    <TopicChip
                        label="Все интересы"
                        pressed={!tag}
                        onClick={() => updateFilter('interest', '')}
                    />
                    {interestTags.map((interest) => (
                        <TopicChip
                            key={interest}
                            label={interest}
                            pressed={interest === tag}
                            onClick={() => updateFilter('interest', interest === tag ? '' : interest)}
                        />
                    ))}
                </TopicRail>
            </section>
            {message && <p role="status">{message}</p>}
            {browse && recommended.length > 0 && (
                <div className="stack">
                    <div className="line">
                        <h2>Может вам понравиться</h2>
                        <div className="spacer" />
                        {[-1, 1].map((n) => (
                            <button
                                key={n}
                                className="step"
                                aria-label={n === 1 ? 'Дальше' : 'Назад'}
                                onClick={() =>
                                    rail.current?.scrollBy({
                                        left: n * rail.current.clientWidth * 0.8,
                                        behavior: 'smooth',
                                    })
                                }
                            >
                                {n === 1 ? <ArrowRight /> : <ArrowLeft />}
                            </button>
                        ))}
                    </div>
                    <div className="rail" ref={rail}>
                        {recommended.map(tile)}
                    </div>
                </div>
            )}
            <section className="stack">
                <h2>Франшизы</h2>
                <TopicRail label="Фильтр по франшизам">
                    {series.map((f) => (
                        <TopicChip
                            key={f.name}
                            kind="franchise"
                            label={f.name}
                            pressed={franchise === f.name}
                            onClick={() => updateFilter('franchise', franchise === f.name ? '' : f.name)}
                        />
                    ))}
                </TopicRail>
            </section>
            {!objects.length && <p>Ничего не найдено</p>}
            {(!browse || popular.length > 0) && (
                <section className="stack">
                    <h2>{browse ? 'Популярное' : 'Результаты'}</h2>
                    <div className="tiles">{(browse ? popular : objects).map(tile)}</div>
                </section>
            )}
            <dialog className="catalogModal" ref={modal}>
                <button onClick={() => modal.current?.close()}>Закрыть ×</button>
                {focus && (
                    <label className={s.field}>
                        Вишлист
                        <select value={selected} onChange={(e) => setListId(e.target.value)}>
                            {lists.map((l) => (
                                <option key={l.id} value={l.id}>
                                    {l.title}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                {[focus].map((object) => {
                    if (!object) return null
                    const existing = wishes.find(
                        (wish) => wish.catalogId === object.id && wishlistIdOf(wish) === selected,
                    )
                    const marked = activities.some((activity) => activity.catalogId === object.id)
                    return (
                        <article className={s.card} key={object.id}>
                            <img className={s.image} src={object.image} alt="" loading="lazy" />
                            <div className={s.content}>
                                <span className={s.muted}>{object.category}</span>
                                <h3>{object.title}</h3>
                                <p>{object.description}</p>
                                <TopicRail label="Интересы карточки" wrap>
                                    {object.tags.map((item) => (
                                        <TopicChip
                                            key={item}
                                            label={item}
                                            onClick={() => {
                                                modal.current?.close()
                                                updateFilter('interest', item)
                                            }}
                                        />
                                    ))}
                                </TopicRail>
                                {existing ? (
                                    <Link className={s.button} to={`/wishlists/wishes/${existing.id}`}>
                                        В списке · открыть
                                    </Link>
                                ) : (
                                    <button
                                        className={s.primary}
                                        type="button"
                                        onClick={() => {
                                            const id = addWish(
                                                {
                                                    ...toWishDraft(),
                                                    title: object.title,
                                                    category: object.category,
                                                },
                                                selected,
                                                object.id,
                                            )
                                            setMessage(
                                                id
                                                    ? `«${object.title}» добавлено в список.`
                                                    : 'Не удалось добавить карточку.',
                                            )
                                        }}
                                    >
                                        + В вишлист
                                    </button>
                                )}
                                <button
                                    className={s.button}
                                    type="button"
                                    aria-pressed={marked}
                                    onClick={() => (marked ? unmark(object.id) : mark(object.id))}
                                >
                                    {marked ? `${object.action} ✓` : object.action}
                                </button>
                            </div>
                        </article>
                    )
                })}
            </dialog>
            {proposals.length > 0 && (
                <section className={s.panel}>
                    <h2>Мои предложения</h2>
                    <ul className={s.list}>
                        {proposals.map((item) => (
                            <li className={s.item} key={item.id}>
                                <strong>{item.title}</strong>
                                <span className={s.tag}>Локальный черновик</span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </section>
    )
}
