# Feature Specification: YouTube Channel Manager

**Feature Branch**: `001-youtube-channel-manager`

**Created**: 2026-06-26

**Status**: Draft

**Input**: User description: "Userscript to manage YouTube channels with categories, blocking, and organized lists"

## Clarifications

### Session 2026-06-26

- Q: Can the default "All" and "Block" categories be deleted or renamed? → A: "Block" can be deleted with an undo prompt; "All" is hidden from the category list UI entirely (cannot be selected, deleted, or renamed).
- Q: What format should the channel identifier use for internal storage and deduplication? → A: Store three fields per channel: permanent channel ID (UC...), YouTube handle (@name), and display name. In the configuration screen, show name and handle as primary columns; show a truncated channel ID under an "ID" column header.
- Q: Should the configuration screen support manually adding a channel? → A: Yes — each ManagedList tab has an "Add channel" form/button to enter channel ID, handle, and name directly.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Block Unwanted YouTube Channels (Priority: P1)

As a YouTube viewer, I want to block channels directly from the homepage and suggestion panels, so that I never see videos from channels I have chosen to block.

**Why this priority**: Channel blocking is the core value proposition and provides immediate benefit the moment the script is installed.

**Independent Test**: Install the script, visit YouTube, and navigate to a video from a blocked channel. The video should not appear. Add a new channel to the block list and verify it disappears from the homepage within a few seconds.

**Acceptance Scenarios**:

1. **Given** the script is active on YouTube, **When** a video thumbnail loads on the homepage or in the suggestion sidebar, **Then** a block link (prohibited emoji) appears next to the channel name
2. **Given** the user clicks the block link on a video, **When** the channel is added to the Block list, **Then** that video and all future videos from that channel are hidden from the homepage and suggestions
3. **Given** a channel is in the Block list, **When** dynamically loaded content appears that features that channel, **Then** the content is hidden within a few seconds of appearing

---

### User Story 2 - Manage Categories and Channel Lists (Priority: P1)

As a user, I want a configuration screen where I can create categories, manage named lists of channels within each category, and organize my YouTube experience.

**Why this priority**: The configuration screen is the central hub for all data management; without it, blocking and categorization cannot be customized.

**Independent Test**: Open the configuration screen via the bookmarklet. Create a category "TestCat". Open the TestCat tab, add a channel by id, handle, and name. Verify it appears in the sorted table. Delete it and verify it is removed.

**Acceptance Scenarios**:

1. **Given** the configuration screen is open, **When** the user views the Categories tab, **Then** they see a sorted, multiselectable list of all category names
2. **Given** the user creates a new category named "Tutorials", **When** no category with that name exists, **Then** the category is added to the list and a new ManagedList tab appears labeled "Tutorials"
3. **Given** the user deletes a category, **When** channels in that category's list are not present in any other category's list, **Then** those channels are removed from the "All" list before the category is deleted
4. **Given** the user opens a ManagedList tab, **When** they view channels, **Then** they see a sorted table with columns for name, handle, and ID (truncated), sortable by clicking column headers (odd click = ascending, even click = descending)
5. **Given** the user is in a ManagedList tab and clicks "Add channel", **When** they enter a channel ID, handle, and name, **Then** the channel appears in the table sorted alphabetically
6. **Given** the user selects channels in a ManagedList tab and presses delete, **When** those channels are not in any other category's list, **Then** they are removed from the "All" list before being removed from the current list

---

### User Story 3 - Bookmarklets for Quick Access (Priority: P2)

As a user, I want bookmarklets to open the configuration screen and to open all channels from a selected category, so that I can quickly manage my setup or visit channels.

**Why this priority**: Bookmarklets enhance usability but the core functionality works without them.

**Independent Test**: Add the configuration bookmarklet to the bookmark bar. Click it and verify the configuration screen opens. Add the channel opener bookmarklet, click it, select a category, and verify all channels in that category open in separate browser tabs.

**Acceptance Scenarios**:

1. **Given** the user clicks the configuration bookmarklet (gear emoji), **When** the script is installed, **Then** the configuration screen opens as an overlay or new page
2. **Given** the user clicks the channel opener bookmarklet (scroll emoji), **When** a list of categories is displayed and one is clicked, **Then** all channels in that category open in separate tabs in the current window
3. **Given** the channel opener bookmarklet is used, **When** the Shift key is held during category selection, **Then** channels open in a new window instead of new tabs

---

### User Story 4 - Categorize Channels from YouTube (Priority: P2)

As a user browsing YouTube, I want to add a video's channel to any of my categories directly from the video page, so that I can build my channel lists without opening the configuration screen.

**Why this priority**: This makes list-building frictionless but is secondary to the core blocking and configuration features.

**Independent Test**: On any YouTube video, click the categorize link (scroll emoji). From the popup, select a category. Verify the channel is added to that category's list and, if the category is not "All", also added to the "All" list.

**Acceptance Scenarios**:

1. **Given** a YouTube video is loaded, **When** the user clicks the categorize link (scroll emoji) next to the channel name, **Then** a popup appears showing a sorted clickable list of all categories
2. **Given** the categories popup is shown, **When** the user clicks a category name, **Then** the video's channel is added to that category's ManagedList, and also to the "All" list if the selected category is not already "All"
3. **Given** the categories popup is shown, **When** the user clicks "Add new", **Then** a new popup with a text entry field (auto-focused) and Save/Cancel buttons appears
4. **Given** the user enters a category name and presses Save, **When** the category does not already exist, **Then** the category is created and the channel is added to it
5. **Given** the user enters a category name and presses Save, **When** the category already exists, **Then** an alert is shown and no changes are made

---

### Edge Cases

- What happens when all channels are removed from all lists? The "All" list should be empty but still exist as a category.
- What happens when a category is deleted and its channels are in other lists? Only orphaned channels (not in any other list) are removed from "All"; shared channels remain.
- What happens when YouTube changes its page layout? The script should degrade gracefully — block/hide links may not appear but the configuration screen remains functional.
- What happens if the user has no categories defined? The configuration screen should show only the default "All" and "Block" categories.
- What happens when a channel is added to a category that already contains that channel? Duplicate entries should be prevented (by channel id).
- What happens when the user deletes the "Block" category? An undo prompt appears; if confirmed, all blocked channels are removed and blocking ceases; if undone within the prompt timeout, the deletion is reverted.
- What happens if the user looks for "All" in the category list? It is not visible — "All" is hidden from selection UIs (categorize popup, category manager) so users cannot interact with it directly.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Users MUST be able to open a configuration screen via a bookmarklet (gear emoji icon)
- **FR-002**: Configuration screen MUST have a "Categories" tab showing a sorted, multiselectable list of all category names
- **FR-003**: Configuration screen MUST have a ManagedList tab for each category, labeled with the category name
- **FR-004**: Each ManagedList tab MUST display channels in a sortable table with columns for channel name, YouTube handle, and a truncated channel ID (labeled "ID")
- **FR-005**: Sorting MUST alternate direction: odd number of clicks on a column header sorts ascending, even number sorts descending
- **FR-006**: Each channel entry MUST store three fields: a permanent YouTube channel ID (UC...), a YouTube handle (@name), and a display name
- **FR-007**: Users MUST be able to create a new category: if the name is unique, add it to the category list and create a corresponding ManagedList tab
- **FR-008**: Users MUST be able to delete a category: before removal, scan all channels in that category's list — remove orphans (channels not in any other list) from the "All" list, then delete the category and its ManagedList tab
- **FR-009**: Users MUST be able to delete selected channels from a ManagedList: before removal, check if each channel exists in any other category's list — if not, remove it from the "All" list
- **FR-010**: The "All" category MUST be pre-created and contain every channel from every other category (except "Block"). The "All" category MUST be hidden from the category list UI — users cannot select, delete, or rename it.
- **FR-011**: The "Block" category MUST be pre-created and have special behavior on YouTube. Users MAY delete the "Block" category, in which case an undo prompt MUST be shown before the deletion is finalized.
- **FR-012**: On YouTube homepage and suggestion panels, each loaded video element MUST have a block link (prohibited emoji) beside the channel name to add that channel to the Block list
- **FR-013**: Any video whose channel is in the Block list MUST be hidden from the homepage and suggestions within a few seconds of appearing
- **FR-014**: On YouTube pages, each video element MUST have a categorize link (scroll emoji) beside the channel name
- **FR-015**: Clicking the categorize link MUST show a popup with a sorted clickable list of all categories
- **FR-016**: The categories popup MUST include an "Add new" option at the top or bottom
- **FR-017**: Selecting a category from the popup MUST add the video's channel to that category's ManagedList; if the selected category is not "All", the channel MUST also be added to the "All" list
- **FR-018**: The "Add new" option MUST open a secondary popup with a text entry field, Cancel button, and Save button
- **FR-019**: The text entry field in the "Add new" popup MUST be auto-focused when the popup appears
- **FR-020**: If the entered category name already exists and Save is pressed, MUST show an alert and abort
- **FR-021**: If the entered category name does not exist and Save is pressed, MUST create the category and add the channel to it (following the same rules as category creation)
- **FR-022**: Users MUST be able to add a channel opener bookmarklet (scroll emoji icon) to the browser bookmark bar
- **FR-023**: Clicking the channel opener bookmarklet MUST show a clickable list of categories
- **FR-024**: Clicking a category in the channel opener MUST open all channels in that category in separate browser tabs in the current window
- **FR-025**: If Shift key is held when clicking a category in the channel opener, MUST open channels in a new window instead
- **FR-026**: All user data (categories, channel lists, blocked channels) MUST persist across browser sessions
- **FR-027**: Each ManagedList tab MUST provide an "Add channel" form or button to manually enter a channel's ID, handle, and display name without visiting YouTube

### Key Entities *(include if feature involves data)*

- **Category**: A named grouping. Stores a single string (the category name). Special categories: "All" (contains all channels from all non-Block categories, hidden from category list UI, cannot be deleted), "Block" (triggers hiding behavior on YouTube, can be deleted with undo prompt).
- **Channel**: A YouTube channel identified by three fields: a permanent channel ID (UC...), a YouTube handle (@name), and a display name. Stored as a record with three strings.
- **ManagedList**: A list of Channel records associated with a single Category. Each category other than "All" and "Block" has exactly one ManagedList. The "All" list aggregates channels from all other lists (excluding "Block"). The "Block" list stores blocked channels.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can block a channel from the YouTube homepage with a single click, and the video disappears within 5 seconds
- **SC-002**: A user can create a new category, add channels to it, and verify those channels appear in the "All" list — all within 30 seconds
- **SC-003**: A user can open the configuration screen, navigate between tabs, sort channels by name, handle, or ID, and delete entries — without errors
- **SC-004**: The channel opener bookmarklet opens all channels in a category in separate browser tabs within 3 seconds of clicking the category name
- **SC-005**: When a category is deleted, orphaned channels are automatically removed from the "All" list and non-orphaned channels are retained

## Assumptions

- The userscript runs in Tampermonkey (or compatible userscript manager) on desktop Chrome/Firefox/Edge browsers.
- Mobile YouTube is out of scope for v1.
- User data is stored locally in the browser using the userscript manager's storage APIs — no server-side storage or cloud sync.
- The script observes dynamically loaded content on YouTube and processes new video elements as they appear.
- YouTube's basic DOM structure for video thumbnails remains stable enough for reliable channel name extraction.
- The "All" category is hidden from the category list UI — channels cannot be directly added to or removed from "All" by the user; it is automatically managed. "All" can never be deleted.
- The "Block" category can be deleted by the user; deletion triggers an undo prompt with a brief timeout.
- Duplicate channel prevention is based on channel id, not channel name.
- The "Block" category does not appear in the channel opener bookmarklet's category list (blocked channels should not be mass-opened).
