import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/manrope'
import '@fontsource-variable/lora'
import './app/styles/palettes.css'
import './app/styles/index.css'
import './app/styles/twilight.css'
import './app/styles/decorations.css'
import { initializeMiniAppMode } from '@/shared/lib/telegram'
import { AppRouter } from './app/router/AppRouter'
initializeMiniAppMode()
createRoot(document.getElementById('root')!).render(
    <BrowserRouter>
        <AppRouter />
    </BrowserRouter>,
)
