import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { deleteFolder, updateFolder } from "@/lib/repositories";

function failed(error: unknown) {
  const message = error instanceof Error ? error.message : "Request failed.";
  return NextResponse.json({ error: message }, { status: message === "Unauthorized" ? 401 : 400 });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAuth();
    const { id } = await context.params;
    const body = await request.json() as { name?: string; note?: string };
    return NextResponse.json(await updateFolder(id, body));
  } catch (error) {
    return failed(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAuth();
    const { id } = await context.params;
    await deleteFolder(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failed(error);
  }
}
