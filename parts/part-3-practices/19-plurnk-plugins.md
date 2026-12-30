<a id="sec-plurnk-plugins"></a>

# Chapter 19: Plurnk Plugins and Extensions

<a id="sec-pluggable-vm"></a>

## 19.1 A Radically Pluggable Virtual Machine

Look under the hood of `plurnk-service` and you will discover a pleasant architectural secret: Plurnk is built almost entirely out of its own plugins.

The `sh`, `js`, and `python3` runtimes are not hardcoded inside the core loop—they live in an `exec` plugin package (`@plurnk/plurnk-execs-common`).
The `http(s)://` and `ws(s)://` web transports live in a `scheme` plugin (`@plurnk/plurnk-schemes-http`).
Every programming language grammar, PDF header reader, EXIF image inspector, and SARIF report formatter is a `mimetype` plugin.
Even `/acp`, `/mcp`, Plurnk Web, OIDC/WAG authentication, OpenTelemetry, Agent Skills, Personas, and `schedule:///` compose as static `DaemonModule`s against narrow, contract-tested framework seams ([Figure 19.1](#fig-plugin-architecture)).

<a id="fig-plugin-architecture"></a>

```mermaid
flowchart TD
    WIRE["Out-of-Process Wire Surfaces (/acp, /mcp, /notifications)"] --> CORE["Plurnk Core VM (Curated Log, Proposals, SQLite Store)"]
    DOCS["Declarative Workspace Assets (AGENTS.md, SKILL.md, PERSONA.md)"] --> CORE
    CORE --> DATA["Content & Runtimes: mimetype and exec Plugins"]
    CORE --> INFRA["Addressing, Models & Mounts: scheme, provider, and module Plugins"]
```

*Figure 19.1: Out-of-process wire extensions alongside Plurnk's in-daemon package.json#plurnk plugin seams.*

That design gives you the best of both worlds ([Table 19.1](#tbl-extensibility-seams)):

- **You never *have* to plug the daemon for routine integrations.** Because `/acp`, `/mcp`, `/notifications`, Passive Streams, `SKILL.md`, and `PERSONA.md` sit on clean wire boundaries, domain tools, databases, webhooks, and custom UIs stay out of process in whatever language you like.
- **When you *do* want novel virtual-machine plumbing, there are no second-class seams.** Any plugin you install or author inherits six-dialect `find` indexing, `#readable` channel projections, `exec:///` streaming sinks, stopped-world Proposal gates, and crash containment on equal footing with first-party packages.

| Need | Best Surface | Execution Boundary |
| :--- | :--- | :--- |
| Reusable playbooks, prompts, role ceilings, or domain APIs | `SKILL.md`, `PERSONA.md`, outbound/inbound `/mcp` | Out of process (zero daemon code) |
| Custom UIs, bots, dashboards, or continuous event ingestion | `/acp`, `GET /notifications`, Passive Streams (`stream.append`) | Out of process (HTTP / WS / SSE) |
| New source-code ASTs, SQL dialects, or binary `#readable` readers | **`mimetype`** plugin (`@plurnk/plurnk-mimetypes`) | In-daemon (`package.json`) |
| New first-class code or sandbox execution runtimes | **`exec`** plugin (`@plurnk/plurnk-execs`) | In-daemon (`package.json`) |
| New URI address namespaces or custom inference transports | **`scheme`** or **`provider`** plugin | In-daemon (`package.json`) |
| New HTTP listener mounts or workspace subsystem families | **`module`** (`@plurnk/plurnk-modules` `DaemonModule`) | In-daemon (`package.json`) |

<a id="tbl-extensibility-seams"></a>
*Table 19.1: Matching an extension goal to Plurnk's wire surfaces and in-daemon plugin kinds*

### 19.1.1 Ecosystem Packs (`plurnk-mimetypes-extra`) and Safe Admission

You can expand the virtual machine without writing a single line of TypeScript by installing ecosystem plugin packages alongside `plurnk-service`.
The official **`plurnk-mimetypes-extra`** collection publishes fifty-four standalone `@plurnk/plurnk-mimetypes-*` packages that light up `&` symbol-graph navigation, `$` JSONPath, `//` XPath, and `#readable` projections on demand:

- **28 prebuilt WASM Tree-sitter grammars** (`@plurnk/plurnk-mimetypes-grammar-*`, from Rust, Go, Zig, Odin, Elixir, and OCaml to F#, Kotlin, Swift, Scala, and Lua—with zero native `node-gyp` C++ compilation).
- **24 standalone language, config, and SQL-dialect handlers** (`@plurnk/plurnk-mimetypes-text-*`, including Nix, Perl, Terraform, GraphQL, Protobuf, Dockerfile, CMake, Gherkin, SPARQL, Datalog, Clojure, Common Lisp, R, and dialect-aware PostgreSQL, SQLite, MariaDB, T-SQL, and PL/SQL).
- **Header-only ML checkpoint inspectors** (`@plurnk/plurnk-mimetypes-application-safetensors` and `gguf`) that parse tensor names, shapes, dtypes, and quantization metadata out of multi-gigabyte model files in milliseconds without loading weight tensors into RAM.

To prevent arbitrary transitive `npm` dependencies from sneaking code into the daemon, startup discovery enforces a strict admission rule:

1. First-party `@plurnk/*` packages installed in the daemon's `node_modules` tree are discovered automatically.
2. Third-party plugin packages are ignored completely—without importing or evaluating their code—unless the host operator explicitly lists their exact package names in **`PLURNK_SERVICE_EXTENSIONS`** (a host-only setting requiring a daemon restart, [§9.2 (*The Two-Stage Cascade and Secret Custody*)](09-configuring-plurnk.md#sec-two-stage-cascade)):

```sh
npm install -g --ignore-scripts \
  @acme/plurnk-mimetypes-dicom @acme/plurnk-execs-lua
```

```ini
# $XDG_CONFIG_HOME/plurnk/.env
PLURNK_SERVICE_EXTENSIONS=@acme/plurnk-mimetypes-dicom,@acme/plurnk-execs-lua
```

<a id="sec-authoring-mimetypes"></a>

## 19.2 Teaching Plurnk New File and Binary Formats (`mimetype`)

Suppose your team works with binary data checkpoints, CAD schematics, or an internal DSL, and you want sessions to `read` human-legible summaries and `find` structural symbols or JSONPath fields across thousands of files automatically.

A `mimetype` plugin declares `"kind": "mimetype"` under `"plurnk"` in `package.json` (setting `"binary": true` when handlers consume `Uint8Array` bytes rather than UTF-8 strings, and bumping `"revision"` whenever projection output changes so Plurnk's search index knows to re-derive cached entries):

```json
{
  "name": "@acme/plurnk-mimetypes-safetensors",
  "type": "module",
  "exports": { ".": "./dist/index.js", "./package.json": "./package.json" },
  "peerDependencies": { "@plurnk/plurnk-mimetypes": "^14.0.0" },
  "plurnk": {
    "kind": "mimetype",
    "binary": true,
    "handlers": [
      {
        "name": "application/x-safetensors",
        "extensions": [".safetensors"],
        "revision": "1"
      }
    ]
  }
}
```

The handler itself subclasses `BaseHandler` from `@plurnk/plurnk-mimetypes` and overrides only the channels its format supports:

```ts
import {
  BaseHandler,
  type HandlerContent,
  type MimeSymbol,
} from "@plurnk/plurnk-mimetypes";
import { parseHeader } from "./header.js";

export default class SafetensorsHandler extends BaseHandler {
  override validate(content: HandlerContent): void {
    if (!parseHeader(content)) {
      throw new SyntaxError("Invalid safetensors header");
    }
  }

  override extractRaw(content: HandlerContent): MimeSymbol[] {
    const h = parseHeader(content);
    return (h?.tensors ?? []).map((t, i) => ({
      name: t.name,
      kind: "field",
      line: i + 1,
      endLine: i + 1,
    }));
  }

  override deepJson(content: HandlerContent): unknown {
    return parseHeader(content)?.asRecord ?? null;
  }

  override content(content: HandlerContent): string | undefined {
    const h = parseHeader(content);
    return h?.tensors
      .map((t) => `${t.name}: ${t.dtype} [${t.shape.join(", ")}]`)
      .join("\n");
  }

  protected override toText(content: HandlerContent): string {
    return this.content(content) ?? "";
  }
}
```

Look at how much leverage those forty lines unlock across every workspace:

- `content()` populates `#readable`, so `read` on a 14 GB `.safetensors` checkpoint returns a clean tensor inventory instead of hex bytes.
- `extractRaw()` feeds the workspace symbol index, so `find` with `&model.layers.0.attn` jumps straight to matching tensor declarations.
- `deepJson()` lights up both `$` JSONPath and automatic `//` XPath queries over tensor shapes and metadata—and if one malformed file in a workspace throws during derivation, `plurnk-service` quarantines that single file with a warning notice rather than crashing the indexing pass.
- Before publishing, `@plurnk/plurnk-mimetypes/conformance` exports `assertHandlerConformance` and `assertQueryEvidenceConformance` so your `npm test` suite verifies line/column region invariants offline without booting a daemon.

<a id="sec-authoring-executors"></a>

## 19.3 Adding Native Execution Runtimes (`exec`)

When you want sessions (or zero-token `plurnk schedule` macros) to run inline programs or workspace script files through a new interpreter or sandbox—say `lua`, `deno`, `Rscript`, or an isolated microVM runner—you author an `exec` plugin against `@plurnk/plurnk-execs`.

Executors deliberately live inside a **zero-privilege capability slice**: an executor never imports `@plurnk/plurnk-service`, never touches SQLite or session state, and never spawns mysterious background sockets.
Core owns Proposal admission, `exec:///<tag>/<id>#<channel>` stream storage, environment secret scrubbing, `PLURNK_EXECS_ONLY` / `PLURNK_EXECS_<TAG>=0` policy gates, `PLURNK_EXECS_SPAWN_USER` account switching, `PLURNK_EXECS_LAUNCHER` OS sandbox wrapping, and process-group cancellation; your executor simply maps `(runtime, body, target)` to output channel writes.

Declare `"kind": "exec"` and your runtime metadata in `package.json`:

```json
{
  "name": "@acme/plurnk-execs-lua",
  "type": "module",
  "exports": { ".": "./dist/index.js", "./package.json": "./package.json" },
  "peerDependencies": { "@plurnk/plurnk-execs": "^14.0.0" },
  "plurnk": {
    "kind": "exec",
    "runtimes": [
      {
        "name": "lua",
        "summary": "Run Lua 5.4 expressions or script files.",
        "invocation": {
          "body": { "role": "Lua code or args", "required": true },
          "target": {
            "role": "Optional .lua script",
            "required": false,
            "kind": "script"
          },
          "example": { "body": "print(6 * 7)" }
        }
      }
    ]
  }
}
```

For CLI interpreters, subclassing `SubprocessExecutor` handles `stdout` / `stderr` streaming, exit codes, and `SIGHUP` process-group teardown automatically—leaving only `spawnArgs` and a boot-time `probe()` check:

```ts
import { spawnSync } from "node:child_process";
import {
  SubprocessExecutor,
  tokenizeArgv,
  type RuntimeAvailability,
  type SpawnArgs,
} from "@plurnk/plurnk-execs";

export default class LuaExecutor extends SubprocessExecutor {
  protected override spawnArgs(
    _runtime: string,
    body: string,
    target: string | null = null,
  ): SpawnArgs {
    if (target !== null) {
      return { cmd: "lua", args: [target, ...tokenizeArgv(body)], useShell: false };
    }
    return { cmd: "lua", args: ["-e", body], useShell: false };
  }

  override async probe(): Promise<RuntimeAvailability> {
    const ok = spawnSync("sh", ["-c", "command -v lua"]).status === 0;
    return ok
      ? { available: true, detail: "lua" }
      : { available: false, detail: "lua not on PATH" };
  }
}
```

If `lua` is missing on a given host, `probe()` marks the runtime unavailable cleanly at boot without failing daemon startup or advertising dead tools to models.
For non-subprocess runtimes (such as an in-memory WASM sandbox or remote batch runner), subclass `BaseExecutor` directly—declaring custom `channels`, overriding `effect(target)` (`"pure"`, `"read"`, or `"host"`), writing chunks via `args.write(channel, chunk)`, optionally requesting structured user input via `args.interact(request)`, and honoring `args.signal` on cancellation.

<a id="sec-schemes-providers-modules"></a>

## 19.4 Custom URI Schemes, Providers, and Daemon Modules

The remaining three extension seams reach progressively deeper into daemon composition ([Table 19.2](#tbl-plugin-kinds)):

| Kind & Framework Package | Core Contract | When to Reach for It |
| :--- | :--- | :--- |
| **`scheme`** (`@plurnk/plurnk-schemes`) | `SchemeHandler` (`manifest`, `prepareRepresentation`, optional `edit` / `send` / `kill` + `applyResolution`) | Project an addressable URI namespace (such as `s3://`, `dicom://`, or an immutable artifact archive) directly into `read`, `find`, `copy`, `move`, `edit`, and `kill` with multi-channel caching and `202` Proposal gates. |
| **`provider`** (`@plurnk/plurnk-providers`) | `Provider` (`countPromptTokens`, `assessRequestCapacity`, `generate`, `observeRequest`, `observeReasoning`) | Bridge a proprietary corporate inference gateway or non-standard wire protocol onto Plurnk's model selector, reasoning-effort controls, prompt-cache breakpoints, and physical USD request ledger. |
| **`module`** (`@plurnk/plurnk-modules`) | `DaemonModule` (`mounts`, `surfaces`, `setup`, `start`, `reload`, `quiescence`, `stop`, `close`) | Mount new authenticated HTTP/WebSocket routes on the daemon listener, participate in idle-hibernation `quiescence()`, or register a new workspace `FunctionalityAdapter` subsystem family alongside `skills`, `mcp`, and `schedule`. |

<a id="tbl-plugin-kinds"></a>
*Table 19.2: Architectural summary of `scheme`, `provider`, and `module` plugins*

Two discipline rules keep `DaemonModule`s predictable across upgrades and graceful restarts:

1. **Collision-free mounts and self-contained config:** Every HTTP prefix in `mounts` is claimed and validated before *any* module runs `setup()`. If a module's environment variables leave it unconfigured, it stays completely inert (zero mounts, zero overhead); if one non-fatal setting is misconfigured, listing `{ key, message }` in `contained` withholds only that feature and surfaces a clear repair Notice in `plurnk-service config check`.
2. **Ordered two-phase shutdown (`stop` then `close`):** During shutdown or hibernation, `plurnk-service` calls `stop()` across every module first (refusing new ingress while letting in-flight producers settle) before calling `close()` in reverse order—guaranteeing no admitted route request ever races a closed SQLite database.

### 19.4.1 Co-Authoring Plugins Inside Plurnk (`skill://plurnk/packages/**`)

Perhaps the nicest perk of building on Plurnk is that you never have to hunt through external websites or stale wiki pages for plugin documentation.
Every installed `@plurnk/*` framework package ships its normative `SPEC.md` and TypeScript `.d.ts` declarations **live inside every workspace** under the read-only `skill://plurnk/` namespace:

```sh
# Browse the extensibility guide and installed framework specifications:
plurnk read skill://plurnk/configuration/extensibility.md
plurnk find "skill://plurnk/packages/**" --pattern "SchemeHandler"
```

Point a Plurnk session at `skill://plurnk/packages/@plurnk/plurnk-mimetypes/SPEC.md` or `skill://plurnk/packages/@plurnk/plurnk-execs/SPEC.md`, and the model has the exact, version-matched framework contract and `.d.ts` types right in front of it—ready to scaffold, conformance-test, and package your new extension alongside you.

With every operational, interactive, security, integration, and plugin surface of **Part III (*Plurnky Practices*)** now in our toolkit, we are ready to put the whole operating environment together.
In **Part IV (*Plurnky Patterns*)**—beginning in [Chapter 20: *Anatomy of a Lazy Agentic Application*](../part-4-patterns/20-lazy-agentic-applications.md#sec-lazy-agentic-applications)—we move from individual surfaces to full-stack application architecture, examining how **Funishments** builds a multi-actor product on top of Plurnk without touching context or harness plumbing.
