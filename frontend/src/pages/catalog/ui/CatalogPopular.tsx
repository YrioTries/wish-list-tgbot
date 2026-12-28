import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { SecondaryNavigationButton } from '@/shared/ui/secondary-navigation/SecondaryNavigation'
import { nextPopularBatch, POPULAR_BATCH_SIZE, popularPreviewLimit } from '../model/catalogLayoutModel'
import s from '@/shared/ui/discovery/Discovery.module.css'
import styles from './CatalogPage.module.css'

export function CatalogPopular<T>({ items, render }: { items: readonly T[]; render: (item: T) => ReactNode }) {
    const grid = useRef<HTMLDivElement>(null)
    const more = useRef<HTMLButtonElement>(null)
    const header = useRef<HTMLHeadingElement>(null)
    const [columns, setColumns] = useState(2)
    const [full, setFull] = useState(false)
    const [limit, setLimit] = useState(POPULAR_BATCH_SIZE)
    const previewLimit = popularPreviewLimit(columns)
    const hasMore = full && limit < items.length
    const canExpand = items.length > previewLimit
    useLayoutEffect(() => {
        const element = grid.current
        if (!element) return
        const measure = () => setColumns(Number(getComputedStyle(element).getPropertyValue('--catalog-columns')) || 2)
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        return () => observer.disconnect()
    }, [])
    useEffect(() => {
        if (!hasMore || !more.current || typeof IntersectionObserver === 'undefined') return
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) setLimit((current) => nextPopularBatch(current, items.length))
        }, { rootMargin: '200px 0px' })
        observer.observe(more.current)
        return () => observer.disconnect()
    }, [hasMore, items.length, limit])

    return (
        <section className="stack">
            <div className={styles.sectionHeader}>
                <h2 ref={header} tabIndex={-1}>Популярное</h2>
                {(canExpand || full) && (
                    <SecondaryNavigationButton direction={full ? 'up' : 'right'} aria-expanded={full} onClick={() => {
                        setFull(!full)
                        setLimit(POPULAR_BATCH_SIZE)
                        if (full) header.current?.scrollIntoView({ block: 'nearest' })
                    }}>
                        {full ? 'Свернуть' : 'Смотреть все'}
                    </SecondaryNavigationButton>
                )}
            </div>
            <div className={styles.grid} ref={grid}>
                {items.slice(0, full ? limit : previewLimit).map(render)}
            </div>
            {hasMore && <button ref={more} type="button" className={s.button + ' ' + styles.loadMore}
                onClick={() => setLimit((current) => nextPopularBatch(current, items.length))}>Показать ещё</button>}
        </section>
    )
}
