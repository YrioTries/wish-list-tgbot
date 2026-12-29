import { SearchField } from '@/shared/ui/search-bar/SearchBar'
import { matchesSearch } from '@/shared/lib/search/searchModel'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getCatalogObject } from '@/entities/catalog'
import { useActivityStore } from '@/entities/activity'
import s from '@/shared/ui/discovery/Discovery.module.css'

import { quizzes, type Quiz } from '@/entities/activity/model/quizzes'
function QuizCard({ quiz }: { quiz: Quiz }) {
    const save = useActivityStore((state) => state.saveQuizResult)
    const best = useActivityStore((state) => state.quizResults[quiz.id])
    const [answers, setAnswers] = useState<Record<number, number>>({})
    const [result, setResult] = useState<number | null>(null)
    const object = getCatalogObject(quiz.catalogId)
    if (!object) return null
    return (
        <article className={s.panel} id={quiz.id}>
            <h2>{quiz.title}</h2>
            <p className={s.muted}>Карточка: {object.title}</p>
            {best !== undefined && (
                <p className={s.success}>
                    Лучший результат: {best}/{quiz.questions.length}
                </p>
            )}
            {quiz.questions.map((question, index) => (
                <fieldset
                    key={question.text}
                    className={s.section}
                    style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
                >
                    <legend>
                        {index + 1}. {question.text}
                    </legend>
                    <div className={s.row}>
                        {question.options.map((option, i) => (
                            <label className={s.row} key={option}>
                                <input
                                    type="radio"
                                    name={`${quiz.id}-${index}`}
                                    value={i}
                                    checked={answers[index] === i}
                                    disabled={result !== null}
                                    onChange={() => setAnswers((current) => ({ ...current, [index]: i }))}
                                />
                                {option}
                            </label>
                        ))}
                    </div>
                </fieldset>
            ))}
            {result === null ? (
                <button
                    className={s.primary}
                    type="button"
                    disabled={Object.keys(answers).length !== quiz.questions.length}
                    onClick={() => {
                        const score = quiz.questions.filter((q, i) => answers[i] === q.correct).length
                        save(quiz.id, score)
                        setResult(score)
                    }}
                >
                    Проверить
                </button>
            ) : (
                <>
                    <p role="status" className={s.success}>
                        Результат: {result}/{quiz.questions.length}
                    </p>
                    <button
                        className={s.button}
                        type="button"
                        onClick={() => {
                            setResult(null)
                            setAnswers({})
                        }}
                    >
                        Пройти заново
                    </button>
                </>
            )}
        </article>
    )
}
export function TestsPage() {
    const [query, setQuery] = useState('')
    const visible = quizzes.filter(q => { const object = getCatalogObject(q.catalogId); return matchesSearch(query, q.title, object?.title, object?.category, ...(object?.tags ?? [])) })
    return (
        <section className={s.page}>
            <header className={s.heading}>
                <div>
                    <h1>Тесты</h1>
                    <p>Необязательные задания по официальным карточкам.</p>
                </div>
                <Link className={s.button} to="/catalog">
                    Каталог
                </Link>
            </header>
            <SearchField value={query} onChange={setQuery} label="Поиск по тестам" />
            {!visible.length && <p role="status">Ничего не найдено.</p>}
            <div className={s.grid}>
                {visible.map((quiz) => (
                    <QuizCard key={quiz.id} quiz={quiz} />
                ))}
            </div>
        </section>
    )
}
