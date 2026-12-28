import { Link } from 'react-router-dom'
import { demoPeople, useActivityStore } from '@/entities/activity'
import s from '@/shared/ui/discovery/Discovery.module.css'
export function ChatsPage() {
    const contacts = useActivityStore((state) => state.contacts)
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
            <p className={s.notice}>
                В прототипе можно сохранить демонстрационного участника после ивента. Сообщения, приглашения и
                реальные пользователи будут подключены отдельно.
            </p>
            <section className={s.panel}>
                <h2>Мои контакты (демо)</h2>
                {contacts.length === 0 ? (
                    <p className={s.muted}>Пока никого нет.</p>
                ) : (
                    <ul className={s.list}>
                        {demoPeople
                            .filter((person) => contacts.includes(person.id))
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
