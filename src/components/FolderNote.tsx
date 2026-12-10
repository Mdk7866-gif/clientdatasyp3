"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";

export default function FolderNote({
  initial,
  onChange,
  onSave,
}: {
  initial: string;
  onChange: (note: string, dirty: boolean) => void;
  onSave: () => Promise<void>;
}) {
  const [note, setNote] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dirty = note !== initial;

  async function save() {
    setSaving(true);
    setError("");
    try {
      await onSave();
      setEditing(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the folder note.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel grid grid-cols-1 gap-3 p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">Folder note</h2>
        <button onClick={() => setEditing((value) => !value)} className="min-h-11 rounded-lg px-3 text-sm font-semibold ring-1 ring-zinc-300">
          {editing ? "View" : "Edit"}
        </button>
      </div>
      <p className="text-sm text-zinc-600">Research context, excluded businesses, and late-target notes. New extractions append here.</p>
      {editing ? (
        <textarea id="folder-note" value={note} onChange={(event) => { setNote(event.target.value); onChange(event.target.value, event.target.value !== initial); }} rows={12} className="w-full rounded-xl border border-zinc-300 p-3" />
      ) : (
        <div className="markdown min-h-24 rounded-xl bg-zinc-50 p-3 text-sm leading-relaxed">
          {note.trim() ? <ReactMarkdown components={{ a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> }}>{note}</ReactMarkdown> : <p className="text-zinc-500">No folder note yet.</p>}
        </div>
      )}
      {(editing || dirty) && <button onClick={save} disabled={saving || !dirty} className="h-11 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white">{saving ? "Saving…" : "Save folder note"}</button>}
      {error && <p className="text-sm text-red-700">{error}</p>}
    </section>
  );
}
