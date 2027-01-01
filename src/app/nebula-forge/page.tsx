import type { Metadata } from "next";
import { CosmicPageShell } from "@/components/layout/CosmicPageShell";
import { NebulaForgeModule } from "@/components/nebulaForge/NebulaForgeModule";

export const metadata: Metadata = {
  title: "Nebula Forge | Be Talha",
  description: "Set a goal, split it into steps, give each step its day, and reach it one step at a time.",
};

export default function NebulaForgePage() {
  return (
    <CosmicPageShell title="Nebula Forge" activeModule="nebula-forge">
      <NebulaForgeModule />
    </CosmicPageShell>
  );
}
