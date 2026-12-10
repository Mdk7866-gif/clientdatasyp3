import assert from "node:assert/strict";
import test from "node:test";
import { fillClientDetails } from "../src/lib/import-merge";
import { preserveResearch } from "../src/lib/research-markdown";
import type { NewClient } from "../src/lib/repositories";

function blank(businessName: string): NewClient {
  return { businessName, address: "", category: "", googleMapsUrl: "", website: "", whyApproach: "",
    listings: [], socialProfiles: [], phones: [], emails: [], listingSignals: [] };
}

const maps = "https://www.google.com/maps/search/?api=1&query=Studio%20One%20(Satellite)&query_place_id=Fixture_ID";
const instagram = "https://www.instagram.com/studio_one/";
const linkedin = "https://in.linkedin.com/in/designer-one";
const editorial = "https://example.com/project/(featured)";
const portfolio = "https://example.com/ahmedabad";
const unrelated = "https://unrelated.example.com/";

const markdown = `# Ahmedabad call list

| Rank | Business | Call |
| ---: | --- | --- |
| 1 | Studio One · A | [Call](tel:+919999999999) |

### 1. Studio One · A

**Listing and ranking evidence.** Google Maps 4.9/5 from 15 reviews. [Maps listing](${maps}) · [Supporting source](${editorial}) · [Old number](tel:+918888888888)

**Phone and email.** [+91 99999 99999](tel:+919999999999). team@example.com.

**Address.** Ahmedabad. [Google Maps](${maps})

**Social platforms.** [Studio Instagram](${instagram}) · [Designer One, co-founder][designer]

**Website check.** [Another business](${unrelated}) belongs to a different business. No working official website surfaced.

**Call angle.** Show finished projects.

### 2. Studio Two · C

[Portfolio](${portfolio})

### Deferred

[Check later](https://example.com/deferred)

[designer]: ${linkedin}
`;

test("copies Ahmedabad-style source links exactly, keeps client boundaries and evidence", () => {
  const result = preserveResearch(markdown, [
    { ...blank("Studio One"), website: unrelated, listings: [{ name: "Wrong studio", url: portfolio, details: "" }],
      socialProfiles: [{ platform: "Instagram — studio", url: "", followers: "120", activity: "Active" }] },
    blank("Studio Two"),
  ], "Research date: 10 December.");
  const [first, second] = result.clients;
  assert.equal(first.googleMapsUrl, maps);
  assert.equal(first.website, "");
  assert.equal(first.address, "Ahmedabad.");
  assert.equal(first.whyApproach, "Show finished projects.");
  assert.deepEqual(first.phones, ["+91 99999 99999"]);
  assert.deepEqual(first.emails, ["team@example.com"]);
  assert.deepEqual(first.socialProfiles.map((row) => row.url), [instagram, linkedin]);
  assert.equal(first.socialProfiles[0].followers, "120");
  assert.deepEqual(first.listings.map((row) => row.url).filter(Boolean), [editorial, unrelated]);
  assert.deepEqual(second.listings.map((row) => row.url), [portfolio]);
  assert.ok(first.listingSignals.includes("Source rank: 1 · Priority: A"));
  assert.match(result.folderNote, /https:\/\/example.com\/deferred/);
  assert.doesNotMatch(result.folderNote, /studio_one/);
});

test("keeps unmatched URLs in the note instead of guessing or inventing a card URL", () => {
  const result = preserveResearch(`Studio One was mentioned. [Source](${editorial})`,
    [{ ...blank("Studio One"), website: "https://invented.example/" }], "");
  assert.equal(result.clients[0].website, "");
  assert.deepEqual(result.clients[0].listings, []);
  assert.ok(result.folderNote.includes(`<${editorial}>`));
});

test("re-import fills gaps without replacing contact, status, or notes", () => {
  const saved = { ...blank("Studio One"), address: "Edited address", phones: ["+91 99999 99999"],
    status: "thinking", clientNote: "Follow up next week", myNote: "Private" };
  const [imported] = preserveResearch(markdown, [blank("Studio One")], "").clients;
  const patch = fillClientDetails(saved, imported);
  const updated = { ...saved, ...patch };
  assert.equal(updated.googleMapsUrl, maps);
  assert.equal(updated.address, saved.address);
  assert.deepEqual(updated.phones, saved.phones);
  assert.equal(updated.status, saved.status);
  assert.equal(updated.clientNote, saved.clientNote);
  assert.equal(updated.myNote, saved.myNote);
  assert.deepEqual(fillClientDetails(updated, imported), patch);
});

test("preserves separate URLs for a 30-client batch", () => {
  const batch = Array.from({ length: 30 }, (_, i) => ({ name: `Studio ${i + 1}`, url: `https://example.com/studio/${i + 1}?source=directory&city=Ahmedabad` }));
  const source = batch.map(({ name, url }, i) => `### ${i + 1}. ${name} · B\n\n[Public listing](${url})`).join("\n\n");
  const result = preserveResearch(source, batch.map(({ name }) => blank(name)), "");
  assert.deepEqual(result.clients.map((client) => client.listings[0].url), batch.map(({ url }) => url));
  assert.equal(result.folderNote, "");
});
