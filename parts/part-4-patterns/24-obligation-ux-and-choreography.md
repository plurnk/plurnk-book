<a id="sec-choreography-and-social"></a>

# Chapter 24: Calm Agentic UX and Social Channels

<a id="sec-silence-by-default"></a>

## 24.1 Silence by Default: Obligation-Driven Wakeups

Nothing ruins an everyday application faster than an overeager AI assistant that chimes in on every button click, hovers over routine chores with unsolicited encouragement, or forces your backend into brittle cron-polling loops just to decide whether the model should say something.
Good agentic software follows the same rule as good Unix tooling: **stay silent when deterministic work succeeds, and speak up only when judgment is genuinely called for**.

In **Funishments** ([github.com/possumtech/funishments](https://github.com/possumtech/funishments)), ninety percent of daily household interactions—checking off the dishwasher, assigning Saturday yardwork, or practicing an already-verified multiplication deck a second time—never wake **Scoutmaster Gookie** at all.
Across the entire product, stochastic turns wake along **three clean, actor-attributed paths**, while everything else settles deterministically at zero inference cost ([Table 24.1](#tbl-wakeup-choreography)).

| Household Action | Wire Mechanism | Transcript & UI Behavior |
| :--- | :--- | :--- |
| **Human chore checkoff or review** (`owner: "acp://10042"`) | `schedule.status` with `{ actor }` | `0` tokens; updates board across open family tabs via `schedule/changed` |
| **Scout submits Gookie quest** (`owner: "session://gookie"`) | Native `schedule:///` `#review` event | Wakes `session://gookie` for that Scout with **no** fake user bubble; lights `thinking` |
| **First-time Play deck completion** (`owner: "session://gookie"`) | `sendEvent` (`kind: "event"`, `waitForReply: false`) | Durable ~5 ms admission + `303` redirect; **no** fake user bubble; silent `done()` or coaching reply |
| **Direct `/chat` message** | `send` (`kind: "message"`) | Appends member message and streams Gookie's isolated reply |

<a id="tbl-wakeup-choreography"></a>
*Table 24.1: How **Funishments** keeps routine activity silent while routing coaching wakeups cleanly*

Look closely at the symmetry between rows two and three of [Table 24.1](#tbl-wakeup-choreography).
When Sam submits a non-Play obligation owned by `session://gookie` (`open -> review`), Plurnk's built-in scheduler wakes Gookie natively with a `schedule:///rules/<alias>#review` event turn attributed to `acp://2849103` ([§15.3 (*Schedules, Scripted Macros, and Bilateral Obligations*)](../part-3-practices/15-plurnk-notifications.md#sec-schedules-macros-obligations)).
When Sam finishes the final card of `/play/archery-nocking` for the first time today, **Funishments**'s HTTP form handler dispatches the exact same kind of **actor-attributed application event** through `PlurnkActorSession.sendEvent` (`src/createApp.ts` and `src/chat/PlurnkChatGateway.ts`):

```ts
app.post("/play/:itemId/attempt", async (req, res) => {
  const current = member(res);
  const alias = routeAlias(req.params.itemId);
  const before = await planner.getPlayTask(current.subject, alias);
  const updated = await planner.submitPlayAttempt(
    current.subject,
    alias,
    req.body?.submission,
  );
  if (
    isAgentAssigned(updated) &&
    !before.verifiedToday &&
    updated.verifiedToday &&
    updated.play?.completed
  ) {
    await actorSession.sendEvent(
      actorProfileForMember(current),
      buildPlayCompletionMessage(updated),
      {
        source: `funishments:///play/${alias}#completed`,
        waitForReply: false,
      },
    );
  }
  res.redirect(303, `/play/${alias}`);
});
```

Three details in that single `sendEvent` call solve problems that trip up most web integrations:

1. **Five-millisecond durable admission (`waitForReply: false`):** Awaiting `sendEvent` with `waitForReply: false` waits until `plurnk-service` durably records the event in SQLite—eliminating fragile `Promise.race` sleep timers—and immediately lets Express return `303 See Other` without holding the browser's HTTP form request open during model inference.
2. **Never impersonating the user (`kind: "event"`):** Because the turn carries an external event `source` URI rather than `kind: "message"`, **Funishments** dispatches the complete, untruncated per-card attempt and `dwellSeconds` transcript while Plurnk keeps it out of `"user"` chat bubbles under `projection: "messages"`, automatically bounds oversized event bodies behind `log:///…/send` preview pointers ([Chapter 2: *The Perpetual Stew*](../part-1-principles/02-perpetual-stew.md#sec-perpetual-stew)), and transitions Sam's `thinking` state to `true` across both SSR and SSE.
3. **First-class silent settlement (`done()`):** If Sam read carefully, aced every check, and wrote a clear two-sentence synthesis, Gookie can log a brief curriculum note on `session://gookie/sam.md` and settle silently without interrupting his afternoon—or reply directly into Sam's isolated `/chat` thread (or call `reopen_play_card`, [§23.2 (*Generative Study Artifacts: The Magic Markdown Play Engine*)](23-narrow-domain-mcp-surfaces.md#sec-magic-markdown-play)) when coaching is warranted.

<a id="sec-progressive-live-ui"></a>

## 24.2 Progressive Live UI Over `/acp` and `/notifications`

A household application read on kitchen tablets, phones, and low-powered laptops should never require a heavy single-page JavaScript bundle just to check off chores or answer a study question.
Every mutation in **Funishments** is an ordinary HTML `<form method="post">` returning `303 See Other`—verified in continuous integration by an entire Playwright suite running with browser JavaScript disabled (`playwright.config.nojs.js`).

When JavaScript *is* available, a single authenticated Server-Sent Events endpoint (`GET /chat/stream`) upgrades the shell to real-time collaboration by multiplexing per-actor `PlurnkActorSession` callbacks with a lazy, hibernation-friendly `client.schedule.watch` subscription ([Figure 24.1](#fig-live-sse-multiplex)).

<a id="fig-live-sse-multiplex"></a>

```mermaid
flowchart TD
    ACP["PlurnkActorSession (onMessage, onState, onElicitation)"] -->|"Isolated per actor"| SSE["Express GET /chat/stream (event: message, state, elicitation, schedule)"]
    WATCH["client.schedule.watch ({ cwd, onResync })"] -->|"Passive /notifications?cwd=..."| SSE
    SSE -->|"Live DOM swap"| TASKS["Tasks Board (coalesced refreshTaskList)"]
    SSE -->|"Breathing indicator & forms"| CHAT["Chat Thread & Question Cards (no-JS POST fallback)"]
```

*Figure 24.1: Multiplexing per-actor ACP events and passive workspace Watch notifications onto one progressive-enhancement SSE stream.*

Look at how compactly `/chat/stream` and `AcpPlurnkWorkspace` wire both planes together (`src/createApp.ts` and `src/plurnk/PlurnkWorkspace.ts`):

```ts
// Lazy workspace schedule watcher (closes when 0 tabs are open):
const sub = client.schedule.watch(
  () => emitScheduleChanged(),
  {
    cwd: config.plurnk.cwd,
    onResync: () => emitScheduleChanged(), // plurnk.socket epoch change
  },
);

// Per-member subscription inside GET /chat/stream:
const offActor = actorSession.subscribe(profile, {
  onMessage: (msg) => writeSse("message", renderThreadMessage(msg)),
  onState: ({ thinking }) => writeSse("state", { thinking }),
  onElicitation: (gate) => {
    const card = projectQuestionElicitation(gate);
    if (card) writeSse("elicitation", card);
    else void gate.decline();
  },
});
```

Every piece of [Figure 24.1](#fig-live-sse-multiplex) pays off directly in daily use:

- **Scale-to-zero cross-device board updates (`schedule/changed` + `onResync`):** Because `PlurnkAcpClient` was initialized with `passive: true` ([§20.3 (*Bootstrapping and Graceful Standalone Fallbacks*)](20-lazy-agentic-applications.md#sec-wiring-two-process-stack)), `client.schedule.watch` opens `GET /notifications?cwd=...&event=schedule/changed&since=now&passive=1` without blocking daemon quiescence—and closes altogether whenever the last family browser tab closes. When `plurnk.socket` wakes a fresh daemon process after overnight hibernation, `PlurnkAcpClient` automatically wakes parked watchers and fires `onResync` (`reason: "epoch_changed"`), guaranteeing open tablets refresh cleanly even if a chore mutation landed milliseconds before the SSE watcher reconnected.
- **Truthful per-actor `thinking` state (`onState`):** Because `chatGateway.history(member)` reads `actorSession.getState(profile).thinking` during server-side rendering and `/chat/stream` pushes `event: state` deltas live, the UI's breathing coaching indicator reflects actual daemon turn execution without client-side timeout guessing.
- **Progressive-enhancement `question` cards (`onElicitation`):** Whenever **Scoutmaster Gookie** calls Plurnk's native `question` tool to ask Sam which merit badge he wants to tackle next (single-select, multi-select checkboxes, Yes/No boolean, or short text), `projectQuestionElicitation` projects that JSON Schema gate into a standard HTML `<form method="post" action="/chat/elicitations/:id">` card—complete with a one-tap `Dismiss` button (`formnovalidate` -> `gate.cancel()`)—while automatically declining unexpected URL-mode or arbitrary schema requests.

<a id="sec-social-rooms-and-specialists"></a>

## 24.3 Extending Outward: Social Rooms and Specialist Boundaries

Because **Funishments** stores its actors, schedules, living reward constitution (`workspace:///rewards.md`), and coaching memory inside `plurnk-service` rather than locking them inside Express process memory, your application is never trapped inside a single web UI.

Want a parent traveling for work to check in on the week's homeschool progress or approve a gated workspace Proposal from their phone without opening another dashboard?
Point **`@plurnk/plurnkbot`** ([github.com/plurnk/plurnkbot](https://github.com/plurnk/plurnkbot), [§14.4 (*Case Study: `@plurnk/plurnkbot` in Production*)](../part-3-practices/14-runtime-plurnk.md#sec-plurnkbot-case-study)) at the daemon: private owner DMs and family Telegram topics attach to `plurnk-service` over the exact same `/acp` and `/notifications?passive=1` protocols, observing the same `workspace.schedule` ledger and `workspace:///` entries while routing any gated host-effect approvals strictly to the parent's private 1:1 DM.

That composability raises one final architectural question every builder eventually faces: **when should you split an application across multiple collaborating agents or daemons, and when should you resist?**

Much of the industry's preoccupation with sprawling multi-agent swarms is an accidental workaround for first-generation chat harnesses whose append-only context degrades after twenty tool calls.
Before introducing a second long-lived persona, remember how much mileage a single Plurnk session already gets out of the box:

- **Self-curated Perpetual Context** ([Chapter 2: *The Perpetual Stew*](../part-1-principles/02-perpetual-stew.md#sec-perpetual-stew)) keeps one long-running persona sharp across hundreds of loops without external compaction amnesia.
- **Ephemeral `work` and `fork` delegations** ([§7.2 (*The Durable Session Graph*)](../part-2-paradigms/07-the-plurnk-messaging-model.md#sec-session-graph)) already let that persona fan out parallel background reading or isolated sub-investigations inside the same workspace whenever concurrency helps.
- **Deep Skills** ([Chapter 22: *Deep Skills: Zero-RAG Domain Corpora*](22-deep-skills.md#sec-deep-skills)) let one persona carry multiple quarter-gigabyte reference libraries at roughly twenty-five Turn-0 tokens apiece.

Reach for a **separate persona session or cross-daemon `/mcp` specialist** ([§18.3 (*Symmetrical Inbound `/mcp`: Plurnk as an MCP Server*)](../part-3-practices/18-plurnk-integrations.md#sec-inbound-mcp))—exposing one workspace session as a narrow black-box tool (`https://host/mcp/<workspace>/<session>`) to another—only when **trust boundaries, hardware locality, or human stewardship genuinely diverge**:

1. **Disjoint privilege or compliance perimeters:** Separating a zero-shell, child-facing household coach (`session://gookie`) from an operator's privileged infrastructure or accounting workstation daemon.
2. **Hardware or network locality:** Delegating GPU-local media analysis, home-lab hardware probes, or VPC-internal diagnostics to a daemon physically co-located with those resources.
3. **Independent human ownership:** Letting two teams—or two households sharing a co-op—curate their own workspaces, personas, and secrets while collaborating cleanly across authenticated `/mcp` boundaries.

## 24.4 Go Forth and Plurnk {.unnumbered}

Across twenty-four chapters, we have traveled from a contrarian bet—that stochastic models deserve an operating environment built for them rather than a chat wrapper bolted onto 1970s teletype conventions—all the way through the virtual machine's URI and pattern primitives, daily terminal and web practices, and a complete production application running in my own home every day.

Whether you came here to pipe logs through `plurnk` on a Linux server, live inside Plurnk Term and Plurnk Web, mount a quarter-gigabyte Deep Skill, or build your own lazy agentic product over `/acp`, `/mcp`, and `/notifications`, every piece of this stack is open source and yours to bend, fork, and remix.
Keep your applications deterministic where determinism shines, keep your context curated rather than compacted, and keep your interfaces anchored on open standards so no single model vendor ever owns your work.
The three appendices that follow keep Plurnk's complete instruction set, CLI and slash-command reference, `.env` configuration catalog, and Glossary of Plurnkisms within easy reach on your desk.
