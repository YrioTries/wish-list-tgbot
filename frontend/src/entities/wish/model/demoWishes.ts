// The assets and records here are demonstration fixtures, never server data.
import lostTome from '@/shared/art/lost-tome'
import chessDragon from '@/shared/art/chess-dragon'
import romanticBook from '@/shared/assets/home/romantic-book.png'
import darkTome from '@/shared/assets/home/dark-tome.png'
import ruins from '@/shared/assets/home/ruins.png'
import necronomicon from '@/shared/art/necronomicon'

import type { Wish } from './types'

export const demoWishes: Wish[] = [
    {
        id: 'demo-1',
        price: 1250,
        title: 'Потерянный фолиант',
        category: 'Книги',
        image: lostTome,
        createdAt: '2026-12-26T14:00:00Z',
        status: 'wanted',
        favorite: true,
    },
    {
        id: 'demo-2',
        price: 4900,
        title: 'Шахматы с драконами',
        category: 'Настольные игры',
        image: chessDragon,
        createdAt: '2026-12-25T14:00:00Z',
        status: 'wanted',
        favorite: false,
    },
    {
        id: 'demo-3',
        price: 2350,
        title: 'Роман в подарочном издании',
        category: 'Книги',
        image: romanticBook,
        createdAt: '2026-12-24T14:00:00Z',
        status: 'wanted',
        favorite: true,
    },
    {
        id: 'demo-4',
        price: 3200,
        title: 'Фолиант тёмного фэнтези',
        category: 'Книги',
        image: darkTome,
        createdAt: '2026-12-23T14:00:00Z',
        status: 'wanted',
        favorite: false,
    },
    {
        id: 'demo-5',
        price: 850,
        title: 'Картина «Забытые руины»',
        category: 'Искусство',
        image: ruins,
        createdAt: '2026-12-22T14:00:00Z',
        status: 'purchased',
        favorite: false,
    },
    {
        id: 'demo-6',
        price: 27000,
        title: 'Путешествие к старым руинам',
        category: 'Путешествия',
        image: ruins,
        createdAt: '2026-12-21T14:00:00Z',
        status: 'wanted',
        favorite: true,
    },
    {
        id: 'demo-7',
        price: 4500,
        title: 'Некрономикон',
        category: 'Книги',
        image: necronomicon,
        createdAt: '2026-12-20T14:00:00Z',
        status: 'purchased',
        favorite: false,
    },
    {
        id: 'demo-8',
        price: 690,
        title: 'Постер «Тёмный фолиант»',
        category: 'Искусство',
        image: darkTome,
        createdAt: '2026-12-19T14:00:00Z',
        status: 'wanted',
        favorite: false,
    },
]
