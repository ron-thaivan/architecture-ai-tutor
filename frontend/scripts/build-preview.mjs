// Builds a copy of the site that works from any folder, for sharing a preview of
// the pages. Nothing in src/ changes. There is no backend behind a preview, so
// AI answers and sign-in do not work in it.
//
//   npm run build:preview        writes frontend/dist-preview/
//
// Differences from the normal build:
// - addresses look like index.html#/studio, because a preview host serves one page;
// - images are found relative to the page;
// - the raw U+FFFD character is written as an escape, because some hosts refuse it.
import { readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicFiles = readdirSync(resolve(root, "public"), { withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => entry.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
// "/photo.webp" in quotes, or further along in a srcSet list.
const publicPath = new RegExp(`(["'\`]|, )/(?=(?:${publicFiles.join("|")})\\b)`, "g");

const preview = {
  name: "preview-build",
  enforce: "pre",
  transform(code, id) {
    if (!/\/src\/.*\.tsx?$/.test(id)) return null;
    let next = code.replace(publicPath, "$1./");
    if (id.endsWith("/src/App.tsx")) {
      const before = next;
      next = next.replace("BrowserRouter as Router", "HashRouter as Router");
      if (next === before) throw new Error("App.tsx no longer imports \"BrowserRouter as Router\". Update scripts/build-preview.mjs.");
    }
    return next === code ? null : { code: next, map: null };
  },
  generateBundle(_, bundle) {
    for (const file of Object.values(bundle)) {
      if (file.type === "chunk") file.code = file.code.replaceAll("\uFFFD", "\\uFFFD");
    }
  },
};

await build({
  root,
  base: "./",
  plugins: [preview],
  build: { outDir: "dist-preview", emptyOutDir: true },
});
console.log("\nPreview written to frontend/dist-preview. Publish everything in that folder.");
