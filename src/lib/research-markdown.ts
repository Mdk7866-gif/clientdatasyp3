import type { Definition, Nodes, RootContent } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { fillClientDetails, urlKey } from "./import-merge";
import { normalizeName } from "./normalize-name";
import type { NewClient } from "./repositories";

const parser = unified().use(remarkParse).use(remarkGfm);
const rankPrefix = /^\d+[.)]\s+/;
const prioritySuffix = /\s*[·|]\s*([ABC])\s*$/i;

type SourceLink = { url: string; label: string };

function* walk(node: Nodes): Generator<Nodes> {
  yield node;
  if ("children" in node) for (const child of node.children) yield* walk(child);
}

function visible(node: Nodes): string {
  if ("value" in node) return node.value;
  if ("alt" in node) return node.alt ?? "";
  return "children" in node ? node.children.map(visible).join("") : "";
}

function sourceLinks(nodes: Nodes[], definitions: Map<string, Definition>): SourceLink[] {
  return nodes.flatMap((node) => [...walk(node)].flatMap((child) => {
    const url = child.type === "link" ? child.url : child.type === "linkReference" ? definitions.get(child.identifier)?.url : undefined;
    return url ? [{ url, label: visible(child).trim() }] : [];
  }));
}

function definitionsIn(nodes: Nodes) {
  const definitions = new Map<string, Definition>();
  for (const node of walk(nodes)) if (node.type === "definition" && !definitions.has(node.identifier)) definitions.set(node.identifier, node);
  return definitions;
}

function sourceUrls(links: SourceLink[]) {
  const originals = new Map<string, string>();
  for (const link of links) {
    const key = urlKey(link.url);
    if (key && !originals.has(key)) originals.set(key, link.url);
  }
  return originals;
}

function socialPlatform(url: URL) {
  const host = url.hostname.replace(/^(?:www|m)\./, "");
  const path = url.pathname;
  if (host === "instagram.com" && /^\/(?!p\/|reel\/|stories\/|explore\/)[\w.]+\/?$/.test(path)) return "Instagram";
  if ((host === "linkedin.com" || host.endsWith(".linkedin.com")) && /^\/(?:in|company)\/[^/]+\/?$/.test(path)) return "LinkedIn";
  if (host === "youtube.com" && /^\/(?:@|channel\/|c\/|user\/)[^/]+\/?$/.test(path)) return "YouTube";
  if (host === "facebook.com" && /^\/(?:profile\.php|[^/]+)\/?$/.test(path)) return "Facebook";
  if ((host === "x.com" || host === "twitter.com") && /^\/\w+\/?$/.test(path)) return "X";
  if (host === "tiktok.com" && /^\/@[^/]+\/?$/.test(path)) return "TikTok";
  return "";
}

function isMaps(url: URL) {
  const host = url.hostname.replace(/^www\./, "");
  return host === "maps.app.goo.gl" || (host === "goo.gl" && url.pathname.startsWith("/maps/"))
    || (/^(?:maps\.)?google\.(?:com|co\.in|in)$/.test(host) && (host.startsWith("maps.") || /^\/maps(?:\/|$)/.test(url.pathname)));
}

function sectionDetails(nodes: RootContent[], heading: string, links: SourceLink[], definitions: Map<string, Definition>) {
  const details = { googleMapsUrl: "", address: "", whyApproach: "", listings: [] as NewClient["listings"],
    socialProfiles: [] as NewClient["socialProfiles"], phones: [] as string[], emails: [] as string[], listingSignals: [] as string[] };
  const rank = heading.match(rankPrefix)?.[0].replace(/\D/g, "");
  const priority = heading.match(prioritySuffix)?.[1].toUpperCase();
  if (rank && priority) details.listingSignals.push(`Source rank: ${rank} · Priority: ${priority}`);

  for (const { url, label } of links) {
    if (!urlKey(url)) continue;
    const parsed = new URL(url);
    if (isMaps(parsed) && !details.googleMapsUrl) {
      details.googleMapsUrl = url;
      continue;
    }
    if (url === details.googleMapsUrl) continue;
    const platform = socialPlatform(parsed);
    if (platform) details.socialProfiles.push({ platform: label && label !== url ? label : platform, url, followers: "", activity: "" });
    else details.listings.push({ name: label === url ? parsed.hostname : label || parsed.hostname, url, details: "" });
  }

  for (const node of nodes) {
    if (node.type !== "paragraph") continue;
    const text = visible(node).trim();
    if (/^(?:phone(?: and email)?|email|contact)\s*[.:]/i.test(text)) {
      for (const { url, label } of sourceLinks([node], definitions)) {
        if (/^tel:\+?[\d(). -]+$/i.test(url)) details.phones.push(/^\+?[\d(). -]+$/.test(label) ? label : url.slice(4));
        const mail = url.match(/^mailto:([\w.!#$%&'*+/=^`{|}~-]+@[\w-]+(?:\.[\w-]+)+)(?:\?|$)/i)?.[1];
        if (mail) details.emails.push(mail);
      }
      details.emails.push(...(text.match(/[\w.!#$%&'*+/=?^`{|}~-]+@[\w-]+(?:\.[\w-]+)+/g) ?? []));
    }
    const withoutLinks = node.children.filter((child) => child.type !== "link" && child.type !== "linkReference").map(visible).join("").trim();
    const address = withoutLinks.match(/^address\s*[.:]\s*(.+)/i)?.[1];
    const angle = text.match(/^(?:call angle|why approach)\s*[.:]\s*(.+)/i)?.[1];
    if (address && !details.address) details.address = address;
    if (angle && !details.whyApproach) details.whyApproach = angle;
    if (/^(?:listing and ranking evidence|website check|social activity)\s*[.:]/i.test(text)) details.listingSignals.push(text);
  }
  return details;
}

export function preserveResearch(markdown: string, clients: NewClient[], folderNote: string) {
  const root = parser.parse(markdown);
  const definitions = definitionsIn(root);
  const allLinks = sourceLinks(root.children, definitions);
  const allUrls = sourceUrls(allLinks);
  const sections = new Map<string, { heading: string; nodes: RootContent[] } | null>();
  root.children.forEach((node, index) => {
    if (node.type !== "heading") return;
    const heading = visible(node).trim();
    const name = normalizeName(heading.replace(rankPrefix, "").replace(prioritySuffix, ""));
    if (!name) return;
    let end = index + 1;
    for (; end < root.children.length; end++) {
      const next = root.children[end];
      if (next.type === "heading" && next.depth <= node.depth) break;
    }
    sections.set(name, sections.has(name) ? null : { heading, nodes: root.children.slice(index + 1, end) });
  });

  const records = clients.map((record) => {
    const section = sections.get(normalizeName(record.businessName.replace(rankPrefix, "").replace(prioritySuffix, "")));
    const links = section ? sourceLinks(section.nodes, definitions) : [];
    const originals = section ? sourceUrls(links) : allUrls;
    const original = (url: string) => originals.get(urlKey(url)) ?? "";
    const website = original(record.website);
    const maps = original(record.googleMapsUrl);
    const noWebsite = section?.nodes.some((node) => node.type === "paragraph" && /^website check\s*[.:]/i.test(visible(node))
      && /\bno working (?:[\w-]+ ){0,3}(?:website|site)\b/i.test(visible(node)));
    const grounded: NewClient = {
      ...record,
      businessName: record.businessName.replace(rankPrefix, "").replace(prioritySuffix, "").trim(),
      googleMapsUrl: maps && isMaps(new URL(maps)) ? maps : "",
      website: website && !noWebsite && !isMaps(new URL(website)) && !socialPlatform(new URL(website)) ? website : "",
      listings: record.listings.flatMap((row) => !row.url || original(row.url) ? [{ ...row, url: original(row.url) }] : []),
      socialProfiles: record.socialProfiles.flatMap((row) => !row.url || original(row.url) ? [{ ...row, url: original(row.url) }] : []),
    };
    if (!section) return grounded;
    const source = sectionDetails(section.nodes, section.heading, links, definitions);
    // The dedicated Maps/website fields already carry these destinations.
    const used = new Set([urlKey(grounded.googleMapsUrl || source.googleMapsUrl || ""), urlKey(grounded.website)]);
    source.listings = source.listings.filter((row) => !used.has(urlKey(row.url)));
    // Preserve the model's descriptions while copying every missing link verbatim.
    const savedUrls = new Set([...grounded.listings, ...grounded.socialProfiles].map((row) => urlKey(row.url)));
    source.listings = source.listings.filter((row) => !savedUrls.has(urlKey(row.url)));
    source.socialProfiles = source.socialProfiles.filter((row) => !savedUrls.has(urlKey(row.url)));
    return fillClientDetails(grounded, source);
  });
  const note = parser.parse(folderNote);
  const retained = new Set(sourceUrls(sourceLinks(note.children, definitionsIn(note))).keys());
  for (const client of records) {
    for (const url of [client.googleMapsUrl, client.website, ...client.listings.map((row) => row.url), ...client.socialProfiles.map((row) => row.url)]) retained.add(urlKey(url));
  }
  const unassigned = [...allUrls].filter(([key]) => !retained.has(key)).map(([, url]) => `- <${url}>`);
  const fallback = unassigned.length ? `### Source links not matched to a card\n\n${unassigned.join("\n")}` : "";
  return { clients: records, folderNote: [folderNote, fallback].filter(Boolean).join("\n\n") };
}
