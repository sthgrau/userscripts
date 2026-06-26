# Quickstart: YouTube Channel Manager

## Prerequisites

- Tampermonkey (recommended) or Violentmonkey extension installed in your browser
- The compiled userscript file at `dist/youtube-channel-manager.user.js`

## Installation

1. Open the raw userscript URL or local file in your browser
2. Tampermonkey will detect it and show an installation dialog
3. Review the `@grant` permissions and click **Install**
4. The script is now active on `https://www.youtube.com/*`

## Validation Scenarios

### Scenario 1: Block a Channel

1. Navigate to `https://www.youtube.com/`
2. Find a video thumbnail and locate the channel name
3. A ⛔ (prohibited) emoji link should appear next to it
4. Click the ⛔ link
5. The video should disappear within 5 seconds
6. Refresh the page — that channel's videos should no longer appear

### Scenario 2: Create a Category and Add a Channel

1. Click the configuration bookmarklet (⚙️)
2. The configuration screen opens with a "Categories" tab
3. Click "Add Category" and enter "Tutorials"
4. A new "Tutorials" tab appears
5. Navigate to a YouTube video, click the 📜 (scroll) emoji next to the channel name
6. A popup shows available categories; click "Tutorials"
7. Open the configuration screen again — "Tutorials" tab shows the channel
8. The "All" list (verifiable by checking aggregate in debug view) also contains this channel

### Scenario 3: Open Channels from Bookmarklet

1. Add several channels to a category (e.g., "Music")
2. Click the channel opener bookmarklet (📜)
3. A list of categories appears; click "Music"
4. All channels in the "Music" category open in separate tabs

### Scenario 4: Delete a Category

1. Create a category with a few channels
2. In the configuration screen, select the category and press Delete
3. If any channels were only in that category, they are removed from "All"
4. The category and its ManagedList tab disappear

### Scenario 5: Delete Block Category (with Undo)

1. Add channels to the Block list
2. In the configuration screen, select "Block" and press Delete
3. An undo prompt appears
4. Wait for the timeout — Block list and all blocked channels are removed, blocking stops
5. (To test undo: delete again and click undo within the timeout period)

## Expected Outcomes

| Scenario | Expected Result |
|----------|----------------|
| 1 | Blocked channel videos hidden from homepage/suggestions |
| 2 | Channel appears in the selected category's ManagedList |
| 3 | All category channels open in separate browser tabs |
| 4 | Category removed, orphaned channels cleaned from "All" |
| 5 | Block list deleted with undo safety; blocking stops |

## Troubleshooting

- **Bookmarklets don't work**: Ensure the userscript is active on YouTube. Re-add bookmarklets after script update.
- **Channels not hiding**: Check that the channel is in the Block list via the configuration screen. YouTube may take a few seconds to process dynamically loaded content.
- **Configuration screen won't open**: The script must be running on a YouTube page (`https://www.youtube.com/*`).
- **Storage errors**: Clear the script's storage via Tampermonkey dashboard → Storage tab for this script.
