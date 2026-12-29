/** Palette identifiers are independent of any decorative inventory or preset. */
export const PALETTES = ['light', 'dark', 'twilight', 'rosewood'] as const
export type Palette = (typeof PALETTES)[number]

export function normalizePalette(value: unknown): Palette {
    return typeof value === 'string' && (PALETTES as readonly string[]).includes(value)
        ? value as Palette
        : 'twilight'
}
