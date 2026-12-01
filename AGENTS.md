# AGENTS.md

Instructions for AI coding agents working on OlaLab. Read this before changing code.

## Project

OlaLab is a browser extension for Chrome and Firefox. It translates, rephrases, corrects and
summarizes the current selection or the whole page with the **OVHcloud Olala** models. There is one
provider and one credential: an OVHcloud API token. Requests go directly from the browser to
OVHcloud AI Endpoints; there is no backend.

- Manifest V3 for both browsers, one shared source tree.
- Chrome 116+, Firefox 142+.
- No runtime dependencies, no bundler, no build step for the JavaScript.
- The UI is localized in English (default) and French via `_locales`; prompts are in French. Code,
  identifiers, comments and commits are in English.
- License: MPL-2.0.

## Non-negotiable rules

- Do not add runtime npm dependencies or a bundler. `devDependencies` are only for tests and
  packaging.
- Keep `src/background.js` a **single classic script**. It is loaded as a Chrome service worker and
  as Firefox background scripts, so ES module imports and multiple files are not allowed.
- Content scripts cannot use imports either. Load order is defined in the manifest:
  `shared/i18n.js`, `shared/constants.js`, `content/styles.js`, `content/content.js`.
- Build UI nodes with DOM APIs. Never assign dynamic values to `innerHTML`.
- The Markdown renderer is node-based: it may create headings, lists, emphasis, code and quotes, but
  never interprets raw HTML.
- Rich replacement in `contenteditable` serializes our own renderer output to HTML (`<strong>`,
  `<ul>`, `<p>`…) and uses `insertHTML`; Markdown source editors receive the raw syntax.
- Keep the result-panel UI inside its shadow root with `adoptedStyleSheets`.
- Never log, persist or transmit the OVHcloud token anywhere except `chrome.storage.local`.
- Do not add telemetry, analytics or remote logging.
- The OVHcloud base URL is fixed
  (`https://oai.endpoints.kepler.ai.cloud.ovh.net/v1`) and is not configurable in the UI.
- Do not change action ids, storage keys (`settings`, `history`), message types (`olalab:*`), the
  port name (`olalab-stream`) or CSS prefixes (`olalab-*`) without a migration.
- Do not edit `dist/`, `node_modules/`, `.cache/` or `test/e2e/artifacts/`; they are generated or
  ignored.
- User-visible strings live in `src/_locales/en|fr/messages.json` and are referenced through
  `chrome.i18n`. English is the default locale; both catalogs must stay in sync and every `$NAME$`
  must have a placeholder entry.
- Both READMEs must stay in sync: `README.md` (English, default) and `README.fr.md` (French).

## Repository map

```
src/background.js        token, fixed Olala routing, prompts, streaming, map-reduce
src/content/content.js   selection capture, toolbar, panel, page extraction, replacement
src/content/styles.js    shadow-root CSS (CSSStyleSheet text)
src/shared/constants.js  action metadata shared by content, popup and options
src/shared/i18n.js       chrome.i18n helper for content scripts
src/_locales/en|fr/      UI messages (English default, French)
src/options/             token, model overrides, languages, settings page
src/popup/               quick actions popup
src/manifest.base.json   shared manifest; chrome/firefox files are merged over it
assets/                  source artwork for the icons and logo (not shipped)
CHANGELOG.md             Keep a Changelog sections per version, used as release notes
scripts/build.mjs        dist/chrome + dist/firefox (+ zips), copies LICENSE
scripts/check.mjs        syntax, JSON, locale parity and placeholders
scripts/verify-version.mjs  package.json vs manifest vs tag
scripts/bump-version.mjs    set the version in package.json and manifest.base.json
scripts/release-notes.mjs   extract the CHANGELOG section for the current tag
scripts/make-icons.py    PNG icons and logo from assets/ (Pillow)
test/e2e/                Chrome harness, OVHcloud mock, demo page
.github/workflows/       CI (dev/main/PR) and release (tags v*)
```

## Request flow

1. The content script captures the selection (input, textarea, contenteditable or plain text).
2. It opens a port named `olalab-stream` and sends `{ type: 'start', action, text, page, context }`.
3. The background resolves the fixed Olala model for the action, builds the prompt, calls OVHcloud
   with SSE or JSON, and posts `delta`, `status`, `meta`, `done` or `error` messages.
4. The panel appends deltas; replacement uses the DOM references saved at capture time.
5. Follow-ups send the current result with a `refine_*` action and keep the original selection.

`Page` summaries use map-reduce: extract content, chunk it, summarize each chunk without streaming,
then stream the merged summary.

## Settings model

```js
{
  token: '',
  models: {
    translate: 'Olala-v1.0-translate',
    summarize: 'Olala-v1.0-summarise',
    chat: 'Olala-v1.0-mini-7A1B',
  },
  language: { translateTarget: 'auto', output: 'fr' },
  rephrase: { tone: 'neutre' },
  summary: { length: 'moyen' },
  limits: { maxPageChars, maxSelectionChars, chunkChars, maxChunks },
  siteRules: { disabled: [host], targets: { host: 'fr' } },
  ui: { toolbar, autoReplace, directMode, context, markdown, actions },
}
```

- Model routing is fixed: `translate` → translate model, `summarize` / `summarize_page` → summarise
  model, everything else (including `rephrase_translate` and follow-ups) → chat model.
- `ui.directMode` replaces editable fields without showing the panel.
- `ui.context` sends the enclosing paragraph with the request (off by default).
- `ui.markdown` toggles lightweight Markdown rendering; copy and replace still use the model text.
- `siteRules.disabled` disables the floating toolbar on matching hosts (suffix match);
  `siteRules.targets` forces the translation target for a host.
- Results are stored in `history` (local only): 50 non-favorite entries plus favorites.
- The token is the only credential; there is no connection, fallback or per-task routing anymore.

## OVHcloud quirks to preserve

- **`Olala-v1.0-translate`**: translation-only. Send a user message plus `source_language` /
  `target_language` in English, no system prompt, and enforce the ~12,000 character limit. Detection
  is based on the model name.
- **`Olala-v1.0-summarise`**: summarization model on the OpenAI-compatible chat API. It reasons and
  writes structured summaries; it may receive our normal summary prompts.
- **`Olala-v1.0-mini-7A1B`**: general chat model used for rephrasing, correcting and follow-ups.
- **Reasoning**: mini and summarise reason before answering. `max_tokens` covers reasoning **and**
  the final answer, so `tokenBudget()` adds 2,000 tokens for these models. Reasoning deltas refresh
  the activity timer, show `status_reasoning`, and are never inserted into the result.
- **Catalog**: public, at `GET /v1/models`. Chat requests need `Authorization: Bearer <token>`.
- **Free tier**: OVHcloud rate-limits requests; a 429 asks the user to retry shortly.
- **Token test**: use a real completion budget (1,024 tokens). A 16-token request only produces
  `message.reasoning` and no `message.content`.

## Commands

```bash
npm ci
npm run check          # syntax + JSON + locale parity; must pass
npm run build          # dist/chrome + dist/firefox
npm run build:zip      # also produces the release zips
npm run lint:firefox   # warnings are errors; must stay clean
npm test               # check + e2e (builds first)
npm run verify:version
npm run icons          # Python + Pillow
```

End-to-end tests need Chrome:

```bash
npx @puppeteer/browsers install chrome@stable --path .cache/chrome
CHROME_PATH=$(find .cache/chrome -type f -name chrome | head -n 1) npm run test:e2e
```

The suite has 52 assertions and forces the French UI locale (`LANGUAGE=fr`). The harness rewrites
the fixed OVHcloud base URL in the copied `background.js` to the local mock. Run it after any change
to routing, prompts, the panel, the popup or the options page. Set `E2E_ARTIFACTS=1` to write
screenshots to `test/e2e/artifacts`.

## Change checklists

### Add an action

1. `src/shared/constants.js`: add to `ACTIONS`, `SELECTION_ACTIONS` and, if replaceable,
   `REPLACEABLE`, and add its `labelKey` / `shortKey` / `hintKey` to both locales.
2. `src/background.js`: add the id to `known`, add a prompt branch in `buildMessages`, and decide its
   model in `modelForAction`.
3. `src/options/options.js`: no task list anymore; add UI only if needed.
4. `src/manifest.base.json`: add a shortcut only if needed.
5. Update both READMEs and the e2e settings/assertions.

### Change an Olala model

1. Update `DEFAULT_MODELS` in `src/background.js` and in `src/options/options.js`.
2. Update `DEFAULT_SETTINGS.models` and the options model fields.
3. Update both READMEs, the model table and the e2e settings.
4. Keep the translate model detection (`/olala[^/]*translate/i`) working.

### Change settings

1. Update `DEFAULT_SETTINGS` in `src/background.js`.
2. Update `options.js` (`load`, `collectStatic`, `serialize`) and the options HTML, with
   `data-i18n` attributes for new labels.
3. Update the e2e settings object and the READMEs.

### Change the UI

1. Keep UI strings in both locales and CSS under `olalab-*`.
2. Re-run the e2e suite and refresh `docs/*.png` from the artifacts if the look changed.
3. Keep the panel usable when the meta text is long (`min-width: 0` on the flex item) and keep the
   close button inside the panel.

## Git and release

- `main` is stable; `dev` is the integration branch. Develop on `dev` or short-lived branches.
- Commits follow Gitmoji: one emoji, imperative English subject, factual bullet body.
- Version lives in **both** `package.json` and `src/manifest.base.json`; change it with
  `npm run version:set -- X.Y.Z` and keep them equal.
- Every user-visible change gets an entry in `CHANGELOG.md` under `Unreleased`. At release time, move
  those entries into a `## [X.Y.Z] - YYYY-MM-DD` section; the release fails without it.
- Releases are tags `v*` on a commit of `main`, with a version matching the files. Pushing such a tag
  triggers `.github/workflows/release.yml`, which re-runs lint and the e2e suite, extracts the
  changelog section, generates `SHA256SUMS`, and publishes the zips.
- CI runs on `dev`, `main` and pull requests; do not merge with a red CI.

## Known traps

- **Locale placeholders**: a message using `$STATUS$` without a `placeholders` entry makes Chrome
  reject the whole extension. `npm run check` catches it; never bypass it.
- **OVHcloud base URL**: the e2e harness replaces it in `background.js`; editing the URL in the
  source requires the same replacement in `test/e2e/run.mjs`.
- Icons parsed with `DOMParser(..., 'image/svg+xml')` need an explicit
  `xmlns="http://www.w3.org/2000/svg"`, otherwise they are inert (0×0).
- The panel header uses a flexible meta text: it needs `flex: 1 1 auto; min-width: 0` or it pushes
  the action buttons out of the panel.
- `manifest.chrome.json` only overrides `background.service_worker`;
  `manifest.firefox.json` overrides `background.scripts` and adds gecko settings. The build merges
  them over `manifest.base.json`.
- Firefox requires `data_collection_permissions` and `strict_min_version` 142; the lint treats
  warnings as errors.
- The content script runs in the top frame only (`all_frames: false`). Iframe selections are handled
  through the context menu text fallback.
- The e2e harness patches the copied manifest with the mock origin; never add test hosts to the real
  manifest.
- `scripts/build.mjs` needs the `zip` binary for `--zip`.
- Chrome may leave a suggested command shortcut unassigned on conflict. Verify with
  `chrome.commands.getAll()` (the e2e suite asserts four assigned shortcuts); do not use
  `Alt+Shift` defaults on Linux, where it is often the layout switch.
- Shortcuts are handled twice: `chrome.commands` in the background and a `keydown` fallback in the
  content script. Keep the `lastShortcutRun` deduplication so a single key press never starts two
  requests.

## Definition of done

- `npm run check` passes.
- `npm run build:zip` passes and both archives contain the expected files.
- `npm run lint:firefox` reports 0 errors and 0 warnings.
- `npm test` passes (or the e2e suite was run manually with Chrome).
- User-visible changes are documented in both READMEs, with refreshed screenshots when relevant.
- User-visible changes have a `CHANGELOG.md` entry under `Unreleased`.
- The working tree has no generated files staged.
