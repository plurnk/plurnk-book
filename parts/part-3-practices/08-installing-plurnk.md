<a id="sec-installing-plurnk"></a>

# Chapter 8: Installing Plurnk

<a id="sec-workstation-and-headless"></a>

## 8.1 Workstation and Headless Installs

Most developers meet Plurnk on a laptop or workstation by installing a single bundle that includes the command-line client, Plurnk Term, the `plurnk-service` daemon, and the built-in browser workbench.
When you are deploying onto a headless server or container that never needs a local terminal UI, you can install the standalone daemon package on its own—omitting optional browser and telemetry dependencies to keep the footprint lean.

On a workstation running Linux, macOS, or Windows under WSL2, pick whichever installation path matches how you manage the rest of your machine:

```bash
# Linux (POSIX installer with isolated SHA-256-verified Node.js 26 fallback):
curl -fsSL https://raw.githubusercontent.com/plurnk/plurnk/main/install.sh | sh

# macOS (Homebrew tap):
brew install plurnk/tap/plurnk

# Any platform with Node.js 26+ already installed:
npm install -g --ignore-scripts @plurnk/plurnk

# Lean headless daemon only (omits Plurnk Web and OpenTelemetry SDK):
npm install -g --ignore-scripts --omit=optional @plurnk/plurnk-service
```

Seasoned Unix operators are rightly suspicious of mystery installers and global `npm` commands, so two details here are worth calling out explicitly.
First, passing `--ignore-scripts` guarantees that `npm` never executes arbitrary `postinstall` hooks from transitive dependencies during installation.
Second, the POSIX `install.sh` script requires no root privileges: by default it installs cleanly under your user home (`~/.local/share/plurnk` and `~/.local/bin`), SHA-256-verifies both the pinned release archive (`--version` / `--sha256`) and an isolated `glibc` or Alpine `musl` Node.js 26 runtime (downloaded only if your host lacks one) before touching disk, wires up manual pages, shell completions (`bash`, `zsh`, and `fish`), desktop launcher entries, and `systemd` user units, and honors standard `PREFIX` and `DESTDIR` variables for native distro packaging (such as Arch/AUR and Omarchy's `omarchy install ai cli plurnk`).
If you work inside ephemeral cloud sandboxes or GitHub Codespaces, adding the `devcontainer/plurnk` feature drops the exact same environment into any Dev Container specification.

Once installed, Plurnk keeps every file it owns strictly inside standard XDG directories rather than scattering hidden dotfiles across your home folder ([Table 8.1](#tbl-xdg-layout)).

| Plane | Default Location | What Lives There |
| :--- | :--- | :--- |
| **Configuration** | `~/.config/plurnk/` | `.env`, `.env.local`, `conf.d/*.conf`, global `AGENTS.md`, `skills/`, `personas/`, `mcp.json` |
| **Durable data** | `~/.local/share/plurnk/` | `plurnk.db` (workspaces, sessions, curated logs, FTS5 and symbol indexes) |
| **State & secrets** | `~/.local/state/plurnk/` | `config-secrets.enc` (AES-256-GCM encrypted API keys), MCP OAuth grants, `service.log` |
| **Cache** | `~/.cache/plurnk/` | `models.dev` catalog (`models.db`) and shared read-only host cache (`host.db`) |

<a id="tbl-xdg-layout"></a>
*Table 8.1: Plurnk's XDG directory layout on Linux and macOS (when XDG paths are unset, standard `~/.config`, `~/.local`, and `~/.cache` fallbacks apply)*

Notice that `plurnk.db` and `config-secrets.enc` live in separate directories on purpose: your conversation history, workspace state, and search indexes never hold raw provider API keys or OAuth tokens.

Plurnk deliberately ships with zero active default model and zero embedded vendor credentials.
Before running your first prompt, store at least one provider API key in the daemon's encrypted secret store and verify that the local service answers cleanly:

```bash
# Prompts hidden on stdin so the key never lands in your shell history:
plurnk daemon config set DEEPSEEK_API_KEY

# Zero-daemon smoke test (spawns a child-lifetime private-socket service):
plurnk "What is the Scout Oath?"

# Or start a persistent local daemon on 127.0.0.1:1066:
plurnk daemon start && curl -fsS http://127.0.0.1:1066/health
```

> [!IMPORTANT]
> **The Daemon Owns the Keys**
>
> Provider API keys belong to `plurnk-service`, never to stateless terminal or browser clients.
> Storing credentials through `plurnk daemon config set` (or `plurnk-service config set` on a headless host) encrypts them at rest on the daemon and applies them live—avoiding the classic trap where an exported shell variable works in one terminal tab and mysteriously vanishes inside a background service, editor integration, or macOS `launchd` agent.

Once that smoke test returns `{"status":"pass"}`, your environment is live; [Chapter 9: *Configuring Plurnk*](09-configuring-plurnk.md#sec-environment-cascade) covers multi-provider model discovery, local inference routes, and the full configuration cascade.

<a id="sec-supervision-and-hibernation"></a>

## 8.2 Daemon Supervision and Scale-to-Zero Hibernation

Out of the box, you don't have to touch an init system to run your first prompt: whenever you run `plurnk` and nothing is listening locally, the client spawns a child-lifetime `plurnk-service` bound to a private `0700` Unix domain socket and shuts it down cleanly the moment your command or Plurnk Term session exits—never leaving an orphan background daemon squatting on port `1066` or freezing a random shell's working directory.
As soon as you want sessions, schedules, or browser tabs to outlive a single terminal command, handing lifecycle ownership to `plurnk daemon start` or the operating system unlocks persistent background loops, crash recovery, and scale-to-zero memory discipline ([Table 8.2](#tbl-supervision-postures)).

| Posture | Mechanism | Best Fit |
| :--- | :--- | :--- |
| **Ephemeral autostart** | Child-lifetime private `AF_UNIX` spawn from `plurnk` | Zero-ceremony CLI one-shots, CI steps, and ad-hoc local trials |
| **Always-on service** | `systemd --user` (`plurnk.service`), `brew services` / `launchd`, or Docker | Hosts running background schedules, `plurnkbot`, or remote Web/IDE clients |
| **Scale-to-zero socket** | `plurnk.socket` activation + timed idle hibernation | Laptops and multi-service homelabs where an idle daemon should burn `0 MB` of RAM |

<a id="tbl-supervision-postures"></a>
*Table 8.2: The three daemon lifecycle postures*

Every installation ships ready-to-use supervision templates (`plurnk daemon status` prints their exact paths on your machine).
On macOS, `brew services start plurnk` (or bootstrapping `plurnk.plist` into `~/Library/LaunchAgents/` with `launchctl`) keeps the daemon resident across logins.
On Linux and WSL2, `systemd --user` gives you a choice between keeping `plurnk.service` warm full-time or letting `systemd` socket-activate it on demand:

```bash
# Inspect installed template paths and current supervision posture:
plurnk daemon status

# Enable socket-activated scale-to-zero supervision on Linux:
systemctl --user disable --now plurnk.service
systemctl --user enable --now plurnk.socket
loginctl enable-linger "$USER"
```

> [!WARNING]
> **Use `systemctl --user` + Linger, Never a Root System Unit**
>
> Resist the reflex to install `plurnk.service` under `/etc/systemd/system/` with `sudo systemctl`.
> A system-scope unit runs under PID 1 rather than your `systemd --user` manager: it never inherits `~/.config/environment.d/*.conf` or `XDG_RUNTIME_DIR` (and without an explicit `User=`, resolves `HOME` to `/root`—silently splitting `.env`, `plurnk.db`, and `config-secrets.enc` away from your user CLI while running shell executors as `root`).
> Always supervise Plurnk in `--user` scope and run `loginctl enable-linger "$USER"` so your user unit starts at boot and survives logouts; if something ever feels haunted, `plurnk daemon status` checks both user and system units and reports which one actually owns the running PID.

Pair `plurnk.socket` with two lines in `~/.config/plurnk/.env` and you get one of Plurnk's cleanest Unix tricks:

```ini
PLURNK_CLIENT_AUTOSTART=0
PLURNK_SERVICE_IDLE_EXIT_SEC=300
```

With socket activation enabled, the Linux kernel holds `127.0.0.1:1066` open while `plurnk-service` itself isn't even running.
The moment a shell pipeline, editor, or browser connects, `systemd` hands the open socket straight to a fresh daemon process without dropping a packet.
Once all active loops, background streams, and live watchers go quiet for five minutes, `plurnk-service` initiates listener closure synchronously—so any simultaneous incoming connection queues safely in the kernel socket backlog rather than hitting a `503` race—suspends any undecided human Proposals or `question` prompts durably into SQLite so they replay seamlessly on next wake, checkpoints and truncates the SQLite write-ahead log, and exits `0` back to zero megabytes of resident memory.

Armed recurring schedules cooperate cleanly with hibernation: by default, an armed schedule keeps the daemon resident so obligations fire on time, while advanced supervisors can switch schedule posture to `delegate` so the daemon hibernates between distant runs and publishes its next wake timestamp for an external timer.

<a id="sec-trust-boundaries"></a>

## 8.3 Trust Boundaries and Network Exposure

Before exposing `plurnk-service` beyond local loopback, internalize Plurnk's core operational boundary: **one daemon equals one POSIX user account (or one container)**.
Workspace tenancy, capability scopes, and stopped-world Proposals ([§6.3 (*Proposals and Capability Scopes*)](../part-2-paradigms/06-the-plurnk-subsystems.md#sec-proposals-and-scopes)) strictly govern which files, MCP servers, and host runtimes a principal or session is allowed to invoke, yet Plurnk does not pretend to be an OS kernel hypervisor.
Once an admitted `sh`, `js`, or `python3` command—or a local `stdio` MCP server—spawns, it executes with the OS filesystem and network privileges of the account running it.

Match your deployment boundary to who and what will touch the daemon:

- **Solo workstation:** Stick with the default `127.0.0.1:1066` loopback listener (which admits local connections with zero password friction) or bind a filesystem-permissioned Unix domain socket (`PLURNK_SOCKET=/run/user/1000/plurnk.sock`) when you want no TCP listener on the host at all.
- **Privilege-separated, sandboxed, or tool-only hosts:** Isolate child execution under a dedicated unprivileged OS user with `PLURNK_EXECS_SPAWN_USER`, wrap subprocesses in an external OS sandbox (`bwrap`, `systemd-run`, or `sandbox-exec`) via `PLURNK_EXECS_LAUNCHER` ([Chapter 17: *Authentication, Security, and Hardening*](17-auth-security-and-hardening.md#sec-securing-and-hardening)), or disable local host executors altogether (`PLURNK_EXECS_ONLY=`) on daemons meant strictly to coordinate remote HTTP MCP tools and reasoning sessions.
- **Shared networks, tailnets, and remote access:** Never bind an unauthenticated daemon directly to `0.0.0.0` on an untrusted network. Terminate TLS through an authenticating reverse proxy (using the bundled `plurnk.nginx.conf` template, Caddy, or Tailscale Serve, taking care to forward WebSocket upgrades on `/acp` and disable proxy buffering on `/notifications` SSE) and enable OIDC / OAuth 2.1 bearer verification ([Chapter 9: *Configuring Plurnk*](09-configuring-plurnk.md#sec-environment-cascade)).

<a id="sec-containers-orchestrators-ci"></a>

## 8.4 Containers, Orchestrators, and CI/CD

Plurnk deliberately refuses to ship sprawling Helm templating engines, custom Kubernetes operators, or single-vendor CI plugins.
Consistent with [Chapter 3: *Defend the VM, Standardize the Boundary*](../part-1-principles/03-defend-the-vm.md#sec-defend-the-vm), the daemon stays lean and exposes standard OCI, HTTP, and POSIX surfaces so your existing container runtime, cluster scheduler, or CI/CD pipeline slots straight into it without bespoke middleware.

For Docker, Podman, and homelab servers, the official OCI image runs unprivileged as `node`, roots all four XDG directories under `/var/lib/plurnk`, disables in-place self-updates (`PLURNK_SERVICE_UPDATEABLE=0`) so the image stays immutable, and pairs with `init: true` and a thirty-second stop grace window so child processes reap and the SQLite WAL checkpoints cleanly on shutdown:

```yaml
services:
  plurnk-service:
    image: ghcr.io/plurnk/plurnk-service:14
    init: true
    restart: unless-stopped
    stop_grace_period: 30s
    ports:
      - "127.0.0.1:1066:1066"
    volumes:
      - plurnk-data:/var/lib/plurnk
      - ./workspaces:/workspaces
      - ./conf.d:/etc/xdg/plurnk/conf.d:ro
    environment:
      PLURNK_PROVIDERS_PROVIDER_DEEPSEEK_API_KEY_FILE: /run/secrets/deepseek_key
    secrets:
      - deepseek_key

volumes:
  plurnk-data:
```

If you run that image under Kubernetes or another cluster orchestrator, respect one non-negotiable physical law: **one `plurnk.db` belongs to one exclusive SQLite WAL writer**.
Never deploy `plurnk-service` as a multi-replica `Deployment` sharing a `ReadWriteMany` NFS or SMB volume, and never use a `RollingUpdate` strategy that briefly overlaps old and new writer pods against the same persistent volume.
Run each daemon as a `StatefulSet` with `replicas: 1` (or a single-pod `Deployment` with `strategy: Recreate`) backed by a `ReadWriteOnce` block or local NVMe volume, point `readinessProbe` at `/health`, and set `terminationGracePeriodSeconds: 30`.
When you outgrow one pod across teams or customers, scale horizontally the Unix way—by sharding workspaces or tenants across independent daemon pods and federating them over standard `/acp` and `/mcp` rather than fighting SQLite's lock physics.

That same lean-surface philosophy governs cloud sandboxes and CI/CD pipelines.
Dev Containers and GitHub Codespaces pull Plurnk in declaratively through the `devcontainer/plurnk` feature, while ephemeral CI/CD runners—whether GitHub Actions, Gitea/Forgejo Actions, GitLab CI, or Buildkite—either consume the portable `plurnk` CI action, attach `plurnk-service` as a job service container, or run the zero-root `install.sh` script directly.
In every CI runner topology, keep the discipline identical to a workstation: feed CI provider secrets strictly into the daemon so they never leak into untrusted child shell environments, drive non-interactive capability-scoped checks through standard `plurnk` exit codes and `--json` output ([Chapter 10: *Command-Line Plurnk*](10-command-line-plurnk.md#sec-command-line-plurnk)), and export a `--share` forensic digest as a CI build artifact when a check fails so humans (or a triage session) can inspect the exact turn trace offline.

Once any deployment—systemd unit, container, or cluster pod—is in service, three lightweight HTTP endpoints let scripts, orchestrators, and load balancers monitor it without resetting its idle-hibernation clock:

- `/health` — Unauthenticated readiness probe returning `200` (`{"status":"pass"}`) once migrations and modules are ready (or `503` during startup and drain).
- `/quiescence` — Authenticated JSON snapshot reporting whether the daemon is currently `idle`, what active blockers (`http:watch`, `mcp:active`, `schedule:armed`, and so on) are holding it awake, and its `nextWakeAt` timestamp.
- `/storage` — Authenticated breakdown of physical SQLite, WAL, and workspace quota consumption.

Day-to-day maintenance stays equally predictable.
Upgrading `@plurnk/plurnk`, `@plurnk/plurnk-service`, or the container tag migrates `plurnk.db` forward automatically on startup (and refuses accidental downgrades cleanly rather than risking silent corruption).
When backing up a live daemon, never run a raw `cp` against `plurnk.db` while SQLite's `-wal` and `-shm` files are active; run `plurnk-service backup ~/plurnk-backup.db` for an atomic, integrity-checked online snapshot (and archive `~/.config/plurnk/` plus `~/.local/state/plurnk/config-secrets.enc` separately, remembering that `plurnk-service share` exports unredacted diagnostic digests rather than restorable database backups).
And should you ever need to wipe a host clean, stopping the service and removing its XDG directories (or `/var/lib/plurnk` volume) leaves zero trace behind.
