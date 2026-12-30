<a id="sec-appendix-isa"></a>

# Appendix A: ISA, CLI, and Slash-Command Quick Reference

<a id="sec-ref-envelope"></a>

## A.1 Wire Envelope, Statements, and Composer Sigils

Every model operation crosses the virtual machine through one constant tool envelope (`mcp`), which interactive clients also expose as shorthand statements:

```js
// Canonical wire envelope:
mcp({
  server: "plurnk",
  tool: "read",
  aside: "Inspect Archery requirements",
  arguments: { path: "skill://scouts/badges/archery/index.md" }
})

// Direct statement shorthand in Plurnk Term, Plurnk Web, or `plurnk script`:
plurnk.read({ path: "skill://scouts/badges/archery/index.md" }) // aside
```

| Composer Sigil | Behavior in Plurnk Term and Plurnk Web |
| :--- | :--- |
| `/command ...` | Execute a zero-token client or daemon administrative command |
| `<srv>.<tool>({...})` | Execute an MCP statement directly at zero model tokens (also via ```` ```mcp ```` fences) |
| `? <prompt>` | Force manual proposal review (`review` mode) for this loop (`?` alone shows `/help`) |
| `! <shell cmd>` | Run a host shell command passively in the workspace at zero model turns |
| `!! <shell cmd>` | Run a host shell command and submit its exit code and output into a model prompt turn |
| `: <message>` | Literal-prompt escape: send `<message>` verbatim without `/`, `!`, `?`, or `<srv>.` dispatch |
| `$<skill-name>` | Inline an explicit `$skill` reference inside a natural-language prompt |
| `@<path-or-id>` | Tab-complete and attach a workspace file path, or target an `@<gateId>` proposal handle |

<a id="tbl-ref-composer-sigils"></a>
*Table A.1: Interactive composer prefixes*

<a id="sec-ref-core-verbs"></a>

## A.2 Core Instruction Set and Built-In Tools

| Verb | Primary Arguments | Behavior and Turn Disposition |
| :--- | :--- | :--- |
| `note` | `text, path?` | Persist distilled conclusions, findings, and plans across turns |
| `find` | `path, pattern?` | List matching URIs/files or locate pattern match coordinates |
| `read` | `path, range?, pattern?` | Read full content, line/anchor slices, or pattern matches |
| `edit` | `path, text, range?, pattern?` | Create a resource or replace range, `@hash`, or pattern spans |
| `copy` | `from, to, range?, pattern?` | Copy resources, stream channels, or selected text/byte spans |
| `move` | `from, to, range?, pattern?` | Rename resources, relocate spans, or archive `log:///` entries |
| `kill` | `path, range?, pattern?` | Delete entries, stop running streams/children, or evict `log:///` receipts |
| `work` | `text, path?, persona?, scopes?` | Delegate a mission to a new or existing child `session://<name>` |
| `fork` | `text, path?, persona?, scopes?` | Clone the current session's log and `session://` scratch tree |
| `bare` | `text, model?, outputSchema?` | Run one stateless, toolless inference call and return its output |
| `wait` | `path?, timeout?` | Yield the turn until open streams, timers, or children settle |
| `send` | `text, path?, data?` | Stream a progress reply or message another session or stream |
| `done` | `text?, target?, data?` | Settle an Open Message cleanly (ends the loop when none remain) |
| `fail` | `text, target?, data?` | Settle an Open Message as failed |

<a id="tbl-ref-core-verbs"></a>
*Table A.2: The fourteen core verbs on the built-in `plurnk` server*

| Built-In Tool | Required Authority | Purpose |
| :--- | :--- | :--- |
| `sh`, `js`, `python3` | `exec` / `exec:<rt>` | Run stateful or one-shot host subprocesses (`exec:///` streams) |
| `question` | Session | Present structured single-select, multi-select, boolean, or text gates |
| `schedule` | `schedule:write` | Manage cron/RFC 5545 timers, `--step` macros, `--on` triggers, and tasks |
| `mcp` | `acp` (steward) | Discover, attach, enable, disable, or inspect outbound MCP servers |
| `skills` | `acp` (steward) | Discover, pin, replace, or toggle `SKILL.md` directories and MCP skills |
| `personas` | `acp` (steward) | Manage `PERSONA.md` roles, routing defaults, and capability ceilings |
| `members` | `acp` (steward) | Layer `+` inclusion and `!` exclusion globs over workspace file membership |
| `env` | `acp` (steward) | Manage `session`, `workspace`, or `service` environment overrides |
| `storage` | `acp` (steward) | Inspect SQLite/CAS footprint or reclaim unreferenced storage |

<a id="tbl-ref-subsystems"></a>
*Table A.3: Built-in host executors and workspace subsystem tools*

<a id="sec-ref-grammars"></a>

## A.3 Range, Pattern, URI, and Capability Grammars

| Range Form | Selection Meaning |
| :--- | :--- |
| `"N"` / `"-1"` / `"0"` | Single 1-based line `N`, last line `"-1"`, or prepend before line 1 (`"0"`) |
| `"N,M"` | Inclusive 1-based line span from line `N` through line `M` |
| `"SL,SC,EL,EC"` | Exact line-and-column character region (as returned by `find`) |
| `"@hash"` / `"@h1,@h2"` | Content-addressed gutter anchor (`read` output), resilient to line shifts |

<a id="tbl-ref-ranges"></a>
*Table A.4: Text `range` coordinates accepted by `read`, `edit`, `copy`, `move`, and `kill`*

| Sigil | Dialect | Example and Selection Semantics |
| :--- | :--- | :--- |
| *(none)* | Literal or glob | `"retry"` (substring/block) or `*retry*` (whole matching lines/paths) |
| `/` | ECMAScript regex | `/\bretry\b/i` (every regex match; `^` and `$` match line bounds) |
| `~` | SQLite FTS5 | `~"bow square"` (indexed full-text token and phrase occurrences) |
| `//` | XPath 1.0 | `//item`, `//item/text()`, or `//item/@id` on XML and HTML |
| `$` | JSONPath (RFC 9535) | `$.badges[?(@.eagleRequired==true)]` on JSON and deep projections |
| `&` | Symbol graph | `&fn` (defs), `&?fn` (defs + refs), `&<fn` (callers), `&>fn` (callees) |

<a id="tbl-ref-patterns"></a>
*Table A.5: The six unified `pattern` dialects*

| URI Scheme | Addressed Resource Plane |
| :--- | :--- |
| `file:///` *(or relative)* | Admitted workspace files on the host filesystem (root-jailed) |
| `workspace:///` | Workspace-shared virtual SQLite Extended Storage entries |
| `session://<name>/` | Per-session virtual scratch entries and `AGENTS.md` instructions |
| `log:///<L>/<T>/<S>` | Active working-memory receipts addressable by loop, turn, step, and tool |
| `ops://<hash>` | Immutable content-addressed operation payloads (`#patch`, `#stdout`, etc.) |
| `note://` / `reasoning://` | Immutable content-addressed notes and model reasoning monologues |
| `exec:///<id>` | Live or completed subprocess handles (`#stdin`, `#stdout`, `#stderr`) |
| `schedule:///rules/<id>` | Schedule definitions, `#review` obligation events, and run outcomes |
| `skill://<name>/` | Read-only Agent Skill and Deep Skill files, scripts, and EXIF figures |
| `persona://<name>/` | Workspace persona definitions (`PERSONA.md` and `output.schema.json`) |
| `mcp:///<server>` | Connected MCP tool catalogs and server-published resources |
| `acp://<actorId>` | Registered SCIM 2.0 human participants in `workspace.actors` |
| `http(s)://` / `ws(s)://` | Outbound web requests, `#readable` projections, live SSE, and WebSockets |

<a id="tbl-ref-uris"></a>
*Table A.6: Built-in URI schemes across the Plurnk address space*

| Capability Scope Token | Authority Granted (Evaluated as `Principal ⊓ Workspace ⊓ Session`) |
| :--- | :--- |
| `acp` / `acp:<ws>` | Unattenuated workspace steward authority (config, MCP, skills, actors) |
| `session` / `session:<ws>` | Connect/drive sessions without host/network I/O unless paired below |
| `actor` / `actor:<ws>` | Constrain principal strictly to their own `acp://<sub-id>` actor slice |
| `files:read`, `files:write` | Read or mutate admitted workspace files on disk (optional `:<ws>`) |
| `entries:read`, `entries:write` | Read or author virtual `workspace:///` entries (optional `:<ws>`) |
| `schedule:read`, `schedule:write` | Inspect or mutate workspace schedules and task statuses (optional `:<ws>`) |
| `exec` / `exec:<runtime>` | Spawn host runtime subprocesses (`sh`, `js`, or `python3`) |
| `mcp` / `mcp:<srv>[:<tool>]` | Call all connected MCP servers, one server, or one specific tool |
| `net:read`, `net:write` | Outbound `GET`/`HEAD` (`net:read`) or mutating HTTP/WebSocket traffic |
| `[]` (`--scopes ""`) | Hermetic zero-I/O pure reasoning ceiling |

<a id="tbl-ref-scopes"></a>
*Table A.7: Monotonic capability lattice tokens*

<a id="sec-ref-cli"></a>

## A.4 `plurnk` CLI Subcommands, Descriptors, and Exit Codes

| CLI Invocation | Purpose |
| :--- | :--- |
| `plurnk` *(TTY, no prompt)* | Open interactive Plurnk Term bound to `--term-session` (`session1`) |
| `plurnk [flags] "prompt"` | Run a one-shot prompt (combining positional args and piped `stdin`) |
| `plurnk daemon <cmd>` | Manage local `plurnk-service` (`start`, `stop`, `restart`, `reload`, `status`, `backup`) |
| `plurnk web [--app]` | Launch Plurnk Web in a browser, standalone app window, or `--print-url` |
| `plurnk acp` | Bridge `stdio` NDJSON `ACPv2` traffic 1:1 to `/acp` for editors |
| `plurnk read` / `find` | Read or search workspace URIs, files, or `L/T/S` coordinates at zero tokens |
| `plurnk log read` | Inspect structured session log rows (`--loop`, `--turn`, `--since`) |
| `plurnk workspace` / `session` | List, create, rename, fork, resume, or delete workspaces and sessions |
| `plurnk models` / `usage` | Query the `models.dev` catalog or window/daily token and USD summaries |
| `plurnk version` / `update` | Report client and connected daemon versions, or refresh the model catalog |
| `plurnk share [<dest>]` | Export a `sqlite` snapshot, `digest-tar` bundle, or Harbor `atif` trajectory |
| `plurnk script <file>` | Execute an MCP statement script directly and exit by worst op status |
| `plurnk render` / `completion` | Offline Markdown terminal formatter and `bash`/`zsh`/`fish` completions |
| `plurnk login` / `logout` | Perform browser OAuth 2.1 PKCE login or revoke stored daemon grants |
| `plurnk <family> ...` | Manage `mcp`, `skills`, `personas`, `members`, `actors`, `schedule`, `env`, `config`, `storage` |

<a id="tbl-ref-cli-subcommands"></a>
*Table A.8: Core `plurnk` command-line forms*

| Key CLI Flag | Effect (Mirrors `PLURNK_CLIENT_<FLAG_NAME>`) |
| :--- | :--- |
| `--workspace <name>`, `--session <name>` | Target workspace and session (attach-or-create) |
| `--model <sel>`, `--effort <lvl>` | Select durable model route/alias and reasoning effort |
| `--persona <name>` | Bind or clear (`none`) a workspace persona before the first loop |
| `--scopes <csv>` | Monotonically narrow session capabilities (`""` for zero-I/O) |
| `--system-prompt <text>` | Seed `session://<name>/AGENTS.md` (inline text or `@file`; conflicts with `--persona`) |
| `--output-schema <schema>` | Enforce JSON Schema 2020-12 (inline JSON or `@file`) on one-shot output |
| `--json` | Emit one structured JSON result envelope on `stdout` |
| `--auto`, `--yolo` | Conclude instead of parking on gates (`--auto`); auto-accept Proposals (`--yolo`) |
| `--max-turns <n>`, `--timeout-ms <ms>` | Enforce inference turn budget (exit `2`) or wall-clock deadline (exit `3`) |
| `--env-file[-if-exists] <path>` | Layer repeatable `.env` files into the client invocation cascade |
| `--share <dest>` | Export a digest or `.json` ATIF trajectory in `finally` (even on failure or cancel) |

<a id="tbl-ref-cli-flags"></a>
*Table A.9: High-frequency `plurnk` CLI flags*

| Descriptor or Exit Code | Contract |
| :--- | :--- |
| `fd 0` (`stdin`) / `fd 1` (`stdout`) | Piped input context (`fd 0`) and clean settled deliverable (`fd 1`) |
| `fd 2` (`stderr`) | Human-readable diagnostics and failure details |
| `fd 3` / `fd 4` *(opt-in)* | Live NDJSON event stream (`fd 3`) and raw UTF-8 reasoning (`fd 4`) |
| Exit `0` | Loop or command settled cleanly |
| Exit `1` | Transport, authentication, scope refusal, or pre-loop failure |
| Exit `2` / Exit `3` | Hit `--max-turns` budget (`2`) or cancelled / `--timeout-ms` expired (`3`) |
| Exit `4` / Exit `64` | Model `fail` settlement (`4`) or local CLI flag/usage error (`64`) |
| Exit `130` / Exit `143` | Interrupted by `SIGINT` or `SIGTERM` (cancels remote loop cleanly) |

<a id="tbl-ref-fds-exits"></a>
*Table A.10: Standard stream descriptors and exit codes*

<a id="sec-ref-slash-commands"></a>

## A.5 Interactive Slash Commands

| Command Group | Slash Commands |
| :--- | :--- |
| **Navigation & Tree** | `/workspace [name]`, `/workspaces`, `/rename <name>`, `/title <text>`, `/session [name]`, `/sessions`, `/fork [name]`, `/parent` (`Alt-h`), `/enter` (`Alt-l`), `/older` (`Alt-j`), `/newer` (`Alt-k`) |
| **Inspection & Forensics** | `/loops`, `/loop [n]`, `/read <target>`, `/find <glob> [pat]`, `/rewind <cursor>`, `/share <dir>`, `/usage`, `/storage [cmd]` |
| **Models & Policy** | `/models [query]`, `/model [sel] [effort]`, `/child [sel]`, `/effort [lvl]`, `/persona [name]`, `/mode [policy]`, `/yolo` (`Shift-Tab`) |
| **Gates & Elicitations** | `/review`, `/approve @<id>`, `/accept @<id>`, `/reject @<id>`, `/edit @<id> <body>`, `/answer @<id> <json>`, `/cancel @<id>` |
| **Workspace Families** | `/config`, `/env`, `/mcp`, `/skills`, `/personas`, `/members`, `/actors`, `/schedule`, `/learn` |
| **Client & Auth** | `/help [verb]`, `/version`, `/copy [code]`, `/update`, `/logout`, plus Plurnk Term's `/theme`, `/editor`, `/import <path>`, `/script <path>`, and `/login` |

<a id="tbl-ref-slash-commands"></a>
*Table A.11: Interactive slash commands shared across Plurnk Term and Plurnk Web*
