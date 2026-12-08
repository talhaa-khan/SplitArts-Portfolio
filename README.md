# Split Arts — Portfolio Vault

A lightweight, zero-build semantic vague-search portfolio archive covering all **39 Split Arts categories** and **580 uniquely categorized assets** (284 videos, 283 designs & art, 13 storyboards).

## Features
- **Semantic Vague Search:** Search by scene, vibe, character, style, color, format (`vertical`, `4k`), or budget (`under $50`).
- **580 Unique Micro-Categories:** Every asset has its own unique category, visual breakdown, direct Google Photos / Drive link, and rate card.
- **Minimalist shadcn/ui Interface:** Zinc Dark & Light modes, animated sliding tabs, collapsible Filters drawer, Dialog Inspector with Quote Calculator & Similar Items, and Client Pitch Shortlist Sheet (`Copy links` / `Copy + rates`).
- **Zero Backend / Zero Cost:** 100% static HTML, CSS, and JavaScript. Video playback streams directly from Google Photos / Google Drive.

## Live Deployment (GitHub Pages)
Live URL (once GitHub Pages is enabled on `main` / `/ (root)`):
- `https://talhaa-khan.github.io/SplitArts-Portfolio/`

To enable in GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `/ (root)` → Save**.

Also compatible with zero-config deployment on Vercel or Cloudflare Pages.

## Run Locally
- **Zero-setup:** Double-click `index.html` in your browser.
- **Local dev server (Windows):**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\serve-vault.ps1
  ```
  Then open `http://localhost:8765/`.

## Security & Team PIN
All 580 portfolio records, direct links, and internal rates are **AES-256-CBC + HMAC-SHA256 encrypted** (PBKDF2-SHA256, 120,000 iterations) inside `vault-data.enc.js` before publishing—no plaintext data or PIN is stored in this repository.

To change the Team PIN or re-encrypt after updating your local `data/portfolio_vault_master.json`:
```powershell
powershell -ExecutionPolicy Bypass -File .\encrypt-vault.ps1 -Pin "NEWPIN"
git add vault-data.enc.js
git commit -m "Update encrypted vault"
git push
```

## Repository Structure
- `index.html`, `styles.css`, `app.js`, `search-engine.js` — Standalone web app, search engine & Web Crypto unlock gate
- `vault-data.enc.js` — AES-256 encrypted & gzipped portfolio payload (~272 KB)
- `encrypt-vault.ps1` — Local PowerShell script to re-encrypt or rotate the Team PIN
- `assets/split-arts-logo.png` — Brand logo & favicon
- `assets/thumbs/` — Cached lazy-loaded thumbnails
- `.nojekyll` & `vercel.json` — GitHub Pages & Vercel static configs
