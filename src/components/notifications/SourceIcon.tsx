"use client";

import React from "react";
import { Bell, BookOpen, CalendarDays, Clock, Hammer, Target } from "lucide-react";

const ICONS: Record<string, React.ElementType> = { CalendarDays, Clock, BookOpen, Target, Hammer };

/** The icon of the module an alert came from (a new module can name any icon added here) */
export function SourceIcon({ name, className }: { name?: string; className?: string }) {
  const Icon = (name && ICONS[name]) || Bell;
  return <Icon className={className} />;
}
