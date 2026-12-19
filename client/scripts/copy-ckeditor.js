import { cpSync, mkdirSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const editorEntry = require.resolve("ckeditor4");
const editorSource = path.dirname(editorEntry);
const publicDirectory = fileURLToPath(new URL("../public/", import.meta.url));
const editorTarget = path.join(publicDirectory, "vendor", "ckeditor4");
const editorFiles = [
  "LICENSE.md",
  "ckeditor.js",
  "config.js",
  "contents.css",
  "styles.js",
];
const editorDirectories = [
  "adapters",
  "assets",
  "lang",
  "plugins",
  "skins",
  "vendor",
];

mkdirSync(path.dirname(editorTarget), { recursive: true });
mkdirSync(editorTarget, { recursive: true });
for (const name of editorFiles) {
  cpSync(path.join(editorSource, name), path.join(editorTarget, name), {
    force: true,
  });
}
for (const name of editorDirectories) {
  cpSync(path.join(editorSource, name), path.join(editorTarget, name), {
    recursive: true,
    force: true,
  });
}
