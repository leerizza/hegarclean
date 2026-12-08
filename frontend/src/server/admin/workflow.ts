/**
 * Admin workflow rules: roles, permissions, booking status transitions and
 * lead stages. Pure data + functions, shared by server actions and pages.
 */

export type StaffRole = "owner" | "admin" | "staff";

export type BookingStatus =
  | "draft"
  | "pending_confirmation"
  | "quotation_sent"
  | "confirmed"
  | "assigned"
  | "in_progress"
  | "completed"
  | "cancelled";

export type LeadStage =
  | "new"
  | "contacted"
  | "responded"
  | "qualified"
  | "quotation_sent"
  | "negotiation"
  | "booked"
  | "completed"
  | "lost";

export const roleLabels: Record<StaffRole, string> = { owner: "Owner", admin: "Admin", staff: "Staf" };

export type Permission = "view" | "update_bookings" | "update_leads" | "manage_staff";

const permissions: Record<StaffRole, Permission[]> = {
  owner: ["view", "update_bookings", "update_leads", "manage_staff"],
  admin: ["view", "update_bookings", "update_leads"],
  // Staff only read for now; job assignment and checklists come in a later step.
  staff: ["view"],
};

export function can(role: StaffRole, permission: Permission): boolean {
  return permissions[role].includes(permission);
}

export const bookingStatusLabels: Record<BookingStatus, string> = {
  draft: "Draft",
  pending_confirmation: "Menunggu konfirmasi",
  quotation_sent: "Penawaran dikirim",
  confirmed: "Dikonfirmasi",
  assigned: "Petugas ditugaskan",
  in_progress: "Sedang dikerjakan",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export const bookingStatuses = Object.keys(bookingStatusLabels) as BookingStatus[];

const bookingTransitions: Record<BookingStatus, BookingStatus[]> = {
  draft: ["pending_confirmation", "cancelled"],
  pending_confirmation: ["quotation_sent", "confirmed", "cancelled"],
  quotation_sent: ["confirmed", "cancelled"],
  confirmed: ["assigned", "in_progress", "completed", "cancelled"],
  assigned: ["in_progress", "completed", "cancelled"],
  in_progress: ["completed", "cancelled"],
  completed: [],
  // Reopen a booking cancelled by mistake.
  cancelled: ["pending_confirmation"],
};

export function nextBookingStatuses(from: BookingStatus): BookingStatus[] {
  return bookingTransitions[from];
}

/** A reason is required when cancelling or reopening, so the history explains it. */
export function bookingReasonRequired(from: BookingStatus, to: BookingStatus): boolean {
  return to === "cancelled" || from === "cancelled";
}

/** Statuses that need an agreed visit date. */
export function bookingNeedsSchedule(to: BookingStatus): boolean {
  return to === "confirmed" || to === "assigned" || to === "in_progress";
}

export const leadStageLabels: Record<LeadStage, string> = {
  new: "Baru",
  contacted: "Sudah dihubungi",
  responded: "Merespons",
  qualified: "Prospek cocok",
  quotation_sent: "Penawaran dikirim",
  negotiation: "Negosiasi",
  booked: "Deal / dijadwalkan",
  completed: "Selesai",
  lost: "Batal / tidak lanjut",
};

export const leadStages = Object.keys(leadStageLabels) as LeadStage[];

/** Leads move freely between stages (sales is not linear); a reason is required for "lost" and for reopening. */
export function leadReasonRequired(from: LeadStage, to: LeadStage): boolean {
  return to === "lost" || from === "lost";
}

export function isBookingStatus(v: unknown): v is BookingStatus {
  return typeof v === "string" && (bookingStatuses as string[]).includes(v);
}

export function isLeadStage(v: unknown): v is LeadStage {
  return typeof v === "string" && (leadStages as string[]).includes(v);
}
