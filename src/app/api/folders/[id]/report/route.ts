import { requireAuth } from "@/lib/auth";
import { createFolderReport } from "@/lib/folder-report";
import { getFolderReportData } from "@/lib/repositories";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAuth();
    const { id } = await params;
    if (!/^[0-9a-fA-F]{24}$/.test(id)) return Response.json({ error: "Invalid folder ID." }, { status: 400 });
    const data = await getFolderReportData(id);
    if (!data) return Response.json({ error: "Folder not found." }, { status: 404 });

    const generatedAt = new Date();
    const slug = data.name.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
    const filename = `syp3-${slug ? `${slug}-` : ""}report-${generatedAt.toISOString().slice(0, 10)}.pdf`;
    const disposition = new URL(request.url).searchParams.get("preview") === "1" ? "inline" : "attachment";
    return new Response(createFolderReport(data.name, data.clients, generatedAt), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${disposition}; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return Response.json({ error: "Your session expired. Refresh and sign in again." }, { status: 401 });
    }
    console.error("Could not generate folder report", error);
    return Response.json({ error: "Could not generate the report. Please try again." }, { status: 500 });
  }
}
