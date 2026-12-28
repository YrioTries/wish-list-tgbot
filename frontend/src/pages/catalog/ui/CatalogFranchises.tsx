import { useId, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { SecondaryNavigationButton } from '@/shared/ui/secondary-navigation/SecondaryNavigation'
import { TopicChip, TopicRail } from '@/shared/ui/topic-chip/TopicChip'
import { searchInterests } from '@/shared/lib/interests/interestModel'
import { franchisePreview } from '../model/catalogLayoutModel'
import styles from './CatalogPage.module.css'

export function CatalogFranchises({ items, selected, onSelect }: {
    items: readonly string[]
    selected: string
    onSelect: (value: string) => void
}) {
    const initial = franchisePreview(items, selected)
    const dialog = useRef<HTMLDialogElement>(null)
    const headingId = useId()
    const [query, setQuery] = useState('')
    const [opened, setOpened] = useState(false)
    function choose(item: string) {
        onSelect(item === selected ? '' : item)
        dialog.current?.close()
    }
    function chip(item: string) {
        return <TopicChip key={item} kind="franchise" label={item} pressed={selected === item} onClick={() => choose(item)} />
    }
    const matches = searchInterests(items, query)

    return (
        <section className="stack">
            <div className={styles.sectionHeader}>
                <h2>Франшизы</h2>
                {initial.length < items.length && <SecondaryNavigationButton aria-haspopup="dialog" aria-expanded={opened}
                    onClick={() => { setQuery(''); setOpened(true); dialog.current?.showModal() }}>
                    Все франшизы
                </SecondaryNavigationButton>}
            </div>
            <TopicRail label="Фильтр по франшизам" wrap>
                {initial.map(chip)}
            </TopicRail>
            <dialog ref={dialog} className={styles.franchiseDialog} aria-labelledby={headingId}
                onClose={() => { setOpened(false); setQuery('') }}
                onClick={(event) => {
                    if (event.target !== event.currentTarget) return
                    const rect = event.currentTarget.getBoundingClientRect()
                    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.current?.close()
                }}>
                <div className={styles.dialogBody}>
                    <div className={styles.sectionHeader}>
                        <h2 id={headingId}>Все франшизы</h2>
                        <button type="button" aria-label="Закрыть список франшиз" onClick={() => dialog.current?.close()}>
                            <X size={20} aria-hidden="true" />
                        </button>
                    </div>
                    <label className={styles.dialogSearch} data-search-surface>
                        <Search size={18} aria-hidden="true" />
                        <input type="search" aria-label="Поиск франшиз" placeholder="Поиск франшиз…" value={query} onChange={(event) => setQuery(event.target.value)} />
                    </label>
                    <div className={styles.franchiseList}>
                        <TopicRail label="Все франшизы" wrap>{matches.map(chip)}</TopicRail>
                        {!matches.length && <p role="status">Ничего не найдено</p>}
                    </div>
                </div>
            </dialog>
        </section>
    )
}
