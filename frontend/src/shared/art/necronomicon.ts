import fallback from '../assets/home/reading-club.png'
const files = import.meta.glob<string>('../assets/home/necronomicon.png', { eager: true, import: 'default' })
export default Object.values(files)[0] ?? fallback
