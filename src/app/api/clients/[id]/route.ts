import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { deleteClient, updateClient } from "@/lib/repositories";
import { STATUSES, type ClientStatus } from "@/lib/types";

function failed(error: unknown) {
  const message = error instanceof Error ? error.message : "Request failed.";
  return NextResponse.json({ error: message }, { status: message === "Unauthorized" ? 401 : 400 });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAuth();
    const { id } = await context.params;
    const body = await request.json() as { status?: string };
    if (body.status && !STATUSES.includes(body.status as ClientStatus)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    return NextResponse.json(await updateClient(id, { ...body, status: body.status as ClientStatus | undefined }));
  } catch (error) {
    return failed(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAuth();
    const { id } = await context.params;
    await deleteClient(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failed(error);
  }
}
