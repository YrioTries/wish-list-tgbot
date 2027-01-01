import { useAccount } from "@/features/session/AccountSession";
import { ConnectedProfile } from "./ConnectedProfile";
import { TopicVisibility } from "./TopicVisibility";
import { visibleProfileValues } from "@/shared/lib/privacy/profileVisibility";
import { useState } from "react";
import { useDesktopViewport } from "@/shared/lib/responsive/useDesktopViewport";
import { isMiniAppMode } from "@/shared/lib/telegram";
import { Link, useSearchParams } from "react-router-dom";
import { useActivityStore } from "@/entities/activity";
import { interestTags } from "@/entities/catalog";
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
} from "@/shared/lib/personalization";
import { series } from "@/features/social/series";
import { ProfileSurface, ProfileAvatar } from "./ProfileSurface";
export function ProfilePage() {
  const account = useAccount();
  return account ? <ConnectedProfile /> : <DemoProfilePage />;
}
function DemoProfilePage() {
  const desktop = useDesktopViewport();
  const miniApp = isMiniAppMode();
  const {
    profile,
    saveProfile,
    toggleInterest,
    interestVisibility,
    setInterestVisibility,
    rewards,
    contacts,
  } = useActivityStore();
  const { guest, lists } = useVisible();
  const {
    avatar,
    wallpaper: legacyWallpaper,
    patch,
    franchises,
    franchiseVisibility,
    saved,
  } = useSocial();
  const visibleInterests = visibleProfileValues(profile.interests, interestVisibility, guest ? "friend" : "owner");
  const visibleFranchises = visibleProfileValues(franchises, franchiseVisibility, guest ? "friend" : "owner");
  const appearance = usePersonalization();
  const wallpaper = resolveProfileWallpaper(appearance, legacyWallpaper);
  const avatarCosmetic = resolveEquipped(appearance, "avatar");
  const [params, setParams] = useSearchParams();
  const [edit, toggle] = useState(() => !guest && params.get("edit") === "1"),
    [name, setName] = useState(profile.name),
    [bio, setBio] = useState(profile.bio),
    [error, set] = useState("");
  return (
    <ProfileSurface wallpaper={wallpaper}>
      <header>
        <ProfileAvatar
          name={profile.name}
          photo={avatar}
          cosmetic={avatarCosmetic}
        />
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
              {franchises.map(name => <TopicVisibility key={name} name={name}
                  value={franchiseVisibility[name]} onChange={scope =>
                    patch({ franchiseVisibility: { ...franchiseVisibility, [name]: scope } })
                  } />)}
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
              {profile.interests.map(name => <TopicVisibility key={name} name={name}
                  value={interestVisibility[name]} onChange={scope => setInterestVisibility(name, scope)} />)}
            </div>
          )}
          <div className="box stack">
            <h2>Любимые франшизы</h2>
            <TopicRail label="Любимые франшизы">
              {series
                .filter((f) => visibleFranchises.includes(f.name))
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
              {!visibleFranchises.length && "Пока не выбраны"}
            </TopicRail>
            <div className="line">
              <h2>Мои интересы</h2>
              <div className="spacer" />
              <small>{visibleInterests.length}</small>
            </div>
            <InterestPreview
              items={visibleInterests}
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
          {!guest && (
            <div className="box stack">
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
          {guest ? (
            <p>Друзья · {contacts.length}</p>
          ) : (
            <Link to="/chats">Друзья · {contacts.length} ↗</Link>
          )}
          {!guest && (
            <>
              <Link to="/saved">Закладки · {saved.length}</Link>
              <Link to="/events">События ↗</Link>
            </>
          )}
        </div>
      </div>
    </ProfileSurface>
  );
}
