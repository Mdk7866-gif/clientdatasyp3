"use client";

import type { ClientStatus } from "@/lib/types";

const items: Array<{ status: ClientStatus; label: string }> = [
  { status: "call", label: "Call" },
  { status: "success", label: "Success" },
  { status: "working", label: "Working" },
  { status: "pending", label: "Pending" },
  { status: "fail", label: "Fail" },
];

export default function Navbar({
  active,
  counts,
  onChange,
  onLogout,
}: {
  active: ClientStatus;
  counts: Record<ClientStatus, number>;
  onChange: (status: ClientStatus) => void;
  onLogout: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="flex items-center justify-between px-3 py-3 sm:px-5">
        <div>
          <p className="text-xs font-bold tracking-wide text-teal-800">SYP3</p>
          <h1 className="text-base font-semibold">Client tracker</h1>
        </div>
        <button onClick={onLogout} className="h-10 rounded-lg px-3 text-sm font-medium hover:bg-zinc-100">Logout</button>
      </div>
      <nav aria-label="Client status" className="flex gap-2 overflow-x-auto px-3 pb-3 sm:px-5">
        {items.map((item) => (
          <button key={item.status} aria-current={active === item.status ? "page" : undefined}
            onClick={() => onChange(item.status)}
            className={`h-10 shrink-0 rounded-full px-4 text-sm font-semibold ${active === item.status ? "bg-teal-800 text-white" : "bg-zinc-100 text-zinc-700"}`}>
            {item.label} ({counts[item.status]})
          </button>
        ))}
      </nav>
    </header>
  );
}
