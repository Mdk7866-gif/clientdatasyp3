import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { updateClient } from "@/lib/repositories";
import { STATUSES, type ClientStatus } from "@/lib/types";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAuth();
    const { id } = await context.params;
    const body = await request.json() as { status?: string; clientNote?: string; myNote?: string };
    if (body.status && !STATUSES.includes(body.status as ClientStatus)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    await updateClient(id, {
      ...(body.status ? { status: body.status as ClientStatus } : {}),
      ...(typeof body.clientNote === "string" ? { clientNote: body.clientNote.slice(0, 5000) } : {}),
      ...(typeof body.myNote === "string" ? { myNote: body.myNote.slice(0, 5000) } : {}),
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update client.";
    return NextResponse.json({ error: message }, { status: message === "Unauthorized" ? 401 : 400 });
  }
}
