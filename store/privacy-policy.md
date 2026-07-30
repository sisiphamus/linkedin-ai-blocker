# Privacy Policy — LinkedIn CR Blocker

**Last updated:** 2026-07-30

LinkedIn CR Blocker (“the Extension”) is a free browser extension that blurs or hides LinkedIn images when LinkedIn shows Content Credentials (CR / C2PA) marks indicating AI generation or editing.

## What data we collect

**None.**

The Extension does not:

- Collect personal information
- Upload images, posts, or browsing data to any server
- Use analytics, advertising, or tracking SDKs
- Sell or share user data with third parties
- Require an account

## What runs on your device

All detection and filtering runs **locally in your browser**.

The Extension may:

- Read LinkedIn page content only to find Content Credentials controls and associated media
- Store your settings (enabled/disabled, block mode, action style) and local usage stats in `chrome.storage` on your device
- Inject scripts/styles on LinkedIn pages to apply blur/hide UI

## Permissions (why they exist)

| Permission | Why |
|------------|-----|
| Access to `linkedin.com` | Only place the Extension runs; finds CR marks and applies filters |
| `storage` | Save your settings and local stats |
| `scripting` | Apply the content script/styles on LinkedIn tabs reliably |
| `tabs` | Detect when a LinkedIn tab finishes loading so filtering can start |

## Third-party services

The Extension does not call third-party APIs for detection.

LinkedIn is a third-party site you already use; the Extension does not send data to LinkedIn beyond normal browsing.

## Children

The Extension is not directed at children under 13.

## Changes

If this policy changes, the “Last updated” date will change. Continued use after changes means you accept the updated policy.

## Contact

For privacy questions about this Extension, contact the publisher listed on the Chrome Web Store listing page.
