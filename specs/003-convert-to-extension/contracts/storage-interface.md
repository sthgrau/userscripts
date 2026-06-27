# Storage Interface Contract

## chrome.storage.sync Keys

| Key | Type | Purpose | Per-Item Size |
|-----|------|---------|---------------|
| `channels` | `Record<string, {handle: string, name: string}>` | Channel metadata dictionary (keyed by UC ID) | ~100-150 bytes per channel; 8KB limit |
| `categories` | `Record<string, {channels: string[], created: string}>` | Category dictionary with channel ID arrays | ~50 bytes + ~25 bytes per channel; 8KB limit |

## Data Schema

### channels key

```typescript
interface ChannelsData {
  [channelId: string]: {
    handle: string   // YouTube handle (@handle)
    name: string     // Display name
  }
}
```

### categories key

```typescript
interface CategoriesData {
  [categoryName: string]: {
    channels: string[]   // Array of UC channel IDs
    created: string      // ISO 8601 timestamp
  }
}
```

## Computed Views

| View | Derivation |
|------|-----------|
| All channels | Union of all `categories[cat].channels` where `cat !== "Block"`, deduplicated by UC ID |
| Non-Block categories | `Object.keys(categories).filter(c => c !== "Block")` |
| Available for popup | `Object.keys(categories).filter(c => c !== "Block" && c !== "All")` |

## Storage API Usage

| API | Context | Purpose |
|-----|---------|---------|
| `chrome.storage.sync.get(['channels', 'categories'])` | Content script, Popup | Read all data |
| `chrome.storage.sync.set({categories: ...})` | Popup | Write category/channel updates |
| `chrome.storage.sync.set({channels: ...})` | Popup | Write channel metadata updates |
| `chrome.storage.onChanged.addListener` | Content script | React to data changes from popup |
| `chrome.runtime.lastError` | Content script, Popup | Handle storage write errors |

## Concurrency Notes

- `chrome.storage.sync.get` and `.set` are asynchronous. Always handle the callback or await the promise.
- Multiple tabs: `onChanged` fires in ALL content script instances across all YouTube tabs.
- Write conflicts: Last write wins. The popup is the single writer (content script only reads), so conflicts are unlikely.
- Quota exceeded: `chrome.runtime.lastError` is set on write failure. Show user-visible error in popup and preserve previous in-memory state.
