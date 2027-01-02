import { PageHeading } from '@/shared/ui/page-heading/PageHeading'
import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useWishes, useWishStore, wishlistIdOf, type Wish } from '@/entities/wish'
import { catalogObjects } from '@/entities/catalog'
import { WishForm } from '@/features/wish-form'
import styles from '@/shared/ui/wish-page/WishPage.module.css'
import discovery from '@/shared/ui/discovery/Discovery.module.css'

function EditWish({ wish }: { wish: Wish }) {
    const lists = useWishStore((state) => state.lists)
    const updateWish = useWishStore((state) => state.updateWish)
    const navigate = useNavigate()
    const [listId, setListId] = useState(wishlistIdOf(wish))
    const [catalogId, setCatalogId] = useState(wish.catalogId ?? '')
    const details = `/wishlists/wishes/${wish.id}`

    return (
        <section className={styles.page}>
            <Link to={details} className={styles.back} data-mini-app-back>
                <ArrowLeft size={18} aria-hidden="true" /> К желанию
            </Link>
            <PageHeading title="Редактирование желания" size="wish" />
            <div className={discovery.formGrid}>
                <label className={discovery.field}>
                    Вишлист
                    <select value={listId} onChange={(event) => setListId(event.target.value)}>
                        {lists.map((list) => (
                            <option key={list.id} value={list.id}>
                                {list.title}
                            </option>
                        ))}
                    </select>
                </label>
                <label className={discovery.field}>
                    Связь с каталогом
                    <select value={catalogId} onChange={(event) => setCatalogId(event.target.value)}>
                        <option value="">Без привязки</option>
                        {catalogObjects.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.title}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
            <WishForm
                wish={wish}
                cancelTo={details}
                onSave={async (draft) => {
                    if (!await updateWish(wish.id, draft, { listId, catalogId: catalogId || null })) return false
                    navigate(details, { replace: true })
                    return true
                }}
            />
        </section>
    )
}

export function EditWishPage() {
    const { wishId } = useParams()
    const wish = useWishes().find((item) => item.id === wishId)
    if (!wish) {
        return (
            <section className={styles.page}>
                <div className={styles.empty}>
                    <h1>Желание не найдено</h1>
                    <Link to="/wishlists">Вернуться к желаниям</Link>
                </div>
            </section>
        )
    }

    return <EditWish key={wish.id} wish={wish} />
}
