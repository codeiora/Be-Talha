import type { Metadata } from "next";
import { CosmicPageShell } from "@/components/layout/CosmicPageShell";
import { CalendarModule } from "@/components/calendar/CalendarModule";

export const metadata: Metadata = {
  title: "Calendar | Be Talha",
  description: "Your events by month, week and day, with prayer times, Hifz dates and milestones alongside.",
};

export default function CalendarPage() {
  return (
    <CosmicPageShell title="Calendar" activeModule="calendar">
      <CalendarModule />
    </CosmicPageShell>
  );
}
