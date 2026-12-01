<p align="center"><img src="docs/logo.png" alt="OlaLab" width="160"></p>

# OlaLab

**English** · [Français](README.fr.md)

OlaLab is a browser extension for Chrome and Firefox that translates, rephrases, fixes and
summarizes a selection or a whole page with **OVHcloud Olala** models. Paste one OVHcloud token and
everything is ready: no provider list, no per-task routing, no other account.

Requests go straight from the browser to OVHcloud AI Endpoints; there is no intermediate server.

![Floating toolbar](docs/barre.png)

## Features

| Action | On a selection | In a text field | Shortcut |
| --- | --- | --- | --- |
| Translate (FR ↔ EN auto) | yes | **replaces in place** | `Ctrl+Shift+Y` |
| Rephrase | yes | **replaces in place** | `Ctrl+Shift+U` |
| Rephrase + translate | yes | **replaces in place** | — |
| Summarize | yes | no | `Ctrl+Shift+H` |
| Fix spelling and grammar | yes | **replaces in place** | — |
| Summarize the page | whole page | — | `Ctrl+Shift+E` |

- **One fixed provider**: OVHcloud AI Endpoints, with the token stored in `chrome.storage.local`.
- **Olala models preconfigured**: translate, summaries and chat are routed to the right Olala model
  without any setup.
- **Before/after diff** before replacing a field, with **Confirm** / **Cancel** and `Ctrl+Z` undo.
- **Direct mode**: replace editable fields without opening the panel.
- **Follow-ups** on any result: shorten, expand, make more formal, bullet points, explain.
- **Stop** a running generation and keep the partial result.
- **Local history** with favorites, restored in one click.
- **Formatting preservation**: rich selections are captured as Markdown and rendered back as
  formatted HTML in rich editors; plain fields keep Markdown syntax.
- **Lightweight Markdown rendering** for results: headings, lists, bold/italic, inline code, quotes.
- **Per-site rules**: disable the floating bar on chosen domains, force a translation target.
- **Localized interface** in English (default) and French, following the browser language.

| Result panel | Settings |
| --- | --- |
| ![Result panel](docs/panneau.png) | ![Settings](docs/reglages.png) |

| Popup | History |
| --- | --- |
| ![Popup](docs/popup.png) | ![History](docs/historique.png) |

> The screenshots show the French interface. The UI follows the browser language; generated text
> follows the language settings.

## Installation

### Chrome, Edge and Brave (116+)

1. Download `olalab-chrome.zip` from the Releases page and unzip it.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder.

### Firefox (142+)

1. Download `olalab-firefox.zip` from the Releases page.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on** and select the zip (or its `manifest.json`).

A permanent Firefox install requires a Mozilla-signed XPI.

## Token setup

1. In the OVHcloud customer account, open **Public Cloud → AI Endpoints** and create an API key.
2. Open the OlaLab settings.
3. Paste the token, click **Test the token**, then **Save**.

The token never leaves the browser except to call OVHcloud. It is not synced and not logged.

## Olala models

| Task | Model | Notes |
| --- | --- | --- |
| Translation | `Olala-v1.0-translate` | Dedicated translation API: source and target languages, no system prompt, about 12,000 characters per request |
| Summaries | `Olala-v1.0-summarise` | Dedicated summarization model, 32K context |
| Rephrasing, fixing, follow-ups | `Olala-v1.0-mini-7A1B` | General chat model, 32K context |

These defaults are preconfigured. They can be changed in **Settings → Olala models** if OVHcloud
renames a model, and restored with one click.

## Usage

1. Select text on a page or in a field.
2. Click an action in the floating bar, use the context menu, the shortcut, or the toolbar popup.
3. The result streams into the panel.

Panel actions:

- **Replace** (editable fields) opens a before/after diff; **Confirm** applies it, and
  `Ctrl+Z` / `Cmd+Z` undoes it. The diff is skipped when **Automatic replacement** or **Direct
  mode** is enabled; page selections cannot be replaced;
- **Stop** interrupts a running generation and keeps the partial result;
- **Copy** sends the plain text (Markdown markers removed) to the clipboard;
- **Retry** runs the same request again;
- the **clock icon** opens the local history: star favorites, click an entry to restore it, or
  clear the list;
- the **close icon** — or `Esc` — closes the panel.

## Settings

- **OVHcloud token**: the only required credential, with a test button.
- **Olala models**: advanced overrides for the three model names.
- **Languages**: automatic FR ↔ EN translation target, or a fixed target; summary language.
- **Style**: rephrase tone (neutral, professional, casual, academic) and summary length.
- **Interface**: floating bar, automatic replacement, direct mode, surrounding context, Markdown
  rendering, visible actions.
- **Sites**: disable the floating bar per domain, force a translation target per domain.
- **Limits**: maximum selection and page size.
- **Shortcuts**: shows the keys Chrome actually assigned and the address of the shortcuts settings.

## Privacy

- No backend, no account, no telemetry, no analytics.
- Text is sent only to OVHcloud AI Endpoints, with the token you provide.
- The token and settings stay in `chrome.storage.local`; history stays local.
- Nothing is transmitted to the developer.

## Limitations

- Language detection is a FR/EN heuristic; other languages need a fixed translation target.
- `Olala-v1.0-translate` is translation-only and limited to about 12,000 characters per request.
- `Olala-v1.0-summarise` is trained mostly on English documents; if a French summary is weaker than
  expected, set the summary model to `Olala-v1.0-mini-7A1B` in the advanced settings.
- Page summaries are map-reduced and bounded by the configured limits.
- OVHcloud rate limits apply; a 429 asks you to retry shortly.
- Olala chat models reason before answering, so results can take a few extra seconds to appear.

## Development

No runtime dependency, no bundler, no build step for the JavaScript.

```bash
npm ci
npm run check          # syntax, JSON, locale parity and message placeholders
npm run build          # dist/chrome + dist/firefox
npm run build:zip      # also produces the release zips
npm run lint:firefox   # warnings are errors
npm test               # check + e2e (builds first)
npm run verify:version
npm run icons          # regenerate icons and logo from assets/
```

End-to-end tests need Chrome:

```bash
npx @puppeteer/browsers install chrome@stable --path .cache/chrome
CHROME_PATH=$(find .cache/chrome -type f -name chrome | head -n 1) npm run test:e2e
```

The suite has 52 assertions and forces the French UI locale. Set `E2E_ARTIFACTS=1` to write
screenshots to `test/e2e/artifacts`.

```
src/background.js        token, Olala routing, prompts, streaming, map-reduce
src/content/content.js   selection capture, toolbar, panel, replacement
src/content/styles.js    shadow-root CSS
src/shared/constants.js  action metadata
src/shared/i18n.js       chrome.i18n helper
src/_locales/en|fr/      UI messages (English default, French)
src/options/             token, models, languages, behaviour
src/popup/               quick actions popup
src/manifest.base.json   shared manifest; chrome/firefox files are merged over it
assets/                  source artwork for the icons and logo (not shipped)
scripts/                 build, check, version, release notes, icons
test/e2e/                Chrome harness, OVHcloud mock, demo page
```

## Conventions

- Branches: `main` is stable (releases); `dev` is used for development.
- Commits follow **Gitmoji**, with an imperative English subject and a factual bullet body.
- Code and comments are in English; the UI is localized in English and French (English default).
- Prompts are in French.
- Releases are tags `v*` on `main`, with a matching version in `package.json` and the manifest.

## License

OlaLab is distributed under the **Mozilla Public License 2.0** (`MPL-2.0`). See [LICENSE](LICENSE).

In short: use, modification and redistribution are allowed. Copyleft applies **per file**: if you
modify a file, that file stays under the MPL-2.0. There is no warranty.
