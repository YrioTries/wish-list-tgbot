import { useState } from 'react'
import { TopicChip, TopicRail, topicCatalogLink } from '@/shared/ui/topic-chip/TopicChip'
import { Link } from 'react-router-dom'
import { catalogObjects, getCatalogObject, interestTags, rankCatalogGifts } from '@/entities/catalog'
import { demoFriendGifts, useGiftStore } from '@/entities/gift'
import s from '@/shared/ui/discovery/Discovery.module.css'

function Finder() {
    const [tags, setTags] = useState<string[]>([])
    const ranked = rankCatalogGifts(catalogObjects, tags)
    return (
        <section className={s.section}>
            <div className={s.panel}>
                <h2>Подобрать подарок</h2>
                <p className={s.muted}>
                    Выбери интересы того, кому ищешь подарок. У него необязательно должен быть профиль.
                </p>
                <TopicRail label="Интересы для подарка" wrap>
                    {interestTags.map((tag) => (
                        <TopicChip
                            key={tag}
                            label={tag}
                            pressed={tags.includes(tag)}
                            onClick={() =>
                                setTags((current) =>
                                    current.includes(tag)
                                        ? current.filter((item) => item !== tag)
                                        : [...current, tag],
                                )
                            }
                        />
                    ))}
                </TopicRail>
                <p className={s.notice}>
                    Демо учитывает только связи между интересами в небольшом каталоге. Реальной статистики
                    групп, пола и возрастов пока нет.
                </p>
            </div>
            {!tags.length ? (
                <p className={s.muted}>Выбери хотя бы один интерес, чтобы начать.</p>
            ) : ranked.length === 0 ? (
                <p className={s.panel}>Пока нет подходящих вариантов.</p>
            ) : (
                <div className={s.grid}>
                    {ranked.map(({ object, direct, indirect }) => (
                        <article className={s.card} key={object.id} data-hover-card>
                            <img className={s.image} src={object.image} alt="" loading="lazy" />
                            <div className={s.content}>
                                <h3>{object.title}</h3>
                                {direct.length > 0 && (
                                    <>
                                        <p>Прямое совпадение</p>
                                        <TopicRail wrap>
                                            {direct.map((tag) => (
                                                <TopicChip key={tag} label={tag} to={topicCatalogLink(tag)} />
                                            ))}
                                        </TopicRail>
                                    </>
                                )}
                                {indirect.length > 0 && (
                                    <>
                                        <p className={s.muted}>Связанные темы</p>
                                        <TopicRail wrap>
                                            {indirect.map((tag) => (
                                                <TopicChip key={tag} label={tag} to={topicCatalogLink(tag)} />
                                            ))}
                                        </TopicRail>
                                    </>
                                )}
                                <Link
                                    to={`/search?q=${encodeURIComponent(object.title)}`}
                                    className={s.button}
                                >
                                    Найти карточку
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </section>
    )
}

function ReservationDemo() {
    const [anonymous, setAnonymous] = useState(false)
    const reservations = useGiftStore((state) => state.reservations)
    const reserve = useGiftStore((state) => state.reserve)
    const cancel = useGiftStore((state) => state.cancel)
    return (
        <section className={s.section}>
            <div className={s.panel}>
                <h2>Желания друзей</h2>
                <p className={s.notice}>
                    Учебные профили и локальная бронь. Эти действия не уведомляют людей и не защищены от
                    одновременного бронирования на разных устройствах.
                </p>
                <label className={s.row}>
                    <input
                        type="checkbox"
                        checked={anonymous}
                        onChange={(event) => setAnonymous(event.target.checked)}
                    />{' '}
                    Забронировать анонимно
                </label>
            </div>
            <div className={s.grid}>
                {demoFriendGifts.map((gift) => {
                    const object = getCatalogObject(gift.catalogId)
                    const reservation = reservations.find((item) => item.giftId === gift.id)
                    if (!object) return null
                    return (
                        <article key={gift.id} className={s.card} data-hover-card>
                            <img src={object.image} alt="" className={s.image} />
                            <div className={s.content}>
                                <span className={s.muted}>Желание: {gift.owner} (демо)</span>
                                <h3>{object.title}</h3>
                                {reservation ? (
                                    <>
                                        <p className={s.success}>
                                            Забронировано тобой{reservation.anonymous ? ' анонимно' : ''}
                                        </p>
                                        <button
                                            type="button"
                                            className={s.button}
                                            onClick={() => cancel(gift.id)}
                                        >
                                            Отменить бронь
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        type="button"
                                        className={s.primary}
                                        onClick={() => reserve(gift.id, anonymous)}
                                    >
                                        Забронировать
                                    </button>
                                )}
                            </div>
                        </article>
                    )
                })}
            </div>
        </section>
    )
}
export function GiftsPage() {
    const [tab, setTab] = useState<'finder' | 'friends'>('finder')
    return (
        <section className={s.page}>
            <header className={s.heading}>
                <h1>Подарки</h1>
            </header>
            <div className={s.row}>
                <button
                    type="button"
                    className={s.button}
                    aria-pressed={tab === 'finder'}
                    onClick={() => setTab('finder')}
                >
                    Подобрать
                </button>
                <button
                    type="button"
                    className={s.button}
                    aria-pressed={tab === 'friends'}
                    onClick={() => setTab('friends')}
                >
                    Друзья и брони
                </button>
            </div>
            {tab === 'finder' ? <Finder /> : <ReservationDemo />}
        </section>
    )
}
