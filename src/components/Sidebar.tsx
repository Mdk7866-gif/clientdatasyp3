"use client";

import { FormEvent, useState } from "react";
import type { FolderRecord } from "@/lib/types";
import { Icon } from "./icons";

export default function Sidebar({
  folders,
  activeId,
  open,
  onClose,
  onSelect,
  onCreate,
  onRename,
  onDelete,
  deletingFolderId,
}: {
  folders: FolderRecord[];
  activeId: string;
  open: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  onCreate: (name: string) => Promise<void>;
  onRename: (id: string, name: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  deletingFolderId: string;
}) {
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState("");
  const [editName, setEditName] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await onCreate(name);
      setName("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create folder.");
    }
  }

  async function rename(event: FormEvent, id: string) {
    event.preventDefault();
    setError("");
    try {
      await onRename(id, editName);
      setEditingId("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not rename folder.");
    }
  }

  return (
    <>
      {open && <div aria-hidden="true" className="fixed inset-0 z-40 bg-black/35 lg:hidden" onClick={onClose} />}
      <aside className={`folder-drawer fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(86vw,320px)] flex-col border-r border-zinc-200 bg-white pr-4 transition-[transform,visibility] lg:visible lg:sticky lg:top-0 lg:z-0 lg:w-72 lg:translate-x-0 ${open ? "visible translate-x-0" : "invisible -translate-x-full"}`}>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Folders</h2>
          <button type="button" aria-label="Close folders" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-zinc-100 lg:hidden">
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label="Client folders" className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto">
          {folders.map((folder) => (
            <div key={folder.id} className={`rounded-xl p-2 ${activeId === folder.id ? "bg-teal-50 ring-1 ring-teal-700" : "hover:bg-zinc-100"}`}>
              {editingId === folder.id ? (
                <form onSubmit={(event) => rename(event, folder.id)} className="grid gap-2">
                  <label className="sr-only" htmlFor={`rename-${folder.id}`}>Folder name</label>
                  <input id={`rename-${folder.id}`} value={editName} onChange={(event) => setEditName(event.target.value)} required maxLength={120} className="h-11 rounded-lg border border-zinc-300 px-3" />
                  <button className="h-10 rounded-lg bg-zinc-900 text-sm font-semibold text-white">Save name</button>
                </form>
              ) : (
                <div className="flex items-center gap-1">
                  <button onClick={() => { onSelect(folder.id); onClose(); }} aria-current={activeId === folder.id ? "page" : undefined}
                    className="min-h-11 min-w-0 flex-1 rounded-lg px-2 text-left font-medium wrap-anywhere">{folder.name}</button>
                  <button aria-label={`Rename ${folder.name}`} onClick={() => { setEditingId(folder.id); setEditName(folder.name); }} className="grid h-11 w-11 place-items-center rounded-lg hover:bg-white"><Icon name="edit" /></button>
                  <button aria-label={deletingFolderId === folder.id ? `Deleting ${folder.name}` : `Delete ${folder.name}`} disabled={Boolean(deletingFolderId)} onClick={async () => {
                    try { await onDelete(folder.id); } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not delete folder."); }
                  }} className="grid h-11 w-11 place-items-center rounded-lg text-rose-700 hover:bg-white disabled:opacity-60">
                    {deletingFolderId === folder.id ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-rose-700 border-r-transparent" /> : <Icon name="delete" />}
                  </button>
                  {deletingFolderId === folder.id && <span className="sr-only" role="status">Deleting folder and its clients…</span>}
                </div>
              )}
            </div>
          ))}
          {!folders.length && <p className="text-sm text-zinc-500">No folders yet.</p>}
        </nav>
        <form onSubmit={submit} className="mt-3 grid gap-2 border-t border-zinc-200 pt-3">
          <label htmlFor="folder-name" className="sr-only">Folder name</label>
          <input id="folder-name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={120}
            placeholder="Folder name" className="h-11 rounded-lg border border-zinc-300 px-3" />
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button className="h-11 rounded-lg bg-teal-800 text-sm font-semibold text-white">+ Create</button>
        </form>
      </aside>
    </>
  );
}
