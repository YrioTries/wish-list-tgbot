import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { catalogObjects, findCatalog } from '@/entities/catalog'
import { WishImage } from '@/entities/wish'
import { useVisible } from '@/features/social/store'
import { SearchBar } from '@/shared/ui/search-bar/SearchBar'
import {
    matchesSearch, readSearchFilter, SEARCH_FILTERS, searchDestination,
    searchParamsWithFilter, searchParamsWithQuery, type SearchFilter,
} from '@/shared/lib/search/searchModel'
import { SearchResultsSection } from './SearchResultsSection'
import s from '@/shared/ui/discovery/Discovery.module.css'
import styles from './SearchPage.module.css'

export function SearchPage() {
    const [params, setParams] = useSearchParams()
    const q = params.get('q')?.trim() ?? ''
    const filter = readSearchFilter(params.get('filter'))
    const { wishes: visibleWishes } = useVisible()
    const wishes = q && filter !== 'catalog'
        ? visibleWishes.filter((item) => matchesSearch(q, item.title, item.category, item.note))
        : []
    const objects = q && filter !== 'wishes' ? findCatalog(catalogObjects, q) : []
    const preview = filter === 'all'

    function selectFilter(value: SearchFilter) {
        if (value !== filter) setParams((previous) => searchParamsWithFilter(previous, value))
    }
    useEffect(() => { window.scrollTo(0, 0) }, [q, filter])

    return (
        <section className={s.page + ' ' + styles.page}>
            <h1 className={styles.visuallyHidden}>Поиск</h1>
            <div className={styles.controls}>
                <SearchBar initialQuery={q} onSearch={(value) => setParams((previous) => searchParamsWithQuery(previous, value))} />
                <div className={styles.filters} role="group" aria-label="Категории результатов поиска">
                    {SEARCH_FILTERS.map(({ value, label }) => (
                        <button key={value} type="button" aria-pressed={filter === value}
                            onClick={() => selectFilter(value)}>{label}</button>
                    ))}
                </div>
            </div>
            {wishes.length > 0 && <SearchResultsSection
                key={JSON.stringify([q, filter, 'wishes'])}
                title="Мои желания" items={wishes} preview={preview} onShowAll={() => selectFilter('wishes')}
                render={(wish) => (
                    <Link className={s.card} data-hover-card key={wish.id} to={`/wishlists/wishes/${wish.id}`}>
                        <WishImage className={s.image} image={wish.image} customImageUrl={wish.customImageUrl} />
                        <div className={s.content}><h3>{wish.title}</h3><p className={s.muted}>{wish.category}</p></div>
                    </Link>
                )} />}
            {objects.length > 0 && <SearchResultsSection
                key={JSON.stringify([q, filter, 'catalog'])}
                title="Каталог" items={objects} preview={preview} onShowAll={() => selectFilter('catalog')}
                render={(object) => (
                    <Link key={object.id} className={s.card} data-hover-card to={searchDestination('catalog', object.title)}>
                        <img src={object.image} className={s.image} alt="" loading="lazy" decoding="async" />
                        <div className={s.content}><h3>{object.title}</h3><p className={s.muted}>{object.category}</p></div>
                    </Link>
                )} />}
            {q && !wishes.length && !objects.length && <p role="status" className={s.muted}>Ничего не найдено</p>}
            {!q && <p className={s.muted}>Введите название желания, объекта каталога или интерес.</p>}
        </section>
    )
}
