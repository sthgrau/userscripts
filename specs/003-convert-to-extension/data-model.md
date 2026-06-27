# Data Model: YouTube Channel Manager (Extension)

## Entities

### Channel

A YouTube channel identified by its permanent channel ID.

| Field | Type | Description | Example |
|-------|------|-------------|---------|
| id | string | Permanent YouTube channel ID (starts with UC) | `UC_x5XG1OV2P6uF5RyMPhVrA` |
| handle | string | YouTube handle with @ prefix | `@GoogleDevelopers` |
| name | string | Display name of the channel | `Google Developers` |

**Uniqueness constraint**: `id` is the primary key. No two Channel records may share the same `id`.

**Immutability**: Once created, `id` never changes. `handle` and `name` may be updated if re-entered by the user.

### Category

A named grouping that owns a ManagedList.

| Field | Type | Description | Example |
|-------|------|-------------|---------|
| name | string | Unique category name | `"Tutorials"` |

**Special categories**:
- `"All"` — Hidden from UI. Aggregates all channels from all non-Block categories. Cannot be deleted, renamed, or directly modified.
- `"Block"` — Visible in UI. Triggers video hiding on YouTube. Can be deleted with undo prompt.

**Uniqueness constraint**: Category names are case-sensitive and must be unique.

### ManagedList

A named list of Channel records that belongs to exactly one Category.

| Field | Type | Description |
|-------|------|-------------|
| category | string (FK) | The category name this list belongs to |
| channels | Channel[] | Ordered array of Channel records |

**Rules**:
- Every non-special Category has exactly one ManagedList with the same name.
- The "Block" category has exactly one ManagedList.
- The "All" category has no explicit ManagedList — it is computed by aggregating all channels from all non-Block ManagedLists, deduplicated by channel id.
- Deleting a Category also deletes its ManagedList.
- Orphaned channels (deleted from their last remaining list) are also removed from "All".

## Storage Schema (chrome.storage.sync)

Two top-level keys in `chrome.storage.sync`:

### Key: `channels` (dictionary)

```json
{
  "UC_x5XG1OV2P6uF5RyMPhVrA": {
    "handle": "@GoogleDevelopers",
    "name": "Google Developers"
  },
  "UC_XYZ1234567890abcdef": {
    "handle": "@example",
    "name": "Example Channel"
  }
}
```

**Size**: ~100-150 bytes per channel. Fits within 8KB per-item limit for up to ~500 channels.

### Key: `categories` (dictionary)

```json
{
  "Tutorials": {
    "channels": ["UC_x5XG1OV2P6uF5RyMPhVrA"],
    "created": "2026-06-26T12:00:00Z"
  },
  "Music": {
    "channels": ["UC_XYZ1234567890abcdef"],
    "created": "2026-06-26T12:30:00Z"
  },
  "Block": {
    "channels": [],
    "created": "2026-06-26T12:00:00Z"
  }
}
```

### Computed Views

| View | Derivation |
|------|-----------|
| All channels | Union of all `channels` arrays where category !== "Block", deduplicated by `id` |
| Non-Block categories | Object keys filtered to exclude "Block" |
| Available for popup | Object keys filtered to exclude "Block" and "All" |

### Storage Limits

| Limit | Value | Mitigation |
|-------|-------|------------|
| Total storage | 102KB | Monitor and warn on approaching limit; prune unused channels |
| Per-item (channels) | 8KB | Stores ~500+ channels before hitting limit |
| Per-item (categories) | 8KB | Stores ~100+ categories before hitting limit |
| Write operations | 120/60s | Batch category updates; avoid rapid repeated writes |

## State Transitions

### Category Lifecycle

```
[Created] → Active → [Deleted (with cascade)]
```

### Channel Lifecycle

```
[Added via YouTube categorize dropdown] → In ManagedList(s) → [Removed from last list] → Removed from "All"
[Added via popup "Add channel"] → In ManagedList(s)
[Added via Block button on YT page] → In Block list → [Block deleted] → Undo or permanent remove
```

### Block List Deletion

```
User clicks delete on Block in popup
  → Show undo prompt in popup
  → If undo within timeout: revert
  → If timeout expires: remove Block list and all its channels (orphans removed from All)
```

## Data Volume Estimates

| Item | Expected Max |
|------|-------------|
| Categories | 20-30 |
| Channels per list | 50-100 |
| Total channels | 500-1000 |
| Storage size | < 100KB (within sync quota) |
