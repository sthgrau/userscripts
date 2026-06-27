# Research: Convert YouTube Channel Manager to Browser Extension

## 1. Manifest V3 Structure

**Decision**: Use a single manifest.json with `content_scripts` for YouTube injection and `action` for the popup. No `background` service worker needed since both content script and popup access `chrome.storage.sync` directly.

**Rationale**: Manifest V3 requires a JSON manifest with explicit `host_permissions` and `permissions`. The content script runs on `youtube.com` via `matches` pattern. The popup is declared via `action.default_popup`. `storage` permission enables `chrome.storage.sync` access from both contexts.

**Alternatives considered**: Using a background script as a central message broker — unnecessary overhead when both contexts access storage directly.

## 2. chrome.storage.sync Data Organization

**Decision**: Store data in two structures:
- A single `channels` key containing a dictionary mapping UC IDs to channel metadata (handle, displayName) — stays within 8KB per-item limit for up to ~500 channels
- A `categories` key containing a dictionary mapping category names to arrays of UC IDs

**Rationale**: `chrome.storage.sync` has an 8KB per-item limit. Channel metadata is small (~100-150 bytes per channel). Storing all channels in one key maximizes space efficiency. Categories are small dictionaries. If the 8KB limit is approached, categories can be split into individual keys per category.

**Alternatives considered**: One key per category — wastes per-item quota slots. One key for everything — could exceed 8KB with large channel lists.

## 3. Content Script ↔ Popup Communication

**Decision**: The popup writes directly to `chrome.storage.sync`. The content script uses `chrome.storage.onChanged` listener to detect data changes and re-scan the page. No `tabs.sendMessage` messaging needed.

**Rationale**: `chrome.storage.onChanged` fires in all contexts (content script, popup, background) when storage is modified. This provides a natural reactive mechanism: whenever the popup saves changes, the content script on any YouTube tab is notified and re-processes visible channels.

**Alternatives considered**: `chrome.runtime.sendMessage` from popup to content script — works but requires knowing tab IDs and can fail if no YouTube tab is open. `storage.onChanged` is more robust.

## 4. Extension Icons

**Decision**: Generate minimal 16×16, 48×48, and 128×128 PNG icons programmatically (simple colored square with "YC" text or gear symbol) using a canvas-based script or placeholder approach.

**Rationale**: Chrome requires icons in `manifest.json` for the toolbar action and extension management page. Without icons, Chrome shows a generic puzzle piece. Minimal branded icons improve recognizability.

**Alternatives considered**: Downloading icons — violates the zero-network-call principle. SVG-to-PNG conversion in a build script — acceptable approach for development.

## 5. Existing Code Adaptation Strategy

**Decision**: Port the existing userscript incrementally:
1. Create `manifest.json` with correct permissions and content script registration
2. Extract all YouTube page interaction (DOM scanning, link injection, block detection) into `content.js` — this is the bulk of the userscript, mostly reusable
3. Build `popup.html` + `popup.js` as a standalone config screen (redesign from injected overlay)
4. Replace `localStorage` calls with `chrome.storage.sync` API
5. Replace `alert()`/`confirm()` fallbacks with the same, unless the extension popup context allows native dialogs
6. Add `chrome.storage.onChanged` listener in content script for reactive re-scanning
7. Keep bookmarklet `window.postMessage` API unchanged

**Rationale**: The userscript's core logic (DOM selectors, MutationObserver, block hiding) is independent of packaging. Only the storage layer and config UI need significant rework.
