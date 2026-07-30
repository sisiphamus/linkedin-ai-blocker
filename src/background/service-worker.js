import { DEFAULT_SETTINGS, normalizeSettings } from "../lib/settings.js";

const STATS_KEY = "stats";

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
    sendResponse({ ok: false, error: "unknown" });
  })();
  return true;
});
