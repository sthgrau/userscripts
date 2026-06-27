---
description: "Task list: Convert YouTube Channel Manager to Chrome Extension"
---

# Tasks: Convert YouTube Channel Manager to Browser Extension

**Input**: Design documents from `specs/003-convert-to-extension/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: No automated test tasks — manual testing per quickstart.md scenarios.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Extension source at `src/extension/`
- File paths are relative to repo root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the extension directory structure and manifest

- [x] T001 Create extension directory `src/extension/` with `icons/` subdirectory
- [x] T002 [P] Create `src/extension/manifest.json` with Manifest V3 structure: name, version, description, `content_scripts` matching `https://www.youtube.com/*`, `action.default_popup` pointing to `popup.html`, `permissions: ["storage"]`, `host_permissions: ["https://www.youtube.com/*"]`
- [x] T003 [P] Generate placeholder PNG icons (16×16, 48×48, 128×128) at `src/extension/icons/icon{size}.png` using a canvas script or data-URL-to-PNG approach

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core storage layer and content script skeleton that MUST be complete before ANY user story begins

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T004 Implement `chrome.storage.sync` wrapper utilities in `src/extension/content.js`: `readData()` (gets channels + categories), `writeData(data)` (sets with error handling), `addChannel(category, channelId, handle, name)`, `removeChannel(category, channelId)`, `isBlocked(channelId)`
- [x] T005 Implement data initialization in `src/extension/content.js`: on first run (empty storage), seed default `categories` with `{"All": {channels: []}, "Block": {channels: []}}` and empty `channels` dict; check `chrome.runtime.lastError` on reads
- [x] T006 Add startup banner (`console.log` with blue styling and version) and `chrome.storage.onChanged` listener skeleton in `src/extension/content.js` that triggers `reScan()` on changes to `channels` or `categories` keys

**Checkpoint**: Foundation ready — user story implementation can now begin in parallel

---

## Phase 3: User Story 1 — Install and Activate the Extension (Priority: P1) 🎯 MVP

**Goal**: The extension is loadable in Chrome, activates on YouTube, and displays a confirmation banner in the console.

**Independent Test**: Load unpacked from `src/extension/` in `chrome://extensions`. Navigate to `https://www.youtube.com/`. Open console — blue `YouTube Channel Manager v0.1.0 loaded` banner appears.

### Implementation for User Story 1

- [x] T007 [US1] Finalize `src/extension/manifest.json`: set `version` to `0.1.0`, verify `content_scripts[0].matches` covers all YouTube subdomains, `run_at: "document_idle"`
- [ ] T008 [US1] (MANUAL) Verify end-to-end: load unpacked in Chrome, navigate to youtube.com, confirm console banner appears and no manifest/permission errors on the extension card

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 — Block Unwanted YouTube Channels (Priority: P1)

**Goal**: Users can block channels from YouTube pages via an injected ⛔ link; videos from blocked channels are hidden from the feed.

**Independent Test**: Load unpacked extension, navigate to YouTube homepage. Find a video thumbnail with visible channel name. Click the ⛔ link next to it. The video disappears within 2 seconds. Refresh — videos from that channel no longer appear.

### Implementation for User Story 2

- [x] T009 [P] [US2] Implement DOM scanning function `findChannelElements()` in `src/extension/content.js` that queries YouTube page for channel name elements (selector targets: `#meta a.yt-simple-endpoint`, `ytd-channel-name a`, `#owner a.yt-simple-endpoint`, `yt-formatted-string.ytd-channel-name a`) and returns an array of `{element, channelName}` objects
- [x] T010 [P] [US2] Implement `injectBlockLink(element, channelName)` in `src/extension/content.js` that creates a ⛔ span/button element and inserts it directly to the right of the channel name element using `insertBefore(link, element.nextSibling)`
- [x] T011 [US2] Implement block handler in `src/extension/content.js`: on ⛔ click, extract channel ID/name from the closest parent element, call `addChannel("Block", id, handle, name)`, then hide the containing video element (`ytd-video-renderer`, `ytd-compact-video-renderer`, `ytd-rich-item-renderer`) by setting `style.display = "none"`
- [x] T012 [US2] Implement `reScan()` (called by `MutationObserver` and `onChanged`) in `src/extension/content.js` that re-runs DOM scanning, re-injects links on new elements, and re-applies block hiding; attach `MutationObserver` to the document body or a YouTube feed container with `childList: true, subtree: true`

**Checkpoint**: At this point, User Story 2 should be fully functional and testable independently. User Story 1 also works (prerequisite).

---

## Phase 5: User Story 3 — Manage Categories via Extension Popup (Priority: P1)

**Goal**: Users click the extension toolbar icon to open a popup configuration screen where they can create/delete categories and manage channel lists.

**Independent Test**: Click the extension icon. The popup opens showing a "Categories" tab. Create a category "Tutorials". A "Tutorials" ManagedList tab appears. Add a channel via the "Add channel" form. The channel appears in the sortable table. Delete the category — it is removed.

### Implementation for User Story 3

- [x] T013 [P] [US3] Create `src/extension/popup.html` with: a tab bar (Categories, plus one tab per non-Block, non-All category), a category management section (add/delete buttons, multiselectable category list), and a ManagedList section (sortable table with Name, Handle, ID columns, add-channel form)
- [x] T014 [P] [US3] Create `src/extension/popup.js` with: `loadData()` reading from `chrome.storage.sync.get(['channels', 'categories'])`, `saveData()` writing back, category CRUD (create validates duplicate name, delete with cascade), tab switching between Categories and per-category ManagedList views
- [x] T015 [US3] Implement channel add/remove in `src/extension/popup.js`: "Add channel" form collects channel ID, handle, and display name; validation (UC prefix for ID, non-empty fields); on save, add to `channels` dict and append ID to category's `channels` array; remove button deletes from both structures
- [x] T016 [US3] Implement sortable table in `src/extension/popup.js`: render channel rows sorted by name by default; on column header click, toggle ascending/descending sort for that column; odd clicks = ascending, even clicks = descending
- [x] T017 [US3] Implement Block category delete with undo in `src/extension/popup.js`: when user selects "Block" and clicks delete, show an undo button and a timeout countdown (5 seconds); if undo clicked, revert; if timeout expires, remove Block from categories and all its channels from the channels dict
- [x] T018 [US3] Add storage quota error handling in `src/extension/popup.js`: after each `chrome.storage.sync.set()`, check `chrome.runtime.lastError`; if set, display a visible error banner in the popup and revert UI to previous state

**Checkpoint**: At this point, User Stories 1, 2, AND 3 should all work independently

---

## Phase 6: User Story 4 — Categorize Channels from YouTube Page (Priority: P2)

**Goal**: Users can click a 📜 link next to a channel name on YouTube to open an inline dropdown and assign the channel to a category.

**Independent Test**: Create a category "Tutorials" via the popup. Navigate to a YouTube video. Click the 📜 link next to the channel name. An inline dropdown shows "Tutorials". Click it. Open the popup — the channel is in the "Tutorials" list.

### Implementation for User Story 4

- [x] T019 [P] [US4] Implement `injectCategorizeLink(element, channelName)` in `src/extension/content.js` that creates a 📜 span/button element and inserts it directly to the right of the channel name (next to the ⛔ link when both are present)
- [x] T020 [US4] Implement `showCategoryDropdown(element, channelId, channelName)` in `src/extension/content.js`: on 📜 click, read categories from storage (filtering out "Block" and "All"), render a compact inline `<div>` or `<select>` just below the clicked link; if no categories exist, show a "Create a category first via the popup" message
- [x] T021 [US4] Wire dropdown selection to storage write: when user clicks a category name in the dropdown, call `addChannel(category, channelId, handle, name)` and remove the dropdown; handle the `storage.onChanged` event to trigger re-scan (link state may need updating)

**Checkpoint**: At this point, User Stories 1–4 should all work independently

---

## Phase 7: User Story 5 — Bookmarklet Backup Entry (Priority: P2)

**Goal**: Advanced users can use bookmarklets (JavaScript: URLs) to trigger extension actions from the browser bookmark bar.

**Independent Test**: Open console on YouTube. Copy the displayed bookmarklet URL. Create a bookmark with it. Click the bookmark while on YouTube page. The corresponding action (block current channel, show picker) is triggered.

### Implementation for User Story 5

- [x] T022 [US5] Implement `window.postMessage` listener in `src/extension/content.js`: add a `message` event listener on `window` that filters for `event.data.source === "ytChannelManagerBookmarklet"` and dispatches to the appropriate handler based on `event.data.action` (`openConfig`, `toggleBlock`, `showPicker`)
- [x] T023 [US5] Implement bookmarklet action handlers in `src/extension/content.js`: `openConfig` → `alert("Click the extension icon to open the config popup")`; `toggleBlock` → scan page for first visible channel, add to Block list, hide its video; `showPicker` → read categories from storage, render a modal overlay listing non-Block categories, on category click open all channel links via `window.open(url)`
- [x] T024 [US5] Add bookmarklet code printing to startup banner in `src/extension/content.js`: `console.log("Bookmarklet URLs:")` followed by each bookmarklet `javascript:` URL for the three actions (openConfig, toggleBlock, showPicker); format as clickable console links

**Checkpoint**: All 5 user stories should now be independently functional

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Error handling hardening, edge case coverage, and validation

- [x] T025 Wrap all DOM mutation observer callbacks and injected element creation in try/catch blocks in `src/extension/content.js`; on error, log to console with a `[YTCM]` prefix but do not throw
- [ ] T026 (MANUAL) Test storage quota exceeded path: manually fill `chrome.storage.sync` to near capacity, attempt to add a channel via popup, verify error banner appears and UI reverts; verify content script is unaffected
- [ ] T027 (MANUAL) Run through all 6 quickstart.md validation scenarios end-to-end; fix any issues found

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Stories (Phase 3–7)**: All depend on Foundational phase completion
  - US1 (Phase 3) → US2 (Phase 4) (US2 requires content.js from US1)
  - US2 (Phase 4) → US4 (Phase 6) (US4 reuses DOM scanning and link injection from US2)
  - US3 (Phase 5) stands alone (popup is independent of content.js logic)
  - US5 (Phase 7) depends on content.js being active (Phase 3/4 complete)
- **Polish (Phase 8)**: Depends on all user stories being complete

### User Story Dependencies

- **US1 (P1)**: Can start after Foundational — No dependencies on other stories
- **US2 (P1)**: Can start after Foundational — Depends on content.js existing (from US1 manifest setup)
- **US3 (P1)**: Can start after Foundational — Independent of US1/US2 for core functionality
- **US4 (P2)**: Depends on US2 (reuses DOM scanning) and US3 (categories must exist)
- **US5 (P2)**: Depends on US2 content script being active

### Within Each User Story

- Storage utilities before feature logic
- DOM scanning before link injection
- Content script features before popup features
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- T002 and T003: manifest.json + icons can be created in parallel
- T009 and T010: DOM scanning + link injection can be designed in parallel
- T013 and T014: popup HTML + JS structure can be done in parallel
- T019, T020, T021: US4 tasks can be parallelized
- US3 (popup) can be implemented in parallel with US2 (blocking) since they touch different files

---

## Parallel Example: Phase 2 & Phase 5

```bash
# Phase 2 foundational tasks (sequential — building up content.js):
Task: "T004 — Implement chrome.storage.sync wrapper in content.js"
Task: "T005 — Implement data initialization in content.js"
Task: "T006 — Add startup banner and onChanged listener in content.js"

# Phase 3 US1 and Phase 5 US3 can run in parallel (different files):
Task: "T007 — Finalize manifest.json"
Task: "T013 — Create popup.html"
Task: "T014 — Create popup.js"

# Phase 4 US2 tasks — T009 and T010 are parallel:
Task: "T009 — DOM scanning function"
Task: "T010 — Block link injection"
```

---

## Implementation Strategy

### MVP First (US1 + US2 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: US1 (extension loads, console banner)
4. Complete Phase 4: US2 (block channels from YouTube)
5. **STOP and VALIDATE**: Load unpacked, block a channel, verify it disappears
6. Deploy/demo if needed with just block functionality

### Incremental Delivery

1. Setup + Foundational → Foundation ready
2. Add US1 + US2 → Block channels works → Deploy/Demo (MVP!)
3. Add US3 → Popup config works → Deploy/Demo
4. Add US4 → In-page categorization → Deploy/Demo
5. Add US5 → Bookmarklet support → Deploy/Demo
6. Each story adds value without breaking previous stories

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- All `chrome.storage.sync` calls must handle `chrome.runtime.lastError`
- All DOM code must be wrapped in try/catch
- Reference `specs/003-convert-to-extension/contracts/storage-interface.md` for storage schema
- Reference `specs/003-convert-to-extension/contracts/popup-contract.md` for communication patterns
- Reference `specs/003-convert-to-extension/contracts/bookmarklet-api.md` for bookmarklet message format
- Reference `specs/003-convert-to-extension/research.md` for architecture decisions
