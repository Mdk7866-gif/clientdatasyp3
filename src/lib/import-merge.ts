import { normalizeName } from "./normalize-name";
import type { NewClient } from "./repositories";

export function urlKey(value: string): string {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function union(left: string[], right: string[], key: (value: string) => string = (value) => value) {
  const seen = new Set(left.map(key));
  return [...left, ...right.filter((value) => {
    const id = key(value);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  })];
}

function linkRows<T extends { url: string }>(left: T[], right: T[], label: (row: T) => string, fill: (saved: T, incoming: T) => T) {
  const result = [...left];
  const labelKey = (row: T) => normalizeName(label(row)).split(" ").sort().join(" ");
  for (const row of right) {
    const url = urlKey(row.url);
    const name = labelKey(row);
    const byUrl = url ? result.findIndex((entry) => urlKey(entry.url) === url) : -1;
    const byLabel = name ? result.flatMap((entry, index) =>
      (!entry.url || !row.url) && labelKey(entry) === name ? [index] : []) : [];
    const match = byUrl >= 0 ? byUrl : byLabel.length === 1 ? byLabel[0] : -1;
    if (match >= 0) result[match] = fill(result[match], row);
    else result.push(row);
  }
  return result;
}

// Fill gaps only; the first argument's nonempty values always win.
export function fillClientDetails(saved: NewClient, incoming: Partial<NewClient>): NewClient {
  return {
    businessName: saved.businessName,
    category: saved.category || incoming.category || "",
    address: saved.address || incoming.address || "",
    googleMapsUrl: saved.googleMapsUrl || incoming.googleMapsUrl || "",
    website: saved.website || incoming.website || "",
    whyApproach: saved.whyApproach || incoming.whyApproach || "",
    phones: union(saved.phones, incoming.phones ?? [], (value) => value.replace(/\D/g, "") || value),
    emails: union(saved.emails, incoming.emails ?? [], (value) => value.toLowerCase()),
    listingSignals: union(saved.listingSignals, incoming.listingSignals ?? []),
    listings: linkRows(saved.listings, incoming.listings ?? [], (row) => row.name, (a, b) => ({
      name: a.name || b.name, url: a.url || b.url, details: a.details || b.details,
    })),
    socialProfiles: linkRows(saved.socialProfiles, incoming.socialProfiles ?? [], (row) => row.platform, (a, b) => ({
      platform: a.platform || b.platform, url: a.url || b.url, followers: a.followers || b.followers, activity: a.activity || b.activity,
    })),
  };
}
