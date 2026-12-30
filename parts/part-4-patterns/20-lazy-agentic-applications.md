<a id="sec-lazy-agentic-applications"></a>

# Chapter 20: Anatomy of a Lazy Agentic Application

<a id="sec-llm-off-the-hot-path"></a>

## 20.1 Keeping the LLM Off the Hot Path

Parts I and II opened up Plurnk's virtual machine so you could see *why* its memory, pattern, and obligation mechanics work, and Part III toured every operational and programmable surface around that daemon.
Now, as we step into **Part IV (*Plurnky Patterns*)** to build real software on top of Plurnk, all of that internal machinery disappears beneath the floorboards—which was the entire goal of building an agentic operating environment in the first place.

When an application embeds `plurnk-service` ([Chapter 14: *Application Runtime Plurnk*](../part-3-practices/14-runtime-plurnk.md#sec-runtime-plurnk)), your product code never manages token budgets, never runs compaction jobs, never orchestrates subagent scratchpads, and never writes retrieval glue.
Your application simply speaks to a stateful, lazy runtime over `/acp`, `/mcp`, and `/notifications`, summoning stochastic intelligence strictly on demand while keeping fast deterministic software in charge of the user experience.

To see how that division works end to end across Chapters 20 through 24, we will walk through the real production architecture of **Funishments** ([github.com/possumtech/funishments](https://github.com/possumtech/funishments), [§1.3 (*Meet Funishments*)](../part-1-principles/01-overview.md#sec-meet-funishments))—our self-hosted household accountability, Scouting merit-badge study, and coaching web application.

Routing routine user clicks through a language model is the fastest way to make an application feel sluggish, expensive, and fragile.
If toggling a dishwashing chore or flipping to page two of a First Aid lesson had to wait four seconds for an inference API call, nobody in a busy household would use the app past Tuesday.

**Funishments** serves three progressively enhanced web views on a single shell, deliberately keeping the language model completely off the daily CRUD hot path ([Table 20.1](#tbl-funishments-surfaces)):

| Web Surface | What Household Members Do There | Runtime Path & Token Cost |
| :--- | :--- | :--- |
| **`Tasks` (`/`)** | View today's ordered obligation stack, assign chores, submit items for review, and track multi-day streaks | Deterministic app + `workspace.schedule` (`0` tokens on human chores) |
| **`Play` (`/play/:alias`)** | Step through interactive Magic Markdown study decks (reading drawers, multi-select quizzes, short-answer checks, dwell timers) | Deterministic server-side grading in SQLite (`0` tokens per card attempt) |
| **`Chat` (`/chat`)** | Ask **Scoutmaster Gookie** for coaching, merit-badge lesson decks, or rubric feedback in an isolated per-member thread | On-demand `PlurnkActorSession` turn over `/acp` |

<a id="tbl-funishments-surfaces"></a>
*Table 20.1: The three user-facing surfaces of **Funishments** and where inference actually runs*

Look at the leverage in that middle row.
**Scoutmaster Gookie** uses stochastic intelligence *once* to author a tailored ten-card First Aid or Camping study deck in Magic Markdown (`set_play_deck` over `/mcp`, [Chapter 23: *Narrow Domain /mcp Surfaces*](23-narrow-domain-mcp-surfaces.md#sec-narrow-domain-mcp)).
From that moment on, a Scout can open `/play/:alias`, expand collapsible reading passages, submit twenty quiz attempts, and practice again offline or without JavaScript—all graded in single-digit milliseconds by deterministic TypeScript and SQLite at zero inference cost.

Stochastic turns fire at **only three high-judgment moments** across the entire product:

1. **Direct `/chat` coaching:** A parent or Scout explicitly sends a message in `/chat`.
2. **Agent-owned `#review` submissions:** A Scout submits a non-Play obligation assigned by `session://gookie` (`open -> review`), causing Plurnk's scheduler to wake `session://gookie` behind the scenes ([Chapter 24: *Calm Agentic UX and Social Channels*](24-obligation-ux-and-choreography.md#sec-choreography-and-social)).
3. **First-time Play-deck completion:** When a Scout solves the final card of a Gookie-owned study deck for the first time today, **Funishments** delivers the per-card attempt and `dwellSeconds` summary so Gookie can review free-text answers and optionally reopen a rushed card with targeted feedback.

Every human-to-human chore assignment, checkbox verification, streak calculation, and page render stays 100% deterministic and free.

<a id="sec-division-of-authority"></a>

## 20.2 The Division of Authority: What to Keep and What to Delete

The sharpest architectural question when building on Plurnk is deciding **which tables belong in your application's database and which subsystems you can delete altogether because `plurnk-service` already owns them**.

In its earliest standalone prototype (`migrations/001-initial.sql`), **Funishments** maintained its own `members` roster table, its own `items` recurrence parser, its own bilateral assigner/assignee permission checks, and its own chat-transcript storage.
When **Funishments** migrated onto `plurnk-service` (`migrations/002-plurnk-native.sql`), all of that duplicated infrastructure was deleted and handed cleanly to the daemon ([Figure 20.1](#fig-funishments-topology) and [Table 20.2](#tbl-division-of-authority)).

<a id="fig-funishments-topology"></a>

```mermaid
flowchart TD
    BROWSER["Household Browser (Tasks /, Play /play/:alias, Chat /chat)"] -->|"HTTP Forms & SSE"| APP["Funishments Web App (Express + App SQLite)"]
    APP -->|"Domain SQLite (streaks, Play attempts, rewards)"| DB["App SQLite: sessions, completions, play, rewards"]
    APP -->|"/acp Client (actors, schedule, PlurnkActorSession)"| PLURNK["plurnk-service Workspace (SCIM Actors, VALUE=DATE Schedules, Gookie)"]
    PLURNK -->|"Loopback /mcp (set_play_deck, reopen_play_card, issue_reward)"| APP
```

*Figure 20.1: Division of authority between Funishments' deterministic web tier and plurnk-service.*

| Concern | Owner | Why It Lives There |
| :--- | :--- | :--- |
| **Human roster & profiles** | **Plurnk** (`workspace.actors`) | Stored as RFC 7643 SCIM 2.0 `User` records (`acp://<subject>`); **Scoutmaster Gookie** sees the exact same verified names and handles the web UI renders |
| **Recurrence & bilateral task state** | **Plurnk** (`workspace.schedule`) | RFC 5545 `VALUE=DATE` calendar rules, `sticky` carryover, `(owner, assignee)` transition enforcement, and native `#review` wakeups come built in |
| **Per-member chat transcripts & media** | **Plurnk** (`PlurnkActorSession` & `/entries`) | Per-actor `visibility: actor` isolation, cursor pagination, and `skill://` / `workspace:///` asset streaming require zero shadow tables |
| **HTTP login sessions & streak history** | **Funishments SQLite** (`sessions`, `task_completions`) | Fast cookie session lookup and multi-day completion streak math reconciled from Plurnk schedule `doneAt` stamps |
| **Interactive Play decks & card attempts** | **Funishments SQLite** (`task_play_*`) | Deterministic card parsing, per-choice grading, `first_viewed_at` dwell timers, and single-card reopening keyed by schedule `alias` |
| **Auditable reward payout ledger** | **Funishments SQLite** (`reward_payouts`) | Factual relational ledger tracking settled vs. unsettled point/Robux pledges across schedule retirements |

<a id="tbl-division-of-authority"></a>
*Table 20.2: How **Funishments** partitions state between `plurnk-service` and its own SQLite database*

Two details in [Table 20.2](#tbl-division-of-authority) make this seam feel completely seamless rather than bolted together:

- **RFC 8984 vendor extensions on schedules (`funishments:*`):** Instead of maintaining a shadow `items` table just to remember a task's leading icon or pledged reward amount, **Funishments** stores `funishments:emoji`, `funishments:createdAt`, `funishments:rewardRecipient`, and `funishments:rewardAmount` directly on each Plurnk `workspace.schedule` definition ([§15.3 (*Schedules, Scripted Macros, and Bilateral Obligations*)](../part-3-practices/15-plurnk-notifications.md#sec-schedules-macros-obligations)). Editing a task's note or emoji updates the definition in place without resetting its active `open` / `review` / `done` occurrence.
- **Agent-authored obligations appear on `Today` with zero sync glue:** Because the `Today` board renders directly from `workspace.schedule`, whenever **Scoutmaster Gookie** creates a new practice obligation during a coaching conversation and sets `assignee: "acp://2849103"`, that task immediately appears on Sam's `Today` stack—even if Gookie omitted every `funishments:*` extension property. Conversely, any internal housekeeping schedule Gookie sets up without a human `acp://<subject>` assignee stays invisible to the household board automatically.

<a id="sec-wiring-two-process-stack"></a>

## 20.3 Bootstrapping and Graceful Standalone Fallbacks

Because **Funishments** treats `plurnk-service` as an external lazy coprocessor rather than tangling model SDKs through its HTTP controllers, wiring the entire two-process stack at application startup comes down to two narrow domain adapters—`AcpPlurnkWorkspace` (wrapping `client.actors` and `client.schedule`) and `PlurnkChatGateway` (wrapping `createActorSession`)—plus one loopback `.agents/mcp.json` entry so **Scoutmaster Gookie** can call back into **Funishments**'s domain tools:

```ts
// Simplified startup composition from src/Funishments.ts:
const plurnkClient = new PlurnkAcpClient({
  url: config.plurnk.url, // e.g. "http://127.0.0.1:1066/acp"
  passive: true,
  replayOnReconnect: "cursor",
  getToken: () => config.plurnk.token,
});

const workspace = new AcpPlurnkWorkspace({
  client: plurnkClient,
  workspace: "funishments",
  cwd: config.plurnk.cwd,
  roots: "project",
  persona: "gookie",
  timeZone: config.timeZone,
});

await planner.synchronizeRoster(config.rosterSubjects);

const chatGateway = new PlurnkChatGateway({
  client: plurnkClient,
  workspace: "funishments",
  session: "gookie",
  persona: "gookie",
  scopes: [
    "entries:write", "files:read", "mcp", "net:read", "schedule:write",
  ],
});
```

Notice three practical payoffs in that twenty-four-line composition:

1. **Zero idle footprint (`passive: true`):** While nobody in the family is actively chatting or submitting an obligation for review, **Funishments**'s connection holds zero wake locks on `plurnk-service`, allowing socket-activated daemons to hibernate cleanly between bursts.
2. **Hermetic workspace roots (`roots: "project"`):** Locking the workspace's `PLURNK_SERVICE_ROOTS` ceiling to `"project"` guarantees that **Funishments** loads only the skills, personas, and `.agents/mcp.json` checked into its own workspace directory—preventing an operator's personal `~/.agents/` developer tools from bleeding into a household coaching session.
3. **Daemon-free local UI development:** Because **Funishments** shares Plurnk's pure date-recurrence library (`@plurnk/plurnk-schedule/rules`) and isolates daemon calls behind `PlurnkWorkspace` and `ChatGateway`, omitting `FUNISHMENTS_PLURNK_URL` during frontend or CSS work boots the entire `Tasks` and `Play` application in-process against a lightweight loopback chat stub—no API keys or model traffic required.

> [!NOTE]
> **A Brief Disclaimer on My Coding Quirks**
>
> When you browse **Funishments** (or Plurnk's own source repositories), you will spot a few of my personal quirks immediately:
>
> - Database access runs entirely through my homebrewed `sqlrite` "anti-ORM" library.
> - The web interface is built on my homebrewed `on_the_money` "anti-framework" library.
> - Across Plurnk's repositories, tagged `SPEC.md` citations replace ordinary code comments to prevent specification and test-coverage drift.
>
> You do not need to adopt a single one of those bespoke engineering habits to succeed with Plurnk.
> Use Prisma or SQLAlchemy, write React or Svelte, style with Tailwind, and build in Go, Python, Rails, Rust, or TypeScript however your team likes—don't let my idiosyncratic coding style distract from the architectural patterns connecting the app to Plurnk.

Over the next four chapters, we unpack each leg of [Figure 20.1](#fig-funishments-topology) in turn:

- **[Chapter 21: *Personas, Permissions, and Actors*](21-personas-permissions-and-actors.md#sec-personas-permissions-actors)** wires workspace permissions, OIDC-to-SCIM human actors, **Scoutmaster Gookie**'s persona-first inference ceiling (`PERSONA.md`), and zero-proxy `/entries` media streaming.
- **[Chapter 22: *Deep Skills: Zero-RAG Domain Corpora*](22-deep-skills.md#sec-deep-skills)** packages the entire 142-merit-badge Scouting library and its 9,700 figures into a zero-RAG **Deep Skill** (`skill://scouts/`).
- **[Chapter 23: *Narrow Domain /mcp Surfaces*](23-narrow-domain-mcp-surfaces.md#sec-narrow-domain-mcp)** builds **Funishments**'s razor-thin domain `/mcp` server and Magic Markdown **Play** deck engine.
- **[Chapter 24: *Calm Agentic UX and Social Channels*](24-obligation-ux-and-choreography.md#sec-choreography-and-social)** connects obligation-driven `#review` wakeups, `/notifications` SSE progressive UI updates, actor-targeted `question` cards, and multiplayer social rooms via `@plurnk/plurnkbot`.
