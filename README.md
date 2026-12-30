# Practicing Plurnk

> *Building Agentic Solutions with Plurnk*

Open-source manuscript for the book on how to plurnk, featuring [**Funishments**](https://github.com/possumtech/funishments) and **Scoutmaster Gookie** as the running application built *with* and *on* Plurnk's agentic operating environment.

The complete book is [freely readable online](https://plurnk.github.io/plurnk-book/) (and downloadable as [PDF & EPUB](https://github.com/plurnk/plurnk-book/releases/latest)); purchasing a [Kindle](https://www.amazon.com/dp/B0HYBJM6PY), [Paperback](https://www.amazon.com/dp/B0HYBXCFK6), or [Hardcover](https://www.amazon.com/dp/B0HYBWTNV8) edition on Amazon directly supports ongoing open-source Plurnk development.

See [`SPEC.md`](./SPEC.md) for the book architecture, terminology contracts, and build specification.

## Mount as an Agent Skill (`skill://plurnk-book/`)

Every push compiles the manuscript into a four-tier progressive-disclosure **Deep Skill** (`130` `#sec-*` anchors and `97` JSONPath-indexed concepts in `catalog.json`) on the `skill` branch:

```sh
# Attach to a Plurnk workspace:
plurnk skills add plurnk-book https://github.com/plurnk/plurnk-book.git --ref skill

# Catalog service-wide as opt-in across Plurnk workspaces (shared Git checkout):
plurnk skills --scope service add --opt-in plurnk-book https://github.com/plurnk/plurnk-book.git --ref skill

# Install into ~/.agents/skills/ for any Agent Skills-compatible harness:
git clone -b skill --depth 1 https://github.com/plurnk/plurnk-book.git ~/.agents/skills/plurnk-book
```

## Structure

- **Part I — Plurnky Principles:** Overview tour, Perpetual Context vs. compaction, and defending the VM while standardizing boundaries.
- **Part II — Plurnky Paradigms:** The Plurnk Environment (`model` / `client` / `_plurnk`, workspaces, sessions, turns, loops, log, single `mcp` envelope + RENO), The Plurnk Primitives (URI namespaces, resource/curation verbs, ranges, 6 pattern dialects), The Plurnk Subsystems (executors, workspace subsystems, proposals & scopes), and The Plurnk Messaging Model (Open Messages, `send`/`wait`/`done`/`fail`, `work`/`fork`/`bare`).
- **Part III — Plurnky Practices:** Installing, supervising, and configuring Plurnk; wielding Command-Line Plurnk, Plurnk Term, Web & Desktop (`plurnk-web`, `plurnk-omarchy`), and `AGENTS.md` / `SKILL.md` / `PERSONA.md`; programmable Application Runtime (`/acp` & `plurnkbot`), Notifications/Streams/Schedules, Journaling/Rollback/Telemetry (`rewind`, `share --requiem`, `OTEL_*`), Securing & Hardening Plurnk, Integrations (`http(s)`/multimodal URIs, `MCP`, editors), and Plugins & Extensions (`mimetype`, `exec`, `scheme`, `provider`, `module`).
- **Part IV — Plurnky Patterns:** Architectural recipes and end-to-end tutorials built around *Funishments*: lazy agentic application topology, personas, permissions, and actors (three-role tenancy, SCIM actors, & confined `PERSONA.md`), Deep Skills (zero-RAG domain corpora & EXIF figures), narrow domain `/mcp` surfaces, and calm obligation-driven UX & social rooms.
- **Appendices & Back Matter:** ISA / CLI / Slash-Command Reference, Configuration Catalog, Glossary of Plurnkisms, About the Author & Colophon, and an automated Back-of-Book Index (print edition).

## Build & Verify

Requires [Quarto](https://quarto.org/) (bundles Pandoc and Typst) and Node.js 26+:

```sh
npm test              # contract lint + HTML, 7x10 PDF, KDP wrap masters, EPUB3, and Deep Skill
npm run build:cover   # re-compile 1600x2560 Kindle/EPUB cover PNG from cover/kindle-cover.typ
npm run release       # push signed v<version> tag & publish GitHub Release (PDF, EPUB3, Deep Skill, SHA256SUMS)
npm run preview       # live-reloading local web preview
```

Rendered deliverables land in `_book/` (untracked). Public reader editions deploy automatically to GitHub Pages on pushes mirrored to `github/main`, while raw KDP POD press masters (`_book/kdp/`) are retained privately as a CI workflow artifact and stripped before Pages upload:

- `_book/index.html` — Searchable web book edition (with Open Graph / Twitter Card social previews, `sitemap.xml`, and `_book/llms.txt` pointing web-browsing agents directly to pure GFM chapters).
- `_book/Practicing-Plurnk.pdf` — `7" × 10"` PDF (`180` pages with illustrated Title Page and Back-of-Book Index; linked in the web navbar and attached to GitHub Releases).
- `_book/Practicing-Plurnk.epub` — Universal & KDP-sanitized EPUB3 e-book with wood-engraved Syrian hamster cover (linked in the web navbar and attached to GitHub Releases).
- `_book/skills/plurnk-book/` & `_book/plurnk-book-skill.tar.gz` — Four-tier progressive-disclosure **Deep Skill** (`skill://plurnk-book/`), updated on push on the `skill` branch (`plurnk skills add plurnk-book https://github.com/plurnk/plurnk-book.git --ref skill`) and attached to GitHub Releases.
- `_book/kdp/` *(private CI artifact only)* — Coverless `180`-page KDP print interior (`Practicing-Plurnk-KDP-Interior.pdf`), parameterized `300 DPI` Paperback (`Practicing-Plurnk-KDP-Cover.pdf`) and Case-Laminate Hardcover (`Practicing-Plurnk-KDP-Hardcover-Cover.pdf`) wrap covers, and `1600 × 2560` RGB JPEG Kindle cover.

## Remotes

- Canonical forge: `https://repo.possumtech.com/plurnk/plurnk-book` (`origin`)
- Public mirror: `https://github.com/plurnk/plurnk-book` (`github`)

## License

Dual-licensed ([`LICENSE`](./LICENSE)):

- **Prose, diagrams, and illustrations:** [CC BY-NC-ND 4.0](./LICENSE-PROSE)
- **Code examples, scripts, and build tooling:** [MIT](./LICENSE-CODE)
