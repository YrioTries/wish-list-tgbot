import { LayoutGrid, List } from 'lucide-react'

import type { WishFilter, WishSort, WishView } from '@/entities/wish'

import styles from './WishlistToolbar.module.css'

interface WishlistToolbarProps {
    filter: WishFilter
    sort: WishSort
    view: WishView
    counts: Record<WishFilter, number>
    onFilterChange: (value: WishFilter) => void
    onSortChange: (value: WishSort) => void
    onViewChange: (value: WishView) => void
}

const filters = [
    { id: 'all', label: 'Все' },
    { id: 'wanted', label: 'Желаю' },
    { id: 'purchased', label: 'Куплено' },
    { id: 'favorites', label: 'Избранное' },
] as const

const sorts = [
    { id: 'newest', label: 'Сначала новые' },
    { id: 'oldest', label: 'Сначала старые' },
    { id: 'title', label: 'По названию' },
    { id: 'favorite', label: 'Сначала избранное' },
] as const

export function WishlistToolbar({
    filter,
    sort,
    view,
    counts,
    onFilterChange,
    onSortChange,
    onViewChange,
}: WishlistToolbarProps) {
    return (
        <div className={styles.toolbar}>
            <div className={styles.filters} role="group" aria-label="Фильтр желаний">
                {filters.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        className={[styles.filter, filter === item.id && styles.active]
                            .filter(Boolean)
                            .join(' ')}
                        aria-pressed={filter === item.id}
                        onClick={() => onFilterChange(item.id)}
                    >
                        {item.label}
                        <span className={styles.count}>{counts[item.id]}</span>
                    </button>
                ))}
            </div>

            <div className={styles.options}>
                <select
                    className={styles.sort}
                    aria-label="Сортировка желаний"
                    value={sort}
                    onChange={(event) => {
                        const option = sorts.find((item) => item.id === event.currentTarget.value)
                        if (option) onSortChange(option.id)
                    }}
                >
                    {sorts.map((item) => (
                        <option key={item.id} value={item.id}>
                            {item.label}
                        </option>
                    ))}
                </select>

                <div className={styles.views} role="group" aria-label="Отображение желаний">
                    <button
                        type="button"
                        className={view === 'grid' ? styles.activeView : styles.view}
                        aria-label="Сетка"
                        aria-pressed={view === 'grid'}
                        onClick={() => onViewChange('grid')}
                    >
                        <LayoutGrid size={21} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        className={view === 'list' ? styles.activeView : styles.view}
                        aria-label="Список"
                        aria-pressed={view === 'list'}
                        onClick={() => onViewChange('list')}
                    >
                        <List size={23} aria-hidden="true" />
                    </button>
                </div>
            </div>
        </div>
    )
}
