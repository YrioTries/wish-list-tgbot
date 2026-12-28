import { SecondaryNavigationLink } from '@/shared/ui/secondary-navigation/SecondaryNavigation'
import { Link } from 'react-router-dom'
import { WishImage } from '@/entities/wish'

import styles from './WishGallery.module.css'

export interface WishPreview {
    id: string
    title: string
    category: string
    image: string
    customImageUrl?: string
}

interface WishGalleryProps {
    wishes: WishPreview[]
}

export function WishGallery({ wishes }: WishGalleryProps) {
    return (
        <section className={styles.section} aria-labelledby="home-wishes-title">
            <div className={styles.heading}>
                <h2 id="home-wishes-title">Мои желания</h2>

                <SecondaryNavigationLink to="/wishlists" aria-label="Все желания">
                    Все
                </SecondaryNavigationLink>
            </div>

            {wishes.length === 0 ? (
                <div className={styles.empty}>
                    <p>Пока нет желаний.</p>
                    <Link to="/create">Добавить желание</Link>
                </div>
            ) : (
                <div className={styles.grid}>
                    {wishes.map((wish) => (
                        <Link key={wish.id} className={styles.card} data-hover-card to={`/wishlists/wishes/${wish.id}`}>
                            <WishImage
                                className={styles.image}
                                image={wish.image}
                                customImageUrl={wish.customImageUrl}
                            />

                            <div className={styles.info}>
                                <h3 className={styles.title}>{wish.title}</h3>
                                <p className={styles.category}>{wish.category}</p>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </section>
    )
}
