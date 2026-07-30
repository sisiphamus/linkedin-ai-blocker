import { loadSettings, saveSettings } from "../lib/settings.js";

const $ = (id) => document.getElementById(id);

async function loadStats() {
  try {
    const res = await chrome.runtime.sendMessage({ type: "stats:get" });
    if (res?.ok && res.stats) {
      $("blocked").textContent = String(res.stats.blocked || 0);
      $("scanned").textContent = String(res.stats.scanned || 0);
      $("revealed").textContent = String(res.stats.revealed || 0);
    }
  } catch {
    /* ignore */
  }
}

async function init() {
  const s = await loadSettings();
  $("enabled").checked = s.enabled;
  $("mode").value = s.mode;
  $("action").value = s.action;
  $("blockUnknownCr").checked = s.blockUnknownCr;
  $("inspectPanels").checked = s.inspectPanels;
  $("collapsePosts").checked = s.collapsePosts;
  await loadStats();

  const persist = async (patch) => {
    await saveSettings(patch);
  };

  $("enabled").addEventListener("change", (e) =>
    persist({ enabled: e.target.checked }),
  );
  $("mode").addEventListener("change", (e) => persist({ mode: e.target.value }));
  $("action").addEventListener("change", (e) =>
    persist({ action: e.target.value }),
  );
  $("blockUnknownCr").addEventListener("change", (e) =>
    persist({ blockUnknownCr: e.target.checked }),
  );
  $("inspectPanels").addEventListener("change", (e) =>
    persist({ inspectPanels: e.target.checked }),
  );
  $("collapsePosts").addEventListener("change", (e) =>
    persist({ collapsePosts: e.target.checked }),
  );

  $("resetStats").addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type: "stats:reset" });
    await loadStats();
  });
}

init();
