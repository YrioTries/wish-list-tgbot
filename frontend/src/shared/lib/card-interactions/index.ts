// Treat touch contact separately from an actual cursor on hybrid devices.
export function initializeCardPointer() {
    const root = document.documentElement
    const update = (event: PointerEvent) => {
        const pointer = event.pointerType === 'mouse' ? 'mouse' : 'other'
        if (root.dataset.cardPointer !== pointer) root.dataset.cardPointer = pointer
    }
    for (const type of ['pointerover', 'pointermove', 'pointerdown'] as const) {
        window.addEventListener(type, update, { passive: true })
    }
}

// Fixed-position menus live outside transformed cards; follow their anchors
// while an entering or leaving hover animation is underway.
export function observeCardMotion(anchor: HTMLElement | null, position: () => void) {
    const card = anchor?.closest<HTMLElement>('[data-hover-card]')
    if (!card) return () => {}
    let frame = 0
    const follow = () => {
        position()
        frame = requestAnimationFrame(follow)
    }
    const start = () => {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(follow)
    }
    const stop = () => {
        cancelAnimationFrame(frame)
        position()
    }
    const transition = (event: TransitionEvent) => {
        if (event.target !== card || event.propertyName !== 'transform') return
        if (event.type === 'transitionrun') start()
        else stop()
    }
    for (const type of ['transitionrun', 'transitionend', 'transitioncancel'] as const) {
        card.addEventListener(type, transition)
    }
    // A card can already be in motion when its action menu opens.
    if (card.getAnimations().some(animation => animation.playState === 'running')) start()
    return () => {
        cancelAnimationFrame(frame)
        for (const type of ['transitionrun', 'transitionend', 'transitioncancel'] as const) {
            card.removeEventListener(type, transition)
        }
    }
}
