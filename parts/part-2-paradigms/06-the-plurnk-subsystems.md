<a id="sec-plurnk-subsystems"></a>

# Chapter 6: The Plurnk Subsystems

<a id="sec-host-runtimes"></a>

## 6.1 Host Runtimes and Streams

Earlier, we discussed how Plurnk delivers a model-optimized agentic operating environment instead of lazily falling back to the shell.
That was a lie.
I am a dishonest person with a toxic relationship with the truth.
Plurnk absolutely can and will run shell commands—it simply does so on Plurnk's terms, exposing host execution as MCP tool operations that produce addressable streams the model handles with standard Plurnk patterns and paradigms:

```json
{
  "server": "plurnk",
  "tool": "sh",
  "aside": "run troop badge-audit suite and record outcome",
  "arguments": {
    "text": "npm test && echo LAST_AUDIT=pass >> \"$PLURNK_ENV\""
  }
}
```

While plenty of workflows rely exclusively on structured MCP servers without ever touching a host interpreter, plenty of real agentic work requires engaging directly with the host's native shell, Node.js scripts, or even—if available, and strictly against my advice—Python.
Unlike conventional harnesses that block the turn synchronously on every subprocess, Plurnk backgrounds spawned processes by default and moves right on to the next turn.
Waiting is a *choice*—one the model makes explicitly through the built-in `wait` tool.

The only thing more infuriating to me than people still using Python is waking up in the morning after kicking off a major overnight batch, only to discover that a shell command unexpectedly hung and nothing at all got done.
That failure mode should never sit on the easy path.
Even when a model chooses to wait on active work, Plurnk bounds the pause to a finite deadline rather than an unbounded hang, waking the session back up if the stream hasn't settled so the model can inspect error output, intervene, or kill the wedged process—stalling overnight only if it stubbornly demands a marathon timeout or keeps choosing to re-park.

As anyone who has spent five minutes in a Unix shell environment knows, most scripted output is boring noise—and it is boring, expensive noise for a model's precious attention budget too.
Because background streams can be scanned directly with Plurnk's pattern dialects, a confusing dump of raw build chatter collapses into a clean pass/fail one-liner:

```js
// Scan stream output for failures without flooding active context:
plurnk.read({
  path: "exec:///sh/ab3d5678#stdout",
  pattern: "/FAIL|Error:/"
})
```

Addressable channels serve different roles across schemes and media types, and they shine on scripted Unix pipelines.
Models adept at plurnking use separate channels to script bespoke typed output planes alongside standard output and standard error without dirtying the project tree, treat Plurnk's environment subsystem as a lightweight key-value store from inside running scripts, and—with the right permissions—engage in reflective scripting back against Plurnk's own interface.

<a id="sec-workspace-subsystems"></a>

## 6.2 Workspace Subsystems

Plurnk is more than a harness; it is an agentic operating environment.
Alongside its core primitives and host runtimes, Plurnk provides a set of workspace subsystems that the model, external clients, and Plurnk itself can engage to compose behavioral topologies with tailored personas, permissions, tools, skills, and scheduled or event-driven automations ([Table 6.1](#tbl-workspace-subsystems)).

| Subsystem | Role in the Workspace |
| :--- | :--- |
| `env` | Inspect and tune the cascading configuration and key-value environment plane without exposing secret values |
| `mcp` | Discover, attach, authenticate, and toggle external `stdio` and `streamable-http` MCP servers |
| `skills` | Manage portable `SKILL.md` playbooks (`skill://`) and declarative MCP skill activation |
| `personas` | Manage `PERSONA.md` role definitions, actor-visibility rules, capability ceilings, and output schemas (`persona://`) |
| `members` & `storage` | Govern workspace actors (`acp://<id>`), project file membership rules, and physical storage quotas |
| `schedule` | Register durable `schedule:///` timers, daily/sticky obligations (`open` → `review` → `done`), and event triggers |
| `question` | Pose structured, actor-targeted questions back to human participants without wedging unrelated work |

<a id="tbl-workspace-subsystems"></a>
*Table 6.1: Built-in workspace subsystems exposed on the `plurnk` server*

Expressive power only matters if you can guarantee what *won't* happen unless authorized.
Plurnk pairs those composition subsystems with first-class authentication, permission, and visibility controls; while Plurnk does not promise hermetic OS sandboxing on its own, it delivers the exact primitives needed to cooperate cleanly with structured and sandboxed execution environments.

In fact, sophisticated workflows and topologies inside Plurnk's operating environment need not interface with a language model at all.
Through a client endpoint, an application can register a schedule that triggers a script whose output lands in a durable stream that a model may—or may never—be bothered to read.
That separation is philosophically load-bearing: routing every background event through a model turn introduces latency, token cost, and stochastic failure modes into purely deterministic work.

<a id="sec-proposals-and-scopes"></a>

## 6.3 Proposals and Capability Scopes

The ACPv2 protocol that Plurnk builds upon includes a first-class system for gating permissions, typically prompting a user through the client to approve or deny a sensitive operation.
Plurnk embraces and extends this pattern into stopped-world **Proposals**: rather than leaning on crude static tool-name allowlists, consent attaches to target resources and effect classes, aligning with Plurnk's broader permission and perspective controls ([Table 6.2](#tbl-tenancy-and-scopes)) so every session sees only what it needs to see and does only what it is authorized to do.

| Control Plane | Surface | What It Governs |
| :--- | :--- | :--- |
| **Tenancy roles** | `acp` (Steward), `session` (Driver), `actor` (Participant) | Whether a caller administers workspace configuration, drives session loops, or interacts strictly within their own actor perspective |
| **Capability scopes** | `files:read`, `files:write`, `exec`, `mcp:<server>:<tool>`, `net`, `net:read` | Monotonically narrowed ceiling on what a session—or any child it spawns—can touch, down to zero-I/O reasoning |
| **Proposal policy** | `review`, `accept`, `reject` | Stopped-world human or policy consent on host-effecting operations before execution proceeds |

<a id="tbl-tenancy-and-scopes"></a>
*Table 6.2: Tenancy roles, capability ceilings, and proposal gates*

In **Funishments**, parent-child and instructor-student relationships have to be structurally enforced rather than left to fallible prompt instructions begging a model to respect a boundary.
Those boundaries are deterministically designed and deployed in Plurnk, ensuring that **Scoutmaster Gookie** has every skill and tool she needs to design and deliver merit badge lessons without being vulnerable to my ill-behaved kids asking her if she'll reformat the system's root partition.
