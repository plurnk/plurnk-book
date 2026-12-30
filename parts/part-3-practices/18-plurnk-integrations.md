<a id="sec-plurnk-integrations"></a>

# Chapter 18: Plurnk Integrations

<a id="sec-web-and-multimodal-uris"></a>

## 18.1 Native Web, SSE, WebSocket, and Multimodal URIs

Because URLs are first-class addresses inside Plurnk's URI namespace ([§5.2 (*Everything Is a URI*)](../part-2-paradigms/05-the-plurnk-primitives.md#sec-everything-is-a-uri)), a session never needs a third-party "fetch" plugin—or a `curl` shell escape—to talk to the open web.
The built-in `http(s)://` and `ws(s)://` schemes map REST endpoints, W3C Server-Sent Event streams, full-duplex WebSockets, documentation sites, and multimodal media straight onto `read`, `find`, `send`, `edit`, and `kill` ([Table 18.1](#tbl-web-scheme-verbs))—working identically even in hardened `PLURNK_EXECS_ONLY=` deployments where host shell execution is completely disabled ([§17.4 (*Outbound Network, Filesystem, and Subprocess Confinement*)](17-auth-security-and-hardening.md#sec-host-confinement)).

| Operation | `http://` & `https://` | `ws://` & `wss://` | Effect Class |
| :--- | :--- | :--- | :--- |
| **`read`** | `GET` (or slice active `102` SSE stream / fresh cache) | Open socket with optional `headers` (`102`), or slice live `#messages` | `read` |
| **`find`** | `GET` if needed (or query live `102` SSE / cached entry) | Query accumulated `#messages` frames across all 6 dialects | `read` |
| **`send`** | `POST` body (or `PATCH` via `headers[":method"]`) | Propose & transmit one outbound UTF-8 text frame | `host` (`202`) |
| **`edit`** | `PUT` whole resource (or `PATCH` via `headers[":method"]`) | Propose & transmit one outbound UTF-8 text frame | `host` (`202`) |
| **`kill`** | Cancel live fetch/SSE or drop cache (`remote: true` → `DELETE`) | Close active WebSocket cleanly (`1000`) | `read` (`DELETE` is `host`) |

<a id="tbl-web-scheme-verbs"></a>
*Table 18.1: Native web protocol operations across `http(s)://` and `ws(s)://`*

### 18.1.1 REST, Content Negotiation, Caching, and `PATCH`

Every `http(s)://` entry separates transport metadata from content across three channels: `#body` (the origin payload), `#header` (HTTP status, response headers, fetch timestamp, and cache disposition), and `#readable` (a clean Markdown or facts projection whenever the raw format differs from readable prose).

When a session reads a web URL without custom `Accept` headers, Plurnk negotiates `Accept: text/markdown, text/html;q=0.9, */*;q=0.1`—accepting origin Markdown in a single trip when served, or projecting HTML locally into `#readable` while preserving the raw HTML in `#body`.
Alongside the requested page, Plurnk opportunistically probes `<origin>/llms.txt` once per hour (`PLURNK_SCHEMES_HTTP_LLMS_TXT=1`, quiet on `404`), rewrites GitHub `blob` URLs to raw byte transport automatically, and revalidates cached `GET` entries using RFC 9111 `ETag` and `Last-Modified` conditional requests (`PLURNK_SCHEMES_HTTP_TTL_MS`).

Mutating calls (`POST` via `send`, `PUT` via `edit`, `PATCH` via `:method`, and remote `DELETE` via `kill` with `remote: true`) always gate as `host` Proposals (`202`) while keeping `Authorization` headers out of durable cleartext Proposal metadata:

```js
plurnk.edit({
  path: "https://repo.example.org/api/v1/repos/ops/deploy/issues/42",
  headers: {
    ":method": "PATCH",
    "Authorization": "Bearer ghp_example",
    "Content-Type": "application/merge-patch+json"
  },
  text: "{\"state\":\"closed\"}"
})
```

### 18.1.2 Method-Symmetric Server-Sent Events and Full-Duplex WebSockets

Streaming web protocols work without inventing non-standard URI schemes:

- **W3C Server-Sent Events (`Content-Type: text/event-stream`):** Whether opened by `read` (`GET`) or `send` (`POST`—common across streaming LLM APIs, GraphQL-over-SSE, and RPC streams), any response carrying `Content-Type: text/event-stream` disarms finite fetch timeouts, returns `102`, and types `#body` as `application/jsonl`—appending one lossless record (`{"event":"...","id":"...","data":"..."}`) per dispatched SSE event. While the stream stays open, subsequent `read` calls (such as `range: "-10,-1"`) and `find` queries (including `$` JSONPath filters over `event`, `id`, or `data`) inspect the live accumulated feed in place without reconnecting, and local `kill` aborts the stream cleanly.
- **Authenticated WebSockets (`ws://` and `wss://`):** Calling `read` on a `wss://` URL accepts opening handshake `headers` (`Authorization`, `X-API-Key`, `Sec-WebSocket-Protocol`), storing only a SHA-256 header fingerprint so credentials never leak into logs. Once open (`102`), inbound text frames accumulate in `#messages` where subsequent `read` and `find` calls slice or search them without opening a second socket; `send` or `edit` proposes outbound frames (verifying the socket is still open both before proposing and on approval), and `kill` closes the connection:

```js
// Open an authenticated SSE or WebSocket stream, then query it live:
plurnk.read({
  path: "https://ci.example.org/events",
  headers: { "Authorization": "Bearer tok_ci_read" }
})
plurnk.find({
  path: "https://ci.example.org/events",
  pattern: "$[?(@.event == 'build.failed')]"
})
```

### 18.1.3 Multimodal `#readable` Projections and Native Media Attachments

Reading non-Markdown formats—whether from disk, `workspace:///`, `skill://`, or `https://`—automatically populates `#readable` and structural search channels (`$` JSONPath and `//` XPath) through Plurnk's mimetype pipeline:

- **Structured documents & reports:** HTML pages project clean article Markdown; Jupyter notebooks (`.ipynb`) render ordered Markdown and language-fenced code cells with ANSI-stripped execution outputs; and OASIS SARIF 2.1.0 security scans (`.sarif`, `.sarif.json`) project compact per-run finding summaries with `1`-based file/line coordinates while keeping raw JSON queryable via JSONPath.
- **Images, PDFs, and audio:** Binary headers validate magic bytes within `PLURNK_MIMETYPES_BINARY_INPUT_MAX_BYTES`, projecting concise facts into `#readable` (`PNG image, 1280x720 px, 94820 bytes` plus extracted EXIF metadata; `PDF document, 12 pages, 418200 bytes`; audio format and duration in seconds). Better yet, when the active model route supports native vision, audio, or PDF input, `read` snapshots the original bytes by SHA-256 and attaches the native media part alongside the receipt on subsequent turns—until the model retires that `read` row with `kill log:///...` to reclaim context budget.

<a id="sec-outbound-mcp"></a>

## 18.2 Outbound MCP: Attaching External Tool and Data Servers

When an integration needs stateful credentials, database pools, or domain-specific mutations, attach it as an outbound **Model Context Protocol (`MCP`)** server (`stdio` subprocesses supervised by a per-workspace watchdog, or `streamable-http` remotes with strict redirect refusal so credentials never follow a `302` to another host).

Definitions resolve by server alias (`[a-z][a-z0-9_-]*`) across an eight-layer precedence stack—from live workspace and service `plurnk mcp` overrides down through `PLURNK_MCP_<alias>` environment JSON, project `.agents/mcp.json` and `.agents/mcp.d/*.json` drop-ins, and XDG user/global `~/.config/plurnk/mcp.json` and `~/.agents/mcp.json` files:

```sh
# Browse the public (or private enterprise) MCP Registry:
plurnk mcp discover postgres

# Attach a remote HTTP MCP server with OAuth 2.1 or per-server secrets:
plurnk mcp add forge https://forge.example.org/mcp --oauth
plurnk mcp oauth forge

# Or store an encrypted secret isolated strictly to one MCP alias:
plurnk mcp secrets set forge FORGE_TOKEN=sec_example_value
```

Per-server secrets (`secrets-<alias>.enc`, `0600` AES-256-GCM outside SQLite) expand `${FORGE_TOKEN}` inside that server's `headers`, `args`, or `env` without ever exposing the secret to sibling MCP servers, `sh`/`js`/`python3` subprocesses, or `plurnk share` digests—and automatically protect that server definition against model-authored reconfiguration (`403`).

Attaching ten MCP servers with forty tools apiece would cripple a conventional tool-list prompt, so Plurnk projects every attached server **lazily into the workspace URI tree**:

- **Compact menus & on-demand schemas:** Turn 0 sees only a one-line server summary in `mcp:///*.md`. When a session needs `<server>`, it reads `mcp:///<server>.md` for compact invocation signatures and inspects `mcp:///<server>/<tool>.json` only when complex nested input schemas require it. Tools annotated `readOnlyHint: true` classify as `read` effects; all other tools classify as `host` effects; and tool outputs keep clean text/JSON in `#body` alongside the raw protocol envelope in `#json` (narrowable per server via `PLURNK_MCP_<alias>_TOOLS`).
- **Resources, prompts, verified skills, and live events:** Non-tool capabilities mount under `<server>:///`—`<server>:///resources/<encoded-uri>` (with live cache invalidation or passive stream updates on subscribable servers), `<server>:///prompts/<name>`, SHA-256-verified SEP-2640 skills at `<server>:///skills/<name>/SKILL.md` (activated declaratively via `PLURNK_MCP_<alias>_SKILLS`), and SEP-3415 event streams at `<server>:///events/<topic>` feeding `schedule:///` `--on` triggers ([§15.4 (*Event-Driven Automation with URI Triggers*)](15-plurnk-notifications.md#sec-uri-event-triggers)).
- **Tasks, elicitations, and causal `_meta`:** Long-running MCP `io.modelcontextprotocol/tasks` handles and mid-call `input_required` form/URL elicitations route straight onto the owning client's review UI, while outbound calls stamp unforgeable `params._meta` (`plurnkWorkspace`, `plurnkSession`, `plurnkActors`) so downstream enterprise MCP servers know which workspace and verified human actors originated the call.

<a id="sec-inbound-mcp"></a>

## 18.3 Symmetrical Inbound `/mcp`: Plurnk as an MCP Server

Plurnk's MCP architecture is completely symmetrical: in addition to consuming external MCP servers, every HTTP-enabled `plurnk-service` daemon mounts **`/mcp[/<workspace>[/<session>]]`** as a standard Streamable HTTP MCP server ([Figure 18.1](#fig-mcp-symmetry)).

<a id="fig-mcp-symmetry"></a>

```mermaid
flowchart TD
    IDE["External IDE or MCP Host"] -->|"POST /mcp/ws/specialist"| IN["Inbound /mcp Server (send, Tasks, Skills, Events)"]
    PEER["Peer Plurnk Daemon"] -->|"WAG / OAuth Streamable HTTP"| IN
    IN --> VM["Plurnk Workspace & Persona Session"]
    VM -->|"Per-workspace Watchdog"| STDIO["Local stdio MCP Servers"]
    VM -->|"OAuth / ID-JAG / WAG"| HTTP["Remote Streamable HTTP MCP"]
```

*Figure 18.1: Symmetrical inbound /mcp and outbound MCP composition across peer daemons, IDEs, and domain tools.*

External IDEs, orchestrators, and even *peer Plurnk daemons* can mount a workspace—or a single persona-bound specialist session—as a standard MCP server, with capability scopes shaping what appears on the wire ([Table 18.2](#tbl-inbound-mcp-routes)).

| Route & Caller Scope | Tools Exposed | Resources & Extensions Exposed | Primary Architectural Pattern |
| :--- | :--- | :--- | :--- |
| **`/mcp/<ws>`** with `entries:read` or `files:read` *(no `session`)* | None (`[]`) | `workspace:///`, `skill://`, SEP-2640 skills, file-change events | Zero-token shared knowledge, artifact, and skill server |
| **`/mcp/<ws>/<session>`** with `session:<ws>` *(no `entries:read`)* | `send` *(pinned to `<session>`)* | `skill://` & reply `resource_link`s (`workspace:///` hidden) | **Black-box specialist agent** with Persona `outputSchema` |
| **`/mcp/<ws>[/<session>]`** with `acp:<ws>` or `session` + `files:read` | `send` *(optional `session` arg when unpinned)* | `workspace:///`, `skill://`, `plurnk:///status.json`, Tasks, Events | Full workspace co-driver and live event subscriber |

<a id="tbl-inbound-mcp-routes"></a>
*Table 18.2: Inbound `/mcp` route and capability-scope matrix*

Look closely at that middle row in [Table 18.2](#tbl-inbound-mcp-routes)—**the black-box specialist pattern**:

1. Bind a session (say, `/mcp/funishments/gookie` or `/mcp/secops/auditor`) to a confined `PERSONA.md` declaring `description`, `scopes`, and an `output.schema.json` contract ([§13.3 (*Personas: Identity, Ceilings, and Actor Isolation*)](13-skills-personas-and-policy.md#sec-personas)).
2. Issue the calling client or peer daemon a `session:<workspace>` token *without* `files:read` or `entries:read`.
3. When the external MCP client discovers `/mcp/funishments/gookie`, `serverInfo` advertises the Persona's description and instructions, `tools/list` exposes a single `send` tool carrying the Persona's `outputSchema`, `workspace:///` internals stay completely hidden (`403`), long-running turns return stateless SQLite-backed `io.modelcontextprotocol/tasks` handles that survive daemon restarts, and `/mcp` never claims approval ownership (so untrusted external MCP callers can never self-approve `"review"` Proposals).

Mounting one Plurnk specialist workspace inside another Plurnk workspace takes four lines in `.agents/mcp.json`:

```json
{
  "mcpServers": {
    "auditor": {
      "type": "streamable-http",
      "url": "https://plurnk.example.org/mcp/secops/auditor",
      "authorization": { "type": "wag" }
    }
  }
}
```

Inbound `/mcp` also speaks the symmetrical SEP-3415 **MCP Events** extension (`events/poll`, `events/stream`, and `events/subscribe` outbound webhooks signed with Standard Webhooks `whsec_` HMAC-SHA256 secrets and DNS-pinned SSRF verification) across `workspace.file.changed`, `session.status.changed`, `session.message.created`, and `session.gate.opened`.

<a id="sec-editors-ci-and-connectors"></a>

## 18.4 Editors, CI Actions, and Ready-Made Connectors

Rounding out Plurnk's integration surface are three zero-glue connectors you can drop into daily engineering and team workflows today:

### 18.4.1 `ACPv2`-Native Editors (Zed, Neovim, and IDE Plugins)

Any editor or IDE plugin that speaks the Agent Client Protocol (`ACPv2`) connects straight into `plurnk-service` without an intermediate adapter by spawning `plurnk acp` (`stdio` NDJSON passthrough, [§10.5 (*Zero-Token Scripts, Subcommands, and ACP Passthrough*)](10-command-line-plurnk.md#sec-scripts-subcommands-acp)) or dialing `http://127.0.0.1:1066/acp` directly.
In Zed (`~/.config/zed/settings.json`) or a Neovim ACP plugin, point the agent command at `plurnk acp`:

```json
{
  "agent_servers": {
    "plurnk": {
      "command": "plurnk",
      "args": ["acp", "--session", "editor"]
    }
  }
}
```

Unlike standalone stdio agent binaries that die whenever you close an editor window, `plurnk acp` attaches your editor to a durable daemon workspace—meaning file edits stream native git-patch diffs into your editor buffer, `plan_update` items track multi-step progress from operation `aside` labels, and you can watch or approve the exact same `editor` session simultaneously from Plurnk Term or Plurnk Web.

### 18.4.2 GitHub, Gitea, and Forgejo CI Actions

For pull-request reviews, release gates, and automated triage in GitHub Actions or Gitea/Forgejo Actions, the official composite action (`plurnk/plurnk@v14`) bootstraps `plurnk`, stores provider keys in `config-secrets.enc`, runs a capability-attenuated prompt, and automatically exports a `plurnk share` forensic flight record if a check fails ([§16.3 (*Forensic Flight Records and `--requiem` Interviews*)](16-journaling-rollback-and-telemetry.md#sec-forensic-digests-and-requiem)):

```yaml
- uses: plurnk/plurnk@v14
  with:
    provider-env: |
      ANTHROPIC_API_KEY=${{ secrets.ANTHROPIC_API_KEY }}
      PLURNK_MODEL=anthropic/claude-sonnet-5-5
    scopes: files:read
    prompt: Check this diff against @SPEC.md for contract regressions.
    share-on-failure: artifacts/plurnk-digest
```

### 18.4.3 Turnkey Team Chat with `@plurnk/plurnkbot`

We examined `@plurnk/plurnkbot`'s internal `/acp` and Passive Stream architecture in [§14.4 (*Case Study: `@plurnk/plurnkbot` in Production*)](14-runtime-plurnk.md#sec-plurnkbot-case-study); running it in practice as a self-hosted Telegram connector requires zero public ingress ports:

```sh
export TELEGRAM_BOT_TOKEN="123456:your-bot-token"
export PLURNKBOT_OWNER_TGIDS="123456789"
npx @plurnk/plurnkbot
```

Out of the box, your private DM binds to your personal `#dm` workspace, private groups and Forum Topics map 1:1 onto isolated room workspaces and `#topic-<id>` sessions, ambient room chatter streams passively at zero token cost until `@mentioned`, and Proposal cards route strictly to the owner's private DM.
Enabling `PLURNKBOT_MCP_ENABLED=1` alongside `PLURNKBOT_MCP_TOKEN` additionally mounts a loopback MCP server (`http://127.0.0.1:3500/mcp` using `X-Plurnk-Workspace: ${PLURNK_WORKSPACE}`) so authorized sessions can proactively post messages, react, or organize forum topics right back through the bridge.

Everything in this chapter connected external tools, editors, CI pipelines, and chat rooms to `plurnk-service` over open wire protocols without modifying the daemon.
When you want to expand what the virtual machine *itself* natively understands—installing new language grammars and binary inspectors or authoring custom `mimetype`, `exec`, `scheme`, `provider`, and `module` packages—[Chapter 19: *Plurnk Plugins and Extensions*](19-plurnk-plugins.md#sec-plurnk-plugins) opens up Plurnk's plugin architecture.
