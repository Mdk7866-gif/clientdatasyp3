"use client";

import { useState } from "react";
import { STATUSES, type ClientRecord, type ClientStatus, type Listing, type SocialProfile } from "@/lib/types";

function lines(value: string): string[] {
  return value.split("\n").map((item) => item.trim()).filter(Boolean);
}

function LinkList({ label, href, text }: { label: string; href: string; text: string }) {
  if (!href) return <span>{text || "Not provided"}</span>;
  return <a className="font-medium text-teal-800 underline" href={href} target="_blank" rel="noopener noreferrer">{label}: {text || href}</a>;
}

const fieldClass = "w-full rounded-lg border border-zinc-300 p-2";

export default function ClientCard({
  client,
  onStatus,
  onSave,
  onDelete,
}: {
  client: ClientRecord;
  onStatus: (id: string, status: ClientStatus) => Promise<void>;
  onSave: (client: ClientRecord) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(client);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  function update(changes: Partial<ClientRecord>) {
    setDraft((current) => ({ ...current, ...changes }));
  }

  function updateListing(index: number, changes: Partial<Listing>) {
    update({ listings: draft.listings.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item) });
  }

  function updateSocial(index: number, changes: Partial<SocialProfile>) {
    update({ socialProfiles: draft.socialProfiles.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item) });
  }

  async function save() {
    setPending(true);
    setMessage("");
    try {
      await onSave({
        ...draft,
        phones: lines(draft.phones.join("\n")),
        emails: lines(draft.emails.join("\n")),
        listingSignals: lines(draft.listingSignals.join("\n")),
      });
      setEditing(false);
      setMessage("Client saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save client.");
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="panel grid gap-4 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">{client.businessName}</h3>
          <p className="text-sm text-zinc-600">{client.category || "Category not provided"}</p>
        </div>
        <div className="flex gap-2">
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold uppercase">{client.status}</span>
          <button onClick={() => { setDraft(client); setEditing((value) => !value); }} className="h-10 rounded-lg px-3 text-sm font-semibold ring-1 ring-zinc-300">{editing ? "Close" : "Edit"}</button>
          <button onClick={() => onDelete(client.id)} className="h-10 rounded-lg px-3 text-sm font-semibold text-red-700 ring-1 ring-red-200">Delete</button>
        </div>
      </div>

      {editing ? (
        <div className="grid gap-3 text-sm">
          <label>Business name<input value={draft.businessName} onChange={(event) => update({ businessName: event.target.value })} className={fieldClass} /></label>
          <label>Category<input value={draft.category} onChange={(event) => update({ category: event.target.value })} className={fieldClass} /></label>
          <label>Address<textarea value={draft.address} onChange={(event) => update({ address: event.target.value })} rows={2} className={fieldClass} /></label>
          <label>Google Maps link<input value={draft.googleMapsUrl} onChange={(event) => update({ googleMapsUrl: event.target.value })} className={fieldClass} /></label>
          <label>Website<input value={draft.website} onChange={(event) => update({ website: event.target.value })} className={fieldClass} /></label>
          <label>Phones, one per line<textarea value={draft.phones.join("\n")} onChange={(event) => update({ phones: event.target.value.split("\n") })} rows={2} className={fieldClass} /></label>
          <label>Emails, one per line<textarea value={draft.emails.join("\n")} onChange={(event) => update({ emails: event.target.value.split("\n") })} rows={2} className={fieldClass} /></label>
          <label>Why approach<textarea value={draft.whyApproach} onChange={(event) => update({ whyApproach: event.target.value })} rows={3} className={fieldClass} /></label>
          <div className="grid gap-2">
            <div className="flex items-center justify-between"><h4 className="font-semibold">Listings</h4><button type="button" onClick={() => update({ listings: [...draft.listings, { name: "", url: "", details: "" }] })} className="h-9 rounded-lg px-2 font-semibold ring-1 ring-zinc-300">Add</button></div>
            {draft.listings.map((item, index) => (
              <div key={index} className="grid gap-2 rounded-lg bg-zinc-50 p-2">
                <input aria-label="Listing name" value={item.name} onChange={(event) => updateListing(index, { name: event.target.value })} placeholder="Listing name" className={fieldClass} />
                <input aria-label="Listing URL" value={item.url} onChange={(event) => updateListing(index, { url: event.target.value })} placeholder="URL" className={fieldClass} />
                <textarea aria-label="Listing details" value={item.details} onChange={(event) => updateListing(index, { details: event.target.value })} rows={2} className={fieldClass} />
                <button type="button" onClick={() => update({ listings: draft.listings.filter((_, itemIndex) => itemIndex !== index) })} className="h-9 text-left font-semibold text-red-700">Remove listing</button>
              </div>
            ))}
          </div>
          <div className="grid gap-2">
            <div className="flex items-center justify-between"><h4 className="font-semibold">Social profiles</h4><button type="button" onClick={() => update({ socialProfiles: [...draft.socialProfiles, { platform: "", url: "", followers: "", activity: "" }] })} className="h-9 rounded-lg px-2 font-semibold ring-1 ring-zinc-300">Add</button></div>
            {draft.socialProfiles.map((item, index) => (
              <div key={index} className="grid gap-2 rounded-lg bg-zinc-50 p-2">
                <input aria-label="Platform" value={item.platform} onChange={(event) => updateSocial(index, { platform: event.target.value })} placeholder="Platform" className={fieldClass} />
                <input aria-label="Profile URL" value={item.url} onChange={(event) => updateSocial(index, { url: event.target.value })} placeholder="URL" className={fieldClass} />
                <input aria-label="Followers" value={item.followers} onChange={(event) => updateSocial(index, { followers: event.target.value })} placeholder="Followers" className={fieldClass} />
                <input aria-label="Activity" value={item.activity} onChange={(event) => updateSocial(index, { activity: event.target.value })} placeholder="Activity" className={fieldClass} />
                <button type="button" onClick={() => update({ socialProfiles: draft.socialProfiles.filter((_, itemIndex) => itemIndex !== index) })} className="h-9 text-left font-semibold text-red-700">Remove profile</button>
              </div>
            ))}
          </div>
          <label>Listing signals, one per line<textarea value={draft.listingSignals.join("\n")} onChange={(event) => update({ listingSignals: event.target.value.split("\n") })} rows={3} className={fieldClass} /></label>
        </div>
      ) : (
        <>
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
        </>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {STATUSES.map((status) => (
          <button key={status} disabled={status === client.status} onClick={() => onStatus(client.id, status)}
            className="h-11 rounded-lg bg-zinc-900 text-sm font-semibold capitalize text-white disabled:bg-teal-800">{status}</button>
        ))}
      </div>
      <div className="grid gap-3">
        <label className="grid gap-1 text-sm font-medium">Client note
          <textarea value={editing ? draft.clientNote : client.clientNote} onChange={(event) => { setEditing(true); update({ clientNote: event.target.value }); }} rows={3} className={fieldClass} />
        </label>
        <label className="grid gap-1 text-sm font-medium">My note
          <textarea value={editing ? draft.myNote : client.myNote} onChange={(event) => { setEditing(true); update({ myNote: event.target.value }); }} rows={3} className={fieldClass} />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={save} disabled={pending} className="h-11 rounded-lg bg-teal-800 px-4 text-sm font-semibold text-white">{pending ? "Saving…" : "Save client"}</button>
          {message && <p className="text-sm">{message}</p>}
        </div>
      </div>
    </article>
  );
}
