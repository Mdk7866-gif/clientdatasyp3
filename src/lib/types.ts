export const STATUSES = ["call", "pending", "thinking", "working", "success", "fail"] as const;
export type ClientStatus = (typeof STATUSES)[number];

export type SocialProfile = {
  platform: string;
  url: string;
  followers: string;
  activity: string;
};

export type Listing = {
  name: string;
  url: string;
  details: string;
};

export type ClientRecord = {
  id: string;
  folderId: string;
  businessName: string;
  normalizedName: string;
  category: string;
  address: string;
  googleMapsUrl: string;
  listings: Listing[];
  phones: string[];
  emails: string[];
  socialProfiles: SocialProfile[];
  listingSignals: string[];
  website: string;
  whyApproach: string;
  clientNote: string;
  myNote: string;
  status: ClientStatus;
  createdAt: string;
  updatedAt: string;
};

export type FolderRecord = {
  id: string;
  name: string;
  note: string;
  createdAt: string;
  updatedAt: string;
};
