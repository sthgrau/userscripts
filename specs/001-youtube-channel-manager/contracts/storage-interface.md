# Storage Interface Contract

## GM Storage Keys

| Key | Type | Purpose |
|-----|------|---------|
| `yt_cm_data` | JSON string | All categories and channel lists |
| `yt_cm_meta` | JSON string | UI state and preferences |

## Data Schema (yt_cm_data)

```typescript
interface StorageData {
  categories: string[]           // Ordered list of category names (excluding "All", including "Block")
  lists: Record<string, ChannelRecord[]>  // Keyed by category name
  version: number                // Schema version for migrations
}

interface ChannelRecord {
  id: string      // YouTube channel ID (UC...)
  handle: string  // YouTube handle (@handle)
  name: string    // Display name
}
```

## Computed Views

| View | Derivation |
|------|-----------|
| All channels | Union of all `lists[category]` where category !== "Block", deduplicated by `id` |
| Non-Block categories | `categories` filtered to exclude "Block" |
| Available for popup | `categories` filtered to exclude "Block" and "All" |

## GM API Contract

| API | Used For | Required |
|-----|----------|----------|
| `GM_getValue(key)` | Read storage | Yes |
| `GM_setValue(key, value)` | Write storage | Yes |
| `GM_deleteValue(key)` | Clear storage | Yes |
| `GM_notification(text)` | User feedback | Yes |
| `GM_openInTab(url)` | Open channel URLs | Yes |
| `GM_registerMenuCommand(name, fn)` | Bookmarklet registration | Yes |
