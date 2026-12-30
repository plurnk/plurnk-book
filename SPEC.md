# Practicing Plurnk Specification

Normative contract for `plurnk-book`: ***Practicing Plurnk: Building Agentic Solutions with Plurnk***.

## 1. Purpose and Voice

- **Title:** *Practicing Plurnk: Building Agentic Solutions with Plurnk*
- **Posture:** Opinionated, technically exact craft book in the O'Reilly / Larry Wall (*Programming Perl*) tradition—philosophical conviction backed by canonical virtual-machine semantics.
- **Forcing-function triad (`Plurnk ↔ Funishments ↔ Practicing Plurnk`):** The book serves as a live architectural forcing function across all three projects. If describing a practice or application pattern requires apologizing for clumsy glue or a workaround, pause and surface the seam so `Plurnk` or `Funishments` can be improved at the root.
- **Authorial ownership:** Chapter files begin as skeletal checklists of topics to cover so structure, terminology, and progression stay coherent across the manuscript. Agents must not replace skeletal topic checklists with synthetic book prose unless explicitly directed for a specific section.
- **Prose vs. examples altitude:** Running paragraphs stay one abstraction level above raw wire syntax—conveying concepts in clean, readable English without littering sentences with URI punctuation, packet header literals, or status codes—letting accompanying listings, tables, and diagrams carry the concrete syntax.
- **House style & formatting:** Format prose with semantic line breaks (one sentence per line, blank line between paragraphs). Capitalize `Plurnk` when referring to the system/VM, format `` `plurnk` `` in monospace for the CLI binary, use lowercase *plurnk* / *plurnking* as a verb, always capitalize `Unix`, and write *agentic operating environment* in plain lowercase English in running prose (never spamming `"AOE"` acronym soup).

## 2. Licensing (`{§licensing}`)

The repository is dual-licensed:

- [`LICENSE`](./LICENSE) — Dual-license summary and contributor notice.
- [`LICENSE-PROSE`](./LICENSE-PROSE) — **CC BY-NC-ND 4.0** governing manuscript prose, figures, and illustrations (reserving commercial print/digital edition rights).
- [`LICENSE-CODE`](./LICENSE-CODE) — **MIT** governing code listings, configuration snippets, themes, and verification tooling.

## 3. Structural Arc (`{§structure}`)

The book comprises a Welcome frontispiece (`index.qmd`), a Preface (`preface.qmd`), four alliterative Parts (24 chapters), and three Appendices plus an About the Author & Colophon back-matter page:

| Division | Scope | Running Example Plane (*Funishments*) |
| :--- | :--- | :--- |
| **Front Matter** | Welcome (`index.qmd`) & Preface (`preface.qmd`) | Editions/downloads frontispiece, reader orientation, conventions, licensing, *how to plurnk* |
| **Part I: Plurnky Principles** | Chapters 1–3: Overview tour, Perpetual Context vs. compaction, VM lineage & open boundary standards | 10,000-ft introduction to **Funishments** and **Scoutmaster Gookie** |
| **Part II: Plurnky Paradigms** | Chapters 4–7: The Plurnk Environment (three principals, workspace/session/loops/turns/log, constant `mcp` wire tool + RENO), The Plurnk Primitives (URI namespaces, 7 resource/curation verbs, ranges, 6 pattern dialects), The Plurnk Subsystems (host runtimes, workspace subsystems, proposals & scopes), and The Plurnk Messaging Model (Open Messages, `send`/`wait`/`done`/`fail`, `work`/`fork`/`bare`, wire projections) | Tracing workspace state, addressing, subsystems, and messaging seams |
| **Part III: Plurnky Practices** | Chapters 8–19: Installing Plurnk (`systemd`/`plurnk.socket` scale-to-zero, containers, privilege boundaries), Configuring Plurnk (two-stage 9-layer `.env` / `--env-file` / CLI-flag / `service` / `workspace` / `session` cascade, secrets, `models.dev`, `Effort`, OAuth 2.1), Command-Line Plurnk (Unix filters, `fd 3`/`fd 4`, CI), Terminal Plurnk (Plurnk Term, `: ` statements, `/loops`), Web & Desktop Plurnk (`plurnk-web`, collaborative rooms, branding, `plurnk-omarchy`), Skills/Personas/Policy (`AGENTS.md`, `SKILL.md`, `PERSONA.md`), Application Runtime Plurnk (language-agnostic `/acp` wire & SDK surfaces, tenancy tokens, entries, and `@plurnk/plurnkbot` bridge architecture), Plurnk Notifications/Streams/Schedules (`/notifications` SSE, `stream.append`, `schedule:///`), Journaling/Rollback/Telemetry (content-addressed SQLite journal, atomic `rewind`, `share`/`--requiem` forensics, `OTEL_*`), Authentication, Security, & Hardening (OIDC/OAuth 2.1, WAG workload identity, ID-JAG enterprise MCP delegation, capability lattice, SSRF/root/Git jailing, hardening profiles), Plurnk Integrations (web/multimodal URIs, outbound/inbound `MCP`, editors, chat/CI connectors), and Plurnk Plugins & Extensions (`mimetype`, `exec`, `scheme`, `provider`, `module`) | Mastering every operational, interactive, and programmable Plurnk surface |
| **Part IV: Plurnky Patterns** | Chapters 20–24: Anatomy of a lazy agentic application, Personas, permissions, and actors (three-role tenancy, SCIM actors, confined `PERSONA.md`), Deep Skills (zero-RAG structured corpora & EXIF media), Narrow domain `/mcp` surfaces & generative artifacts, and Calm obligation-driven UX & social channels (`plurnkbot`, cross-daemon `/mcp`) | **Full-stack recipes & tutorials:** architecting and operating *Funishments* *on* Plurnk |
| **Appendices** | Appendices A–C: ISA / CLI / slash-command reference, `.env` cascade catalog, Glossary of Plurnkisms | Desk and e-reader lookup |

## 4. Terminology and Hygiene Invariants (`{§hygiene}`)

- **Canonical category hierarchy:**
  - **agentic operating environment** — what Plurnk *is*: the persistent three-principal (`model`, `client`, `_plurnk`) virtual machine, URI address space, instruction set, model-owned memory, tenancy & actor model, and obligation scheduler (write out *agentic operating environment* or *operating environment* in prose rather than `"AOE"`).
  - **agent harness** — first-generation append-only chat transcript + shell escape + external compaction wrapper that Plurnk supersedes.
  - **agentic workbench / agentic development** — wielding Plurnk (`plurnk` CLI, Term, `plurnk-web`) to engineer software (Part III: one flagship practice *on* the operating environment, not its outer boundary).
  - **agentic application** — multi-actor domain software built *on* the operating environment (Part IV: **Funishments** and `plurnkbot`), leaning on native actors, schedules, obligations, and workspace entries rather than reinventing shadow plumbing.
- **Canonical user-facing alignment (no kernel internals):** All verbs, matcher sigils, URI schemes, capability tokens, CLI flags, and protocol surfaces (`ACPv2`, `MCP`, `/notifications` SSE) must match the live Plurnk system—while keeping strictly to the practitioner boundary. Explain mechanisms that change how developers wield Plurnk or architect applications on it (especially where Plurnk delegates responsibility to the model so developers can delete bespoke harness/RAG scaffolding); omit internal monorepo package splits, private TypeScript classes/methods, heuristic token formulas, and contributor-only codebase policies.
- **Total rename & thematic motif on *Funishments*:** The running example application is named **Funishments** (featuring **Scoutmaster Gookie**) everywhere; favor subtle Scouting-aligned domain examples over generic `foo`/`bar` placeholders. Retired working names must never appear in manuscript sources, examples, or metadata.
- **Standards symmetry:** Do not teach or endorse single-vendor lock-in configuration conventions (`CLAUDE.md`, `.claude/`, `.cursor/`); reference open standards (`AGENTS.md`, `SKILL.md`, `mcp.json`, ACPv2, MCP, OAuth 2.1) exclusively, except when explicitly contrasting why Plurnk rejects single-vendor conventions in Chapter 3.
- **Source-only repository:** Generated outputs (`_book/`, `.quarto/`, rendered `.pdf`/`.epub`) are never tracked in Git.

## 5. Toolchain, Publishing, and Verification (`{§verification}`)

- **Single-source engine:** Quarto (`_quarto.yml`, `project.type: book`) rendering Markdown (`.qmd`) into three outputs:
  1. `html` — Searchable responsive web book (`theme/plurnk-light.scss`, `theme/plurnk-dark.scss`, Open Graph / Twitter Card previews, `sitemap.xml`, and `/llms.txt`) deployed to GitHub Pages via `.github/workflows/publish.yml` (`actions/upload-pages-artifact` + `actions/deploy-pages`, with no `gh-pages` branch).
  2. `typst` — Amazon KDP trade-trim (`7in × 10in`, No-Bleed B&W interior with embedded fonts, illustrated Title Page, Roman front-matter pagination, Copyright/Disclaimers page, and automated Back-of-Book Index) print and reader PDF (`theme/typst-show.typ`, `theme/kdp-index.lua`). Raw KDP POD press-wrap masters (`_book/kdp/`: `cover/kdp-print-cover.typ` paperback wrap, `cover/kdp-hardcover-cover.typ` hardcover wrap, and Kindle JPEG cover) are retained privately as CI workflow artifacts rather than exposed on public GitHub Pages.
  3. `epub` — Amazon KDP-sanitized Kindle & universal EPUB3 e-book (`scripts/sanitize-epub.py`, `cover/cover-ebook.png` wood-engraved Syrian hamster cover + `theme/plurnk-epub.css`) linked alongside the covered reader PDF from the web edition navbar and attached to versioned GitHub Releases (`scripts/release.mjs`).
  4. `skill://plurnk-book/` — Four-tier progressive-disclosure Deep Skill (`scripts/build-skill.mjs`, `scripts/publish-skill-branch.mjs`) compiling all 24 chapters and Appendices A–C into pure GFM Markdown with resolved relative `#sec-*/#tbl-*/#fig-*` anchors and a JSONPath-queryable `catalog.json` Concept Index, distributed via `_book/plurnk-book-skill.tar.gz`, versioned GitHub Releases (`scripts/release.mjs`), and the `skill` Git branch (no npm registry package).
- **Verification gate (`npm test`):** Executes `scripts/verify.mjs`, asserting:
  1. Presence and non-emptiness of `SPEC.md`, `LICENSE`, `LICENSE-PROSE`, `LICENSE-CODE`, `_quarto.yml`, and `.github/workflows/publish.yml`.
  2. Exact bidirectional parity between chapters/appendices declared in `_quarto.yml` and `.qmd` files on disk, each carrying an explicit `{#sec-...}` anchor.
  3. Zero retired example names, zero tracked build artifacts, and clean fenced-block closure across all `.qmd` files.
  4. Successful `quarto render` producing `_book/index.html`, the Typst `.pdf`, and the `.epub` artifact without cross-reference failures.
