# Implementation Plan: YouTube Channel Manager

**Branch**: `001-youtube-channel-manager` | **Date**: 2026-06-26 | **Spec**: specs/001-youtube-channel-manager/spec.md

**Input**: Feature specification from `specs/001-youtube-channel-manager/spec.md`

## Summary

A Tampermonkey userscript that lets users categorize, block, and manage YouTube channels through a configuration screen, YouTube page overlays, and bookmarklets. Channels are organized into user-defined categories (ManagedLists) with automatic aggregation into a hidden "All" list. The "Block" category hides matching videos on YouTube homepage and suggestion panels.

## Technical Context

**Language/Version**: JavaScript (ES2020+)

**Primary Dependencies**: Tampermonkey GM APIs (GM_setValue, GM_getValue, GM_deleteValue, GM_notification, GM_openInTab, GM_registerMenuCommand); MutationObserver for DOM watching; YouTube DOM selectors for channel extraction (see research.md for resolved selectors)

**Storage**: GM_setValue/GM_getValue for persisting categories, channel lists, and blocked channels

**Testing**: Manual testing in Tampermonkey on YouTube (per constitution); Puppeteer/Playwright optional for automated DOM interaction tests

**Target Platform**: Desktop browsers (Chrome, Firefox, Edge) with Tampermonkey; YouTube domain only

**Project Type**: Userscript (Tampermonkey single-file script)

**Performance Goals**: 
- Blocked videos hidden within 5 seconds of page element appearing
- Categorize popup appears within 1 second of clicking the link
- Configuration screen loads within 2 seconds of bookmarklet click
- Channel opener opens all tabs within 3 seconds of category selection

**Constraints**: 
- Must work within Tampermonkey sandbox (no direct DOM access to cross-origin iframes)
- DOM-based integration with YouTube subject to layout changes (degrade gracefully)
- Offline-capable (no external API calls for core functionality)
- Data persistence limited to GM storage (typically 5-10MB)

**Scale/Scope**: Single user; tens of categories, hundreds of channels expected maximum

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**Principle I (Modular & Self-Contained)**: ✅ Single userscript, self-contained metadata block. No violations.
**Principle II (Documentation-First Metadata)**: ✅ @match: `https://www.youtube.com/*`. @grant: GM_setValue, GM_getValue, GM_deleteValue, GM_notification, GM_openInTab. @name, @description, @version required.
**Principle III (Reliability & Error Handling)**: ✅ Must use try/catch on DOM observers and GM calls. Degrade gracefully on YouTube layout changes.
**Principle IV (Versioning & Changelog)**: ✅ CHANGELOG required alongside script.
**Principle V (Security & Privacy)**: ⚠ Needs justification — GM_setValue/GM_getValue for persistence, GM_openInTab for channel opener, GM_notification for errors. No data exfiltration. Justified by feature requirements.

**Gate result**: PASS (minor @grant justification noted; no violations requiring rejection)

## Project Structure

### Documentation (this feature)

```text
specs/001-youtube-channel-manager/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
src/
└── youtube-channel-manager.user.js   # Main userscript (single-file)

dist/                                  # Bundled userscript for distribution

CHANGELOG.md                           # Per-constitution versioning
```

**Structure Decision**: Single-file userscript per Tampermonkey convention. The entire feature lives in one `.user.js` file under `src/` with no external modules beyond those loaded via `@require`.

## Complexity Tracking

No constitution violations requiring complexity justification.
