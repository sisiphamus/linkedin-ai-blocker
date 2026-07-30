/**
 * LinkedIn CR Blocker — content script
 * Finds Content Credentials (CR / C2PA) marks and blurs/hides AI media.
 */

import {
  collectAccessibleText,
  findAssociatedMedia,
  findMediaContainer,
  isContentCredentialsControl,
  labelLooksLikeContentCredentials,
  mediaCacheKey,
  shouldBlock,
  textLooksLikeAiAssertion,
  verdictFromCredentialText,
} from "../lib/detect.js";
import { loadSettings, normalizeSettings } from "../lib/settings.js";

/** @type {import('../lib/settings.js').Settings} */
let settings = normalizeSettings(null);

/** @type {Map<string, { verdict: string, blocked: boolean, reason: string }>} */
const cache = new Map();

/** @type {WeakSet<Element>} */
const seenControls = new WeakSet();

/** @type {WeakSet<Element>} */
const blockedEls = new WeakSet();

let observer = null;
let scanTimer = null;
let panelInspectBusy = false;
let panelInspectsThisMinute = 0;
let panelInspectWindowStart = Date.now();
const MAX_PANEL_INSPECTS_PER_MINUTE = 12;

const ATTR_MARK = "data-human-only";
const ATTR_VERDICT = "data-human-only-verdict";

function log(...args) {
  // Quiet by default; flip for debugging
  if (globalThis.__HUMAN_ONLY_DEBUG) console.debug("[CR Blocker]", ...args);
}

async function refreshSettings() {
  settings = await loadSettings();
}

function bump(field, n = 1) {
  try {
    chrome.runtime.sendMessage({ type: "stats:bump", field, n }).catch(() => {});
  } catch {
    /* extension context invalidated */
  }
}

/**
 * Broad query for likely CR controls on LinkedIn.
 * @returns {Element[]}
 */
function queryCrCandidates(root = document) {
  const out = new Set();

  const selectors = [
    '[aria-label*="Content Credentials" i]',
    '[aria-label*="content credentials" i]',
    '[aria-label*="C2PA" i]',
    '[title*="Content Credentials" i]',
    '[title*="content credentials" i]',
    '[data-test-id*="content-credential" i]',
    '[data-testid*="content-credential" i]',
    '[data-control-name*="content_credential" i]',
    '[data-control-name*="contentCredential" i]',
    'button[aria-label*="Credential" i]',
    'button[aria-label*="credential" i]',
  ];

  for (const sel of selectors) {
    try {
      root.querySelectorAll(sel).forEach((el) => out.add(el));
    } catch {
      /* invalid selector variant */
    }
  }

  // Text "CR" chips near media (expensive but necessary; scoped)
  const mediaRoots = root.querySelectorAll(
    "article, [role='article'], .feed-shared-update-v2, .update-components-image, .ivm-view-attr__img-wrapper, .feed-shared-linkedin-video",
  );
  const roots = mediaRoots.length ? mediaRoots : [root.body || root];
  for (const scope of roots) {
    if (!scope?.querySelectorAll) continue;
    scope.querySelectorAll("button, [role='button'], a, span, div").forEach((el) => {
      if (isContentCredentialsControl(el)) out.add(el);
    });
  }

  return [...out];
}

/**
 * Open CR popover briefly and scrape text (best-effort).
 * @param {HTMLElement} control
 * @returns {Promise<string>}
 */
async function inspectCredentialsPanel(control) {
  if (!settings.inspectPanels || panelInspectBusy) {
    return collectAccessibleText(control);
  }

  const before = collectAccessibleText(control);
  if (textLooksLikeAiAssertion(before) || before.length > 80) return before;

  const now = Date.now();
  if (now - panelInspectWindowStart > 60_000) {
    panelInspectWindowStart = now;
    panelInspectsThisMinute = 0;
  }
  if (panelInspectsThisMinute >= MAX_PANEL_INSPECTS_PER_MINUTE) {
    return before;
  }

  panelInspectBusy = true;
  panelInspectsThisMinute += 1;
  try {
    const isOpen =
      control.getAttribute("aria-expanded") === "true" ||
      control.getAttribute("aria-pressed") === "true";

    if (!isOpen) {
      // Synthetic open — do not steal focus permanently
      control.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, view: window }),
      );
      await sleep(220);
    }

    // Scan open dialogs / popovers near control
    const panels = [
      ...document.querySelectorAll(
        '[role="dialog"], [role="menu"], [role="tooltip"], .artdeco-hoverable-content, .artdeco-modal, [data-test-modal-id], .content-credentials, [class*="content-credential" i]',
      ),
    ];

    let panelText = "";
    for (const p of panels) {
      const t = (p.textContent || "").trim();
      if (!t) continue;
      if (
        /content credentials|c2pa|generated|ai |camera|issued|created/i.test(t)
      ) {
        panelText += `\n${t.slice(0, 2500)}`;
      }
    }

    // Also check aria-controls target
    panelText += `\n${collectAccessibleText(control)}`;

    // Close if we opened it
    if (!isOpen) {
      control.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, view: window }),
      );
      // Escape as backup
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    }

    return (before + "\n" + panelText).trim();
  } catch (err) {
    log("inspect failed", err);
    return before;
  } finally {
    panelInspectBusy = false;
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * @param {Element} media
 * @param {Element} container
 * @param {{ verdict: string, reason: string }} info
 */
function applyBlock(media, container, info) {
  const host =
    media.closest?.(
      "figure, .update-components-image, .ivm-image-view-model, .feed-shared-update-v2__content, .update-components-linkedin-video, .media-player",
    ) ||
    media.parentElement ||
    container;

  if (!host || blockedEls.has(host)) {
    // Still refresh action class if settings changed
  }

  blockedEls.add(host);
  media.classList.add("human-only-target");
  host.classList.add("human-only-blocked");
  host.classList.remove(
    "human-only-action-blur",
    "human-only-action-hide",
    "human-only-action-badge",
  );
  host.classList.add(`human-only-action-${settings.action}`);
  host.setAttribute(ATTR_MARK, "blocked");
  host.setAttribute(ATTR_VERDICT, info.verdict);

  let overlay = host.querySelector(":scope > .human-only-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "human-only-overlay";
    overlay.setAttribute("data-human-only-ignore", "1");
    overlay.innerHTML = `
      <strong>Likely AI image</strong>
      <span class="human-only-reason"></span>
      <button type="button" class="human-only-reveal">Show once</button>
    `;
    const style = getComputedStyle(host);
    if (style.position === "static") {
      host.style.position = "relative";
    }
    host.appendChild(overlay);
    overlay.querySelector(".human-only-reveal")?.addEventListener(
      "click",
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        host.classList.add("human-only-revealed");
        host.classList.remove("human-only-collapsed");
        bump("revealed");
      },
      { once: false },
    );
  }

  const reasonEl = overlay.querySelector(".human-only-reason");
  if (reasonEl) {
    reasonEl.textContent =
      info.reason ||
      (info.verdict === "ai"
        ? "LinkedIn Content Credentials indicate AI generation or edit"
        : info.verdict === "credentials"
          ? "Blocked: has Content Credentials (all-CR mode)"
          : "Content Credentials present; AI not confirmed");
  }

  if (settings.collapsePosts) {
    const post =
      host.closest("article, [role='article'], .feed-shared-update-v2") ||
      container.closest?.("article, [role='article'], .feed-shared-update-v2");
    if (post) post.classList.add("human-only-collapsed");
  }

  if (!host.dataset.humanOnlyCounted) {
    host.dataset.humanOnlyCounted = "1";
    bump("blocked");
  }
}

function clearBlocks() {
  document.querySelectorAll(".human-only-blocked").forEach((el) => {
    el.classList.remove(
      "human-only-blocked",
      "human-only-action-blur",
      "human-only-action-hide",
      "human-only-action-badge",
      "human-only-revealed",
      "human-only-collapsed",
    );
    el.removeAttribute(ATTR_MARK);
    el.removeAttribute(ATTR_VERDICT);
    el.querySelectorAll(".human-only-overlay").forEach((o) => o.remove());
    el.querySelectorAll(".human-only-target").forEach((t) =>
      t.classList.remove("human-only-target"),
    );
  });
  document
    .querySelectorAll(".human-only-collapsed")
    .forEach((el) => el.classList.remove("human-only-collapsed"));
}

/**
 * @param {Element} control
 */
async function processControl(control) {
  if (!settings.enabled) return;
  if (!control || seenControls.has(control)) {
    // Re-process if settings may change verdict; use data mark on media instead
  }

  const media =
    findAssociatedMedia(control, document) ||
    control.parentElement?.querySelector?.("img, video");
  if (!media) return;

  const key =
    mediaCacheKey({
      src: media.currentSrc || media.src || media.getAttribute?.("src") || "",
      srcset: media.getAttribute?.("srcset") || "",
      id: media.id || "",
    }) || `el:${weakId(control)}`;

  if (cache.has(key) && cache.get(key).blocked) {
    const cached = cache.get(key);
    const container = findMediaContainer(control) || media.parentElement;
    applyBlock(media, container, cached);
    return;
  }

  seenControls.add(control);
  bump("scanned");

  let text = collectAccessibleText(control);

  // Sibling / parent labels
  const near = control.closest("button, a, [role='button']") || control;
  text += "\n" + collectAccessibleText(near);

  let verdict = verdictFromCredentialText(text, { mode: settings.mode });

  // In ai-only mode, if we only know "CR exists" (unknown), optionally inspect panel
  if (
    settings.mode === "ai-only" &&
    verdict === "unknown" &&
    settings.inspectPanels &&
    isContentCredentialsControl(control)
  ) {
    const rich = await inspectCredentialsPanel(control);
    text = rich;
    verdict = verdictFromCredentialText(rich, { mode: settings.mode });
  }

  // all-cr: presence of CR control is enough
  if (settings.mode === "all-cr" && isContentCredentialsControl(control)) {
    verdict = "credentials";
  }

  // If label is clearly CR but still unknown in ai-only:
  // treat as credentials-present unknown
  const block = shouldBlock(verdict, settings);
  const reason =
    verdict === "ai"
      ? summarizeAiReason(text)
      : verdict === "credentials"
        ? "Content Credentials mark present"
        : "Credentials present; AI not confirmed in text";

  const result = { verdict, blocked: block, reason };
  cache.set(key, result);

  if (block) {
    const container = findMediaContainer(control) || media.parentElement;
    applyBlock(media, container, result);
  }
}

function summarizeAiReason(text) {
  const line = (text || "")
    .split(/\n/)
    .map((s) => s.trim())
    .find((s) => textLooksLikeAiAssertion(s));
  if (line && line.length < 140) return line;
  return "LinkedIn Content Credentials indicate AI generation or edit";
}

let _wid = 0;
/** @type {WeakMap<Element, string>} */
const ids = new WeakMap();
function weakId(el) {
  if (!ids.has(el)) ids.set(el, String(++_wid));
  return ids.get(el);
}

/**
 * Also scan open credential dialogs that mention AI and walk back to feed images.
 */
function processOpenPanels() {
  const panels = document.querySelectorAll(
    '[role="dialog"], .artdeco-modal, .artdeco-hoverable-content--visible',
  );
  for (const panel of panels) {
    const t = panel.textContent || "";
    if (!/content credentials|c2pa/i.test(t)) continue;
    if (!textLooksLikeAiAssertion(t) && settings.mode === "ai-only") continue;
    // Find feed media behind / related — best effort: block images in the same article if dialog was opened from feed
    const active = document.activeElement;
    const from = active?.closest?.("article, [role='article'], .feed-shared-update-v2");
    if (!from) continue;
    from.querySelectorAll("img, video").forEach((media) => {
      if ((media.clientWidth || 0) < 48) return;
      const verdict =
        settings.mode === "all-cr"
          ? "credentials"
          : textLooksLikeAiAssertion(t)
            ? "ai"
            : "unknown";
      if (!shouldBlock(verdict, settings)) return;
      applyBlock(media, from, {
        verdict,
        reason: "From open Content Credentials panel",
      });
    });
  }
}

async function scan(root = document) {
  if (!settings.enabled) return;
  if (!location.hostname.includes("linkedin.com")) return;

  const controls = queryCrCandidates(root);
  // Limit concurrent panel inspections
  for (const el of controls) {
    try {
      // eslint-disable-next-line no-await-in-loop
      await processControl(el);
    } catch (err) {
      log("processControl error", err);
    }
  }
  processOpenPanels();
}

function scheduleScan(root) {
  if (scanTimer) clearTimeout(scanTimer);
  scanTimer = setTimeout(() => {
    scan(root || document).catch((e) => log(e));
  }, 250);
}

function startObserver() {
  if (observer) observer.disconnect();
  observer = new MutationObserver((mutations) => {
    if (!settings.enabled) return;
    let relevant = false;
    for (const m of mutations) {
      if (m.addedNodes && m.addedNodes.length) {
        relevant = true;
        break;
      }
      if (m.type === "attributes") {
        const name = m.attributeName || "";
        if (/aria-label|title|class|src/.test(name)) {
          relevant = true;
          break;
        }
      }
    }
    if (relevant) scheduleScan(document);
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-label", "title", "class", "src", "srcset"],
  });
}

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

async function init() {
  await refreshSettings();
  if (!settings.enabled) {
    startObserver();
    return;
  }
  startObserver();
  scheduleScan(document);
  // LinkedIn SPA route changes
  let last = location.href;
  setInterval(() => {
    if (location.href !== last) {
      last = location.href;
      cache.clear();
      scheduleScan(document);
    }
  }, 1200);
}

// Guard re-injection (scripting.executeScript may run more than once)
if (!globalThis.__HUMAN_ONLY_BOOTED) {
  globalThis.__HUMAN_ONLY_BOOTED = true;
  // Visible to page/CDP so we can verify injection (isolated world otherwise hides globals)
  try {
    document.documentElement.setAttribute("data-human-only", "active");
    document.documentElement.dataset.humanOnlyExt = "linkedin-cr-blocker";
  } catch {
    /* ignore */
  }
  init().catch((e) => console.warn("[CR Blocker] init failed", e));

  // Debug helpers (isolated world only)
  globalThis.__humanOnlyRescan = () => scan(document);
  globalThis.__humanOnlySettings = () => settings;
}
