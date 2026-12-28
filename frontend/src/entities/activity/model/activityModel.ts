export interface Activity {
    catalogId: string
    action: string
    tags: readonly string[]
    at: string
}
export interface EventDefinition {
    id: string
    title: string
    description: string
    tags: readonly string[]
    catalogIds: readonly string[]
    image: string
    action: string
    question: string
    answers: readonly string[]
    correct: number
    reward: string
}
export function eventMatch(
    event: EventDefinition,
    interests: readonly string[],
    activities: readonly Activity[],
) {
    const shared = event.tags.filter((tag) => interests.includes(tag))
    const actions = activities.filter(
        (activity) => event.catalogIds.includes(activity.catalogId) && activity.action === event.action,
    )
    return { shared, actions, score: shared.length + actions.length * 4 }
}
export function canCompleteEvent(
    joined: readonly string[],
    completed: readonly string[],
    eventId: string,
    answer: number,
    correct: number,
) {
    return joined.includes(eventId) && !completed.includes(eventId) && answer === correct
}
