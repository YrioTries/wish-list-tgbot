import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { nextSearchBatch, SEARCH_BATCH_SIZE, searchPreviewCount } from '@/shared/lib/search/searchModel'
import s from '@/shared/ui/discovery/Discovery.module.css'
import styles from './SearchPage.module.css'

interface Props<T> {
    title: string
    items: readonly T[]
    preview: boolean
    onShowAll: () => void
    render: (item: T) => ReactNode
}

export function SearchResultsSection<T>({ title, items, preview, onShowAll, render }: Props<T>) {
    const grid = useRef<HTMLDivElement>(null)
    const more = useRef<HTMLButtonElement>(null)
    const [columns, setColumns] = useState(1)
    const [limit, setLimit] = useState(SEARCH_BATCH_SIZE)
    const hasMore = !preview && limit < items.length

    // auto-fill keeps unused tracks in the computed grid, so this also works
    // when the first render or a narrow viewport contains just one card.
    useLayoutEffect(() => {
        if (!preview || !grid.current) return
        const element = grid.current
        const measure = () => setColumns(searchPreviewCount(getComputedStyle(element).gridTemplateColumns))
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        return () => observer.disconnect()
    }, [preview])

    // Render a bounded batch of cards, and progressively append more as the
    // user approaches the end. The same accessible button works without IO.
    useEffect(() => {
        if (!hasMore || !more.current || typeof IntersectionObserver === 'undefined') return
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                setLimit((current) => nextSearchBatch(current, items.length))
            }
        }, { rootMargin: '200px 0px' })
        observer.observe(more.current)
        return () => observer.disconnect()
    }, [hasMore, items.length, limit])

    return (
        <section className={styles.resultSection}>
            <div className={styles.sectionHeader}>
                <h2>{title}</h2>
                {preview && <button type="button" className={styles.showAll}
                    aria-label={`Все результаты: ${title}`} onClick={onShowAll}>
                    Все результаты <ArrowRight size={16} aria-hidden="true" />
                </button>}
            </div>
            <div className={styles.grid} ref={grid}>
                {items.slice(0, preview ? columns : limit).map(render)}
            </div>
            {hasMore && <button type="button" className={s.button + ' ' + styles.loadMore} ref={more}
                onClick={() => setLimit((current) => nextSearchBatch(current, items.length))}>Показать ещё</button>}
        </section>
    )
}
