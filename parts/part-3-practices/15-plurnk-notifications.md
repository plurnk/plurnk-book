<a id="sec-plurnk-notifications"></a>

# Chapter 15: Plurnk Notifications, Streams, and Schedules

<a id="sec-watching-without-polling"></a>

## 15.1 Watching Without Polling

Connecting live UIs, webhook pipelines, and recurring jobs to a stateful agent daemon exposes three common failure modes: dashboards polling status endpoints every two seconds to check whether a turn finished, webhook bridges waking an expensive model on routine chatter or CI heartbeats, and external `cron` wrappers losing track of whether yesterday's task succeeded or is still waiting on human review.

`plurnk-service` addresses all three by separating interactive session control (`/acp`, [Chapter 14: *Application Runtime Plurnk*](14-runtime-plurnk.md#sec-runtime-plurnk)) from three purpose-built reactive surfaces ([Table 15.1](#tbl-reactive-channels)).

| Surface | Direction | Idle Token Cost | Hibernation Posture | Primary Job |
| :--- | :--- | :--- | :--- | :--- |
| **`/notifications`** (`GET` SSE) | Outbound (`daemon -> observer`) | Zero | `?passive=1` allows `0 MB` idle exit | Replicate live workspace, session, gate, and schedule state |
| **Passive Streams** (`stream.append`) | Inbound (`world -> workspace`) | Zero | `?passive=1` holds zero blockers | Land webhooks, logs, and chat feeds into head-rotating URIs |
| **`schedule:///`** | Timed, manual, or `--on` event-driven | Zero until `prompt` fires | Reports `nextWakeAt` before exit | Run recurring prompts, zero-token macros, and bilateral obligations |

<a id="tbl-reactive-channels"></a>
*Table 15.1: Plurnk's three reactive planes alongside interactive `/acp` control*

Whenever a tray applet, mobile push relay, operations dashboard, or web frontend needs to observe daemon activity without driving turns, it opens a standard W3C Server-Sent Events stream against `GET /notifications`:

- `GET /notifications` watches the entire daemon across workspaces.
- `GET /notifications/<workspace>` narrows the feed to one workspace (by numeric ID or URL-encoded name).
- `GET /notifications/<workspace>/<session>` narrows the feed to a single session and its descendant subtree.

By default, `/notifications` runs in **Watch mode** (`Snapshot + Deltas`), solving the classic race condition between fetching initial state over REST and subscribing to a live event bus:

1. **Tear-free cold start (`notifications/snapshot`):** Connecting without a cursor immediately emits `event: notifications/snapshot` stamped with `id: <epoch>:<watermarkId>`, carrying the authorized inventory of workspaces, recent sessions, bounded reply excerpts (`PLURNK_SERVICE_NOTIFICATIONS_EXCERPT_CHARS`, default `240`), and any open Proposals or structured questions, followed exclusively by live transitions strictly past `<watermarkId>`.
2. **Lossless cursor resume (`Last-Event-ID`):** Every SSE frame carries a monotonic `id: <epoch>:<seq>` cursor, and `: heartbeat` comments keep proxies warm every `PLURNK_SERVICE_NOTIFICATIONS_HEARTBEAT_MS` (`15000 ms`). If a network blip drops the stream, standard `EventSource` clients automatically reconnect with `Last-Event-ID`, replaying missed transitions straight from the daemon's in-memory ring buffer (`PLURNK_SERVICE_NOTIFICATIONS_BUFFER`, default `512`). If the daemon restarted (changing `<epoch>`) or the cursor aged out of the buffer, Watch mode self-heals inline with a fresh `notifications/snapshot` (`reason: "restarted"` or `"evicted"`).
3. **Tail-only & filtered feeds (`?since=now` & `?event=`):** Scripts that care only about future transitions pass `?since=now` (which skips the initial snapshot and emits `event: notifications/resync` if an older cursor falls out of window) and filter event types on the wire via comma-separated or repeated `?event=` parameters—such as `?event=loop/proposal,loop/interaction,session/replied,schedule/changed`.

Watch feeds obey the exact same authentication and capability perimeter as `/acp` ([§14.3 (*Scoped Tokens, Workload Grants, and Delegation*)](14-runtime-plurnk.md#sec-runtime-tokens-and-delegation)).
Cross-origin browser frontends are gated by `PLURNK_SERVICE_NOTIFICATIONS_ALLOW_ORIGIN` (same-origin by default), `files:read` or `entries:read` tokens see only file and Extended Storage mutations for their granted workspaces, and `actor:<workspace>` tokens receive sanitized snapshots and live events strictly isolated to their own `acp://<sub>` turns, interactions, and assigned obligations.

### 15.1.1 Preserving Scale-to-Zero Hibernation (`?passive=1`)

An active `/notifications` connection keeps `plurnk-service` resident because the daemon assumes a live UI is watching.
Background monitors—like a Wayland status bar (`plurnk-omarchy`, [§12.4 (*Native Desktop Integration and `plurnk-omarchy`*)](12-web-and-desktop-plurnk.md#sec-desktop-and-omarchy)), a Prometheus exporter, or a desktop notifier—should append `?passive=1` so they neither hold a wake lock nor reset the daemon's idle timer ([§8.2 (*Daemon Supervision and Scale-to-Zero Hibernation*)](08-installing-plurnk.md#sec-supervision-and-hibernation)).

Right before `PLURNK_SERVICE_IDLE_EXIT_SEC` expires, `plurnk-service` broadcasts one final `event: service/hibernating` frame (`{ idleSince, nextWakeAt }`), checkpoints SQLite, and exits cleanly to zero megabytes of RAM.
Notice how a twelve-line shell pager handles `service/hibernating` by resting instead of reconnecting in a tight loop that would immediately wake `plurnk.socket` back up:

```sh
curl -sSN \
  "http://127.0.0.1:1066/notifications?since=now&passive=1\
&event=loop/proposal,loop/interaction,service/hibernating" \
| while IFS= read -r line; do
    case "$line" in
      "event: service/hibernating")
        exit 0 ;; # Daemon hibernated cleanly; do not re-wake it
      "data: "*)
        printf '%s\n' "${line#data: }" \
          | jq -r '"[\(.event)] ws=\(.workspaceId) \(.id)"' ;;
    esac
  done
```

Notice too what *never* crosses `GET /notifications`: token-by-token reasoning chunks, raw execution stdout bytes, and internal turn telemetry stay confined to `/acp` sessions that asked for them, keeping Watch feeds compact enough to fan out across dozens of tabs and microservices.

<a id="sec-passive-streams"></a>

## 15.2 Ingesting the Outside World with Passive Streams

Watching transitions solves outbound observability, but production systems also face the inverse problem: continuous inbound data.
Git forges fire push and check-run webhooks, fleet hosts ship structured syslog lines, IoT gateways report telemetry, and team chat rooms hum with hundreds of human messages between the rare moments an agent is actually addressed ([§14.4 (*Case Study: `@plurnk/plurnkbot` in Production*)](14-runtime-plurnk.md#sec-plurnkbot-case-study)).

Converting every inbound event into a prompt turn wastes money and trashes context windows.
Dumping events into a separate database forces you to build and maintain a custom retrieval server before a model can even read the last twenty lines.

Plurnk solves inbound ingestion with **Passive Streams** (`stream.append` and `stream.close` over `/acp`).
Unlike an active execution stream (`exec:///sh/<id>`) opened inside a turn—which holds a live obligation and wakes its owning session on exit—a Passive Stream lets an external producer push UTF-8 text or NDJSON records directly into a workspace under the producer's own `<scheme>:///<path>[#<channel>]` URI namespace:

```ts
import { PlurnkAcpClient } from "@plurnk/plurnk-acp/client";

const ingest = new PlurnkAcpClient({
  url: "http://127.0.0.1:1066/acp",
  passive: true,
  getToken: () => process.env.PLURNK_INGEST_TOKEN,
});

// Inside your CI / forge webhook handler:
await ingest.action(
  "stream.append",
  {
    target: "forge:///ci/main.jsonl",
    content: `${JSON.stringify(webhookPayload)}\n`,
    mimetype: "application/jsonl",
    mode: "append",
  },
  { workspace: "ops" },
);
```

Four architectural guarantees make Passive Streams safe to run unattended for months:

1. **Zero idle wakeups and zero wake locks:** Appending to `forge:///ci/main.jsonl` over a `?passive=1` connection never wakes sleeping sessions and never resets `idleSince`. Instead, the workspace records a coalesced environment delta so the *next* time a session takes a turn, its status clump quietly notes that `forge:///ci/main.jsonl` grew.
2. **Read-only scheme projection:** The first append dynamically projects `forge:///` inside the workspace as a read-only data scheme that survives daemon restarts without re-registration. Models can `find`, `read`, and `copy` from `forge:///`, but any model attempt to `edit`, `move`, or `kill` a passive stream is refused with `403`—preventing prompt-injected payloads from tampering with inbound audit trails.
3. **Bounded disk via FIFO head rotation:** Chunks accumulate in line-aligned `64 KiB` SQLite segments with no static character cap. Once a stream reaches `PLURNK_SERVICE_RETAIN_STREAM_BYTES` (default `64 MiB`), `PLURNK_SERVICE_RETAIN_STREAM_MS`, or workspace storage pressure, sealed oldest segments rotate off the head while `firstLine` advances monotonically.
4. **Constant-time tail slices and six-dialect search:** Operators and models never pull a `64 MiB` feed into memory. End-relative negative ranges (`range: "-25,-1"`) clamp cleanly to `firstLine` in O(window) time (while positive line ranges addressing already-rotated history fail explicitly with `416 Range Not Satisfiable`), and `plurnk find` scans across streams at zero token cost:

```sh
plurnk --workspace ops find forge:///ci/** \
  --pattern '"conclusion":"failure"' --limit 10
```

Passing `mode: "replace"` overwrites a passive target atomically—ideal for live status boards like `cluster:///nodes/health.json`—while `stream.close` marks a finished build log or archived room feed `closed` while leaving its retained lines readable.

<a id="sec-schedules-macros-obligations"></a>

## 15.3 Schedules, Scripted Macros, and Bilateral Obligations

Once a workspace can emit notifications and absorb external streams, `schedule:///` (`plurnk schedule` on the CLI, `/schedule` in Plurnk Term, **Settings > Schedule** in Plurnk Web, and `client.schedule.*` in the SDK) gives it a durable clock, a zero-token macro runner, and a bilateral task ledger.

Every schedule entry pairs a **temporal or untimed `rule`** with one of **three execution modes** ([Table 15.2](#tbl-schedule-modes)):

| Mode | How You Author It | Token Cost | Runtime Behavior |
| :--- | :--- | :--- | :--- |
| **Agentic (`prompt`)** | `--target <session> --prompt <text>` (optional `--persona`) | Model turn on fire | Auto-creates `session://<name>` if absent and runs a turn stamped `schedule:///<alias>` |
| **Deterministic (`run`)** | Repeated `--step <srv>.<tool> '<json>'` | Zero tokens | Executes steps sequentially in `_plurnk`, halting on first error (`>= 400`) with receipts |
| **Declarative (`task`)** | `--title <text>` (`--owner`, `--assignee`, `--sticky`) | Zero tokens (unless `session://` owner reviews) | Tracks `open -> review -> done / fail` in SQLite and emits `schedule/changed` |

<a id="tbl-schedule-modes"></a>
*Table 15.2: The three `schedule:///` modes in every workspace*

### 15.3.1 Rule Grammars, Time Zones, and `discover`

Rather than forcing everything into five-field cron syntax, `rule` accepts the natural spelling for each cadence:

- **Untimed rules:** `"manual"` (the default when `--rule` is omitted; reusable on demand and stays `open` after running) and `"once"` (a single-shot obligation that transitions `open -> done` on completion and refuses repeat triggers with `409` until reopened via `plurnk schedule reopen <alias>`).
- **One-shot timers & dates:** Relative durations (`+15m`, `+2h`, `+3d`, or ISO `PT15M`), exact RFC 9557 / ISO-8601 timestamps (`2027-01-15T09:00:00-05:00[America/Indiana/Indianapolis]`), and single calendar dates (`2027-01-15`).
- **Recurring wall-clock & calendar rules:** Classic 5-field cron (`0 9 * * 1-5`) and full RFC 5545 `DTSTART` + `RRULE` + `EXDATE`/`RDATE` blocks. All-day `DTSTART;VALUE=DATE:YYYYMMDD` rules expand in pure calendar dates and map onto start-of-day in the workspace's `TZ` (cascading from `TZ=UTC` through `plurnk env`), so midnight Daylight Saving transitions never skip a scheduled day.

Because language models carry no wall clock in their prompt packet ([Chapter 3: *Defend the VM, Standardize the Boundary*](../part-1-principles/03-defend-the-vm.md#sec-defend-the-vm)), `discover` lets both operators and models check the workspace clock or preview upcoming occurrences of a complex `RRULE` before persisting anything:

```sh
plurnk --workspace ops schedule discover \
  "DTSTART;TZID=America/New_York:20270104T090000
RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR"
```

Daily-or-slower rules and one-shot timers default to `--catchup` (firing once immediately after host sleep or downtime rather than replaying a stale backlog), while sub-daily rules default to `--no-catchup`.
Each `(workspace, alias)` also enforces a single-flight concurrency rail: overlapping timer ticks skip cleanly, and concurrent `plurnk schedule run <alias>` calls return `409 already-running`.

Here is a reusable zero-token release-verification macro saved and run on demand from the shell:

```sh
plurnk --workspace ops schedule add verify-edge --manual \
  --step plurnk.sh '{"text":"git fetch --quiet origin"}' \
    --aside "Fetch origin" \
  --step plurnk.sh '{"text":"npm run check:contracts"}' \
    --aside "Verify wire contracts"

plurnk --workspace ops schedule run verify-edge
```

### 15.3.2 Bilateral `(owner, assignee)` Review and Sticky Windows

Declarative obligations (`--title`) turn `schedule:///` into a first-class coordination primitive between humans and agent sessions without waking a model for routine checkbox clicks ([Figure 15.1](#fig-obligation-lifecycle)).

<a id="fig-obligation-lifecycle"></a>

```mermaid
stateDiagram-v2
    [*] --> open : admit or next recurring window
    open --> review : assignee or owner submits
    review --> open : owner returns or non-sticky midnight
    open --> done : owner approves or 1-shot settles
    review --> done : owner approves
    open --> fail : owner fails or 4xx/5xx delivery
    review --> fail : owner fails
    done --> open : reopen or next recurring window
    fail --> open : reopen or repaired definition
```

*Figure 15.1: Bilateral schedule:/// obligation lifecycle across open, review, done, and fail.*

Every obligation can name an `--owner` and an `--assignee` using canonical principal URIs (`acp://<actorId>` for humans or external services, and `session://<name>` for workspace sessions):

- **Role-enforced transitions:** A non-admin `assignee` can submit an active `open` obligation to `review` (or pull it back to `open`), but cannot self-approve `done` or `fail`, nor delete or rewrite the `owner`'s rule (`403`). Only the `owner` (or a workspace steward) can settle `done` or `fail`, or reopen a settled item.
- **Silence by default, agentic review on demand:** When `owner` is a human (`acp://parent`), moving `open -> review -> done` updates SQLite and emits `schedule/changed` on `/notifications` at **zero model tokens**. When `owner` is an agent session (`session://gookie`), `open` activity remains completely free—until the assignee submits `review`, which wakes `session://gookie` with an event turn (`schedule:///rules/<alias>#review`) naming who submitted it so **Scoutmaster Gookie** can inspect the evidence and either settle `done` or return it to `open` with feedback:

```sh
plurnk --workspace funishments schedule add knots-check \
  --rule "DTSTART;VALUE=DATE:20270104
RRULE:FREQ=WEEKLY;BYDAY=MO" \
  --title "Practice bowline and taut-line hitch" \
  --owner session://gookie \
  --assignee acp://2849103 \
  --sticky
```

- **Sticky vs. expiring windows (`--sticky` / `--no-sticky`):** When a recurring window rolls over (or midnight passes on a `VALUE=DATE` calendar rule), `done` obligations automatically reset to `open` for the new occurrence while preserving `lastDoneAt`. Unfinished `open` or `review` obligations carry their overdue occurrence forward when `--sticky` is set (ideal for safety audits or merit-badge requirements that must not quietly vanish at midnight), whereas `--no-sticky` obligations expire cleanly at day's end so daily habits never pile up into guilt-inducing debt. Editing an obligation's title, description, owner, assignee, prompt, or RFC 8984 vendor extensions (`funishments:xp`, `ops:severity`) preserves its active status and streak continuity; only changing `rule` or `sticky` resets the cadence.

<a id="sec-uri-event-triggers"></a>

## 15.4 Event-Driven Automation with URI Triggers

Wall clocks are only half of automation; the other half is reacting the instant something meaningful changes.
Adding one or more `--on` URI triggers to any `prompt` schedule, `--step` macro, or obligation wires `schedule:///` directly into four live event sources inside `plurnk-service`:

1. **MCP server event watches (`<server>:///events/<topic>[?k=v&...]`):** Subscribes automatically to an enabled MCP server's live event stream and filters incoming JSON payloads by query parameters—for example, `--on "gitea:///events/push?branch=main"` or `--on "ups:///events/power?state=on_battery"`.
2. **Extended Storage mutations (`workspace:///<glob>`):** Fires whenever a model, client, or HTTP `PUT /entries` request creates or updates matching virtual artifacts such as `workspace:///inbox/*.json`.
3. **Obligation state chaining (`schedule:///rules/<aliasGlob>#<state>`):** Fires when another workspace obligation enters `#review`, `#done`, or `#fail`—for example, running a zero-token deployment macro `--on "schedule:///rules/release-signoff#done"`. Built-in causal chain tracking suppresses cyclic loops (`A -> B -> A`).
4. **Tracked workspace file globs (`<relative-glob>`):** Plain relative patterns without a URI scheme—such as `--on "contracts/**/*.json"`—trigger whenever matching workspace files change on disk (`workspace/file-changed`).

Here is an operations rule that reacts to failed main-branch CI runs pushed by an MCP forge connector, waking a dedicated `triage` session without any external webhook glue:

```sh
plurnk --workspace ops schedule add ci-failure-triage \
  --manual \
  --on "gitea:///events/workflow_run?branch=main&conclusion=failure" \
  --target triage \
  --prompt "Inspect the failing workflow run and summarize root cause."
```

To protect hosts and API budgets from runaway event storms—such as `git checkout` touching two hundred files at once or a flapping sensor firing every hundred milliseconds—operators bound workspace schedules with three host-level cascade variables ([§9.2 (*The Two-Stage Cascade and Secret Custody*)](09-configuring-plurnk.md#sec-two-stage-cascade)):

- **`PLURNK_SCHEDULE_MIN_INTERVAL_SEC`** sets both the minimum recurring cadence non-host callers may arm (`403` below the floor) and the per-alias **cooldown coalescing window** for `--on` triggers: bursts arriving while a rule is running or cooling down collapse into at most one trailing execution at `lastFiredAt + minInterval`.
- **`PLURNK_SCHEDULE_MAX_PER_WORKSPACE`** and **`PLURNK_SCHEDULE_MAX_TOTAL`** cap the number of active timed schedules a tenant workspace or multi-tenant daemon may arm (`409` above the cap).

With live Watch streams, head-rotating Passive Streams, and scheduled or event-triggered obligations in place, `plurnk-service` can run complex reactive workflows unattended around the clock—which makes auditability, deterministic rollback, and forensic telemetry essential.
In [Chapter 16: *Journaling, Rollback, and Telemetry*](16-journaling-rollback-and-telemetry.md#sec-journaling-rollback-telemetry), we open up the content-addressed SQLite journal, full-stack `rewind`, shareable `plurnk-digest` waterfalls, `--requiem` witness interviews, and OpenTelemetry export.
