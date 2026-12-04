import "server-only";
import { ObjectId, type WithId, type Document } from "mongodb";
import { getDb } from "./mongodb";
import type { ClientRecord, ClientStatus, FolderRecord, Listing, SocialProfile } from "./types";

type FolderDoc = {
  name: string;
  normalizedName: string;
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

function folder(doc: WithId<FolderDoc>): FolderRecord {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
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
    listings: doc.listings,
    phones: doc.phones,
    emails: doc.emails,
    socialProfiles: doc.socialProfiles,
    listingSignals: doc.listingSignals,
    website: doc.website,
    whyApproach: doc.whyApproach,
    clientNote: doc.clientNote,
    myNote: doc.myNote,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function normalizeName(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase().replace(/[^a-z0-9]+/gi, " ").trim();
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
  return (await folders.find().sort({ name: 1 }).toArray()).map(folder);
}

export async function createFolder(name: string): Promise<FolderRecord> {
  const clean = name.trim().replace(/\s+/g, " ");
  if (!clean || clean.length > 80) throw new Error("Enter a folder name up to 80 characters.");
  const { folders } = await collections();
  const now = new Date();
  try {
    const result = await folders.insertOne({
      name: clean,
      normalizedName: normalizeName(clean),
      createdAt: now,
      updatedAt: now,
    });
    return { id: result.insertedId.toHexString(), name: clean, createdAt: now.toISOString(), updatedAt: now.toISOString() };
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) {
      throw new Error("A folder with that name already exists.");
    }
    throw error;
  }
}

export async function listClients(folderId: string, status?: ClientStatus): Promise<ClientRecord[]> {
  const { clients } = await collections();
  const query: Document = { folderId: id(folderId) };
  if (status) query.status = status;
  return (await clients.find(query).sort({ updatedAt: -1 }).toArray()).map(client);
}

export async function existingNames(folderId: string): Promise<string[]> {
  const { clients } = await collections();
  return (await clients.find({ folderId: id(folderId) }, { projection: { businessName: 1 } }).toArray())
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
  const result = await clients.insertMany(documents, { ordered: false });
  return { inserted: result.insertedCount };
}

export async function updateClient(
  clientId: string,
  changes: Partial<Pick<ClientRecord, "status" | "clientNote" | "myNote">>,
): Promise<void> {
  const { clients } = await collections();
  const result = await clients.updateOne(
    { _id: id(clientId) },
    { $set: { ...changes, updatedAt: new Date() } },
  );
  if (!result.matchedCount) throw new Error("Client not found.");
}
