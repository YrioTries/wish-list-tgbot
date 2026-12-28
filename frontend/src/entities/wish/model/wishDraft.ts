import type { Wish, WishDraft, WishPriority } from './types'

export type WishErrors = Partial<Record<keyof WishDraft, string>>

export const priorities: Record<WishPriority, string> = {
    low: 'Невысокий',
    normal: 'Обычный',
    high: 'Высокий',
}

export function toWishDraft(wish?: Wish): WishDraft {
    return {
        price: wish?.price ?? null,
        photo: wish?.photo ?? '',
        title: wish?.title ?? '',
        category: wish?.category ?? '',
        url: wish?.url ?? '',
        customImageUrl: wish?.customImageUrl ?? '',
        note: wish?.note ?? '',
        priority: wish?.priority ?? 'normal',
    }
}

export function isWebUrl(value: string): boolean {
    try {
        const url = new URL(value)
        return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password
    } catch {
        return false
    }
}

export function validateWishDraft(
    draft: WishDraft,
): { ok: true; value: WishDraft } | { ok: false; errors: WishErrors } {
    const value: WishDraft = {
        price: draft.price ?? null,
        photo: draft.photo ?? '',
        title: draft.title.trim(),
        category: draft.category.trim(),
        url: draft.url.trim(),
        customImageUrl: draft.customImageUrl.trim(),
        note: draft.note.trim(),
        priority: draft.priority,
    }
    const errors: WishErrors = {}

    if (value.price != null && (!Number.isSafeInteger(value.price) || value.price < 0))
        errors.price = 'Введите целую сумму от 0 ₽.'
    if (!value.title) errors.title = 'Введите название желания.'
    else if (value.title.length > 120) errors.title = 'Не более 120 символов.'
    if (value.category.length > 60) errors.category = 'Не более 60 символов.'
    if (value.note.length > 1000) errors.note = 'Не более 1000 символов.'

    for (const field of ['url', 'customImageUrl'] as const) {
        if (value[field] && (value[field].length > 2048 || !isWebUrl(value[field]))) {
            errors[field] = 'Введите корректную ссылку http:// или https://.'
        }
    }

    if (!['low', 'normal', 'high'].includes(value.priority)) {
        errors.priority = 'Выберите приоритет.'
    }

    if (Object.keys(errors).length) return { ok: false, errors }
    return { ok: true, value: { ...value, category: value.category || 'Без категории' } }
}

export function makeWish(draft: WishDraft, id: string, createdAt: string): Wish {
    return {
        ...draft,
        id,
        createdAt,
        image: '',
        status: 'wanted',
        favorite: false,
    }
}
