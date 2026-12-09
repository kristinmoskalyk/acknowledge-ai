# Acknowledge AI

A free, static web tool for acknowledging AI use in higher education and beyond. Answer a few questions, get a stamp (SVG/PNG) plus a ready-to-paste statement and alt text. Nothing leaves the browser.

## Publish on GitHub Pages
1. Create a public repository named `acknowledge-ai` under `kristinmoskalyk`.
2. Upload everything in this folder (including `.nojekyll`) to the `main` branch root.
3. Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)` → Save.
4. Visit https://kristinmoskalyk.github.io/acknowledge-ai/ after a minute or two.

All links are relative, so it also works from a custom domain or any static host.

## Structure
- `index.html`, `choose.html` (the tool), `framework.html`, `educators.html`, `about.html`
- `assets/css/style.css`, `assets/js/` (`stamp-data.js`, `stamps.js`, `choose.js`)
- `assets/stamps/` ready-made stamp files, 6 levels × 4 colours (SVG; PNG for black/white)

## Licence
Framework, definitions and stamp artwork: CC BY 4.0. "Acknowledge AI" is a trademark of Kristin Moskalyk; CC licences do not grant trademark rights. Code licence: to be chosen by the owner (MIT suggested).
