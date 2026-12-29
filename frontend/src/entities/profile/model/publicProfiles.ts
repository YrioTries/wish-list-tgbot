import { demoPeople } from "@/entities/activity";
import { normalizePalette } from "@/shared/lib/theme/palette";
import {
  resolvePublicPresentation,
  type PublicAppearance,
} from "@/shared/lib/personalization/model";

/** Local demonstration publications. Replace this registry with authorized server responses
 * when real profiles become available. Nothing here is copied into the viewer's store.
 */
const publications: Record<string, PublicAppearance> = {
  "friend-alisa": {
    palette: "rosewood",
    equipped: {
      profile: "profile-book",
      panels: "panels-branches",
      background: "base",
    },
  },
  "friend-mark": {
    palette: "dark",
    equipped: {
      profile: "profile-cottage",
      panels: "panels-lantern",
      background: "background-evening",
    },
  },
  "friend-ira": {
    palette: "light",
    equipped: { profile: "profile-ruins", panels: "base", background: "base" },
  },
};

export function findPublicProfile(pathname: string) {
  const match = /^\/profile\/([^/]+)\/?$/i.exec(pathname);
  if (!match) return undefined;
  let id: string;
  try {
    id = decodeURIComponent(match[1]);
  } catch {
    return undefined;
  }
  const person = demoPeople.find((p) => p.id === id);
  if (!person || !Object.hasOwn(publications, person.id)) return undefined;
  const appearance = publications[person.id];
  return {
    ...person,
    presentation: resolvePublicPresentation(
      normalizePalette(appearance.palette),
      appearance,
    ),
  };
}
