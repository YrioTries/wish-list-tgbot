import {
  BookOpen,
  Sparkles,
  Trophy,
  UsersRound,
  Gift,
  LayoutGrid,
  Plus,
} from "lucide-react";
import { TopicChip } from "@/shared/ui/topic-chip/TopicChip";
import { InterestPreview } from "@/shared/ui/interest-picker/InterestPicker";
import { useActivityStore } from "@/entities/activity";
import { GiftPickerTrigger } from "@/features/gift-picker/GiftPicker";
import { Link } from "react-router-dom";
import { useDesktopViewport } from "@/shared/lib/responsive/useDesktopViewport";
import { isMiniAppMode } from "@/shared/lib/telegram";

import { filterAndSortWishes, useWishes } from "@/entities/wish";

import { EventBanner } from "@/widgets/event-banner";
import { WishGallery } from "@/widgets/wish-gallery";
import { Recommendations } from "@/widgets/recommendations";

import { demoEvent, demoRecommendations } from "../model/homeDemoData";

import styles from "./HomePage.module.css";

const quickActions = [
  { label: "Вишлисты", path: "/wishlists", icon: Sparkles, color: "peach" },
  { label: "События", path: "/events", icon: UsersRound, color: "lavender" },
  { label: "Тесты", path: "/tests", icon: Trophy, color: "pink" },
  { label: "Подборки", path: "/collections", icon: BookOpen, color: "violet" },
  { label: "Каталог", path: "/catalog", icon: LayoutGrid, color: "lavender" },
  { label: "Подарки", path: "/gifts", icon: Gift, color: "peach" },
] as const;

export function HomePage() {
  const showQuickCreate = useDesktopViewport() && !isMiniAppMode();
  const wishes = useWishes();
  const interests = useActivityStore((state) => state.profile.interests);
  const recentWishes = filterAndSortWishes(wishes, "wanted", "newest").slice(
    0,
    4,
  );

  return (
    <div className={styles.page}>
      <h1 className={styles.visuallyHidden}>Главная</h1>

      <EventBanner {...demoEvent} />

      <nav
        className={styles.quickActions}
        data-desktop-shortcuts={showQuickCreate ? "true" : undefined}
        aria-label="Быстрые действия"
      >
        {quickActions.map(({ label, path, icon: Icon, color }) =>
          path === "/gifts" ? (
            <GiftPickerTrigger
              key={path}
              className={styles.action}
              shortcut={path}
            >
              <span className={`${styles.actionIcon} ${styles[color]}`}>
                <Icon size={26} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span>{label}</span>
            </GiftPickerTrigger>
          ) : (
            <Link
              key={path}
              to={path}
              className={styles.action}
              data-shortcut={path}
            >
              <span className={`${styles.actionIcon} ${styles[color]}`}>
                <Icon size={26} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span>{label}</span>
            </Link>
          ),
        )}
        {showQuickCreate && (
          <Link
            to="/create"
            className={styles.quickCreate}
            aria-label="Добавить желание"
            data-shortcut="/create"
          >
            <Plus size={24} strokeWidth={2} aria-hidden="true" />
            <span className={styles.createTooltip} aria-hidden="true">
              Добавить желание
            </span>
          </Link>
        )}
      </nav>

      <WishGallery wishes={recentWishes} />

      <section
        className={styles.interests}
        aria-labelledby="home-interests-heading"
      >
        <h2 id="home-interests-heading">Мои интересы</h2>
        <InterestPreview
          items={interests}
          links
          empty={<TopicChip label="Выбрать интересы" to="/profile?edit=1" />}
        />
      </section>
      <Recommendations items={demoRecommendations} />
    </div>
  );
}
