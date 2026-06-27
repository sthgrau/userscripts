# Feature Specification: Convert YouTube Channel Manager to Browser Extension

**Feature Directory**: `specs/003-convert-to-extension`

**Created**: 2026-06-26

**Status**: Draft

**Input**: User description: "Apply to 001-youtube-channel-manager. Instead of a Tampermonkey script, make it an extension."

## Clarifications

### Session 2026-06-26

- Q: Storage choice — `chrome.storage.sync` (102KB quota, cross-device sync) vs `chrome.storage.local` (unlimited, device-only)? → A: `chrome.storage.sync`. Data syncs across devices signed into the same Chrome profile. Per-item limit of 8KB and total 102KB quota apply.
- Q: Where does the category selector appear when clicking the categorize link on YouTube pages? → A: A small injected dropdown list rendered on the YouTube page directly below the categorize link, matching the original userscript behavior.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Install and Activate the Extension (Priority: P1)

As a user, I want to install a browser extension for YouTube channel management, so that I can block channels and organize my feed without needing Tampermonkey or any other third-party extension manager.

**Why this priority**: This is the fundamental delivery mechanism — the extension must be installable and activate on YouTube for any of the other features to work.

**Independent Test**: Load the extension unpacked in Chrome's extension management page (chrome://extensions). Navigate to any YouTube page and verify the content script activates (e.g., a console banner appears and UI elements are injected).

**Acceptance Scenarios**:

1. **Given** the extension is loaded unpacked in Chrome, **When** the user navigates to any `https://www.youtube.com/*` page, **Then** a content script executes and prints a startup banner to the console
2. **Given** the extension is loaded, **When** the user opens chrome://extensions, **Then** the extension card shows a "YouTube Channel Manager" name, a visible icon, and states that it can read and change data on youtube.com

---

### User Story 2 - Block Unwanted YouTube Channels (Priority: P1)

As a YouTube viewer, I want to block channels directly from the homepage and suggestion panels, so that I never see videos from blocked channels.

**Why this priority**: Channel blocking is the core value proposition. The original userscript delivered this; the extension must too.

**Independent Test**: Install the extension, visit YouTube, scroll to find a video thumbnail, click the block link (⛔) next to the channel name, and verify the video disappears from the feed within seconds.

**Acceptance Scenarios**:

1. **Given** the content script is active on a YouTube page, **When** a video thumbnail renders on the homepage or in the suggestion sidebar, **Then** a block link (⛔) appears directly to the right of the channel name
2. **Given** the user clicks the block link on a video, **When** the channel is added to the Block list in extension storage, **Then** that video and all future videos from that channel are hidden from the homepage and suggestions
3. **Given** a channel is in the Block list, **When** dynamically loaded content features that channel, **Then** the content is hidden within a few seconds of appearing

---

### User Story 3 - Manage Categories and Channel Lists via Extension Popup (Priority: P1)

As a user, I want a dedicated extension popup where I can create categories, manage named lists of channels within each category, and organize my YouTube experience — replacing the previously injected overlay configuration screen.

**Why this priority**: The configuration screen is the central hub for data management. Moving it from an injected overlay to the extension popup provides a cleaner, more-integrated experience and avoids DOM conflicts with YouTube.

**Independent Test**: Click the extension toolbar icon to open the popup. Create a category "Tutorials". Open its tab, add a channel by entering its channel ID, handle, and name. Verify it appears in the sorted table. Delete it and verify removal.

**Acceptance Scenarios**:

1. **Given** the extension icon is visible in the toolbar, **When** the user clicks it, **Then** a popup window (or side panel) opens showing the configuration interface
2. **Given** the popup is open, **When** the user views the Categories tab, **Then** they see a sorted, multiselectable list of all category names
3. **Given** the user creates a new category in the popup, **When** no category with that name exists, **Then** the category is saved to extension storage and appears as a new ManagedList tab
4. **Given** the user deletes a category in the popup, **When** channels in that category are not present in any other category, **Then** those channels are removed from the "All" list before deletion
5. **Given** the user opens a ManagedList tab in the popup, **When** they view channels, **Then** they see a sorted table with columns for name, handle, and truncated ID, sortable by clicking column headers

---

### User Story 4 - Categorize Channels from the YouTube Page (Priority: P2)

As a user, I want to assign channels to categories directly from YouTube pages (homepage, watch page, search results), so that I can organize channels without opening the popup.

**Why this priority**: This provides the same convenience as the original userscript's categorize links, reducing friction for daily organization tasks.

**Independent Test**: Navigate to a YouTube video. Click the categorize link (📜) next to a channel name. An inline dropdown listing available categories appears below the link. Select a category and the channel is added to it.

**Acceptance Scenarios**:

1. **Given** a video thumbnail or watch page is loaded, **When** the channel name is visible, **Then** a categorize link (📜) appears directly to the right of the channel name
2. **Given** the user clicks the categorize link, **When** no category has been created yet, **Then** a message is shown directing the user to create a category first via the popup
3. **Given** the user clicks the categorize link and at least one category exists, **When** they click a category from the injected dropdown, **Then** the channel is saved under that category in extension storage

---

### User Story 5 - Bookmarklet Backup Entry (Priority: P2)

As an advanced user, I want a set of bookmarklets that can communicate with the content script to add channels, open the popup, or toggle blocking, even if I prefer keyboard-driven interaction.

**Why this priority**: Bookmarklets preserve the independent-access pattern from the userscript era. They also serve as a debugging/direct-access fallback.

**Independent Test**: Create a bookmark from the URL printed in the console. Click the bookmark while on a YouTube page. A channel on the current page is added to the Block list.

**Acceptance Scenarios**:

1. **Given** the extension is active, **When** the user opens the browser console on YouTube, **Then** bookmarklet JavaScript URLs are printed that the user can save as browser bookmarks
2. **Given** the user clicks a bookmarklet, **When** on a YouTube page, **Then** the bookmarklet JavaScript communicates with the content script via `window.postMessage` or a DOM event to trigger the corresponding action

### Edge Cases

- What happens when the user navigates to a non-YouTube page? The content script should not run (limited by manifest host_permissions)
- How does the system handle chrome.storage being cleared via DevTools? The extension should detect missing or invalid data and initialize with defaults (empty lists, "All" category)
- What happens when the popup is opened but no YouTube tab is active? The popup should still display the configuration interface and allow editing; storage changes sync to YouTube when the user visits
- How does the system handle multiple YouTube tabs? Storage reads/writes use chrome.storage which is shared across all tabs, ensuring consistency
- What happens when chrome.storage.sync exceeds its 102KB total quota or the 8KB per-item limit? The extension shows an error in the popup and does not silently drop data

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The extension MUST be installable as an unpacked extension in Chrome (Manifest V3)
- **FR-002**: The extension MUST activate a content script on all `https://www.youtube.com/*` pages
- **FR-003**: The content script MUST inject block (⛔) and categorize (📜) links directly to the right of channel names on the YouTube homepage and video watch page
- **FR-004**: The content script MUST hide videos from blocked channels within seconds of appearing, including dynamically loaded content
- **FR-005**: The extension MUST provide a toolbar popup (or action popup) that serves as the configuration screen
- **FR-006**: The popup MUST display a list of user-created categories and an "All" category (hidden from selection but always present internally)
- **FR-007**: The popup MUST allow creating and deleting categories (excluding "All")
- **FR-008**: The popup MUST allow adding channels to a category by entering channel ID, handle, and display name
- **FR-009**: The popup MUST display channels in a sortable table (by name, handle, or ID) within each ManagedList tab
- **FR-010**: The popup MUST allow removing individual channels from a category
- **FR-011**: The popup MUST allow deleting the "Block" category with a confirmation prompt and undo window
- **FR-012**: The extension MUST persist all data (categories, channel lists, block list) via `chrome.storage.sync`
- **FR-013**: The content script MUST print a startup banner to the console on activation
- **FR-014**: The extension MUST expose a `window.__ytChannelManager` API for bookmarklet communication via `window.postMessage` or DOM events
- **FR-015**: All UI injection MUST use DOM-only selectors — no network requests or embedded data extraction from YouTube's internal APIs
- **FR-016**: The extension MUST NOT request host permissions beyond `https://www.youtube.com/*`
- **FR-017**: The content script MUST use a MutationObserver to handle dynamically loaded content
- **FR-018**: When `chrome.storage.sync` write fails (quota exceeded or other error), the extension MUST surface a user-visible error message in the popup and preserve the previous state; data MUST NOT be silently lost
- **FR-019**: The content script MUST render a compact, inline dropdown menu on the YouTube page below the categorize link (📜) listing all user-created categories; selecting a category from the dropdown MUST assign the channel to that category immediately

### Key Entities

- **Category**: A named group (string). "All" is a special built-in category (hidden from UI, undeletable). "Block" is a built-in category (deletable with undo). User-created categories are fully editable.
- **Channel**: A YouTube channel identified by three fields — permanent channel ID (UC...), handle (@name), and display name. Stored in a per-category list.
- **Block List**: A special list (stored under the "Block" category key) of channel identifiers whose content should be hidden on YouTube pages.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can install the extension (load unpacked) in under 2 minutes without reading external documentation
- **SC-002**: A user can block a channel from the homepage in under 3 clicks: click block link → confirm → video disappears
- **SC-003**: A user can create a category and add a channel to it through the popup in under 5 steps
- **SC-004**: All 4 user stories from the original spec are fully functional via the extension delivery mechanism
- **SC-005**: Data survives browser restarts, tab closures, and syncs across devices signed into the same browser profile
- **SC-006**: The extension uses zero network calls and zero GM APIs — 100% client-side DOM manipulation

## Assumptions

- The target browser is Chrome (Manifest V3). Firefox support is out of scope for v1
- The extension will be loaded unpacked during development; distribution via Chrome Web Store is out of scope for v1
- The content script runs after the DOM is available (document_idle or document_end)
- Users already have a Chrome browser installed and understand basic extension management (chrome://extensions, "Load unpacked")
- The bookmarklet feature is a secondary entry point; the primary workflow is the toolbar popup and injected links
- The core UI and behavior from the original spec (001) remain unchanged except for the packaging mechanism
