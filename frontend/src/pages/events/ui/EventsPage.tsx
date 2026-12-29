import { useHistoryStore } from "@/entities/activity-history/model/historyStore"
import { useAuthorizedMatches } from "@/entities/activity-history/model/useAuthorizedMatches"
import { actionLabels } from "@/entities/activity-history/model/historyModel"
import { useState } from 'react'
import { SearchField } from '@/shared/ui/search-bar/SearchBar'
import { matchesSearch } from '@/shared/lib/search/searchModel'
import { TopicChip, TopicRail, topicCatalogLink } from '@/shared/ui/topic-chip/TopicChip'
import { Link } from 'react-router-dom'
import { demoEvents, demoPeople, eventMatch, useActivityStore } from '@/entities/activity'
import type { EventDefinition } from '@/entities/activity'
import s from '@/shared/ui/discovery/Discovery.module.css'

function EventCard({ event }: { event: EventDefinition }) {
    const profile = useActivityStore((state) => state.profile)
    const activities = useActivityStore((state) => state.activities)
    const joined = useActivityStore((state) => state.joined.includes(event.id))
    const completed = useActivityStore((state) => state.completed.includes(event.id))
    const join = useActivityStore((state) => state.join)
    const leave = useActivityStore((state) => state.leave)
    const finish = useActivityStore((state) => state.finish)
    const contacts = useActivityStore((state) => state.contacts)
    const toggleContact = useActivityStore((state) => state.toggleContact)
    const [answer, setAnswer] = useState<number | null>(null)
    const [feedback, setFeedback] = useState('')
    const match = eventMatch(event, profile.interests, activities)
    const participants = useAuthorizedMatches(event.id)
    return (
        <article className={s.card} id={event.id} data-hover-card>
            <img className={s.image} src={event.image} alt="" loading="lazy" />
            <div className={s.content}>
                <h3>{event.title}</h3>
                <p>{event.description}</p>
                <TopicRail label="Интересы события" wrap>
                    {event.tags.map((tag) => (
                        <TopicChip key={tag} label={tag} to={topicCatalogLink(tag)} />
                    ))}
                </TopicRail>
                {match.actions.length > 0 && <p className={s.success}>Совпадает действие: {event.action}.</p>}
                {match.shared.length > 0 && (
                    <>
                        <p className={s.muted}>Общие темы</p>
                        <TopicRail wrap>
                            {match.shared.map((tag) => (
                                <TopicChip key={tag} label={tag} to={topicCatalogLink(tag)} />
                            ))}
                        </TopicRail>
                    </>
                )}
                {participants.length > 0 && <div className={s.section}>
                    <h3>Рекомендуемые участники</h3>
                    {participants.map(person=><div className={s.item+" "+s.navigationSurface} key={person.participantId}>
                        <div className={s.itemText}>
                            <strong>{person.displayName}</strong>
                            {person.sharedThemes.length>0&&<small>Общие темы: {person.sharedThemes.join(", ")}</small>}
                            {person.sharedActions.map((a,i)=><small key={i}>{actionLabels[a.kind]} · {a.title}</small>)}
                            {person.meeting&&<small>Тематическая встреча: {person.meeting.title}</small>}
                        </div>
                    </div>)}
                </div>}
                {completed ? (
                    <>
                        <p className={s.success}>Ивент пройден · {event.reward}</p>
                        <div className={s.section}>
                            {demoPeople
                                .filter((person) => person.eventId === event.id)
                                .map((person) => (
                                    <div key={person.id} className={s.item + " " + s.navigationSurface}>
                                        <div className={s.itemText}>
                                            <strong>{person.name}</strong>
                                            <small>Демо-участник</small>
                                        </div>
                                        <button
                                            type="button"
                                            className={s.button}
                                            aria-pressed={contacts.includes(person.id)}
                                            onClick={() => toggleContact(person.id)}
                                        >
                                            {contacts.includes(person.id) ? 'В круге ✓' : 'В круг общения'}
                                        </button>
                                    </div>
                                ))}
                        </div>
                    </>
                ) : joined ? (
                    <div className={s.section}>
                        <p>{event.question}</p>
                        <div role="group" aria-label="Ответы" className={s.chips}>
                            {event.answers.map((option, i) => (
                                <button
                                    type="button"
                                    key={option}
                                    className={s.button}
                                    aria-pressed={answer === i}
                                    onClick={() => {
                                        setAnswer(i)
                                        setFeedback('')
                                    }}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                        {feedback && (
                            <p className={s.notice + " " + s.navigationSurface} role="status">
                                {feedback}
                            </p>
                        )}
                        <button
                            className={s.primary}
                            type="button"
                            disabled={answer === null}
                            onClick={() => {
                                if (answer !== null && !finish(event, answer))
                                    setFeedback('Пока неверно. Попробуй другую подсказку.')
                            }}
                        >
                            Проверить ответ
                        </button>
                        <button
                            type="button"
                            className={s.button}
                            onClick={() => {
                                leave(event.id)
                                setAnswer(null)
                                setFeedback('')
                            }}
                        >
                            Выйти из ивента
                        </button>
                    </div>
                ) : (
                    <button className={s.primary} type="button" onClick={() => join(event.id)}>
                        Вступить
                    </button>
                )}
            </div>
        </article>
    )
}

export function EventsPage() {
    const [query, setQuery] = useState('')
    const interests = useActivityStore((state) => state.profile.interests)
    const activities = useActivityStore((state) => state.activities)
    const personalize = useHistoryStore(s=>s.personalization)
    const sorted = demoEvents.filter(event => matchesSearch(query, event.title, event.description, ...event.tags))
    if(personalize)sorted.sort((a,b)=>eventMatch(b,interests,activities).score-eventMatch(a,interests,activities).score)
    return (
        <section className={s.page}>
            <header className={s.heading}>
                <div>
                    <h1>События</h1>
                    <p>Авторские приключения по интересам и отмеченным действиям.</p>
                </div>
                <Link className={s.button} to="/profile?edit=1">
                    Мои интересы
                </Link>
            </header>
            <SearchField value={query} onChange={setQuery} label="Поиск по событиям" />
            <p className={s.notice + " " + s.navigationSurface}>
                Демо: сценарии проходят локально, в одиночку. Реальные группы, совместные решения и подбор
                людей с такими же действиями будут работать после серверной интеграции.
            </p>
            {!sorted.length && <p role="status">Ничего не найдено.</p>}
            <div className={s.grid}>
                {sorted.map((event) => (
                    <EventCard key={event.id} event={event} />
                ))}
            </div>
        </section>
    )
}
