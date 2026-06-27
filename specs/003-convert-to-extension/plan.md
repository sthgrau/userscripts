# Implementation Plan: Convert YouTube Channel Manager to Browser Extension

**Branch**: `004-convert-to-extension` | **Date**: 2026-06-26 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-convert-to-extension/spec.md`

## Summary

Convert the existing YouTube Channel Manager from a Tampermonkey userscript (`src/youtube-channel-manager.user.js`) to a Chrome Manifest V3 extension. All 5 user stories (install, block, popup config, categorize, bookmarklets) are preserved. The extension uses `chrome.storage.sync` for persistence, a toolbar popup for configuration (replacing injected overlay), and the same DOM-only content script approach for YouTube page interaction.

## Technical Context

**Language/Version**: JavaScript ES2020+ (Manifest V3)

**Primary Dependencies**: None — zero external dependencies (per FR-015, SC-006). All DOM manipulation uses native browser APIs.

**Storage**: `chrome.storage.sync` (102KB total quota, 8KB per-item limit). Categories stored as separate keys with channel ID arrays. Channel metadata stored in a shared dictionary keyed by UC ID.

**Testing**: Manual — load unpacked in Chrome, verify on `youtube.com`. No automated test framework needed for v1.

**Target Platform**: Chrome 88+ (Manifest V3 minimum)

**Project Type**: Browser extension (Chrome MV3)

**Performance Goals**: Block detection and video hiding within 2 seconds of dynamic content appearing on the page.

**Constraints**: ≤102KB total storage, zero network calls, DOM-only selectors, no external permissions beyond `https://www.youtube.com/*`, no GM APIs.

**Scale/Scope**: Single extension with 1 popup page, 1 content script, 0 background script needs (storage is accessed directly from both popup and content script).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The project constitution was written for a Tampermonkey userscript project. Several principles reference userscript-specific concepts that do not apply to a Chrome extension. These are violations by necessity of the feature type.

| Principle | Violation | Justification |
|-----------|-----------|---------------|
| I. Modular & Self-Contained | References `@require` for shared utilities; extensions use manifest `content_scripts` | Extension is self-contained in a single directory with manifest.json; modularity achieved through JS module pattern, not `@require` |
| II. Documentation-First Metadata | References `@match`, `@grant`, `@require`, `@name` metadata headers | Extension uses `manifest.json` `host_permissions` and `content_scripts` matches; `@name` → `manifest.json` `name` field |
| III. Reliability & Error Handling | References `GM_notification` for user feedback | Extension uses `alert()` or injected DOM elements; try/catch still used around DOM observers |
| IV. Versioning & Changelog | References `@version` in metadata | Version in `manifest.json` `version` field; CHANGELOG pattern preserved |
| V. Security & Privacy | References `@grant` directive and GM API minimization | No `@grant`; permissions declared in manifest `permissions` and `host_permissions` |
| Technology & Quality | References `eslint-plugin-tampermonkey` | Use Chrome extension linting rules instead; Prettier formatting preserved |

**Gate status**: ⚠️ Violations present but justified by deliberate conversion from userscript to extension. Pass for this feature.

## Project Structure

### Documentation (this feature)

```text
specs/003-convert-to-extension/
├── spec.md              # Feature specification
├── plan.md              # This file
├── research.md          # Phase 0 — research findings
├── data-model.md        # Phase 1 — data model
├── quickstart.md        # Phase 1 — validation guide
├── contracts/           # Phase 1 — interface contracts
├── checklists/          # Spec quality checklists
└── tasks.md             # (created by /speckit.tasks)
```

### Source Code

```text
src/
├── youtube-channel-manager.user.js   # Existing userscript (unchanged, reference)
└── extension/                        # NEW — Chrome extension
    ├── manifest.json                 # Extension manifest (Manifest V3)
    ├── content.js                    # Content script (YouTube page interaction)
    ├── popup.html                    # Configuration popup
    ├── popup.js                      # Popup logic
    └── icons/
        ├── icon16.png
        ├── icon48.png
        └── icon128.png
```

**Structure Decision**: Extension files live under `src/extension/` alongside the existing userscript. The content script is adapted from the existing `youtube-channel-manager.user.js`, replacing `localStorage` with `chrome.storage.sync` and the injected overlay with a popup.

## Complexity Tracking

> No Constitution Check violations requiring justification beyond the feature-type conversion rationale above.
