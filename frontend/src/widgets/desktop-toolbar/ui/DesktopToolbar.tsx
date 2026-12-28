import type { FormEvent } from 'react'

import { Link, useNavigate } from 'react-router-dom'
import { Bell, Plus, Search } from 'lucide-react'

import { IconButton } from '@/shared/ui/icon-button'

import styles from './DesktopToolbar.module.css'

export function DesktopToolbar() {
    const navigate = useNavigate()

    function handleSearch(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault()

        const formData = new FormData(event.currentTarget)
        const query = String(formData.get('q') ?? '').trim()

        navigate(
            query
                ? `/search?q=${encodeURIComponent(query)}`
                : '/search',
        )
    }

    return (
        <header className={styles.toolbar}>

            <form
                className={styles.search}
                onSubmit={handleSearch}
                role="search"
            >
                <button
                    className={styles.searchButton}
                    type="submit"
                    aria-label="Поиск"
                >
                    <Search size={24} />
                </button>

                <input
                    name="q"
                    type="search"
                    placeholder="Поиск по Wishly"
                    aria-label="Поиск по Wishly"
                    className={styles.input}
                />
            </form>

            <IconButton
                variant="ghost"
                label="Уведомления пока недоступны"
                icon={<Bell size={25} />}
                disabled
            />

            <Link
                to="/create"
                className={styles.create}
            >
                <Plus size={24} />
                <span>Добавить желание</span>
            </Link>

        </header>
    )
}