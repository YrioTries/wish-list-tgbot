import { observeBundleCompletion } from "@/entities/activity-history/model/observeBundles";
import { Saved } from "@/features/social/Cards";
import { useEffect } from "react";
import { notifyTelegramReady } from "@/shared/lib/telegram";
import {
  createBrowserRouter,
  createRoutesFromElements,
  RouterProvider,
  Route,
} from "react-router-dom";
import { AppLayout } from "@/app/layouts/AppLayout";

import { HomePage } from "@/pages/home";
import { WishlistsPage } from "@/pages/wishlists";
import { WishDetailsPage } from "@/pages/wish-details";
import { EditWishPage } from "@/pages/edit-wish";
import { CatalogPage } from "@/pages/catalog";
import { EventsPage } from "@/pages/events";
import { GiftsPage } from "@/pages/gifts";
import { ProfilePage } from "@/pages/profile";
import { PublicProfilePage } from "@/pages/profile/ui/PublicProfilePage";
import { SearchPage } from "@/pages/search";
import { CreatePage } from "@/pages/create";
import { ChatsPage } from "@/pages/chats";
import { TestsPage } from "@/pages/tests";
import { CollectionsPage } from "@/pages/collections";
import { CollectionEditorPage } from "@/pages/collections/ui/CollectionEditor";
import { SettingsPage } from "@/pages/settings";
import { NotFoundPage } from "@/pages/not-found";

const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="saved" element={<Saved />} />
        <Route path="wishlists" element={<WishlistsPage />} />
        <Route path="wishlists/wishes/:wishId" element={<WishDetailsPage />} />
        <Route
          path="wishlists/wishes/:wishId/edit"
          element={<EditWishPage />}
        />
        <Route path="catalog" element={<CatalogPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="gifts" element={<GiftsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="profile/:profileId" element={<PublicProfilePage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="create" element={<CreatePage />} />
        <Route path="chats" element={<ChatsPage />} />
        <Route path="tests" element={<TestsPage />} />
        <Route path="collections" element={<CollectionsPage />} />
        <Route
          path="collections/new/:kind"
          element={<CollectionEditorPage />}
        />
        <Route path="collections/:id/edit" element={<CollectionEditorPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </>,
  ),
);
export function AppRouter() {
  useEffect(() => {
    notifyTelegramReady();
    return observeBundleCompletion();
  }, []);
  return <RouterProvider router={router} />;
}
