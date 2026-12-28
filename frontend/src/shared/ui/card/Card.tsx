import type { HTMLAttributes } from 'react'

import styles from './Card.module.css'

export interface CardProps
    extends HTMLAttributes<HTMLDivElement> {

    variant?: 'default' | 'surface' | 'outline'
    padding?: 'none' | 'sm' | 'md' | 'lg'
}

export function Card({
    children,
    variant = 'default',
    padding = 'md',
    className,
    ...props
}: CardProps) {

    const classes = [
        styles.card,
        styles[variant],
        styles[padding],
        className,
    ].filter(Boolean).join(' ')

    return (
        <div {...props} className={classes}>
            {children}
        </div>
    )
}