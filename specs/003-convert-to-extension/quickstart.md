# Quickstart: YouTube Channel Manager (Extension)

## Prerequisites

- Chrome browser (version 88+)
- The extension source at `src/extension/`

## Installation (Load Unpacked)

1. Open Chrome and navigate to `chrome://extensions`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select the `src/extension/` directory from this repository
5. The extension "YouTube Channel Manager" appears in your extensions list
6. The extension icon appears next to the address bar

## Validation Scenarios

### Scenario 1: Extension Activates on YouTube

1. Navigate to `https://www.youtube.com/`
2. Open the browser console (F12 → Console tab)
3. You should see a startup banner: `YouTube Channel Manager v1.0.0 loaded`
4. The extension icon in the toolbar should remain visible (it doesn't gray out on YouTube)

### Scenario 2: Block a Channel

1. Navigate to `https://www.youtube.com/`
2. Find a video thumbnail and locate the channel name
3. A ⛔ (prohibited) emoji link should appear directly to the right of the channel name
4. Click the ⛔ link
5. The video should disappear within 2 seconds
6. Refresh the page — that channel's videos should no longer appear

### Scenario 3: Create a Category and Add a Channel

1. Click the extension toolbar icon to open the popup
2. The popup shows a "Categories" tab
3. Click "Add Category" and enter "Tutorials"
4. A new "Tutorials" tab appears in the popup
5. Navigate to a YouTube video, click the 📜 (scroll) emoji next to the channel name
6. An inline dropdown lists the "Tutorials" category; click it
7. Open the popup again — "Tutorials" tab shows the channel
8. The "All" view (in the popup) also contains this channel

### Scenario 4: Delete a Category

1. Create a category with a few channels
2. Open the popup, select the category and press Delete
3. If any channels were only in that category, they are removed from "All"
4. The category and its tab disappear from the popup

### Scenario 5: Delete Block Category (with Undo)

1. Add channels to the Block list
2. Open the popup, select "Block" and press Delete
3. An undo prompt appears in the popup
4. Wait for the timeout — Block list and all blocked channels are removed, blocking stops
5. (To test undo: delete again and click undo within the timeout period)

### Scenario 6: Bookmarklet

1. Open the console on YouTube — bookmarklet JavaScript URLs are printed
2. Create a browser bookmark with one of those URLs as the destination
3. Click the bookmark while on a YouTube page
4. The corresponding action (open popup, block channel, show picker) is triggered

## Expected Outcomes

| Scenario | Expected Result |
|----------|----------------|
| 1 | Console banner appears, extension active |
| 2 | Blocked channel videos hidden from homepage/suggestions |
| 3 | Channel appears in the selected category's ManagedList |
| 4 | Category removed, orphaned channels cleaned from "All" |
| 5 | Block list deleted with undo safety; blocking stops |
| 6 | Bookmarklet triggers the corresponding action |

## Troubleshooting

- **Extension doesn't load**: Verify `chrome://extensions` shows it enabled. Check for manifest errors on the extension card.
- **No ⛔ or 📜 links on YouTube**: Content script may not be running. Check console for errors. Verify `host_permissions` includes `https://www.youtube.com/*`.
- **Popup doesn't save data**: Open `chrome://extensions` → find the extension → "Inspect views: popup.html" to see console errors. Check for storage quota exceeded.
- **Blocks not working across devices**: Ensure Chrome sync is enabled and the extension has storage permission. Data syncs via `chrome.storage.sync` but may have propagation delays.
- **Channels not hiding**: Check that the channel is in the Block list via the popup. YouTube may take a few seconds to process dynamically loaded content.
- **Storage errors**: Open the popup, check for error messages. Clear extension data via `chrome.storage.sync` in DevTools (Application → Storage → chrome.storage.sync).
