import { Bookmark, LayoutGrid, Star } from 'lucide-react'
import { useId, type ReactNode } from 'react'

export type FilledNavPath =
    | '/'
    | '/wishlists'
    | '/catalog'
    | '/events'
    | '/profile'
    | '/saved'
    | '/gifts'
    | '/tests'
    | '/collections'
    | '/chats'
    | '/settings'

// Accent-colored silhouettes. Internal details are removed by a luminance mask.
const shapes: Partial<Record<FilledNavPath, ReactNode>> = {
    '/': (
        <>
            <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </>
    ),
    '/events': (
        <>
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path className="navIconOpen" d="M8 2v3M16 2v3" />
        </>
    ),
    '/profile': (
        <>
            <circle cx="12" cy="7" r="4" />
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2z" />
        </>
    ),
    '/gifts': (
        <>
            <path
                className="navIconOpen"
                d="M7.5 7C2.5 7 3 2 6.5 2 9 2 10.5 4 12 7c1.5-3 3-5 5.5-5C21 2 21.5 7 16.5 7"
            />
            <rect x="4" y="10" width="16" height="11" rx="2" />
            <rect x="3" y="7" width="18" height="4" rx="1" />
        </>
    ),
    '/tests': (
        <>
            <path
                className="navIconOpen"
                d="M6 4H3a1 1 0 0 0-1 1v2.5A2.5 2.5 0 0 0 4.5 10H6M18 4h3a1 1 0 0 1 1 1v2.5a2.5 2.5 0 0 1-2.5 2.5H18"
            />
            <path d="M10 14v4H9a2 2 0 0 0-2 2v2h10v-2a2 2 0 0 0-2-2h-1v-4z" />
            <path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z" />
            <path className="navIconOpen" d="M4 22h16" />
        </>
    ),
    '/collections': (
        <>
            <path d="M20 19a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-4a5 5 0 0 0-4 2 5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" />
        </>
    ),
    '/chats': (
        <>
            <path d="M18 9h2a2 2 0 0 1 2 2v10.3a.7.7 0 0 1-1.2.5l-2.2-2.2a2 2 0 0 0-1.4-.6H10a2 2 0 0 1-2-2v-2h6a4 4 0 0 0 4-4z" />
            <path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </>
    ),
    '/settings': (
        <>
            <path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />
        </>
    ),
}

// Black shapes in this SVG luminance mask are genuinely transparent.
const cutouts: Partial<Record<FilledNavPath, ReactNode>> = {
    '/': (
        <>
            <path className="navIconDetail" d="M9 21V13a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v8z" />
        </>
    ),
    '/events': (
        <>
            <path className="navIconDetail" d="M3 9h18" />
            <g className="navIconHole">
                <circle cx="8" cy="13" r="1.15" />
                <circle cx="12" cy="13" r="1.15" />
                <circle cx="16" cy="13" r="1.15" />
                <circle cx="8" cy="17" r="1.15" />
                <circle cx="12" cy="17" r="1.15" />
                <circle cx="16" cy="17" r="1.15" />
            </g>
        </>
    ),
    '/gifts': (
        <>
            <path className="navIconDetail" d="M4 11h16M12 7v14.8" />
        </>
    ),
    '/collections': (
        <>
            <path className="navIconDetail" d="M12 5v16" />
        </>
    ),
    '/chats': (
        <>
            <path className="navIconDetail" d="M6 7h6" />
        </>
    ),
    '/settings': (
        <>
            <circle className="navIconHole" cx="12" cy="12" r="3" />
        </>
    ),
}

export function FilledNavIcon({ path }: { path: FilledNavPath }) {
    const maskId = useId()
    const simpleIcons = { '/wishlists': Star, '/catalog': LayoutGrid, '/saved': Bookmark } as const
    if (path === '/wishlists' || path === '/catalog' || path === '/saved') {
        const Icon = simpleIcons[path]
        return <Icon className="navIconSolid" size={21} aria-hidden="true" />
    }
    return (
        <svg
            className="navIconSolid"
            width="21"
            height="21"
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
        >
            {cutouts[path] ? (
                <>
                    <defs>
                        <mask
                            id={maskId}
                            maskUnits="userSpaceOnUse"
                            maskContentUnits="userSpaceOnUse"
                            x="0"
                            y="0"
                            width="24"
                            height="24"
                            style={{ maskType: 'luminance' }}
                        >
                            <rect width="24" height="24" fill="white" stroke="none" />
                            {cutouts[path]}
                        </mask>
                    </defs>
                    <g mask={`url(#${maskId})`}>{shapes[path]}</g>
                </>
            ) : (
                shapes[path]
            )}
        </svg>
    )
}
