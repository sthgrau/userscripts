<!--
Sync Impact Report
==================
Version change: (initial) → 1.0.0
Bump rationale: Initial constitution adoption for new Tampermonkey userscript project.

Modified principles: (all new)
  - [PRINCIPLE_1_NAME] → I. Modular & Self-Contained
  - [PRINCIPLE_2_NAME] → II. Documentation-First Metadata
  - [PRINCIPLE_3_NAME] → III. Reliability & Error Handling
  - [PRINCIPLE_4_NAME] → IV. Versioning & Changelog
  - [PRINCIPLE_5_NAME] → V. Security & Privacy

Added sections:
  - Core Principles (all 5)
  - Technology & Quality Standards (was [SECTION_2_NAME])
  - Development Workflow & Quality Gates (was [SECTION_3_NAME])
  - Governance rules (was [GOVERNANCE_RULES])

Removed sections: (none — all placeholders replaced)

Templates requiring updates:
  - .specify/templates/plan-template.md ✅ No changes needed (generic template)
  - .specify/templates/spec-template.md ✅ No changes needed (generic template)
  - .specify/templates/tasks-template.md ✅ No changes needed (generic template)
  - .specify/templates/checklist-template.md ✅ No changes needed (generic template)
  - .opencode/commands/speckit.constitution.md ✅ No changes needed (command file references CLAUDE only as example)

Deferred follow-up TODOs: (none)
-->
# Userscripts Constitution

## Core Principles

### I. Modular & Self-Contained
Each userscript MUST be an independent, self-contained unit with its own complete `// ==UserScript==` metadata block. Shared utilities MUST be extracted into separate library files and loaded via `@require`. No script shall depend on another userscript being installed for its core functionality.

### II. Documentation-First Metadata
Every userscript MUST declare explicit `@match`, `@grant`, `@require`, `@name`, `@description`, `@version`, and `@author` headers. The `@grant` directive MUST follow least-privilege—only request GM APIs that the script actually uses. A comment header in each script MUST explain its purpose, target pages, usage instructions, and known limitations.

### III. Reliability & Error Handling
All scripts MUST handle errors gracefully with try/catch around DOM mutation observers, injected elements, and GM API calls. When an error occurs, user-visible feedback MUST be provided (via `GM_notification` or an injected UI element). Scripts MUST degrade gracefully when GM APIs are unavailable or when the target page structure changes unexpectedly.

### IV. Versioning & Changelog
Each userscript MUST follow semantic versioning (`MAJOR.MINOR.PATCH`) in its `@version` metadata. A `CHANGELOG` file MUST document per-version changes including the date, version number, and a summary of additions, fixes, and breaking changes. Breaking changes—removed functionality, changed `@match` patterns, or API contract alterations—MUST warrant a MAJOR version bump.

### V. Security & Privacy
The `@grant` directive MUST be minimal. No `GM_setValue`, `GM_xmlhttpRequest`, `GM_download`, or similar capabilities shall be requested unless explicitly required by the feature. Scripts MUST NOT exfiltrate user data to third-party servers. All network requests MUST be documented in the script header comments. The `@match` pattern MUST be as specific as possible; broad patterns like `@match *://*/*` or `@include` are prohibited without explicit justification.

## Technology & Quality Standards

**Language**: JavaScript (ES2020+) with optional TypeScript for complex scripts.

**Linting**: ESLint with `eslint-plugin-tampermonkey` to validate metadata consistency and catch common errors.

**Formatting**: Prettier for consistent code style across all scripts.

**Dependencies**: External libraries loaded via `@require` from trusted CDNs (cdnjs, unpkg, jsdelivr). Pinned version in the URL is required for each `@require` entry.

**Structure**: Each userscript lives in a dedicated file under `src/`. Shared modules reside under `src/lib/`. Build output (bundled single-file userscripts) goes under `dist/`. A `vendor/` directory may hold local copies of third-party scripts when CDN availability cannot be guaranteed.

## Development Workflow & Quality Gates

**Branching**: Feature branches branch from `main` and follow the pattern `###-short-description` with sequential numbering.

**Pull Requests**: Every PR MUST include the userscript source, a summary of changes, and step-by-step verification instructions. The metadata block MUST be reviewed for correctness: `@match` scope, `@grant` permissions, and `@version` bump.

**Manual Testing**: Scripts MUST be tested manually in Tampermonkey on the target pages before merging. Automated tests via Puppeteer or Playwright are strongly encouraged for critical scripts.

**Review Requirements**: At least one review is required per PR. Reviewers MUST verify metadata correctness, error handling coverage, DOM manipulation safety, and `@grant` least-privilege justification.

## Governance

This constitution supersedes all other project practices. Amendments require a pull request that documents the proposed change, provides rationale, and includes a migration plan for affected scripts. All PRs and reviews MUST verify compliance with the principles defined above. Complexity in any script MUST be justified relative to simpler alternatives. The constitution adheres to semantic versioning (MAJOR.MINOR.PATCH) with the version number updated per the amendment's scope.

**Version**: 1.0.0 | **Ratified**: 2026-06-26 | **Last Amended**: 2026-06-26
