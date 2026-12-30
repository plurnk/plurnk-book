<a id="sec-narrow-domain-mcp"></a>

# Chapter 23: Narrow Domain /mcp Surfaces

<a id="sec-drawing-domain-boundary"></a>

## 23.1 Drawing the Domain Boundary: Why Six Tools Beat Raw SQL

Once an embedded persona has isolated participant threads ([Chapter 21: *Personas, Permissions, and Actors*](21-personas-permissions-and-actors.md#sec-personas-permissions-actors)) and an entire reference library mounted as a Deep Skill ([Chapter 22: *Deep Skills: Zero-RAG Domain Corpora*](22-deep-skills.md#sec-deep-skills)), she needs domain hands to create study experiences and record domain outcomes inside your application.

Teams wiring mutation tools onto an application agent tend to fall into one of two opposite traps:

- **Exposing raw storage or shell access:** Handing an embedded persona direct SQL write access or a shell escape to mutate application tables bypasses domain validation, audit trails, and cross-service invariants the first time a user asks for an unusual exception.
- **Rebuilding generic runtime plumbing inside MCP:** Wrapping forty endpoints for user lookups, recurring calendar rules, task status checks, and file uploads bloats the model's tool schema with undifferentiated plumbing that `plurnk-service` already provides natively.

**Funishments** ([github.com/possumtech/funishments](https://github.com/possumtech/funishments)) draws a razor-thin line between the operating environment and its own domain.
Because **Scoutmaster Gookie** already inspects the family roster through `acp://*`, manages general chores and `#review` approvals through native workspace schedules, and saves custom SVG illustrations directly into `workspace:///` entries ([§21.4 (*Zero-Duplication Media and Skill Assets via `/entries`*)](21-personas-permissions-and-actors.md#sec-zero-duplication-entries)), **Funishments**'s entire `/mcp` server (`src/mcp/FunishmentsMcp.ts`) exposes **only six tools** and one read-only snapshot resource ([Table 23.1](#tbl-funishments-mcp-surface)).

| `/mcp` Tool or Resource | Posture | Domain Invariant It Owns |
| :--- | :--- | :--- |
| `set_play_deck` | Mutating (idempotent) | Validate Magic Markdown syntax and attach a deck to an existing schedule `alias` (or mint a schedule + deck atomically) |
| `get_play_task` | Read-only | Inspect one Play deck alongside `firstTryScore`, per-card `dwellSeconds`, attempt history, and `<textarea>` answers |
| `list_play_tasks` | Read-only | Filter active Play tasks and telemetry by `assignee` (`acp://<id>`) or `occursToday` |
| `reopen_play_card` | Mutating (idempotent) | Reopen a single card with coaching `feedback`, preserve solved sibling cards, and revert the Plurnk schedule to `open` |
| `get_reward_ledger` | Read-only | Summarize factual payouts across `today`, `tomorrow`, `upcoming`, `unsettledTotal`, and `recent14dSettledTotal` |
| `issue_reward` | Mutating | Mint or amend in place (via `alias`) a 1-tap payout schedule on the disbursing parent's board and sync `reward_payouts` |
| `mcp:///play-and-rewards` | Resource | Single-read JSON snapshot combining active Play tasks and the factual reward ledger |

<a id="tbl-funishments-mcp-surface"></a>
*Table 23.1: The complete domain `/mcp` surface of **Funishments***

Every tool in [Table 23.1](#tbl-funishments-mcp-surface) crosses two systems atomically—updating **Funishments**'s own SQLite tables while keeping `workspace.schedule` in lockstep over `/acp`—so **Scoutmaster Gookie** can never leave an orphan study deck or an out-of-sync reward row behind.

<a id="sec-magic-markdown-play"></a>

## 23.2 Generative Study Artifacts: The Magic Markdown Play Engine

Asking a language model to generate interactive learning UIs as raw HTML, React components, or executable JavaScript creates an immediate security and maintenance nightmare.
Instead, **Funishments** follows a pattern worth stealing across almost any vertical: **let the persona author a constrained, declarative Markdown dialect (`skill://play/SKILL.md`), and let deterministic application code compile and grade it**.

In **Funishments**, a **Magic Markdown** Play deck (`src/play/PlayArtifact.ts`) splits cards on a standalone `---` divider, allowing at most one interaction widget per card:

1. **Reading cards (`reading`):** Standard GFM Markdown, KaTeX math, Mermaid diagrams, and `skill://` or `workspace:///` figures with no input widget. Every question card that follows automatically exposes the nearest preceding reading passage inside a collapsible `Reread Card N` `<details>` drawer—and records `first_viewed_at` so **Funishments** measures exact `dwellSeconds` per card.
2. **Choice cards (`choices`):** GFM task-list items (`- [x]` correct, `- [ ]` distractor). One `[x]` item renders single-select buttons; two or more `[x]` items render multi-select checkboxes requiring the exact truth set.
3. **Exact-input cards (`exact_input`):** One `<input value="a|b">` tag listing `|`-separated accepted answers, graded deterministically after stripping outer punctuation, case, leading articles (`a`, `an`, `the`), and compound numeral formatting (`"eight (8)"`).
4. **Written-response cards (`open_input`):** One `<textarea>` synthesis prompt recorded verbatim for Gookie to review once the deck finishes.

Here is the complete `funishments.set_play_deck` call **Scoutmaster Gookie** makes to turn our Chapter 22 Archery nocking chapter and EXIF-verified figure ([§22.3 (*Zero-Scan Visual Fluency with EXIF and `skill://` Pass-Through*)](22-deep-skills.md#sec-zero-scan-visual-fluency)) into `/play/archery-nocking`:

```markdown
### Nocking Geometry

Rest the bow square flush on the arrow rest so the nocking point
sits slightly above square:

![Bow square](skill://scouts/badges/archery/images/p14-fig2.webp)

---

### Alignment Check

Which two rules keep arrow flight clean off the rest?

- [x] Clip the bow square to the string flush against the rest.
- [x] Crimp the nocking locator slightly above the 90-degree mark.
- [ ] Set the nocking point half an inch below the arrow rest.

---

### Ruler Chit Check

Two eighths of an inch equals one over how many inches?

<input value="4|four" placeholder="Denominator">

---

### Teach It Back

In 1-2 sentences, explain why nocking too low causes porpoising.

<textarea placeholder="Explain in your own words"></textarea>
```

Passing that `content` alongside `{ alias: "archery-nocking", title: "Archery: Setting a Nocking Point", assignee: "acp://2849103", recurrence: { repeat: "once" } }` mints both the Plurnk schedule and the interactive deck in a single round-trip.
Trace the full lifecycle of that deck across **Funishments** and `plurnk-service` ([Figure 23.1](#fig-play-deck-lifecycle)):

<a id="fig-play-deck-lifecycle"></a>

```mermaid
flowchart TD
    MINT["Gookie calls set_play_deck"] -->|"Creates schedule + artifact"| STORE["workspace.schedule (open) + task_play_artifacts"]
    STORE -->|"Scout plays /play/archery-nocking"| GRADE["Deterministic SQLite Grader (0 tokens, tracks dwellSeconds)"]
    GRADE -->|"Final card solved"| DONE["schedule.status('done') + sendEvent(#completed)"]
    DONE -->|"Skimmed (<5s) or weak textarea"| REOPEN["reopen_play_card (Card 4 + feedback, schedule -> open)"]
    DONE -->|"Solid mastery"| PRAISE["Gookie congratulates or settles silently"]
```

*Figure 23.1: Lifecycle of a Magic Markdown Play deck from one-call authoring through zero-token grading and surgical single-card coaching.*

Look at the surgical feedback loop on the right branch of [Figure 23.1](#fig-play-deck-lifecycle).
When Sam solves Card 4, **Funishments** transitions `archery-nocking` to `done` in Plurnk and dispatches an actor-attributed completion event ([Chapter 24: *Calm Agentic UX and Social Channels*](24-obligation-ux-and-choreography.md#sec-choreography-and-social)) carrying his `firstTryScore`, reading `dwellSeconds`, and verbatim `<textarea>` explanation.
If Sam spent two seconds on Card 1, guessed thrice on Card 2, and typed `"idk arrows wobble"` on Card 4, Gookie does not wipe out his solved cards—she calls `funishments.reopen_play_card({ alias: "archery-nocking", cardNumber: 4, feedback: "Open the Reread drawer on Card 4 and explain what the tail of the arrow hits when nocked below square." })`, reverting the Plurnk schedule to `open` and lighting up an alert banner directly atop Card 4.

<a id="sec-factual-ledgers-living-policy"></a>

## 23.3 Factual Ledgers Paired with Living Workspace Policy

**Funishments**'s second domain invariant—household rewards (`get_reward_ledger` and `issue_reward`)—illustrates an architectural split that saves agentic applications from brittle policy migrations: **keep your relational database strictly factual, and keep evolving human policy in an editable workspace document**.

In an early iteration of **Funishments**, SQLite triggers enforced a hardcoded daily reward cap (`300 points/day`).
In real family life, that rigid database rule broke within forty-eight hours: a parent wanted to authorize a special weekend milestone bonus above the cap, or withdraw an unsettled pledge without its ghost blocking another payout.

Refactoring that seam cleanly separated **constitutional policy** from **factual accounting**:

1. **Living policy in `workspace:///rewards.md`:** Active bounty scales, pacing guidelines, and bonus rules live in `workspace:///rewards.md`. Because Plurnk enforces verified `acp://<id>` speaker identity on every turn ([§21.3 (*Personas: Addressing Inference Without Hardcoding Models*)](21-personas-permissions-and-actors.md#sec-structural-role-boundaries)), **Scoutmaster Gookie** treats parents (`acp://10042`) as constitutional legislators who can authorize exceptions or update `workspace:///rewards.md` in conversation, while treating Scouts (`acp://2849103`) as participants who earn and haggle strictly *within* `workspace:///rewards.md`.
2. **Factual ledger and in-place amendments in `/mcp`:** `reward_payouts` in SQLite records pure facts—who earned how much, who is disbursing it, when it starts, and whether it has settled—with zero hardcoded policy caps (`get_reward_ledger` reports `today`, `tomorrow`, `upcoming`, `unsettledTotal`, and `recent14dSettledTotal`).

When Gookie calls `issue_reward`, **Funishments** creates (or amends in place when an existing unsettled `alias` is passed) a persistent one-time (`repeat: "once"`) Plurnk obligation assigned directly to the disbursing parent—stamping `funishments:rewardRecipient` and `funishments:rewardAmount` onto the schedule definition so the parent gets a one-tap green checkoff right on their `Tasks` board:

```json
{
  "recipient": "acp://2849103",
  "payer": "acp://10042",
  "amount": 50,
  "title": "Archery Nocking Mastery"
}
```

Synchronizing `reward_payouts` bidirectionally with `workspace.schedule` handles cancellations and audits without extra tools: if Gookie or a parent removes an unsettled `reward-12` schedule (or amends its amount via `issue_reward({ alias: "reward-12", ... })`), the unsettled ledger updates automatically; once Dad taps checkoff (`status: "done"`), the settled payout remains permanently recorded in `reward_payouts` even after the one-time schedule ages off tomorrow's board.

<a id="sec-self-correcting-mcp"></a>

## 23.4 Self-Correcting Schemas, Causal Actors, and Loopback Auth

Hosting a domain `/mcp` endpoint inside your existing web server takes roughly fifty lines of glue over the official `@modelcontextprotocol/server` SDK (`SkillsExtension` + `createMcpHandler`).
Three small implementation habits in `src/mcp/FunishmentsMcp.ts` make that endpoint secure and self-correcting in production:

```ts
function extractPlurnkCausalActors(extra: unknown) {
  const meta = (extra as { mcpReq?: { _meta?: Record<string, unknown> } })
    ?.mcpReq?._meta;
  return Array.isArray(meta?.plurnkActors) ? meta.plurnkActors : undefined;
}

async function runTool(action: () => Promise<unknown>) {
  try {
    const payload = await action();
    return {
      content: [{ type: "text" as const, text: JSON.stringify(payload) }],
    };
  } catch (error) {
    if (error instanceof AppError) {
      return {
        isError: true,
        content: [{
          type: "text" as const,
          text: JSON.stringify({ error: error.code, message: error.message }),
        }],
      };
    }
    throw error;
  }
}
```

- **Loopback or constant-time Bearer admission:** `/mcp` admits direct loopback requests (`127.0.0.1` with zero proxy-forwarding headers) or requests carrying `Authorization: Bearer <secret>` verified via SHA-256 `timingSafeEqual`, rejecting unauthenticated proxied traffic with `401` and `WWW-Authenticate: Bearer`.
- **Ambient `todayDate` and `_meta.plurnkActors` correlation:** Every tool response includes `todayDate` formatted in `FUNISHMENTS_TIME_ZONE` alongside Plurnk's forwarded `_meta.plurnkActors` chain ([§18.2 (*Outbound MCP: Attaching External Tool and Data Servers*)](../part-3-practices/18-plurnk-integrations.md#sec-outbound-mcp))—so Gookie never guesses local calendar rollover around UTC midnight even with host `sh` (`date`) completely stripped from her persona scopes.
- **Actionable `isError: true` domain hints over transport faults:** Throwing an unhandled exception across JSON-RPC tells a model only that a tool crashed. Catching domain `AppError`s inside `runTool` and returning `isError: true` with explicit guidance—*`"Provide a valid cardNumber (1-4)"`* or *`"Settled reward payouts cannot be amended; issue a new payout instead"`*—lets **Scoutmaster Gookie** recover cleanly in a single turn.

With our lazy topology, persona permissions, Deep Skill library, and narrow `/mcp` hands complete, one piece of **Funishments** remains: how obligations, live `/notifications` streams, structured `question` cards, and `@plurnk/plurnkbot` rooms come together into a calm, multiplayer user experience ([Chapter 24: *Calm Agentic UX and Social Channels*](24-obligation-ux-and-choreography.md#sec-choreography-and-social)).
