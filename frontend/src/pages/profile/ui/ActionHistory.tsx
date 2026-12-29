import { useState } from "react";
import { History } from "lucide-react";
import { useHistoryStore } from "@/entities/activity-history/model/historyStore";
import {
  actionLabels,
  significantActions,
} from "@/entities/activity-history/model/historyModel";
export function ActionHistory() {
  const { records, userId } = useHistoryStore();
  const [limit, setLimit] = useState(12);
  const entries = significantActions(records, userId);
  return (
    <section className="box stack" aria-labelledby="action-history-title">
      <h2
        id="action-history-title"
        style={{ display: "flex", gap: 8, alignItems: "center" }}
      >
        <History size={21} /> История действий
      </h2>
      <small>Только для вас · на этом устройстве</small>
      {!entries.length && <p>Здесь появятся ваши значимые действия.</p>}
      {entries.slice(0, limit).map((a) => (
        <div
          key={a.id}
          className="stack"
          style={{
            gap: 3,
            borderBottom: "1px solid var(--color-border)",
            paddingBottom: 8,
            overflowWrap: "anywhere",
          }}
        >
          <strong>
            {actionLabels[a.kind]} · {a.title}
          </strong>
          {a.kind === "tier" && (
            <small>
              {a.metadata?.collectionTitle} · {a.metadata?.level}
            </small>
          )}
          {a.kind === "decision" && <small>{a.metadata?.label}</small>}
          <small>
            <time dateTime={a.at}>
              {new Date(a.at).toLocaleString("ru-RU")}
            </time>
          </small>
        </div>
      ))}
      {entries.length > limit && (
        <button onClick={() => setLimit((n) => n + 12)}>Показать ещё</button>
      )}
    </section>
  );
}
