<a id="sec-plurnk-messaging"></a>

# Chapter 7: The Plurnk Messaging Model

<a id="sec-open-messages"></a>

## 7.1 Open Messages and Turn Settlement

Treating the end of a model's response as proof that a job is finished breaks down as soon as work spans multiple turns or actors.
When a model stops calling tools and emits a paragraph of prose, text alone cannot tell you whether that prose is the final deliverable, a mid-flight status update, a clarifying question, or an early surrender after dropping half the prompt on the floor.
Throw a second message into the middle of an active run—from an impatient human, a fired timer, or a peer session—and an implicit turn loop quickly loses track of who is still owed an answer.

Plurnk refuses to guess whether the model is thinking out loud or signing off on a deliverable.
Every unit of demanded work—whether it arrives from a human client, a sibling session, or Plurnk's own scheduler—lands on the loop as an explicit, addressable **Open Message**.
Speaking back to the caller and settling that obligation are distinct operations ([Table 7.1](#tbl-messaging-verbs)), and the virtual machine keeps driving turns until every Open Message on the loop is either explicitly resolved or parked to wait on live work.

| Verb | Disposition | Role in Messaging and Settlement |
| :--- | :--- | :--- |
| `send` | Continues or messages | Stream an interim update back to an open caller, or message another session (`reply: false` for a one-way notice; `wake: true` to nudge immediately) |
| `wait` | Parks loop (`0` tokens) | Yield until active streams, child sessions, or an optional `seconds` timer settle |
| `done` | Resolves obligation | Deliver the final `text`, `attachments`, or schema-checked `data` (`text: ""` resolves silently) |
| `fail` | Rejects obligation | Settle an Open Message with an explicit failure report without destroying the session |

<a id="tbl-messaging-verbs"></a>
*Table 7.1: Messaging and obligation-settlement verbs on the `plurnk` server*

Making completion an explicit verb also unlocks machine-checked deliverables without brittle external retry loops.
Any caller—or any workspace persona—can bind a JSON Schema contract directly to an Open Message.
When **Scoutmaster Gookie** grades a submitted Camping requirement in **Funishments**, she can stream friendly encouragement mid-loop with `send`, curate her working notes, and settle the obligation with `done` carrying structured rubric data:

```js
plurnk.send({
  text: "Checking your patrol menu and stove safety plan..."
})
plurnk.done({
  text: "Requirement 4a approved—nice balance on the dry-goods pack weight.",
  data: {
    badge: "camping",
    requirement: "4a",
    outcome: "approved",
    nextStep: "4b"
  }
})
```

If a structured `done` payload violates the attached schema, Plurnk catches the mismatch right at the turn boundary and hands the model a precise validation diagnostic before the caller ever sees malformed output—turning structured responses from a prompt-engineering prayer into a virtual-machine invariant.

<a id="sec-session-graph"></a>

## 7.2 The Durable Session Graph

Conventional agentic tooling tends to swing between two awkward extremes when one model isn't enough.
Thin harnesses offer disposable one-shot "subagents": the parent fires off a prompt, blocks in the dark, receives a flattened summary, and watches the helper evaporate—meaning a simple follow-up question thirty seconds later requires rebuilding the specialist's entire working context from scratch.
Heavyweight multi-agent frameworks overcorrect in the opposite direction, forcing you to wire rigid Python graphs and bespoke message buses outside the model just to coordinate two specialists.

Plurnk handles multi-agent choreography natively inside the workspace by making sessions themselves durable, addressable resources—backed by a zero-ceremony escape hatch whenever a full session would be overkill:

- `work` — Delegate a task to a named child session (`session://<name>`) with a clean log, optionally binding a dedicated `persona`, `model`, reasoning `effort`, narrowed capability `scopes`, and `outputSchema`. Because the child persists after calling `done`, the parent can `send` follow-up tasks loops later while the specialist's curated context is still warm.
- `fork` — Branch a new child session initialized with an independent copy of a quiescent donor session's curated log and private scratch storage. When an investigation hits a fork in the road—or when one scout session finishes surveying a codebase and three parallel specialists need that exact distilled orientation—`fork` clones the hard-won mental state without cross-talk.
- `bare` — Run a single stateless, toolless inference call (optionally constrained by a JSON `schema`) with zero session, log, or filesystem overhead. Consecutive `bare` calls in one turn execute concurrently, making fan-out classification or rubric scoring cheap when spinning up stateful sessions would be pure ceremony.

<a id="fig-session-graph"></a>

```mermaid
flowchart LR
  Caller["Open Message"] --> Parent["Parent Session"]
  Parent -- "work (fresh log)" --> ChildA["session://curriculum"]
  Parent -- "fork (cloned context)" --> ChildB["session://safety-audit"]
  Parent -- "bare (stateless x N)" --> Bare["Parallel Model Calls"]
  ChildA & ChildB -- "done -> ops:// conclusion" --> Parent
```

*Figure 7.1: A parent session delegates persistent specialists with work and fork, runs stateless parallel calls with bare, and parks at zero token cost with wait.*

Parent and child sessions stay cleanly insulated without losing coordination ([Figure 7.1](#fig-session-graph)).
A child's noisy internal exploration and log curation stay strictly inside its own context window; when its loop concludes, Plurnk wakes the waiting parent once with the child's terminal deliverable while keeping deeper turn records inspectable on demand and shared workspace storage open as a common whiteboard.

```js
plurnk.work({
  target: "session://safety-audit",
  persona: "range-officer",
  scopes: ["files:read"],
  text: "Audit campout-plan.md against Guide to Safe Scouting rules."
})
plurnk.wait({ seconds: 120 })
```

<a id="sec-wire-projection"></a>

## 7.3 Projecting Outward to Open Wire Standards

The best part of Plurnk's messaging model is what isn't sitting beside it: there is no second, parallel state machine bolted onto the HTTP server to translate internal model turns for outside applications.
Every external boundary from [§3.2 (*Open Standards at the Surface*)](../part-1-principles/03-defend-the-vm.md#sec-open-standards-surface) is a direct projection of the exact messaging and obligation lifecycle you just saw:

- **Over `ACPv2` (`/acp`):** A prompt from the CLI, Plurnk Term, the browser workbench, or a host web app opens the exact same Open Message that a peer session's `work` or `send` creates; mid-loop `send` calls stream outward as live updates; stopped-world Proposals and `question` elicitations travel as standard interactive client requests; and `done` or `fail` settles the caller's request.
- **Over symmetrical `MCP` (`/mcp`):** A Plurnk workspace—or a specific persona-governed session inside it—projects outward as a standard MCP server, letting external editors, meta-harnesses, or peer Plurnk daemons invoke durable Plurnk agency across trust boundaries without knowing anything about Plurnk's internals.
- **Over the Watch stream (`/notifications` SSE):** Passive observers—browser tabs, mobile PWAs, household dashboards—follow discrete workspace transitions (settled replies, started loops, pending proposals, targeted questions, schedule updates, and file changes) and self-heal missed events on reconnect without polling or holding idle sessions awake.

Because a shell pipeline, an interactive terminal session, a browser tab, a `plurnkbot` Telegram group, and **Funishments** all drive this single messaging substrate, mastering one mental model unlocks every surface.
With Plurnk's principles (Part I) and virtual-machine paradigms (Part II) in place, Part III steps up to the keyboard to wield every surface of the operating environment—starting with installing and supervising Plurnk ([Chapter 8: *Installing Plurnk*](../part-3-practices/08-installing-plurnk.md#sec-installing-plurnk)).
