import { useId } from 'react'

import type {
    InputHTMLAttributes,
    ReactNode,
} from 'react'

import styles from './Input.module.css'

export interface InputProps
    extends InputHTMLAttributes<HTMLInputElement> {

    label?: string
    error?: string
    hint?: string
    leftIcon?: ReactNode
    rightIcon?: ReactNode
}

export function Input({
    label,
    error,
    hint,
    leftIcon,
    rightIcon,
    className,
    id,
    ...props
}: InputProps) {

    const generatedId = useId()
    const inputId = id ?? generatedId
    const description = error || hint
    const descriptionId = `${inputId}-description`

    const classes = [
        styles.wrapper,
        className,
    ].filter(Boolean).join(' ')

    return (
        <div className={classes}>
            {label && (
                <label
                    className={styles.label}
                    htmlFor={inputId}
                >
                    {label}
                </label>
            )}

            <div className={[
                styles.field,
                error && styles.invalid,
            ].filter(Boolean).join(' ')}>

                {leftIcon && (
                    <span className={styles.icon}>
                        {leftIcon}
                    </span>
                )}

                <input
                    {...props}
                    id={inputId}
                    className={styles.input}
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                        description ? descriptionId : undefined
                    }
                />

                {rightIcon && (
                    <span className={styles.icon}>
                        {rightIcon}
                    </span>
                )}
            </div>

            {description && (
                <span
                    id={descriptionId}
                    className={
                        error ? styles.error : styles.hint
                    }
                >
                    {description}
                </span>
            )}
        </div>
    )
}