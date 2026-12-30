<a id="sec-runtime-plurnk"></a>

# Chapter 14: Application Runtime Plurnk

<a id="sec-plurnk-beneath-your-app"></a>

## 14.1 Plurnk Beneath Your Application

Calling a raw model SDK directly inside a web route handler or background worker starts out deceptively simple—whether in Go, Rust, Rails, C#, Python, or TypeScript—before growing into an accidental second runtime: custom tool-dispatch loops, shadow transcript tables, ad-hoc context-trimming jobs, orphaned child processes when an HTTP request times out, and scant visibility into why a user's turn burned forty thousand tokens at two in the morning.

Running `plurnk-service` as a **language-agnostic agentic runtime** beneath your application keeps that infrastructure out of your web tier.
You keep full ownership of your product's UI, relational domain tables, and login flow in whatever language and stack your team prefers, while delegating durable workspaces, Perpetual Context curation, scheduled obligations, MCP tool execution, and human-in-the-loop gates to `/acp` and `/notifications`.
(In this chapter we tour the wire and SDK seams—and examine our open-source **`@plurnk/plurnkbot`** bridge in action—saving the end-to-end multi-actor web-application blueprint around **Funishments** for [Chapter 21: *Personas, Permissions, and Actors*](../part-4-patterns/21-personas-permissions-and-actors.md#sec-personas-permissions-actors).)

Just as important, Plurnk avoids the inversion-of-control failure mode where a language model ends up sitting in the middle of your application's main loop, waking up on every webhook, checkbox toggle, or room message to "decide" what happens next—injecting multi-second latency, token burn, and stochastic failure modes into deterministic CRUD.
Plurnk is **ruthlessly lazy by design**: workspaces stay cold on disk until touched, model providers and MCP servers initialize only on first use, and passive clients let `plurnk.socket` hibernate at zero megabytes of RAM between bursts.
Your deterministic application stays firmly in the driver's seat—updating actors, checking off human obligations, serving files and `skill://` assets, running scripted macros, and streaming thousands of ambient events at zero token cost—treating inference strictly as an on-demand coprocessor summoned only when real judgment is required.

Because `plurnk-service` runs in its own daemon process boundary and speaks exclusively open wire protocols ([Chapter 3: *Defend the VM, Standardize the Boundary*](../part-1-principles/03-defend-the-vm.md#sec-defend-the-vm)), **any language with standard HTTP, WebSocket, and SSE support is a first-class host**:

- **`/acp`** speaks standard `ACPv2` JSON-RPC 2.0 over Streamable HTTP, WebSocket, `AF_UNIX` domain sockets, or `plurnk acp` `stdio` pipes—usable directly from official ACP SDKs across ecosystems or plain JSON-RPC clients (recall from [§12.4 (*Native Desktop Integration and `plurnk-omarchy`*)](12-web-and-desktop-plurnk.md#sec-desktop-and-omarchy) that `plurnk-omarchy` drives this exact surface using nothing beyond standard-library HTTP and SSE).
- **`GET /notifications`** streams live workspace, session, and gate transitions over standard W3C Server-Sent Events ([Chapter 15: *Plurnk Notifications, Streams, and Schedules*](15-plurnk-notifications.md#sec-plurnk-notifications)).
- **`GET` / `PUT /acp/<workspace>/entries`** reads and writes workspace files, `skill://` assets, and `workspace:///` Extended Storage blobs over ordinary HTTP with `ETag` concurrency and caching, returning RFC 9457 `application/problem+json` on errors.

Keeping `plurnk-service` in its own process boundary also isolates SQLite WAL writers and child executors from your application server's request threads or event loop ([Table 14.1](#tbl-runtime-topologies)).

| Topology | How Your App Connects | Best Fit |
| :--- | :--- | :--- |
| **Socket or loopback sidecar** | `http://127.0.0.1:1066/acp`, `PLURNK_SOCKET`, or `plurnk acp` `stdio` | Production web apps and bots in any language on a single host (pairs with `plurnk.socket`) |
| **Supervised child process** | Spawn `plurnk-service start` and await its `stdout` readiness line (or `Launch.start(...)` in JS/TS) | Self-contained desktop appliances, CLI wrappers, and hermetic integration tests |
| **Authenticated remote service** | `https://` / `wss://` with OIDC or Workload Authorization Grants | Containerized microservices and polyglot multi-node deployments |

<a id="tbl-runtime-topologies"></a>
*Table 14.1: Deployment topologies for applications built on `plurnk-service`*

Any host language can supervise a private child daemon by spawning `plurnk-service start`, waiting for its single structured `plurnk-service acp=<url> db="..." route="..."` readiness line on `stdout`, and sending `SIGTERM` on shutdown; for TypeScript and JavaScript hosts, `@plurnk/plurnk-service/launch` wraps that handshake into one call:

```ts
import Launch from "@plurnk/plurnk-service/launch";

const daemon = await Launch.start({
  command: ["plurnk-service", "start"],
  env: process.env,
  stateRoot: "/var/lib/my-app/plurnk",
  lifetime: "private",
  readyTimeoutMs: 15_000,
  stopGraceMs: 10_000,
});

// daemon.url -> "http://127.0.0.1:1066/acp"
// Later, on SIGTERM:
await daemon.stop();
```

<a id="sec-acp-client-sdk"></a>

## 14.2 Driving Workspaces and Actor Sessions over `/acp`

Whether you call `/acp` from Go, Rust, Ruby, or TypeScript, the runtime workflow follows the same three operations: bind or resume a `<workspace>#<session>` handle, dispatch prompts stamped with verified causal participant profiles (`{ id, handle, name }`), and stream entries or handle Proposal gates as turns progress.

When your backend happens to be written in TypeScript or JavaScript—as both `plurnkbot` and **Funishments** are—`@plurnk/plurnk-acp/client` packages those wire conventions into two high-level building blocks:

- **`PlurnkAcpClient`** manages a resilient WebSocket, Streamable HTTP, or Unix-socket `ACPv2` connection to `/acp`—automatically resuming from the last observed cursor across transient disconnects (`replayOnReconnect: "cursor"`), yielding cleanly when a socket-activated daemon hibernates (`passive: true`), routing Proposal and structured-question gates to typed callbacks, and exposing first-class helpers for workspaces, actors, schedules, files, and URI entries.
- **`createActorSession`** layers a **multi-user thread multiplexer** on top of a single session (`<workspace>#<session>`), stamping verified causal participant profiles onto outbound prompts, paginating per-user message history, and streaming live deltas back to each human user's thread.

Here is how an application backend wires up both—synchronizing a logged-in user into the workspace's actor roster, sending a turn on their behalf to **Scoutmaster Gookie**, and streaming a skill diagram directly to an authenticated HTTP route with ETag support:

```ts
import {
  PlurnkAcpClient,
  createActorSession,
} from "@plurnk/plurnk-acp/client";

const client = new PlurnkAcpClient({
  url: "http://127.0.0.1:1066/acp",
  transport: "websocket",
  passive: true,
  replayOnReconnect: "cursor",
  getToken: () => mintBackendToken(),
  clientInfo: { name: "funishments-web", version: "1.0.0" },
});

// 1. Sync a logged-in human user into the workspace actor directory:
await client.actors.patch({
  workspace: "funishments",
  actor: {
    id: "2849103",
    userName: "sam",
    displayName: "Sam",
    active: true,
  },
});

// 2. Multiplex per-user threads onto one actor-isolated session:
const coach = createActorSession(client, {
  cwd: "/srv/funishments",
  workspaceName: "funishments",
  sessionId: "gookie",
  create: true,
  delegateActor: true,
});

const turn = await coach.send(
  { id: "2849103", handle: "sam", name: "Sam" },
  "Can we review my First Aid merit badge notes?",
);

// 3. Read a skill diagram or workspace entry with ETag caching:
const asset = await client.readEntry({
  workspace: "funishments",
  target: "skill://play/diagrams/tourniquet.svg",
  ifNoneMatch: requestEtag,
});
```

Notice what your application *didn't* have to build:

- **Zero shadow transcript database:** `coach.history(actor, { before, limit })` pages per-actor conversation history straight from `plurnk-service`, while `visibility: actor` on `gookie`'s persona ([§13.3 (*Personas: Identity, Ceilings, and Actor Isolation*)](13-skills-personas-and-policy.md#sec-personas)) guarantees inside the virtual machine that Sam's turns and replies stay isolated from every other user sharing that session.
- **Zero bespoke media duplication:** `client.readEntry` (backed by `/acp/<workspace>/entries`) streams files, `skill://` media, and `workspace:///` Extended Storage blobs with standard HTTP `ETag` / `304 Not Modified` semantics, while `client.writeEntry` writes binary or text artifacts with optimistic `ifMatch` concurrency control.
- **First-class gate control:** Whenever your application wants to surface stopped-world Proposals or structured `question` prompts inside its own UI rather than auto-settling them, `onPermissionGate` and `onElicitationGate` hand your backend live gate controllers that resolve—or withdraw cleanly if settled simultaneously in Plurnk Web or Plurnk Term.

<a id="sec-runtime-tokens-and-delegation"></a>

## 14.3 Scoped Tokens, Workload Grants, and Delegation

As soon as an application sits between end users and `plurnk-service`, trust comes down to two questions: how does your backend authenticate itself to the daemon, and how does it ensure each user or microservice holds only the authority it deserves?

Plurnk supports two complementary bearer-token paths:

1. **External OIDC / OAuth 2.1 tokens** when your organization already runs an identity provider ([§9.4 (*Authentication, Proposal Governance, and Spend Accounting*)](09-configuring-plurnk.md#sec-auth-proposals-quotas)).
2. **Zero-IdP Workload Authorization Grants (`PLURNK_AUTH_WORKLOADS`)** when your application and `plurnk-service` run together on a server, container network, or homelab without an external auth server. Using the daemon's auto-managed `0600` `ES256` workload signing key, your backend signs a short-lived workload assertion and exchanges it at `POST /auth/token` for a scoped `at+jwt` access token ([Chapter 17: *Authentication, Security, and Hardening*](17-auth-security-and-hardening.md#sec-securing-and-hardening)).

Either way, capability scopes can be narrowed down to a specific role and symbolic workspace name ([Table 6.2](../part-2-paradigms/06-the-plurnk-subsystems.md#tbl-tenancy-and-scopes)):

- `acp:funishments` — Full workspace steward administration (models, MCP servers, personas, schedules, and actor policy) confined strictly to the `funishments` workspace.
- `session:funishments` — Drive sessions and submit prompts in `funishments` without altering daemon or workspace configuration.
- `actor:funishments` — Participate strictly as the token's own `sub` actor identity (`acp://<sub>`), unable to read other actors' threads or administer workspace settings.
- `files:write:funishments` and `files:read:funishments` — Direct collaborative file editing or read-only asset access with zero prompt or session authority.

When a backend service authenticates human users on its own (for example, via Roblox OIDC or Telegram user IDs) and forwards schedule mutations or chat prompts on their behalf (`{ actor: "2849103" }`), listing that backend's workload subject in `PLURNK_AUTH_DELEGATES` authorizes **verified actor delegation**—letting the daemon enforce bilateral `(owner, assignee)` schedule permissions and per-actor visibility natively while refusing any attempt to impersonate the local operator.

<a id="sec-plurnkbot-case-study"></a>

## 14.4 Case Study: `@plurnk/plurnkbot` in Production

To see how these runtime primitives compose in a real open-source codebase, look at **`@plurnk/plurnkbot`** ([github.com/plurnk/plurnkbot](https://github.com/plurnk/plurnkbot))—Plurnk's self-hosted chat bridge, which ships with a full Telegram adapter (supporting zero-port NAT long-polling as well as secret-verified webhooks) behind an engine-neutral `ChatAdapter` interface.

Bridging group chat rooms to an agent runtime usually fails in three predictable ways: every casual `"lol"` in a group chat wakes an expensive LLM turn, untrusted room members trick the bot into running shell commands, and approval prompts spam the public channel.
`plurnkbot` solves all three by leaning directly on `plurnk-service`'s runtime seams rather than fighting them:

<a id="fig-plurnkbot-architecture"></a>

```mermaid
flowchart LR
  Room["Group Room / Topic"] -->|"ambient chatter"| Stream["Passive Stream"]
  Room -->|"@mention / reply"| Wake["Debounced Prompt"]
  Stream --> Daemon["plurnk-service"]
  Wake --> Daemon
  Daemon -->|"Proposal gate"| DM["Owner Private DM"]
  Daemon -->|"settled reply"| Room
```

*Figure 14.1: How plurnkbot separates ambient room streaming from explicit prompt wakes and private owner-DM Proposal review.*

Walk through the four architectural choices in [Figure 14.1](#fig-plurnkbot-architecture):

1. **Clean three-seam separation (`ChatAdapter`, `PlurnkBackend`, `ChatBridge`):** Platform wire details—long-polling vs. webhooks, HTTP/2 connection pooling, Markdown-to-HTML escaping, 4,096-character fence-balanced chunking, and three-tier rate-limit shedding that drops cosmetic `typing` indicators first under load—live entirely inside `ChatAdapter`. `ChatBridge` speaks pure `/acp` and `/notifications?passive=1`, so adding another chat platform never touches workspace or session logic.
2. **1:1 mapping from rooms and threads to workspaces and sessions:** Personal DMs bind to the owner's personal workspace (`#dm`), linked private rooms bind 1:1 to dedicated room workspaces (`<bot>_<room>`), and Forum Topics map losslessly onto `#topic-<id>` sessions—syncing topic renames to session titles and closing the thread's stream automatically when a forum topic closes.
3. **Ambient room context via quiescent Passive Streams:** Non-wake messages, edits, channel posts, and lazy media references in a room never trigger model turns or local SQLite transcript bloat. Instead, `plurnkbot` micro-batches them every `500 ms` into a quiescent Passive Stream (`telegram:///<session>.jsonl`, [Chapter 15: *Plurnk Notifications, Streams, and Schedules*](15-plurnk-notifications.md#sec-plurnk-notifications)) without resetting `plurnk-service`'s idle-hibernation clock. Only when someone `@mentions` or replies to the bot does `plurnkbot` flush buffered stream lines synchronously, coalesce rapid double-texts across an `800 ms` debounce window, attach any direct images or voice clips natively, and fire a single clean prompt wake.
4. **Hardened group defaults, permission-matched `/mcp` tools, and private owner-DM approvals:** By default, `plurnkbot` refuses public rooms with `@handles` (`PLURNKBOT_ALLOW_PUBLIC_ROOMS=0`), pauses a room automatically if its authorized owner loses admin status, dynamically filters its optional loopback `/mcp` tool catalog to the bot's actual granted permissions in each DM, group, forum, or channel, and stamps `PLURNKBOT_GROUP_PROPOSALS=review` onto every loop targeting a room workspace—overriding permissive global settings so group chatter can never auto-execute gated host effects. Better yet, when a group turn hits a Proposal gate, a `question` prompt, or a `507` storage-quota threshold, `plurnkbot` routes the interactive **Approve / Reject** card (plus an optional HTTPS **Review in Web** button or Telegram Mini App launcher when `PLURNK_PUBLIC_URL` is configured) and owner-only recovery guidance strictly to the workspace owner's *private 1:1 DM*, keeping group channels calm and keeping authority strictly in the owner's hands.

Notice how repeatedly `plurnkbot` relied on two reactive daemon primitives—`/notifications?passive=1` and quiescent `stream.append` Passive Streams—to stay real-time without polling or blocking scale-to-zero hibernation.
In [Chapter 15: *Plurnk Notifications, Streams, and Schedules*](15-plurnk-notifications.md#sec-plurnk-notifications), we open up Plurnk's reactive event plane directly: SSE Watch feeds, Passive Streams, and `schedule:///` obligations and event triggers.
