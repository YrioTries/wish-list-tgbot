// Same-origin gateway adapter. No request is made by importing this file.
export class ApiError extends Error {
    readonly status: number
    constructor(status: number, message: string) {
        super(message)
        this.status = status
    }
}
interface Options {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
    body?: unknown
    signal?: AbortSignal
}
export async function requestJson<T>(path: string, options: Options = {}): Promise<T> {
    // Keep requests within the configured same-origin API namespace.
    if (!/^\/api\/(?!\/)/.test(path) || path.includes('\\')) throw new Error('Invalid API path')
    const url = new URL(path, 'https://api.invalid')
    if (url.origin !== 'https://api.invalid' || !url.pathname.startsWith('/api/'))
        throw new Error('Invalid API path')
    const response = await fetch(url.pathname + url.search, {
        method: options.method ?? 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: {
            Accept: 'application/json',
            ...(options.method && options.method !== 'GET' ? { 'X-Wishly-Request': '1' } : {}),
            ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: options.signal,
    })
    if (!response.ok) throw new ApiError(response.status, 'Запрос к серверу не выполнен.')
    if (response.status === 204) return undefined as T
    if (!response.headers.get('content-type')?.toLowerCase().includes('application/json'))
        throw new ApiError(502, 'Сервер вернул неожиданный ответ.')
    return (await response.json()) as T
}
