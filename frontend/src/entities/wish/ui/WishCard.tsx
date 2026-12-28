import { Check, Circle, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { WishImage } from './WishImage'

import type { Wish, WishView } from '../model/types'
import styles from './WishCard.module.css'

interface WishCardProps {
    wish: Wish
    view: WishView
    onToggleStatus: (id: string) => void
    onToggleFavorite: (id: string) => void
}

export function WishCard({ wish, view, onToggleStatus, onToggleFavorite }: WishCardProps) {
    const purchased = wish.status === 'purchased'

    return (
        <article data-hover-card className={[styles.card, view === 'list' && styles.list].filter(Boolean).join(' ')}>
            <div className={styles.media}>
                <Link
                    className={styles.imageLink}
                    data-card-title
                    data-card-focus
                    to={`/wishlists/wishes/${wish.id}`}
                    aria-label={`Открыть желание: ${wish.title}`}
                >
                    <WishImage
                        className={styles.image}
                        image={wish.image}
                        customImageUrl={wish.customImageUrl}
                    />
                </Link>

                <button
                    className={[styles.favorite, wish.favorite && styles.favoriteActive]
                        .filter(Boolean)
                        .join(' ')}
                    type="button"
                    aria-label={`Избранное: ${wish.title}`}
                    aria-pressed={wish.favorite}
                    onClick={() => onToggleFavorite(wish.id)}
                >
                    <Heart size={21} fill={wish.favorite ? 'currentColor' : 'none'} aria-hidden="true" />
                </button>
            </div>

            <div className={styles.info}>
                <div className={styles.description}>
                    <h3 className={styles.title}>
                        <Link data-card-title data-card-focus to={`/wishlists/wishes/${wish.id}`}>{wish.title}</Link>
                    </h3>
                    <p className={styles.category}>{wish.category}</p>
                </div>

                <button
                    type="button"
                    className={[styles.status, purchased && styles.purchased].filter(Boolean).join(' ')}
                    aria-label={`Куплено: ${wish.title}`}
                    aria-pressed={purchased}
                    onClick={() => onToggleStatus(wish.id)}
                >
                    {purchased ? (
                        <Check size={16} aria-hidden="true" />
                    ) : (
                        <Circle size={16} aria-hidden="true" />
                    )}
                    {purchased ? 'Куплено' : 'Желаю'}
                </button>
            </div>
        </article>
    )
}
