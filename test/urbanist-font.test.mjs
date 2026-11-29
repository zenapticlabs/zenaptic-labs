import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const layout = path.join(root, "src/layouts/Layout.astro");
const globalStyles = path.join(root, "src/styles/global.css");
const fontFiles = [
  "urbanist-latin-variable.woff2",
  "ibm-plex-mono-latin-400.woff2",
  "ibm-plex-mono-latin-500.woff2",
  "ibm-plex-mono-latin-600.woff2",
];
const licenseFiles = ["urbanist-OFL.txt", "ibm-plex-mono-OFL.txt"];

test("site layout serves its design fonts locally with licenses", async () => {
  const [layoutSource, styleSource, fonts, licenses] = await Promise.all([
    readFile(layout, "utf8"),
    readFile(globalStyles, "utf8"),
    Promise.all(fontFiles.map((name) => stat(path.join(root, "public/fonts", name)))),
    Promise.all(licenseFiles.map((name) => stat(path.join(root, "public/fonts", name)))),
  ]);

  for (const font of fonts) assert.ok(font.size > 0, "bundled font files must not be empty");
  for (const license of licenses) assert.ok(license.size > 0, "font license files must not be empty");

  assert.match(
    layoutSource,
    /rel="preload"\s+href="\/fonts\/urbanist-latin-variable\.woff2"\s+as="font"/,
  );
  assert.match(
    layoutSource,
    /rel="preload"\s+href="\/fonts\/ibm-plex-mono-latin-500\.woff2"\s+as="font"/,
  );
  assert.doesNotMatch(layoutSource + styleSource, /fonts\.googleapis\.com|fonts\.gstatic\.com/i);
  assert.match(
    styleSource,
    /@font-face\s*\{[^}]*font-family:\s*["']Urbanist["'][^}]*font-style:\s*normal[^}]*font-weight:\s*100\s+900[^}]*font-display:\s*swap[^}]*url\(["']\/fonts\/urbanist-latin-variable\.woff2["']\)/s,
  );
  assert.match(styleSource, /font-family:\s*["']IBM Plex Mono["']/);
});
