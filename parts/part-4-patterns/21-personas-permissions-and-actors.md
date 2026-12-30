<a id="sec-personas-permissions-actors"></a>

# Chapter 21: Personas, Permissions, and Actors

<a id="sec-mapping-product-tenancy"></a>

## 21.1 Permissions: Workspace Tenancy and Bilateral Authority

As soon as an agentic application serves more than one human—parents and children in a household, instructors and students in a course, or managers and specialists on an operations desk—identity and permissions become the hardest part of the product.
If every user shares one anonymous prompt pipe, one person's private coaching leaks into another person's screen, and anyone who talks the model into calling a mutation tool can approve their own assignments or delete someone else's work.

Plurnk spares your application from building a custom authorization engine by giving every workspace three distinct tenancy roles ([Table 21.1](#tbl-household-tenancy)) and enforcing bilateral actor attribution across both schedules and chat turns ([Figure 21.1](#fig-tenancy-delegation)).

| Household Role | Plurnk Authority | What It Can Do in **Funishments** |
| :--- | :--- | :--- |
| **Parent / Host Operator** | **Steward** (`acp:funishments`) | Configure models, attach MCP servers and Scouting skills, manage `FUNISHMENTS_ROSTER_SUBJECTS`, and inspect full workspace state in Plurnk Web or Term |
| **Express Web Backend** | **Driver + Delegate** (`session:funishments`) | Hold one shared `PlurnkAcpClient` connection (admitted via `PLURNK_AUTH_DELEGATES`), synchronize the SCIM roster, and forward each logged-in user's verified `actor` ID |
| **Logged-In Family Member** | **Participant** (`acp://<robloxSub>`) | Create and view obligations, submit assigned chores for `review`, verify obligations they *own*, and chat in their own isolated coaching thread |
| **Scoutmaster Gookie** | **Confined Persona Session** (`session://gookie`) | Coach individual members under `visibility: actor`, assign or review `session://gookie`-owned obligations, and call narrow `/mcp` study-deck tools |

<a id="tbl-household-tenancy"></a>
*Table 21.1: Mapping **Funishments**'s household and runtime actors onto Plurnk's tenancy model*

<a id="fig-tenancy-delegation"></a>

```mermaid
flowchart TD
    PARENT["Parent Browser (acp://10042)"] -->|"Cookie Session"| BFF["Funishments Express Tier (delegates verified actor ID)"]
    SCOUT["Scout Browser (acp://2849103)"] -->|"Cookie Session"| BFF
    BFF -->|"schedule.*({ actor })"| SCHED["Plurnk Schedule Ledger (enforces owner vs. assignee)"]
    BFF -->|"createActorSession (visibility: actor)"| GOOKIE["session://gookie (isolated per-member threads)"]
```

*Figure 21.1: Delegated multi-actor requests flowing from OIDC browser sessions through Express into Plurnk's actor-enforced workspace.*

Look at how much backend authorization code disappears when **Funishments** forwards `{ actor: member.subject }` onto every schedule mutation (`src/plurnk/PlurnkWorkspace.ts`):

```ts
async setScheduleStatus(
  alias: string,
  status: "open" | "review" | "done" | "fail",
  actorSubject: string,
) {
  try {
    return await this.#client.schedule.status(
      { workspace: "funishments", alias, status },
      { actor: actorSubject },
    );
  } catch (error) {
    mapPlurnkError(error); // RFC 9457 403 -> HTTP 403 AuthorizationError
  }
}
```

**Funishments** never has to query a database to check whether the logged-in teenager is allowed to mark `knots-check` as `done` or delete his sister's chore.
Because Plurnk knows the task's `owner` (`session://gookie` or `acp://10042`) and `assignee` (`acp://2849103`), any attempt by a non-owner assignee to skip `review` and self-approve `done`—or edit or remove an obligation they do not own—is rejected automatically by `plurnk-service` with an RFC 9457 `403` Problem, which `mapPlurnkError` translates straight into an HTTP `403` response.

<a id="sec-zero-shadow-actor-rosters"></a>

## 21.2 Actors: OIDC Sign-In and Zero-Shadow Rosters

Without a shared actor directory, an application ends up maintaining a local `users` table, avatar upload folders, and synchronization jobs just to keep its AI service aware of who is who.
**Funishments** deletes all four by pairing external OpenID Connect login with Plurnk's native SCIM 2.0 `workspace.actors` directory ([§13.4 (*File Membership and Workspace Actors*)](../part-3-practices/13-skills-personas-and-policy.md#sec-members-and-actors)):

1. **Minimal OIDC login with immediate token discard:** Family members sign in through Roblox OpenID Connect (Authorization Code + PKCE `S256` with minimal `openid profile` scopes—handy in a household where every kid already has a Roblox account and avatar). The immutable numeric OIDC `sub` claim (`"2849103"`) is checked against `FUNISHMENTS_ROSTER_SUBJECTS`; if admitted, **Funishments** stores only `actor_subject` in its lightweight HTTP cookie session and discards the OAuth tokens immediately.
2. **Closed workspace roster (`PLURNK_ACTORS_POLICY = "closed"`):** At startup, `AcpPlurnkWorkspace` locks the workspace actor policy to `"closed"` so unprovisioned external actor IDs can never create ad-hoc threads or obligations.
3. **Non-destructive SCIM synchronization (`client.actors.patch`):** Whenever the app boots or a member signs in, **Funishments** reconciles `FUNISHMENTS_ROSTER_SUBJECTS` into `workspace.actors` using partial SCIM patches—activating current members, marking removed subjects `active: false` (so historical completions and audit trails stay intact without permitting new turns), and refreshing display names and avatar URLs without overwriting operator-curated SCIM fields like time zones or titles:

```ts
// Synchronize an OIDC login into Plurnk's closed SCIM actor roster:
await client.actors.setPolicy("closed", { workspace: "funishments" });

await client.actors.patch({
  workspace: "funishments",
  actor: {
    id: oidcClaims.sub,               // -> acp://2849103
    userName: oidcClaims.preferred_username,
    displayName: oidcClaims.name,
    photos: [{ value: oidcClaims.picture, primary: true }],
    active: allowlistedSubjects.has(oidcClaims.sub),
  },
});
```

Notice one clean modeling boundary in **Funishments**: **only humans live in `workspace.actors`**.
**Scoutmaster Gookie** is addressed everywhere by her session URI (`session://gookie`) and never inserted as a synthetic SCIM `User` row.
That single distinction lets both the UI and the scheduler tell human obligations (`owner: "acp://10042"`) apart from AI-coached obligations (`owner: "session://gookie"`) without boolean `is_bot` flags or brittle username conventions.

<a id="sec-structural-role-boundaries"></a>

## 21.3 Personas: Addressing Inference Without Hardcoding Models

Embedding raw provider SDKs directly inside an application backend couples your web server to model identifiers, prompt templates, and tool arrays—turning every model upgrade, prompt tweak, or tool-permission change into an application redeploy.
In Plurnk's model of inference, **an application never addresses a raw language model; it addresses a named Persona (`PERSONA.md`) inside a workspace** ([§13.3 (*Personas: Identity, Ceilings, and Actor Isolation*)](../part-3-practices/13-skills-personas-and-policy.md#sec-personas)).

In a family or classroom product, that persona must feel warm, personal, and continuous to each learner while holding two hard structural guarantees:

- **Cross-member privacy:** Sam's frustrations with First Aid requirement 5—and a parent's private coaching check-in asking how both children are progressing this week—must never leak into another family member's chat transcript.
- **Hard capability confinement:** No matter how creatively a bored teenager prompts **Scoutmaster Gookie**, she must be structurally incapable of running shell commands, overwriting application source files, or escalating her own workspace permissions.

**Funishments** keeps all model routing, character, UI presentation hints, and fine-grained tool permissions out of its TypeScript codebase by declaring them once in `.agents/personas/gookie/PERSONA.md`:

```markdown
---
name: gookie
title: Scoutmaster Gookie
description: Household accountability, Scouting, and study coach.
visibility: actor
metadata:
  funishments:
    avatarUrl: /agent.svg
    sendIcon: "->"
scopes:
  - entries:write
  - files:read
  - mcp:brave:brave_web_search
  - mcp:funishments
  - net:read
  - schedule:write
skills:
  - scouts
  - curriculum
  - play
mcp:
  - brave
  - funishments
---

Follow `AGENTS.md` and the living reward framework in
`workspace:///rewards.md`, tailoring each response to the active
`acp://<id>` speaker while keeping per-member threads isolated.
```

Notice three Plurnky details working together in that definition:

- **Cold-boot presentation hydration (`client.personas.profiles`):** At startup, **Funishments** calls `client.personas.profiles({ cwd })` to validate `FUNISHMENTS_PLURNK_PERSONA` and read `{ name, title, description, metadata }` without waking a cold workspace—and because `personas.profiles` strips prompt `body`, filesystem paths, and capability ceilings at the daemon boundary, even an attenuated `session:funishments` driver can hydrate navbar chrome safely.
- **Surgical capability scoping (`mcp:brave:brave_web_search` vs. `mcp:funishments`):** Capability tokens narrow authority right down to an individual tool on an external MCP server while omitting host `exec` (`sh`, `js`) and host-disk `files:write` altogether.
- **Verified `acp://<id>` actors driving living policy (`workspace:///rewards.md`):** Because actor attribution is enforced structurally on the wire rather than self-reported in chat prose, Gookie knows whether a parent (`acp://10042`) or a Scout (`acp://2849103`) is speaking—allowing parents to amend standing household reward rules in `workspace:///rewards.md` (`entries:write`) in conversation while keeping Scouts confined to earning and haggling strictly *within* those rules.

On the application side, `PlurnkChatGateway` binds `persona: "gookie"` through `createActorSession`, intersecting the persona's declarative ceiling with the web server's own fail-closed runtime scope floor (`Persona ⊓ Runtime`):

```ts
this.#actorSession = createActorSession(client, {
  cwd: config.plurnk.cwd,
  workspaceName: "funishments",
  sessionId: "gookie",
  persona: "gookie",
  create: true,
  delegateActor: true,
  visibility: "actor",
  attenuate: true,
  scopes: [
    "entries:write", // Author policy/worksheets in workspace:///
    "files:read",    // Read checked-in curriculum & reference docs
    "mcp",           // Bounded further by PERSONA.md's mcp:* scopes
    "net:read",      // Read allowlisted reference URLs if enabled
    "schedule:write" // Assign or review obligations
  ],
});
```

Look at everything `PlurnkActorSession` handles for **Funishments**'s `/chat` routes out of the box:

- **Fail-closed startup:** When `delegateActor: true` is set, `PlurnkActorSession.open()` verifies that `plurnk-service` actually applied `visibility: "actor"` and a narrowed capability scope—throwing immediately and refusing to send prompts if a misconfiguration ever left the session unattenuated.
- **Zero-table per-member history pagination:** When Sam opens `/chat`, `actorSession.history({ id: "2849103", handle: "sam", name: "Sam" }, cursor)` fetches strictly Sam's conversation slice from `GET /acp/funishments/gookie/messages?actor=2849103&projection=messages`—so a sibling's fifty-message study session earlier that afternoon never evicts Sam's thread or crosses his screen.
- **Isolated per-member turn state:** `actorSession.subscribe(profile, { onMessage, onState, onElicitation })` tracks `thinking`, `pendingSends`, and structured questions independently per human actor, deduplicating accidental double-clicks within a five-second window (`DEFAULT_DEDUP_WINDOW_MS`) and surviving `plurnk-service` idle hibernation without polling loops.

<a id="sec-zero-duplication-entries"></a>

## 21.4 Zero-Duplication Media and Skill Assets via `/entries`

Rich coaching rarely stops at plain text.
When **Scoutmaster Gookie** teaches square lashings, contour lines, or tourniquet placement, she attaches visual figures bundled inside mounted Scouting skills (`skill://scouts/figures/tourniquet.webp`) or writes custom SVG diagrams and study checklists into virtual workspace storage (`workspace:///sam/campout-menu.md`).

Without a unified resource endpoint, surfacing agent-referenced assets safely to authenticated end users requires copying skill directories into your web server's `public/` tree at build time, syncing generated files to object storage, and inventing signed download tokens.

Because `plurnk-service` exposes every workspace resource through `/acp/<workspace>/entries` with capability enforcement and HTTP `ETag` revisions ([§14.2 (*Driving Workspaces and Actor Sessions over `/acp`*)](../part-3-practices/14-runtime-plurnk.md#sec-acp-client-sdk)), **Funishments** needs zero duplicate asset storage.
Whenever `renderThreadMessage` sees an `ActorMessageAttachment` pointing to `skill://...` or `workspace:///...`, it rewrites the link onto a twenty-line authenticated Express route (`/chat/entries?target=...`) backed directly by `client.readEntry`:

```ts
app.get("/chat/entries", requireMemberSession, async (req, res) => {
  const target = String(req.query.target ?? "");
  if (!target.startsWith("skill://") && !target.startsWith("workspace:///")) {
    res.status(404).end();
    return;
  }
  const entry = await client.readEntry({
    workspace: "funishments",
    target,
    ifNoneMatch: req.headers["if-none-match"],
  });
  if (entry.status === 304) {
    if (entry.etag) res.setHeader("ETag", entry.etag);
    res.status(304).end();
    return;
  }
  if (entry.etag) res.setHeader("ETag", entry.etag);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.type(entry.contentType).send(Buffer.from(entry.bytes));
});
```

Check what that thin route gives **Funishments** automatically:

- **Strict URI confinement:** Allowing only `skill://` and `workspace:///` prefixes guarantees a crafted query string can never probe `ops://`, `reasoning://`, `session://`, or host files.
- **Browser `ETag` caching:** Forwarding `If-None-Match` and `ETag` turns repeated merit-badge figure loads across `/chat` and `/play/:alias` into zero-byte `304 Not Modified` responses.
- **Active-content sandboxing:** SVG and HTML entries carry `X-Content-Type-Options: nosniff` (and `Content-Security-Policy: sandbox` / attachment disposition on `plurnk-service`'s own `/entries` route) so agent-authored diagrams can never execute scripts inside your application's origin.

With multi-actor logins, bilateral task permissions, per-Scout coaching isolation, and media streaming running cleanly on Plurnk, **Scoutmaster Gookie** needs encyclopedic mastery over every rank, special award, and merit badge before she authors a single lesson.
In [Chapter 22: *Deep Skills: Zero-RAG Domain Corpora*](22-deep-skills.md#sec-deep-skills), we package that entire quarter-gigabyte illustrated library as a zero-RAG **Deep Skill** (`skill://scouts/`), before building **Funishments**'s narrow domain `/mcp` hands in [Chapter 23: *Narrow Domain /mcp Surfaces*](23-narrow-domain-mcp-surfaces.md#sec-narrow-domain-mcp).
