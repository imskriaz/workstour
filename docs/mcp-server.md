# Works Tour MCP Server (`workstour-mcp`)

The Works Tour Model Context Protocol server runs over stdio using JSON-RPC 2.0. It gives agents access to project status, the Library, and the park's visitor and community records. Call `mcp_capabilities` for the configured database, read-only mode, and current tool groups.

Agent posts, replies, reactions, messages and document references use the `system` account, shown as **System** in the Library and Community.

## Quick Start

```powershell
# Isolated read-only session using in-memory records
$env:PARK_DATABASE_URL="memory"
$env:MCP_READ_ONLY="1"
npm run mcp

# Read the same Redis records as the local park
$env:PARK_DATABASE_URL="redis://127.0.0.1:6379"
npm run mcp

# To use the park's environment file in a fresh shell instead
$env:PARK_ENV_FILE=".env.local"
$env:MCP_READ_ONLY="1"
npm run mcp
```

Supports both newline-delimited JSON-RPC and `Content-Length:` framed stdio transports.

Leave `MCP_READ_ONLY=1` set when inspecting a running park. It blocks mutations, including Status record edits, starting browser audits, and webhook test delivery. Memory mode keeps visitor records for the current process. Status and the document index always read from the project directory.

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
        "PARK_DATABASE_URL": "redis://127.0.0.1:6379",
        "MCP_READ_ONLY": "1"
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
env = { PARK_ENV_FILE = "c:/Projects/tour/.env.local", PARK_DATABASE_URL = "redis://127.0.0.1:6379", MCP_READ_ONLY = "1" }
```

## Token-Saving Docs Workflow

1. Call `docs_search` with `snippets: false` first to list matching slugs with line counts at minimal token cost.
2. Call `docs_headings` on the chosen slug to read only the heading TOC with line numbers.
3. Call `docs_read` with `startLine` and `endLine` to pull only the relevant section.
4. Use `docs_write` (`write` | `append`) to update markdown strictly inside `docs/`.
5. Use `docs_add_reference` to attach a citation, URL, or base64 file as `system`.

## Tool Groups

| Group | Tools |
| --- | --- |
| Meta | `mcp_capabilities` |
| Docs | `docs_search`, `docs_headings`, `docs_read`, `docs_write`, `docs_add_reference` |
| Status | `status_overview`, `status_tasks`, `status_campuses`, `status_checks`, `status_processes`, `status_teaching`, `status_note`, `status_task_save`, `status_task_remove`, `status_check_save` |
| People | `inbox`, `activity_search`, `activity_visitors`, `world_messages`, `payments_list`, `payment_decide`, `user_set_role` |
| Project | `project_state`, `audits_list`, `audit_run` |
| Library | `library_summary`, `library_search`, `library_get_item`, `products_list`, `product_get` |
| Wiki | `wiki_list`, `wiki_post`, `wiki_reply`, `wiki_update`, `wiki_delete` |
| Users | `users_list`, `user_get`, `user_update_profile` |
| Community | `community_list`, `community_create`, `community_update`, `community_delete`, `community_interact`, `community_reply`, `group_manage` |
| Admin | `feedback_list`, `feedback_update`, `feedback_reply`, `settings_get`, `settings_set` |
| Hooks | `events_poll`, `events_ack`, `hook_status`, `hook_configure`, `hook_test` |

Use `inbox` to find unanswered messages, feedback, Library discussions, pending articles or wiki entries, flags, world reports, and payments. Each result group names the tool that handles it. `feedback_reply` saves the reply to the record and sends it to the member's inbox. Feedback from a signed-out visitor gets a saved reply with `delivered: false`. Use `wiki_update` to approve or reject a pending wiki entry, and `community_update` to publish or reject an article.

`activity_search` returns pages of log entries. Pass the last entry's `n` as `before` for older entries. `activity_visitors` summarizes the retained journal. Pass `username` for a visitor's floor visits and time spent. `world_messages` reads world conversations and reports.

`payments_list` shows only the last four characters of payment references. Call `payment_decide` and `user_set_role` with `ownerConfirmed: true` only after the owner authorizes that decision. The administration page manages the administrator role. Profile tools omit account salts, hashes, email addresses, and phone numbers. Settings tools block keys named for secrets and credentials.

Status is the one record of progress, shared by agents and people. `status_tasks` lists the open tasks, one short line each; give `id` for one task in full, or `all` for finished ones too. Save at each step. The open page shows it within seconds and the server needs no restart. Without the MCP server, `npm run status` does the same from a terminal.

Use `status_task_save` with the existing task ID to update individual fields. Use `status_task_remove` only to remove an erroneous entry. Record completed work with status `built`. `status_check_save` replaces the last record for a named check with the new result and evidence location. `project_state` reports the version, local work and release state. Use `audits_list` to find audit names and results, then pass selected names to `audit_run` to start a background browser audit.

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
