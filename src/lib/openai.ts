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
  },
  required: ["clients"],
} as const;

function clean(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

export async function extractClients(markdown: string, existingNames: string[]): Promise<NewClient[]> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.openAiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-6-luna",
      temperature: 0,
      messages: [
        {
          role: "system",
          content: `Extract every distinct business prospect from the supplied Markdown. The source may be scattered. Return only facts present in the source; use an empty string or empty array when a field is absent. Never invent URLs, phone numbers, emails, followers, ratings, or business details. Preserve useful source wording in details, listingSignals, and whyApproach. Include every listing and social profile that has evidence. Existing business names already saved in this folder are: ${existingNames.join(" | ") || "(none)"}. Omit exact or obvious normalized-name duplicates of those businesses.`,
        },
        { role: "user", content: markdown },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "client_extraction", strict: true, schema },
      },
    }),
    signal: AbortSignal.timeout(120000),
  });

  const payload = await response.json() as {
    error?: { message?: string };
    choices?: Array<{ message?: { content?: string } }>;
  };
  if (!response.ok) throw new Error(payload.error?.message || "OpenAI extraction failed.");
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error("OpenAI returned no extraction.");
  const parsed = JSON.parse(content) as { clients?: NewClient[] };
  return (parsed.clients ?? [])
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
}
