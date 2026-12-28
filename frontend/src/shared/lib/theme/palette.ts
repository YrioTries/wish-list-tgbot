/** Palette identifiers are independent of any decorative inventory or preset. */
export const PALETTES = ['light', 'dark', 'twilight'] as const
export type Palette = (typeof PALETTES)[number]

export function normalizePalette(value: unknown): Palette {
    return value === 'light' || value === 'dark' || value === 'twilight' ? value : 'twilight'
}
