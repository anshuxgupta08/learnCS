# Learn with Anshu
Static personal learning hub: HTML, CSS, vanilla JS. Curated content in `data/*.json`; personal data (notes, resources, roadmaps, progress) in the browser's IndexedDB.

## Run locally
`fetch()` needs http, so run `python3 -m http.server` in this folder and open http://localhost:8000

## Deploy
Push to GitHub, then Settings → Pages → deploy from `main` / root. All paths are relative, so project-site URLs work.

## Privacy
GitHub Pages is public even for private repos. Keep nothing sensitive in `data/`. Use Settings → Export backup regularly; data lives only in one browser.

## PWA
Installable and works offline after first load (service worker in `sw.js`). Change `CACHE` in `sw.js` each time you deploy so users get updates.
