"use client";

import React from "react";
import { FORGE_ASSETS } from "@/lib/nebulaForge/assets";

/**
 * Header band of the module. Shows the nebula picture once it arrives (FORGE_ASSETS.heroBackdrop);
 * until then a quiet gradient stands in its place, the same size.
 */
export function NebulaBackdrop({ children }: { children: React.ReactNode }) {
  const img = FORGE_ASSETS.heroBackdrop;
  return (
    <section
      data-asset-slot="heroBackdrop"
      className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#070b18]/80 backdrop-blur-md"
    >
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" className="absolute inset-0 w-full h-full object-cover opacity-70" />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(120% 90% at 85% 0%, rgba(245,181,68,0.14), transparent 55%), radial-gradient(90% 80% at 10% 100%, rgba(129,140,248,0.12), transparent 60%), linear-gradient(180deg, rgba(8,12,28,0.2), rgba(5,8,20,0.6))",
          }}
        />
      )}
      <div className="relative">{children}</div>
    </section>
  );
}
