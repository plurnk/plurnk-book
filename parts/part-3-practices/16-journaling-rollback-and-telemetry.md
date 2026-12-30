<a id="sec-journaling-rollback-telemetry"></a>

# Chapter 16: Journaling, Rollback, and Telemetry

<a id="sec-curation-without-amnesia"></a>

## 16.1 Curation Without Amnesia

When you first watch a Plurnk session curate its own context—retiring stale searches and folding noisy build output with `kill log:///...` ([Chapter 2: *The Perpetual Stew*](../part-1-principles/02-perpetual-stew.md#sec-perpetual-stew))—a healthy operational suspicion naturally follows: *if the model can trim its working memory, what happens to my audit trail?*

Nothing disappears.
In `plurnk-service`, active context curation and durable journaling live in two separate layers of SQLite.
Retiring or folding a `log:///` row updates only the session's **curated memory projection**—the live view priced into future prompt packets.
Underneath that projection, every turn's canonical program, exposed provider reasoning, admitted notes, unified file diffs, Approval decisions, and physical HTTP request accounting remain interned in a service-wide SHA-256 content-addressed store ([Table 16.1](#tbl-journal-uris)).

| URI / Surface | Mutability | Curation Effect | What It Preserves |
| :--- | :--- | :--- | :--- |
| **`log:///<L>/<T>/<S>`** | Curatable (`kill`) | Retires rows or folds line ranges | Active operation receipt; append `#patch` on text file edits for the unified diff |
| **`ops://<session>/<L>/<T>`** | Read-only (`403`) | Immune to `log:///` curation | Exact canonical statement program emitted by `<session>` on loop `<L>`, turn `<T>` |
| **`reasoning://<session>/<L>/<T>`** | Read-only (`403`) | Immune to `log:///` curation | Final readable reasoning exposed by the model provider on turn `<L>/<T>` |
| **`note://<session>/<L>/<T>/<S>`** | Read-only (`403`) | Immune to `log:///` curation | Exact admitted `note` text, indexed for six-dialect `find` searches |
| **`storage:///` & `plurnk usage`** | Read-only (`403`) | Immune to payload retention | Physical byte breakdown across buckets and exact vs. estimated USD request spend |

<a id="tbl-journal-uris"></a>
*Table 16.1: Durable journal coordinates and accounting surfaces beneath curated `log:///` memory*

Because all four journal schemes are standard workspace URIs, you can audit any historical turn directly from the shell, Plurnk Term (`/read`), or Plurnk Web at zero token cost—even long after the session retired those rows from its active prompt window:

```sh
# Inspect the exact canonical operations emitted on loop 3, turn 5:
plurnk --workspace ops read ops://triage/3/5

# Read the provider reasoning and the landed unified diff from step 2:
plurnk --workspace ops read reasoning://triage/3/5
plurnk --workspace ops read "log:///3/5/2#patch"

# Audit 30-day token and USD spend across models in US Eastern time:
plurnk usage --workspace ops --days 30 --tz America/New_York
```

Notice how `plurnk-service` balances forensic depth against disk longevity:

- **SHA-256 deduplication:** Identical system policies, skill cards, file snapshots, and repeated packet sections hash to a single stored blob across every workspace, session, and `fork` on the daemon.
- **Bounded packet retention, permanent accounting:** By default, full wire packet assemblies and raw provider responses are retained for the newest `200` completed turns or `7` days (`PLURNK_SERVICE_RETAIN_PACKET_TURNS`, `PLURNK_SERVICE_RETAIN_PACKET_MS`, `PLURNK_SERVICE_RETAIN_RESPONSE_TURNS`, `PLURNK_SERVICE_RETAIN_RESPONSE_MS`). Setting any bound to `-1` keeps full forensic packets indefinitely; conversely, when older wire payloads age out, their physical request ledger rows and token/USD accounting stay behind permanently so expired turns never silently become `$0.00` in `plurnk usage`.
- **Quota-gated recycle bin:** Even retired (`active = 0`) log payloads stay readable on disk unless an explicit hard `PLURNK_SERVICE_STORAGE_QUOTA_BYTES` ceiling forces emergency reclamation—at which point oldest retired payloads are purged first and subsequently answer `410` (`payload-purged`) rather than silently returning empty strings.

<a id="sec-atomic-rewind"></a>

## 16.2 Atomic Time-Travel Rollback (`rewind`)

Every developer who has worked with coding agents knows the **split-brain undo trap**.
A model takes a wrong architectural turn across four files.
If you run `git checkout -- .` in your terminal, the working tree is clean again, *but the session's memory still believes its broken edits are on disk*—poisoning every subsequent turn with phantom line numbers and false assumptions.
If instead you click "undo last message" in a chat UI that only truncates transcript rows, the model forgets what it did while leaving half-refactored files littering your repository.

Plurnk eliminates split-brain undo by recording a unified diff (`#patch`) on every settled workspace text mutation and pairing it with **atomic session-and-filesystem `rewind`**.

Every user message, agent reply, and settled operation publishes a stable cursor (`before:<L>/<T>/<S>` or `after:<L>/<T>/<S>`).
When you run `/rewind 3/4/1` (or `/rewind before:3/4/1`) in Plurnk Term ([§11.2 (*Navigating Workspaces, Session Trees, and Time*)](11-terminal-plurnk.md#sec-term-topology-and-time)), click **Rewind to here** in Plurnk Web, or trigger a rewind through the `/acp` client SDK ([§14.2 (*Driving Workspaces and Actor Sessions over `/acp`*)](14-runtime-plurnk.md#sec-acp-client-sdk)), `plurnk-service` executes four coordinated steps in one administrative transaction:

1. **Quiesce post-cursor work:** Cancels any in-flight loop on the session, aborts open execution streams launched after the cursor, and terminates post-cursor spawned child sessions.
2. **Reverse workspace `#patch` diffs in reverse chronological order:** Walks every settled file mutation recorded after the cursor from newest back to oldest, applying each reverse unified diff to the workspace's files on disk—deleting files the session created, restoring files the session deleted, and reverting modified hunks.
3. **Guard external edits against silent clobbering:** Before reversing each file hunk, `plurnk-service` checks the current file on disk. If you already reverted that change manually (`git checkout`), `rewind` recognizes it as `"already-reversed"` and continues cleanly. If you edited those same lines differently outside the session (`"drift"`), `rewind` halts file reversal immediately rather than overwriting your manual work and reports the exact coordinate and path where drift was detected.
4. **Restore exact pre-cursor memory:** Truncates post-cursor session history and reconstructs the session's `log:///` curation state as it stood at the cursor—un-retiring and un-folding any earlier rows that had been curated away *after* the rewind point.

When you want to try a completely different approach *without* discarding the failed attempt's audit trail, pair cursors with `/fork` instead of `/rewind`: branching a new session from `before:3/4/1` gives the child session a clean pre-mistake memory projection while preserving the original session untouched for side-by-side comparison.

<a id="sec-forensic-digests-and-requiem"></a>

## 16.3 Forensic Flight Records and `--requiem` Interviews

Live logs and `plurnk read` handle day-to-day debugging, but hard agentic failures—a flaky tool loop in CI, an unexpected prompt-cache miss spike, or a model misinterpreting a complex domain schema at three in the morning—demand an offline black-box flight recorder that engineers can archive, attach to an issue, and inspect without a running daemon.

That flight recorder is **`plurnk share`** (backed by `@plurnk/plurnk-digest`).

### 16.3.1 Zero-Lock Snapshots and Turn Waterfalls

Never copy a live `plurnk.db` file with `cp` or `tar`: copying a busy SQLite database mid-transaction drops or mismatches `-wal` pages.
Instead, `plurnk share` and `plurnk-service share` snapshot the live database online using SQLite `VACUUM INTO` off the main thread—blocking zero active sessions and working cleanly even when a workspace has tripped a `507` storage-quota write gate:

```sh
# Pull a portable workspace digest from a local or remote daemon:
plurnk share ./incident-42 --workspace ops

# Or capture a digest/trajectory in finally (even on failure or cancel):
plurnk --workspace ci --auto --share ./ci-flight-record \
  "Verify release migration against staging fixtures."

# Or download a raw SQLite snapshot or Harbor ATIF-v1.7 trajectory:
plurnk share ./ops-snapshot.db --format sqlite
plurnk share ./ops-trajectory.json --format atif
```

Opening `./incident-42/digest.md` (alongside machine-readable `digest.json`) gives you a self-contained, hyperlinked forensic waterfall requiring no daemon or viewer server:

- **Per-turn wire envelopes (`<session>-<L>-<T>.request.md` & `.wire.json`):** The exact ordered system, user, assistant, and tool message sections sent on that turn, paired with `<stem>.assistant.md` (or `.ops.md`), `<stem>.reasoning.md`, and `<stem>.assistantRaw.json`.
- **Physical request & cache ledger (`requests/<id>.md` & `.json`):** Every physical HTTP attempt—distinguishing `(charged)` provider spend from `(estimated — catalog rates)`, reporting exact prompt-cache reuse (`cache=<cached>/<input>`) alongside adjacent prefix-overlap estimates, flagging context-wall pressure (`Room:`), and preserving redacted raw HTTP request/response bodies whenever `PLURNK_PROVIDERS_RAWBODY=1` was enabled.
- **Edit-anchor census (`Edits:`):** Classifies every model file edit by addressing mode (`hash`, `range`, `pattern`, `insert`, `whole`), counting `refused` attempts and `revisits` (touching the same file again within two turns)—immediately exposing whether a prompt or skill is causing thrashing edits.

Because a forensic digest holds **unredacted** prompts, reasoning, and file excerpts—everything the model actually saw and wrote—`plurnk-service share` prints an explicit reminder on `stderr` to review the folder before sending it outside your trust boundary.

### 16.3.2 Out-of-Band Witness Interviews (`--requiem`)

Even with every `.request.md` and `.ops.md` file in front of you, one question occasionally lingers: *given the exact packet on turn 7, why did the model abandon plan A and reach for that tool?*
Asking inside the live session mutates workspace history and risks hindsight confabulation over curated state.

Passing `--requiem` conducts an **out-of-band forensic witness interview** against the frozen database snapshot without touching the live daemon or workspace:

```sh
# Export a workspace digest and interview each model session at once:
plurnk-service share --workspace=2 --requiem

# Or run a witness interview later against an archived snapshot & digest:
plurnk-service --model anthropic/claude-sonnet-5-5 \
  requiem ./ops-snapshot.db ./incident-42
```

During a requiem interview, `@plurnk/plurnk-digest` quotes the session's final packet alongside its normalized attempt and admission trail—automatically budgeting evidence against the witness model's context window (`PLURNK_DIGEST_REQUIEM_MAX_TOKENS`, default `16384`) and closing the snapshot reader before network I/O begins—then writes the resulting post-mortem testimony and physical USD cost accounting to `requiem.md` and `requiem.json`.

<a id="sec-opentelemetry"></a>

## 16.4 Standards-Pure OpenTelemetry (`@plurnk/plurnk-otel`)

Unredacted digests shine during deep post-mortems, whereas production fleets need continuous latency histograms, token-burn rates, and distributed traces across web backends, `plurnk-service`, and downstream MCP servers—*without* shipping private prompts, source files, or credentials into a centralized telemetry cluster.

Plurnk enforces a strict observability boundary:

1. **Zero overhead when unconfigured:** Packages emit calls strictly against the lightweight OpenTelemetry API. Unless `OTEL_TRACES_EXPORTER` or `OTEL_METRICS_EXPORTER` (`otlp` or `console`) is set, `@plurnk/plurnk-otel` loads no SDK or exporter code at all.
2. **Failure containment:** Telemetry observes Plurnk; it never governs execution. If an OTLP collector goes dark or rejects batches, exporter failures are contained cleanly without failing turns or corrupting `/acp` responses.
3. **End-to-end W3C Trace Context with `SpanLink`s across `202` parks:** Inbound `/acp` and `/mcp` requests extract standard W3C `traceparent` and `tracestate` headers (or JSON-RPC `_meta`), propagating trace correlation across internal `work`, `fork`, and `send` session trees and—when opted in—outbound MCP server calls ([Figure 16.1](#fig-otel-trace-topology)).

<a id="fig-otel-trace-topology"></a>

```mermaid
flowchart TD
    APP["Host App or Gateway (W3C traceparent)"] --> LOOP1["loop.run (invoke_agent: active slice 1)"]
    LOOP1 --> CHAT["chat model (GenAI CLIENT span)"]
    LOOP1 --> TOOL["op.dispatch (execute_tool: L/T/S)"]
    TOOL --> CHILD["Child work/fork loop.run"]
    TOOL -. "PLURNK_MCP_TRACE_PROPAGATION=1" .-> MCP["Outbound MCP Server"]
    LOOP1 -. "202 park (Proposal, question, or wait)" .-> PARK["Quiescent 202 Wait (zero active span)"]
    PARK -. "SpanLink on wake message" .-> LOOP2["loop.run (fresh root span: slice 2)"]
```

*Figure 16.1: W3C traceparent correlation across /acp, GenAI loop and tool spans, child sessions, and SpanLinked 202 wake slices.*

Notice the crucial `202` boundary in [Figure 16.1](#fig-otel-trace-topology).
If an agent pauses at 5:00 PM on a human Proposal gate (`202`) and the reviewer approves it at 9:00 AM the next morning, keeping one parent span open overnight would poison your latency dashboards with sixteen-hour P99 spikes.
Instead, `plurnk-service` closes the initial `"loop.run"` slice when the loop parks and starts a fresh root `"loop.run"` span when the wake event arrives—attaching OpenTelemetry `SpanLink`s back to both the opening message and the waking approval so full causal lineage stays clickable in Jaeger, Tempo, or Honeycomb while active execution latency remains honest.

Every span projects standard OpenTelemetry GenAI semantic conventions while redacting sensitive content by default ([Table 16.2](#tbl-otel-spans-and-privacy)).

| Span / Boundary | Key GenAI & Plurnk Attributes | Privacy & Cardinality Rule |
| :--- | :--- | :--- |
| **`loop.run`** | `gen_ai.operation.name` (`invoke_agent`), `gen_ai.agent.id` (`session://<name>`), `gen_ai.agent.name`, `gen_ai.conversation.id` | Never records prompt text, message bodies, or file contents |
| **`chat {model}`** | `gen_ai.operation.name` (`chat`), `gen_ai.provider.name`, `gen_ai.request.model`, `gen_ai.usage.input_tokens`, `output_tokens`, `finish_reasons` | Never records prompt packets, provider reasoning, or API keys |
| **`op.dispatch`** | `gen_ai.operation.name` (`execute_tool`), `gen_ai.tool.name`, `gen_ai.tool.type`, `gen_ai.tool.call.id` (`<L>/<T>/<S>`) | Never records tool arguments, file patches, or shell stdout |
| **HTTP & MCP** | Bounded ACP route class on inbound HTTP; `_meta.traceparent` on local `stdio` MCP children | Never leaks `traceparent` to `http(s)://` reads; remote HTTP MCP trace export is opt-in |

<a id="tbl-otel-spans-and-privacy"></a>
*Table 16.2: OpenTelemetry GenAI spans and default privacy boundaries in `plurnk-service`*

Enabling OTLP trace and metric export on a production daemon takes four standard environment variables in `$XDG_CONFIG_HOME/plurnk/.env` (followed by `plurnk-service config check` and `plurnk-service restart`, [§9.2 (*The Two-Stage Cascade and Secret Custody*)](09-configuring-plurnk.md#sec-two-stage-cascade)):

```ini
OTEL_SERVICE_NAME=plurnk-prod
OTEL_TRACES_EXPORTER=otlp
OTEL_METRICS_EXPORTER=otlp
OTEL_EXPORTER_OTLP_ENDPOINT=http://127.0.0.1:4318

# Optional: propagate W3C traceparent to a trusted internal HTTP MCP server
PLURNK_MCP_forge_TRACE_PROPAGATION=1
```

Notice that outbound `http(s)://` scheme reads never transmit `traceparent` headers to arbitrary third-party websites, and remote HTTP MCP servers receive trace headers only when explicitly enabled globally (`PLURNK_MCP_TRACE_PROPAGATION=1`) or per server (`PLURNK_MCP_<alias>_TRACE_PROPAGATION=1`) so internal trace IDs never leak across untrusted network boundaries.

That same defense-in-depth mindset governs every filesystem, network, subprocess, and credential boundary in `plurnk-service`.
In [Chapter 17: *Authentication, Security, and Hardening*](17-auth-security-and-hardening.md#sec-securing-and-hardening), we assemble those controls into a complete threat model and concrete production hardening profiles.
