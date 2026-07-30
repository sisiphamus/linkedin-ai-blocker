import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "linkedin-cr-blocker.zip");

const files = [
  "manifest.json",
  "README.md",
  "icons/icon16.png",
  "icons/icon48.png",
  "icons/icon128.png",
  "src/background/service-worker.js",
  "src/content/content.js",
  "src/content/styles.css",
  "src/lib/detect.js",
  "src/lib/settings.js",
  "src/popup/popup.html",
  "src/popup/popup.css",
  "src/popup/popup.js",
];

for (const f of files) {
  if (!fs.existsSync(path.join(root, f))) {
    console.error("missing", f);
    process.exit(1);
  }
}

if (fs.existsSync(out)) fs.unlinkSync(out);
execSync(`cd "${root}" && zip -r "${out}" ${files.join(" ")}`, {
  stdio: "inherit",
});
console.log("Wrote", out);
