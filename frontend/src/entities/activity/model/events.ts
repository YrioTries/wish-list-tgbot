import ruins from '@/shared/assets/home/ruins.png'
import chess from '@/shared/art/chess-dragon'
import romantic from '@/shared/assets/home/romantic-book.png'
import type { EventDefinition } from './activityModel'

export const demoEvents: readonly EventDefinition[] = [
    {
        id: 'event-ruins',
        title: 'Тайны забытых руин',
        description: 'Изучите подсказку и разгадайте загадку старинного города.',
        tags: ['История', 'Фэнтези', 'Путешествия', 'Искусство', 'Творчество'],
        catalogIds: ['cat-ruins'],
        action: 'Изучаю',
        image: ruins,
        question:
            'На арке вырезаны три символа: солнце, луна и звезда. В записке сказано: «Я вижу свет, но не горю; меня видно ночью». Какой символ выбрать, если речь о спутнике Земли?',
        answers: ['Солнце', 'Луна', 'Звезда'],
        correct: 1,
        reward: 'Хранитель руин',
    },
    {
        id: 'event-chess',
        title: 'Турнир драконьих шахмат',
        description: 'Решите небольшую шахматную задачу.',
        tags: ['Шахматы', 'Фэнтези', 'Коллекционирование', 'Игры'],
        catalogIds: ['cat-chess'],
        action: 'Сыграл',
        image: chess,
        question: 'Какая шахматная фигура может перепрыгивать через другие фигуры своим обычным ходом?',
        answers: ['Ладья', 'Конь', 'Слон'],
        correct: 1,
        reward: 'Драконий стратег',
    },
    {
        id: 'event-reading',
        title: 'Клуб вечерних читателей',
        description: 'Разгадайте загадку библиотекаря.',
        tags: ['Книги', 'Романтика', 'Фэнтези'],
        catalogIds: ['cat-romance', 'cat-dark', 'cat-lost'],
        action: 'Читаю',
        image: romantic,
        question: 'Что может путешествовать по всему миру, не покидая книжной полки?',
        answers: ['Закрытая дверь', 'Читательская история', 'Ключ от шкафа'],
        correct: 1,
        reward: 'Вечерний читатель',
    },
]
export const demoPeople = [
    {
        id: 'friend-alisa',
        name: 'Алиса',
        interests: ['Книги', 'Фэнтези', 'Романтика'],
        eventId: 'event-reading',
    },
    { id: 'friend-mark', name: 'Марк', interests: ['Шахматы', 'Фэнтези'], eventId: 'event-chess' },
    {
        id: 'friend-ira',
        name: 'Ирина',
        interests: ['История', 'Искусство', 'Путешествия'],
        eventId: 'event-ruins',
    },
]
