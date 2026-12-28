import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import styles from './EventBanner.module.css'

interface EventBannerProps {
    title: string
    image: string
}

export function EventBanner({ title, image }: EventBannerProps) {
    return (
        <section className={styles.banner} aria-labelledby="home-event-title">
            <img className={styles.image} src={image} alt="" />

            <div className={styles.content}>
                <p className={styles.label}>Тематическое событие</p>
                <h2 id="home-event-title" className={styles.title}>
                    {title}
                </h2>
                <Link to="/events" className={styles.link}>
                    К ивентам <ArrowRight size={20} aria-hidden="true" />
                </Link>
            </div>
        </section>
    )
}
