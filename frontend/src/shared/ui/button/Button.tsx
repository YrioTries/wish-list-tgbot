import type {
    ButtonHTMLAttributes,
    ReactNode,
} from 'react'

import { LoaderCircle } from 'lucide-react'
import styles from './Button.module.css'

export type ButtonVariant =
    | 'primary'
    | 'secondary'
    | 'soft'
    | 'outline'
    | 'ghost'

export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps
    extends ButtonHTMLAttributes<HTMLButtonElement> {

    variant?: ButtonVariant
    size?: ButtonSize
    fullWidth?: boolean
    loading?: boolean
    leftIcon?: ReactNode
    rightIcon?: ReactNode
}

export function Button({
    children,
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    loading = false,
    disabled = false,
    leftIcon,
    rightIcon,
    className,
    type = 'button',
    ...props
}: ButtonProps) {

    const classes = [
        styles.button,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        className,
    ].filter(Boolean).join(' ')

    return (
        <button
            {...props}
            type={type}
            className={classes}
            disabled={disabled || loading}
            aria-busy={loading}
        >
            {loading ? (
                <LoaderCircle
                    className={styles.spinner}
                    size={20}
                    aria-hidden="true"
                />
            ) : leftIcon}

            {children}

            {!loading && rightIcon}
        </button>
    )
}