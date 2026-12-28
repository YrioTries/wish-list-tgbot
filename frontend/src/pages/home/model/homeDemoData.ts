import chessDragon from '@/shared/art/chess-dragon'
import ruins from '@/shared/assets/home/ruins.png'
import romanticBook from '@/shared/assets/home/romantic-book.png'

import type { EventPreview } from '@/widgets/recommendations'

// Temporary presentation fixtures, not data from a real user or API.
export const demoEvent = {
    title: 'Тайны забытых руин',
    image: ruins,
}

export const demoRecommendations: EventPreview[] = [
    {
        id: 'event-chess',
        title: 'Турнир драконьих шахмат',
        image: chessDragon,
    },
    {
        id: 'event-reading',
        title: 'Клуб вечерних читателей',
        image: romanticBook,
    },
]
