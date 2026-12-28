import type { PropsWithChildren } from 'react'
import { BrowserRouter } from 'react-router-dom'

import { QueryProvider } from './QueryProvider'
import { ThemeProvider } from './ThemeProvider'

export function AppProviders({ children }: PropsWithChildren) {
    return (
        <ThemeProvider>
            <QueryProvider>
                <BrowserRouter>
                    {children}
                </BrowserRouter>
            </QueryProvider>
        </ThemeProvider>
    )
}