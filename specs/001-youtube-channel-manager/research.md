# Research: YouTube Channel Manager

## YouTube DOM Selectors for Channel Extraction

### Video Watch Page (`youtube.com/watch`)

| Data | Selector | Notes |
|------|----------|-------|
| Channel name (single-creator) | `ytd-channel-name a` | Stable primary selector |
| Channel name (multi-creator) | `#attributed-channel-name a` | YouTube added this 2025-2026 for multi-channel videos; use both as fallback |
| Channel URL | `ytd-channel-name a` href attribute | Yields `/@handle` or `/channel/UC...` path |
| Channel handle | `#channel-handle yt-formatted-string` | Shows `@handle` text |
| Channel ID | Extract from `ytInitialPlayerResponse` JSON or channel URL | `<script>` tag contains `var ytInitialPlayerResponse = {...};` — parse `videoDetails.author` or `videoDetails.channelId` |

**Recommendation**: Use combined selector `#attributed-channel-name a, ytd-channel-name a` for channel name to handle both single and multi-creator videos.

### Homepage / Suggestions (`youtube.com/`, sidebar)

| Data | Selector | Notes |
|------|----------|-------|
| Channel name on thumbnail | `#meta a.yt-simple-endpoint.style-scope.yt-formatted-string` | Use `querySelectorAll` and index by position relative to thumbnail |
| Channel link | Same element's `href` attribute | Points to `/@handle` |
| Owner badge / verified | `ytd-badge-supported-renderer` within thumbnail container | Optional enhancement |

### Embedded JSON (ytInitialPlayerResponse)

Extracting `ytInitialPlayerResponse` via regex is more robust than CSS selectors for the watch page:
- Pattern: `var ytInitialPlayerResponse = ({.*?});` (non-greedy, anchored to `};`)
- JSON structure: `videoDetails.videoId`, `videoDetails.author`, `videoDetails.channelId`, `videoDetails.title`, `videoDetails.lengthSeconds`
- Fallback: Open Graph tags (`og:title`, `og:image`) or oEmbed endpoint

## Storage Architecture

### GM Storage Constraints
- `GM_setValue` / `GM_getValue` limit: typically 5-10MB per script in Tampermonkey
- Single script, single namespace — all data under one `GM_` prefix
- Data structure: JSON-serialized map of categories → channel arrays
- Channel structure: `{id: "UC...", handle: "@name", name: "Display Name"}`

### Recommended Storage Schema

```json
{
  "categories": ["Tutorials", "Music", "Block"],
  "lists": {
    "Tutorials": [
      {"id": "UC...", "handle": "@channel1", "name": "Channel One"}
    ],
    "Music": [
      {"id": "UC...", "handle": "@channel2", "name": "Channel Two"}
    ],
    "Block": [
      {"id": "UC...", "handle": "@blocked", "name": "Blocked Channel"}
    ]
  }
}
```

The "All" list is computed at runtime by aggregating all channels from all non-Block lists, deduplicated by channel ID.

## MutationObserver Pattern for YouTube

YouTube loads content dynamically (infinite scroll on homepage, auto-loading suggestions). Best practice:
- Use a single `MutationObserver` on the `ytd-app` element or `#contents` container
- Debounce handler (300-500ms) to batch process new elements
- Re-scan for channel links on each mutation batch
- Avoid observing the entire `document.body` — scope to relevant containers

## Bookmarklet Implementation

- Bookmarklets are `javascript:` URLs that execute in the page context
- Configuration screen: `javascript:(function(){...})()` that opens an overlay div
- Channel opener: `javascript:(function(){...})()` that shows a category picker then calls `window.open()` for each channel URL
- Storage for bookmarklet channel data must be accessible from bookmarklet context (GM APIs are not available in bookmarklets)
- **Resolution**: Bookmarklet code is injected by the userscript and stored in a global variable/namespace; the bookmarklet calls that global function
- Alternative: Use a dedicated HTML page stored in GM storage or generated as a data URI

## Key Decisions

- **Selectors**: Use CSS selector `#attributed-channel-name a, ytd-channel-name a` for watch page; use `#meta a.yt-simple-endpoint` for thumbnails
- **Storage**: JSON under single GM key for portability; split into `categories` and `lists` keys for partial updates
- **Deduplication**: By channel ID (`UC...`), case-sensitive exact match
- **Bookmarklet communication**: Userscript registers a global function (e.g., `window.__YTCategories`) that bookmarklets invoke
- **Error handling**: try/catch around all DOM queries and GM calls; fallback to `console.warn` if GM_notification unavailable
