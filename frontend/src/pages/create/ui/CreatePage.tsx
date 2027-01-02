import { PageHeading } from '@/shared/ui/page-heading/PageHeading'
import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useWishStore, DEFAULT_WISHLIST_ID, preferredWishlist } from '@/entities/wish'
import { WishForm } from '@/features/wish-form'
import { useDesktopViewport } from '@/shared/lib/responsive/useDesktopViewport'
import styles from '@/shared/ui/wish-page/WishPage.module.css'
import s from '@/shared/ui/discovery/Discovery.module.css'

export function CreatePage() {
    const compact = !useDesktopViewport()
    const addWish = useWishStore((state) => state.addWish)
    const lists = useWishStore((state) => state.lists)
    const navigate = useNavigate()
    const [params] = useSearchParams()
    const [listId, setListId] = useState(
        () => lists.find((list) => list.id === params.get('list'))?.id ?? DEFAULT_WISHLIST_ID,
    )
    const selected = lists.some((list) => list.id === listId)
        ? listId
        : (preferredWishlist(lists)?.id ?? DEFAULT_WISHLIST_ID)
    const back = `/wishlists?list=${encodeURIComponent(selected)}`
    return (
        <section className={compact ? styles.page + ' ' + styles.compactCreate : styles.page}>
            <Link to={back} className={styles.back} data-mini-app-back>
                <ArrowLeft size={18} aria-hidden="true" /> Мои желания
            </Link>
            <PageHeading title="Новое желание" size="wish" />
            <label className={s.field}>
                Добавить в список
                <select value={selected} onChange={(event) => setListId(event.target.value)}>
                    {lists.map((list) => (
                        <option key={list.id} value={list.id}>
                            {list.title}
                        </option>
                    ))}
                </select>
            </label>
            <WishForm
                compact={compact}
                cancelTo={back}
                onSave={async (draft, catalogId) => {
                    const id = await addWish(draft, selected, catalogId)
                    if (!id) return false
                    navigate(`/wishlists/wishes/${id}`, { replace: true })
                    return true
                }}
            />
        </section>
    )
}
