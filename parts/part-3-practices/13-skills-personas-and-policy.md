<a id="sec-skills-personas-policy"></a>

# Chapter 13: Skills, Personas, and Workspace Policy

<a id="sec-workspace-policy-files"></a>

## 13.1 Plain-Text Workspace Policy: SPEC.md and AGENTS.md

Stuffing every piece of project guidance into a single root prompt file—five hundred lines of architecture lore, database quirks, deployment runbooks, style nitpicks, and personal editor habits—creates an expensive failure mode: you pay for all of it in input tokens and diluted model attention on *every single turn*.

Plurnk avoids that context tax—and avoids vendor-specific dotfile lock-in—by splitting workspace knowledge across four standard Markdown layers, each with a distinct job and lifetime ([Table 13.1](#tbl-policy-files)).

| File / Address | Git Posture | When Sessions See It & What Belongs There |
| :--- | :--- | :--- |
| `SPEC.md` | Committed | **Read on demand:** behavioral contracts, schemas, and architectural invariants |
| `AGENTS.md` | Committed *(+ XDG global)* | **Standing policy:** test commands, commit rules, and non-negotiable team guardrails |
| `AGENTS.local.md` | Untracked (`.gitignore`) | **Standing local overrides:** personal workflow rules, local ports, and host quirks |
| `session://<name>/AGENTS.md` | Daemon-resident | **Per-session instructions:** temporary mission rules (also seeded via `--system-prompt`) |

<a id="tbl-policy-files"></a>
*Table 13.1: How Plurnk separates specification, shared policy, local overrides, and session instructions*

Keep three authoring rules in mind when organizing these files:

1. **If a rule isn't needed on ninety percent of turns, get it out of `AGENTS.md`:** Root `AGENTS.md` and `AGENTS.local.md` (alongside any user-wide rules you keep under `~/.config/plurnk/AGENTS.md` or `~/.agents/AGENTS.md`) ride along as standing instructions on every turn. Keep root `AGENTS.md` short, imperative, and operational—how to verify changes, how to commit, and where `SPEC.md` lives—and put deep subsystem specifications in `SPEC.md` where sessions can slice out just the heading or table they need with `read` ([§5.1 (*Bulk Pattern Matching at Scale*)](../part-2-paradigms/05-the-plurnk-primitives.md#sec-bulk-pattern-matching)).
2. **Scope subtree rules locally:** When a monorepo subdirectory has rules that only matter inside `migrations/` or `firmware/`, drop a nested `migrations/AGENTS.md` there. Plurnk admits nested `AGENTS.md` and `AGENTS.local.md` files automatically at their real project paths without forcing unrelated turns to carry them.
3. **Keep personal ergonomics in `AGENTS.local.md`:** Plurnk enrolls `AGENTS.local.md` into the workspace even when `.gitignore` excludes it, giving you a clean place for machine-specific notes without risking an accidental `git add`.

<a id="sec-agent-skills"></a>

## 13.2 Portable Agent Skills and Progressive Disclosure

Where `AGENTS.md` holds standing workspace rules, **Agent Skills** (`SKILL.md` directories) package reusable workflows, domain playbooks, reference guides, and helper scripts through **progressive disclosure**.

When a session first orients itself in a workspace, it does *not* read the body of every installed skill into memory.
Instead, it surveys only the compact `name` and `description` frontmatter across enabled skills (`skill://*/SKILL.md`).
Only when a task calls for a skill—or when you invoke one explicitly inline as `$play` in your prompt ([§11.3 (*Composer Sigils, Inline Proposals, and Questions*)](11-terminal-plurnk.md#sec-term-sigils-and-gates))—does the session read `skill://<name>/SKILL.md` and pull in any supporting references or scripts inside that folder.

A skill is just a directory whose name matches the `name` field in its `SKILL.md` YAML frontmatter:

```text
.agents/skills/play/
├── SKILL.md
├── references/
│   └── card-widgets.md
└── scripts/
    └── lint-deck.mjs
```

```markdown
---
name: play
description: Author and coach interactive Magic Markdown Play decks
  paired with household schedule obligations in Funishments.
---

# Magic Markdown Play Decks

1. Separate cards with a standalone `---` horizontal rule.
2. Lead factual lessons with a reading passage card before quiz cards
   so learners get a collapsible reference drawer during questions.
3. Consult `skill://play/references/card-widgets.md` for choice,
   exact-input, and open-response card markup.
4. When a learner skims a passage with near-zero dwell time, reopen
   only the missed card with targeted feedback rather than resetting
   the whole deck.
```

Two details make `skill://` folders far sturdier than ad-hoc prompt snippets:

- **Read-only playbooks with runnable scripts:** Sessions can read and search everything under `skill://<name>/`—and can execute helper scripts directly from `skill://<name>/scripts/…` with sibling files preserved—while `skill://` itself refuses model `edit` and `kill` calls so a confused loop can never rewrite its own instructions mid-run. (Plurnk even publishes its own built-in reference manuals under `skill://plurnk/`, such as `skill://plurnk/pattern.md`.)
- **Pinned provenance across local, Git, and MCP sources:** Skills placed under `.agents/skills/`, `~/.config/plurnk/skills/`, `~/.config/agents/skills/`, or `~/.agents/skills/` are discovered automatically (nearer directories override farther ones). Beyond local folders and archives, you can attach skills directly from Git repositories or connected MCP servers—and distill a fresh skill straight out of an interactive session with `/learn`:

```bash
# Discover and pin a skill from a Git repo (locks exact commit hash):
plurnk skills discover https://github.com/plurnk/example-skills.git
plurnk skills add badge-rubrics \
  https://github.com/plurnk/example-skills.git --ref v1.4.0

# Catalog this book once service-wide as opt-in (shared Git checkout):
plurnk skills --scope service add --opt-in plurnk-book \
  https://github.com/plurnk/plurnk-book.git --ref skill

# Inspect and attach a skill published by a connected MCP server:
plurnk mcp skills funishments
plurnk skills add play funishments:///skills/play
```

Notice two details when you attach a Git or MCP skill.
First, Plurnk records the exact Git commit hash or SHA-256 content digest at admission: if an upstream repository moves a tag or a remote server quietly mutates a skill behind your back, Plurnk refuses the drifted source cleanly until you explicitly run `plurnk skills replace`.
Second, passing `--opt-in` at `service` (or `workspace`) scope catalogs the skill once—cloning and caching the repository in shared service storage (or pre-warming read-only host skill trees into `host.db` via `plurnk-service host-cache` at zero per-daemon SQLite quota)—without injecting it into unrelated workspaces until a workspace, persona, or session enables it (`plurnk skills enable plurnk-book` or `/skills --scope session enable plurnk-book`).
Beyond compact procedural playbooks like `$play`, `skill://` directories scale cleanly up to multi-hundred-megabyte illustrated reference libraries that replace external vector-RAG pipelines altogether—a pattern we call **Deep Skills** and unpack end to end in [Chapter 22: *Deep Skills: Zero-RAG Domain Corpora*](../part-4-patterns/22-deep-skills.md#sec-deep-skills).

<a id="sec-personas"></a>

## 13.3 Personas: Identity, Ceilings, and Actor Isolation

Relying on prompt prose alone to confine an agent's role—telling a model *"You are a friendly scoutmaster who only helps with merit badges"* and hoping nobody talks it into running shell commands—fails the moment untrusted input pushes back.

In Plurnk, a **Persona** (`PERSONA.md`, exposed at `persona://<name>/PERSONA.md`) unites **character and instructions** with **model routing, structured output contracts, capability ceilings, and multi-user visibility rules** in one portable definition.
You can store a persona either as a single `.agents/personas/<name>.md` file or as a `.agents/personas/<name>/PERSONA.md` directory alongside supporting reference files and an optional `output.schema.json` contract.

Here is **Scoutmaster Gookie**'s complete persona definition in **Funishments**:

```markdown
---
name: gookie
title: Scoutmaster Gookie
description: Troop merit-badge coach and accountability reviewer.
model: anthropic/claude-sonnet-5-5
effort: medium
visibility: actor
metadata:
  funishments:
    avatarUrl: /agent.svg
scopes:
  - files:read
  - mcp:funishments
skills:
  - scouts
  - curriculum
  - play
mcp:
  - funishments
---

You are Scoutmaster Gookie: encouraging, dry-witted, and allergic to
shortcuts.

- Coach scouts through `$play` study decks using Socratic hints rather
  than handing out answers.
- When an obligation arrives for `#review`, verify concrete evidence
  before marking it `done`, or reopen a specific card with clear notes.
- Never alter reward caps or sign off a parent-owned obligation.
```

Look at how much architectural heavy lifting that YAML frontmatter does before the model reads a single word of prose:

- **Presentation metadata (`title` and `metadata`):** Alongside the lowercase slug `name`, optional `title` and an Agent Skills-compatible `metadata` map let embedding applications and UIs render human-readable names, icons, and domain display hints without hardcoding parallel environment variables ([§21.3 (*Personas: Addressing Inference Without Hardcoding Models*)](../part-4-patterns/21-personas-permissions-and-actors.md#sec-structural-role-boundaries)).
- **Routing defaults (`model` and `effort`):** Binding `gookie` selects her preferred model route (or alias chain, [§9.3 (*Model Discovery, Aliases, Failover Chains, and Effort*)](09-configuring-plurnk.md#sec-models-aliases-effort)) and reasoning effort automatically, while still letting an operator override either per workspace or per session.
- **Monotonic capability ceiling (`scopes`) and active tool/skill selection (`skills`, `mcp`):** Because `scopes` lists only `files:read` and `mcp:funishments`, the virtual machine strips host shell execution (`sh`, `js`), filesystem writes (`files:write`), and outbound web probes from every session running as Gookie—and from any child worker she spawns (pass `scopes: []` when you want a hermetic zero-I/O thinker). Meanwhile, `skills` and `mcp` selectors (`*`, `<alias>`, or `!<alias>`) activate `opt-in` catalog entries and narrow which playbooks and tool servers appear in that persona's sessions without cluttering sibling roles in the same workspace.
- **Participant isolation (`visibility`):** Workspace helpers default to `visibility: workspace` so engineering sessions in the same workspace can collaborate freely. Setting `visibility: actor` partitions message observation by authenticated human participant (`acp://<id>`): when two siblings in **Funishments** message Scoutmaster Gookie, neither child's session view or prompt context can read the other child's private coaching history.
- **Structured deliverables (`outputSchema` or `./output.schema.json`):** Adding an inline `outputSchema` mapping (or placing `output.schema.json` beside `PERSONA.md`) mechanically validates every final `done` payload from that persona against JSON Schema.

Personas follow the same `.agents/personas/` and `~/.config/plurnk/personas/` discovery cascade as skills, and can be set as a workspace or service default (`PLURNK_PERSONA=gookie`), selected per session (`plurnk --persona gookie` or `/persona gookie`), edited live through `persona://<name>/PERSONA.md` or `/personas`, or bound onto delegated specialists via `work({ persona: "gookie", ... })`.

<a id="sec-members-and-actors"></a>

## 13.4 File Membership and Workspace Actors

Workspace policy closes with two concrete perimeter rosters: **which files on disk belong to the workspace** and **which human participants are admitted into the room**.

In a project-backed workspace, Plurnk never vacuum-indexes your entire disk or exposes ignored build junk (`node_modules/`, `.env` secrets, gigabyte artifacts) to model file tools.
By default, workspace **file membership** starts from Git-tracked files (`git:**`, honoring `.gitignore`), `AGENTS.md` and `AGENTS.local.md`, and files created inside the workspace.
Whenever you want to pull untracked documentation into the six-dialect search index and Plurnk Web's `Files` browser—or explicitly exclude tracked directories from model file operations—layer `+` inclusion and `!` exclusion globs with `/members` (or `plurnk members`):

```bash
# Preview how many files a glob matches before admitting it:
plurnk members discover "../shared-handbooks/**/*.md"

# Admit external reference docs and wall off a tracked fixtures folder:
plurnk members add "../shared-handbooks/**/*.md" "!test/fixtures/raw/**"
plurnk members list
```

> [!IMPORTANT]
> **Pair `!` File Exclusions with Capability Scopes**
>
> Excluding a path with `plurnk members` removes it from Plurnk's file tools (`read`, `find`, `edit`, `copy`, `move`, `kill`), Turn-0 directory listings, and Plurnk Web's `Files` browser—but a session that still holds unrestricted host `sh` execution runs with the OS permissions of the daemon user ([§8.3 (*Trust Boundaries and Network Exposure*)](08-installing-plurnk.md#sec-trust-boundaries)).
> Whenever a `!` exclusion is a security boundary rather than context hygiene, pair it with a persona or `--scopes` ceiling that omits `exec`.

Finally, **workspace actors** (`/actors`, `plurnk actors`, or Plurnk Web's `Actors` settings tab) govern the human participants (`acp://<id>`) interacting with a multi-user workspace.
Each actor entry carries a standard profile—handle, display name, role, timezone, locale, and active flag—paired with a workspace admission policy (`open` by default on solo developer setups, or `closed` when only registered members may participate):

```bash
# Lock a household workspace to registered family members only:
plurnk actors policy closed
plurnk actors set 2849103 --handle sam --name "Sam" --role scout --active
plurnk actors set 1048291 --handle dad --name "Dad" --role parent --active
plurnk actors list
```

Notice how cleanly every piece of **Funishments** now locks together without custom glue code: `closed` actor policy defines the family roster, `gookie`'s `PERSONA.md` enforces `visibility: actor` and `scopes: [files:read, mcp:funishments]`, and the `$play` `SKILL.md` teaches her how to author and coach interactive study decks.
In [Chapter 14: *Application Runtime Plurnk*](14-runtime-plurnk.md#sec-runtime-plurnk), we step behind the scenes to see how any external application—illustrated alongside our open-source **`plurnkbot`** chat bridge—drives those workspaces, sessions, and actors programmatically as an application runtime.
