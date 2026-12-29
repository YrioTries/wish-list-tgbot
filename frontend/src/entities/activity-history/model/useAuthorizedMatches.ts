import { useEffect, useState } from "react";
import { requestJson } from "@/shared/api/client";
import { useSocial } from "@/features/social/store";
import { useHistoryStore } from "./historyStore";
import { parseAuthorizedMatches, type AuthorizedMatch } from "./historyModel";
// Optional server adapter. Off by default until the authenticated endpoint exists.
const enabled = import.meta.env.VITE_WISHLY_SOCIAL_MATCHES === "true";
const empty: AuthorizedMatch[] = [];
export function useAuthorizedMatches(eventId: string) {
  const personalization = useHistoryStore((s) => s.personalization);
  const guest = useSocial((s) => s.guest);
  const [result, setResult] = useState<{
    eventId: string;
    matches: AuthorizedMatch[];
  } | null>(null);
  useEffect(() => {
    setResult(null);
    if (!enabled || !personalization || guest) return;
    const controller = new AbortController();
    requestJson<unknown>(
      "/api/social/matches?eventId=" + encodeURIComponent(eventId),
      { signal: controller.signal },
    )
      .then((data) => {
        if (!controller.signal.aborted)
          setResult({ eventId, matches: parseAuthorizedMatches(data) });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult(null);
      });
    return () => controller.abort();
  }, [eventId, personalization, guest]);
  return enabled && personalization && !guest && result?.eventId === eventId
    ? result.matches
    : empty;
}
