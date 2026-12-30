<a id="sec-command-line-plurnk"></a>

# Chapter 10: Command-Line Plurnk

<a id="sec-stateless-filter-stateful-daemon"></a>

## 10.1 A Stateless Filter Backed by a Stateful Daemon

Dropping stochastic inference into an unattended shell pipeline or `cron` job exposes four classic failure modes:

1. Progress spinners, banners, or conversational preambles on `stdout` corrupting downstream pipes.
2. Interactive confirmation prompts hanging indefinitely at three in the morning on a closed terminal, runaway loops burning API budget, or polite apologies exiting `0`.
3. Cold-start amnesia forcing scripts to juggle ad-hoc transcript JSON files between runs.
4. Raw provider API keys exported straight into the script's environment, where every child subprocess can read them.

The `plurnk` CLI is built to avoid all four by behaving as a strict POSIX filter backed by a stateful daemon.
Because `plurnk` is a thin, stateless `ACPv2` client talking to `plurnk-service` (over `127.0.0.1:1066` or a local `PLURNK_SOCKET` Unix domain socket), your shell scripts hold zero API keys, spawn zero duplicate MCP servers, and pay zero cold-index startup penalty against an active workspace.

Invoke `plurnk` with a prompt argument, piped `stdin`, or both—positional text leads, followed by piped input—and it runs one loop to completion, writes strictly the settled deliverable to `stdout`, and exits:

```bash
# Pipe a patch and attach an indexed workspace file + skill playbook:
git diff | plurnk "Check patch against @SPEC.md using $code-review"

# Target a specific model alias and reasoning effort for one command:
plurnk --model fast --effort low "List failing tests" < test.log
```

Notice those `@SPEC.md` and `$code-review` tokens inside the prompt string.
Whenever an `@path` token matches an existing file under the workspace root, `plurnk` attaches it natively to the loop's opening read list; whenever a `$name` token matches an available workspace skill, `plurnk` binds that skill block over `ACPv2` while leaving ordinary `$SHELL` variables untouched.

Where `plurnk` truly separates itself from stateless LLM filters (`llm`, `curl`, or one-shot harness wrappers) is what happens when you pass `--workspace` and `--session`—including `--project-root ""` for folderless operational workspaces that aren't tied to any Git repository at all:

```bash
#!/bin/sh
# /etc/cron.hourly/plurnk-storage-sentinel
{
  zpool status -x
  smartctl -H -A /dev/nvme0n1
} | plurnk \
      --auto \
      --project-root "" \
      --workspace homelab \
      --session storage-watch \
      "Compare against our prior notes. Output NOTHING (empty done)
       if healthy or unchanged; emit a concise alert only on new
       degradation or growing error counters, then curate raw output."
```

Think about what that ten-line hourly script achieves when paired with `plurnk.socket` scale-to-zero hibernation ([§8.2 (*Daemon Supervision and Scale-to-Zero Hibernation*)](08-installing-plurnk.md#sec-supervision-and-hibernation)).
Between runs, `plurnk-service` consumes zero megabytes of RAM.
On the hour, the kernel wakes the daemon, resumes the durable `storage-watch` session—which still holds last week's distilled `note` baseline (*"nvme0n1 media errors held steady at 2 since Tuesday"*)—compares fresh `smartctl` counters against memory, evicts the raw dump so context never bloats across months of uptime, outputs nothing when nothing changed (so `cron` sends zero spam mail), and hibernates back to zero RAM.

<a id="sec-five-descriptor-pipelines"></a>

## 10.2 Five-Descriptor Pipelines and Schema-Checked Output

Standard Unix filters get three file descriptors (`stdin`, `stdout`, `stderr`), which creates a familiar observability dilemma for multi-turn runs: either hide intermediate activity behind silence, or mix tool traces and chain-of-thought onto `stderr` where they drown out real errors.
`plurnk` solves this by extending the classic triad to a **five-descriptor POSIX contract** ([Table 10.1](#tbl-cli-descriptors)).

| FD | Stream | What Travels Over It |
| :--- | :--- | :--- |
| `0` | `stdin` | Piped data, diffs, logs, or raw `ACPv2` frames (`plurnk acp`) |
| `1` | `stdout` | **Product only:** verbatim final deliverable, canonical schema JSON, or `--json` record |
| `2` | `stderr` | **Errors only:** RFC 9457 Problem diagnostics (and TTY proposal diffs when interactive) |
| `3` | `events` | **Opt-in NDJSON telemetry** (active only when `fd 3` is opened by the caller) |
| `4` | `reasoning` | **Opt-in UTF-8 reasoning** (active only when `fd 4` is opened by the caller) |

<a id="tbl-cli-descriptors"></a>
*Table 10.1: The five-stream file-descriptor contract of the `plurnk` CLI*

Descriptors `3` and `4` cost nothing until opened: `plurnk` stays completely quiet on both unless your shell redirects them.
Pair that clean channel split with `--output-schema`—which binds a JSON Schema contract ([§7.1 (*Open Messages and Turn Settlement*)](../part-2-paradigms/07-the-plurnk-messaging-model.md#sec-open-messages)) directly to the one-shot prompt so the virtual machine validates the model's `done` payload before a single byte hits `stdout`—and you can build sysadmin pipelines that are simultaneously machine-parseable and completely auditable:

```bash
journalctl -u nginx -u sshd --since "15 min ago" \
  | plurnk --auto \
      --output-schema @/etc/plurnk/schemas/triage.schema.json \
      "Classify anomalies and emit structured remediation items" \
      3>>/var/log/plurnk/triage-events.ndjson \
      4>>/var/log/plurnk/triage-reasoning.log \
  | jq -r '.incidents[] | select(.severity == "high") | .summary'
```

In one pipeline:

- `jq` receives guaranteed, schema-checked JSON on `fd 1`—never broken by markdown fences or conversational throat-clearing.
- Real transport or validation failures land cleanly on `fd 2` (respecting `NO_COLOR` and `--color`).
- Every discrete tool call, stream update, and token-spend tick appends as newline-delimited JSON to `triage-events.ndjson` on `fd 3`.
- The model's raw reasoning monologue streams live to `triage-reasoning.log` on `fd 4` (which you can `tail -f` in another pane during a live incident).

When a wrapper script wants execution metadata alongside the answer—turn counts, wall-clock duration, operation coordinates, context budget weight, exact decimal USD spend (`usage.accounting.costUsd`), and any structured `problem`—add `--json` to receive one self-contained JSON envelope on `stdout`.

<a id="sec-hardened-automation"></a>

## 10.3 Hardened Automation: Scopes, Budgets, and Exit Codes

Piping logs, emails, or pull requests from the wild internet into an agent with host shell privileges is how careless automation turns prompt injection into an incident report.
Before putting `plurnk` into unattended production scripts, lock down four orthogonal safety rails:

- **Unattended mode (`--auto`, never blind `--yolo`):** Passing `--auto` tells `plurnk-service` that no human is sitting at a terminal—suppressing interactive `question` waits and failing closed on any host-mutating operation that lacks standing policy approval, rather than hanging `stdin` or auto-approving arbitrary mutations.
- **Capability ceilings (`--scopes`):** Attenuate the session's authority right from the command line. Passing `--scopes=""` turns `plurnk` into a **hermetic zero-I/O reasoning filter**—even if a malicious log entry begs the model to run `curl` or overwrite files, the virtual machine admits zero filesystem, shell, MCP, or network capabilities into the session. Passing `--scopes="files:read"` grants full six-dialect read and symbol-graph inspection over a codebase or `/etc` tree while making mutation impossible.
- **Turn and wall-clock budgets (`--max-turns` and `--timeout-ms`):** Bound both inference spend and latency; if the deadline expires, `plurnk` cancels the running loop on the daemon so background streams reap cleanly rather than orphaning runaway work.
- **Forensic flight recording (`--share`):** Appending `--share <archive.tgz>` downloads an unredacted workspace digest when a run concludes ([Chapter 16: *Journaling, Rollback, and Telemetry*](16-journaling-rollback-and-telemetry.md#sec-journaling-rollback-telemetry)) so post-mortem debugging never relies on guesswork.

Because `plurnk` maps every terminal outcome onto a distinct, `sysexits`-inspired exit code ([Table 10.2](#tbl-cli-exit-codes)), standard shell control flow works without scraping error strings.

| Exit Code | Condition |
| ---: | :--- |
| `0` | Loop settled cleanly |
| `1` | Transport, authentication, insufficient capability scope, or pre-loop error |
| `2` | Session tree hit its `--max-turns` inference ceiling |
| `3` | Loop cancelled, including `--timeout-ms` deadline expiry |
| `4` | Loop failed (`fail` settlement or runtime error) |
| `64` | Command-line usage or schema-flag validation error (no daemon contact) |
| `130` / `143` | Interrupted by `SIGINT` (`Ctrl-C`) or `SIGTERM` (cancels remote loop) |

<a id="tbl-cli-exit-codes"></a>
*Table 10.2: Exit codes returned by `plurnk` for shell and CI branching*

Putting all four rails together yields an unattended CI or pre-deploy gate that a paranoid sysadmin can actually trust:

```bash
#!/bin/sh
set -u

ARTIFACT="/tmp/audit-$(date +%s).tgz"
git diff origin/main...HEAD \
  | plurnk \
      --auto \
      --scopes="files:read" \
      --max-turns 8 \
      --timeout-ms 60000 \
      --output-schema @scripts/gate.schema.json \
      --share "$ARTIFACT" \
      "Audit diff against @SPEC.md and caller symbol graph" >gate.json
rc=$?

case "$rc" in
  0) rm -f "$ARTIFACT"; jq -e '.approved == true' gate.json >/dev/null ;;
  2|3) echo "Gate exceeded turn or time budget ($ARTIFACT)" >&2; exit "$rc" ;;
  *) echo "Gate failed with exit $rc ($ARTIFACT)" >&2; exit "$rc" ;;
esac
```

<a id="sec-flags-as-cascade"></a>

## 10.4 Flags Are the Cascade Spelled Once

Looking at that seven-flag gate invocation, a seasoned sysadmin immediately wonders how to reuse those safety rails across twenty cron jobs and CI pipelines without copy-pasting flag walls or learning yet another bespoke "profile" file format.

You already know the format, because `plurnk` does not have a separate flag model.
Every standing command-line option on `plurnk` is simply the one-invocation `--kebab-case` spelling of a `PLURNK_CLIENT_*` key in the Stage 1 environment cascade ([§9.2 (*The Two-Stage Cascade and Secret Custody*)](09-configuring-plurnk.md#sec-two-stage-cascade)), resolved from low to high across packaged `.env.defaults` → `~/.config/plurnk/.env` → `.env.local` → repeatable `--env-file` / `--env-file-if-exists` → shell exports → explicit CLI flags:

- **Value knobs** strip `PLURNK_CLIENT_` and turn underscores into hyphens: `PLURNK_CLIENT_WORKSPACE` becomes `--workspace`, `PLURNK_CLIENT_SCOPES` becomes `--scopes`, `PLURNK_CLIENT_MAX_TURNS` becomes `--max-turns`, and `PLURNK_CLIENT_TIMEOUT_MS` becomes `--timeout-ms`.
- **Boolean switch knobs** take `0` or `1` in environment layers (rejecting ambiguous strings with exit `64`): `PLURNK_CLIENT_AUTO=1` becomes `--auto`, `PLURNK_CLIENT_NO_GIT=1` becomes `--no-git`, and `PLURNK_CLIENT_JSON=1` becomes `--json`.
- **Session environment forwarding** follows the same rule (`PLURNK_CLIENT_ENV_<NAME>` ↔ `--env <NAME>=<value>`, `PLURNK_CLIENT_ENV_INHERIT` ↔ `--env-inherit`, `PLURNK_CLIENT_ENV_EXCLUDE` ↔ `--env-exclude`), while shared daemon-endpoint variables (`PLURNK_HOST`, `PLURNK_PORT`, `PLURNK_SOCKET`, `PLURNK_ACP_URL`) resolve through the exact same file and shell tiers. *(Only strictly per-call inputs like `--output-schema` or subcommand query filters like `--days` and `--since` are flag-only.)*

Because `--env-file` is repeatable (later files win) and explicit flags sit one rung higher than both `--env-file` and shell exports, any flag stack you dial in interactively promotes straight into a reusable dotenv profile—with clean per-call overrides whenever one job needs extra headroom:

```ini
# /etc/plurnk/profiles/readonly-gate.env
PLURNK_CLIENT_AUTO=1
PLURNK_CLIENT_SCOPES=files:read
PLURNK_CLIENT_MAX_TURNS=8
PLURNK_CLIENT_TIMEOUT_MS=60000
```

```bash
# Apply the shared profile, overriding --max-turns for one large diff:
git diff origin/main...HEAD \
  | plurnk \
      --env-file /etc/plurnk/profiles/readonly-gate.env \
      --max-turns 12 \
      --output-schema @scripts/gate.schema.json \
      "Audit diff against @SPEC.md and caller symbol graph"
```

<a id="sec-scripts-subcommands-acp"></a>

## 10.5 Zero-Token Scripts, Subcommands, and ACP Passthrough

Remember our rule from [§6.2 (*Workspace Subsystems*)](../part-2-paradigms/06-the-plurnk-subsystems.md#sec-workspace-subsystems): never burn stochastic tokens on deterministic chores.
The `plurnk` binary exposes the virtual machine's deterministic capabilities directly to shell scripts without waking a language model at all:

```bash
# Execute a deterministic VM statement script (.plk) against the index:
plurnk script scripts/extract-callers.plk

# Run one host shell command inside the workspace's environment plane:
plurnk "! npm test"

# Inspect workspaces, URIs, logs, and spend (--json works on all):
plurnk workspace list
plurnk read ops://storage-watch/4/1
plurnk find "file:///etc/**" "/PermitRootLogin/"
plurnk log read --session storage-watch --limit 20
plurnk usage --days 7 --json | jq '.window.costUsd'

# Daemon-free offline Markdown-to-terminal formatter:
plurnk render --width 78 < README.md
```

Finally, whenever you want to wire a custom Unix tool, editor plugin, or supervisor script directly to `plurnk-service` without writing HTTP, WebSocket, or OAuth client plumbing of your own, `plurnk acp` bridges newline-delimited JSON-RPC 2.0 over `stdin` and `stdout` straight to `/acp`—handling ephemeral private-socket autostart, `AF_UNIX` sockets, and bearer token refresh transparently under the hood.

One-shot pipelines and cron sentinels shine when you know the question up front; when an investigation turns exploratory and interactive, leave off the opening prompt—keeping any `--workspace`, `--session`, `--model`, or `--env-file` flags you want—and `plurnk` opens **Plurnk Term** ([Chapter 11: *Terminal Plurnk*](11-terminal-plurnk.md#sec-terminal-plurnk)).
