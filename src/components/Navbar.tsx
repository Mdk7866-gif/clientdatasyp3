"use client";

import { STATUSES, type ClientStatus } from "@/lib/types";
import { Icon } from "./icons";
import { STATUS_STYLE } from "./status-style";

const compactCount = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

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
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto max-w-5xl px-3 sm:px-5">
        <div className="flex items-center justify-between gap-2 py-2">
          <div>
            <p className="text-xs font-bold tracking-wide text-teal-800">SYP3</p>
            <h1 className="text-sm font-semibold sm:text-base">Client tracker</h1>
          </div>
          <button onClick={onOpenFolders} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg bg-teal-800 px-3 text-sm font-semibold text-white lg:hidden">
            <Icon name="folders" className="h-4 w-4" /> Folders
          </button>
        </div>
        <nav aria-label="Client status" className="grid grid-cols-3 gap-1.5 pb-2 sm:grid-cols-6 sm:gap-2">
          {STATUSES.map((status) => {
            const style = STATUS_STYLE[status];
            const count = counts[status];
            return (
              <button key={status} aria-current={active === status ? "page" : undefined} aria-label={`${style.label} (${count})`} onClick={() => onChange(status)}
                className={`flex min-h-11 min-w-0 flex-wrap items-center justify-center gap-x-1 gap-y-0 rounded-lg px-1 py-1 text-xs font-semibold tabular-nums ${active === status ? style.active : style.idle}`}>
                <span className="inline-flex items-center gap-1">
                  <Icon name={status} className="h-3.5 w-3.5 shrink-0" /> {style.label}
                </span>
                <span className="rounded-full bg-black/10 px-1 leading-4">{count >= 1000 ? compactCount.format(count) : count}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
