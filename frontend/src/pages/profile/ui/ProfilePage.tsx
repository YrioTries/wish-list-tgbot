import { ActionHistory } from "./ActionHistory";
import { useState } from "react";
import { useDesktopViewport } from "@/shared/lib/responsive/useDesktopViewport";
import { isMiniAppMode } from "@/shared/lib/telegram";
import { Link, useSearchParams } from "react-router-dom";
import { useActivityStore } from "@/entities/activity";
import { interestTags, getCatalogObject } from "@/entities/catalog";
import { useSocial, useVisible, readPhoto } from "@/features/social/store";
import {
  TopicChip,
  TopicRail,
  topicCatalogLink,
} from "@/shared/ui/topic-chip/TopicChip";
import {
  InterestPicker,
  InterestPreview,
} from "@/shared/ui/interest-picker/InterestPicker";
import { ChevronDown } from "lucide-react";
import {
  usePersonalization,
  selectCosmetic,
  resolveProfileWallpaper,
  resolveEquipped,
  frameTone,
} from "@/shared/lib/personalization";
import { series } from "@/features/social/series";
import ruins from "@/shared/assets/home/ruins.png";
import cottage from "@/shared/assets/home/cottage.png";
import book from "@/shared/assets/home/romantic-book.png";
const backgrounds: Record<string, string> = { ruins, cottage, book };
export function ProfilePage() {
  const desktop = useDesktopViewport();
  const miniApp = isMiniAppMode();
  const {
    profile,
    saveProfile,
    toggleInterest,
    activities,
    unmarkActivity: unmark,
    rewards,
    contacts,
  } = useActivityStore();
  const { guest, lists } = useVisible();
  const {
    avatar,
    wallpaper: legacyWallpaper,
    patch,
    franchises,
    saved,
  } = useSocial();
  const appearance = usePersonalization();
  const wallpaper = resolveProfileWallpaper(appearance, legacyWallpaper);
  const avatarCosmetic = resolveEquipped(appearance, "avatar");
  const [params, setParams] = useSearchParams();
  const [edit, toggle] = useState(() => !guest && params.get("edit") === "1"),
    [name, setName] = useState(profile.name),
    [bio, setBio] = useState(profile.bio),
    [error, set] = useState("");
  return (
    <section
      className={"profile " + wallpaper}
      style={{
        backgroundImage:
          "linear-gradient(90deg, #151021ee, #15102188 65%, #15102133),url(" +
          backgrounds[wallpaper] +
          ")",
      }}
    >
      <header>
        <div
          className="avatar"
          data-cosmetic-avatar={avatarCosmetic}
          data-cosmetic-frame={frameTone("avatar", avatarCosmetic)}
        >
          {avatar ? <img src={avatar} alt="" /> : profile.name[0]}
        </div>
        <div>
          <h1>{profile.name}</h1>
          <p>{profile.bio}</p>
          {!guest && (
            <button
              onClick={() => {
                toggle(!edit);
                if (edit && params.has("edit"))
                  setParams({}, { replace: true });
              }}
            >
              {edit ? "Закрыть" : "Настроить профиль"}
            </button>
          )}
        </div>
      </header>
      <div className="columns">
        <div className="stack">
          {edit && !guest && (
            <div className="box stack">
              <input
                aria-label="Имя"
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <textarea
                placeholder="О себе"
                value={bio}
                maxLength={300}
                onChange={(e) => setBio(e.target.value)}
              />
              <button
                className="cta"
                onClick={() => {
                  if (saveProfile(name, bio)) {
                    toggle(false);
                    if (params.has("edit")) setParams({}, { replace: true });
                    set("");
                  } else set("Введите имя");
                }}
              >
                Сохранить имя и описание
              </button>
              <label>
                Фото
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    try {
                      if (e.target.files?.[0])
                        patch({ avatar: await readPhoto(e.target.files[0]) });
                    } catch {
                      set("Ошибка загрузки фото");
                    }
                  }}
                />
              </label>
              {error}
              <label>
                Обои{" "}
                <select
                  value={wallpaper}
                  onChange={(e) =>
                    selectCosmetic("profile", "profile-" + e.target.value)
                  }
                >
                  <option value="ruins">Лунные руины</option>
                  <option value="cottage">Коттедж</option>
                  <option value="book">Розы</option>
                </select>
              </label>
              <h2>Любимые франшизы</h2>
              <TopicRail label="Выбор франшиз" wrap>
                {series.map((f) => (
                  <TopicChip
                    key={f.name}
                    kind="franchise"
                    label={f.name}
                    pressed={franchises.includes(f.name)}
                    onClick={() =>
                      patch({
                        franchises: franchises.includes(f.name)
                          ? franchises.filter((n) => n !== f.name)
                          : [...franchises, f.name],
                      })
                    }
                  />
                ))}
              </TopicRail>
              <h2>Мои интересы</h2>
              <InterestPicker
                title="Выбрать интересы"
                mode="edit"
                items={interestTags}
                selected={profile.interests}
                onPick={toggleInterest}
                trigger={
                  <>
                    Выбрать интересы · {profile.interests.length}
                    <ChevronDown size={15} />
                  </>
                }
              />
            </div>
          )}
          <div className="box stack">
            <h2>Любимые франшизы</h2>
            <TopicRail label="Любимые франшизы">
              {series
                .filter((f) => franchises.includes(f.name))
                .map((f) =>
                  guest ? (
                    <TopicChip key={f.name} label={f.name} kind="franchise" />
                  ) : (
                    <TopicChip
                      key={f.name}
                      label={f.name}
                      kind="franchise"
                      to={topicCatalogLink(f.name, "franchise")}
                    />
                  ),
                )}
              {!franchises.length && "Пока не выбраны"}
            </TopicRail>
            <div className="line">
              <h2>Мои интересы</h2>
              <div className="spacer" />
              <small>{profile.interests.length}</small>
            </div>
            <InterestPreview
              items={profile.interests}
              links={!guest}
              empty={
                guest ? (
                  "Пока не выбраны"
                ) : (
                  <TopicChip
                    label="Выбрать интересы"
                    onClick={() => toggle(true)}
                  />
                )
              }
            />
          </div>
          <div className="box stack">
            <h2>Вишлисты</h2>
            {lists.map((l) => (
              <Link key={l.id} to={"/wishlists?list=" + l.id}>
                {l.title} ↗
              </Link>
            ))}
          </div>
          {!guest && <ActionHistory />}
          {!guest && (
            <div className="box stack">
              <h2>Мои действия</h2>
              {activities.map((a) => (
                <div key={a.catalogId} className="line">
                  {a.action} · {getCatalogObject(a.catalogId)?.title}
                  <button onClick={() => unmark(a.catalogId)}>Убрать</button>
                </div>
              ))}
              <Link to="/catalog">Каталог ↗</Link>
              {!desktop && miniApp && <Link to="/gifts">Подарки ↗</Link>}
              {!desktop && !miniApp && <Link to="/chats">Чаты ↗</Link>}
            </div>
          )}
        </div>
        <div className="box stack">
          <h2>Дневник</h2>
          {rewards.map((r) => (
            <p key={r}>✦ {r}</p>
          ))}
          <p>Награды · {rewards.length}</p>
          <p>Друзья · {contacts.length}</p>
          {!guest && (
            <>
              <Link to="/saved">Закладки · {saved.length}</Link>
              <Link to="/events">События ↗</Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
