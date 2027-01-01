import { normalizeProfileVisibility, type ProfileVisibility } from "@/shared/lib/privacy/profileVisibility";
import { recordAction } from "@/entities/activity-history/model/historyStore";
import { quizzes } from "./quizzes";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  getCatalogObject,
  interestTags,
  normalize,
  catalogObjects,
} from "@/entities/catalog";
import type { CatalogProposal } from "@/entities/catalog";
import type { Activity, EventDefinition } from "./activityModel";
import { canCompleteEvent } from "./activityModel";
import { changeInterestPin } from "@/shared/lib/interests/interestModel";

interface Profile {
  name: string;
  bio: string;
  interests: string[];
}
interface State {
  profile: Profile;
  interestVisibility: Record<string, ProfileVisibility>;
  setInterestVisibility: (tag: string, value: ProfileVisibility) => void;
  pinnedInterests: string[];
  toggleInterestPin: (tag: string) => boolean;
  activities: Activity[];
  joined: string[];
  completed: string[];
  rewards: string[];
  contacts: string[];
  proposals: CatalogProposal[];
  quizResults: Record<string, number>;
  saveProfile: (name: string, bio: string) => boolean;
  toggleInterest: (tag: string) => void;
  markActivity: (catalogId: string) => void;
  unmarkActivity: (catalogId: string) => void;
  join: (eventId: string) => void;
  leave: (eventId: string) => void;
  finish: (event: EventDefinition, answer: number) => boolean;
  toggleContact: (id: string) => void;
  propose: (draft: Omit<CatalogProposal, "id" | "submittedAt">) => boolean;
  saveQuizResult: (id: string, score: number) => void;
}

export const useActivityStore = create<State>()(
  persist(
    (set, get) => ({
      profile: { name: "Мой профиль", bio: "", interests: [] },
      interestVisibility: {},
      setInterestVisibility: (tag, value) => {
        if (!get().profile.interests.includes(tag)) return;
        set(state => ({ interestVisibility: { ...state.interestVisibility, [tag]: normalizeProfileVisibility(value) } }));
      },
      pinnedInterests: [],
      toggleInterestPin: (tag) => {
        const next = changeInterestPin(
          interestTags,
          get().pinnedInterests,
          tag,
        );
        if (!next) return false;
        set({ pinnedInterests: next });
        return true;
      },
      activities: [],
      joined: [],
      completed: [],
      rewards: [],
      contacts: [],
      proposals: [],
      quizResults: {},
      saveProfile: (name, bio) => {
        if (!name.trim() || name.trim().length > 40 || bio.trim().length > 300)
          return false;
        set((state) => ({
          profile: { ...state.profile, name: name.trim(), bio: bio.trim() },
        }));
        return true;
      },
      toggleInterest: (tag) => {
        if (!interestTags.includes(tag)) return;
        set((state) => ({
          profile: {
            ...state.profile,
            interests: state.profile.interests.includes(tag)
              ? state.profile.interests.filter((item) => item !== tag)
              : [...state.profile.interests, tag],
          },
        }));
      },
      markActivity: (id) => {
        const object = getCatalogObject(id);
        if (!object) return;
        set((state) => ({
          activities: [
            ...state.activities.filter((item) => item.catalogId !== id),
            {
              catalogId: id,
              action: object.action,
              tags: object.tags,
              at: new Date().toISOString(),
            },
          ],
        }));
      },
      unmarkActivity: (id) =>
        set((state) => ({
          activities: state.activities.filter((item) => item.catalogId !== id),
        })),
      join: (id) =>
        set((state) => ({
          joined: state.joined.includes(id)
            ? state.joined
            : [...state.joined, id],
        })),
      leave: (id) =>
        set((state) => ({
          joined: state.joined.filter((item) => item !== id),
        })),
      finish: (event, answer) => {
        const state = get();
        if (state.joined.includes(event.id) && !state.completed.includes(event.id) && Number.isInteger(answer) && answer >= 0 && answer < event.answers.length)
          recordAction({kind:"decision",objectId:event.id,objectType:"event",title:event.title,scope:"public",metadata:{answer,label:event.answers[answer]}});
        if (
          !canCompleteEvent(
            state.joined,
            state.completed,
            event.id,
            answer,
            event.correct,
          )
        )
          return false;
        set({
          completed: [...state.completed, event.id],
          rewards: [...new Set([...state.rewards, event.reward])],
        });
        recordAction({kind:"event",objectId:event.id,objectType:"event",title:event.title,scope:"public"});
        return true;
      },
      toggleContact: (id) =>
        set((state) => ({
          contacts: state.contacts.includes(id)
            ? state.contacts.filter((item) => item !== id)
            : [...state.contacts, id],
        })),
      propose: (draft) => {
        const clean = {
          title: draft.title.trim(),
          category: draft.category.trim(),
          description: draft.description.trim(),
          genres: [...new Set(draft.genres ?? [])],
          themes: [...new Set(draft.themes ?? [])],
          interests: [...new Set(draft.interests ?? [])],
          franchises: [...new Set(draft.franchises ?? [])],
        };
        if (
          !clean.title ||
          !clean.category ||
          clean.title.length > 120 ||
          clean.category.length > 60 ||
          clean.description.length > 1000
        )
          return false;
        if (
          [...catalogObjects, ...get().proposals].some(
            (item) => normalize(item.title) === normalize(clean.title),
          )
        )
          return false;
        set((state) => ({
          proposals: [
            ...state.proposals,
            {
              ...clean,
              id: crypto.randomUUID(),
              submittedAt: new Date().toISOString(),
            },
          ],
        }));
        return true;
      },
      saveQuizResult: (id, score) => {
        set((state) => ({
          quizResults: {
            ...state.quizResults,
            [id]: Math.max(state.quizResults[id] ?? 0, score),
          },
        }));
        const quiz=quizzes.find(q=>q.id===id);
        if(quiz)recordAction({kind:"quiz",objectId:id,objectType:"quiz",title:quiz.title,scope:"public",metadata:{score,catalogId:quiz.catalogId}});
      },
    }),
    { name: "wishly-demo-activity" },
  ),
);
