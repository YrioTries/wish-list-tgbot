import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import styles from './Recommendations.module.css'

export interface EventPreview {
    id: string
    title: string
    image: string
}

interface RecommendationsProps {
    items: EventPreview[]
}

export function Recommendations({ items }: RecommendationsProps) {
    if (items.length === 0) {
        return null
    }

    return (
        <section className={styles.section} aria-labelledby="home-recommendations-title">
            <div className={styles.heading}>
                <h2 id="home-recommendations-title">Рекомендуем</h2>

                <Link className={styles.all} to="/events">
                    Все события <ArrowRight size={18} aria-hidden="true" />
                </Link>
            </div>

            <div className={styles.grid}>
                {items.map((item) => (
                    <Link key={item.id} className={styles.card} data-hover-card to={`/events#${item.id}`}>
                        <img
                            className={styles.image}
                            src={item.image}
                            alt=""
                            loading="lazy"
                            decoding="async"
                        />

                        <div className={styles.info}>
                            <p className={styles.category}>Ивент</p>
                            <h3 className={styles.title}>{item.title}</h3>
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    )
}
