<a id="sec-plurnk-environment"></a>

# Chapter 4: The Plurnk Environment

<a id="sec-workspaces-sessions-loops"></a>

## 4.1 Workspaces, Sessions, Loops, and Turns

Every Plurnk session lives inside a workspace.
A workspace usually wraps a project folder on disk (though folderless workspaces like a group chat or household room work the same way), and it also provides shared virtual extended storage across all sessions in that workspace.

Each session owns its own active context log alongside its own private extended storage.
Together, private and shared extended storage act like swap memory for limited model attention, letting a session trade addressable items in and out of active focus—or share findings with sibling sessions—without cluttering the project tree.

You can use Plurnk all day without thinking about any of these layers, yet they are waiting whenever you need behavioral, permission, or attention topologies beyond a single chatbot thread.
Different sessions inside one workspace can run different models, wear different personas, and hold different jobs while sharing a common room.

A session wakes when it receives a prompt, trigger, or event from either a client or Plurnk itself, typically (though not always) provoking a model turn.
Each turn executes one or more tool calls, every one of which returns an addressable receipt in the log.

Every loop is a state machine with explicit completion conditions: the model keeps taking turns until all open work on the loop—pending messages, active streams, or delegated child sessions—is either resolved or explicitly parked to wait at zero token cost.
If open obligations remain unanswered, Plurnk drives another turn rather than letting unfinished work drop on the floor.

Alongside completing its work, the model curates its context as it goes, distilling durable findings into notes and discarding stale bulk.
What the model sees on each turn is almost entirely that curated log, framed by the singular note-taking rule right above it and a compact summary of open obligations and context health right below it ([Table 4.1](#tbl-environment-layers)).

| Scope / Layer | Address Example | Role |
| :--- | :--- | :--- |
| **Workspace storage** | `workspace:///campout-plan.md` | Shared "swap" storage visible across all sessions in the workspace |
| **Session storage** | `session://scoutmaster/draft.md` | Private per-session "swap" storage outside active turn attention |
| **Operating header** | *(Top of turn packet)* | The singular note-taking rule, workspace guidance, and persona policy |
| **Active session log** | `log:///1/2/1/read` | Chronological tool calls, preview receipts, and distilled notes |
| **Status footer** | *(Bottom of turn packet)* | Live summary of workspace files, curation budget, and open obligations |

<a id="tbl-environment-layers"></a>
*Table 4.1: Storage and turn-context layers in a Plurnk workspace*

<a id="sec-three-principals"></a>

## 4.2 Three Principals, One Machine

The model shares every workspace with two deterministic peers: external clients and Plurnk's own internal supervisor (`_plurnk`).
For example, the very first turn of the very first loop in a fresh session isn't a live model call at all, but an automated orientation pass against the virtual machine that survey-bootstraps the model's view of its tools and surroundings at zero inference cost.

Clients reach sessions through the standard client protocol—whether from the terminal, the web workbench, an editor, a favorite meta-harness, or an application built on Plurnk as its agentic operating environment.
Meanwhile, built-in subsystems like the scheduler can trigger a loop on the second Tuesday of every month—or whenever a watched event fires—without spending a single token in the interim.

In **Funishments**, all three principals cooperate inside one household workspace: a Scout checking off campout gear or opening chat acts as the client, daily chore and inspection schedules tick over deterministically inside Plurnk, and **Scoutmaster Gookie** wakes as the model only when a submitted lesson or coaching question actually calls for judgment.

<a id="sec-laziness-and-forgiveness"></a>

## 4.3 Laziness and Forgiveness

Plurnk's interaction with the model is relentlessly lazy.
Its goal at all times is to push only the summary and reference address the model needs to decide what it wants to pull into active context.
When the model runs a noisy shell command, the output arrives as a concise preview receipt that the model can choose to page through—or ignore—at its own discretion.

That laziness extends to tooling itself.
Instead of stuffing every connected server's tool definitions into every prompt, Plurnk exposes one constant tool-call envelope on every turn and invites the model to explore available servers, tools, and parameter documentation on demand:

```json
{
  "server": "plurnk",
  "tool": "read",
  "aside": "inspect Camping Req 9b wording",
  "arguments": { "path": "merit-badges/camping.md", "range": "120,160" }
}
```

Because tool schemas stay out of the window until pulled, a session can be granted dozens—or hundreds—of MCP servers with thousands of tools despite finite context limits.

Pairing lazy discovery with a single flexible envelope requires the runtime to be equally forgiving.
Every model emission passes through **Reflective Emission Normalization (RENO)**: whenever there is no ambiguity about what the model was trying to express, Plurnk rewrites minor syntax or parameter near-misses as if the model had written them canonically the first time.
That saves wasted retry turns and keeps *attractive syntax and semantic errors* out of the context log—where they would otherwise tempt the model into repeating its own mistakes—reserving explicit error hints strictly for calls whose intent is genuinely ambiguous.
