import type { ClientStatus } from "@/lib/types";

export const STATUS_STYLE: Record<ClientStatus, { label: string; active: string; idle: string; badge: string; card: string }> = {
  call: { label: "Call", active: "bg-sky-700 text-white", idle: "bg-sky-50 text-sky-900 ring-1 ring-sky-200", badge: "bg-sky-100 text-sky-900", card: "border-l-4 border-l-sky-600" },
  pending: { label: "Pending", active: "bg-amber-600 text-white", idle: "bg-amber-50 text-amber-950 ring-1 ring-amber-200", badge: "bg-amber-100 text-amber-950", card: "border-l-4 border-l-amber-500" },
  thinking: { label: "Thinking", active: "bg-cyan-700 text-white", idle: "bg-cyan-50 text-cyan-950 ring-1 ring-cyan-200", badge: "bg-cyan-100 text-cyan-950", card: "border-l-4 border-l-cyan-600" },
  working: { label: "Working", active: "bg-violet-700 text-white", idle: "bg-violet-50 text-violet-950 ring-1 ring-violet-200", badge: "bg-violet-100 text-violet-950", card: "border-l-4 border-l-violet-600" },
  success: { label: "Success", active: "bg-emerald-700 text-white", idle: "bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200", badge: "bg-emerald-100 text-emerald-950", card: "border-l-4 border-l-emerald-600" },
  fail: { label: "Fail", active: "bg-rose-700 text-white", idle: "bg-rose-50 text-rose-950 ring-1 ring-rose-200", badge: "bg-rose-100 text-rose-950", card: "border-l-4 border-l-rose-600" },
};
