import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addAction, type ActionInput, type ActionRecord } from "./historyModel";
interface HistoryState {
  userId: string;
  records: ActionRecord[];
}
export const useHistoryStore = create<HistoryState>()(
  persist<HistoryState>(
    () => ({
      userId: "local-" + crypto.randomUUID(),
      records: [],
    }),
    {
      name: "wishly-action-history-v1",
      partialize: ({ userId, records }) => ({ userId, records }),
      merge: (saved, current) => {
        const data = (saved ?? {}) as Partial<HistoryState>;
        return {
          userId: typeof data.userId === "string" ? data.userId : current.userId,
          records: Array.isArray(data.records) ? data.records.map(record =>
            record.kind === "received" || record.kind === "view" ? { ...record, scope: "private" as const } : record
          ) : current.records,
        };
      },
    },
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
