import { requestJson } from './client'
import { connectTelegram } from '@/shared/lib/telegram'

export interface SessionUser {
    id: string
    displayName: string
}
export interface Session {
    user: SessionUser
}

function verifiedSession(value: unknown): Session {
    const user = (value as Partial<Session> | undefined)?.user
    if (!user || typeof user.id !== 'string' || !/^\d+$/.test(user.id) ||
        typeof user.displayName !== 'string' || !user.displayName.trim()) {
        throw new Error('Некорректный ответ сервера.')
    }
    return { user: { id: user.id, displayName: user.displayName } }
}

export async function getSession(signal?: AbortSignal) {
    return verifiedSession(await requestJson<unknown>('/api/session', { signal }))
}

export async function authenticateTelegram(signal?: AbortSignal) {
    const initData = (await connectTelegram())?.initData
    if (!initData) throw new Error('Telegram initData отсутствует. Откройте приложение из бота.')
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    return verifiedSession(await requestJson<unknown>('/api/auth/telegram', { method: 'POST', body: { initData }, signal }))
}

export async function startWebLogin(signal?: AbortSignal) {
    const response = await requestJson<{ authorizationUrl: string }>('/api/auth/web/start', {
        method: 'POST', signal,
    })
    // Ссылка ведёт на наш OAuth2AuthorizationRequestRedirectFilter.
    // Перенаправление к Telegram, state, nonce и PKCE создаёт Spring Security.
    const url = new URL(response.authorizationUrl, window.location.origin)
    if (url.origin !== window.location.origin || url.pathname !== '/api/auth/web/authorize/telegram'
        || url.username || url.password || url.search || url.hash)
        throw new Error('Некорректная ссылка авторизации.')
    return url.href
}

export async function renameAccount(displayName: string, signal?: AbortSignal) {
    return verifiedSession(await requestJson<unknown>('/api/session', {
        method: 'PATCH', body: { displayName }, signal,
    }))
}
export function logoutAccount(signal?: AbortSignal) {
    return requestJson<void>('/api/session', { method: 'DELETE', signal })
}
