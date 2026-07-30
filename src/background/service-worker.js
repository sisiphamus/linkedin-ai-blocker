import { DEFAULT_SETTINGS, normalizeSettings } from "../lib/settings.js";

const STATS_KEY = "stats";
const LINKEDIN_RE = /^https:\/\/([a-z0-9-]+\.)?linkedin\.com\//i;

async function getStats() {
  const data = await chrome.storage.local.get(STATS_KEY);
  return (
    data[STATS_KEY] || {
      blocked: 0,
      scanned: 0,
      revealed: 0,
      lastBlockedAt: null,
    }
  );
}

async function bumpStat(field, n = 1) {
  const stats = await getStats();
  stats[field] = (stats[field] || 0) + n;
  if (field === "blocked") stats.lastBlockedAt = Date.now();
  await chrome.storage.local.set({ [STATS_KEY]: stats });
  return stats;
}

/**
 * Programmatic inject as a backup to declarative content_scripts.
 * (Some Chromium launch modes are flaky about auto-injection.)
 */
async function injectIntoTab(tabId) {
  try {
    await chrome.scripting.insertCSS({
      target: { tabId },
      files: ["src/content/styles.css"],
    });
  } catch {
    /* may already be inserted */
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["src/content/content.bundle.js"],
    });
  } catch (err) {
    console.warn("[CR Blocker] inject failed", tabId, err?.message || err);
  }
}

async function injectAllLinkedInTabs() {
  const tabs = await chrome.tabs.query({
    url: ["*://www.linkedin.com/*", "*://linkedin.com/*"],
  });
  for (const tab of tabs) {
    if (tab.id != null) await injectIntoTab(tab.id);
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.sync.get("settings");
  if (!existing.settings) {
    await chrome.storage.sync.set({ settings: DEFAULT_SETTINGS });
  } else {
    await chrome.storage.sync.set({
      settings: normalizeSettings(existing.settings),
    });
  }
  const stats = await getStats();
  await chrome.storage.local.set({ [STATS_KEY]: stats });
  await injectAllLinkedInTabs();
});

chrome.runtime.onStartup?.addListener?.(() => {
  injectAllLinkedInTabs();
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete") return;
  const url = tab.url || changeInfo.url || "";
  if (!LINKEDIN_RE.test(url)) return;
  injectIntoTab(tabId);
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (tab.url && LINKEDIN_RE.test(tab.url)) await injectIntoTab(tabId);
  } catch {
    /* ignore */
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    if (!msg || typeof msg !== "object") {
      sendResponse({ ok: false });
      return;
    }
    if (msg.type === "stats:get") {
      sendResponse({ ok: true, stats: await getStats() });
      return;
    }
    if (msg.type === "stats:bump") {
      const stats = await bumpStat(msg.field || "blocked", msg.n || 1);
      sendResponse({ ok: true, stats });
      return;
    }
    if (msg.type === "stats:reset") {
      const stats = { blocked: 0, scanned: 0, revealed: 0, lastBlockedAt: null };
      await chrome.storage.local.set({ [STATS_KEY]: stats });
      sendResponse({ ok: true, stats });
      return;
    }
    if (msg.type === "inject:now") {
      await injectAllLinkedInTabs();
      sendResponse({ ok: true });
      return;
    }
    sendResponse({ ok: false, error: "unknown" });
  })();
  return true;
});

// Kick inject shortly after SW boots (covers --load-extension restarts)
setTimeout(() => {
  injectAllLinkedInTabs().catch(() => {});
}, 500);
