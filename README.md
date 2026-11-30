# shengjie.github.io

Personal site of **Shengjie YU** — Senior Backend Engineer, Trust & Safety.

| Path | What it is |
| --- | --- |
| `/` | The hub: portrait in the centre, three access points radiating out (CV, blog, repositories), data-flow background, hover sound. |
| `/cv/` | The dossier — a bilingual CV you can interrogate, with a BM25 retriever and a small WebLLM model running in the browser. |
| `/cv/fr/` | The same dossier, in French. |
| `/blog/` | Field notes — placeholder while the first posts are written. |

## The hub (repository root)

Static, no build step:

```
index.html            hub structure
assets/landing.css    palette and layout shared with the dossier
assets/landing.js     canvas data flows, Web Audio hover/click tones, readout
assets/avatar.jpg     GitHub profile picture
blog/index.html       blog placeholder (self-contained)
```

Sound is synthesized with the Web Audio API — no audio files, no requests. Browsers
only allow audio after a gesture, so the first click or keypress unlocks it; the
`Audio on / Muted` button in the header is the explicit control.

## The dossier (`cv/`)

```bash
cd cv
npm run build     # data profiles → index.html, cv.html, fr/*, assets/kb.*.js
npm test          # retrieval assertions, EN + FR
npm run serve     # http://127.0.0.1:4173/ (local root = cv/)
```

See [`cv/README.md`](cv/README.md) for the architecture, the model list, the
privacy notes and the measured test results. The generated HTML is committed, so
GitHub Pages serves it without a build step.

## Checks

```bash
node tools/check-links.mjs
```

Resolves every local `href`/`src`, every in-page anchor and every absolute
`https://shengjie.github.io/…` URL (including canonical and `hreflang` links)
against the checkout.

## Deploy

`.nojekyll` sits at the repository root, so GitHub Pages publishes the directories
as they are. After rebuilding the dossier:

```bash
cd cv && npm run build
cd .. && git add -A && git commit -m "rebuild dossier" && git push
```
