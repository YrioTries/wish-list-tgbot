import fallback from '../assets/home/book-and-tea.png'
const files = import.meta.glob<string>('../assets/home/lost-tome.png', { eager: true, import: 'default' })
export default Object.values(files)[0] ?? fallback
