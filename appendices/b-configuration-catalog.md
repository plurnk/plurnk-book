<a id="sec-appendix-config"></a>

# Appendix B: Configuration and Environment Cascade Catalog

<a id="sec-ref-cascade-order"></a>

## B.1 Precedence Across the Two-Stage Cascade

Plurnk resolves configuration through one flat `KEY=VALUE` namespace evaluated in two deterministic stages ([Chapter 9: *Configuring Plurnk*](../parts/part-3-practices/09-configuring-plurnk.md#sec-environment-cascade)), from lowest to highest precedence:

1. **Stage 1 — Host Baseline (`plurnk-service` startup, low -> high):**
   1. Packaged `.env.defaults` shipped with each installed Plurnk module
   2. Drop-in fragments under `$XDG_CONFIG_DIRS/plurnk/conf.d/*.{conf,env}` and `$XDG_CONFIG_HOME/plurnk/conf.d/*.{conf,env}` (lexical order)
   3. User `~/.config/plurnk/.env` followed by untracked `~/.config/plurnk/.env.local`
   4. Explicit `--config=<path>` file and repeatable `--env-file` / `--env-file-if-exists` flags (last wins)
   5. Process environment variables exported in the supervising shell or `systemd` unit
   6. Daemon CLI flags (`--host`, `--port`, `--socket`, `--service-*`)
2. **Stage 2 — In-Service Persisted Cascade (live SQLite + AES-256-GCM secrets):**
   - `service` tier -> `workspace` tier -> `session` tier -> per-loop ACP admission overrides.
   - Stage-2 writes can only **tighten** host security ceilings (never widen them) and are restricted for remote clients to keys matching `PLURNK_SERVICE_CLIENT_CONFIG`.
3. **Client Invocation Cascade (`plurnk` CLI & Term, low -> high):**
   - Packaged `.env.defaults` -> `~/.config/plurnk/.env` -> `~/.config/plurnk/.env.local` -> repeatable `--env-file` / `--env-file-if-exists` -> shell environment -> CLI flags (every `--<flag-name>` maps 1:1 to `PLURNK_CLIENT_<FLAG_NAME>`).

<a id="sec-ref-cfg-network"></a>

## B.2 Listener, Socket, Web, and Origin Variables

| Variable | Default and Purpose |
| :--- | :--- |
| `PLURNK_HOST` | *Default: `127.0.0.1`.* TCP bind address for `plurnk-service` and local client target |
| `PLURNK_PORT` | *Default: `1066`.* Shared HTTP/WebSocket port serving `/acp`, `/mcp`, `/notifications`, and `/` |
| `PLURNK_SOCKET` | *Default: empty.* `AF_UNIX` domain socket path (used for local zero-TCP or reverse-proxy setups) |
| `PLURNK_ACP_URL` | *Default: empty.* Full remote `http(s)://` or `ws(s)://` `/acp` endpoint URL for `plurnk` clients |
| `PLURNK_WEB_ENABLED` | *Default: `1`.* Mount the built-in `plurnk-web` workbench at `/` (`0` runs headless) |
| `PLURNK_WEB_APP_NAME` | *Default: `Plurnk`.* Custom PWA title (paired with `PLURNK_WEB_THEME_COLOR` and `PLURNK_WEB_THEME_CSS_FILE`) |
| `PLURNK_ACP_ALLOW_ORIGIN` | *Default: empty.* Allowed browser CORS origins for `/acp` (paired with `PLURNK_MCP_ALLOW_ORIGIN`) |

<a id="tbl-cfg-network"></a>
*Table B.1: Listener, web host, and origin variables*

<a id="sec-ref-cfg-auth"></a>

## B.3 Authentication, Delegation, and Tenancy Variables

| Variable | Default and Purpose |
| :--- | :--- |
| `PLURNK_AUTH_ISSUER` | *Default: empty.* Enable OAuth 2.1 / OIDC bearer validation against this issuer URL |
| `PLURNK_AUTH_CLIENT_ID` | *Default: empty.* Default OIDC client ID for `plurnk login` and Plurnk Web PKCE sign-in |
| `PLURNK_AUTH_AUDIENCE` | *Default: empty.* Expected RFC 8707 resource audience URI on inbound access tokens |
| `PLURNK_AUTH_USERS` | *Default: empty.* Allowlist of human OIDC `sub` subjects admitted as operators/stewards |
| `PLURNK_AUTH_WORKLOADS` | *Default: empty.* JSON/rule map binding service workload identities to capability scopes |
| `PLURNK_AUTH_DELEGATES` | *Default: empty.* Authenticated gateway subjects authorized to delegate verified `acp://<id>` actors |
| `PLURNK_AUTH_WAG_ISSUERS` | *Default: empty.* Trusted ES256 Workload Authorization Grant (`oauth-wag+jwt`) issuers |
| `PLURNK_ACTORS_POLICY` | *Default: `open`.* Workspace participant admission policy (`open` or `closed` SCIM roster) |
| `PLURNK_SESSION_VISIBILITY` | *Default: `workspace`.* Default message visibility (`workspace` collaborative or `actor` isolated) |
| `PLURNK_WEB_AUTH_LOGIN_URL` | *Default: empty.* Optional origin-relative BFF login redirect path (paired with `..._LOGOUT_URL`) |

<a id="tbl-cfg-auth"></a>
*Table B.2: Authentication, workload identity, and multi-actor tenancy variables*

<a id="sec-ref-cfg-models"></a>

## B.4 Model Routing, Effort, and Provider Variables

| Variable | Default and Purpose |
| :--- | :--- |
| `<PROVIDER>_API_KEY` | Standard provider credentials (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, etc.) |
| `PLURNK_MODEL` | *Default: auto-detected.* Default `provider/model` route or alias for new sessions |
| `PLURNK_MODEL_<ALIAS>` | *Default: unset.* Named model alias or ordered comma-separated failover chain |
| `PLURNK_PERSONA` | *Default: unset.* Default persona slug bound onto newly created root sessions |
| `PLURNK_PROVIDERS_EFFORT` | *Default: `adaptive`.* Reasoning policy (`adaptive`, `low`, `medium`, `high`, `xhigh`, `none`) |
| `PLURNK_PROVIDERS_CACHE_AFFINITY` | *Default: `1`.* Preserve prefix-cache affinity across turns and provider lanes |
| `PLURNK_PROVIDERS_OUTPUT_BUDGET` | *Default: `35%`.* Share of context window reserved for output (`..._MAX_OUTPUT_TOKENS` caps ceiling) |
| `PLURNK_PROVIDERS_PUBLIC_ONLY` | *Default: `0`.* Block non-public provider IPs (paired with `..._HTTPS_ONLY` and `..._HOSTS`) |

<a id="tbl-cfg-models"></a>
*Table B.3: Model routing, reasoning effort, and provider variables*

<a id="sec-ref-cfg-vm"></a>

## B.5 Execution, Sandboxing, and Subsystem Ceilings

| Variable | Default and Purpose |
| :--- | :--- |
| `PLURNK_SERVICE_PROPOSALS` | *Default: `review`.* Default gate policy (`review`, `accept`, or `reject`) |
| `PLURNK_SERVICE_EFFECT_HOST` | *Default: `review`.* Proposal policy for host mutations (`..._EFFECT_READ` defaults to `accept`) |
| `PLURNK_SERVICE_ROOTS` | *Default: `project,plurnk,global`.* Discovery tiers consulted for skills, personas, and `mcp.json` |
| `PLURNK_SERVICE_PROJECT_ROOT_BASE` | *Default: empty.* Jail all workspace project roots beneath this directory (`none` = headless only) |
| `PLURNK_SERVICE_GIT_ALLOWED` | *Default: `1`.* Permit hookless Git indexing and status (`0` locks Git out permanently) |
| `PLURNK_SERVICE_EXEC_ENV_INHERIT` | *Default: safe POSIX list.* Allowlist of host env vars passed to `sh`/`js`/`python3` children |
| `PLURNK_EXECS_SPAWN_USER` | *Default: unset.* Drop subprocesses to POSIX user/UID (`PLURNK_EXECS_LAUNCHER` wraps OS sandboxes) |
| `PLURNK_SERVICE_HOST_EFFECT_BURST_MAX` | *Default: `-1` (off).* Trip circuit breaker back to `review` if host ops exceed burst count |
| `PLURNK_MCP_WORKSPACE_TRANSPORTS` | *Default: `stdio,streamable-http`.* Allowed MCP transports (paired with `..._PUBLIC_ONLY`, `..._HTTPS_ONLY`, `..._HOSTS`) |
| `PLURNK_SKILLS_WORKSPACE_SOURCES` | *Default: `mcp,git,local`.* Permitted skill origins (paired with `..._PUBLIC_ONLY`, `..._HTTPS_ONLY`, `..._HOSTS`) |
| `PLURNK_SCHEMES_HTTP_PUBLIC_ONLY` | *Default: `0`.* Enforce DNS-pinned public-IP egress on `http(s)://` and `ws(s)://` schemes |
| `PLURNK_SERVICE_EXTENSIONS` | *Default: empty.* Comma-separated plugin package names admitted at daemon startup |
| `PLURNK_SERVICE_CLIENT_CONFIG` | *Default: safe workspace keys.* Allowlist of variables mutable via Stage-2 `/config` |

<a id="tbl-cfg-vm"></a>
*Table B.4: Execution guardrails, jailing, and subsystem ceiling variables*

<a id="sec-ref-cfg-storage-otel"></a>

## B.6 Storage, Hibernation, and OpenTelemetry Variables

| Variable | Default and Purpose |
| :--- | :--- |
| `PLURNK_SERVICE_STATE_ROOT` | *Default: `$XDG_STATE_HOME/plurnk`.* Root directory for SQLite state and encrypted secrets |
| `PLURNK_SERVICE_IDLE_EXIT_SEC` | *Default: `0` (off).* Seconds of active-client quiescence before hibernating (`plurnk.socket`) |
| `PLURNK_SERVICE_PASSIVE_IDLE_EXIT_SEC` | *Default: `10`.* Grace window before emitting `service/hibernating` to `?passive=1` watchers |
| `PLURNK_SERVICE_STORAGE_QUOTA_BYTES` | *Default: `-1` (auto).* Daemon storage cap (`..._WORKSPACE_QUOTA_BYTES` caps per workspace) |
| `PLURNK_SERVICE_BUDGET_PRESSURE` | *Default: `80%`.* Context utilization threshold that raises curation notices to the model |
| `OTEL_SERVICE_NAME` | *Default: daemon name.* Logical service identifier stamped on OpenTelemetry traces and metrics |
| `OTEL_TRACES_EXPORTER` | *Default: unset (zero-cost no-op).* Set to `otlp` or `console` to activate span export |
| `OTEL_METRICS_EXPORTER` | *Default: unset (zero-cost no-op).* Set to `otlp` or `console` to activate token/turn metrics |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | *Default: collector default.* OTLP HTTP/gRPC collector base URL (`OTEL_SDK_DISABLED=true` disables) |

<a id="tbl-cfg-storage-otel"></a>
*Table B.5: Persistence, scale-to-zero quiescence, and OpenTelemetry variables*

<a id="sec-ref-cfg-client"></a>

## B.7 Client Knobs and Standard Workspace Files

| Client Variable or Workspace File | Role |
| :--- | :--- |
| `PLURNK_CLIENT_AUTOSTART` | *Default: `1`.* Run a child-lifetime private-socket service when nothing listens locally (`0` = attach-only) |
| `PLURNK_CLIENT_TERM_SESSION` | *Default: `session1`.* Default session resumed when `plurnk` opens interactive Term |
| `PLURNK_CLIENT_PREVIEW_LINES` | *Default: `3`.* Receipt body lines shown inline in Plurnk Term (`..._HISTORY_ENTRIES=50`) |
| `PLURNK_CLIENT_COLOR` / `NO_COLOR` | *Default: `auto`.* ANSI color mode (`always`, `auto`, `never`; `NO_COLOR=1` forces plain text) |
| `AGENTS.md` / `AGENTS.local.md` | Committed team policy and untracked personal overrides loaded as standing context |
| `SPEC.md` | Behavioral contracts and architecture specifications read on demand by heading/pattern |
| `.agents/skills/<name>/SKILL.md` | Project Agent Skills and Deep Skills discovered into `skill://<name>/` |
| `.agents/personas/<name>/PERSONA.md` | Declarative persona definitions (`title`, `scopes`, `skills`, `mcp`, `visibility`, `metadata`) |
| `.agents/mcp.json` *(+ `mcp.d/*.json`)* | Declarative outbound MCP servers and `"plurnkSkills"` SEP-2640 skill activations |

<a id="tbl-cfg-client"></a>
*Table B.6: Client environment knobs and standard workspace files*
