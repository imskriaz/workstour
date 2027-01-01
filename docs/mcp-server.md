# Works Tour MCP Server (`workstour-mcp`)

Pure Node.js stdio Model Context Protocol server (JSON-RPC 2.0, protocol `2024-11-05`, zero extra npm dependencies) that gives agents token-saving read, reply, update, moderation and auto-trigger webhook access across Works Tour.

Every agent write, post, comment, reaction, message, doc reference, feedback reply and moderation note executes cleanly as **`system`** (rendered as a non-linked **System** badge in the Library and Community UI).

## Quick Start

```powershell
# Local live Redis-backed database (matches running dev/prod data)
$env:PARK_DATABASE_URL="redis://127.0.0.1:6379"
npm run mcp

# Or load from an env file
$env:PARK_ENV_FILE=".env.local"
npm run mcp

# Optional read-only safety lock (blocks all mutations)
$env:MCP_READ_ONLY="1"
npm run mcp
```

Supports both newline-delimited JSON-RPC and `Content-Length:` framed stdio transports.

## Client Configurations

### Antigravity / Cursor / Claude Desktop (`mcpServers`)

```json
{
  "mcpServers": {
    "workstour": {
      "command": "node",
      "args": ["c:/Projects/tour/server/mcp-server.js"],
      "env": {
        "PARK_ENV_FILE": "c:/Projects/tour/.env.local",
        "PARK_DATABASE_URL": "redis://127.0.0.1:6379"
      }
    }
  }
}
```

### Codex (`config.toml`)

```toml
[mcp_servers.workstour]
command = "node"
args = ["c:/Projects/tour/server/mcp-server.js"]
env = { PARK_ENV_FILE = "c:/Projects/tour/.env.local", PARK_DATABASE_URL = "redis://127.0.0.1:6379" }
```

## Token-Saving Docs Workflow

1. Call `docs_search` with `snippets: false` first to list matching slugs with line counts at minimal token cost.
2. Call `docs_headings` on the chosen slug to read only the heading TOC with line numbers.
3. Call `docs_read` with `startLine` and `endLine` to pull only the relevant section.
4. Use `docs_write` (`write` | `append`) to update markdown strictly inside `docs/`.
5. Use `docs_add_reference` to attach a citation, URL, or base64 file as `system`.

## Tool Groups

- **Meta**: `mcp_capabilities`
- **Docs**: `docs_search`, `docs_headings`, `docs_read`, `docs_write`, `docs_add_reference`
- **Status board**: `status_overview`, `status_tasks`, `status_campuses`, `status_checks`, `status_processes`, `status_teaching`, `status_note`
- **Library & products**: `library_summary`, `library_search`, `library_get_item`, `products_list`, `product_get`
- **Wiki discussions**: `wiki_list`, `wiki_post`, `wiki_reply`, `wiki_update`, `wiki_delete`
- **Users & profiles** (safe fields only — `salt`, `hash`, `email`, `phone` never exposed): `users_list`, `user_get`, `user_update_profile`
- **Community** (exact UI schemas, reactions `👍`, `❤️`, `🔥`, `💡` or aliases `like`/`love`/`fire`/`idea`): `community_list`, `community_create`, `community_update`, `community_delete`, `community_interact`, `community_reply`, `group_manage`
- **Feedback & safe settings** (secret/API-key/password keys blocked): `feedback_list`, `feedback_update`, `feedback_reply`, `settings_get`, `settings_set`
- **Auto-trigger hooks & event queue**: `events_poll`, `events_ack`, `hook_status`, `hook_configure`, `hook_test`

## Auto-Trigger Hooks (Webhook + Polling Queue)

Whenever a visitor or member creates or updates a **Library discussion/reply/edit/media**, **feedback entry**, **feed post/comment/reply/reaction/flag**, **article/comment**, **group**, or **message**, Works Tour appends a compact event to the bounded `MCP_EVENT_LOG` ring buffer (last 200 items, zero DB migrations) and optionally fires a non-blocking HTTP `POST` webhook.

Events emitted by `system` are skipped by default to prevent infinite reply loops.

### Configure via Environment Variables

```env
PARK_MCP_HOOK_ENABLED=1
PARK_MCP_HOOK_URL=https://your-agent-hook.example.com/workstour
PARK_MCP_HOOK_SECRET=replace-with-random-secret
PARK_MCP_HOOK_EVENTS=wiki.*,feedback.created,post.*,article.*,message.created,feed.comment,feed.reply
```

Or configure dynamically at runtime via MCP tool `hook_configure` and verify with `hook_test`.

### Webhook Headers & Verification

- `X-WorksTour-Event`: event type (e.g. `wiki.created`, `feedback.created`, `post.comment`)
- `X-WorksTour-Event-Id`: unique event ID (`EV-...`)
- `X-WorksTour-Timestamp`: ISO-8601 timestamp
- `X-WorksTour-Signature`: `sha256=<hex HMAC-SHA256 of raw JSON body>` (when secret is set)

Agents without an HTTP receiver can poll `events_poll({ afterSeq })` and advance the saved cursor with `events_ack({ seq })`.

## MCP Resources

- `workstour://status/overview`
- `workstour://library/summary`
- `workstour://docs/index`
- `workstour://events/recent`
