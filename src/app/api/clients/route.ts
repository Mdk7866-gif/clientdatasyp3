import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { clientCounts, listClients } from "@/lib/repositories";
import { STATUSES, type ClientStatus } from "@/lib/types";

export async function GET(request: Request) {
  try {
    await requireAuth();
    const url = new URL(request.url);
    const folderId = url.searchParams.get("folderId") ?? "";
    const status = url.searchParams.get("status") ?? "";
    if (url.searchParams.get("counts") === "1") return NextResponse.json(await clientCounts(folderId));
    const selected = STATUSES.includes(status as ClientStatus) ? status as ClientStatus : undefined;
    return NextResponse.json(await listClients(folderId, selected));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load clients.";
    return NextResponse.json({ error: message }, { status: message === "Unauthorized" ? 401 : 400 });
  }
}
