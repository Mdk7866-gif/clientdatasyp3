import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { createFolder, listFolders } from "@/lib/repositories";

export async function GET() {
  try {
    await requireAuth();
    return NextResponse.json(await listFolders());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Request failed." }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth();
    const { name } = await request.json() as { name?: string };
    return NextResponse.json(await createFolder(name ?? ""), { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create folder.";
    return NextResponse.json({ error: message }, { status: message === "Unauthorized" ? 401 : 400 });
  }
}
