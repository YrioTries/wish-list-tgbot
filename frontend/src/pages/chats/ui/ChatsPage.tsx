import { useState } from 'react'
import { SearchField } from '@/shared/ui/search-bar/SearchBar'
import { matchesSearch } from '@/shared/lib/search/searchModel'
import { Link } from 'react-router-dom'
import { demoPeople, useActivityStore } from '@/entities/activity'
import s from '@/shared/ui/discovery/Discovery.module.css'
export function ChatsPage() {
    const contacts = useActivityStore((state) => state.contacts)
    const [query, setQuery] = useState('')
    const visible = demoPeople.filter(p => contacts.includes(p.id) && matchesSearch(query, p.name, ...p.interests))
    const toggle = useActivityStore((state) => state.toggleContact)
    return (
        <section className={s.page}>
            <header className={s.heading}>
                <div>
                    <h1>Круг общения</h1>
                    <p>Знакомства после совместных интересов.</p>
                </div>
                <Link to="/events" className={s.button}>
                    К ивентам
                </Link>
            </header>
            <SearchField value={query} onChange={setQuery} label="Поиск по контактам" />
            <p className={s.notice}>
                В прототипе можно сохранить демонстрационного участника после ивента. Сообщения, приглашения и
                реальные пользователи будут подключены отдельно.
            </p>
            <section className={s.panel}>
                <h2>Мои контакты (демо)</h2>
                {visible.length === 0 ? (
                    <p className={s.muted}>{query.trim() ? 'Ничего не найдено.' : 'Пока никого нет.'}</p>
                ) : (
                    <ul className={s.list}>
                        {visible
                            .map((person) => (
                                <li className={s.item} key={person.id}>
                                    <div className={s.itemText}>
                                        <strong>{person.name}</strong>
                                        <small>{person.interests.join(', ')}</small>
                                    </div>
                                    <button
                                        className={s.button}
                                        type="button"
                                        onClick={() => toggle(person.id)}
                                    >
                                        Убрать
                                    </button>
                                </li>
                            ))}
                    </ul>
                )}
            </section>
        </section>
    )
}
