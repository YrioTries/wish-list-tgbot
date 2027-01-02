import {
    createContext, useCallback, useContext, useEffect, useRef, useState,
    type ReactNode,
} from 'react'
import { ApiError, authenticateTelegram, getSession, logoutAccount, renameAccount, startWebLogin, type SessionUser } from '@/shared/api'
import { isTelegramLaunch, notifyTelegramReady, syncTelegramColors } from '@/shared/lib/telegram'
import { useSocial } from '@/features/social/store'
import { activateOwnerWishlists, suspendOwnerWishlists } from '@/entities/wish/model/wishStore'
import { initializeTheme, useWishlyTheme } from '@/shared/lib/wishlyTheme'
import { Send } from 'lucide-react'
import styles from './AccountSession.module.css'

interface Account {
    user: SessionUser
    rename: (name: string) => Promise<void>
    logout: () => Promise<void>
}
const AccountContext = createContext<Account | null>(null)
export function useAccount() {
    return useContext(AccountContext)
}

function message(error: unknown, mini: boolean) {
    if (error instanceof ApiError) {
        if (error.status === 503)
            return mini ? 'Вход через Mini App пока не настроен на сервере.' : 'Вход через Telegram на сайте пока не настроен.'
        if (error.status === 401)
            return mini ? 'Не удалось подтвердить вход. Закройте Mini App и откройте его снова из Telegram.' :
                'Не удалось подтвердить вход через Telegram. Попробуйте ещё раз.'
    }
    return 'Не удалось связаться с сервером Wishly. Попробуйте ещё раз.'
}

type Status = 'loading' | 'signedOut' | 'ready' | 'error'

export function AccountSession({ children }: { children: ReactNode }) {
    const native = isTelegramLaunch()
    // miniapp=1 is only a layout preview, not proof of identity.
    // Regular web remains a local demo unless backend mode is enabled explicitly.
    const connected = native || import.meta.env.VITE_WISHLY_BACKEND === 'true'
    const [status, setStatus] = useState<Status>(connected ? 'loading' : 'ready')
    const [user, setUser] = useState<SessionUser | null>(null)
    const [error, setError] = useState('')
    const [starting, setStarting] = useState(false)
    const controller = useRef<AbortController | null>(null)
    const theme = useWishlyTheme()

    const load = useCallback(async () => {
        controller.current?.abort()
        const operation = new AbortController()
        controller.current = operation
        suspendOwnerWishlists()
        setStatus('loading')
        setError('')
        const timer = window.setTimeout(() => operation.abort('timeout'), 20000)
        try {
            // A genuine Mini App launch always verifies signed initData instead of trusting an
            // old session cookie potentially belonging to another Telegram account.
            const session = native
                ? await authenticateTelegram(operation.signal)
                : await getSession(operation.signal)
            if (controller.current !== operation || operation.signal.aborted) return
            window.clearTimeout(timer)
            useSocial.setState({ guest: false })
            await activateOwnerWishlists(session.user.id)
            if (controller.current !== operation || operation.signal.aborted) return
            setUser(session.user)
            setStatus('ready')
        } catch (failure) {
            if (controller.current !== operation || (operation.signal.aborted && operation.signal.reason !== 'timeout')) return
            setUser(null)
            if (!native && failure instanceof ApiError && failure.status === 401) {
                const url = new URL(window.location.href)
                if (url.searchParams.get('login') === 'failed') {
                    setError('Не удалось завершить вход через Telegram. Попробуйте ещё раз.')
                    url.searchParams.delete('login')
                    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
                }
                setStatus('signedOut')
            } else {
                setError(message(failure, native))
                setStatus('error')
            }
        } finally {
            window.clearTimeout(timer)
        }
    }, [native])

    useEffect(() => {
        initializeTheme()
        void notifyTelegramReady()
        if (connected) void load()
        return () => { controller.current?.abort(); controller.current = null; if (connected) suspendOwnerWishlists() }
    }, [connected, load])
    useEffect(() => { if (native) void syncTelegramColors() }, [native, theme])

    async function signInWeb() {
        setStarting(true)
        setError('')
        const operation = new AbortController()
        const timer = window.setTimeout(() => operation.abort(), 15000)
        try {
            const url = await startWebLogin(operation.signal)
            window.location.assign(url)
        } catch (failure) {
            setError(message(failure, false))
            setStarting(false)
        } finally {
            window.clearTimeout(timer)
        }
    }
    async function rename(name: string) {
        try {
            setUser((await renameAccount(name)).user)
        } catch (failure) {
            if (failure instanceof ApiError && failure.status === 401) {
                suspendOwnerWishlists()
                setUser(null)
                setStatus('signedOut')
            }
            throw failure
        }
    }
    async function logout() {
        try {
            await logoutAccount()
            suspendOwnerWishlists()
            setUser(null)
            setError('')
            setStatus('signedOut')
        } catch (failure) {
            throw failure
        }
    }

    if (!connected) return <AccountContext.Provider value={null}>{children}</AccountContext.Provider>
    if (status === 'ready' && user) {
        return <AccountContext.Provider value={{ user, rename, logout }}>{children}</AccountContext.Provider>
    }

    return (
        <main className={styles.screen}>
            <section className={styles.panel} aria-labelledby="account-login-title">
                <h1 id="account-login-title">{status === 'loading' ? 'Вход в Wishly' : 'Войти в Wishly'}</h1>
                {status === 'loading' ? (
                    <p role="status">Подключаем аккаунт…</p>
                ) : (
                    <>
                        <p>{native ? 'Для входа нужен подтверждённый аккаунт Telegram.' : 'Войдите через Telegram, чтобы использовать один аккаунт на сайте и в Mini App. Почта и пароль не нужны.'}</p>
                        {error && <p role="alert" className={styles.error}>{error}</p>}
                        {native ? (
                            <button className={styles.primary} onClick={() => void load()}>Повторить вход</button>
                        ) : (
                            <>
                                <button className={styles.primary} disabled={starting} onClick={() => void signInWeb()}>
                                    <Send size={20} aria-hidden="true" /> {starting ? 'Открываем Telegram…' : 'Войти через Telegram'}
                                </button>
                                {status === 'error' && <button onClick={() => void load()}>Проверить подключение</button>}
                            </>
                        )}
                    </>
                )}
            </section>
        </main>
    )
}
