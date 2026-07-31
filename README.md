# LinkedIn AI Blocker

<p align="center">
  <a href="https://github.com/sisiphamus/linkedin-ai-blocker/stargazers"><img src="https://img.shields.io/github/stars/sisiphamus/linkedin-ai-blocker?style=social" alt="GitHub stars"></a>
  <a href="https://github.com/sisiphamus/linkedin-ai-blocker/issues"><img src="https://img.shields.io/github/issues/sisiphamus/linkedin-ai-blocker" alt="Issues"></a>
</p>


**Repo:** https://github.com/sisiphamus/linkedin-ai-blocker

Free browser extension that **hides or blurs LinkedIn images** when LinkedIn itself shows **Content Credentials (CR / C2PA)** marks for AI-generated or AI-edited media.

No uploads. No paid APIs. Runs entirely in your browser.

## What it does

LinkedIn automatically labels some images and videos with a **CR** (Content Credentials) control when the file carries [C2PA](https://c2pa.org/) provenance. Clicking that control can show whether **AI was used to generate or edit** the media.

This extension:

1. Finds those CR controls in the feed
2. Reads accessible text (and optionally opens the CR panel once to read the AI assertion)
3. **Blurs, hides, or badges** the associated image
4. Optionally collapses the whole post

## What it does *not* do

LinkedIn’s own help docs say it is **not yet possible to identify and label all AI-generated content**. CR only appears when credentials are present on the upload.

So this extension:

- Does **not** detect unlabeled Midjourney/Flux/etc. images with no C2PA
- Does **not** replace a vision model “AI or not” classifier
- **Does** automate action on the marks LinkedIn already surfaces

## Install (Chrome / Chromium / Edge / Brave)

### Unpacked (dev)

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked**
4. Select this folder: `linkedin-cr-blocker` (the one that contains `manifest.json`)
5. Open [linkedin.com](https://www.linkedin.com) and scroll the feed

### Chrome Web Store (public)

Store package + listing copy live under `store/`.

```bash
npm run pack:store
# → store/dist/linkedin-cr-blocker-store.zip
```

Publish steps: **`store/PUBLISH.md`**. Listing text: **`store/listing.md`**. Privacy policy: **`store/privacy-policy.html`**.

Firefox: load as a temporary add-on from `about:debugging` (MV3 support varies by version).

## Settings (toolbar popup)

| Setting | Default | Meaning |
|--------|---------|---------|
| On/Off | On | Master toggle |
| What to block | **AI only** | Only when CR text/panel indicates AI |
| What to block → Any CR | off | Block every image that has a CR mark (camera + AI) |
| Action | Blur + overlay | Or hide / badge only |
| Block unconfirmed CR | off | In AI-only mode, also block if CR exists but AI isn’t confirmed |
| Open CR panels | on | Briefly open the panel to read AI assertion (recommended) |
| Collapse posts | off | Collapse the whole feed card |

Click **Show once** on an overlay to reveal that image for the session.

## How detection works

```
CR control in DOM
  → collect aria-label / title / text
  → (optional) click open credentials panel, scrape text
  → match AI phrases (AI-generated, DALL·E, Firefly, trained algorithmic media, …)
  → blur / hide associated media
```

Core logic lives in `src/lib/detect.js` and is unit-tested.

## Develop

```bash
cd ~/Coding/linkedin-cr-blocker
npm test
```

Reload the extension on `chrome://extensions` after changes. Hard-refresh LinkedIn.

Debug in the page console:

```js
globalThis.__HUMAN_ONLY_DEBUG = true
await globalThis.__humanOnlyRescan()
```

## Honest limits

- If LinkedIn does not show CR, we cannot block from CR
- CR can mean camera capture, not only AI — default mode is **AI only**
- LinkedIn DOM changes; selectors are heuristic and may need updates
- Panel inspection is best-effort and may miss some A/B UI variants


## Topics

Suggested GitHub topics: `chrome-extension`, `linkedin`, `c2pa`, `content-credentials`, `privacy`, `browser-extension`.

## License

MIT License

## Attribution

Commits use the `sisiphamus` GitHub identity.
