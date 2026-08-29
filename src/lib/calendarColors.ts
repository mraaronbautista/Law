import type { EventType } from "@/types/database";

// Distinct per-person colors so a mixed "both" view stays scannable at a
// glance, independent of whatever event/reading-type color is also shown.
export function ownerColor(ownerId: string, userId: string): string {
  return ownerId === userId ? "#4a7ba6" : "#a8567e";
}

export const EVENT_TYPE_COLOR: Record<EventType, string> = {
  exam: "#c94f4f",
  deadline: "#e0a83e",
  appointment: "#4a90d2",
  other: "#8a8a8a",
};

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  exam: "Exam",
  deadline: "Deadline",
  appointment: "Appointment",
  other: "Other",
};
