import { SearchField } from '@/shared/ui/search-bar/SearchBar'
import { readPhoto } from '@/features/social/store'
import { catalogObjects, findCatalog } from '@/entities/catalog'
import { useRef, useState } from 'react'
import { ChevronDown, ImagePlus } from 'lucide-react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { priorities, toWishDraft, validateWishDraft } from '@/entities/wish'
import type { Wish, WishDraft, WishErrors, WishPriority } from '@/entities/wish'
import styles from './WishForm.module.css'

interface WishFormProps {
    wish?: Wish
    compact?: boolean
    onSave: (draft: WishDraft, catalogId?: string) => boolean | Promise<boolean>
    cancelTo: string
}

export function WishForm({ wish, compact = false, onSave, cancelTo }: WishFormProps) {
    const [draft, setDraft] = useState(() => toWishDraft(wish))
    const [errors, setErrors] = useState<WishErrors>({})
    const [saveError, setSaveError] = useState(false)
    const additional = useRef<HTMLDetailsElement>(null)

    const [linked, link] = useState('')
    const [busy, wait] = useState(false)
    const [query, setQuery] = useState('')
    const selected = catalogObjects.find((item) => item.id === linked)
    const matches = query.trim() ? findCatalog(catalogObjects, query).slice(0, 6) : []
    function change<K extends keyof WishDraft>(field: K, value: WishDraft[K]) {
        setDraft((current) => ({ ...current, [field]: value }))
        setErrors((current) => ({ ...current, [field]: undefined }))
        setSaveError(false)
    }

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (busy) return
        const result = validateWishDraft(draft)
        if (!result.ok) {
            setErrors(result.errors)
            if (
                additional.current &&
                (['price', 'category', 'priority', 'customImageUrl', 'note'] as const).some(
                    (field) => result.errors[field],
                )
            ) {
                // Optional controls stay mounted; reveal errors before moving keyboard focus.
                additional.current.open = true
            }
            const first = Object.keys(result.errors)[0]
            document.getElementById(`wish-${first}`)?.focus()
            return
        }
        setErrors({})
        wait(true)
        try {
            setSaveError(!await onSave(result.value, linked || undefined))
        } catch {
            setSaveError(true)
        } finally { wait(false) }
    }

    function fieldError(field: keyof WishDraft) {
        return errors[field] ? (
            <span className={styles.error} id={`wish-${field}-error`}>
                {errors[field]}
            </span>
        ) : null
    }

    function accessibility(field: keyof WishDraft) {
        return {
            id: `wish-${field}`,
            'aria-invalid': Boolean(errors[field]),
            'aria-describedby': errors[field] ? `wish-${field}-error` : undefined,
        }
    }

    const photoInput = (
        <input
            {...accessibility('photo')}
            className={compact ? styles.photoInput : undefined}
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                // The touch uploader supports choosing the same file again after removal.
                if (compact) e.target.value = ''
                wait(true)
                try {
                    change('photo', await readPhoto(file))
                } catch {
                    setErrors((current) => ({ ...current, photo: 'Не удалось прочитать изображение' }))
                } finally {
                    wait(false)
                }
            }}
        />
    )
    const photoField = compact ? (
        <div className={styles.field}>
            <label className={styles.photoUpload}>
                {photoInput}
                {draft.photo ? (
                    <img className={styles.photoPreview} src={draft.photo} alt="" />
                ) : (
                    <ImagePlus size={25} strokeWidth={1.8} aria-hidden="true" />
                )}
                <span>
                    {busy ? 'Загрузка…' : draft.photo ? 'Изменить фотографию' : 'Добавить фотографию'}
                </span>
            </label>
            {draft.photo && (
                <button
                    className={styles.removePhoto}
                    type="button"
                    disabled={busy}
                    onClick={() => change('photo', '')}
                >
                    Убрать фото
                </button>
            )}
            {fieldError('photo')}
        </div>
    ) : (
        <>
            <label className={styles.field}>
                Своя фотография
                {photoInput}
                {fieldError('photo')}
            </label>
            {draft.photo && (
                <div className="line">
                    <img width="100" src={draft.photo} alt="Фото желания" />
                    <button type="button" onClick={() => change('photo', '')}>
                        Убрать фото
                    </button>
                </div>
            )}
        </>
    )

    const titleField = (
        <div className={styles.field}>
            <label htmlFor="wish-title">
                Название <span aria-hidden="true">*</span>
            </label>
            <input
                {...accessibility('title')}
                value={draft.title}
                onChange={(event) => {
                    change('title', event.target.value)
                }}
                required
                maxLength={120}
                placeholder={compact ? 'Что хочется получить?' : 'Например, издание любимой книги'}
            />
            {fieldError('title')}
        </div>
    )
    const priceAndCategory = (
        <>
            <label className={styles.field}>
                Цена, ₽
                <input
                    {...accessibility('price')}
                    type="number"
                    min="0"
                    placeholder="Необязательно"
                    value={draft.price ?? ''}
                    onChange={(e) => change('price', e.target.value === '' ? null : Number(e.target.value))}
                />
                {fieldError('price')}
            </label>
            <div className={styles.row}>
                <div className={styles.field}>
                    <label htmlFor="wish-category">Категория</label>
                    <input
                        {...accessibility('category')}
                        value={draft.category}
                        onChange={(event) => change('category', event.target.value)}
                        maxLength={60}
                        placeholder="Книги, хобби, техника…"
                    />
                    {fieldError('category')}
                </div>

                <div className={styles.field}>
                    <label htmlFor="wish-priority">Приоритет</label>
                    <select
                        {...accessibility('priority')}
                        value={draft.priority}
                        onChange={(event) => change('priority', event.target.value as WishPriority)}
                    >
                        {Object.entries(priorities).map(([key, label]) => (
                            <option key={key} value={key}>
                                {label}
                            </option>
                        ))}
                    </select>
                    {fieldError('priority')}
                </div>
            </div>
        </>
    )
    const productLink = (
        <div className={styles.field}>
            <label htmlFor="wish-url">Ссылка на товар</label>
            <input
                {...accessibility('url')}
                type="url"
                inputMode="url"
                value={draft.url}
                onChange={(event) => change('url', event.target.value)}
                maxLength={2048}
                placeholder="https://…"
            />
            {fieldError('url')}
        </div>
    )
    const catalogAndNote = (
        <>
            {wish ? (
                <div className={styles.field}>
                    <label htmlFor="wish-customImageUrl">Ссылка на изображение</label>
                    <input
                        {...accessibility('customImageUrl')}
                        type="url"
                        inputMode="url"
                        value={draft.customImageUrl}
                        onChange={(event) => change('customImageUrl', event.target.value)}
                        maxLength={2048}
                        placeholder="https://…"
                    />
                    {fieldError('customImageUrl')}
                    {wish?.image && (
                        <small>Если оставить поле пустым, сохранится исходная иллюстрация.</small>
                    )}
                </div>
            ) : (
                <div className={styles.field}>
                    <label htmlFor="catalog-query">Объект каталога</label>
                    {selected ? (
                        <div className={styles.match}>
                            <img src={selected.image} alt="" width="50" height="44" />
                            <span>
                                {selected.title}
                                <small>{selected.category}</small>
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    link('')
                                    setQuery('')
                                }}
                            >
                                Убрать
                            </button>
                        </div>
                    ) : (
                        <>
                            <SearchField
                                id="catalog-query"
                                label="Объект каталога"
                                placeholder={
                                    compact ? 'Поиск объекта' : 'Поиск по названию, категории или интересу'
                                }
                                value={query}
                                onChange={setQuery}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') e.preventDefault()
                                }}
                            />
                            {query.trim() &&
                                (matches.length ? (
                                    <div className={styles.results}>
                                        {matches.map((o) => (
                                            <button
                                                className={styles.match}
                                                type="button"
                                                key={o.id}
                                                onClick={() => {
                                                    link(o.id)
                                                    if (!draft.title.trim()) change('title', o.title)
                                                    if (!draft.category.trim()) change('category', o.category)
                                                }}
                                            >
                                                <img src={o.image} alt="" width="50" height="44" />
                                                <span>
                                                    {o.title}
                                                    <small>{o.category}</small>
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <small role="status">
                                        Совпадений нет. Желание можно сохранить без привязки.
                                    </small>
                                ))}
                        </>
                    )}
                    <Link
                        className={styles.propose}
                        target="_blank"
                        rel="noopener"
                        to={'/catalog?propose=' + encodeURIComponent(draft.title.trim() || query.trim())}
                    >
                        Предложить свой объект в каталог ↗
                    </Link>
                </div>
            )}
            <div className={styles.field}>
                <label htmlFor="wish-note">Заметка</label>
                <textarea
                    {...accessibility('note')}
                    value={draft.note}
                    rows={4}
                    maxLength={1000}
                    placeholder={
                        compact ? 'Дополнительная информация' : 'Что именно хочется, какой цвет или комплект…'
                    }
                    onChange={(event) => change('note', event.target.value)}
                />
                {fieldError('note')}
                <small className={styles.counter}>{draft.note.length}/1000</small>
            </div>
        </>
    )

    return (
        <form
            className={compact ? styles.form + ' ' + styles.compact : styles.form}
            onSubmit={submit}
            noValidate
        >
            {titleField}
            {photoField}
            {compact ? (
                <>
                    {productLink}
                    <details ref={additional} className={styles.additional}>
                        <summary>
                            <span>Дополнительные параметры</span>
                            <ChevronDown size={20} strokeWidth={1.8} aria-hidden="true" />
                        </summary>
                        <div className={styles.additionalFields}>
                            {priceAndCategory}
                            {catalogAndNote}
                        </div>
                    </details>
                </>
            ) : (
                <>
                    {priceAndCategory}
                    {productLink}
                    {catalogAndNote}
                </>
            )}
            {saveError && (
                <p role="alert" className={styles.error}>
                    Не удалось сохранить желание. Попробуйте ещё раз.
                </p>
            )}

            <div className={styles.actions}>
                <Link className={styles.cancel} to={cancelTo}>
                    Отмена
                </Link>
                <button disabled={busy} className={styles.submit} type="submit">
                    {wish ? 'Сохранить изменения' : 'Добавить желание'}
                </button>
            </div>
        </form>
    )
}
