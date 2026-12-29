import { Link, useLocation } from "react-router-dom";
import { findPublicProfile } from "@/entities/profile/model/publicProfiles";
import { InterestPreview } from "@/shared/ui/interest-picker/InterestPicker";
import { PageHeading } from "@/shared/ui/page-heading/PageHeading";
import s from "@/shared/ui/discovery/Discovery.module.css";
import { ProfileSurface, ProfileAvatar } from "./ProfileSurface";

export function PublicProfilePage() {
  const { pathname } = useLocation();
  const person = findPublicProfile(pathname);
  if (!person) {
    return (
      <section className={s.page}>
        <PageHeading title="Профиль недоступен" />
        <Link to="/chats" className={s.button}>
          К кругу общения
        </Link>
      </section>
    );
  }
  const { presentation } = person;
  return (
    <ProfileSurface wallpaper={presentation.wallpaper}>
      <header>
        <ProfileAvatar name={person.name} cosmetic={presentation.avatar} />
        <div>
          <h1>{person.name}</h1>
          <small>Демо-профиль</small>
          <div>
            <Link to="/chats" className="profileReturn">
              К кругу общения
            </Link>
          </div>
        </div>
      </header>
      <div className="columns">
        <div className="box stack">
          <h2>Интересы</h2>
          <InterestPreview
            items={person.interests}
            links
            empty="Пока не выбраны"
          />
        </div>
      </div>
    </ProfileSurface>
  );
}
