import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/manrope'
import '@fontsource-variable/lora'
import './app/styles/palettes.css'
import './app/styles/index.css'
import './app/styles/twilight.css'
import './app/styles/decorations.css'
import './app/styles/card-interactions.css'
import './app/styles/search-interactions.css'
import './app/styles/navigation-interactions.css'
import { initializeCardPointer } from '@/shared/lib/card-interactions'
import { initializeMiniAppMode } from '@/shared/lib/telegram'
import { AppRouter } from './app/router/AppRouter'
initializeMiniAppMode()
initializeCardPointer()
createRoot(document.getElementById('root')!).render(
    <BrowserRouter>
        <AppRouter />
    </BrowserRouter>,
)
