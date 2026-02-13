# Apple Reminders MCP Server

A clean, self-contained MCP (Model Context Protocol) server that connects Claude to Apple Reminders. No extra services, no cloud APIs — just a single local process that talks to Reminders.app via macOS automation.

## Requirements

- **macOS** (uses JavaScript for Automation / `osascript`)
- **Node.js 18+**
- First run will prompt for Automation permission in System Settings > Privacy & Security

## Setup

```bash
npm install
npm run build
```

## Configure for Claude Code

Add to your Claude Code MCP settings (`~/.claude/settings.json` or project `.claude/settings.json`):

```json
{
  "mcpServers": {
    "apple-reminders": {
      "command": "node",
      "args": ["/absolute/path/to/apple-reminders-mcp/build/index.js"]
    }
  }
}
```

Or if you prefer `npx` after a global install:

```json
{
  "mcpServers": {
    "apple-reminders": {
      "command": "npx",
      "args": ["-y", "apple-reminders-mcp"]
    }
  }
}
```

## Available Tools

| Tool | Description |
|---|---|
| `list_reminder_lists` | Get all your Reminders lists (names + IDs) |
| `get_reminders` | Get reminders from a specific list (filters completed by default) |
| `create_reminder` | Create a new reminder with title, notes, due date, priority |
| `update_reminder` | Update any field on an existing reminder |
| `complete_reminder` | Mark a reminder as done (or undo completion) |
| `delete_reminder` | Permanently delete a reminder |
| `search_reminders` | Search across all lists by text in title or notes |

## Tool Details

### list_reminder_lists

No parameters. Returns all lists with their `id` and `name`.

### get_reminders

| Param | Type | Required | Description |
|---|---|---|---|
| `listId` | string | yes | ID of the reminder list |
| `showCompleted` | boolean | no | Include completed reminders (default: false) |

### create_reminder

| Param | Type | Required | Description |
|---|---|---|---|
| `listId` | string | yes | ID of the list to add to |
| `name` | string | yes | Reminder title |
| `body` | string | no | Notes/description |
| `dueDate` | string | no | ISO 8601 date (e.g. `2026-02-15T15:00:00Z`) |
| `priority` | number | no | `0`=none, `1`=high, `5`=medium, `9`=low |
| `remindMeDate` | string | no | When to fire the alert (ISO 8601) |

### update_reminder

| Param | Type | Required | Description |
|---|---|---|---|
| `id` | string | yes | Reminder ID |
| `name` | string | no | New title |
| `body` | string | no | New notes |
| `dueDate` | string | no | New due date (ISO 8601) |
| `priority` | number | no | New priority |
| `remindMeDate` | string | no | New alert date (ISO 8601) |

### complete_reminder

| Param | Type | Required | Description |
|---|---|---|---|
| `id` | string | yes | Reminder ID |
| `completed` | boolean | no | `true` to complete, `false` to uncomplete (default: true) |

### delete_reminder

| Param | Type | Required | Description |
|---|---|---|---|
| `id` | string | yes | Reminder ID |

### search_reminders

| Param | Type | Required | Description |
|---|---|---|---|
| `query` | string | yes | Text to search for in titles and notes |
| `showCompleted` | boolean | no | Include completed reminders (default: false) |

## How It Works

The server uses **JavaScript for Automation (JXA)** — Apple's built-in JavaScript scripting layer — to communicate with Reminders.app through `osascript`. This means:

- No third-party native dependencies
- No iCloud API keys or authentication tokens
- No background daemons — the MCP server runs only when Claude needs it
- Direct local access to your Reminders data via macOS automation

## Priority Values

Apple Reminders uses these priority numbers:

| Value | Meaning |
|---|---|
| `0` | None |
| `1` | High (!!!) |
| `5` | Medium (!!) |
| `9` | Low (!) |

## Limitations

- **macOS only** — JXA is a macOS-specific technology
- **Tags** are not accessible via the scripting interface
- **Subtasks/sub-reminders** are not scriptable
- **Location-based reminders** require EventKit (not available via JXA)
- **List deletion** is unreliable via JXA (Apple limitation)

## Development

```bash
npm run dev     # Run directly with tsx (no build needed)
npm run build   # Compile TypeScript + copy JXA scripts
npm start       # Run the compiled server
```

## License

MIT
