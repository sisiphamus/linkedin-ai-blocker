/** @typedef {'ai-only' | 'all-cr'} BlockMode */
/** @typedef {'blur' | 'hide' | 'badge'} ActionMode */

/**
 * @typedef {object} Settings
 * @property {boolean} enabled
 * @property {BlockMode} mode
 * @property {ActionMode} action
 * @property {boolean} blockUnknownCr
 * @property {boolean} collapsePosts
 * @property {boolean} inspectPanels
 */

/** @type {Settings} */
export const DEFAULT_SETTINGS = {
  enabled: true,
  mode: "ai-only",
  action: "blur",
  blockUnknownCr: false,
  collapsePosts: false,
  inspectPanels: true,
};

/**
 * @param {Partial<Settings> | null | undefined} raw
 * @returns {Settings}
 */
export function normalizeSettings(raw) {
  const s = { ...DEFAULT_SETTINGS, ...(raw || {}) };
  s.enabled = Boolean(s.enabled);
  s.mode = s.mode === "all-cr" ? "all-cr" : "ai-only";
  s.action = ["blur", "hide", "badge"].includes(s.action) ? s.action : "blur";
  s.blockUnknownCr = Boolean(s.blockUnknownCr);
  s.collapsePosts = Boolean(s.collapsePosts);
  s.inspectPanels = s.inspectPanels !== false;
  return s;
}

/**
 * Load settings from chrome.storage.sync (falls back to local).
 * @returns {Promise<Settings>}
 */
export async function loadSettings() {
  const area = chrome.storage?.sync || chrome.storage?.local;
  if (!area) return { ...DEFAULT_SETTINGS };
  const data = await area.get("settings");
  return normalizeSettings(data.settings);
}

/**
 * @param {Partial<Settings>} patch
 * @returns {Promise<Settings>}
 */
export async function saveSettings(patch) {
  const current = await loadSettings();
  const next = normalizeSettings({ ...current, ...patch });
  const area = chrome.storage?.sync || chrome.storage?.local;
  if (area) await area.set({ settings: next });
  return next;
}
