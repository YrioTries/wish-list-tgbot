import fallback from '../assets/home/collectors-edition.png'
const files = import.meta.glob<string>('../assets/home/chess-dragon.png', { eager: true, import: 'default' })
export default Object.values(files)[0] ?? fallback
