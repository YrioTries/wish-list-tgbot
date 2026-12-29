import { useCollectionStore } from "@/entities/collection";
import type { Collection } from "@/entities/collection";
import { records, useWishStore } from "@/entities/wish/model/wishStore";
import { recordAction } from "./historyStore";

function completed(collections: Collection[], purchased: Set<string>) {
  return collections.filter(
    (c) =>
      c.kind === "bundle" &&
      c.items.length > 0 &&
      c.items.every((i) => purchased.has(i.catalogId)),
  );
}
export function observeBundleCompletion() {
  const purchased = () =>
    new Set(
      records(useWishStore.getState())
        .filter((w) => w.status === "purchased" && w.catalogId)
        .map((w) => w.catalogId!),
    );
  let previous = new Set(
    completed(useCollectionStore.getState().collections, purchased()).map(
      (c) => c.id,
    ),
  );
  const check = () => {
    const finished = completed(
      useCollectionStore.getState().collections,
      purchased(),
    );
    for (const c of finished)
      if (!previous.has(c.id))
        recordAction({
          kind: "bundle",
          objectId: c.id,
          objectType: "collection",
          title: c.title,
          scope: c.visibility ?? "private",
          contextId: c.id,
        });
    previous = new Set(finished.map((c) => c.id));
  };
  const a = useWishStore.subscribe(check),
    b = useCollectionStore.subscribe(check);
  return () => {
    a();
    b();
  };
}
