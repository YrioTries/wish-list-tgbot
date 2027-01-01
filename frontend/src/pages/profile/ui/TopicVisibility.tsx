import { normalizeProfileVisibility, profileVisibilityLabels, type ProfileVisibility } from '@/shared/lib/privacy/profileVisibility'

export function TopicVisibility({
    name, value, onChange,
}: { name: string; value?: ProfileVisibility; onChange: (scope: ProfileVisibility) => void }) {
    return (
        <label className="line">
            <span style={{ flex: 1 }}>{name}</span>
            <select aria-label={'Видимость: ' + name} value={normalizeProfileVisibility(value)}
                onChange={event => onChange(normalizeProfileVisibility(event.target.value))}>
                {Object.entries(profileVisibilityLabels).map(([id, label]) => (
                    <option key={id} value={id}>{label}</option>
                ))}
            </select>
        </label>
    )
}
