import "server-only";
import { env } from "./env";
import type { NewClient } from "./repositories";

const schema = {
  type: "object",
  additionalProperties: false,
  properties: {
    clients: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          businessName: { type: "string" },
          category: { type: "string" },
          address: { type: "string" },
          googleMapsUrl: { type: "string" },
          listings: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                name: { type: "string" },
                url: { type: "string" },
                details: { type: "string" },
              },
              required: ["name", "url", "details"],
            },
          },
          phones: { type: "array", items: { type: "string" } },
          emails: { type: "array", items: { type: "string" } },
          socialProfiles: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                platform: { type: "string" },
                url: { type: "string" },
                followers: { type: "string" },
                activity: { type: "string" },
              },
              required: ["platform", "url", "followers", "activity"],
            },
          },
          listingSignals: { type: "array", items: { type: "string" } },
          website: { type: "string" },
          whyApproach: { type: "string" },
        },
        required: [
          "businessName", "category", "address", "googleMapsUrl", "listings",
          "phones", "emails", "socialProfiles", "listingSignals", "website", "whyApproach",
        ],
      },
    },
    folderNote: { type: "string" },
  },
  required: ["clients", "folderNote"],
} as const;

function clean(value: unknown): string {
  return typeof value === "string" ? value.replace(/[ \t]+/g, " ").trim() : "";
}

export async function extractResearch(markdown: string, existingNames: string[]) {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.openAiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-6-luna",
      reasoning: { effort: "medium" },
      max_output_tokens: 32000,
      input: [
        {
          role: "system",
          content: "Extract structured prospect data from scattered Markdown. Use only facts present in the source. Never invent URLs, contacts, followers, ratings, addresses, or business details. Leave unknown fields empty.",
        },
        {
          role: "user",
          content: `Split this research into client cards and one folder note.\n\nClient cards are distinct operating businesses presented as prospects to contact. For each card preserve category, address, Google Maps link, every third-party listing, every phone and email, every social profile with its shown follower count and activity evidence, listing signals with their source wording, the dedicated website, and the reason to approach.\n\nIn Markdown links like [label](https://example.com/path), the URL inside parentheses is source data: copy the full original destination, not just the label, without shortening it or dropping query parameters. A directory, map, social profile, editorial source or unrelated business site is not the prospect’s dedicated website. Preserve any stated rank, priority, and website-check or social-activity findings in listingSignals. Do not treat old, alternative or unverified numbers described as evidence as current business phones.\n\nDo not create cards for businesses explicitly excluded, deferred, or marked only as verification warnings. Put those, plus research date, location, screening limits, late-target businesses, and any other important non-card information, into folderNote as readable Markdown. Preserve names and clickable links. If there is no such information, return an empty folderNote.\n\n${existingNames.length ? `Already saved in this folder: ${existingNames.join(" | ")}. Omit those businesses from clients.` : "Include every eligible prospect, even if it appears in both a summary table and a detailed section; return it only once."}\n\n${markdown}`,
        },
      ],
      text: {
        format: { type: "json_schema", name: "client_extraction", strict: true, schema },
      },
    }),
    signal: AbortSignal.timeout(180000),
  });

  const payload = await response.json() as {
    error?: { message?: string };
    status?: string;
    incomplete_details?: { reason?: string };
    output_text?: string;
    output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
  };
  if (!response.ok) throw new Error(payload.error?.message || "OpenAI extraction failed.");
  if (payload.status === "incomplete") {
    throw new Error("Extraction ran out of output space. Split the file into smaller parts and try again.");
  }
  const outputText = payload.output_text || (payload.output ?? [])
    .flatMap((item) => item.content ?? [])
    .filter((part) => part.type === "output_text" && part.text)
    .map((part) => part.text)
    .join("\n");
  if (!outputText) {
    const types = (payload.output ?? []).map((item) => item.type || "unknown").join(", ") || "none";
    throw new Error(`OpenAI returned no extraction text. Response status: ${payload.status || "unknown"}; output items: ${types}.`);
  }
  const parsed = JSON.parse(outputText) as { clients?: NewClient[]; folderNote?: string };
  const clients = (parsed.clients ?? [])
    .map((item) => ({
      businessName: clean(item.businessName),
      category: clean(item.category),
      address: clean(item.address),
      googleMapsUrl: clean(item.googleMapsUrl),
      listings: (item.listings ?? []).map((listing) => ({
        name: clean(listing.name), url: clean(listing.url), details: clean(listing.details),
      })).filter((listing) => listing.name || listing.url),
      phones: [...new Set((item.phones ?? []).map(clean).filter(Boolean))],
      emails: [...new Set((item.emails ?? []).map(clean).filter(Boolean))],
      socialProfiles: (item.socialProfiles ?? []).map((profile) => ({
        platform: clean(profile.platform), url: clean(profile.url),
        followers: clean(profile.followers), activity: clean(profile.activity),
      })).filter((profile) => profile.platform || profile.url),
      listingSignals: (item.listingSignals ?? []).map(clean).filter(Boolean),
      website: clean(item.website),
      whyApproach: clean(item.whyApproach),
    }))
    .filter((item) => item.businessName);
  return { clients, folderNote: typeof parsed.folderNote === "string" ? parsed.folderNote.trim() : "" };
}
