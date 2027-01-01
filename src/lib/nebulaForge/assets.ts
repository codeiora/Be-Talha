// Pictures for Nebula Forge are made outside the app and dropped into public/nebula-forge/.
// Until a file arrives its entry stays null and the screen shows a quiet CSS stand-in.
// To use a picture: put the file in public/nebula-forge/ and write its path here, e.g. "/nebula-forge/nebula-hero.webp".

export const FORGE_ASSETS: {
  /** wide nebula backdrop behind the module header (stage 1) */
  heroBackdrop: string | null;
  /** soft nebula swatch behind goal cards, one per goal type (stage 1, optional) */
  cardTexture: Record<"study" | "business" | "deen" | "health" | "custom", string | null>;
  /** picture for the empty goal list (stage 1, optional) */
  emptyState: string | null;
  /** heat glow that gathers at the end of the clock's ring (stage 2): transparent, centred, square */
  thermalGlow: string | null;
} = {
  heroBackdrop: null,
  cardTexture: { study: null, business: null, deen: null, health: null, custom: null },
  emptyState: null,
  thermalGlow: null,
};
