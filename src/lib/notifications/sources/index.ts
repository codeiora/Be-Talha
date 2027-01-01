// Every module that sends alerts is listed here. A new module joins by adding its own source file
// (see ../types.ts for the shape) and one line below; the center, panel and settings pick it up.
import type { NotificationSource } from "../types";
import { calendarSource } from "./calendar";
import { waqtSource } from "./waqt";
import { hifzSource } from "./hifz";
import { milestonesSource } from "./milestones";
import { forgeSource } from "./forge";

export const SOURCES: NotificationSource[] = [calendarSource, waqtSource, hifzSource, milestonesSource, forgeSource];
