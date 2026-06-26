# Data Model: YouTube Channel Manager

## Entities

### Channel

A YouTube channel identified by its permanent channel ID.

| Field | Type | Description | Example |
|-------|------|-------------|---------|
| id | string | Permanent YouTube channel ID (starts with UC) | `UC_x5XG1OV2P6uF5RyMPhVrA` |
| handle | string | YouTube handle with @ prefix | `@GoogleDevelopers` |
| name | string | Display name of the channel | `Google Developers` |

**Uniqueness constraint**: `id` is the primary key. No two Channel records may share the same `id`.

**Immutability**: Once created within a ManagedList, `id` never changes. `handle` and `name` may be updated if the channel is re-fetched.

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

## Storage Schema (GM Storage)

Stored as two JSON keys under GM storage:

### `yt_cm_data`

```json
{
  "categories": ["Tutorials", "Music", "Block"],
  "lists": {
    "Tutorials": [
      {"id": "UC...", "handle": "@tutorials", "name": "Tutorial Channel"}
    ],
    "Music": [
      {"id": "UC...", "handle": "@music", "name": "Music Channel"}
    ],
    "Block": [
      {"id": "UC...", "handle": "@spam", "name": "Spam Channel"}
    ]
  },
  "version": 1
}
```

### `yt_cm_meta`

```json
{
  "lastOpened": "2026-06-26T12:00:00Z",
  "showUnblocked": false
}
```

## State Transitions

### Category Lifecycle

```
[Created] → Active → [Deleted (with cascade)]
              ↓
         [Renamed] → ManagedList tab re-labeled
```

### Channel Lifecycle

```
[Added via YouTube categorize popup] → In ManagedList(s) → [Removed from last list] → Removed from "All"
[Added via config screen "Add channel"] → In ManagedList(s)
[Added via Block button] → In Block list → [Block deleted] → Undo or permanent remove
```

### Block List Deletion

```
User clicks delete on Block
  → Show undo prompt
  → If undo within timeout: revert
  → If timeout expires: remove Block list and all its channels (orphans removed from All)
```

## Data Volume Estimates

| Item | Expected Max |
|------|-------------|
| Categories | 20-30 |
| Channels per list | 50-100 |
| Total channels | 500-1000 |
| Storage size | < 1MB |
