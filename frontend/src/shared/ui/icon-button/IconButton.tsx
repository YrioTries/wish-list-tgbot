import type {
    ButtonHTMLAttributes,
    ReactNode,
} from 'react'

import styles from './IconButton.module.css'

export interface IconButtonProps
    extends ButtonHTMLAttributes<HTMLButtonElement> {

    icon: ReactNode
    label: string
    variant?: 'primary' | 'soft' | 'ghost'
    size?: 'sm' | 'md' | 'lg'
}

export function IconButton({
    icon,
    label,
    variant = 'soft',
    size = 'md',
    className,
    type = 'button',
    ...props
}: IconButtonProps) {

    const classes = [
        styles.button,
        styles[variant],
        styles[size],
        className,
    ].filter(Boolean).join(' ')

    return (
        <button
            {...props}
            type={type}
            className={classes}
            aria-label={label}
            title={label}
        >
            {icon}
        </button>
    )
}