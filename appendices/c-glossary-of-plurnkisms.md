<a id="sec-appendix-glossary"></a>

# Appendix C: Glossary of Plurnkisms

**ACPv2 (Agent Client Protocol v2)** — The open JSON-RPC 2.0 wire protocol served at `/acp` over HTTP, WebSocket, Unix sockets, or `plurnk acp` `stdio` pipes.
Every Plurnk surface—CLI, Term, Web, editors, `plurnkbot`, and **Funishments**—drives the daemon through `ACPv2` rather than private backdoors.

**Actor (`acp://<id>`)** — A verified human participant registered as an RFC 7643 SCIM 2.0 `User` record in `workspace.actors`.
Keeping humans in `acp://` and agent personas in `session://` lets permissions and schedules tell them apart without `is_bot` guesswork.

**Agent Harness** — A first-generation chat loop wrapped around a shell tool and an external context-compaction script.
Useful for thirty turns; prone to amnesia by Thursday.

**Agentic Operating Environment** — What Plurnk actually is: a persistent daemon (`plurnk-service`) uniting a three-principal virtual machine, a Plan 9-inspired URI namespace, six bulk pattern dialects, model-owned working memory, capability lattices, and bilateral obligation schedules behind open wire protocols.

**Aside** — The brief human-facing annotation (`// aside` in statements, or the `aside` field on `mcp`) attached to an operation so onlookers see *why* a tool is running without drowning in raw JSON arguments.

**Bare Completion (`bare`)** — A single stateless, toolless inference call invoked from inside a loop when pure transformation or classification is needed without spinning up a stateful child session.

**Capability Scope** — A monotonic permission token (`files:read`, `entries:write`, `schedule:write`, `exec:sh`, `mcp:funishments`, `net:read`, or `[]` for pure zero-I/O thought).
Evaluated as the meet (`⊓`) across principal, workspace, persona, and session so no child or prompt injection can ever widen its own ceiling.

**Channel** — A named `#fragment` projection on a multi-plane URI—such as `#stdout` and `#stderr` on `exec:///`, `#patch` on `ops://`, or `#readable` on `http(s)://`.

**Compaction** — The unfortunate practice of freezing an agent behind its back while an external summarizer throws away ninety percent of its transcript.
Plurnk refuses automatic compaction in favor of model-owned **Perpetual Context**.

**Curated Log (`log:///`)** — The mutable working-memory projection of a session, addressed by `log:///<loop>/<turn>/<step>/<tool>`.
When the model runs `kill` or `move` on a `log:///` path, the active prompt slims down immediately while the immutable SQLite audit journal keeps every byte for `/rewind` and forensics.

**Deep Skill** — A large, hierarchically indexed, media-annotated domain corpus—such as **Scoutmaster Gookie**'s `246 MB`, 142-merit-badge, 9,700-figure `skill://scouts/` archive—packaged as a standard `SKILL.md` directory with EXIF-tagged figures so an agent commands an entire library at roughly twenty-five Turn-0 tokens with zero vector-RAG infrastructure.

**Effort** — The normalized reasoning-budget selector (`adaptive`, `none`, `low`, `medium`, `high`, `xhigh`) mapped cleanly across frontier and local providers without vendor-specific thinking-token boilerplate.

**Entry** — A virtual file stored inside `plurnk-service`'s SQLite Extended Storage under `workspace:///` (shared across a workspace) or `session://<name>/` (private to a session), streamable over HTTP `/entries` with `ETag` caching and zero host-disk clutter.

**Environment Cascade** — Plurnk's flat `KEY=VALUE` configuration hierarchy spanning Stage-1 host `.env` layers, CLI flags (`PLURNK_CLIENT_*`), and Stage-2 persisted `service`, `workspace`, and `session` overrides.

**Event Turn (`kind: "event"`)** — An actor-attributed turn triggered by a schedule transition (`schedule:///rules/<alias>#review`) or an application domain event (`actorSession.sendEvent`) that wakes a persona and routes any coaching reply to the causal human's thread *without* fabricating a fake `"user"` chat bubble.

**Funishments** — The open-source household accountability, Scouting merit-badge study, and homeschool coaching web application ([github.com/possumtech/funishments](https://github.com/possumtech/funishments)) built both *with* and *on* Plurnk, serving as this book's running architectural showcase.

**Lazy Agentic Application** — An application architecture where fast deterministic code and relational storage own the daily CRUD hot path at zero token cost, summoning `plurnk-service` strictly on demand as an inference coprocessor.

**Loop** — One bounded unit of agency opened by a prompt, schedule trigger, or event turn and settled when its Open Messages resolve via `done` or `fail`.

**Magic Markdown** — **Funishments**'s declarative plain-text card dialect (`skill://play/SKILL.md`) separating reading passages, single/multi-select task lists, exact-answer `<input>` checks, and `<textarea>` synthesis prompts with `---` dividers for zero-token deterministic grading.

**Notice** — A structured advisory injected into the model's view by `_plurnk`—such as context-budget pressure, background stream completion, or configuration warnings—so the session can adapt deliberately rather than crashing blind.

**Obligation (`schedule:///`)** — A bilateral `(owner, assignee)` task governed by an RFC 5545 calendar or cron rule that progresses through `open -> review -> done` (or `fail`), enforcing assigner-only verification natively in the daemon.

**Open Message** — A live conversational or event obligation inside a session's inbox requiring explicit resolution via `done` or `fail` before the loop concludes.

**Passive Stream** — A head-rotating, quiescence-friendly ingest feed (`stream.append`) that absorbs high-volume ambient chatter—such as Telegram group messages or webhook logs—at zero tokens without preventing daemon hibernation until a real wake arrives.

**Perpetual Context (Perpetual Stew)** — Plurnk's memory model: like a well-tended stockpot kept simmering across weeks, the model continuously distills lasting insights with `note` and retires spent tool receipts from `log:///` so sessions grow sharper over time instead of dumber.

**Persona (`persona://`)** — Plurnk's declarative unit of inference (`PERSONA.md`), binding character instructions, presentation metadata (`title`, `metadata`), model/effort defaults, `visibility` (`workspace` or `actor`), capability `scopes`, active `skills` and `mcp` selectors, and optional `output.schema.json` validation into one portable role.

**Plurnk** — **P**attern-**L**ookup **U**niversal **R**esource **N**etwor**k**.
Capitalized (`Plurnk`) for the operating environment and virtual machine, monospace (`plurnk`) for the client binary, and lowercase (*plurnking*) for the craft of wielding it.

**Preview Receipt** — The bounded excerpt of a large read or subprocess output placed inline in active context alongside the resource's full `ops://` or `exec:///` URI, preventing accidental multi-megabyte context blowouts.

**Principals (`model`, `client`, `_plurnk`)** — The three distinct actors recorded on every operation in a Plurnk session: the stochastic `model`, the external human or application `client`, and the deterministic virtual machine `_plurnk`.

**Problem Details (RFC 9457)** — Standard `application/problem+json` error payloads (`{ type, title, status, detail }`) returned uniformly across Plurnk's HTTP, ACP, and VM boundaries so both humans and models get structured diagnostics instead of opaque `500` strings.

**Proposal** — A paused host-effect operation held under `review` mode until an authorized human approves, edits, or rejects it in Plurnk Term, Plurnk Web, or a private `plurnkbot` owner DM.

**RENO (Reflective Emission Normalization)** — The virtual machine's forgiving boundary parser that repairs minor model emission formatting slips deterministically when unambiguous, or returns a surgical single-turn diagnostic without tearing down the loop.

**Scoutmaster Gookie** — Our late family hamster, reborn across the Rainbow Bridge as founder of *Troop Rainbow Bridge* (alongside Senior Patrol Leader Kitty Bo), now inhabiting `session://gookie` in **Funishments** with zero shell access and encyclopedic command over all 142 merit badges.

**Session & Session Graph** — A durable, addressable thread of agency (`session://<name>`) inside a workspace.
Sessions spawn and coordinate children via `work` and `fork`, forming an inspectable tree you can hop through live with `/parent`, `/enter`, `/older`, and `/newer`.

**Skill (`skill://`)** — A read-only, progressively disclosed `SKILL.md` directory (mounted from disk, Git, or MCP `plurnkSkills` with pinned SHA-256/commit provenance) whose body stays out of context until a turn actually needs it.

**Tenancy Triad (`acp` / `session` / `actor`)** — Plurnk's three-tier workspace authority model separating **Stewards** (`acp:<ws>`), **Application Drivers / Delegates** (`session:<ws>`), and isolated **Human Participants** (`actor:<ws>` / `acp://<id>`).

**Turn** — One request-response cycle between `_plurnk` and a model provider inside a Loop, during which the model may emit multiple parallel `mcp` operations in a single batch.

**Watch (`/notifications`)** — Plurnk's W3C Server-Sent Events observation plane (`GET /notifications`), delivering an initial `Snapshot + Deltas` stream with `Last-Event-ID` replay, `?cwd=` workspace filtering, and `?passive=1` hibernation support.

**Workbench** — Any stateless human-facing client attached to `plurnk-service`—including Command-Line `plurnk`, scrollback-native Plurnk Term, `plurnk-web`, `plurnk-omarchy`, and `ACPv2` code editors.

**Workspace** — The durable room on `plurnk-service`—typically anchored to a project directory—that owns the indexed file and symbol tree, `workspace:///` storage, SCIM actors, schedules, MCP connections, skills, personas, and configuration shared by its sessions.
