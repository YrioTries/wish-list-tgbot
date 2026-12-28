import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'light' | 'dark' | 'twilight'

type NightTheme = Exclude<Theme, 'light'>

interface ThemeState {
    theme: Theme
    nightTheme: NightTheme

    setTheme: (theme: Theme) => void
    toggleTheme: () => void
}

export const useThemeStore = create<ThemeState>()(
    persist(
        (set) => ({
            theme: 'light',
            nightTheme: 'dark',

            setTheme: (theme) =>
                set((state) => ({
                    theme,
                    nightTheme:
                        theme === 'light'
                            ? state.nightTheme
                            : theme,
                })),

            toggleTheme: () =>
                set((state) => ({
                    theme:
                        state.theme === 'light'
                            ? state.nightTheme
                            : 'light',
                })),
        }),
        {
            name: 'wishly-theme',

            partialize: (state) => ({
                theme: state.theme,
                nightTheme: state.nightTheme,
            }),
        },
    ),
)