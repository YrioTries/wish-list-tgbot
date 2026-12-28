import { requestJson } from './client'
import { getTelegramWebApp } from '@/shared/lib/telegram'

export interface SessionUser {
    id: string
    displayName: string
}
export interface Session {
    user: SessionUser
}

// Proposed endpoints, not yet implemented by the Java backend. Never call the internal bot endpoint from the frontend.
export function getSession(signal?: AbortSignal) {
    return requestJson<Session>('/api/session', { signal })
}
export function authenticateTelegram(signal?: AbortSignal) {
    const initData = getTelegramWebApp()?.initData
    if (!initData) return Promise.reject(new Error('Telegram initData отсутствует.'))
    return requestJson<Session>('/api/auth/telegram', { method: 'POST', body: { initData }, signal })
}
