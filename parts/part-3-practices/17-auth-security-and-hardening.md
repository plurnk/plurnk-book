<a id="sec-securing-and-hardening"></a>

# Chapter 17: Authentication, Security, and Hardening

<a id="sec-three-trust-planes"></a>

## 17.1 Three Orthogonal Trust Planes

Securing an agentic daemon pulls operators between two opposite failure modes.
Stop at a terminal `y/N` prompt with one shared `.env` full of root API tokens, and you have zero cryptographic identity, zero multi-user isolation, and background tasks inheriting ambient authority indiscriminately; demand an OAuth authorization server, a cluster, and three YAML sidecars up front, and solo workstation workflows grind to a halt before running a single prompt.

Plurnk avoids both failure modes by separating host compute isolation, virtual-machine capability authorization, and verified principal identity across **three orthogonal trust planes**—keeping a solo developer's loopback install completely ceremony-free while scaling cleanly into OIDC, workload-identity federation, and multi-actor SaaS ([Table 17.1](#tbl-trust-planes)).

| Trust Plane | Unit of Enforcement | What It Governs and Where Its Boundary Sits |
| :--- | :--- | :--- |
| **1. Host compute sandbox** | `1 daemon = 1 OS UID / container` | Admitted local subprocess runtimes (`sh`, `python3`, `js`) and `stdio` MCP servers run under the daemon's POSIX user. Untrusted compute multi-tenancy belongs to separate OS users, containers, VMs, or `systemd` sandboxes—or disabling local executors (`PLURNK_EXECS_ONLY=`). |
| **2. Capability horizon** | `Principal ⊓ Workspace ⊓ Session ⊓ Request` | Within one daemon, bearer token scopes, workspace ceilings, Persona/Session `scopes`, and per-request `Plurnk-Assume-Scope` headers intersect monotonically—gating which workspaces, files, entries, schedules, MCP tools, and network schemes a turn can touch. |
| **3. Verified principal & delegation** | `sub`, `agent/<id>`, or solo `acp://operator` | When auth is unset on loopback, callers admit directly as `acp://operator`. When auth is active, zero ambient authority crosses users: sessions, Proposal approvals, and downstream MCP OAuth / ID-JAG grants partition strictly by `sub`, and unattended schedules inherit no human credentials. |

<a id="tbl-trust-planes"></a>
*Table 17.1: Plurnk's three orthogonal trust planes and shared-responsibility boundaries*

Understanding that first boundary up front keeps every architectural decision honest: **application capability scopes are not a kernel syscall sandbox**.
Capability scopes control *whether* `plurnk-service` admits a file edit, schedule transition, MCP call, or shell execution; once an unjailed `sh` command is admitted on the host, kernel-level containment belongs to the OS user, container, or `systemd` unit running the daemon ([Chapter 8: *Installing Plurnk*](08-installing-plurnk.md#sec-installing-plurnk)).

<a id="sec-oauth-oidc-wag"></a>

## 17.2 OAuth 2.1, OIDC, and Workload Authorization Grants

Whenever `PLURNK_AUTH_ISSUER` and `PLURNK_AUTH_WAG_ISSUERS` are both empty, `plurnk-service` mounts zero auth endpoints, writes zero credential files beside `plurnk.db`, and relies on loopback binding (`127.0.0.1` or `AF_UNIX` `PLURNK_SOCKET`) plus strict browser `Origin`, `Sec-Fetch-Site`, and DNS-rebinding `Host` guards across `/acp`, `/mcp`, and `/notifications`.

Configuring either variable activates Plurnk's unified **OAuth 2.1 Resource Server** perimeter (`@plurnk/plurnk-auth`) across every HTTP and WebSocket surface—`/acp`, `/mcp`, `/notifications`, `/quiescence`, `/storage`, `/share`, and `/files`.

### 17.2.1 OIDC Resource Discovery, PKCE, and Principal Admission

Pointing `PLURNK_AUTH_ISSUER` at any standard OpenID Connect or RFC 8414 authorization server—Keycloak, Okta, Entra ID, Dex, Authentik, Pocket ID, or Google—turns `plurnk-service` into a standards-discoverable protected resource:

- **RFC 9728 Protected Resource Metadata:** `GET /.well-known/oauth-protected-resource` advertises the daemon's canonical `resource` origin, `authorization_servers`, `scopes_supported` (`PLURNK_AUTH_SCOPES`), and public PKCE `client_id` / `redirect_uri` hints—and every unauthenticated `401` response includes a `WWW-Authenticate: Bearer resource_metadata="..."` challenge so compliant CLI (`plurnk login`), browser (Plurnk Web `/auth/callback`), and MCP clients discover sign-in automatically.
- **JWKS verification & subject allowlists:** Presented JWTs are verified against the issuer's discovered HTTPS `jwks_uri` for signature, `iss`, `exp`, `nbf`, non-empty `sub`, and `aud` (`PLURNK_AUTH_AUDIENCE`, falling back to `PLURNK_AUTH_CLIENT_ID`). `PLURNK_AUTH_USERS` admits listed human `sub` IDs or case-insensitive `email` addresses (requiring `email_verified === true`), while `PLURNK_AUTH_WORKLOADS` admits service subjects or prefix patterns such as `agent/*` or `svc-*`.
- **Clean expiry on long-lived streams:** Validated OIDC profile claims (`name`, `preferred_username`, `picture`, `locale`, `zoneinfo`) project onto the caller's verified speaker profile without affecting authorization decisions. When a bearer token's `exp` timestamp elapses mid-session, `plurnk-service` closes open WebSocket and SSE observer streams cleanly—prompting clients to refresh—without cancelling admitted model loops already running on the daemon.

```ini
# Enterprise OIDC resource-server baseline ($XDG_CONFIG_HOME/plurnk/.env)
PLURNK_AUTH_ISSUER=https://id.example.org/realms/engineering
PLURNK_AUTH_CLIENT_ID=plurnk-workbench
PLURNK_AUTH_AUDIENCE=https://plurnk.example.org
PLURNK_AUTH_USERS=alice@example.org,bob@example.org
PLURNK_AUTH_WORKLOADS=svc-ci-*,agent/*
PLURNK_AUTH_SCOPES="openid profile email acp session actor files:read files:write"
```

### 17.2.2 Workload Authorization Grants (`oauth-wag+jwt`)

Human browser flows solve interactive logins, but backend microservices, chat bridges, and daemon-to-daemon meshes suffer when forced to pass around long-lived static API keys.
Plurnk implements **Workload Authorization Grants (WAG)** over RFC 7523 `jwt-bearer` token exchange (`POST /auth/token`) in three complementary directions:

1. **External workload federation (`PLURNK_AUTH_WAG_ISSUERS`):** List one or more trusted workload issuers with per-issuer capability ceilings—for example, `PLURNK_AUTH_WAG_ISSUERS="https://mesh.example.org=session:ops files:read:ops"`. Workloads signed by that platform's JWKS exchange a short-lived `typ: "oauth-wag+jwt"` assertion at `POST /auth/token` for a scoped `typ: "at+jwt"` access token (`PLURNK_AUTH_WAG_TTL_SECONDS`, default `300s`), strictly bounded by the issuer's configured ceiling.
2. **Zero-IdP local workload signing:** Every `plurnk-service` installation automatically generates and persists a `0600` `ES256` (`P-256`) workload signing keypair (`workload-signing-key.json` under `$XDG_STATE_HOME/plurnk`, outside `plurnk.db` and excluded from `plurnk share` exports). When `PLURNK_AUTH_WAG_ISSUERS` names the daemon's own origin and `PLURNK_AUTH_ISSUER` is unset, colocated backends on the host can sign short-lived `oauth-wag+jwt` assertions and exchange them at `POST /auth/token` with zero external identity provider to operate.
3. **Outbound session workload identity (`--wag`):** Every Plurnk model session owns an immutable 128-bit identity (`agent/<provider_identity>`). When a workspace connects to a WAG-capable HTTP MCP server (`plurnk mcp add internal-api https://mcp.example.org --wag`), `plurnk-service` exposes its public verification keys at `GET /.well-known/jwks.json` and signs per-session `oauth-wag+jwt` assertions on outbound calls—eliminating shared static secrets on the outbound leg too.

To prevent token-replay and type-confusion attacks (RFC 8725), `plurnk-service` enforces RFC 8707 `resource` binding and single-use `(iss, jti)` replay caches on `POST /auth/token`, and explicitly **rejects** `typ: "oauth-wag+jwt"` and `typ: "oauth-id-jag+jwt"` assertions if an attacker attempts to replay them directly as `Authorization: Bearer` tokens against `/acp`, `/mcp`, or `/notifications`.

<a id="sec-capability-lattice-and-ema"></a>

## 17.3 The Capability Lattice, Delegation, and Enterprise MCP Auth

Authentication answers *who* is calling; authorization determines *what that caller—and any model turn acting on their behalf—is allowed to touch*.

### 17.3.1 Monotonic Capability Intersection (`Principal ⊓ Workspace ⊓ Session ⊓ Request`)

Whenever `PLURNK_AUTH_SCOPES` advertises capability tokens, `plurnk-service` fails closed (`403 insufficient_scope`) on any bearer token carrying no recognized capability.
Every operation evaluates inside the **monotonic intersection** of four layers—meaning an inner layer can always narrow authority inward, and can never widen authority beyond an outer ceiling ([Table 17.2](#tbl-capability-scopes)):

1. **Verified bearer scopes (`Principal`):** The `scope` / `scp` claims on the OIDC token or WAG-exchanged `at+jwt` token.
2. **Per-request attenuation (`Plurnk-Assume-Scope` / `?assume_scope=`):** Any client—even on an unauthenticated loopback daemon—can attach `Plurnk-Assume-Scope: files:read:ops` to drop privileges for a single request or preview (`403` if the requested scope is not a subset of the caller's verified grant).
3. **Workspace ceiling (`Workspace`):** Stage-1 and Stage-2 workspace constraints (`PLURNK_SERVICE_GIT_ALLOWED`, `PLURNK_SERVICE_FILE_CREATE_SCOPE`, disabled subsystems).
4. **Persona and session ceiling (`Session`):** The irreversible capability ceiling stamped onto a session by `PERSONA.md` `scopes` ([§13.3 (*Personas: Identity, Ceilings, and Actor Isolation*)](13-skills-personas-and-policy.md#sec-personas)), CLI `--scopes` ([§10.3 (*Hardened Automation: Scopes, Budgets, and Exit Codes*)](10-command-line-plurnk.md#sec-hardened-automation)), or SDK `attenuate` ([§14.2 (*Driving Workspaces and Actor Sessions over `/acp`*)](14-runtime-plurnk.md#sec-acp-client-sdk)).

| Scope Token (`[:<workspace>]`) | Granted Authority (Numeric ID or Symbolic Workspace Name) |
| :--- | :--- |
| **`acp[:<ws>]`** | Full workspace steward: sessions, files, subsystems, actor roster, and standing `allow_always` / `reject_always` rules |
| **`session[:<ws>]`** | Create, resume, and prompt `visibility: workspace` sessions without mutating workspace settings or standing rules |
| **`actor[:<ws>]`** | Causal self-only participant (`acp://<sub>`): isolated threads, own interactions, and own obligations only |
| **`files:read`, `files:write`** | Read or mutate workspace project files and `/files` Web portals (implies `entries:read` / `entries:write`) |
| **`entries:read`, `entries:write`** | Read or mutate `workspace:///` Extended Storage blobs (including headless folderless workspaces) |
| **`schedule:read`, `schedule:write`** | View all pure declarative obligations (`read`) or author and transition declarative obligations across actors (`write`) |
| **`exec[:<runtime>]`** | Permit host subprocess execution across enabled runtimes (`exec`) or one tag (`exec:sh`, `exec:js`, `exec:python3`) |
| **`mcp[:<server>[:<tool>]]`** | Permit outbound MCP tool calls globally, on one server (`mcp:gitea`), or one tool (`mcp:gitea:issue_read`) |
| **`net`, `net:read`** | Permit outbound `http(s)://` / `ws(s)://` reads (`net:read`) or mutating `POST`/`PUT`/`DELETE`/frames (`net`) |

<a id="tbl-capability-scopes"></a>
*Table 17.2: Capability scope tokens (each workspace-bound family optionally accepts `:<workspace>`)*

Notice two subtle privilege-escalation doors that this lattice slams shut automatically:

- **Standing Proposal rules require steward authority:** Non-`acp` callers (`session:<ws>`) can approve a single `review` Proposal (`allow_once`), but `plurnk-service` withholds and refuses workspace-wide `allow_always` and `reject_always` options so a lower-privilege driver cannot permanently weaken workspace policy.
- **Unforgeable speaker delegation (`PLURNK_AUTH_DELEGATES`):** Ordinary callers cannot claim to speak as another human actor. Only authenticated gateway subjects explicitly listed in `PLURNK_AUTH_DELEGATES`—such as your web BFF or `@plurnk/plurnkbot` service identity—are permitted to attribute turns to verified end users (`acp://2849103`) while still prohibiting `acp://operator` spoofing.

### 17.3.2 Per-Subject MCP OAuth and Enterprise-Managed Authorization (ID-JAG)

Now consider what happens downstream when five engineers—or fifty enterprise tenants—share a workspace wired to remote MCP servers for GitHub, Jira, Google Workspace, or an internal ERP.
Storing outbound MCP credentials in a single daemon-wide token creates an immediate confused-deputy failure mode: Bob's prompt silently queries Jira with Alice's admin permissions, and a midnight cron job inherits active human tokens.

Plurnk closes that confused-deputy gap end to end ([Figure 17.1](#fig-auth-and-ema-flow)):

<a id="fig-auth-and-ema-flow"></a>

```mermaid
flowchart TD
    USER["Caller presents OIDC ID/Access JWT (or WAG -> POST /auth/token -> at+jwt)"] --> ADMIT["Resource Server Admission (Principal ⊓ Workspace ⊓ Session)"]
    ADMIT --> TURN["Causal Turn Loop (verified sub + speaker profile in memory)"]
    TURN --> OAUTH["Interactive MCP OAuth: oauth-alias--sub-sha256.enc (0600 AES-256-GCM)"]
    TURN --> EMA1["Enterprise-Managed Auth Hop 1: RFC 8693 IdP exchange -> oauth-id-jag+jwt"]
    EMA1 --> EMA2["Hop 2: RFC 7523 MCP Auth Server -> per-(sub, scope) MCP token"]
    SCHED["Unattended schedule:/// or _plurnk wake (zero human sub)"] -. "Fails closed (401 / 502) on user-delegated MCP" .-> BLOCK["No ambient human token carryover"]
```

*Figure 17.1: End-to-end causal identity from OIDC / WAG admission through per-subject MCP OAuth and two-hop ID-JAG exchange.*

- **Per-subject interactive OAuth envelopes:** When daemon auth is active, running `plurnk mcp oauth <alias>` (or clicking **Sign in** in Plurnk Web) partitions PKCE handshakes, `0600` AES-256-GCM encrypted grant files (`oauth-<alias>--sub-<sha256>.enc`, keyed via HKDF-SHA256 from `.oauth-key` outside SQLite), and stateful `Mcp-Session-Id` connections strictly per `(workspace, server, subject)`. Alice's GitHub grant never crosses into Bob's turns, and altering a server's URL or definition immediately deletes its stored grant so tokens are never presented to a retargeted host.
- **Two-hop Enterprise-Managed Authorization (`ID-JAG`):** For corporate environments where employees should never manually OAuth-approve individual MCP servers, Plurnk natively implements MCP's `io.modelcontextprotocol/enterprise-managed-authorization` profile (`authorization.type: "enterprise-managed"`). On an active turn, `plurnk-service` takes the human caller's verified OIDC identity assertion, executes an RFC 8693 token exchange at your corporate IdP for an `oauth-id-jag+jwt` cross-app grant bound to the target MCP resource URL, exchanges that grant via RFC 7523 at the MCP server's authorization server, and caches the resulting token strictly in memory per `(subject, scope)`.
- **Zero ambient authority on unattended turns:** Whenever `schedule:///` fires a background prompt or macro, `plurnk-service` clears human causal principals. Any attempt by an unattended job to call a user-delegated interactive OAuth or `enterprise-managed` MCP server fails closed (`401` / `502`) unless the operator explicitly provisioned a shared service-tier grant, `client-credentials` grant, or session `--wag` workload identity.

<a id="sec-host-confinement"></a>

## 17.4 Outbound Network, Filesystem, and Subprocess Confinement

Once identity and permissions are tight, hardening shifts to **blast-radius confinement**: assuming a model *will* eventually encounter untrusted web pages, poisoned issue descriptions, or hostile repository files, and ensuring the virtual machine refuses dangerous pivots before network or disk I/O occurs.

### 17.4.1 Defending Outbound Web, MCP, and Provider Egress (SSRF & Exfiltration)

Prompt-injection payloads love two moves: tricking a session into reading internal cloud-metadata or intranet endpoints (`http://169.254.169.254/...`, `http://127.0.0.1:8080/...`) and exfiltrating workspace secrets to an attacker-controlled domain.
Plurnk layers outbound network controls across every egress family:

- **HTTP & WebSocket scheme confinement (`PLURNK_SCHEMES_HTTP_*`):** Set `PLURNK_SCHEMES_HTTP_ENABLED=0` to remove `http(s)://` and `ws(s)://` from the virtual machine completely. When web reads are needed, `PLURNK_SCHEMES_HTTP_HOSTS='["docs.example.org","*.rust-lang.org"]'` enforces an exact/wildcard hostname allowlist across initial requests and every redirect hop, `PLURNK_SCHEMES_HTTP_HTTPS_ONLY=1` blocks plaintext HTTP and TLS-downgrade redirects, cross-origin redirects automatically strip `Authorization` headers, and **`PLURNK_SCHEMES_HTTP_PUBLIC_ONLY=1`** runs dial-time DNS-lookup pinning—blocking loopback, RFC 1918 private LANs, link-local metadata IPs, and DNS-rebinding tricks (`403 url-not-public`) before opening a TCP socket. Meanwhile, mutating `POST`, `PUT`, remote `DELETE`, and WebSocket outbound frames always classify as `host` effects (`202` Proposal gate).
- **Workspace MCP, Skill, and Provider egress locks:** In shared or untrusted workspaces, a project's `.agents/mcp.json` must not be allowed to spawn arbitrary local binaries or probe internal LAN ports. Setting `PLURNK_MCP_WORKSPACE_TRANSPORTS=streamable-http` restricts workspace-defined MCP servers exclusively to remote HTTP (reserving `stdio` subprocesses for host-tier operator config), while symmetrical `_PUBLIC_ONLY=1`, `_HTTPS_ONLY=1`, and `_HOSTS` allowlists across `PLURNK_MCP_*`, `PLURNK_SKILLS_*`, and `PLURNK_PROVIDERS_*` extend the same DNS-pinned SSRF, TLS, and hostname enforcement across MCP servers, Git skill clones, and custom model endpoints. (Recall too from [§9.2 (*The Two-Stage Cascade and Secret Custody*)](09-configuring-plurnk.md#sec-two-stage-cascade) that overriding a provider base URL in Stage-2 config automatically withholds host-tier API keys so a tenant cannot redirect your `OPENAI_API_KEY` to an attacker capture server.)

### 17.4.2 Filesystem, Membership, and Hermetic Git Jailing

On disk, Plurnk enforces four independent barriers between a model turn and the host filesystem:

1. **`realpath` project-root jailing (`PLURNK_SERVICE_PROJECT_ROOT_BASE`):** Setting `PLURNK_SERVICE_PROJECT_ROOT_BASE=/srv/tenants` confines every workspace root, membership glob, `/files` upload/download, and server-local `share` export strictly beneath `/srv/tenants` after resolving symlinks (`realpath`). Setting `PLURNK_SERVICE_PROJECT_ROOT_BASE=none` forbids host filesystem roots altogether, running purely headless over SQLite Extended Storage (`workspace:///` and `session://`).
2. **Creation ceilings & explicit membership (`PLURNK_SERVICE_FILE_CREATE_SCOPE` & `PLURNK_MEMBERS_AUTO_ADD`):** `PLURNK_SERVICE_FILE_CREATE_SCOPE=root` forbids creating files outside the workspace root (`none` forbids new disk files entirely). Setting `PLURNK_MEMBERS_AUTO_ADD=0` turns off read-time auto-enrollment so models can `read` and `edit` only explicitly enrolled `members` globs—and host- or client-authored `!secret/**` exclusions are write-protected (`403`) so a model can never un-exclude a sensitive path even under permissive Proposal settings.
3. **Hermetic, hookless Git inspection (`PLURNK_SERVICE_GIT_ALLOWED`):** Cloning or inspecting an untrusted Git repository is a notorious remote-code-execution vector via `.git/hooks`, `core.fsmonitor`, or malicious `.git/config` `clean`/`process` filters. Whenever `plurnk-service` runs `git ls-files`, `git status`, or `git check-ignore`, it scrubs ambient `GIT_*` variables and global/system Git configs, forces `core.hooksPath=/dev/null` and `core.fsmonitor=false`, and refuses to inspect repositories declaring `filter.*.clean` or `filter.*.process` (`PLURNK_SERVICE_GIT_ALLOWED=0` disables Git inspection completely).
4. **Ignore-CWD `.env` discipline:** Unlike tools that auto-load `.env` from whatever repository folder you happen to `cd` into, `plurnk-service` ignores working-directory `.env` files during boot so opening a hostile checkout never injects environment overrides into the daemon.

### 17.4.3 Subprocess Scrubbing, OS Sandboxes, and Host-Effect Circuit Breakers

Finally, when host subprocess execution (`sh`, `js`, `python3`) *is* enabled:

- **Selective runtime disabling, privilege drop, and external OS sandboxes:** `PLURNK_EXECS_ONLY=` disables all local executors at once (or `PLURNK_EXECS_SH=0` disables shell while keeping `js`), `PLURNK_EXECS_SPAWN_USER` drops child subprocesses to an unprivileged POSIX account, and host-only `PLURNK_EXECS_LAUNCHER` prepends an external OS sandbox wrapper (`bwrap --die-with-parent ...`, `systemd-run`, or macOS `sandbox-exec`) uniformly across every runtime availability probe and execution—delivering kernel-enforced filesystem and network isolation without dragging fragile distro jail engines inside `plurnk-service`.
- **Environment secret scrubbing:** Child subprocesses and `stdio` MCP servers never inherit raw `process.env`; `plurnk-service` strips `PLURNK_*` configuration variables and model-provider API keys automatically (customizable via `PLURNK_SERVICE_EXEC_ENV_INHERIT` and `PLURNK_SERVICE_EXEC_ENV_EXCLUDE`), uses `0700`/`0600` scratch directories, and reaps runaway children with `SIGTERM` → `SIGKILL` grace deadlines.
- **Host-effect burst circuit breakers (`PLURNK_SERVICE_HOST_EFFECT_BURST_MAX`):** Even when an operator enables automatic approval for routine `host` effects, setting `PLURNK_SERVICE_HOST_EFFECT_BURST_MAX=20` over `PLURNK_SERVICE_HOST_EFFECT_BURST_WINDOW_SEC=60` trips a workspace circuit breaker if a confused or prompt-injected loop fires twenty host mutations in a minute—immediately downgrading automatic execution back to human `review` (or `reject` when unattended) until a human explicitly resolves a gate or the reset window elapses.

<a id="sec-hardening-profiles"></a>

## 17.5 Production Hardening Profiles

To make these controls concrete, here are three battle-tested `$XDG_CONFIG_HOME/plurnk/.env` baselines spanning Plurnk's primary deployment postures.
After staging any profile, run `plurnk-service config check` to validate every setting and route offline before opening a socket.

### 17.5.1 Profile 1: Solo Workstation (`127.0.0.1` / `plurnk.socket`)

Keep zero-ceremony local speed while keeping provider keys encrypted outside `.env` (`plurnk-service config set ANTHROPIC_API_KEY`), barring home-directory credential folders, and arming a burst breaker against accidental `--yolo` loops:

```ini
PLURNK_HOST=127.0.0.1
PLURNK_SERVICE_EFFECT_HOST=review
PLURNK_SERVICE_HOST_EFFECT_BURST_MAX=25
PLURNK_SERVICE_HOST_EFFECT_BURST_WINDOW_SEC=60
PLURNK_MEMBERS_deny_ssh=!**/.ssh/**
PLURNK_MEMBERS_deny_env=!**/.env*
```

### 17.5.2 Profile 2: Untrusted Group Chat or Webhook Bridge (`plurnkbot`)

When external room members or webhook payloads can influence prompts, authenticate the bridge via local WAG + `PLURNK_AUTH_DELEGATES`, gate all host mutations on private DM review, block LAN/metadata SSRF, and forbid workspace-authored `stdio` MCP binaries:

```ini
PLURNK_HOST=127.0.0.1
PLURNK_AUTH_WAG_ISSUERS=http://127.0.0.1:1066
PLURNK_AUTH_DELEGATES=operator
PLURNK_SERVICE_PROJECT_ROOT_BASE=/var/lib/plurnkbot/workspaces
PLURNK_SERVICE_EFFECT_HOST=review
PLURNK_MEMBERS_AUTO_ADD=0
PLURNK_MCP_WORKSPACE_TRANSPORTS=streamable-http
PLURNK_MCP_PUBLIC_ONLY=1
PLURNK_MCP_HTTPS_ONLY=1
PLURNK_PROVIDERS_PUBLIC_ONLY=1
PLURNK_PROVIDERS_HTTPS_ONLY=1
PLURNK_SKILLS_PUBLIC_ONLY=1
PLURNK_SKILLS_HTTPS_ONLY=1
PLURNK_SCHEMES_HTTP_PUBLIC_ONLY=1
PLURNK_SCHEMES_HTTP_HTTPS_ONLY=1
```

### 17.5.3 Profile 3: Internet-Facing Multi-Actor Application or Enterprise Workbench

Terminate TLS at a reverse proxy, enforce OIDC + capability scopes, disable local host subprocesses completely, jail or eliminate host project roots, and bound turns, concurrency, and disk quotas:

```ini
PLURNK_HOST=127.0.0.1
PLURNK_AUTH_ISSUER=https://id.example.org/realms/prod
PLURNK_AUTH_CLIENT_ID=plurnk-prod
PLURNK_AUTH_AUDIENCE=https://plurnk.example.org
PLURNK_AUTH_SCOPES="openid profile email acp session actor files:read files:write"
PLURNK_AUTH_DELEGATES=svc-app-bff
PLURNK_EXECS_ONLY=
PLURNK_SERVICE_PROJECT_ROOT_BASE=/srv/plurnk-tenants
PLURNK_SERVICE_FILE_CREATE_SCOPE=root
PLURNK_MEMBERS_AUTO_ADD=0
PLURNK_MCP_WORKSPACE_TRANSPORTS=streamable-http
PLURNK_SCHEMES_HTTP_PUBLIC_ONLY=1
PLURNK_SCHEMES_HTTP_HTTPS_ONLY=1
PLURNK_MCP_PUBLIC_ONLY=1
PLURNK_SKILLS_PUBLIC_ONLY=1
PLURNK_PROVIDERS_PUBLIC_ONLY=1
PLURNK_PROVIDERS_HTTPS_ONLY=1
PLURNK_SERVICE_MAX_TURNS=40
PLURNK_SERVICE_LOOP_TIMEOUT_MS=300000
PLURNK_SERVICE_STORAGE_QUOTA_BYTES=21474836480
PLURNK_SERVICE_WORKSPACE_QUOTA_BYTES=1073741824
```

With identity, capability intersection, downstream delegation, and host confinement locked in place, we can safely connect Plurnk outwards to the broader ecosystem.
In [Chapter 18: *Plurnk Integrations*](18-plurnk-integrations.md#sec-plurnk-integrations), we tour Plurnk's web and multimodal URI projections, outbound and inbound `/mcp` topologies, editor workflows, and external connectors.
