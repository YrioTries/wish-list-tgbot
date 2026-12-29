import type { CSSProperties, ReactNode } from "react";
import { frameTone, type Presentation } from "@/shared/lib/personalization";
import ruins from "@/shared/assets/home/ruins.png";
import cottage from "@/shared/assets/home/cottage.png";
import book from "@/shared/assets/home/romantic-book.png";

const backgrounds = { ruins, cottage, book };

export function ProfileSurface({
  wallpaper,
  children,
}: {
  wallpaper: Presentation["wallpaper"];
  children: ReactNode;
}) {
  return (
    <section
      className={"profile " + wallpaper}
      data-profile-wallpaper={wallpaper}
      style={
        {
          "--profile-wallpaper-image": `url("${backgrounds[wallpaper]}")`,
        } as CSSProperties
      }
    >
      {children}
    </section>
  );
}

export function ProfileAvatar({
  name,
  photo,
  cosmetic,
}: {
  name: string;
  photo?: string;
  cosmetic: string;
}) {
  return (
    <div
      className="avatar"
      data-cosmetic-avatar={cosmetic}
      data-cosmetic-frame={frameTone("avatar", cosmetic)}
    >
      {photo ? <img src={photo} alt="" /> : name[0]}
    </div>
  );
}
