import { BookOpen, Sparkles, Trophy, UsersRound, Gift, LayoutGrid } from 'lucide-react'
import { TopicChip, TopicRail, topicCatalogLink } from '@/shared/ui/topic-chip/TopicChip'
import { useActivityStore } from '@/entities/activity'
import { Link } from 'react-router-dom'

import { filterAndSortWishes, useWishes } from '@/entities/wish'

import { EventBanner } from '@/widgets/event-banner'
import { WishGallery } from '@/widgets/wish-gallery'
import { Recommendations } from '@/widgets/recommendations'

import { demoEvent, demoRecommendations } from '../model/homeDemoData'

import styles from './HomePage.module.css'

const quickActions = [
    { label: 'Желания', path: '/wishlists', icon: Sparkles, color: 'peach' },
    { label: 'Ивенты', path: '/events', icon: UsersRound, color: 'lavender' },
    { label: 'Тесты', path: '/tests', icon: Trophy, color: 'pink' },
    { label: 'Подборки', path: '/collections', icon: BookOpen, color: 'violet' },
    { label: 'Каталог', path: '/catalog', icon: LayoutGrid, color: 'lavender' },
    { label: 'Подарки', path: '/gifts', icon: Gift, color: 'peach' },
] as const

export function HomePage() {
    const wishes = useWishes()
    const interests = useActivityStore((state) => state.profile.interests)
    const recentWishes = filterAndSortWishes(wishes, 'wanted', 'newest').slice(0, 4)

    return (
        <div className={styles.page}>
            <h1 className={styles.visuallyHidden}>Главная</h1>

            <EventBanner {...demoEvent} />

            <nav className={styles.quickActions} aria-label="Быстрые действия">
                {quickActions.map(({ label, path, icon: Icon, color }) => (
                    <Link key={path} to={path} className={styles.action} data-shortcut={path}>
                        <span className={`${styles.actionIcon} ${styles[color]}`}>
                            <Icon size={26} strokeWidth={1.8} aria-hidden="true" />
                        </span>
                        <span>{label}</span>
                    </Link>
                ))}
            </nav>

            <WishGallery wishes={recentWishes} />

            <section className={styles.interests} aria-labelledby="home-interests-heading">
                <h2 id="home-interests-heading">Мои интересы</h2>
                <TopicRail label="Мои интересы">
                    {interests.length ? (
                        interests.map((tag) => <TopicChip key={tag} label={tag} to={topicCatalogLink(tag)} />)
                    ) : (
                        <TopicChip label="Выбрать интересы" to="/profile?edit=1" />
                    )}
                </TopicRail>
            </section>
            <Recommendations items={demoRecommendations} />
        </div>
    )
}
