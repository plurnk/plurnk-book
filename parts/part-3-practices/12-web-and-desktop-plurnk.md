<a id="sec-web-and-desktop-plurnk"></a>

# Chapter 12: Web and Desktop Plurnk

<a id="sec-zero-state-browser-workbench"></a>

## 12.1 A Zero-State Browser Workbench

Point any modern browser at `http://127.0.0.1:1066/`—or run `plurnk web` from a terminal—and **Plurnk Web** opens directly onto your running daemon.
No separate frontend server starts up, no background bundler runs, and no browser database starts hoarding a second copy of your conversations.
Like Plurnk Term ([Chapter 11: *Terminal Plurnk*](11-terminal-plurnk.md#sec-terminal-plurnk)), Plurnk Web is a pure, stateless viewport served directly by `plurnk-service`: every workspace, session, stream, and pending review gate lives on the daemon, so you can start a refactor in Plurnk Term at your desk, close your laptop lid, and answer a pending Proposal from your phone browser on the couch without losing a beat.

From the command line, `plurnk web` meets you wherever you are working:

```bash
# Open the current folder's workspace (or a named session) in a browser:
plurnk web
plurnk web --workspace funishments --session badge-planner

# Open in a standalone chromeless desktop app window:
plurnk web --app

# Print the resolved workbench URL for scripts or remote SSH tunnels:
plurnk web --print-url --workspace funishments
```

Because Plurnk Web ships a complete Progressive Web App manifest and responsive layout that reflows cleanly down to narrow phone screens without horizontal scrolling, you can also install it straight to your desktop dock or mobile home screen from any browser.

Everything in Plurnk Web is organized around four clean, bookmarkable URL surfaces ([Table 12.1](#tbl-web-surfaces)) reachable from the top navigation bar.

| Surface | URL Pattern | What You Do There |
| :--- | :--- | :--- |
| **Search** | `/search` (`Ctrl+K` / `Cmd+K`) | Filter workspaces and nested parent-child session trees by text or status (`active`, `gated`, `failed`, `archived`) |
| **Chat** | `/~/<workspace>#<session>` | Drive live sessions, hop across bottom session tabs, review Proposals, and run slash commands or direct tool calls |
| **Files** | `/files/<workspace>` | Browse project files, preview Markdown/code/images, upload or download assets, and co-edit files live |
| **Settings** | `/settings/<section>` | Administer models, MCP servers, skills, personas, actors, file rules, environment variables, and schedules |

<a id="tbl-web-surfaces"></a>
*Table 12.1: The four primary surfaces of Plurnk Web*

Inside **Chat** (`/~/<workspace>#<session>`), Plurnk Web strikes a careful balance between conversational calm and power-user depth:

- **Readable conversation with inspectable work:** User prompts, non-operator actor messages (clearly badged and tinted so multiplayer rooms stay legible), and settled replies read like clean articles—complete with rendered mathematics, syntax-highlighted code, raster image attachments, and vector Mermaid diagrams. Working operations (`note`, `find`, `read`, `edit`, tool calls, and model reasoning) fold neatly into a compact pill strip at the top of each prompt that expands in place whenever you want to inspect the machinery.
- **Spreadsheet-style session tabs:** A bottom tab bar lists every active session in the workspace (grouping `work` and `fork` children directly beside their parent), letting you switch sessions instantaneously (`Alt+1` through `Alt+9`, `Alt+[`, `Alt+]`), open a new session (`Alt+N`), or archive finished tabs with `x`.
- **Full composer parity with Plurnk Term:** Every single habit from [Table 11.1](11-terminal-plurnk.md#tbl-composer-sigils) and [Table 11.2](11-terminal-plurnk.md#tbl-term-subsystem-families) carries over unchanged—`@path` file attachments, `$skill` bindings, `?` per-loop review, `!` and `!!` shell commands, `:` literal escapes, `<server>.<tool>(...)` expressions, ```` ```mcp ```` blocks, `/copy`, `/rewind`, and all subsystem slash commands—backed by a live keyboard-navigable autocomplete strip above the message box.
- **Visual Proposals and structured questions:** When a session pauses for consent or input, an inline review form presents semantic unified diffs (with **Accept**, **Reject**, and full-file/patch **Edit** before execution) alongside native form controls for schema-validated `question` prompts—settling across every open browser tab and terminal simultaneously the moment you submit.

<a id="sec-collaborative-files-and-roles"></a>

## 12.2 Live Collaborative Files and Role-Scoped Views

Shuttling read-only code snippets back and forth inside chat bubbles breaks down quickly once real documents or multi-file edits enter the picture.
Plurnk Web gives every project-backed workspace a dedicated **`Files`** workbench at `/files/<workspace>` where humans and sessions work on the exact same files on disk without stepping on one another.

Opening any file in `Files` starts in a lightweight **Read** view—rendering Markdown documents (with formatted math, tables, and diagrams), syntax-highlighted source code, and images immediately without popping up mobile keyboards or loading heavy editor machinery until you ask for it.
Each row in the directory tree displays the exact `members` rule that admitted the file into the workspace (such as `git:**` or `docs/**`), alongside controls for drag-and-drop folder uploads, new files and directories, renames, downloads, and deletions.

Click **Edit** (or **Split** on wide desktop screens for side-by-side Markdown authoring and live preview) and the file upgrades into a real-time collaborative editing room:

- **Multiplayer presence without manual save anxiety:** Multiple teammates connected to the same workspace see one another's named cursors and presence badges live, keep independent per-author `Ctrl+Z` / `Cmd+Z` undo histories, and flush changes cleanly to disk automatically (as well as immediately on `Ctrl+S` / `Cmd+S` or tab switches). When everyone stops typing, idle rooms rest quietly without holding open unnecessary background sockets.
- **Calm offline and concurrent conflict recovery:** If you edit a file while momentarily offline—or if a background agent session modifies the file while your tab was asleep—Plurnk Web reconciles non-overlapping changes automatically through a three-way merge. Only when two writers touched the exact same lines does it pause with a clear four-option banner: **Insert conflict markers**, **Show diff**, **Keep mine & save**, or **Discard mine & load latest**.

Even better, Plurnk Web reshapes its entire chrome around the connected user's permissions ([§6.3 (*Proposals and Capability Scopes*)](../part-2-paradigms/06-the-plurnk-subsystems.md#sec-proposals-and-scopes)).
If you issue a `files:read` or `files:write` link to a collaborator who has no session-driving authority—say, inviting a co-leader in **Funishments** to review and co-edit merit-badge lesson plans without giving them access to prompt sessions or daemon settings—`Search`, `Chat`, and `Settings` disappear completely, presenting `/files/<workspace>` as a clean, distraction-free document portal.

<a id="sec-web-scoped-settings"></a>

## 12.3 Visual Administration Across Service, Workspace, and Session

Click **Settings** (or run a bare inspection command like `/models`, `/mcp`, or `/schedule` from the composer) and Plurnk Web opens `/settings/<section>`, replacing nested modal-dialog mazes with one centered containment bar at the top of the page:

```text
[ Service ]  >  [ Workspace v ]  >  [ Session v ]
```

Stepping left or right along that bar moves smoothly from daemon-wide defaults (`Service`), into one workspace (`Workspace`), and down into a single conversation (`Session`), keeping the active sub-tab selected wherever it applies:

- **Models and BYOK providers (`/settings/models`):** Browse, filter, and sort the model catalog by context window, input modalities (image, audio, PDF), and cost per million tokens; configure provider API keys or add custom OpenAI-compatible and local `llama-server` endpoints with encrypted credentials; and bind primary and `work` child model aliases at the service, workspace, or session level.
- **Personas and Workspace Actors (`/settings/personas`, `/settings/actors`):** Create or override `PERSONA.md` roles—including session `visibility` (`workspace` vs. `actor`), deterministic capability ceilings (`scopes`), active `skills` and `mcp` server selectors, and JSON output schemas—and manage the workspace's participant directory and `open` vs. `closed` admission policy visually.
- **MCP Servers, Skills, and File Rules (`/settings/mcp`, `/settings/skills`, `/settings/members`):** Attach `stdio` or Streamable HTTP MCP servers with guided Bearer-token, API-key header, or one-click OAuth 2.1 authentication (plus inline daemon egress policy hints whenever `publicOnly`, `httpsOnly`, or `hosts` ceilings are active); register shared `opt-in` Skills and MCP servers at `Service` or `Workspace` scope and toggle them per `Session`; and test `+` / `!` file membership globs with live match previews as you type.
- **Environment, Schedules, and Storage (`/settings/env`, `/settings/schedule`, `/settings/service`):** Inspect effective environment keys grouped by provenance (`Session`, `Workspace`, `Service`, `Host`, `Defaults`) with redacted secrets and inline `Override` / `Reset` buttons; build recurring prompt schedules, obligations, and schema-guided multi-step tool macros with live occurrence previews and execution receipt drawers; and check storage quota breakdowns or download consistent SQLite snapshots and diagnostic `share` archives straight to your machine.

<a id="sec-desktop-and-omarchy"></a>

## 12.4 Native Desktop Integration and `plurnk-omarchy`

Because Plurnk separates its daemon cleanly from its viewports, integrating Plurnk into a desktop operating system requires zero Electron bloat.

Out of the box on Linux (including WSL2/WSLg), the standard installer registers a native `plurnk.desktop` launcher and Freedesktop icons so launching **Plurnk** from your application launcher—or running `plurnk web --app`—opens a standalone window with a proper window-manager class alongside `--notify` desktop notifications from background terminal jobs.

If you run Linux on Wayland—and especially [Omarchy](https://omarchy.org/) with Hyprland and Quickshell—the companion **`plurnk-omarchy`** package demonstrates how deeply an OS desktop can wire into Plurnk using nothing more than Plurnk's public HTTP, SSE, and XDG drop-in contracts:

```bash
# Install Plurnk + Quickshell bar widget, theme sync, and model discovery:
omarchy install ai cli plurnk

# Trigger a read-only or proposal-gated OS query from a keybinding or script:
omarchy-shell plurnk.omarchy status
omarchy-shell plurnk.omarchy proposals
omarchy-shell plurnk.omarchy ask \
  '{"prompt":"Summarize recent journal errors","mode":"read-only"}'

# Hand a recent systemd coredump straight into a review-gated triage session:
plurnk-omarchy crash --latest
```

Four desktop behaviors make `plurnk-omarchy` worth studying even if you run a different desktop environment:

1. **Zero-wake bar monitoring:** The top-bar widget watches `plurnk-service` passively, checking lockfile liveness before opening a socket so sitting idle in your status bar never wakes a socket-activated `plurnk.socket` daemon ([§8.2 (*Daemon Supervision and Scale-to-Zero Hibernation*)](08-installing-plurnk.md#sec-supervision-and-hibernation)) out of zero-megabyte hibernation.
2. **Overlay Proposal review:** When any background session—CLI cron sentinel, editor plugin, or desktop keybinding—hits a `review` gate, the top-bar badge lights up; clicking it drops down a Wayland overlay panel where you can inspect the unified diff and **Accept**, **Reject**, or **Cancel** without leaving your focused window.
3. **Live OS theme synchronization:** Switching desktop themes regenerates `~/.config/plurnk/theme.css` (tuning contrast automatically for light and dark palettes and matching your window manager's corner rounding) and signals running browser tabs to hot-swap their stylesheet in place without losing scroll position or unsent drafts.
4. **Automatic local and tailnet model sync:** Local inference containers and paired tailnet peers appear automatically as ready-to-use Plurnk model aliases (`plurnk --model omarchy` or `plurnk --model local`) via `conf.d` drop-ins—referencing credential files in place without ever copying raw keys.

<a id="sec-web-auth-and-branding"></a>

## 12.5 Remote Authentication, Proxies, and White-Label Hosting

Moving Plurnk Web off `127.0.0.1:1066` onto a tailnet, team server, or customer-facing domain takes configuration rather than code changes:

- **OAuth 2.1 + PKCE in the browser:** Point `PLURNK_AUTH_ISSUER` and `PLURNK_AUTH_CLIENT_ID` at your identity provider ([§9.4 (*Authentication, Proposal Governance, and Spend Accounting*)](09-configuring-plurnk.md#sec-auth-proposals-quotas)), and Plurnk Web handles browser PKCE sign-in, automatic single-flight token refresh across open tabs, and clean sign-out with zero server-side session cookies.
- **Authenticating reverse proxies (BFF):** If you already terminate login at an enterprise OAuth proxy that sets an `HttpOnly` cookie, point `PLURNK_WEB_AUTH_LOGIN_URL` and `PLURNK_WEB_AUTH_LOGOUT_URL` at your proxy's origin-relative endpoints so `401` challenges and **Sign out** hand off seamlessly.
- **Split-origin or headless hosting:** Set `PLURNK_ACP_URL` when static web assets and `/acp` live on separate origins, or set `PLURNK_WEB_ENABLED=0` on pure API nodes to skip loading web assets altogether.

Finally, when you are shipping a domain workbench—say, hosting a **Funishments** portal for your family or troop—you can re-brand Plurnk Web and append custom host Settings tabs declaratively in `~/.config/plurnk/.env` without forking a single file or relaxing Plurnk Web's strict Content Security Policy:

```ini
# White-label identity, manifest icons, and live-reloading stylesheet:
PLURNK_WEB_APP_NAME="Funishments Workbench"
PLURNK_WEB_APP_DESCRIPTION="Household chores, Scouting badges, and coaching."
PLURNK_WEB_THEME_COLOR="#1f6f43"
PLURNK_WEB_THEME_CSS_FILE=/etc/funishments/theme.css
PLURNK_WEB_ICON_FILE=/etc/funishments/icon.svg

# Custom host Settings tab mounted cleanly beside Service & Environment:
PLURNK_WEB_SETTINGS_TABS='[{"id":"allowance","label":"Allowance",
  "htmlFile":"/etc/funishments/tabs/allowance.html",
  "scriptFile":"/etc/funishments/tabs/allowance.js"}]'
```

You now have every human viewport onto `plurnk-service` under your belt—one-shot Unix pipelines, Plurnk Term, Plurnk Web, and native desktop overlays.
Next, in [Chapter 13: *Skills, Personas, and Workspace Policy*](13-skills-personas-and-policy.md#sec-skills-personas-policy), we turn from *how you connect* to *how you teach and govern* the workspaces living inside the daemon through `AGENTS.md`, `SKILL.md`, and `PERSONA.md`.
