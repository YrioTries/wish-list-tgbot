import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useActivityStore } from '@/entities/activity'
import { interestTags, getCatalogObject } from '@/entities/catalog'
import { useSocial, useVisible, readPhoto } from '@/features/social/store'
import { TopicChip, TopicRail, topicCatalogLink } from '@/shared/ui/topic-chip/TopicChip'
import { series } from '@/features/social/series'
import ruins from '@/shared/assets/home/ruins.png'
import cottage from '@/shared/assets/home/cottage.png'
import book from '@/shared/assets/home/romantic-book.png'
const backgrounds: Record<string, string> = { ruins, cottage, book }
export function ProfilePage() {
    const {
        profile,
        saveProfile,
        toggleInterest,
        activities,
        unmarkActivity: unmark,
        rewards,
        contacts,
    } = useActivityStore()
    const { guest, lists } = useVisible()
    const { avatar, wallpaper, patch, franchises, saved } = useSocial()
    const [params, setParams] = useSearchParams()
    const [edit, toggle] = useState(() => !guest && params.get('edit') === '1'),
        [name, setName] = useState(profile.name),
        [bio, setBio] = useState(profile.bio),
        [error, set] = useState('')
    return (
        <section
            className={'profile ' + wallpaper}
            style={{
                backgroundImage:
                    'linear-gradient(90deg, #151021ee, #15102188 65%, #15102133),url(' +
                    backgrounds[wallpaper] +
                    ')',
            }}
        >
            <header>
                <div className="avatar">{avatar ? <img src={avatar} alt="" /> : profile.name[0]}</div>
                <div>
                    <h1>{profile.name}</h1>
                    <p>{profile.bio}</p>
                    {!guest && (
                        <button
                            onClick={() => {
                                toggle(!edit)
                                if (edit && params.has('edit')) setParams({}, { replace: true })
                            }}
                        >
                            {edit ? 'Закрыть' : 'Настроить профиль'}
                        </button>
                    )}
                </div>
            </header>
            <div className="columns">
                <div className="stack">
                    {edit && !guest && (
                        <div className="box stack">
                            <input
                                aria-label="Имя"
                                maxLength={40}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                            <textarea
                                placeholder="О себе"
                                value={bio}
                                maxLength={300}
                                onChange={(e) => setBio(e.target.value)}
                            />
                            <button
                                className="cta"
                                onClick={() => {
                                    if (saveProfile(name, bio)) {
                                        toggle(false)
                                        if (params.has('edit')) setParams({}, { replace: true })
                                        set('')
                                    } else set('Введите имя')
                                }}
                            >
                                Сохранить имя и описание
                            </button>
                            <label>
                                Фото
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={async (e) => {
                                        try {
                                            if (e.target.files?.[0])
                                                patch({ avatar: await readPhoto(e.target.files[0]) })
                                        } catch {
                                            set('Ошибка загрузки фото')
                                        }
                                    }}
                                />
                            </label>
                            {error}
                            <label>
                                Обои{' '}
                                <select
                                    value={wallpaper}
                                    onChange={(e) => patch({ wallpaper: e.target.value })}
                                >
                                    <option value="ruins">Лунные руины</option>
                                    <option value="cottage">Коттедж</option>
                                    <option value="book">Розы</option>
                                </select>
                            </label>
                            <h2>Любимые франшизы</h2>
                            <TopicRail label="Выбор франшиз" wrap>
                                {series.map((f) => (
                                    <TopicChip
                                        key={f.name}
                                        kind="franchise"
                                        label={f.name}
                                        pressed={franchises.includes(f.name)}
                                        onClick={() =>
                                            patch({
                                                franchises: franchises.includes(f.name)
                                                    ? franchises.filter((n) => n !== f.name)
                                                    : [...franchises, f.name],
                                            })
                                        }
                                    />
                                ))}
                            </TopicRail>
                            <h2>Интересы</h2>
                            <TopicRail label="Выбор интересов" wrap>
                                {interestTags.map((tag) => (
                                    <TopicChip
                                        key={tag}
                                        label={tag}
                                        pressed={profile.interests.includes(tag)}
                                        onClick={() => toggleInterest(tag)}
                                    />
                                ))}
                            </TopicRail>
                        </div>
                    )}
                    <div className="box stack">
                        <h2>Любимые франшизы</h2>
                        <TopicRail label="Любимые франшизы">
                            {series
                                .filter((f) => franchises.includes(f.name))
                                .map((f) =>
                                    guest ? (
                                        <TopicChip key={f.name} label={f.name} kind="franchise" />
                                    ) : (
                                        <TopicChip
                                            key={f.name}
                                            label={f.name}
                                            kind="franchise"
                                            to={topicCatalogLink(f.name, 'franchise')}
                                        />
                                    ),
                                )}
                            {!franchises.length && 'Пока не выбраны'}
                        </TopicRail>
                        <h2>Интересы</h2>
                        <TopicRail label="Интересы профиля">
                            {profile.interests.map((tag) =>
                                guest ? (
                                    <TopicChip key={tag} label={tag} />
                                ) : (
                                    <TopicChip key={tag} label={tag} to={topicCatalogLink(tag)} />
                                ),
                            )}
                            {!profile.interests.length &&
                                (guest ? (
                                    'Пока не выбраны'
                                ) : (
                                    <TopicChip label="Выбрать интересы" onClick={() => toggle(true)} />
                                ))}
                        </TopicRail>
                    </div>
                    <div className="box stack">
                        <h2>Вишлисты</h2>
                        {lists.map((l) => (
                            <Link key={l.id} to={'/wishlists?list=' + l.id}>
                                {l.title} ↗
                            </Link>
                        ))}
                    </div>
                    {!guest && (
                        <div className="box stack">
                            <h2>Мои действия</h2>
                            {activities.map((a) => (
                                <div key={a.catalogId} className="line">
                                    {a.action} · {getCatalogObject(a.catalogId)?.title}
                                    <button onClick={() => unmark(a.catalogId)}>Убрать</button>
                                </div>
                            ))}
                            <Link to="/catalog">Каталог ↗</Link>
                        </div>
                    )}
                </div>
                <div className="box stack">
                    <h2>Дневник</h2>
                    {rewards.map((r) => (
                        <p key={r}>✦ {r}</p>
                    ))}
                    <p>Награды · {rewards.length}</p>
                    <p>Друзья · {contacts.length}</p>
                    {!guest && (
                        <>
                            <Link to="/saved">Закладки · {saved.length}</Link>
                            <Link to="/events">События ↗</Link>
                        </>
                    )}
                </div>
            </div>
        </section>
    )
}
