# Popup ↔ Content Script Contract

## Communication Pattern

The popup and content script do NOT use direct messaging (`chrome.tabs.sendMessage`). Instead, they coordinate through `chrome.storage.sync`:

```
Popup writes → chrome.storage.sync.set(...) → onChanged fires in content script → content script re-scans page
```

## Popup Responsibilities

1. Read/write `chrome.storage.sync` categories and channels
2. Provide the configuration UI (create/delete categories, add/remove channels, manage Block list)
3. Handle storage quota errors and display user-visible messages
4. No YouTube page interaction — only storage management

## Content Script Responsibilities

1. Listen to `chrome.storage.onChanged` for changes to `categories` or `channels` keys
2. On change: re-read storage, re-scan visible YouTube page elements, re-apply block filtering
3. Inject block/categorize links on channel names
4. Hide videos from blocked channels
5. Handle `window.postMessage` bookmarklet events
6. Print startup banner to console

## Data Flow

```text
User interacts with popup
  → Popup updates chrome.storage.sync
    → onChanged fires in content script (all YouTube tabs)
      → Content script re-reads storage
        → Re-scans visible channels
          → Injects/updates links
            → Hides blocked channel videos
```

## Error Handling

| Scenario | Popup Behavior | Content Script Behavior |
|----------|---------------|------------------------|
| Storage write fails (quota) | Show error message, revert UI to previous state | No change — storage not updated |
| Storage read fails | Show empty state with retry button | Degrade gracefully — no links injected until data available |
| Storage cleared externally | Detect on next read, initialize with defaults | Detect via onChanged, re-initialize |
