import { bookingStatusLabels, leadStageLabels, type BookingStatus, type LeadStage } from "@/server/admin/workflow";

const bookingTone: Record<BookingStatus, string> = {
  draft: "bg-slate-100 text-slate-700",
  pending_confirmation: "bg-amber-100 text-amber-900",
  quotation_sent: "bg-sky-100 text-sky-900",
  confirmed: "bg-blue-100 text-blue-900",
  assigned: "bg-indigo-100 text-indigo-900",
  in_progress: "bg-violet-100 text-violet-900",
  completed: "bg-emerald-100 text-emerald-900",
  cancelled: "bg-rose-100 text-rose-900",
};

const leadTone: Record<LeadStage, string> = {
  new: "bg-amber-100 text-amber-900",
  contacted: "bg-sky-100 text-sky-900",
  responded: "bg-sky-100 text-sky-900",
  qualified: "bg-blue-100 text-blue-900",
  quotation_sent: "bg-indigo-100 text-indigo-900",
  negotiation: "bg-violet-100 text-violet-900",
  booked: "bg-emerald-100 text-emerald-900",
  completed: "bg-emerald-100 text-emerald-900",
  lost: "bg-rose-100 text-rose-900",
};

const base = "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold";

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <span className={`${base} ${bookingTone[status]}`}>{bookingStatusLabels[status]}</span>;
}

export function LeadStageBadge({ stage }: { stage: LeadStage }) {
  return <span className={`${base} ${leadTone[stage]}`}>{leadStageLabels[stage]}</span>;
}
