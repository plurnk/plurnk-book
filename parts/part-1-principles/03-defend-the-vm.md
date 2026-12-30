<a id="sec-defend-the-vm"></a>

# Chapter 3: Defend the VM, Standardize the Boundary

<a id="sec-bitter-lesson-vm"></a>

## 3.1 Muscle, Not Fat

Applied to agentic tooling, Rich Sutton's *Bitter Lesson*—that general methods scaling with intelligence inevitably outrun clever hand-coded domain tricks—is usually read as a mandate to build the thinnest possible harness.
In the popular imagination, the harness will simply wither away like the state after a Communist revolution.
Plurnk rejects that conclusion in favor of what looks, at first glance, like a deliberately "fat" runtime.

The plurnky reading of the Bitter Lesson is that models will only keep getting stronger—and are already far more capable than most tooling assumes.
To use that strength, a model needs an environment sophisticated enough to hand it real leverage.
Plurnk's bulk is muscle, not fat: it expands the surface area the model directly owns rather than shrinking the environment down to a chat loop and a shell escape.

Where thin wrappers drop the model into `sh` and wish it luck, Plurnk synthesizes three older systems ideas—Plan 9's everything-is-a-URI namespace, Smalltalk's persistent live image, and Emacs's uniform text and selection algebra—into a virtual machine built for a stochastic operator.
Every resource in a workspace, from project files and MCP tool schemas down to the model's own distilled `note` entries, lives in one addressable namespace and gets indexed automatically so the model's operations and pattern queries compose across all of them.

That uniform substrate avoids the friction of falling back on raw Unix command-line tools for routine discovery and editing.
A capable model can certainly muddle through with `ripgrep` and `python`—assuming both happen to be installed—but every Unix utility brings its own flag dialect, output quirk, escaping trap, and failure mode.
The virtual machine won't be sublimated away by stronger models, because it isn't heuristic scaffolding trying to think on the model's behalf; it is deterministic plumbing built to serve and amplify stochastic intelligence rather than substitute for it.

The bet Plurnk is making here is that a completely new and unfamiliar notation that's designed for the model will be more ergonomic for the model than an extremely familiar notation designed for 1970s-era PDP-11 terminals.

> [!NOTE]
> **Paying Down the Unfamiliarity Tax**
>
> Frontier models arrive with billions of tokens of `grep`, `git`, and `python` in pretraining and zero pretraining on Plurnk's virtual machine.
> Plurnk pays down that unfamiliarity tax in two ways: every built-in verb presents as a standard MCP tool call whose schema loads on demand, and the parser absorbs harmless model syntax near-misses automatically rather than burning retry turns on pedantic formatting errors ([§4.3 (*Laziness and Forgiveness*)](../part-2-paradigms/04-the-plurnk-environment.md#sec-laziness-and-forgiveness)).

<a id="sec-open-standards-surface"></a>

## 3.2 Open Standards at the Surface

Plurnk is the most weird in the middle, and strives to be the least weird at the surface ([Table 3.1](#tbl-core-and-crust)).
Every boundary around the virtual machine is built to align strictly with open, community-governed specifications.
Inside a turn, every capability speaks MCP: Plurnk's built-in verbs—even its `sh` shell executor—present to the model with the exact same MCP tool shape and behavior as any third-party server.
On disk, workspaces ingest portable plain-text contracts (`AGENTS.md`, `SKILL.md`, `mcp.json`) rather than single-vendor configuration silos.

In fact, open standards are the *only* way to talk to Plurnk.
We dogfood that rule internally: Plurnk's CLI, Term, Web workbench, and `plurnkbot` all communicate with `plurnk-service` exclusively through standard `ACPv2`, `MCP`, OAuth 2.1, and `/notifications` SSE plumbing, with zero private backdoors.
That contrarian core wrapped in a conventional crust means building with Plurnk incurs neither vendor lock-in nor bespoke protocol tax.

| Contrarian Core *(Inside the VM)* | Conventional Crust *(At the Boundary)* |
| :--- | :--- |
| Unified URI namespace across files, logs, notes, and tools ([Chapter 5: *The Plurnk Primitives*](../part-2-paradigms/05-the-plurnk-primitives.md#sec-plurnk-primitives)) | `ACPv2` (`/acp`) for CLI, Term, Web, editors, and host apps |
| Model-owned context curation with zero compaction ([Chapter 2: *The Perpetual Stew*](02-perpetual-stew.md#sec-perpetual-stew)) | Symmetrical `MCP` (outbound tool host and inbound `/mcp` server) |
| Six-dialect bulk pattern and symbol engine | Portable workspace files (`AGENTS.md`, `SKILL.md`, `mcp.json`) |
| Constant single-tool wire envelope and forgiving parser ([§4.3 (*Laziness and Forgiveness*)](../part-2-paradigms/04-the-plurnk-environment.md#sec-laziness-and-forgiveness)) | OAuth 2.1, `/notifications` SSE, POSIX `stdio`, and XDG `.env` cascade ([Chapter 9: *Configuring Plurnk*](../part-3-practices/09-configuring-plurnk.md#sec-environment-cascade)) |

<a id="tbl-core-and-crust"></a>
*Table 3.1: Plurnk's opinionated virtual machine versus its standards-compliant boundary*

<a id="sec-unix-bedrock"></a>

## 3.3 Standing on Unix Bedrock

Plurnk refuses to pretend that a raw 1970s Unix shell is an agentic operating environment—it isn't—yet from the outside, Plurnk behaves like a textbook Unix citizen.
The `plurnk` client slots naturally into `stdio` shell pipelines with honest exit codes and `NO_COLOR` discipline, while `plurnk-service` exposes its entire surface over standard HTTP, WebSocket, and SSE on `http://localhost:1066` (or over a local Unix domain socket when you don't want a TCP port at all).

All configuration flows through a single cascading environment-variable model ([Chapter 9: *Configuring Plurnk*](../part-3-practices/09-configuring-plurnk.md#sec-environment-cascade))—resolved across XDG config paths, the host shell, daemon flags, and scoped service, workspace, or session overrides.
That same configuration plane is surfaced safely back to the model as an MCP tool (redacting secrets at the boundary), giving humans and models one unified way to tune the runtime.
Because every build system, container runtime, and CI runner already speaks environment variables and standard streams, Plurnk drops into existing infrastructure without ceremony.

For an application like Funishments, that discipline pays off immediately: we can swap Scoutmaster Gookie between frontier cloud models and local weights through environment configuration alone, steer workspaces from terminal pipes or Telegram, and embed the entire operating environment over standard `/acp` and `/mcp`.
With the principles behind Plurnk's contrarian core and conventional crust established, Part II steps inside the virtual machine to see how its paradigms actually work.
