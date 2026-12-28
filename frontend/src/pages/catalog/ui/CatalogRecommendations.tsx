import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { carouselDirections, carouselStep } from '../model/catalogLayoutModel'
import styles from './CatalogPage.module.css'

export function CatalogRecommendations({ children, count }: { children: ReactNode; count: number }) {
    const track = useRef<HTMLDivElement>(null)
    const previous = useRef<HTMLButtonElement>(null)
    const next = useRef<HTMLButtonElement>(null)
    const [directions, setDirections] = useState({ previous: false, next: false })

    function measure() {
        const element = track.current
        if (!element) return
        const result = carouselDirections(element.scrollLeft, element.scrollWidth, element.clientWidth)
        // Do not lose the keyboard focus when an arrow disappears at an endpoint.
        if ((!result.previous && document.activeElement === previous.current)
            || (!result.next && document.activeElement === next.current)) {
            element.focus({ preventScroll: true })
        }
        setDirections((current) => current.previous === result.previous && current.next === result.next ? current : result)
    }

    useLayoutEffect(() => {
        const element = track.current
        if (!element) return
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        for (const card of element.children) observer.observe(card)
        return () => observer.disconnect()
    }, [count])

    function move(direction: -1 | 1) {
        const element = track.current
        const first = element?.firstElementChild
        if (!element || !(first instanceof HTMLElement)) return
        const style = getComputedStyle(element)
        const gap = parseFloat(style.columnGap) || 0
        const width = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
        const step = carouselStep(width, first.offsetWidth, gap)
        element.scrollBy({ left: direction * step, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }

    return (
        <section className="stack" aria-label="Рекомендации каталога">
            <h2>Может вам понравиться</h2>
            <div className={styles.carousel}>
                <div className={styles.track} ref={track} onScroll={measure} tabIndex={0}
                    role="region" aria-label="Карусель рекомендованных объектов">
                    {children}
                </div>
                {directions.previous && <button type="button" ref={previous}
                    className={styles.arrow + ' ' + styles.previous}
                    aria-label="Предыдущие рекомендации" onClick={() => move(-1)}>
                    <ChevronLeft size={23} strokeWidth={2} aria-hidden="true" />
                </button>}
                {directions.next && <button type="button" ref={next}
                    className={styles.arrow + ' ' + styles.next}
                    aria-label="Следующие рекомендации" onClick={() => move(1)}>
                    <ChevronRight size={23} strokeWidth={2} aria-hidden="true" />
                </button>}
            </div>
        </section>
    )
}
