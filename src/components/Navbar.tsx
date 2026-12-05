"use client";

import type { ClientStatus } from "@/lib/types";
import { Icon } from "./icons";
import { STATUS_STYLE } from "./status-style";

const items: ClientStatus[] = ["call", "success", "working", "thinking", "pending", "fail"];

export default function Navbar({
  active,
  counts,
  onChange,
  onOpenFolders,
}: {
  active: ClientStatus;
  counts: Record<ClientStatus, number>;
  onChange: (status: ClientStatus) => void;
  onOpenFolders: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="flex items-center justify-between px-3 py-3 sm:px-5">
        <div>
          <p className="text-xs font-bold tracking-wide text-teal-800">SYP3</p>
          <h1 className="text-base font-semibold">Client tracker</h1>
        </div>
        <button onClick={onOpenFolders} className="flex h-11 items-center gap-2 rounded-lg bg-teal-800 px-3 text-sm font-semibold text-white lg:hidden">
          <Icon name="folders" className="h-5 w-5" /> Folders
        </button>
      </div>
      <nav aria-label="Client status" className="flex gap-2 overflow-x-auto px-3 pb-3 sm:px-5">
        {items.map((status) => {
          const style = STATUS_STYLE[status];
          return (
            <button key={status} aria-current={active === status ? "page" : undefined} onClick={() => onChange(status)}
              className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${active === status ? style.active : style.idle}`}>
              <Icon name={status} className="h-4 w-4" /> {style.label} ({counts[status]})
            </button>
          );
        })}
      </nav>
    </header>
  );
}
