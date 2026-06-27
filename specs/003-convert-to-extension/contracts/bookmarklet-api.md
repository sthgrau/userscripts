# Bookmarklet Interface Contract

## Purpose

Bookmarklets run in the page context and communicate with the extension's content script via `window.postMessage`. The content script listens for messages and dispatches the corresponding action.

## Message Protocol

The content script registers a `message` event listener on `window`. Bookmarklets dispatch messages with the following format:

```typescript
interface BookmarkletMessage {
  source: string      // Must be "ytChannelManagerBookmarklet"
  action: string      // The action to perform
}
```

## Supported Actions

| Action | Trigger | Behavior |
|--------|---------|----------|
| `openConfig` | Bookmarklet click | Opens the extension popup programmatically (or alerts the user) |
| `toggleBlock` | Bookmarklet click | If a channel is visible on the current page, adds it to the Block list and hides the video |
| `showPicker` | Bookmarklet click | Shows a modal list of non-Block categories; on click, opens all channels in that category in new tabs |

## Bookmarklet Code

### Open Config Popup

```javascript
javascript:(function(){window.postMessage({source:'ytChannelManagerBookmarklet',action:'openConfig'},'*')})()
```

### Block Current Channel

```javascript
javascript:(function(){window.postMessage({source:'ytChannelManagerBookmarklet',action:'toggleBlock'},'*')})()
```

### Channel Picker

```javascript
javascript:(function(){window.postMessage({source:'ytChannelManagerBookmarklet',action:'showPicker'},'*')})()
```

## Behavior Contract

| Method | Behavior |
|--------|----------|
| `openConfig` | Shows an alert instructing the user to click the extension toolbar icon to open the popup |
| `toggleBlock` | Scans the page for the first visible channel name, adds it to the Block list in `chrome.storage.sync`, hides the containing video element |
| `showPicker` | Reads categories from `chrome.storage.sync`, renders a modal overlay on the page listing non-Block categories; clicking a category opens all its channels in new tabs via `window.open()` |

## Error Handling

If the content script is not loaded (e.g., not on YouTube), the `message` event handler is never registered and the bookmarklet silently fails. Users should verify they are on a YouTube page.
