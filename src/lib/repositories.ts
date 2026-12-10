import "server-only";
import { ObjectId, type WithId, type Document } from "mongodb";
import { getDb } from "./mongodb";
import { fillClientDetails } from "./import-merge";
import { normalizeName } from "./normalize-name";
import type { ClientRecord, ClientStatus, FolderRecord, Listing, SocialProfile } from "./types";

type FolderDoc = {
  name: string;
  normalizedName: string;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
};

type ClientDoc = Omit<ClientRecord, "id" | "folderId" | "createdAt" | "updatedAt"> & {
  folderId: ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

function id(value: string): ObjectId {
  if (!ObjectId.isValid(value)) throw new Error("Invalid record ID.");
  return new ObjectId(value);
}

function duplicate(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === 11000;
}

function folder(doc: WithId<FolderDoc>): FolderRecord {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    note: doc.note ?? "",
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function client(doc: WithId<ClientDoc>): ClientRecord {
  return {
    id: doc._id.toHexString(),
    folderId: doc.folderId.toHexString(),
    businessName: doc.businessName,
    normalizedName: doc.normalizedName,
    category: doc.category,
    address: doc.address,
    googleMapsUrl: doc.googleMapsUrl,
    listings: doc.listings ?? [],
    phones: doc.phones ?? [],
    emails: doc.emails ?? [],
    socialProfiles: doc.socialProfiles ?? [],
    listingSignals: doc.listingSignals ?? [],
    website: doc.website,
    whyApproach: doc.whyApproach,
    clientNote: doc.clientNote ?? "",
    myNote: doc.myNote ?? "",
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function cleanName(name: string): string {
  const clean = name.trim().replace(/\s+/g, " ");
  if (!clean || clean.length > 120) throw new Error("Enter a name up to 120 characters.");
  return clean;
}

async function collections() {
  const db = await getDb();
  const folders = db.collection<FolderDoc>("folders");
  const clients = db.collection<ClientDoc>("clients");
  await Promise.all([
    folders.createIndex({ normalizedName: 1 }, { unique: true }),
    clients.createIndex({ folderId: 1, normalizedName: 1 }, { unique: true }),
    clients.createIndex({ folderId: 1, status: 1, updatedAt: -1 }),
  ]);
  return { folders, clients };
}

export async function listFolders(): Promise<FolderRecord[]> {
  const { folders } = await collections();
  return (await folders.find().sort({ createdAt: -1 }).toArray()).map(folder);
}

export async function createFolder(name: string): Promise<FolderRecord> {
  const clean = cleanName(name);
  const { folders } = await collections();
  const now = new Date();
  try {
    const result = await folders.insertOne({
      name: clean, normalizedName: normalizeName(clean), note: "", createdAt: now, updatedAt: now,
    });
    return { id: result.insertedId.toHexString(), name: clean, note: "", createdAt: now.toISOString(), updatedAt: now.toISOString() };
  } catch (error) {
    if (duplicate(error)) throw new Error("A folder with that name already exists.");
    throw error;
  }
}

export async function updateFolder(folderId: string, changes: { name?: string; note?: string }): Promise<FolderRecord> {
  const { folders } = await collections();
  const update: Partial<FolderDoc> = { updatedAt: new Date() };
  if (typeof changes.name === "string") {
    update.name = cleanName(changes.name);
    update.normalizedName = normalizeName(update.name);
  }
  if (typeof changes.note === "string") update.note = changes.note.slice(0, 100000);
  try {
    const result = await folders.findOneAndUpdate({ _id: id(folderId) }, { $set: update }, { returnDocument: "after" });
    if (!result) throw new Error("Folder not found.");
    return folder(result);
  } catch (error) {
    if (duplicate(error)) throw new Error("A folder with that name already exists.");
    throw error;
  }
}

export async function appendFolderNote(folderId: string, addition: string): Promise<string> {
  const nextAddition = addition.trim();
  const { folders } = await collections();
  const current = await folders.findOne({ _id: id(folderId) });
  if (!current) throw new Error("Folder not found.");
  const existing = current.note?.trim() ?? "";
  if (!nextAddition || existing.includes(nextAddition)) return existing;
  const note = `${existing ? `${existing}\n\n---\n\n` : ""}${nextAddition}`.slice(0, 100000);
  await folders.updateOne({ _id: current._id }, { $set: { note, updatedAt: new Date() } });
  return note;
}

export async function deleteFolder(folderId: string): Promise<void> {
  const { folders, clients } = await collections();
  const folderIdValue = id(folderId);
  await clients.deleteMany({ folderId: folderIdValue });
  const result = await folders.deleteOne({ _id: folderIdValue });
  if (!result.deletedCount) throw new Error("Folder not found.");
}

export async function clientCounts(folderId: string): Promise<Record<ClientStatus, number>> {
  const { clients } = await collections();
  const rows = await clients.aggregate<{ _id: ClientStatus; count: number }>([
    { $match: { folderId: id(folderId) } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]).toArray();
  const counts: Record<ClientStatus, number> = { call: 0, pending: 0, thinking: 0, working: 0, success: 0, fail: 0 };
  for (const row of rows) if (row._id in counts) counts[row._id] = row.count;
  return counts;
}

export async function listClients(folderId: string, status?: ClientStatus): Promise<ClientRecord[]> {
  const { clients } = await collections();
  const query: Document = { folderId: id(folderId) };
  if (status) query.status = status;
  return (await clients.find(query).sort({ updatedAt: -1 }).toArray()).map(client);
}

export async function getFolderReportData(folderId: string) {
  const { folders, clients } = await collections();
  const folderIdValue = id(folderId);
  const selected = await folders.findOne({ _id: folderIdValue }, { projection: { name: 1 } });
  if (!selected) return null;
  const records = await clients.find({ folderId: folderIdValue }).sort({ updatedAt: -1, _id: 1 }).toArray();
  return { name: selected.name, clients: records.map(client) };
}

export async function existingNames(folderId: string): Promise<string[]> {
  const { clients, folders } = await collections();
  const folderIdValue = id(folderId);
  if (!await folders.findOne({ _id: folderIdValue }, { projection: { _id: 1 } })) throw new Error("Folder not found.");
  return (await clients.find({ folderId: folderIdValue }, { projection: { businessName: 1 } }).toArray())
    .map((item) => item.businessName);
}

export type NewClient = {
  businessName: string;
  category: string;
  address: string;
  googleMapsUrl: string;
  listings: Listing[];
  phones: string[];
  emails: string[];
  socialProfiles: SocialProfile[];
  listingSignals: string[];
  website: string;
  whyApproach: string;
};

export async function insertClients(folderId: string, records: NewClient[]) {
  const { clients } = await collections();
  const now = new Date();
  const documents: ClientDoc[] = records.map((record) => ({
    ...record,
    folderId: id(folderId),
    normalizedName: normalizeName(record.businessName),
    clientNote: "",
    myNote: "",
    status: "call",
    createdAt: now,
    updatedAt: now,
  }));
  if (!documents.length) return { inserted: 0 };
  try {
    const result = await clients.insertMany(documents, { ordered: false });
    return { inserted: result.insertedCount };
  } catch (error) {
    if (!duplicate(error)) throw error;
    const result = typeof error === "object" && error && "result" in error ? error.result : undefined;
    const inserted = result && typeof result === "object" && "insertedCount" in result
      ? Number(result.insertedCount) : 0;
    return { inserted };
  }
}

export async function fillSavedClientDetails(folderId: string, records: Map<string, NewClient>) {
  if (!records.size) return 0;
  const { clients } = await collections();
  const existing = await clients.find({ folderId: id(folderId), normalizedName: { $in: [...records.keys()] } }).toArray();
  const ops = existing.flatMap((doc) => {
    const incoming = records.get(doc.normalizedName);
    if (!incoming) return [];
    const saved = client(doc);
    const merged = fillClientDetails(saved, incoming);
    if (!Object.entries(merged).some(([key, value]) => JSON.stringify(value) !== JSON.stringify(saved[key as keyof NewClient]))) return [];
    return [{ updateOne: {
      filter: { _id: doc._id, updatedAt: doc.updatedAt },
      update: { $set: { ...merged, updatedAt: new Date() } },
    } }];
  });
  return ops.length ? (await clients.bulkWrite(ops, { ordered: false })).modifiedCount : 0;
}

function lines(values: string[] | undefined, limit: number): string[] {
  return [...new Set((values ?? []).map((value) => value.trim()).filter(Boolean))].slice(0, limit);
}

export async function updateClient(clientId: string, changes: Partial<ClientRecord>): Promise<ClientRecord> {
  const { clients } = await collections();
  const update: Partial<ClientDoc> = { updatedAt: new Date() };
  if (typeof changes.businessName === "string") {
    update.businessName = cleanName(changes.businessName);
    update.normalizedName = normalizeName(update.businessName);
  }
  for (const key of ["category", "address", "googleMapsUrl", "website", "whyApproach", "clientNote", "myNote"] as const) {
    if (typeof changes[key] === "string") update[key] = changes[key].slice(0, 10000);
  }
  if (changes.status) update.status = changes.status;
  if (changes.phones) update.phones = lines(changes.phones, 30);
  if (changes.emails) update.emails = lines(changes.emails, 30);
  if (changes.listingSignals) update.listingSignals = lines(changes.listingSignals, 40);
  if (changes.listings) {
    update.listings = changes.listings.slice(0, 40).map((item) => ({
      name: item.name.trim(), url: item.url.trim(), details: item.details.trim(),
    })).filter((item) => item.name || item.url);
  }
  if (changes.socialProfiles) {
    update.socialProfiles = changes.socialProfiles.slice(0, 40).map((item) => ({
      platform: item.platform.trim(), url: item.url.trim(), followers: item.followers.trim(), activity: item.activity.trim(),
    })).filter((item) => item.platform || item.url);
  }
  try {
    const result = await clients.findOneAndUpdate({ _id: id(clientId) }, { $set: update }, { returnDocument: "after" });
    if (!result) throw new Error("Client not found.");
    return client(result);
  } catch (error) {
    if (duplicate(error)) throw new Error("A client with that business name already exists in this folder.");
    throw error;
  }
}

export async function deleteClient(clientId: string): Promise<void> {
  const { clients } = await collections();
  const result = await clients.deleteOne({ _id: id(clientId) });
  if (!result.deletedCount) throw new Error("Client not found.");
}
