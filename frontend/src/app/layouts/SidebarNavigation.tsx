import { NavLink } from 'react-router-dom'
import { NavigationIcon, type NavigationPath } from './FilledNavIcon'

export type SidebarRoute = readonly [path: NavigationPath, label: string]

/** Every link shares the same geometry, visual states and route matching. */
function SidebarNavItem({ route: [path, label] }: { route: SidebarRoute }) {
    return (
        <NavLink to={path} end={path === '/'} className="sidebarNavItem">
            {({ isActive }) => (
                <>
                    <NavigationIcon path={path} active={isActive} />
                    <span>{label}</span>
                </>
            )}
        </NavLink>
    )
}

export function SidebarNavigation({ links }: { links: readonly SidebarRoute[] }) {
    // Preserve the established visual grouping without styling any individual link differently.
    // In guest mode the Tests route is absent, so no separator is rendered.
    const split = links.findIndex(([path]) => path === '/tests')
    const groups = split > 0 ? [links.slice(0, split), links.slice(split)] : [links]
    return (
        <aside id="wishly-sidebar">
            <div className="brand">
                Wishly <span>✦</span>
            </div>
            <nav className="sidebarNavigation" aria-label="Боковая навигация">
                {groups.map((group) => (
                    <div className="sidebarNavigationGroup" key={group[0]?.[0] ?? 'empty'}>
                        {group.map((route) => <SidebarNavItem key={route[0]} route={route} />)}
                    </div>
                ))}
            </nav>
        </aside>
    )
}
