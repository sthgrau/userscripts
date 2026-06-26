# Bookmarklet Interface Contract

## Purpose

Bookmarklets run in the page context and cannot directly call GM APIs. The userscript exposes global functions that bookmarklets invoke.

## Global API

The userscript registers the following on `window`:

```typescript
interface Window {
  __ytChannelManager: {
    /** Open the configuration screen overlay */
    openConfig(): void
    
    /** Show category picker, then open all channels in chosen category */
    openChannelPicker(): void
  }
}
```

## Bookmarklet Code

### Configuration Screen Bookmarklet

```javascript
javascript:(function(){if(window.__ytChannelManager){window.__ytChannelManager.openConfig()}else{alert('YouTube Channel Manager not installed')}})()
```

### Channel Opener Bookmarklet

```javascript
javascript:(function(){if(window.__ytChannelManager){window.__ytChannelManager.openChannelPicker()}else{alert('YouTube Channel Manager not installed')}})()
```

## Behavior Contract

| Method | Behavior |
|--------|----------|
| `openConfig()` | Opens the configuration screen overlay. If already open, brings it to focus. Does nothing if not on YouTube. |
| `openChannelPicker()` | Shows a modal list of non-Block categories. On click, calls `window.open(url)` for each channel in that category's list. Shift key → new window. Ctrl+Shift → private window (browser-dependent). |
