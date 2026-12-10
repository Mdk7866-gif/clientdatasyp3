import { join } from "node:path";
import { Readable } from "node:stream";
import PDFDocument from "pdfkit";
import { STATUSES, type ClientRecord } from "./types";

const regularFont = join(process.cwd(), "node_modules/@expo-google-fonts/noto-sans-devanagari/400Regular/NotoSansDevanagari_400Regular.ttf");
const boldFont = join(process.cwd(), "node_modules/@expo-google-fonts/noto-sans-devanagari/700Bold/NotoSansDevanagari_700Bold.ttf");

const margin = 48;
const ink = "#172b2a";
const muted = "#475569";
const accent = "#115e59";

function statusLabel(status: string) {
  return status[0].toUpperCase() + status.slice(1);
}

function clientCount(count: number) {
  return `${count} client${count === 1 ? "" : "s"}`;
}

function httpLink(value: string): string | undefined {
  try {
    const hasBareHost = /^(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}(?=[:/?#]|$)/u.test(value);
    const target = hasBareHost ? `https://${value}` : value.startsWith("//") ? `https:${value}` : value;
    const url = new URL(target);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    // Keep saved link text visible even if it is not a valid web URL.
  }
}

export function createFolderReport(name: string, clients: ClientRecord[], generatedAt: Date) {
  const groups = Object.fromEntries(STATUSES.map((status) => [status, [] as ClientRecord[]])) as Record<ClientRecord["status"], ClientRecord[]>;
  for (const client of clients) groups[client.status].push(client);

  const doc = new PDFDocument({
    size: "A4",
    margin,
    font: regularFont,
    info: { Title: `${name} | SYP3 Client Report`, Author: "SYP3", CreationDate: generatedAt },
  });
  doc.registerFont("ReportBold", boldFont);
  const width = doc.page.width - margin * 2;

  function text(value: string, options: { bold?: boolean; size?: number; color?: string; link?: string; inset?: number } = {}) {
    const inset = options.inset ?? 0;
    doc.font(options.bold ? "ReportBold" : regularFont).fontSize(options.size ?? 10).fillColor(options.color ?? ink)
      .text(value, margin + inset, doc.y, { width: width - inset, lineGap: 2, link: options.link, underline: Boolean(options.link) });
  }

  function keepSpace(height: number) {
    if (doc.y + height > doc.page.height - margin) doc.addPage();
  }

  function field(label: string, value: string, isUrl = false) {
    const saved = value?.trim();
    if (!saved) return;
    const link = isUrl ? httpLink(saved) : undefined;
    text(`${label}: ${saved}`, { inset: 12, color: link ? accent : ink, link });
  }

  text("SYP3  /  CLIENT REPORT  /  INTERNAL", { bold: true, size: 10, color: accent });
  doc.moveDown(0.5);
  text(name, { bold: true, size: 28 });
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(generatedAt);
  text(`Generated ${date} IST`, { color: muted });
  doc.moveDown(1);
  text(`Total: ${clientCount(clients.length)}`, { bold: true, size: 15 });
  text(STATUSES.map((status) => `${statusLabel(status)}: ${groups[status].length}`).join("   |   "), { color: muted });
  doc.moveDown(0.75);

  for (const status of STATUSES) {
    const records = groups[status];
    keepSpace(records.length ? 105 : 58);
    doc.y += 12;
    doc.rect(margin, doc.y, width, 28).fill("#e6f3f1");
    doc.y += 5;
    text(`${statusLabel(status)} / ${clientCount(records.length)}`, { bold: true, size: 13, color: accent, inset: 9 });
    doc.y += 9;
    if (!records.length) text("No clients in this section.", { color: muted, inset: 12 });

    for (const [index, client] of records.entries()) {
      keepSpace(57);
      doc.y += 5;
      text(`${index + 1}. ${client.businessName}`, { bold: true, size: 12, inset: 12 });
      field("Category", client.category);
      field("Address", client.address);
      field("Phones", client.phones.join(", "));
      field("Emails", client.emails.join(", "));
      field("Website", client.website, true);
      field("Google Maps", client.googleMapsUrl, true);
      for (const listing of client.listings) {
        field("Listing", [listing.name, listing.details].filter(Boolean).join(" — "));
        field("Listing link", listing.url, true);
      }
      for (const profile of client.socialProfiles) {
        field("Social profile", [profile.platform, profile.followers && `Followers: ${profile.followers}`, profile.activity].filter(Boolean).join(" — "));
        field("Social link", profile.url, true);
      }
      for (const signal of client.listingSignals) field("Listing signal", signal);
      field("Why approach", client.whyApproach);
      field("Client note", client.clientNote);
      doc.moveDown(0.5);
    }
  }

  const body = Readable.toWeb(doc) as ReadableStream<Uint8Array<ArrayBuffer>>;
  doc.end();
  return body;
}
