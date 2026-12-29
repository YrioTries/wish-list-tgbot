import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addAction, type ActionInput, type ActionRecord } from "./historyModel";
interface HistoryState {
  userId: string;
  records: ActionRecord[];
  personalization: boolean;
  setPersonalization: (enabled: boolean) => void;
}
export const useHistoryStore = create<HistoryState>()(
  persist(
    (set) => ({
      userId: "local-" + crypto.randomUUID(),
      records: [],
      personalization: false,
      setPersonalization: (enabled) =>
        set((s) => ({
          personalization: enabled,
          records: enabled
            ? s.records
            : s.records.filter((r) => r.kind !== "view"),
        })),
    }),
    { name: "wishly-action-history-v1" },
  ),
);
export function recordAction(input: ActionInput) {
  // Demo friend and owner share a browser. Never attribute friend activity to owner.
  try {
    if (
      JSON.parse(localStorage.getItem("wishly-social-v21") ?? "{}").state?.guest
    )
      return;
    const state = useHistoryStore.getState();
    if (input.kind === "view" && !state.personalization) return;
    useHistoryStore.setState({
      records: addAction(state.records, {
        ...input,
        id: crypto.randomUUID(),
        userId: state.userId,
        at: new Date().toISOString(),
      }),
    });
  } catch {
    // A history write must not break the original action.
  }
}
