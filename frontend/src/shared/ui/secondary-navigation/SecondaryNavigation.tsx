import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { ArrowRight, ArrowUp } from 'lucide-react'
import { Link, type LinkProps } from 'react-router-dom'
import styles from './SecondaryNavigation.module.css'

type ArrowDirection = 'right' | 'up'
type NavigationContentProps = {
    children: ReactNode
    direction?: ArrowDirection
}

function NavigationContent({ children, direction = 'right' }: NavigationContentProps) {
    const Arrow = direction === 'up' ? ArrowUp : ArrowRight
    return (
        <>
            <span>{children}</span>
            <Arrow size={16} aria-hidden="true" focusable="false" />
        </>
    )
}

type SecondaryLinkProps = Omit<LinkProps, 'children'> & NavigationContentProps
type SecondaryButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & NavigationContentProps

function controlClass(className?: string) {
    return className ? styles.control + ' ' + className : styles.control
}

/** Navigation to another route; the complete pill is one native link. */
export function SecondaryNavigationLink({ children, direction, className, ...props }: SecondaryLinkProps) {
    return (
        <Link {...props} className={controlClass(className)} data-secondary-navigation>
            <NavigationContent direction={direction}>{children}</NavigationContent>
        </Link>
    )
}

/** Navigation within the current page or opening a secondary collection. */
export function SecondaryNavigationButton({ children, direction, className, type = 'button', ...props }: SecondaryButtonProps) {
    return (
        <button {...props} type={type} className={controlClass(className)} data-secondary-navigation>
            <NavigationContent direction={direction}>{children}</NavigationContent>
        </button>
    )
}
