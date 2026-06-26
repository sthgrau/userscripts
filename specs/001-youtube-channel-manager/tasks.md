---

description: "Task list for YouTube Channel Manager implementation"

---

# Tasks: YouTube Channel Manager

**Input**: Design documents from `specs/001-youtube-channel-manager/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Manual testing only per constitution — no automated test tasks included.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single userscript file at `src/youtube-channel-manager.user.js`
- Documentation under `specs/001-youtube-channel-manager/`
- Build output under `dist/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [x] T001 Create `src/youtube-channel-manager.user.js` with Tampermonkey metadata block (`@name`, `@description`, `@version 0.1.0`, `@match https://www.youtube.com/*`, `@grant GM_setValue`, `@grant GM_getValue`, `@grant GM_deleteValue`, `@grant GM_notification`, `@grant GM_openInTab`, `@grant GM_registerMenuCommand`, `@author`, `@namespace`)
- [x] T002 [P] Create `CHANGELOG.md` with initial entry for v0.1.0
- [x] T003 [P] Create `dist/` directory for build output

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**CRITICAL**: No user story work can begin until this phase is complete

- [x] T004 Implement storage module: `GM_getValue`/`GM_setValue`/`GM_deleteValue` wrapper with JSON serialization for `yt_cm_data` and `yt_cm_meta` keys in `src/youtube-channel-manager.user.js`
- [x] T005 Implement data model helpers: `ChannelRecord` creation, validation (id starts with UC, handle starts with @), deduplication by channel id, and serialization helpers in `src/youtube-channel-manager.user.js`
- [x] T006 Implement "All" list computation: aggregate channels from all non-Block lists, deduplicate by channel id, in `src/youtube-channel-manager.user.js`
- [x] T007 [P] Implement `MutationObserver` setup on `ytd-app` or `#contents` with 300ms debounce handler skeleton in `src/youtube-channel-manager.user.js`

**Checkpoint**: Foundation ready — user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Block Unwanted YouTube Channels (Priority: P1) 🎯 MVP

**Goal**: Users can block channels from YouTube homepage/suggestions with one click, and blocked videos are hidden

**Independent Test**: Install the userscript, visit YouTube, click the prohibited emoji on any video — that video and all future videos from that channel disappear within seconds

### Implementation for User Story 1

- [x] T008 [P] [US1] Implement channel name extraction from homepage thumbnail elements using CSS selector `#meta a.yt-simple-endpoint.style-scope.yt-formatted-string` in `src/youtube-channel-manager.user.js`
- [x] T009 [P] [US1] Inject prohibited emoji block link next to each channel name on rendered thumbnails in `src/youtube-channel-manager.user.js`
- [x] T010 [P] [US1] Implement channel name extraction from sidebar suggestion elements using same thumbnail selector approach in `src/youtube-channel-manager.user.js`
- [x] T011 [P] [US1] Inject prohibited emoji block link next to each channel name in sidebar suggestion elements in `src/youtube-channel-manager.user.js`
- [x] T012 [US1] Implement block link click handler: extract channel info from parent element, add `ChannelRecord` to "Block" ManagedList, persist via storage module in `src/youtube-channel-manager.user.js`
- [x] T013 [US1] Implement video hiding: on each DOM mutation batch, scan all visible thumbnails, extract channel names, cross-reference against "Block" list channels (by channel id), and hide matching elements (set `display:none` or `visibility:hidden`) in `src/youtube-channel-manager.user.js`
- [x] T014 [US1] Integrate observer handler with MutationObserver created in T007: on each debounced batch, run extraction + link injection + hiding for new elements in `src/youtube-channel-manager.user.js`

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Manage Categories and Channel Lists (Priority: P1)

**Goal**: Users can open a configuration screen, create/delete categories, manage channel lists within each category, and see the aggregated "All" list

**Independent Test**: Click the configuration bookmarklet, create a category "TestCat", add a channel via the "Add channel" form, verify it appears in the sorted table, delete the channel and category — all without errors

### Implementation for User Story 2

- [x] T015 [US2] Build configuration screen overlay DOM structure with tab navigation in `src/youtube-channel-manager.user.js`
- [x] T016 [P] [US2] Implement "Categories" tab: sorted, multiselectable list of all category names (excluding hidden "All"), with Add and Delete buttons in `src/youtube-channel-manager.user.js`
- [x] T017 [P] [US2] Implement category creation: validate name uniqueness, add to categories list, create ManagedList tab, persist to storage in `src/youtube-channel-manager.user.js`
- [x] T018 [US2] Implement category deletion: scan ManagedList channels, remove orphans (channels not in any other list) from "All" list, delete category and its tab, persist in `src/youtube-channel-manager.user.js`
- [x] T019 [P] [US2] Implement ManagedList tab rendering: table with columns for name, handle, and truncated ID; sortable by clicking column headers (odd click ascending, even click descending) in `src/youtube-channel-manager.user.js`
- [x] T020 [P] [US2] Implement "Add channel" form within each ManagedList tab: text inputs for channel ID, handle, and name; validation; add to list; persist in `src/youtube-channel-manager.user.js`
- [x] T021 [US2] Implement channel deletion from ManagedList: for each selected channel, check if it exists in any other list; if not, remove from "All"; remove from current list; persist in `src/youtube-channel-manager.user.js`
- [x] T022 [US2] Implement "Block" category deletion with undo prompt: show undo notification with timeout (e.g. 5 seconds); on timeout, remove Block list and all its channels (orphans from All); on undo, revert in `src/youtube-channel-manager.user.js`

**Checkpoint**: At this point, User Story 2 should be fully functional and testable independently

---

## Phase 5: User Story 3 - Bookmarklets for Quick Access (Priority: P2)

**Goal**: Users can add bookmarklets to open the configuration screen and to open all channels from a selected category

**Independent Test**: Add both bookmarklets to bookmark bar. Click gear bookmarklet → config screen opens. Click scroll bookmarklet → category list appears; click a category → all channels open in separate tabs

### Implementation for User Story 3

- [x] T023 [P] [US3] Register `window.__ytChannelManager` global API with `openConfig()` and `openChannelPicker()` methods in `src/youtube-channel-manager.user.js`
- [x] T024 [US3] Implement `openConfig()`: open/display the configuration screen overlay (reuses US2 UI), position as centered modal in `src/youtube-channel-manager.user.js`
- [x] T025 [US3] Implement `openChannelPicker()`: show modal with clickable list of non-Block categories; on click, open all channels in that category's list via `window.open()` in `src/youtube-channel-manager.user.js`
- [x] T026 [US3] Implement Shift key modifier: when Shift is held during category click in picker, open channels in a new window (`window.open` with width/height features) instead of new tabs in `src/youtube-channel-manager.user.js`
- [x] T027 [US3] Implement Ctrl+Shift (Mac: Cmd+Shift) modifier: when both held during category click, attempt to open channels in a private/incognito window (browser-dependent) in `src/youtube-channel-manager.user.js`

**Checkpoint**: At this point, User Story 3 should be fully functional and testable independently

---

## Phase 6: User Story 4 - Categorize Channels from YouTube (Priority: P2)

**Goal**: Users can add a video's channel to any category directly from YouTube via a popup

**Independent Test**: On any YouTube video, click the scroll emoji link, select a category from the popup — the channel is added to that category's list and to "All"

### Implementation for User Story 4

- [x] T028 [P] [US4] Implement channel name/handle/ID extraction from watch page using selectors `#attributed-channel-name a, ytd-channel-name a` and `#channel-handle yt-formatted-string` in `src/youtube-channel-manager.user.js`
- [x] T029 [P] [US4] Inject scroll emoji categorize link next to channel name on watch page in `src/youtube-channel-manager.user.js`
- [x] T030 [US4] Implement categories popup: show sorted clickable list of non-Block, non-All categories; on click, add channel to selected list and to "All" (if not "All" selected) in `src/youtube-channel-manager.user.js`
- [x] T031 [US4] Implement "Add new" option in categories popup: secondary popup with auto-focused text input, Cancel and Save buttons; validate uniqueness; create category and add channel in `src/youtube-channel-manager.user.js`

**Checkpoint**: All user stories should now be independently functional

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [x] T032 Add comprehensive try/catch error handling around all DOM mutation observers and GM API calls per constitution Principle III in `src/youtube-channel-manager.user.js`
- [x] T033 Add console.debug logging for debugging mode (toggled via storage meta) in `src/youtube-channel-manager.user.js`
- [x] T034 Performance optimization: batch DOM queries, minimize reflows, limit observer scope in `src/youtube-channel-manager.user.js`
- [x] T035 [P] Add @require documentation comments for all GM API usage in metadata block in `src/youtube-channel-manager.user.js`
- [x] T036 [P] Run manual validation per quickstart.md scenarios on YouTube

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **US1 (Phase 3)**: Depends on Foundational only — can proceed independently
- **US2 (Phase 4)**: Depends on Foundational only — can proceed independently
- **US3 (Phase 5)**: Depends on US2 completion (needs config screen UI + channel picker data) — but US2 UI tasks can be stubbed initially
- **US4 (Phase 6)**: Depends on US2 completion (needs category list data) — but storage layer from Phase 2 is sufficient for MVP integration
- **Polish (Phase 7)**: Depends on all desired user stories being complete

### Parallel Opportunities

- Phase 2 foundational tasks: T004, T005, T006 sequential; T007 [P] parallel
- US1 and US2 can be implemented in parallel (different feature areas)
- US3 and US4 can be implemented in parallel (different YouTube integration points)
- Within US1: T008, T009 parallel; T010, T011 parallel
- Within US2: T016, T017 parallel; T019, T020 parallel
- All Phase 7 [P] tasks can run in parallel

### Parallel Example: User Story 1

```bash
# Launch both extraction + injection for homepage:
Task: "Extract channel names from homepage thumbnails using `#meta a.yt-simple-endpoint`"
Task: "Inject prohibited emoji link next to each homepage channel name"

# Launch both extraction + injection for sidebar:
Task: "Extract channel names from sidebar suggestion thumbnails"
Task: "Inject prohibited emoji link next to each sidebar channel name"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (Block unwanted channels)
4. **STOP and VALIDATE**: Test blocking independently on YouTube
5. Deploy/demo v0.1.0

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add US1 (Block channels) → Test independently → Release v0.1.0 (MVP!)
3. Add US2 (Configuration screen) → Test independently → Release v0.2.0
4. Add US4 (Categorize from YouTube) → Test independently → Release v0.3.0
5. Add US3 (Bookmarklets) → Test independently → Release v0.4.0
6. Add Phase 7 (Polish) → Release v1.0.0

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Blocking)
   - Developer B: User Story 2 (Configuration screen)
3. After both complete:
   - Developer A: User Story 4 (YouTube categorization)
   - Developer B: User Story 3 (Bookmarklets)
4. Team: Phase 7 Polish together

---

## Notes

- [P] tasks = different files, no dependencies — but since this is a single-file userscript, [P] indicates independent functional areas within the same file
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Manual testing on YouTube required per constitution
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
