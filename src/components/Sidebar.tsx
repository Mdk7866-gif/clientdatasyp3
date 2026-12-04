"use client";

import { FormEvent, useState } from "react";
import type { FolderRecord } from "@/lib/types";

export default function Sidebar({
  folders,
  activeId,
  open,
  onClose,
  onSelect,
  onCreate,
}: {
  folders: FolderRecord[];
  activeId: string;
  open: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  onCreate: (name: string) => Promise<void>;
}) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await onCreate(name);
      setName("");
      setCreating(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create folder.");
    }
  }

  return (
    <>
      {open && <button aria-label="Close folders" className="fixed inset-0 z-40 bg-black/35 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-[min(86vw,320px)] overflow-y-auto border-r border-zinc-200 bg-white p-4 transition-transform lg:static lg:z-0 lg:w-72 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">Folders</h2>
          <button onClick={() => setCreating((value) => !value)} className="h-10 rounded-lg bg-teal-800 px-3 text-sm font-semibold text-white">+ Create</button>
        </div>
        {creating && (
          <form onSubmit={submit} className="mb-4 grid gap-2">
            <label htmlFor="folder-name" className="text-sm font-medium">Folder name</label>
            <input id="folder-name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={80}
              placeholder="Example: Surat" className="h-11 rounded-lg border border-zinc-300 px-3" />
            {error && <p className="text-sm text-red-700">{error}</p>}
            <button className="h-11 rounded-lg bg-zinc-900 text-sm font-semibold text-white">Save folder</button>
          </form>
        )}
        <nav aria-label="Client folders" className="grid gap-2">
          {folders.map((folder) => (
            <button key={folder.id} onClick={() => { onSelect(folder.id); onClose(); }}
              aria-current={activeId === folder.id ? "page" : undefined}
              className={`min-h-12 rounded-xl px-3 text-left font-medium ${activeId === folder.id ? "bg-teal-50 text-teal-900 ring-1 ring-teal-700" : "hover:bg-zinc-100"}`}>
              {folder.name}
            </button>
          ))}
          {!folders.length && <p className="text-sm text-zinc-500">No folders yet.</p>}
        </nav>
      </aside>
    </>
  );
}
