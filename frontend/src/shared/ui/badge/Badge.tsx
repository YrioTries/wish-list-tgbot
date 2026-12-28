import type {
    HTMLAttributes,
    ReactNode,
} from 'react'

import styles from './Badge.module.css'

export interface BadgeProps
    extends HTMLAttributes<HTMLSpanElement> {

    variant?:
        | 'lavender'
        | 'peach'
        | 'pink'
        | 'violet'
        | 'primary'
        | 'neutral'

    icon?: ReactNode
}

export function Badge({
    children,
    variant = 'lavender',
    icon,
    className,
    ...props
}: BadgeProps) {

    const classes = [
        styles.badge,
        styles[variant],
        className,
    ].filter(Boolean).join(' ')

    return (
        <span {...props} className={classes}>
            {icon}
            {children}
        </span>
    )
}