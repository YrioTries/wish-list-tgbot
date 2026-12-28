import styles from './Logo.module.css'

export function Logo() {
    return (
        <span className={styles.logo}>
            Wishly
            <svg
                className={styles.star}
                viewBox="0 0 24 24"
                aria-hidden="true"
            >
                <path
                    d="M12 0 Q14 10 24 12
                       Q14 14 12 24
                       Q10 14 0 12
                       Q10 10 12 0Z"
                    fill="currentColor"
                />
            </svg>
        </span>
    )
}