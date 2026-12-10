import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { extractResearch } from "@/lib/openai";
import { normalizeName } from "@/lib/normalize-name";
import { appendFolderNote, existingNames, fillSavedClientDetails, insertClients, type NewClient } from "@/lib/repositories";
import { preserveResearch } from "@/lib/research-markdown";

export async function POST(request: Request) {
  try {
    await requireAuth();
    const { folderId, markdown, fillExisting } = await request.json() as { folderId?: string; markdown?: string; fillExisting?: boolean };
    const source = markdown?.trim() ?? "";
    if (!folderId || source.length < 20) {
      return NextResponse.json({ error: "Select a folder and paste client research." }, { status: 400 });
    }
    if (source.length > 120000) {
      return NextResponse.json({ error: "Paste is too large. Split it into smaller files." }, { status: 400 });
    }
    const saved = await existingNames(folderId);
    const savedKeys = new Set(saved.map(normalizeName));
    const extracted = await extractResearch(source, fillExisting === true ? [] : saved);
    const preserved = preserveResearch(source, extracted.clients, extracted.folderNote);
    const unique = new Map<string, NewClient>();
    const repairs = new Map<string, NewClient>();
    for (const client of preserved.clients) {
      const key = normalizeName(client.businessName);
      if (!key) continue;
      const target = savedKeys.has(key) ? repairs : unique;
      if (!target.has(key)) target.set(key, client);
    }
    const result = await insertClients(folderId, [...unique.values()]);
    const updated = fillExisting === true ? await fillSavedClientDetails(folderId, repairs) : 0;
    const folderNote = await appendFolderNote(folderId, preserved.folderNote);
    return NextResponse.json({
      extracted: extracted.clients.length,
      inserted: result.inserted,
      updated,
      skipped: extracted.clients.length - result.inserted - updated,
      folderNote,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Extraction failed.";
    return NextResponse.json({ error: message }, { status: message === "Unauthorized" ? 401 : 500 });
  }
}
