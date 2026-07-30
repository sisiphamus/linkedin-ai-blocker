import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function stripExports(src) {
  return src
    .replace(/^export\s+(async\s+)?function\s+/gm, "$1function ")
    .replace(/^export\s+(const|let|var)\s+/gm, "$1 ")
    .replace(/^export\s+\{[^}]+\}\s*;?\s*$/gm, "");
}

function stripImports(src) {
  return src.replace(/import\s+[\s\S]*?from\s+['"][^'"]+['"]\s*;?/g, "");
}

const detect = fs.readFileSync(path.join(root, "src/lib/detect.js"), "utf8");
const settings = fs.readFileSync(path.join(root, "src/lib/settings.js"), "utf8");
let content = fs.readFileSync(path.join(root, "src/content/content.js"), "utf8");
content = stripImports(content).replace(
  /\/\*\*\s*@type\{import\([^)]+\)[^}]*\}\s*\*\//g,
  "",
);
content = content.replace(
  `chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "sync" && area !== "local") return;
  if (changes.settings) {
    settings = normalizeSettings(changes.settings.newValue);
    cache.clear();
    if (!settings.enabled) {
      clearBlocks();
    } else {
      clearBlocks();
      scheduleScan(document);
    }
  }
});`,
  `if (globalThis.chrome && chrome.storage && chrome.storage.onChanged) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync" && area !== "local") return;
    if (changes.settings) {
      settings = normalizeSettings(changes.settings.newValue);
      cache.clear();
      if (!settings.enabled) {
        clearBlocks();
      } else {
        clearBlocks();
        scheduleScan(document);
      }
    }
  });
}`,
);

const out = `(function(){
'use strict';
try {
${stripExports(detect)}
${stripExports(settings)}
${content}
} catch (err) {
  try {
    document.documentElement.setAttribute("data-human-only", "error");
    document.documentElement.setAttribute("data-human-only-error", String(err && (err.stack || err.message || err)));
  } catch (e) {}
  console.error("[CR Blocker] boot error", err);
}
})();
`;

const dest = path.join(root, "src/content/content.bundle.js");
fs.writeFileSync(dest, out);
execSync(`node --check "${dest}"`, { stdio: "inherit" });
console.log("Rebuilt", dest);
