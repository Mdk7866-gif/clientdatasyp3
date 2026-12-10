"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import ClientCard from "./ClientCard";
import DialogProvider, { useDialog } from "./DialogProvider";
import FolderNote from "./FolderNote";
import { STATUSES, type ClientRecord, type ClientStatus, type FolderRecord } from "@/lib/types";

const emptyCounts: Record<ClientStatus, number> = { call: 0, pending: 0, thinking: 0, working: 0, success: 0, fail: 0 };

function statusFromUrl(value: string | null): ClientStatus {
  return STATUSES.includes(value as ClientStatus) ? value as ClientStatus : "call";
}

async function read<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store" });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data as T;
}

export default function Workspace({ initialFolders }: { initialFolders: FolderRecord[] }) {
  return (
    <DialogProvider>
      <WorkspaceContent initialFolders={initialFolders} />
    </DialogProvider>
  );
}

function WorkspaceContent({ initialFolders }: { initialFolders: FolderRecord[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedFolder = searchParams.get("folder");
  const [folders, setFolders] = useState(initialFolders);
  const [folderId, setFolderId] = useState(initialFolders.some((folder) => folder.id === requestedFolder) ? requestedFolder ?? "" : initialFolders[0]?.id ?? "");
  const [status, setStatus] = useState<ClientStatus>(statusFromUrl(searchParams.get("status")));
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [counts, setCounts] = useState(emptyCounts);
  const [dataVersion, setDataVersion] = useState(0);
  const [deletingFolderId, setDeletingFolderId] = useState("");
  const [reportingFolderId, setReportingFolderId] = useState("");
  const [deletingClientId, setDeletingClientId] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [markdown, setMarkdown] = useState("");
  const [fillExisting, setFillExisting] = useState(false);
  const noteState = useRef({ note: initialFolders[0]?.note ?? "", dirty: false });
  const [noteEditorKey, setNoteEditorKey] = useState(0);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState("");
  const dialog = useDialog();

  useEffect(() => {
    const params = new URLSearchParams();
    if (folderId) params.set("folder", folderId);
    params.set("status", status);
    router.replace(`/?${params.toString()}`, { scroll: false });
  }, [folderId, status, router]);

  useEffect(() => {
    if (!folderId) return;
    read<ClientRecord[]>(`/api/clients?folderId=${folderId}&status=${status}`)
      .then(setClients)
      .catch((caught) => setError(caught.message));
    read<Record<ClientStatus, number>>(`/api/clients?folderId=${folderId}&counts=1`)
      .then(setCounts)
      .catch((caught) => setError(caught.message));
  }, [folderId, status, dataVersion]);

  function selectFolder(id: string) {
    const next = folders.find((folder) => folder.id === id);
    noteState.current = { note: next?.note ?? "", dirty: false };
    setNoteEditorKey((value) => value + 1);
    setFolderId(id);
    setFillExisting(false);
    setStatus("call");
  }

  async function createFolder(name: string) {
    const folder = await read<FolderRecord>("/api/folders", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }),
    });
    setFolders((current) => [folder, ...current]);
    selectFolder(folder.id);
  }

  async function renameFolder(id: string, name: string) {
    const folder = await read<FolderRecord>(`/api/folders/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }),
    });
    setFolders((current) => current.map((item) => item.id === id ? folder : item));
  }

  async function deleteFolder(id: string) {
    const folder = folders.find((item) => item.id === id);
    const confirmed = await dialog.confirm({
      title: "Delete folder?",
      message: `Delete “${folder?.name ?? "this folder"}” and all of its clients? This cannot be undone.`,
      confirmLabel: "Delete folder",
      danger: true,
    });
    if (!confirmed) return;
    setDeletingFolderId(id);
    try {
      await read(`/api/folders/${id}`, { method: "DELETE" });
      const remaining = folders.filter((item) => item.id !== id);
      setFolders(remaining);
      if (folderId === id) selectFolder(remaining[0]?.id ?? "");
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Could not delete folder.";
      setError(message);
      await dialog.alert("Folder deletion failed", message);
    } finally {
      setDeletingFolderId("");
    }
  }

  async function downloadReport(id: string) {
    setReportingFolderId(id);
    const fallback = "Could not download the folder report. Please try again.";
    try {
      const response = await fetch(`/api/folders/${id}/report`, { cache: "no-store" });
      const contentType = response.headers.get("Content-Type") ?? "";
      if (!response.ok || !contentType.startsWith("application/pdf")) {
        const problem = contentType.startsWith("application/json") ? await response.json() : null;
        throw new Error(problem?.error || fallback);
      }
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ?? "syp3-client-report.pdf";
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (caught) {
      await dialog.alert("Report download failed", caught instanceof Error ? caught.message : fallback);
    } finally {
      setReportingFolderId("");
    }
  }

  async function saveFolderNote() {
    if (!folderId) return;
    const folder = await read<FolderRecord>(`/api/folders/${folderId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ note: noteState.current.note }),
    });
    setFolders((current) => current.map((item) => item.id === folder.id ? folder : item));
    noteState.current = { note: folder.note, dirty: false };
    setNoteEditorKey((value) => value + 1);
  }

  async function extract() {
    if (!folderId) return;
    if (noteState.current.dirty) {
      setError("Save the folder note before extracting, so new research notes are appended to the saved note.");
      return;
    }
    setExtracting(true);
    setError("");
    setProgress(15);
    setProgressText("Reading pasted research…");
    try {
      setProgress(40);
      setProgressText("Extracting structured clients with OpenAI…");
      const result = await read<{ inserted: number; updated: number; skipped: number; folderNote: string }>("/api/extract", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ folderId, markdown, fillExisting }),
      });
      setProgress(75);
      setProgressText("Saving clients and appending the folder note…");
      setFolders((current) => current.map((folder) => folder.id === folderId ? { ...folder, note: result.folderNote } : folder));
      noteState.current = { note: result.folderNote, dirty: false };
      setNoteEditorKey((value) => value + 1);
      setStatus("call");
      setDataVersion((value) => value + 1);
      setMarkdown("");
      setFillExisting(false);
      setProgress(100);
      const summary = `Added ${result.inserted} new. Filled missing details on ${result.updated}. Skipped ${result.skipped} duplicate or unchanged. Folder note saved.`;
      setProgressText(summary);
      await dialog.alert("Extraction successful", summary);
    } catch (caught) {
      setProgress(0);
      setProgressText("");
      const reason = caught instanceof Error ? caught.message : "Extraction failed.";
      setError(reason);
      await dialog.alert("Extraction failed", reason);
    } finally {
      setExtracting(false);
    }
  }

  async function changeStatus(id: string, next: ClientStatus) {
    await read(`/api/clients/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }),
    });
    setClients((current) => current.filter((client) => client.id !== id));
    setDataVersion((value) => value + 1);
  }

  async function saveClient(next: ClientRecord) {
    const saved = await read<ClientRecord>(`/api/clients/${next.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next),
    });
    setClients((current) => current.map((client) => client.id === saved.id ? saved : client));
  }

  async function deleteClient(id: string) {
    const client = clients.find((item) => item.id === id);
    const confirmed = await dialog.confirm({
      title: "Delete client?",
      message: `Delete “${client?.businessName ?? "this client"}”? This cannot be undone.`,
      confirmLabel: "Delete client",
      danger: true,
    });
    if (!confirmed) return;
    setDeletingClientId(id);
    try {
      await read(`/api/clients/${id}`, { method: "DELETE" });
      setClients((current) => current.filter((item) => item.id !== id));
      setDataVersion((value) => value + 1);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Could not delete client.";
      setError(message);
      await dialog.alert("Client deletion failed", message);
    } finally {
      setDeletingClientId("");
    }
  }

  const folder = folders.find((item) => item.id === folderId);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[288px_1fr]">
      <Sidebar folders={folders} activeId={folderId} open={sidebarOpen} onClose={() => setSidebarOpen(false)}
        onSelect={selectFolder} onCreate={createFolder} onRename={renameFolder} onDelete={deleteFolder} deletingFolderId={deletingFolderId} />
      <div className="min-w-0">
        <Navbar active={status} counts={counts} onChange={setStatus} onOpenFolders={() => setSidebarOpen(true)} />
        <main className="mx-auto grid w-full max-w-5xl gap-4 px-3 py-4 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-semibold wrap-anywhere">{folder?.name ?? "Create a folder"}</h2>
              <p className="text-sm text-zinc-600">{clients.length} in {status}</p>
            </div>
            {folder && <button type="button" onClick={() => downloadReport(folder.id)}
              disabled={Boolean(reportingFolderId) || deletingFolderId === folder.id}
              className="min-h-11 shrink-0 rounded-xl border border-teal-200 bg-white px-4 text-sm font-semibold text-teal-900 hover:bg-teal-50 disabled:opacity-60">
              {reportingFolderId === folder.id ? "Preparing…" : "Report"}
            </button>}
            {reportingFolderId && <span className="sr-only" role="status">Preparing folder report…</span>}
          </div>
          {folder && (
              <section className="panel grid gap-3 p-4">
                <label htmlFor="research" className="font-semibold">Paste the .md file of client data</label>
                <textarea id="research" value={markdown} onChange={(event) => setMarkdown(event.target.value)} rows={8}
                  placeholder="Paste scattered prospect research here." className="rounded-xl border border-zinc-300 p-3" />
                <label className="flex min-h-11 items-center gap-2 text-sm text-zinc-700">
                  <input type="checkbox" checked={fillExisting} disabled={extracting} onChange={(event) => setFillExisting(event.target.checked)} className="h-4 w-4 shrink-0 accent-teal-800" />
                  Fill missing details on existing clients (keeps statuses and notes)
                </label>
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
            {clients.map((client, index) => <ClientCard key={client.id} client={client} number={index + 1} onStatus={changeStatus} onSave={saveClient} onDelete={deleteClient} deleting={deletingClientId === client.id} />)}
            {folder && !clients.length && <p className="panel p-5 text-sm text-zinc-600">No clients in {status}. Saved clients stay in MongoDB under their current menu: {STATUSES.filter((item) => counts[item] > 0).map((item) => `${item} (${counts[item]})`).join(", ") || "none yet"}.</p>}
          </section>
          {folder && <FolderNote key={`${folder.id}-${noteEditorKey}`} initial={folder.note} onChange={(note, dirty) => { noteState.current = { note, dirty }; }} onSave={saveFolderNote} />}
        </main>
      </div>
    </div>
  );
}
