export type ProfileVisibility = 'public' | 'friends' | 'private'
export const profileVisibilityLabels: Record<ProfileVisibility, string> = {
    public: 'Все',
    friends: 'Друзья',
    private: 'Только я',
}
export type Viewer = 'owner' | 'friend' | 'visitor'
export function normalizeProfileVisibility(value: unknown): ProfileVisibility {
    return value === 'public' || value === 'friends' ? value : 'private'
}
export function visibleProfileValues(
    values: readonly string[], visibility: Readonly<Record<string, ProfileVisibility>> | undefined, viewer: Viewer,
): string[] {
    if (viewer === 'owner') return [...values]
    return values.filter(value => {
        const scope = normalizeProfileVisibility(visibility?.[value])
        return scope === 'public' || scope === 'friends' && viewer === 'friend'
    })
}
