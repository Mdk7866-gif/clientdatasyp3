import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["pdfkit"],
  outputFileTracingIncludes: {
    "/api/folders/*/report": [
      "./node_modules/@expo-google-fonts/noto-sans-devanagari/400Regular/*.ttf",
      "./node_modules/@expo-google-fonts/noto-sans-devanagari/700Bold/*.ttf",
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
