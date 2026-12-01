# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-01

### Fixed

- The token test now allows enough completion tokens for the Olala reasoning channel, and reports a
  clear error when a model reasons without producing an answer.
- Chat models get extra completion budget so reasoning no longer truncates the final answer.

### Added

- First release of OlaLab, focused on OVHcloud AI Endpoints and the Olala models.
- One credential only: an OVHcloud token, stored locally, with a test button.
- Fixed model routing: `Olala-v1.0-translate` for translation, `Olala-v1.0-summarise` for
  summaries, `Olala-v1.0-mini-7A1B` for rephrasing, fixing and follow-ups.
- Translate, rephrase, rephrase + translate, fix, summarize a selection and summarize a whole page.
- Before/after diff before replacing a field, automatic replacement and direct mode.
- Follow-ups (shorten, expand, formal, bullet points, explain) and stop a running generation.
- Local history with favorites, per-site rules, surrounding context and Markdown rendering.
- Formatting preservation for rich selections and Markdown source editors.
- Localized interface in English (default) and French.
- Olala duck icon set and large logo, used for the toolbar, store listing, settings header and README.

[Unreleased]: https://github.com/greenjava/olalab/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/greenjava/olalab/releases/tag/v0.1.0
