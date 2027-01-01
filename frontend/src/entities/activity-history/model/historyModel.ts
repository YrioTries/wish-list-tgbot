export const actionLabels = {
  bookmark: "Добавлено в закладки",
  wishlist: "Добавлено в вишлист",
  received: "Получено",
  quiz: "Тест пройден",
  event: "Событие пройдено",
  decision: "Решение в событии",
  tier: "Оценка в тир-листе",
  bundle: "Подборка завершена",
  view: "Просмотр",
} as const;
export type ActionKind = keyof typeof actionLabels;
export type ActionInput = {
  kind: ActionKind;
  objectId: string;
  objectType: "catalog" | "wish" | "quiz" | "event" | "collection";
  title: string;
  // Even public source records require current server-side ACL verification.
  scope: "private" | "friends" | "link" | "public";
  contextId?: string;
  metadata?: Record<string, string | number | boolean>;
};
export type ActionRecord = ActionInput & {
  id: string;
  userId: string;
  at: string;
};
export function addAction(
  records: readonly ActionRecord[],
  action: ActionRecord,
): ActionRecord[] {
  if (action.kind === "received" || action.kind === "view") action = { ...action, scope: "private" };
  // At most one weak view signal per user and object. Repeated decisions replace
  // the latest identical decision, rather than creating unlimited evidence.
  const dedup = action.kind === "view" || action.kind === "decision";
  return [
    action,
    ...records.filter(
      (r) =>
        !(
          dedup &&
          r.userId === action.userId &&
          r.kind === action.kind &&
          r.objectType === action.objectType &&
          r.objectId === action.objectId &&
          (action.kind === "view" ||
            r.metadata?.answer === action.metadata?.answer)
        ),
    ),
  ];
}
export function significantActions(
  records: readonly ActionRecord[],
  userId: string,
) {
  return records.filter((r) => r.userId === userId && r.kind !== "view");
}
export type SharedActionKind = Exclude<ActionKind, "view">;
export type AuthorizedMatch = {
  participantId: string;
  displayName: string;
  sharedThemes: string[];
  sharedActions: { kind: SharedActionKind; title: string }[];
  meeting?: { id: string; title: string };
};
// API response is a server-authorized projection, never raw history records.
export function parseAuthorizedMatches(value: unknown): AuthorizedMatch[] {
  if (!Array.isArray(value)) return [];
  const result: AuthorizedMatch[] = [];
  for (const raw of value) {
    if (
      !raw ||
      typeof raw !== "object" ||
      raw.authorized !== true ||
      typeof raw.participantId !== "string" ||
      !raw.participantId ||
      typeof raw.displayName !== "string" ||
      !raw.displayName
    )
      continue;
    const sharedActions = Array.isArray(raw.sharedActions)
      ? raw.sharedActions
          .filter(
            (a: any) =>
              a &&
              a.authorized === true &&
              a.kind !== "view" && a.kind !== "received" &&
              Object.hasOwn(actionLabels, a.kind) &&
              typeof a.title === "string" &&
              a.title &&
              (a.scope === "public" || a.scope === "friends"),
          )
          .map((a: any) => ({
            kind: a.kind as SharedActionKind,
            title: a.title as string,
          }))
      : [];
    const sharedThemes = Array.isArray(raw.sharedThemes)
      ? raw.sharedThemes.filter(
          (t: unknown): t is string => typeof t === "string" && !!t,
        )
      : [];
    const meeting =
      raw.meeting?.authorized === true &&
      typeof raw.meeting.id === "string" &&
      typeof raw.meeting.title === "string"
        ? { id: raw.meeting.id, title: raw.meeting.title }
        : undefined;
    if (!sharedActions.length && !sharedThemes.length && !meeting) continue;
    if (result.some((m) => m.participantId === raw.participantId)) continue;
    result.push({
      participantId: raw.participantId,
      displayName: raw.displayName,
      sharedThemes,
      sharedActions,
      meeting,
    });
  }
  return result;
}
