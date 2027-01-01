import type { Metadata } from "next";
import { CosmicPageShell } from "@/components/layout/CosmicPageShell";
import { NotificationSettingsPage } from "@/components/notifications/NotificationSettingsPage";

export const metadata: Metadata = {
  title: "Notifications | Be Talha",
  description: "Choose which alerts you get, how early, quiet hours and sound.",
};

export default function NotificationsPage() {
  return (
    <CosmicPageShell title="Notifications" activeModule="notifications">
      <NotificationSettingsPage />
    </CosmicPageShell>
  );
}
