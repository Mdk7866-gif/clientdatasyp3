"use client";

import { useState } from "react";
import { STATUSES, type ClientRecord, type ClientStatus } from "@/lib/types";

function LinkList({ label, href, text }: { label: string; href: string; text: string }) {
  if (!href) return <span>{text || "Not provided"}</span>;
  return <a className="font-medium text-teal-800 underline" href={href} target="_blank" rel="noopener noreferrer">{label}: {text || href}</a>;
}

export default function ClientCard({
  client,
  onStatus,
  onNotes,
}: {
  client: ClientRecord;
  onStatus: (id: string, status: ClientStatus) => Promise<void>;
  onNotes: (id: string, clientNote: string, myNote: string) => Promise<void>;
}) {
  const [clientNote, setClientNote] = useState(client.clientNote);
  const [myNote, setMyNote] = useState(client.myNote);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    setMessage("");
    try {
      await onNotes(client.id, clientNote, myNote);
      setMessage("Notes saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save notes.");
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="panel grid gap-4 p-4">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="text-lg font-semibold">{client.businessName}</h3>
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold uppercase">{client.status}</span>
        </div>
        <p className="mt-1 text-sm text-zinc-600">{client.category || "Category not provided"}</p>
      </div>
      <div className="grid gap-1 text-sm">
        <p><strong>Address:</strong> {client.address || "Not provided"}</p>
        <p><LinkList label="Google Maps" href={client.googleMapsUrl} text="Open listing" /></p>
        <p><strong>Phone:</strong> {client.phones.join(", ") || "Not provided"}</p>
        <p><strong>Email:</strong> {client.emails.join(", ") || "Not provided"}</p>
        <p><strong>Website:</strong> {client.website ? <a className="text-teal-800 underline" href={client.website} target="_blank" rel="noopener noreferrer">{client.website}</a> : "Not provided"}</p>
      </div>
      <section>
        <h4 className="text-sm font-semibold">Listings</h4>
        <ul className="mt-1 grid gap-1 text-sm">{client.listings.length ? client.listings.map((item, index) => <li key={`${item.url}-${index}`}><LinkList label={item.name || "Listing"} href={item.url} text={item.details} /></li>) : <li>Not provided</li>}</ul>
      </section>
      <section>
        <h4 className="text-sm font-semibold">Social profiles</h4>
        <ul className="mt-1 grid gap-1 text-sm">{client.socialProfiles.length ? client.socialProfiles.map((item, index) => <li key={`${item.url}-${index}`}><LinkList label={item.platform || "Profile"} href={item.url} text={[item.followers, item.activity].filter(Boolean).join(" · ") || "Open profile"} /></li>) : <li>Not provided</li>}</ul>
      </section>
      <section>
        <h4 className="text-sm font-semibold">Listing signals</h4>
        <ul className="mt-1 list-disc pl-5 text-sm">{client.listingSignals.length ? client.listingSignals.map((item) => <li key={item}>{item}</li>) : <li>Not provided</li>}</ul>
      </section>
      <p className="text-sm"><strong>Why approach:</strong> {client.whyApproach || "Not provided"}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {STATUSES.map((status) => (
          <button key={status} disabled={status === client.status} onClick={() => onStatus(client.id, status)}
            className="h-11 rounded-lg bg-zinc-900 text-sm font-semibold capitalize text-white disabled:bg-teal-800">
            {status}
          </button>
        ))}
      </div>
      <div className="grid gap-3">
        <label className="grid gap-1 text-sm font-medium">Client note
          <textarea value={clientNote} onChange={(event) => setClientNote(event.target.value)} rows={3} className="rounded-lg border border-zinc-300 p-2" />
        </label>
        <label className="grid gap-1 text-sm font-medium">My note
          <textarea value={myNote} onChange={(event) => setMyNote(event.target.value)} rows={3} className="rounded-lg border border-zinc-300 p-2" />
        </label>
        <div className="flex items-center gap-3">
          <button onClick={save} disabled={pending} className="h-11 rounded-lg bg-teal-800 px-4 text-sm font-semibold text-white">{pending ? "Saving…" : "Save notes"}</button>
          {message && <p className="text-sm">{message}</p>}
        </div>
      </div>
    </article>
  );
}
