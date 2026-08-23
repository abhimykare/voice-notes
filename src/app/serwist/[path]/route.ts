import { createSerwistRoute } from "@serwist/turbopack";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

function listFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = join(directory, entry.name);

    return entry.isDirectory() ? listFiles(entryPath) : [entryPath];
  });
}

const sourceDirectory = join(process.cwd(), "src");
const revisionHash = createHash("sha256");

for (const filePath of listFiles(sourceDirectory).sort()) {
  revisionHash.update(relative(sourceDirectory, filePath));
  revisionHash.update(readFileSync(filePath));
}

const revision = revisionHash.digest("hex");

export const {
  dynamic,
  dynamicParams,
  revalidate,
  generateStaticParams,
  GET,
} = createSerwistRoute({
  additionalPrecacheEntries: [
    { url: "/", revision },
    { url: "/demo", revision },
    { url: "/offline-memories", revision },
    { url: "/~offline", revision },
  ],
  // ==> precache only the built app shell; files dropped into public/ are served normally and runtime-cached on use
  // ==> editorial images are requested through the image optimizer, so their raw originals are deliberately excluded
  globPatterns: [
    ".next/static/**/*.{js,css,ico,png,svg,webp,avif,json,webmanifest}",
  ],
  esbuildOptions: {
    sourcemap: process.env.NODE_ENV !== "production",
  },
  swSrc: "src/app/sw.ts",
  useNativeEsbuild: true,
});
