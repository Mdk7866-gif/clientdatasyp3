import "server-only";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not configured.`);
  return value;
}

export const env = {
  mongodbUri: () => required("MONGODB_URI"),
  websitePassword: () => required("WEBSITE_PASSWORD"),
  openAiKey: () => required("OPENAI_PAID_API_KEY"),
};
