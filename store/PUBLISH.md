# Publish to the Chrome Web Store

You (the developer account owner) must click Submit. This package is prepared so that step is mechanical.

## Before you start

1. **Chrome Web Store developer account**  
   https://chrome.google.com/webstore/devconsole  
   One-time registration fee (Google charges this; currently a small one-time fee).

2. **Store zip** (already built by `npm run pack:store`):  
   `store/dist/linkedin-cr-blocker-store.zip`

3. **Privacy policy URL** (required for this permission set)  
   Host `store/privacy-policy.md` somewhere public, for example:
   - GitHub repo → enable GitHub Pages, or
   - Paste into a public Notion/Google Doc and use a share link  
   Example if you push this repo public:  
   `https://raw.githubusercontent.com/<you>/linkedin-cr-blocker/main/store/privacy-policy.md`  
   (HTML page is nicer for reviewers; optional `privacy-policy.html` included.)

4. **Screenshots** (at least 1; recommend 2–3)  
   Size: **1280×800** or **640×400** PNG/JPEG.  
   Capture while extension is on:
   - LinkedIn feed with a blurred AI/CR image + overlay
   - Popup settings panel  
   Put files in `store/screenshots/` (create if empty).

5. **Small promo tile** (optional but good): 440×280  
   Large tile optional: 920×680 / 1400×560

## Submit flow (about 15 minutes)

1. Open https://chrome.google.com/webstore/devconsole  
2. **New item** → upload `store/dist/linkedin-cr-blocker-store.zip`  
3. Fill listing from `store/listing.md` (name, short + detailed description)  
4. Upload icon (use `icons/icon128.png`) and screenshots  
5. **Privacy practices**
   - Does not collect user data (or only local settings)
   - Link privacy policy URL
6. **Single purpose** → paste from listing.md  
7. Justify host permissions (LinkedIn only)  
8. **Distribution**: Public (or Unlisted if you only want a link)  
9. **Submit for review**

## Review expectations

- First review often **a few days** (sometimes longer)  
- Common pushback: permission wording, missing privacy policy URL, unclear single purpose  
- Reply in the console with the justifications in `listing.md`

## After approval

- Share the Web Store URL  
- Users install with one click  
- For updates: bump `version` in `manifest.json`, `npm run pack:store`, upload new zip

## What this repo will not do for you

- Pay the developer fee  
- Log into your Google account  
- Click Submit without your credentials  

Those have to be you (or someone with account access).
