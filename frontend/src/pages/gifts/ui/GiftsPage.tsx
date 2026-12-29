import { PageHeading } from "@/shared/ui/page-heading/PageHeading";
import { useEffect, useState } from "react";
import { Gift } from "lucide-react";
import { GiftPickerTrigger } from "@/features/gift-picker/GiftPicker";
import {
  getFriendGiftSource,
  visibleFriendGifts,
  type FriendGift,
  type FriendGiftSnapshot,
} from "@/entities/gift/model/friendGiftModel";
import { TopicChip, TopicRail } from "@/shared/ui/topic-chip/TopicChip";
import s from "@/shared/ui/discovery/Discovery.module.css";
export function GiftsPage() {
  const source = getFriendGiftSource();
  const [tab, setTab] = useState<"feed" | "reservations">("feed");
  const [snapshot, setSnapshot] = useState<FriendGiftSnapshot>({
    wishes: [],
    reservations: [],
  });
  const [loading, setLoading] = useState(Boolean(source));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    source
      .load(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setSnapshot(result);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Не удалось загрузить подарки.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [source, revision]);
  async function action(gift: FriendGift) {
    if (!source || busy) return;
    setBusy(gift.id);
    setError("");
    try {
      if (gift.booking === "mine") await source.cancelReservation(gift.id);
      else await source.reserveAnonymous(gift.id);
      setRevision((i) => i + 1);
    } catch {
      setError("Не удалось изменить бронирование. Обновите список.");
    } finally {
      setBusy("");
    }
  }
  const items =
    tab === "feed"
      ? visibleFriendGifts(snapshot.wishes)
      : visibleFriendGifts(snapshot.reservations).filter(
          (g) => g.booking === "mine",
        );
  return (
    <section className={s.page}>
      <PageHeading
        title="Подарки"
        actions={
          <GiftPickerTrigger>
            <Gift size={18} /> Подобрать подарок
          </GiftPickerTrigger>
        }
      />
      <TopicRail wrap label="Раздел подарков">
        <TopicChip
          label="Новые желания друзей"
          pressed={tab === "feed"}
          onClick={() => setTab("feed")}
        />
        <TopicChip
          label="Мои бронирования"
          pressed={tab === "reservations"}
          onClick={() => setTab("reservations")}
        />
      </TopicRail>
      {!source && (
        <p className={s.notice}>
          Лента друзей и бронирования будут доступны после подключения сервера.
          Подбор подарка уже работает в каталоге.
        </p>
      )}
      {error && (
        <div role="alert" className={s.notice}>
          {error}{" "}
          <button
            className={s.button}
            onClick={() => setRevision((i) => i + 1)}
          >
            Обновить
          </button>
        </div>
      )}
      {loading ? (
        <p role="status">Загрузка…</p>
      ) : !items.length ? (
        <p role="status" className={s.muted}>
          {tab === "feed"
            ? "Нет новых доступных желаний друзей."
            : "У вас пока нет бронирований."}
        </p>
      ) : (
        <div className={s.grid}>
          {items.map((g) => (
            <article key={g.id} className={s.card}>
              {g.image ? (
                <img className={s.image} src={g.image} alt="" loading="lazy" />
              ) : (
                <div
                  className={s.image}
                  style={{ display: "grid", placeItems: "center" }}
                >
                  <Gift size={42} />
                </div>
              )}
              <div className={s.content}>
                <small>
                  {g.author} ·{" "}
                  {new Date(g.createdAt).toLocaleDateString("ru-RU")}
                </small>
                <h3>{g.title}</h3>
                <strong>
                  {g.price == null
                    ? "Цена не указана"
                    : g.price.toLocaleString("ru-RU") + " ₽"}
                </strong>
                <p className={s.muted}>
                  {g.booking === "mine"
                    ? "Забронировано вами анонимно"
                    : g.booking === "taken"
                      ? "Уже забронировано"
                      : "В списке желаний"}
                </p>
                {g.booking !== "taken" && (
                  <button
                    className={g.booking === "mine" ? s.button : s.primary}
                    disabled={Boolean(busy) || loading}
                    onClick={() => action(g)}
                  >
                    {g.booking === "mine"
                      ? "Отменить бронь"
                      : "Забронировать анонимно"}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
