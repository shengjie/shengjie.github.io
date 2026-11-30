# The dossier — a CV you can interrogate (EN / FR)

Personal site for **Shengjie YU**, bilingual on a single page:

| | URL | Content |
| --- | --- | --- |
| English | `/cv/` | [`index.html`](index.html), [`cv.html`](cv.html) |
| Français | `/cv/?lang=fr` | same pages — the language switch lives in the header |
| old `/cv/fr/` links | `/cv/fr/` | redirect stubs to `/cv/?lang=fr` |

The repository root holds a small hub page (avatar + access points) that links
here, to `/blog/`, and to the public repositories. The dossier itself is this
`cv/` directory; all of its links and assets are document-relative.

Both languages live on **one page each**: the English copy is inline and every
translatable element carries a `data-i18n` key; the build emits the French
strings as [`assets/i18n.fr.js`](assets/i18n.fr.js), applied in the browser by
[`assets/i18n.js`](assets/i18n.js). The language is resolved at load time
(`?lang=` → localStorage → browser language) and remembered; switching language
reloads the page. Each language has its own retrieval corpus, its own UI copy
and its own chat transcript. The language model runs in the visitor's browser
through [WebLLM](https://webllm.mlc.ai/docs/) (WebGPU), and every answer is
grounded in a hand-written corpus retrieved with a tiny BM25 index. No server,
no API key, no analytics.

```
question ──► BM25F retriever ──► up to 6 passages ──► WebLLM (in-browser) ──► answer + evidence
              (≈1 ms, no model)                       Llama 3.2 1B / Qwen2.5      chips that jump
                                                                                   to the dossier
```

When no model is loaded — or the browser has no WebGPU — the same retriever
answers with the exact passage it matched. Nothing breaks; the AI is the extra.

## Quick start

Requires Node 18+ (this machine: `fnm exec --using=v26.13.1 -- node ...`).

```bash
npm run build     # one bilingual page → index.html, cv.html, assets/i18n.fr.js, assets/kb.<lang>.js
npm test          # retrieval assertions for EN and FR
npm run serve     # http://127.0.0.1:4173
```

The generated HTML is committed, so GitHub Pages serves it without a build
step. Always run `npm run build` after editing a profile or the copy.

## Layout

```
data/profile.mjs        English content: every fact, bullet and skill
data/profile.fr.mjs     French content, same ids and anchors
data/ui.mjs             every UI string, per language (templates + runtime)
assets/retriever.js     BM25F + query expansion + French/English synonyms
assets/site.js          chat, streaming, evidence, model dialog, persistence
assets/i18n.js          applies the French strings to the data-i18n keys
assets/i18n.fr.js       generated: every French string, keyed by data-i18n
assets/worker.js        WebLLM runs here so generation never blocks the page
assets/models.js        model catalogue with EN/FR notes
assets/contact.js       draws email/phone to canvas, click to reveal a real link
assets/contact-data.js  generated: base64 contact payload (no plaintext address)
assets/site.css         the design (paper dossier + dark review console)
src/index.tpl.html      one layout, English copy inline + data-i18n keys
src/cv.tpl.html         printable CV shell (self-contained CSS, A4)
tools/build.mjs         generator: both languages, per-language validation
tools/test-retriever.mjs
tools/serve.mjs
tools/preview.mjs       headless Chrome: both languages, screenshots, PDFs
tools/e2e-model.mjs     headless Chrome: really loads a model and answers
```

## How the bilingual build works

`tools/build.mjs` renders the dossier and the printable CV **once**, with the
English copy inline. For each language it also:

1. builds the retrieval chunks from that language's profile,
2. collects every translatable string — UI copy from `data/ui.mjs` *and*
   profile prose — under stable keys (`role.dailymotion.title`,
   `project.dailymotion.back-office.bullet.0`, `NAV_CHAT`, …), with the build
   tokens (`{{CHUNK_COUNT}}`, `{{CV_HREF}}`…) resolved,
3. fails if the EN and FR key sets differ, or if a `data-i18n` key on the
   rendered pages is missing from the FR map,
4. emits `assets/kb.<lang>.js` + `data/kb.<lang>.json` (the FR string map goes
   to `assets/i18n.fr.js`),
5. fails if a chunk points at a missing anchor, or if the email/phone ever
   appears as plain text.

Both profiles keep **the same experience/project ids**, so dossier anchors,
evidence jumps and deep links are identical in both languages — only the prose
changes.

The language is resolved by a small bootstrap in the page: `?lang=` in the URL,
then the stored `dossier:lang`, then the browser language; it sets
`<html lang>` and `document.write`s the matching knowledge base before
`assets/site.js` runs. Switching language navigates to `?lang=xx`, which
reloads the page — that keeps the KB, the status copy and the transcript
consistent. The toggle lives in the header (`FR` / `EN`) and in the CV screen
bar. Chat transcripts are stored per language (`dossier:chat:v1:en` / `:fr`).
The chosen model is shared, because the weights are cached per browser.
`/cv/fr/index.html` and `/cv/fr/cv.html` are meta-refresh stubs pointing old
links at `?lang=fr`.

The French corpus is a full translation with French keywords, and the retriever
gains French stemming (`ment → `, elisions) and synonyms (`possède → décision`,
`étudié → formation`, `encadré → leadership`, `habite → Antony`…). On the French
page (`?lang=fr`) the
system prompt also tells the model to answer in French; the model is
multilingual, so it quotes English-ish technologies from French passages.

## How the retrieval works

`createRetriever(kb)` builds an in-memory index over the generated passages:

- **Fields**: title ×3, `keywords` ×2, body ×1 (BM25F-style weighted term frequency).
- **BM25** with `k1 = 1.35`, `b = 0.7`; IDF over the small corpus.
- **Query expansion** through a synonym table, bilingual on purpose
  (`moderation → trust, safety, sanction`, `parcours → career, experience`,
  `langues → langue, language, french…`). Expanded terms weigh 0.5.
- **Tag hits** (+0.85 each, capped) and **phrase/bigram bonuses** for exact runs.
- A question is *weak* (retrieval refuses) when the top score is below `2.0`.
  The corpus is about one person, so his own name is a stopword.

Each corpus is 20 passages, ~45 words (EN) and ~52 (FR). If you add content with
a different vocabulary, add the words a visitor would use to `tags`/`keywords`,
not to the prose.

## How the chat stays honest

- Refuse before generating: no retrieval hit → a deterministic "not in the
  dossier" answer pointing at the contact block. The model is never called.
- The model sees only the retrieved passages, numbered `[1]…[6]`.
- The system prompt forbids invented employers, dates, titles, degrees,
  technologies, opinions and preferences, and lists what the dossier does not
  cover (salary, notice period, visa, hobbies…).
- Numbers must be quoted as written (`70 req/s`, `848 events/s`, `13 years`).
- Every answer renders the passages that were retrieved, the retrieval time,
  and a "what the model saw" panel with scores. Citations the model returns
  (`SOURCES: 1,3`) highlight the matching chips.
- The answer language follows the page: English by default, French with `?lang=fr`.
- Answers are **paced at ~30 tokens/s** (120 characters/s) through one character
  queue, so retrieval answers type out instead of appearing instantly and a fast
  GPU cannot outrun reading. Tune `STREAM_TOKENS_PER_SEC` in
  [`assets/site.js`](assets/site.js); `prefers-reduced-motion` bypasses pacing.

## Models

All three ids exist in WebLLM 0.2.89's `prebuiltAppConfig`. Sizes are the real
Hugging Face repo download sizes (sum of files, measured 2026-11-29).

| Model | Download | Licence | Notes |
| --- | --- | --- | --- |
| `Llama-3.2-1B-Instruct-q4f16_1-MLC` | 672 MB | Llama 3.2 Community Licence | default; fast on a laptop GPU |
| `Qwen2.5-1.5B-Instruct-q4f16_1-MLC` | 840 MB | Apache-2.0 | follows the answer rules better, better French |
| `Qwen2.5-0.5B-Instruct-q4f16_1-MLC` | 276 MB | Apache-2.0 | smallest; visibly weaker prose |

After the weights load, the app runs a one-token warm-up so WebGPU shader
compilation happens before the visitor asks anything. Weights are cached by the
browser (Cache API); the model dialog can delete them.

WebLLM is pinned to `https://esm.run/@mlc-ai/web-llm@0.2.89` in
`assets/worker.js` and in `assets/site.js` (main-thread fallback). Bump both
together; check the model ids against `prebuiltAppConfig` when you do.

## Editing the content

- **Facts and prose**: `data/profile.mjs` (EN) and `data/profile.fr.mjs` (FR).
  Edit the same project id in both files; the build checks that anchors resolve.
- **UI copy**: `data/ui.mjs`. One key per string; the same dictionary feeds the
  HTML templates (`{{KEY}}`), the CV headings and the runtime messages
  (`window.KB.ui`).
- **Layout**: `src/index.tpl.html`, `src/cv.tpl.html` — structure only.
- **Suggested questions**: `prompts` in each profile.
- **Refusals**: `boundaries.missing` in each profile, injected into the prompt.
- **SKILL levels**: `expert`, `strong`, `working`, `reading`, `legacy`.
  `legacy` takes an optional `usedUntil` year, and the pre-Agriconomie stack
  (C# / .NET 2014, AngularJS 2015) sits in its own **Legacy** group so it does
  not dilute the current stack. Labels live in `data/ui.mjs`; change a level in
  the profile and rebuild.

### Adding a third language

1. Copy `data/profile.fr.mjs` → `data/profile.<lang>.mjs`, translate, keep ids.
2. Add the language block to `data/ui.mjs`.
3. Add an entry to `LANGUAGES` in `tools/build.mjs`, extend the language
   resolution in `assets/i18n.js` and the `langBootstrap` in the build, and add
   the new strings to `collectStrings`.
4. Add retrieval test cases for it, and a probe to `tools/preview.mjs`.

## Testing

`npm test` runs assertions in Node against `data/kb.en.json` and
`data/kb.fr.json`: expected top-3 passages for real questions in both languages
and expected refusals for salary, hobbies, visa, "Rust", greetings.

For the browser layer:

```bash
npm run serve
node tools/preview.mjs http://127.0.0.1:4173/ .preview
node tools/e2e-model.mjs http://127.0.0.1:4173/           # downloads a model and answers
```

Both drive headless Chrome over CDP with a throwaway profile. `preview.mjs`
checks both languages end to end — console errors, contact images, leaks, the
French chat path, both CVs, and the two PDFs.

### Measured on this machine (2026-11-29, RTX 2060 laptop, headless Chrome)

- Retrieval: **47/47 cases** (24 EN + 23 FR); EN 20 passages / 898 words,
  FR 20 passages / 1031 words; answers in 0.1–5 ms.
- Both pages: **0 console errors, 0 uncaught exceptions**; retrieval, refusal,
  "why hire him", greeting and contact-reveal paths verified by real DOM events.
- Contact details: 2 canvas images per page (EN/FR index and CV); the initial
  DOM contains **no email address or phone text**; clicking reveals a
  `mailto:`/`tel:` link.
- French page: `<html lang="fr">`, French KB, French status/UI copy, and a French
  retrieval answer; EN↔FR switch and `hreflang` present.
- Llama 3.2 1B (672 MB): weights fetched ~24 s, shader warm-up ~30 s, ready at
  59 s; first answer streamed in 5 s; 2 of 6 evidence chips cited. On `/cv/fr/`
  with a French question: ready at 58 s, French answer in 5 s, 2/6 citations.
- Qwen2.5 0.5B (276 MB): ready at 49 s, answer in 3 s. It answers in French too,
  but tends to dump the passages instead of composing — the model picker says so.
- `cv.html` and `fr/cv.html` each print to **2 A4 pages**, with no address text
  in the PDFs.

## Deploy

The dossier is built into `cv/`; the repository root holds the hub page and the
root `.nojekyll` that GitHub Pages needs. From `cv/`:

```bash
npm run build
git add -A && git commit -m "rebuild dossier" && git push
```

GitHub Pages serves `/cv/` directly (`/cv/fr/` is a redirect stub). The only external requests
are Google Fonts, the WebLLM runtime/weights from jsDelivr and Hugging Face.
Self-host the fonts if you want to drop the last third-party request. The
`hreflang`/canonical URLs assume `https://shengjie.github.io/cv/` — update
`SITE` in `tools/build.mjs` (and `site.url` in both profiles) if the path or the
domain changes.

## Privacy and content notes

- The page stores nothing on a server. Chat history lives in `sessionStorage`
  (per language) and disappears with the tab; the chosen model id in
  `localStorage`.
- **Contact details are images, not text.** `assets/contact-data.js` (generated)
  holds the address and phone base64-encoded; `assets/contact.js` draws them into
  a canvas with the surrounding typography. There is no `mailto:` in the markup,
  and the build fails if the email or phone ever appears as plain text in any
  generated page, KB or JSON. Clicking a slot reveals a real link for humans and
  screen readers. This stops regex harvesters and casual copy-paste; it does
  **not** stop OCR or a determined scraper, and bots that execute JavaScript can
  click too. Treat it as friction, not security.
- The chat never speaks the address: the prompt points visitors at the contact
  block instead, so answers cannot leak it either.
- Copy in the templates ("I build the systems that decide what stays up",
  "How I work", "How it works", and their French equivalents) is editorial
  framing of the CV facts. The facts themselves were taken from the original CV
  document (removed from the repo; it contained the address in plain text).
- Small local models can still hallucinate. The refusal path, the strict prompt
  and the evidence panel reduce it; they do not make it impossible. Read an
  answer, then click the evidence.

## Licences

Site code and content: yours. WebLLM: Apache-2.0. Model weights carry their own
licences (see the table).
