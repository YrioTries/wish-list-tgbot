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
    const method = options.method ?? 'GET'
    // CSRF хранится в серверной HttpSession. Запрашиваем свежий токен перед
    // каждым изменяющим запросом: Spring Security сбрасывает его после входа/выхода.
    // При GET токен не нужен. Ручной повтор изменяющего запроса не выполняем.
    const csrf = method === 'GET' ? undefined : await requestCsrfToken(options.signal)
    const response = await fetch(url.pathname + url.search, {
        method,
        credentials: 'same-origin',
        cache: 'no-store',
        headers: {
            Accept: 'application/json',
            ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}),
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

async function requestCsrfToken(signal?: AbortSignal): Promise<string> {
    const value = await requestJson<{ token?: unknown; headerName?: unknown }>('/api/auth/csrf', { signal })
    // При ошибке сервера не отправляем незащищённый запрос и не подставляем произвольный заголовок.
    if (!value || value.headerName !== 'X-CSRF-TOKEN' || typeof value.token !== 'string'
            || !value.token.trim() || value.token.length > 1024) {
        throw new ApiError(502, 'Сервер не предоставил CSRF-токен.')
    }
    return value.token
}
