export const FRANCHISE_PREVIEW_LIMIT = 6
export const POPULAR_BATCH_SIZE = 24

export function carouselDirections(scrollLeft: number, scrollWidth: number, clientWidth: number) {
    const end = Math.max(0, scrollWidth - clientWidth)
    // Fractional pixels and scroll-snap rounding must not leave a phantom arrow.
    const epsilon = 2
    return { previous: end > epsilon && scrollLeft > epsilon, next: end > epsilon && end - scrollLeft > epsilon }
}

export function carouselStep(width: number, cardWidth: number, gap: number) {
    const stride = cardWidth + gap
    if (stride <= 0) return width
    const count = Math.max(1, Math.floor((width + gap + 1) / stride))
    return count * stride
}

export function franchisePreview(items: readonly string[], selected: string) {
    const initial = items.slice(0, FRANCHISE_PREVIEW_LIMIT)
    // A selected franchise must remain visible and removable even beyond the preview.
    if (selected && items.includes(selected) && !initial.includes(selected)) {
        return [...initial.slice(0, -1), selected]
    }
    return initial
}

export function popularPreviewLimit(columns: number) {
    return Math.max(1, Math.floor(columns)) * 2
}

export function nextPopularBatch(current: number, total: number) {
    return Math.min(total, current + POPULAR_BATCH_SIZE)
}
