import {
    Bookmark,
    BookOpen,
    CalendarDays,
    Gift,
    House,
    LayoutGrid,
    MessagesSquare,
    Plus,
    Search,
    Settings,
    Star,
    Trophy,
    User,
} from 'lucide-react'
import type { ReactNode } from 'react'

/** One shared navigation icon family. Outline artwork retains the established Lucide style. */
const outlineIcons = {
    '/': House,
    '/wishlists': Star,
    '/catalog': LayoutGrid,
    '/events': CalendarDays,
    '/profile': User,
    '/saved': Bookmark,
    '/gifts': Gift,
    '/tests': Trophy,
    '/collections': BookOpen,
    '/chats': MessagesSquare,
    '/settings': Settings,
    '/search': Search,
    '/create': Plus,
} as const

export type NavigationPath = keyof typeof outlineIcons

/**
 * Independently drawn filled artwork on a 24×24 grid. Rounded geometry and real
 * negative space keep the details readable at 19px. Compound paths use evenodd
 * cutouts, not a background-colored paint or a CSS fill on outline artwork.
 */
const filledIcons: Record<NavigationPath, ReactNode> = {
    '/': (
        <path d="M10.7 3.2a2 2 0 0 1 2.6 0l7 6a2 2 0 0 1 .7 1.52V19a2 2 0 0 1-2 2h-4.1v-6.4a1.6 1.6 0 0 0-1.6-1.6h-2.6a1.6 1.6 0 0 0-1.6 1.6V21H5a2 2 0 0 1-2-2v-8.28a2 2 0 0 1 .7-1.52z" />
    ),
    '/wishlists': (
        <path d="M10.94 3.17c.44-.88 1.68-.88 2.12 0l2.49 5.05 5.58.81c.95.14 1.33 1.31.64 1.98l-4.04 3.94.95 5.56c.16.94-.84 1.67-1.69 1.22L12 19.1l-4.99 2.63c-.85.45-1.85-.28-1.69-1.22l.95-5.56-4.04-3.94c-.69-.67-.31-1.84.64-1.98l5.58-.81z" />
    ),
    '/catalog': (
        <>
            <rect x="3" y="3" width="7.9" height="7.9" rx="1.8" />
            <rect x="13.1" y="3" width="7.9" height="7.9" rx="1.8" />
            <rect x="3" y="13.1" width="7.9" height="7.9" rx="1.8" />
            <rect x="13.1" y="13.1" width="7.9" height="7.9" rx="1.8" />
        </>
    ),
    '/events': (
        <>
            <rect x="7" y="2.3" width="2.3" height="4.3" rx="1.15" />
            <rect x="14.7" y="2.3" width="2.3" height="4.3" rx="1.15" />
            <path d="M5.2 4.2h13.6A2.2 2.2 0 0 1 21 6.4v2H3v-2a2.2 2.2 0 0 1 2.2-2.2ZM3 10.1h18v8.7a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 18.8Zm4 2.4a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 1 0 0-2.3Zm5 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 1 0 0-2.3Zm5 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 1 0 0-2.3ZM7 16.9a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 1 0 0-2.3Zm5 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 1 0 0-2.3Zm5 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 1 0 0-2.3Z" />
        </>
    ),
    '/profile': (
        <>
            <circle cx="12" cy="7" r="4.25" />
            <path d="M4.6 19.4a6.1 6.1 0 0 1 6.1-6.1h2.6a6.1 6.1 0 0 1 6.1 6.1v.35A1.25 1.25 0 0 1 18.15 21h-12.3a1.25 1.25 0 0 1-1.25-1.25z" />
        </>
    ),
    '/saved': (
        <path d="M7.1 3h9.8A2.1 2.1 0 0 1 19 5.1v15.3c0 .85-.94 1.36-1.65.88L12 17.65l-5.35 3.63C5.94 21.76 5 21.25 5 20.4V5.1A2.1 2.1 0 0 1 7.1 3z" />
    ),
    '/gifts': (
        <>
            {/* The ribbon is an actual gap through the lid and the box. */}
            <path d="M11.15 7.6H6.7a3 3 0 0 1-.7-5.92c2.32-.55 4.1 1.35 5.15 5.92ZM6.7 3.55c-1.83 0-1.83 2.2 0 2.2h1.9c-.48-1.42-1.18-2.2-1.9-2.2ZM12.85 7.6h4.45a3 3 0 0 0 .7-5.92c-2.32-.55-4.1 1.35-5.15 5.92Zm4.45-4.05c1.83 0 1.83 2.2 0 2.2h-1.9c.48-1.42 1.18-2.2 1.9-2.2Z" />
            <rect x="3" y="8.2" width="8.15" height="3.3" rx="0.9" />
            <rect x="12.85" y="8.2" width="8.15" height="3.3" rx="0.9" />
            <path d="M4 13h7.15v8H6a2 2 0 0 1-2-2ZM12.85 13H20v6a2 2 0 0 1-2 2h-5.15Z" />
        </>
    ),
    '/tests': (
        <>
            {/* Filled handles with open windows on either side of the cup. */}
            <path d="M6.9 4.5H3.5a1 1 0 0 0-1 1v2.1a4.4 4.4 0 0 0 4.4 4.4V9.9a2.3 2.3 0 0 1-2.3-2.3v-1h2.3ZM17.1 4.5h3.4a1 1 0 0 1 1 1v2.1a4.4 4.4 0 0 1-4.4 4.4V9.9a2.3 2.3 0 0 0 2.3-2.3v-1h-2.3ZM10.85 13.2h2.3v4.25h2.3a2.1 2.1 0 0 1 2.1 2.1v.95a.5.5 0 0 1-.5.5H6.95a.5.5 0 0 1-.5-.5v-.95a2.1 2.1 0 0 1 2.1-2.1h2.3Z" />
            <path d="M7.1 3h9.8a1 1 0 0 1 1 1v5.3a5.9 5.9 0 1 1-11.8 0V4a1 1 0 0 1 1-1Z" />
        </>
    ),
    '/collections': (
        <>
            {/* A narrow transparent spine visually separates the two pages. */}
            <path d="M3.3 4H7a6.4 6.4 0 0 1 4.15 1.55V21A6.2 6.2 0 0 0 7 19.35H3.5A1.5 1.5 0 0 1 2 17.85V5.3A1.3 1.3 0 0 1 3.3 4Zm2.1 4a.85.85 0 0 0 0 1.7h2.2a.85.85 0 0 0 0-1.7Zm0 3.5a.85.85 0 0 0 0 1.7h2.2a.85.85 0 0 0 0-1.7Z" />
            <path d="M20.7 4H17a6.4 6.4 0 0 0-4.15 1.55V21A6.2 6.2 0 0 1 17 19.35h3.5a1.5 1.5 0 0 0 1.5-1.5V5.3A1.3 1.3 0 0 0 20.7 4ZM16.4 8a.85.85 0 0 0 0 1.7h2.2a.85.85 0 0 0 0-1.7Zm0 3.5a.85.85 0 0 0 0 1.7h2.2a.85.85 0 0 0 0-1.7Z" />
        </>
    ),
    '/chats': (
        <>
            <path d="M17.8 9.2h2a2 2 0 0 1 2 2v9.1a.65.65 0 0 1-1.12.45l-2.14-2.14a1.7 1.7 0 0 0-1.2-.5H11a2 2 0 0 1-2-2v-1.3h4.7a4.1 4.1 0 0 0 4.1-4.1Z" />
            <path d="M4.4 3.2h9.25a2.35 2.35 0 0 1 2.35 2.35v4.9a2.35 2.35 0 0 1-2.35 2.35H7.3a1.7 1.7 0 0 0-1.2.5L3.3 16.1a.75.75 0 0 1-1.28-.53V5.55A2.35 2.35 0 0 1 4.4 3.2Zm1.9 3.75a.95.95 0 1 0 0 1.9.95.95 0 1 0 0-1.9Zm2.7 0a.95.95 0 1 0 0 1.9.95.95 0 1 0 0-1.9Zm2.7 0a.95.95 0 1 0 0 1.9.95.95 0 1 0 0-1.9Z" />
        </>
    ),
    '/settings': (
        <path d="M8.07 5.76Q8.33 5.63 8.57 5.47L9.18 5.07Q9.42 4.91 9.49 4.32L9.68 2.84Q9.75 2.26 10.74 2.26L13.26 2.26Q14.25 2.26 14.32 2.84L14.51 4.32Q14.58 4.91 14.82 5.07L15.43 5.47Q15.68 5.63 15.93 5.76L16.59 6.09Q16.85 6.22 17.39 5.99L18.77 5.41Q19.31 5.18 19.81 6.04L21.07 8.22Q21.56 9.08 21.09 9.43L19.90 10.33Q19.44 10.69 19.42 10.98L19.37 11.71Q19.35 12.00 19.37 12.29L19.42 13.02Q19.44 13.31 19.90 13.67L21.09 14.57Q21.56 14.92 21.07 15.78L19.81 17.96Q19.31 18.82 18.77 18.59L17.39 18.01Q16.85 17.78 16.59 17.91L15.93 18.24Q15.68 18.37 15.43 18.53L14.82 18.93Q14.58 19.09 14.51 19.68L14.32 21.16Q14.25 21.74 13.26 21.74L10.74 21.74Q9.75 21.74 9.68 21.16L9.49 19.68Q9.42 19.09 9.18 18.93L8.57 18.53Q8.33 18.37 8.07 18.24L7.41 17.91Q7.15 17.78 6.61 18.01L5.23 18.59Q4.69 18.82 4.19 17.96L2.93 15.78Q2.44 14.92 2.91 14.57L4.10 13.67Q4.56 13.31 4.58 13.02L4.63 12.29Q4.65 12.00 4.63 11.71L4.58 10.98Q4.56 10.69 4.10 10.33L2.91 9.43Q2.44 9.08 2.93 8.22L4.19 6.04Q4.69 5.18 5.23 5.41L6.61 5.99Q7.15 6.22 7.41 6.09Z M12 8.6a3.4 3.4 0 1 1 0 6.8 3.4 3.4 0 1 1 0-6.8Z" />
    ),
    '/search': (
        <>
            <path d="m15.15 13.55 6.1 6.1a1.45 1.45 0 0 1-2.05 2.05l-6.1-6.1z" />
            <path d="M10.45 2.55a7.9 7.9 0 1 1 0 15.8 7.9 7.9 0 1 1 0-15.8Zm0 2.8a5.1 5.1 0 1 0 0 10.2 5.1 5.1 0 1 0 0-10.2Z" />
        </>
    ),
    '/create': (
        <path d="M10.35 5.15a1.65 1.65 0 0 1 3.3 0v5.2h5.2a1.65 1.65 0 0 1 0 3.3h-5.2v5.2a1.65 1.65 0 0 1-3.3 0v-5.2h-5.2a1.65 1.65 0 0 1 0-3.3h5.2Z" />
    ),
}

/** Route selection chooses artwork, never changes an outline's fill. */
export function NavigationIcon({ path, active }: { path: NavigationPath; active: boolean }) {
    const Outline = outlineIcons[path]
    return (
        <span className="navIconSlot" aria-hidden="true">
            {active ? (
                <svg
                    data-icon-variant="filled"
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="none"
                    aria-hidden="true"
                    focusable="false"
                >
                    <g fill="currentColor" fillRule="evenodd" stroke="none">
                        {filledIcons[path]}
                    </g>
                </svg>
            ) : (
                <Outline
                    data-icon-variant="outline"
                    size={19}
                    fill="none"
                    strokeWidth={2}
                    aria-hidden="true"
                    focusable="false"
                />
            )}
        </span>
    )
}
