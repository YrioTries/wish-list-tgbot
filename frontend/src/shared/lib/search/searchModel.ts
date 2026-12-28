export type SearchScope = 'global' | 'catalog'

export function searchDestination(scope: SearchScope, rawQuery: string) {
    const query = rawQuery.trim()
    const path = scope === 'catalog' ? '/catalog' : '/search'
    return query ? path + '?' + new URLSearchParams({ q: query }).toString() : path
}

export function searchParamsWithQuery(previous: URLSearchParams, rawQuery: string) {
    const next = new URLSearchParams(previous)
    const query = rawQuery.trim()
    if (query) next.set('q', query)
    else next.delete('q')
    return next
}

export function matchesSearch(query: string, ...fields: (string | undefined)[]) {
    const normalize = (value: string) => value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е')
    const words = normalize(query).split(/\s+/).filter(Boolean)
    const text = normalize(fields.filter(Boolean).join(' '))
    return words.every((word) => text.includes(word))
}

/** Keep dedicated forms and fullscreen content free of the global search bar. */
export function hasLayoutSearch(pathname: string, desktop: boolean, guest: boolean) {
    const path = pathname.replace(/\/+$/, '') || '/'
    if (guest || ['/profile', '/create', '/catalog', '/search'].includes(path) || /\/wishlists\/wishes\/[^/]+\/edit$/.test(path)) {
        return false
    }
    return desktop || !/^\/wishlists\/wishes\/[^/]+$/.test(path)
}

export type SearchFilter = 'all' | 'wishes' | 'catalog'

export const SEARCH_FILTERS: ReadonlyArray<{ value: SearchFilter; label: string }> = [
    { value: 'all', label: 'Все' },
    { value: 'wishes', label: 'Мои желания' },
    { value: 'catalog', label: 'Каталог' },
]

export function readSearchFilter(value: string | null): SearchFilter {
    return value === 'wishes' || value === 'catalog' ? value : 'all'
}

export function searchParamsWithFilter(previous: URLSearchParams, filter: SearchFilter) {
    const next = new URLSearchParams(previous)
    if (filter === 'all') next.delete('filter')
    else next.set('filter', filter)
    return next
}

export const SEARCH_BATCH_SIZE = 24

export function nextSearchBatch(current: number, total: number) {
    return Math.min(total, current + SEARCH_BATCH_SIZE)
}

/** The CSS grid uses explicit auto-fill tracks, including empty tracks. */
export function searchPreviewCount(template: string) {
    const tracks = template.trim().split(/\s+/).filter((size) => /^\d+(?:\.\d+)?px$/.test(size))
    return Math.max(1, tracks.length)
}
