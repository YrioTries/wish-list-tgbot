export interface Quiz {
    id: string
    catalogId: string
    title: string
    questions: { text: string; options: string[]; correct: number }[]
}
export const quizzes: Quiz[] = [
    {
        id: 'chess-basics',
        catalogId: 'cat-chess',
        title: 'Шахматная разминка',
        questions: [
            {
                text: 'Сколько клеток имеет стандартная шахматная доска?',
                options: ['64', '48', '81'],
                correct: 0,
            },
            {
                text: 'Какую фигуру нельзя поставить под шах собственным ходом?',
                options: ['Слона', 'Короля', 'Пешку'],
                correct: 1,
            },
            {
                text: 'Какая фигура в начале партии ходит буквой Г?',
                options: ['Ладья', 'Ферзь', 'Конь'],
                correct: 2,
            },
        ],
    },
    {
        id: 'book-basics',
        catalogId: 'cat-dark',
        title: 'Мир фэнтези',
        questions: [
            {
                text: 'Как называют выдуманный мир, в котором происходят события произведения?',
                options: ['Тираж', 'Литературный мир', 'Оглавление'],
                correct: 1,
            },
            {
                text: 'Какой из элементов чаще всего ассоциируется с жанром фэнтези?',
                options: ['Магия', 'Деловой отчёт', 'Протокол заседания'],
                correct: 0,
            },
            {
                text: 'Как называется список глав книги?',
                options: ['Рецензия', 'Эпиграф', 'Оглавление'],
                correct: 2,
            },
        ],
    },
]
