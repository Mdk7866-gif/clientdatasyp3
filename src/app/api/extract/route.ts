import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { extractResearch } from "@/lib/openai";
import { appendFolderNote, existingNames, insertClients, normalizeName } from "@/lib/repositories";

export async function POST(request: Request) {
  try {
    await requireAuth();
    const { folderId, markdown } = await request.json() as { folderId?: string; markdown?: string };
    const source = markdown?.trim() ?? "";
    if (!folderId || source.length < 20) {
      return NextResponse.json({ error: "Select a folder and paste client research." }, { status: 400 });
    }
    if (source.length > 120000) {
      return NextResponse.json({ error: "Paste is too large. Split it into smaller files." }, { status: 400 });
    }
    const saved = await existingNames(folderId);
    const savedKeys = new Set(saved.map(normalizeName));
    const extracted = await extractResearch(source, saved);
    const unique = new Map<string, (typeof extracted.clients)[number]>();
    for (const client of extracted.clients) {
      const key = normalizeName(client.businessName);
      if (key && !savedKeys.has(key) && !unique.has(key)) unique.set(key, client);
    }
    const result = await insertClients(folderId, [...unique.values()]);
    const folderNote = await appendFolderNote(folderId, extracted.folderNote);
    return NextResponse.json({
      extracted: extracted.clients.length,
      inserted: result.inserted,
      skipped: extracted.clients.length - result.inserted,
      folderNote,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Extraction failed.";
    return NextResponse.json({ error: message }, { status: message === "Unauthorized" ? 401 : 500 });
  }
}
