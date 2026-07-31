# Chrome Web Store listing copy

## Name (max ~45 chars)

LinkedIn AI Blocker

## Short description (max 132 chars)

Hide LinkedIn images marked with Content Credentials (CR) as AI-generated. Free, local, no uploads.

## Detailed description

LinkedIn AI Blocker helps you cut through AI-generated sludge on LinkedIn by acting on LinkedIn’s own Content Credentials (CR / C2PA) marks.

What it does:
• Finds Content Credentials (CR) badges on LinkedIn images and video
• Reads whether credentials indicate AI generation or edit (when available)
• Blurs, hides, or badges that media so your feed stays cleaner
• Optional: collapse the whole post, or block any CR mark (not only AI)
• Click “Show once” to reveal a blocked image

What it does not do:
• It does not claim to detect every AI image
• LinkedIn only shows CR when credentials are present on the upload
• No paid AI-detection API, no image uploads, nothing leaves your browser

Privacy:
• 100% local
• No accounts, no analytics, no servers

How to use:
1. Install the extension
2. Open LinkedIn
3. Scroll your feed — AI-credentialed media is filtered automatically
4. Open the toolbar popup to change mode (AI only vs any CR), action (blur/hide/badge), and other options

Honest note: if LinkedIn does not show a CR mark, this extension cannot invent one. It automates action on the provenance signals LinkedIn already surfaces.

## Category

Productivity (or Social & Communication)

## Language

English

## Single purpose statement (store form)

Filter LinkedIn feed media that carries Content Credentials marks for AI-generated or AI-edited content.

## Permission justifications (store form)

- **Host permission (linkedin.com):** Required to find Content Credentials UI and apply blur/hide on LinkedIn pages only.
- **storage:** Saves user settings and local stats on-device.
- **scripting:** Injects the content script and styles into LinkedIn tabs.
- **tabs:** Detects completed navigation to LinkedIn so filtering starts without a manual refresh.

## Data usage disclosure (store privacy practices)

- No user data collected
- No data sold
- No data used for ads
- No remote code
- Data encrypted in transit: N/A (no network collection)
- Local storage only for settings

## Source

https://github.com/sisiphamus/linkedin-ai-blocker
