<a id="sec-environment-cascade"></a>

# Chapter 9: Configuring Plurnk

<a id="sec-why-env-cascade"></a>

## 9.1 Why Everything Is an Environment Variable

If there is one corner of Plurnk guaranteed to make a newcomer squint on first contact, it is configuration.
Where you might expect a nested TOML, YAML, or JSON settings file inside a hidden project folder, every tunable choice across Plurnk—from TCP ports and SQLite durability down to model failover chains, proposal gates, and token quotas—is a flat `SCREAMING_SNAKE` environment key.

That flat surface buys three practical safeguards against configuration drift.
First, every `@plurnk/*` package declares its complete knob inventory and default values in a shipped `.env.defaults` file, enforced mechanically at build time so no undocumented fallback constant can hide inside application code.
Second, flat environment keys travel effortlessly across every boundary we covered in [Chapter 8: *Installing Plurnk*](08-installing-plurnk.md#sec-installing-plurnk)—XDG drop-ins, `systemd` units, Docker secrets, CI runners, command-line flags, and live database overrides—without forcing humans or automation to merge nested JSON trees.
Just as important, a flat key-value surface is far more legible to models themselves when inspecting or repairing configuration through Plurnk's search and `env` tools, where every setting is one self-contained line rather than a fragile nested tree.

Before touching a single setting, internalize one boundary that trips up veterans of twelve-factor web apps: **a project directory's `.env` file never configures Plurnk**.
If `cd`-ing into a freshly cloned repository allowed an untrusted `./.env` file to flip proposal policies to automatic approval or redirect model calls to a hostile endpoint, opening a folder would be equivalent to arbitrary code execution.
Plurnk keeps two environment planes strictly separate:

- **The operator configuration cascade** governs `plurnk-service` and `plurnk` themselves, reading exclusively from your trusted XDG directories, explicit `--config` / `--env-file` arguments, startup shell environment, CLI flags, and persisted daemon settings.
- **The workspace runtime environment** (managed through the `env` subsystem, `.agents/.env`, or `/env import .env`) holds application variables like `DATABASE_URL` for child `sh`, `js`, and `python3` commands—while automatically stripping `PLURNK_*` keys and provider API secrets before any subprocess spawns.

<a id="sec-two-stage-cascade"></a>

## 9.2 The Two-Stage Cascade and Secret Custody

Why does a flat environment model need nine precedence layers instead of one `.env` file?
Because a persistent daemon serves two masters with very different jobs.
The **host operator** launching `plurnk-service` needs an immutable perimeter governing sockets, storage paths, authentication issuers, and permissible host runtimes.
Meanwhile, **interactive users and applications** connected from Plurnk Term, Plurnk Web, or `/acp` need to switch models, reasoning effort, personas, and proposal modes on the fly—and have those choices survive restarts without rewriting the operator's dotfiles on disk.

Plurnk reconciles both needs by splitting configuration into **Stage 1 (the host baseline)** and **Stage 2 (the in-service persisted cascade)** ([Table 9.1](#tbl-env-cascade)).

| Layer | Stage & Source (Low → High) | Mutability & Scope |
| :--- | :--- | :--- |
| **1.1** | Package `.env.defaults` floor | Shipped baseline across installed `@plurnk/*` packages |
| **1.2** | `conf.d/*.conf`, `.env`, `.env.local` | Vendor `/etc/xdg/plurnk/conf.d` (opt-in), then `~/.config/plurnk/` |
| **1.3** | `--config=<path>` | Singular explicit daemon configuration file |
| **1.4** | `--env-file` / `--env-file-if-exists` | Repeatable explicit dotenv files (later files win) |
| **1.5** | Initial shell environment | Process environment captured at daemon startup |
| **1.6** | Derived daemon CLI flags | `--host`, `--port`, `--socket`, `--acp-url`, and `--service-*` flags |
| **2.1** | **Service tier** (`config set`) | Daemon-wide SQLite overrides + AES-256-GCM `config-secrets.enc` |
| **2.2** | **Workspace tier** | Per-workspace settings + workspace partition in `config-secrets.enc` |
| **2.3** | **Session tier** *(+ loop overrides)* | Six per-session knobs: model, child model, persona, effort, proposals, visibility |

<a id="tbl-env-cascade"></a>
*Table 9.1: The two-stage, nine-layer Plurnk configuration cascade*

Notice Layer `1.6`: in Plurnk, a command-line flag is never a separate configuration language—it is simply an environment knob's spelling for a single invocation.
`plurnk-service` mechanically derives its `--host`, `--port`, `--socket`, `--acp-url`, and `--service-*` flags (along with their `-h` help descriptions) directly from `.env.defaults` by stripping `PLURNK_` and converting underscores to kebab-case.
The `plurnk` client runs a matching Stage 1 cascade (`packaged .env.defaults` → `~/.config/plurnk/.env` → `.env.local` → repeatable `--env-file` / `--env-file-if-exists` → shell exports → explicit CLI arguments), mapping every standing client flag one-for-one onto `PLURNK_CLIENT_*` ([§10.4 (*Flags Are the Cascade Spelled Once*)](10-command-line-plurnk.md#sec-flags-as-cascade)).

Three structural guardrails keep Stage 2 from ever subverting Stage 1:

1. **Host-only ceilings:** Bind addresses, database paths, authentication knobs, executor policies, and security ceilings belong strictly to Stage 1; attempts to mutate them over `/acp` or `config set` fail closed. Furthermore, remote clients can modify only keys permitted by the Stage 1 client-configuration allowlist.
2. **Encrypted secret isolation:** Secrets stored at the Service or Workspace tiers never enter `plurnk.db` or diagnostic `share` digests; they live exclusively in partitioned envelopes inside `~/.local/state/plurnk/config-secrets.enc` and are rejected at the Session tier. Better still, if a client overrides a model provider's base URL at Stage 2, Plurnk automatically withholds Stage 1 host API keys from that route so a custom endpoint cannot harvest operator credentials.
3. **Live hot-reload with bind-time safety:** Editing `~/.config/plurnk/.env`, `.env.local`, `conf.d/*.conf`, `--config`, or `--env-file` targets hot-reloads automatically at turn boundaries (or immediately via `plurnk daemon reload` / `SIGHUP`), while changes to bind-time keys keep the daemon running safely and emit an explicit restart-required notice.

> [!TIP]
> **When `.env` Edits Seem Ignored: Check Stage-2 Shadows**
>
> Because Stage 2 (Layer `2.1`, set via `plurnk daemon config set` or the browser settings UI) sits *above* Stage 1 files (Layer `1.2`), a persisted Service-tier override will win over a later edit to `~/.config/plurnk/.env`.
> Plurnk never hides that collision: it emits a shadow provenance notice and prints the exact winning source layer for every key when you inspect the cascade.

Whenever you want to see what is active, where a value came from, or whether your files and credentials are valid offline, reach for the `plurnk daemon config` family:

```bash
plurnk daemon config             # status, unit owner, active layers
plurnk daemon config show        # every key, redacted value & layer
plurnk daemon config defaults    # full commented .env.defaults floor
plurnk daemon config check       # offline syntax & credential check
plurnk daemon config set <KEY>   # persist Service setting or secret
plurnk daemon config unset <KEY> # drop Service override to Stage 1
```

<a id="sec-models-aliases-effort"></a>

## 9.3 Model Discovery, Aliases, Failover Chains, and Effort

Plurnk ships with an embedded, read-only SQLite snapshot of the community [models.dev](https://models.dev) catalog so discovering providers, context windows, modalities, and token pricing requires zero network traffic at boot:

```bash
# Search available models across providers (or filter with --provider):
plurnk models deepseek
plurnk models --provider anthropic

# Refresh the local XDG catalog cache via conditional ETag fetch:
plurnk update
```

Rather than locking workspaces to a single vendor identifier, you compose named aliases, local inference endpoints, and comma-separated fallback chains directly in `~/.config/plurnk/.env`:

```ini
# Named route aliases (first slash splits provider from model ID):
PLURNK_MODEL_fast=deepinfra/zai-org/GLM-5.3-Flash
PLURNK_MODEL_multimodal=anthropic/claude-sonnet-5-5

# Local llama-server, vLLM, or Ollama endpoint on your workstation or tailnet:
PLURNK_MODEL_local=openai/qwen4-35b-a3b
PLURNK_BASEURL_local=http://100.64.0.12:8080/v1

# Primary route with automatic outage and multimodal failover:
PLURNK_MODEL=deepseek/deepseek-v4-pro,multimodal,local

# Fast workhorse default for delegated work() child sessions:
PLURNK_MODEL_CHILD=fast

# Default reasoning effort and output token budget:
PLURNK_PROVIDERS_EFFORT=adaptive
PLURNK_PROVIDERS_OUTPUT_BUDGET=35%
```

Comma-separated chains do two jobs at once.
During transient provider rate limits or upstream outages, Plurnk fails over across healthy candidates in order without dropping the active turn.
And whenever a turn attaches native images, PDFs, or audio clips, Plurnk automatically selects the first candidate in the chain whose declared input modalities cover every attachment—letting a fast text-only primary model handle ninety percent of turns while seamlessly routing visual inspections to a multimodal fallback.

Reasoning depth is controlled independently through seven durable **Effort** levels (`off`, `adaptive`, `low`, `medium`, `high`, `xhigh`, and `max`).
You can set a sensible workspace baseline in `.env`, switch an interactive session live (`plurnk effort high` or `/effort`), and override `model` and `effort` per child session when delegating via `work` or `fork`—pairing a high-effort architectural lead session with cheap, fast specialist workers.

<a id="sec-auth-proposals-quotas"></a>

## 9.4 Authentication, Proposal Governance, and Spend Accounting

Rounding out a production configuration comes down to three operational guardrails: who may connect, what requires human consent, and how much disk and money loops may consume.

On a solo loopback install, authentication stays out of your way: leaving the issuer unset admits local connections directly as the operator.
As soon as a daemon serves a shared host, browser PWA, or multi-actor application like **Funishments**, setting an OIDC / OAuth 2.1 issuer activates bearer JWT verification across `/acp`, `/mcp`, and `/notifications`, mounts Protected Resource Metadata (`/.well-known/oauth-protected-resource`) and browser PKCE callbacks automatically, and enforces user allowlists and capability scopes:

```ini
# OIDC / OAuth 2.1 resource-server protection:
PLURNK_AUTH_ISSUER=https://auth.example.com
PLURNK_AUTH_CLIENT_ID=plurnk-web
PLURNK_AUTH_USERS=dad@example.com,mom@example.com

# Proposal policy and runaway host-effect circuit breaker:
PLURNK_SERVICE_PROPOSALS=review
PLURNK_SERVICE_HOST_EFFECT_BURST_MAX=25
PLURNK_SERVICE_HOST_EFFECT_BURST_WINDOW_SEC=60

# Physical storage quota (daemon-wide and per-workspace):
PLURNK_SERVICE_STORAGE_QUOTA_BYTES=10737418240
PLURNK_SERVICE_WORKSPACE_QUOTA_BYTES=2147483648
```

*(For local multi-service deployments that want cryptographic bearer tokens and scoped actor delegation without standing up an external identity provider, Plurnk also supports zero-IdP Workload Authorization Grants signed with a local `0600` workload key, covered in [Chapter 14: *Application Runtime Plurnk*](14-runtime-plurnk.md#sec-runtime-plurnk).)*

Proposal governance layers cleanly from daemon defaults down to workspace standing rules and per-session overrides (`review`, `accept`, or `reject`).
Even if you run a trusted development workspace in `accept` ("YOLO") mode for fast iteration, setting a host-effect burst ceiling gives you an automatic dead-man's switch: if a confused loop fires more than twenty-five host-mutating commands inside sixty seconds, Plurnk trips the workspace breaker, emits a warning notice, and drops automatic approval back to human `review` until you inspect what happened.

Finally, storage and inference spend stay first-class, queryable facts rather than end-of-month surprises.
When physical SQLite and stream usage approaches your configured quota threshold, Plurnk automatically tightens historical packet and cold search-index retention while always exempting cleanup verbs (`kill` and storage reclamation) from quota lockouts.
And at any moment—without waking a session or spending a token—you can audit exact and catalog-estimated spend across workspaces, model routes, and calendar days:

```bash
plurnk storage
plurnk usage --days 30 --workspace funishments
```
