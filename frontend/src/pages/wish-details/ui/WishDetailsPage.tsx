import { recordAction } from "@/entities/activity-history/model/historyStore"
import { Link, useParams } from 'react-router-dom'
import { useRef, useState, useEffect } from 'react'
import { ArrowLeft, Send, Check, Pencil } from 'lucide-react'
import { useSocial, useVisible, type WishComment } from '@/features/social/store'
import { Save, Actions, Art, money } from '@/features/social/Cards'
import { priorities, isWebUrl, wishlistIdOf } from '@/entities/wish'
import { getCatalogObject } from '@/entities/catalog'
import styles from './WishDetailsPage.module.css'

const noComments: WishComment[] = []

function Discussion({ wishId }: { wishId: string }) {
    const comments = useSocial((state) => state.wishComments[wishId] ?? noComments)
    const addComment = useSocial((state) => state.addWishComment)
    const [text, setText] = useState('')
    return (
        <section className={styles.discussion} aria-labelledby="wish-discussion">
            <h2 id="wish-discussion">
                Обсуждение <span className={styles.commentCount}>{comments.length}</span>
            </h2>
            {comments.length ? (
                <ul className={styles.comments} aria-label="Комментарии">
                    {comments.map((comment) => (
                        <li key={comment.id} className={styles.comment}>
                            <strong>{comment.author === 'owner' ? 'Автор желания' : 'Гость'}</strong>
                            <p>{comment.text}</p>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className={styles.muted}>Пока нет комментариев.</p>
            )}
            <form
                className={styles.commentForm}
                onSubmit={(event) => {
                    event.preventDefault()
                    if (addComment(wishId, text)) setText('')
                }}
            >
                <textarea
                    aria-label="Комментарий"
                    placeholder="Написать комментарий…"
                    maxLength={1000}
                    rows={2}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                />
                <button className="cta" type="submit" disabled={!text.trim()}>
                    <Send size={16} aria-hidden="true" /> Отправить
                </button>
            </form>
            <small>Демо: комментарии сохраняются на этом устройстве.</small>
        </section>
    )
}

export function WishDetailsPage() {
    const { wishId } = useParams()
    const { guest, wishes, lists } = useVisible()
    const finish = useSocial((state) => state.finish)
    const dialog = useRef<HTMLDialogElement>(null)
    const w = wishes.find((x) => x.id === wishId)
    useEffect(()=>{
        if(w&&!guest&&!/^\d+$/.test(w.id))recordAction({kind:"view",objectId:w.catalogId??w.id,objectType:w.catalogId?"catalog":"wish",title:w.title,scope:"private"})
    },[w?.id,w?.catalogId,guest])
    if (!w) return <Link to="/wishlists">Желание недоступно · К спискам</Link>
    const wanted = w.status === 'wanted'
    const obj = getCatalogObject(w.catalogId)
    const list = lists.find((l) => l.id === wishlistIdOf(w))
    const back = '/wishlists?list=' + encodeURIComponent(wishlistIdOf(w))

    return (
        <section className="detail" aria-label="Желание">
            <div className={styles.visual}>
                <Art w={w} />
                <Link className={styles.back} to={back} aria-label="Вернуться в вишлист" data-native-back-fallback>
                    <ArrowLeft size={22} aria-hidden="true" />
                </Link>
            </div>
            <div className={styles.rightColumn}>
                <div className={'box stack ' + styles.infoPanel}>
                    <header className={styles.heading}>
                        <h1>{w.title}</h1>
                        <div className={styles.actions}>
                            <Save id={w.id} />
                            <Actions w={w} detail />
                        </div>
                    </header>
                    <small className={styles.metadata}>
                        <span className={styles.categoryChip}>{w.category}</span>
                        <span className={styles.statusChip}>{wanted ? 'В списке' : 'Получено'}</span>
                    </small>
                    <h2>{money(w.price)}</h2>
                    <p>Приоритет · {priorities[w.priority ?? 'normal']}</p>
                    {w.url && isWebUrl(w.url) && (
                        <a className="cta" href={w.url} target="_blank" rel="noreferrer">
                            Перейти в магазин ↗
                        </a>
                    )}
                    {obj && (
                        <Link to={'/catalog?q=' + encodeURIComponent(obj.title)}>
                            Каталог · {obj.title} ↗
                        </Link>
                    )}
                    {list && (
                        <Link className={styles.listLink} to={back}>
                            Вишлист · {list.title}
                        </Link>
                    )}
                    {!guest && (
                        <>
                            <div className={styles.receiveBar}>
                                <button
                                    className="cta"
                                    onClick={() => { if (wanted) dialog.current?.showModal(); else void finish(w, false) }}
                                >
                                    <Check className={styles.receiveIcon} size={19} aria-hidden="true" />
                                    {wanted ? 'Отметить как полученное' : 'Вернуть в желания'}
                                </button>
                            </div>
                            <dialog ref={dialog}>
                                <h2>Отметить желание как полученное?</h2>
                                <div className="line">
                                    <button
                                        className="cta"
                                        onClick={async () => {
                                            if (await finish(w, false)) dialog.current?.close()
                                        }}
                                    >
                                        Да
                                    </button>
                                    <button onClick={() => dialog.current?.close()}>Отменить</button>
                                </div>
                            </dialog>
                        </>
                    )}
                </div>
                <div className={'box ' + styles.conversation}>
                    <section className={styles.note} aria-labelledby="wish-author-note">
                        <div className={styles.noteHeading}>
                            <h2 id="wish-author-note">Заметка автора</h2>
                            {!guest && (
                                <Link
                                    className={styles.noteEdit}
                                    aria-label="Редактировать заметку"
                                    to={'/wishlists/wishes/' + w.id + '/edit'}
                                >
                                    <Pencil size={18} />
                                </Link>
                            )}
                        </div>
                        {w.note?.trim() ? <p>{w.note}</p> : <p className={styles.muted}>Заметки пока нет.</p>}
                    </section>
                    <Discussion key={w.id} wishId={w.id} />
                </div>
            </div>
        </section>
    )
}
