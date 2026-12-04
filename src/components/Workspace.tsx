"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import ClientCard from "./ClientCard";
import type { ClientRecord, ClientStatus, FolderRecord } from "@/lib/types";

async function read<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data as T;
}

export default function Workspace({ initialFolders }: { initialFolders: FolderRecord[] }) {
  const router = useRouter();
  const [folders, setFolders] = useState(initialFolders);
  const [folderId, setFolderId] = useState(initialFolders[0]?.id ?? "");
  const [status, setStatus] = useState<ClientStatus>("call");
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [markdown, setMarkdown] = useState("");
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!folderId) return;
    read<ClientRecord[]>(`/api/clients?folderId=${folderId}&status=${status}`)
      .then(setClients)
      .catch((caught) => setError(caught.message));
  }, [folderId, status]);

  async function createFolder(name: string) {
    const folder = await read<FolderRecord>("/api/folders", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }),
    });
    setFolders((current) => [...current, folder].sort((a, b) => a.name.localeCompare(b.name)));
    setFolderId(folder.id);
    setStatus("call");
  }

  async function extract() {
    if (!folderId) return;
    setExtracting(true);
    setError("");
    setProgress(20);
    setProgressText("Reading pasted research…");
    try {
      setProgress(45);
      setProgressText("Extracting structured clients with OpenAI…");
      const result = await read<{ inserted: number; skipped: number }>("/api/extract", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folderId, markdown }),
      });
      setProgress(80);
      setProgressText("Saving new clients to MongoDB…");
      setStatus("call");
      setClients(await read(`/api/clients?folderId=${folderId}&status=call`));
      setMarkdown("");
      setProgress(100);
      setProgressText(`Saved ${result.inserted} client${result.inserted === 1 ? "" : "s"}. Skipped ${result.skipped} duplicate${result.skipped === 1 ? "" : "s"}.`);
    } catch (caught) {
      setProgress(0);
      setProgressText("");
      setError(caught instanceof Error ? caught.message : "Extraction failed.");
    } finally {
      setExtracting(false);
    }
  }

  async function changeStatus(id: string, next: ClientStatus) {
    await read(`/api/clients/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }),
    });
    setClients((current) => current.filter((client) => client.id !== id));
  }

  async function saveNotes(id: string, clientNote: string, myNote: string) {
    await read(`/api/clients/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientNote, myNote }),
    });
  }

  const folder = folders.find((item) => item.id === folderId);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[288px_1fr]">
      <Sidebar folders={folders} activeId={folderId} open={sidebarOpen} onClose={() => setSidebarOpen(false)} onSelect={setFolderId} onCreate={createFolder} />
      <div className="min-w-0">
        <Navbar active={status} onChange={setStatus} onLogout={async () => { await fetch("/api/auth", { method: "DELETE" }); router.refresh(); }} />
        <main className="mx-auto grid w-full max-w-5xl gap-4 px-3 py-4 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <button onClick={() => setSidebarOpen(true)} className="mb-2 h-10 rounded-lg bg-white px-3 text-sm font-semibold ring-1 ring-zinc-300 lg:hidden">Folders</button>
              <h2 className="text-xl font-semibold">{folder?.name ?? "Create a folder"}</h2>
              <p className="text-sm text-zinc-600">{clients.length} in {status}</p>
            </div>
          </div>
          {folder && (
            <section className="panel grid gap-3 p-4">
              <label htmlFor="research" className="font-semibold">Paste the .md file of client data</label>
              <textarea id="research" value={markdown} onChange={(event) => setMarkdown(event.target.value)} rows={8}
                placeholder="Paste scattered prospect research here." className="rounded-xl border border-zinc-300 p-3" />
              <button onClick={extract} disabled={extracting || markdown.trim().length < 20}
                className="h-12 rounded-xl bg-teal-800 font-semibold text-white">Extract clients</button>
              {(extracting || progressText) && (
                <div aria-live="polite">
                  <div className="h-2 overflow-hidden rounded-full bg-zinc-200"><div className="h-full bg-teal-700 transition-all" style={{ width: `${progress}%` }} /></div>
                  <p className="mt-2 text-sm">{progressText}</p>
                </div>
              )}
            </section>
          )}
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <section className="grid gap-4">
            {clients.map((client) => <ClientCard key={client.id} client={client} onStatus={changeStatus} onNotes={saveNotes} />)}
            {folder && !clients.length && <p className="panel p-5 text-sm text-zinc-600">No clients in this menu yet.</p>}
          </section>
        </main>
      </div>
    </div>
  );
}
