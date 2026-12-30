<a id="sec-terminal-plurnk"></a>

# Chapter 11: Terminal Plurnk

<a id="sec-thin-terminal-viewport"></a>

## 11.1 A Thin Viewport onto a Living Daemon

What separates one-shot CLI mode ([Chapter 10: *Command-Line Plurnk*](10-command-line-plurnk.md#sec-command-line-plurnk)) from interactive **Plurnk Term** is not a subcommand or a stripped-down flag set—it is simply whether you supply an opening prompt.
Pass a prompt string or pipe `stdin`, and `plurnk` runs one loop to completion and exits; omit both on an interactive terminal—whether bare `plurnk` in a repository or `plurnk --workspace funishments --session badge-planner --model fast --bell`—and `plurnk` honors every client flag from the cascade ([§10.4 (*Flags Are the Cascade Spelled Once*)](10-command-line-plurnk.md#sec-flags-as-cascade)) and opens Plurnk Term.
On the surface it looks familiar—a composer at the bottom, an operation waterfall above, and a compact telemetry line keeping score—but the architectural boundary underneath is completely different from a standalone terminal agent.

Plurnk Term owns zero session state.
Your workspace, session log, active model loops, delegated `work` and `fork` child trees, background execution streams, and pending review gates all live inside `plurnk-service`.
The terminal process in front of you is just a thin viewport attached to port `1066` (unless overridden).

That thinness changes your daily relationship with terminal sessions:

- **Detaching is harmless:** Close the terminal tab, lose a train-tunnel SSH connection, or type `/quit` (or press `Ctrl-C` while idle), and nothing running in the daemon slows down by a millisecond. On exit, Plurnk Term prints a shell-safe `plurnk --workspace … --session …` command so you can pick right back up later.
- **Reconnecting is seamless:** When you reattach, Plurnk Term restores recent conversation history (`50` entries by default, tunable via `--history-entries`) alongside `Up`-arrow prompt recall and catches right up to any turns completed while you were away without double-counting tokens or spend.
- **Multiple viewports are safe:** You can attach to the same session in multiple `tmux` panes, or mix and match Plurnk Term with Plurnk Web and Plurnk CLI on the same session, trusting that they will all remain in sync.
- **Cancellation is explicit:** Pressing `Ctrl-C` (or running `/stop`) during an active loop cancels the running loop on the daemon cleanly; press `Ctrl-C` a second time if you want to detach immediately without waiting.

Plurnk Term renders in your terminal's **main screen buffer**, not an alternate screen that fights with the terminal and `tmux`.
Native scrollback, search, mouse selection, and copy-mode keep working the way you already expect, while Plurnk Term pins just two compact lines directly above the composer:

1. **A live activity strip** (visible only while a loop is active, collapsing away when idle), showing up to three rolling lines of dim model reasoning above active background streams and child sessions.
2. **A single-line status bar**, tracking your current workspace and session coordinates, lifecycle state (`queued`, `running`, `parked`, `complete`, `cancelled`, `failed`), active model and effort, elapsed time, cumulative session-tree token and dollar spend, active child sessions, pending gates, unread inbox arrivals, and background indexing:

```text
[/~/funishments#main(4/2)] running · fast[low] · 12s · ↓48k ↑2k · $0.0112
```

Plurnk Term adapts automatically to light and dark terminal backgrounds (overridable via `--theme` or `/theme`) so its 16-color palette stays legible, and honors `--bell` and `--notify` when you want a terminal bell or native desktop alert the moment a background loop settles or pauses for review.

> [!TIP]
> **One Power-User Grammar Across Terminal and Web**
>
> Learning Plurnk Term is never throwaway muscle memory.
> **Plurnk Web** ([Chapter 12: *Web and Desktop Plurnk*](12-web-and-desktop-plurnk.md#sec-web-and-desktop-plurnk)) shares the exact same interactive grammar: the same `/~/<workspace>#<session>` addresses, composer sigils, slash commands, direct `<server>.<tool>(...)` expressions, and subsystem controls.
> Run `plurnk web` (or `plurnk web --app`) at any point to open the exact same live session in a browser window—both clients can observe and govern the same running loop side by side.

<a id="sec-term-topology-and-time"></a>

## 11.2 Navigating Workspaces, Session Trees, and Time

Because one daemon routinely hosts dozens of project-backed and folderless workspaces, Plurnk Term lets you pivot across workspaces and parallel sessions without leaving the composer:

```text
/workspaces                   # list daemon workspaces and project roots
/workspace funishments        # attach or create a named workspace
/rename household-coach       # rename the current workspace handle
/session badge-planner        # switch to (or create) a named session
/fork experiment-rubric       # branch current history into a child session
```

Once a session starts delegating subtasks through `work` and `fork` ([§7.2 (*The Durable Session Graph*)](../part-2-paradigms/07-the-plurnk-messaging-model.md#sec-session-graph)), `/sessions` renders the workspace's live parent-child forest—marking your currently bound session (`●`), sibling and descendant lifecycles (`○`), and any pending gate counts waiting on human consent down in the tree.
Rather than opening four terminal windows to babysit four workers, you can hop straight through the session tree with keyboard chords or slash commands:

- `Alt-h` (or `/parent`) climbs up to the bound session's parent.
- `Alt-l` (or `/enter`) steps into the newest child session.
- `Alt-j` and `Alt-k` (or `/older` and `/newer`) cycle across sibling sessions.

Inspecting *what* happened across earlier turns—and undoing a bad turn cleanly—never requires waking a model or burning tokens:

```text
/loops                                    # list loops with opening lines
/loop 3                                   # replay loop 3's waterfall
/read ops://session1/4/2                  # read turn 4/2's raw VM program
/read reasoning://session1/4/2            # read turn 4/2's full reasoning
/read exec:///sh/ab3d5678#stderr          # read a background stream channel
/find "file:///src/**" "/Scoutmaster/"    # zero-token regex search
/rewind 4/1/3                             # roll back memory + disk files
```

Notice `/read`, `/find`, and `/rewind`.
`/read` and `/find` inspect every workspace URI scheme directly (`ops://`, `reasoning://`, `note://`, `mcp:///`, `skill://`, `persona://`, `exec:///`, `log:///`, and workspace files) without waking a model.
And when an exploratory branch edits three source files down a dead end, `/rewind <L>/<T>/<S>` (or `before:<L>/<T>/<S>`) rewinds both the model's curated memory *and* the workspace's on-disk file mutations back to that exact coordinate in one atomic operation ([Chapter 16: *Journaling, Rollback, and Telemetry*](16-journaling-rollback-and-telemetry.md#sec-journaling-rollback-telemetry)).

<a id="sec-term-sigils-and-gates"></a>

## 11.3 Composer Sigils, Inline Proposals, and Questions

The multiline composer (`Enter` or `Ctrl+Enter` submits, queuing a follow-up automatically if a loop is already running; `Shift+Enter` or `Ctrl+J` inserts a newline; `/import <path>` stages a local file; `/copy [code]` copies the latest reply or fenced block; `/editor` opens `$VISUAL` or `$EDITOR`) recognizes a small set of leading sigils and inline tokens shared identically with `plurnk-web` ([Table 11.1](#tbl-composer-sigils)).

| Input Form | Behavior |
| :--- | :--- |
| `@<path>` | Attaches an existing workspace file to the loop's opening read list (with filesystem `Tab` completion) |
| `$<skill>` | Activates a workspace skill inline for the prompt (leaving unmatched `$VARS` as ordinary text) |
| `? <prompt>` | Forces manual proposal review (`review` mode) for this loop, even if session YOLO mode is on |
| `! <command>` | Executes `<command>` passively in the workspace's host `sh` environment at zero model turns |
| `!! <command>` | Runs `<command>` in host `sh` and submits its exit status and output into a model prompt turn |
| `<srv>.<tool>(…)` | Calls a built-in `plurnk.*` or attached MCP tool directly at zero tokens (also via ```` ```mcp ```` fences) |
| `: <message>` | Literal-prompt escape: sends `<message>` to the model verbatim without `/`, `!`, `?`, or `<srv>.` dispatch |
| `/learn [focus]` | Expands a structured prompt that distills reusable session workflow into a verified `SKILL.md` |

<a id="tbl-composer-sigils"></a>
*Table 11.1: Interactive composer tokens and leading sigils in Plurnk Term and Plurnk Web*

Whenever a session proposes a host-effecting operation under `review` policy—editing a file outside auto-accepted bounds, running a shell command, or mutating external state—the virtual machine parks the loop and queues an inline **Proposal** card directly in the composer slot, naming the asking session (if delegated by a child worker), any expiry deadline, and a colored unified diff or command preview:

- Press `y` (or `a`) to **Accept**, `e` to **Edit** the proposed file patch or command body before execution proceeds, `n` (or `r`) to **Reject** with feedback to the model, or `c` to **Cancel**—confirming with `Enter` (or targeting specific queued gates by 8-character `@<id>` hash via `/approve`, `/edit`, `/reject`, `/cancel`).
- Need to inspect a file or finish typing a thought before deciding? Press `Escape` to stash the review card without losing a character of your composer draft, run `/read` or `/find`, and type `/review` to bring the pending gate right back.
- Want fast iteration on a trusted branch? Press `Shift+Tab` (or `/yolo`, or `/mode accept`) to toggle durable session `accept` mode—visibly flagged at the leading edge of the status line—while keeping `? <prompt>` ready whenever you want manual review on one sensitive prompt.
- Because gates belong to the daemon rather than the terminal, approving or rejecting a proposal in Plurnk Web (or your desktop bar) immediately clears the pending card in Plurnk Term and resumes the waterfall.

When a model or MCP tool asks a structured question rather than requesting permission, Plurnk Term presents single-select, multi-select (including **Free response**), text, or JSON inputs right in the composer slot and checks your answer before resuming the paused turn.

<a id="sec-term-subsystems"></a>

## 11.4 Driving Workspace Subsystems Without a Model

A recurring trap in agentic tooling is offering rich workspace capabilities *only* as model tools—forcing a human operator to spend twenty seconds and five thousand tokens asking an LLM to toggle an MCP server or schedule a job.

Plurnk exposes every workspace subsystem, actor roster, and runtime setting directly as an interactive slash command ([Table 11.2](#tbl-term-subsystem-families)), with context-aware `Tab` completion across scopes, subcommands, flags, model selectors, and configured aliases.
Every command family in [Table 11.2](#tbl-term-subsystem-families) works identically from your shell as `plurnk <family> …` and maps directly onto its matching Settings tab in Plurnk Web.

| Command Family | Scope Tiers | What Operators Manage Directly (Zero Tokens) |
| :--- | :--- | :--- |
| `/config` | `session`, `workspace`, `service` | Runtime configuration overrides, model aliases, and `--secret` encrypted API keys |
| `/mcp` | `session`, `workspace`, `service` | MCP Registry `discover`, `stdio` & HTTP `add`/`replace` (`--opt-in`), `secrets`, `skills`, `oauth`, and session toggles |
| `/skills` | `session`, `workspace`, `service` | Portable `SKILL.md` playbooks (`discover`, `add --ref`, `--opt-in`, `enable`, `disable`, `remove`) |
| `/personas` | `workspace`, `service` | `PERSONA.md` roles, default `model`/`effort`, `--scopes` ceilings, `--skills`/`--mcp` bindings, and `--visibility` |
| `/actors` | `workspace` | Workspace participant roster (`list`, `set`, `remove`) and admission `policy` (`open` vs. `closed`) |
| `/members` | `workspace` | Project file inclusion and `!` exclusion globs with live `discover` match counts |
| `/env` | `session`, `workspace`, `service` | Subprocess environment variables (`set`, `unset`, `enable`, `disable`, `import <dotenv>`) |
| `/schedule` | `workspace` | Timers, recurring rules (`discover` preview), `open` → `done` obligations, and `--step` deterministic macros |

<a id="tbl-term-subsystem-families"></a>
*Table 11.2: Interactive configuration and subsystem command families*

Notice `/config`: where `plurnk daemon config` ([§9.2 (*The Two-Stage Cascade and Secret Custody*)](09-configuring-plurnk.md#sec-two-stage-cascade)) manages host configuration files on the local machine, `/config` talks directly to whichever daemon your session is attached to—meaning you can inspect provenance, rotate encrypted workspace API keys (`/config --scope workspace set ANTHROPIC_API_KEY sk-... --secret`), and tune model aliases live even against a remote server or container.

Even better, when you want to run a built-in `plurnk.*` operation or poke an attached domain MCP server interactively, you don't need a wrapper command at all.
Typing any `[await ]<server>.<tool>(...)` call—or pasting a multi-step ```` ```mcp ```` fenced block (leaving ordinary Markdown code fences untouched for normal prompts), or running `/script <file.plk>`—executes directly in the workspace with live `Tab` completion across every built-in `plurnk.*` tool and enabled `<alias>.*` MCP server.

Watch how cleanly slash families and direct MCP expressions compose when bootstrapping a **Funishments** workspace from an empty terminal—locking down **Scoutmaster Gookie**'s actor-isolated persona ceiling, attaching an authenticated domain MCP server, registering a household actor, and invoking a domain tool directly without waking a single language-model turn:

```text
/personas add gookie --source .agents/personas/gookie/PERSONA.md \
  --model anthropic/claude-sonnet-5-5 --effort medium \
  --visibility actor --scopes "files:read,mcp:funishments"

/actors policy closed
/actors set kid-sam --handle sam --name "Sam" --role scout --active

/mcp add funishments https://127.0.0.1:4420/mcp \
  --bearer "${FUNISHMENTS_MCP_TOKEN}" \
  --secret FUNISHMENTS_MCP_TOKEN=fn_live_9c8a...

funishments.list_badges({ "scout": "sam", "status": "in_progress" })
```

Every piece of state you just configured—the persona's capability ceiling, the closed actor roster, the encrypted MCP bearer secret, and the session binding—lives inside `plurnk-service`.
Type `plurnk web --app` (or open your browser on another device), and the exact same workbench is already waiting for you in **Plurnk Web** ([Chapter 12: *Web and Desktop Plurnk*](12-web-and-desktop-plurnk.md#sec-web-and-desktop-plurnk)).
