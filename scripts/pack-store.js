import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "store", "dist");
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "manifest.json"), "utf8"),
);
const version = manifest.version || "0.0.0";
const outZip = path.join(outDir, `linkedin-cr-blocker-store-v${version}.zip`);
const outLatest = path.join(outDir, "linkedin-cr-blocker-store.zip");

/** Files/folders included in the Web Store package only */
const include = [
  "manifest.json",
  "icons/icon16.png",
  "icons/icon48.png",
  "icons/icon128.png",
  "src/background/service-worker.js",
  "src/content/content.bundle.js",
  "src/content/styles.css",
  "src/lib/detect.js",
  "src/lib/settings.js",
  "src/popup/popup.html",
  "src/popup/popup.css",
  "src/popup/popup.js",
  "src/popup/icon.png",
];

fs.mkdirSync(outDir, { recursive: true });

for (const f of include) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) {
    console.error("Missing required file:", f);
    process.exit(1);
  }
}

// Rebuild classic content bundle before packing
execSync("node scripts/rebuild-bundle.js", { cwd: root, stdio: "inherit" });

const staging = path.join(outDir, "_staging");
fs.rmSync(staging, { recursive: true, force: true });
for (const f of include) {
  const dest = path.join(staging, f);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(root, f), dest);
}

if (fs.existsSync(outZip)) fs.unlinkSync(outZip);
if (fs.existsSync(outLatest)) fs.unlinkSync(outLatest);

execSync(`cd "${staging}" && zip -r "${outZip}" .`, { stdio: "inherit" });
fs.copyFileSync(outZip, outLatest);
fs.rmSync(staging, { recursive: true, force: true });

const size = fs.statSync(outZip).size;
console.log("Store package:", outZip);
console.log("Also:", outLatest);
console.log("Size:", size, "bytes");
console.log("Upload this zip in the Chrome Web Store developer console.");
