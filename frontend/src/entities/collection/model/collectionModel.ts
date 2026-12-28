export type Tier = 'S' | 'A' | 'B' | 'C' | 'D'
export const tiers: readonly Tier[] = ['S', 'A', 'B', 'C', 'D']
export interface CollectionItem {
    catalogId: string
    tier: Tier
}
export interface Collection {
    id: string
    title: string
    kind: 'bundle' | 'tierlist'
    items: CollectionItem[]
}
export function moveCollectionItem(
    items: readonly CollectionItem[],
    id: string,
    direction: -1 | 1,
): CollectionItem[] {
    const index = items.findIndex((item) => item.catalogId === id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= items.length) return [...items]
    const result = [...items]
    ;[result[index], result[target]] = [result[target], result[index]]
    return result
}
export function addCollectionItem(items: readonly CollectionItem[], catalogId: string): CollectionItem[] {
    return items.some((item) => item.catalogId === catalogId)
        ? [...items]
        : [...items, { catalogId, tier: 'A' }]
}
export function collectionText(collection: Collection, titleOf: (id: string) => string): string {
    const lines = [collection.title]
    if (collection.kind === 'bundle')
        collection.items.forEach((item, index) => lines.push(`${index + 1}. ${titleOf(item.catalogId)}`))
    else
        for (const tier of tiers) {
            const entries = collection.items
                .filter((item) => item.tier === tier)
                .map((item) => titleOf(item.catalogId))
            if (entries.length) lines.push(`${tier}: ${entries.join(', ')}`)
        }
    return lines.join('\n')
}
