import { useState } from 'react'
import { catalogObjects, getCatalogObject } from '@/entities/catalog'
import { collectionText, tiers, useCollectionStore } from '@/entities/collection'
import type { Collection, Tier } from '@/entities/collection'
import { useWishes } from '@/entities/wish'
import s from '@/shared/ui/discovery/Discovery.module.css'

function Editor({ collection, onClose }: { collection: Collection; onClose: () => void }) {
    const rename = useCollectionStore((state) => state.rename)
    const remove = useCollectionStore((state) => state.remove)
    const add = useCollectionStore((state) => state.addItem)
    const removeItem = useCollectionStore((state) => state.removeItem)
    const move = useCollectionStore((state) => state.moveItem)
    const setTier = useCollectionStore((state) => state.setTier)
    const wishes = useWishes()
    const [title, setTitle] = useState(collection.title)
    const [chosen, setChosen] = useState('')
    const [status, setStatus] = useState('')
    const [confirm, setConfirm] = useState(false)
    const [showExport, setShowExport] = useState(false)
    const acquired = collection.items.filter((item) =>
        wishes.some((wish) => wish.catalogId === item.catalogId && wish.status === 'purchased'),
    ).length
    const text = collectionText(collection, (id) => getCatalogObject(id)?.title ?? id)
    return (
        <section className={s.panel}>
            <div className={s.heading}>
                <h2>{collection.title}</h2>
                <button className={s.button} type="button" onClick={onClose}>
                    Закрыть
                </button>
            </div>
            <form
                className={s.row}
                onSubmit={(event) => {
                    event.preventDefault()
                    setStatus(
                        rename(collection.id, title)
                            ? 'Название сохранено.'
                            : 'Введите название до 80 символов.',
                    )
                }}
            >
                <label className={s.field} style={{ flex: 1, minWidth: 160 }}>
                    Название
                    <input
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        required
                        maxLength={80}
                    />
                </label>
                <button type="submit" className={s.button}>
                    Сохранить
                </button>
            </form>
            <div className={s.row}>
                <label className={s.field} style={{ flex: 1, minWidth: 160 }}>
                    Добавить карточку
                    <select value={chosen} onChange={(event) => setChosen(event.target.value)}>
                        <option value="">Выбери из каталога</option>
                        {catalogObjects
                            .filter(
                                (object) => !collection.items.some((item) => item.catalogId === object.id),
                            )
                            .map((object) => (
                                <option key={object.id} value={object.id}>
                                    {object.title}
                                </option>
                            ))}
                    </select>
                </label>
                <button
                    className={s.primary}
                    type="button"
                    disabled={!chosen || collection.items.some((item) => item.catalogId === chosen)}
                    onClick={() => {
                        add(collection.id, chosen)
                        setChosen('')
                    }}
                >
                    Добавить
                </button>
            </div>
            {collection.kind === 'bundle' ? (
                <>
                    <p className={s.muted}>
                        Приобретено (по связанным личным желаниям): {acquired}/{collection.items.length}
                    </p>
                    <ol className={s.list}>
                        {collection.items.map((item, index) => {
                            const object = getCatalogObject(item.catalogId)
                            return (
                                object && (
                                    <li className={s.item} key={item.catalogId}>
                                        <span>{index + 1}.</span>
                                        <img src={object.image} alt="" />
                                        <div className={s.itemText}>
                                            <strong>{object.title}</strong>
                                            <small>{object.category}</small>
                                        </div>
                                        <div className={s.row}>
                                            <button
                                                type="button"
                                                className={s.button}
                                                disabled={index === 0}
                                                aria-label={`Выше: ${object.title}`}
                                                onClick={() => move(collection.id, item.catalogId, -1)}
                                            >
                                                ↑
                                            </button>
                                            <button
                                                type="button"
                                                className={s.button}
                                                disabled={index === collection.items.length - 1}
                                                aria-label={`Ниже: ${object.title}`}
                                                onClick={() => move(collection.id, item.catalogId, 1)}
                                            >
                                                ↓
                                            </button>
                                            <button
                                                type="button"
                                                className={s.danger}
                                                onClick={() => removeItem(collection.id, item.catalogId)}
                                            >
                                                Убрать
                                            </button>
                                        </div>
                                    </li>
                                )
                            )
                        })}
                    </ol>
                </>
            ) : (
                <div className={s.section}>
                    {tiers.map((tier) => (
                        <div key={tier} className={s.tier}>
                            <div className={s.tierLabel}>{tier}</div>
                            <div className={s.tierBody}>
                                {collection.items
                                    .filter((item) => item.tier === tier)
                                    .map((item) => {
                                        const object = getCatalogObject(item.catalogId)
                                        return (
                                            object && (
                                                <div className={s.tierTile} key={item.catalogId}>
                                                    <img src={object.image} alt="" />
                                                    <strong>{object.title}</strong>
                                                    <select
                                                        className={s.control}
                                                        aria-label={`Тир: ${object.title}`}
                                                        value={item.tier}
                                                        onChange={(event) =>
                                                            setTier(
                                                                collection.id,
                                                                item.catalogId,
                                                                event.target.value as Tier,
                                                            )
                                                        }
                                                    >
                                                        {tiers.map((value) => (
                                                            <option key={value} value={value}>
                                                                {value}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <button
                                                        type="button"
                                                        className={s.button}
                                                        onClick={() =>
                                                            removeItem(collection.id, item.catalogId)
                                                        }
                                                    >
                                                        Убрать
                                                    </button>
                                                </div>
                                            )
                                        )
                                    })}
                            </div>
                        </div>
                    ))}
                </div>
            )}
            <div className={s.row}>
                <button
                    className={s.primary}
                    type="button"
                    onClick={async () => {
                        setShowExport(true)
                        try {
                            await navigator.clipboard.writeText(text)
                            setStatus('Текст скопирован.')
                        } catch {
                            setStatus('Скопируй текст из поля ниже.')
                        }
                    }}
                >
                    Поделиться текстом
                </button>
                <button type="button" className={s.danger} onClick={() => setConfirm(true)}>
                    Удалить
                </button>
            </div>
            {status && (
                <p role="status" className={s.muted}>
                    {status}
                </p>
            )}
            {showExport && (
                <label className={s.field}>
                    Текст для отправки
                    <textarea
                        value={text}
                        readOnly
                        rows={5}
                        onFocus={(event) => event.currentTarget.select()}
                    />
                </label>
            )}
            {confirm && (
                <div className={s.row}>
                    <p>Удалить подборку?</p>
                    <button
                        className={s.danger}
                        type="button"
                        onClick={() => {
                            remove(collection.id)
                            onClose()
                        }}
                    >
                        Да
                    </button>
                    <button className={s.button} type="button" onClick={() => setConfirm(false)}>
                        Отмена
                    </button>
                </div>
            )}
        </section>
    )
}

export function CollectionsPage() {
    const collections = useCollectionStore((state) => state.collections)
    const create = useCollectionStore((state) => state.createCollection)
    const [title, setTitle] = useState('')
    const [kind, setKind] = useState<Collection['kind']>('bundle')
    const [selected, setSelected] = useState('')
    const [error, setError] = useState('')
    const current = collections.find((item) => item.id === selected)
    return (
        <section className={s.page}>
            <header className={s.heading}>
                <div>
                    <h1>Подборки и тирлисты</h1>
                    <p>Собирай официальные карточки в последовательности или рейтинги.</p>
                </div>
            </header>
            <form
                className={s.panel}
                onSubmit={(event) => {
                    event.preventDefault()
                    const id = create(title, kind)
                    if (!id) {
                        setError('Введите название до 80 символов.')
                        return
                    }
                    setTitle('')
                    setError('')
                    setSelected(id)
                }}
            >
                <div className={s.formGrid}>
                    <label className={s.field}>
                        Название
                        <input
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            maxLength={80}
                            required
                            placeholder="Например, порядок чтения"
                        />
                    </label>
                    <label className={s.field}>
                        Формат
                        <select
                            value={kind}
                            onChange={(event) => setKind(event.target.value as Collection['kind'])}
                        >
                            <option value="bundle">Последовательность</option>
                            <option value="tierlist">Тирлист</option>
                        </select>
                    </label>
                </div>
                {error && (
                    <p role="alert" className={s.error}>
                        {error}
                    </p>
                )}
                <button className={s.primary} type="submit">
                    Создать
                </button>
            </form>
            {collections.length > 0 && (
                <div className={s.grid}>
                    {collections.map((item) => (
                        <article className={s.panel} key={item.id} id={item.id} data-hover-card>
                            <h3>{item.title}</h3>
                            <span className={s.muted}>
                                {item.kind === 'bundle' ? 'Подборка' : 'Тирлист'} · {item.items.length}{' '}
                                карточек
                            </span>
                            <button
                                type="button"
                                className={s.button}
                                aria-pressed={selected === item.id}
                                onClick={() => setSelected(item.id)}
                            >
                                Открыть
                            </button>
                        </article>
                    ))}
                </div>
            )}
            {current && <Editor key={current.id} collection={current} onClose={() => setSelected('')} />}
        </section>
    )
}
