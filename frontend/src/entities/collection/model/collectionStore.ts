import { recordAction } from "@/entities/activity-history/model/historyStore";
import { getCatalogObject } from "@/entities/catalog";
import { create } from "zustand";
import { normalizeCollection, type Collection } from "./collectionModel";
const key = "wishly-demo-collections";
function load(): Collection[] {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "{}");
    return Array.isArray(stored.state?.collections)
      ? stored.state.collections.map(normalizeCollection)
      : [];
  } catch {
    return [];
  }
}
interface State {
  collections: Collection[];
  saveCollection: (collection: Collection) => void;
  remove: (id: string) => void;
}
export const useCollectionStore = create<State>((set, get) => {
  function commit(collections: Collection[]) {
    localStorage.setItem(
      key,
      JSON.stringify({ state: { collections }, version: 0 }),
    );
    set({ collections });
  }
  return {
    collections: load(),
    saveCollection: (collection) => {
      const title = collection.title.trim();
      if (!title || title.length > 80)
        throw new Error("Введите название до 80 символов.");
      if (
        collection.kind === "tierlist" &&
        collection.levels?.some((l) => !l.label.trim())
      )
        throw new Error("Укажите название каждого уровня.");
      const next = normalizeCollection({ ...collection, title });
      const current = get().collections;
      commit(
        current.some((c) => c.id === next.id)
          ? current.map((c) => (c.id === next.id ? next : c))
          : [...current, next],
      );
      if(next.kind==="tierlist"){
        const before=current.find(c=>c.id===next.id);
        for(const item of next.items){
          if(!item.tier||before?.items.find(i=>i.catalogId===item.catalogId)?.tier===item.tier)continue;
          const level=next.levels?.find(l=>l.id===item.tier);
          const object=getCatalogObject(item.catalogId);
          if(level&&object)recordAction({kind:"tier",objectId:item.catalogId,objectType:"catalog",title:object.title,scope:next.visibility??"private",contextId:next.id,metadata:{levelId:level.id,level:level.label,collectionTitle:next.title}});
        }
      }
    },
    remove: (id) => commit(get().collections.filter((c) => c.id !== id)),
  };
});
