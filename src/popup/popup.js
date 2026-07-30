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

function syncPower(on) {
  const app = document.getElementById("app");
  if (app) app.dataset.on = on ? "true" : "false";
}

/** Specular highlight follows pointer — makes glass feel physical */
function bindSpecular() {
  const vessel = document.querySelector(".vessel");
  const specular = document.getElementById("specular");
  if (!vessel || !specular) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  vessel.addEventListener("pointermove", (e) => {
    const r = vessel.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    specular.style.transform = `translate(${x * 28}px, ${y * 22}px)`;
  });

  vessel.addEventListener("pointerleave", () => {
    specular.style.transform = "translate(0, 0)";
  });
}

async function init() {
  const s = await loadSettings();
  $("enabled").checked = s.enabled;
  syncPower(s.enabled);
  $("mode").value = s.mode;
  $("action").value = s.action;
  $("blockUnknownCr").checked = s.blockUnknownCr;
  $("inspectPanels").checked = s.inspectPanels;
  $("collapsePosts").checked = s.collapsePosts;
  await loadStats();
  bindSpecular();

  const persist = async (patch) => {
    await saveSettings(patch);
  };

  $("enabled").addEventListener("change", (e) => {
    syncPower(e.target.checked);
    persist({ enabled: e.target.checked });
  });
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
