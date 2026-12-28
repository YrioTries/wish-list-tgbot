import { useLayoutEffect } from 'react'
import type { PropsWithChildren } from 'react'
import { useThemeStore } from '@/shared/config/theme'

export function ThemeProvider({ children }: PropsWithChildren) {
    const theme = useThemeStore((state) => state.theme)

    useLayoutEffect(() => {
        document.documentElement.dataset.theme = theme
    }, [theme])

    return <>{children}</>
}