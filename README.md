# Practicing Plurnk

> *Building Agentic Solutions with Plurnk*

Open-source manuscript for the book on how to plurnk, featuring [**Funishments**](https://github.com/possumtech/funishments) and **Scoutmaster Gookie** as the running application built *with* and *on* Plurnk's agentic operating environment.

The complete book is freely readable online; purchasing a print or Kindle edition directly supports ongoing open-source Plurnk development.

See [`SPEC.md`](./SPEC.md) for the book architecture, terminology contracts, and build specification.

## Structure

- **Part I — Plurnky Principles:** Overview tour, Perpetual Context vs. compaction, and defending the VM while standardizing boundaries.
- **Part II — Plurnky Paradigms:** The Plurnk Environment (`model` / `client` / `_plurnk`, workspaces, sessions, turns, loops, log, single `mcp` envelope + RENO), The Plurnk Primitives (URI namespaces, resource/curation verbs, ranges, 6 pattern dialects), The Plurnk Subsystems (executors, workspace subsystems, proposals & scopes), and The Plurnk Messaging Model (Open Messages, `send`/`wait`/`done`/`fail`, `work`/`fork`/`bare`).
- **Part III — Plurnky Practices:** Installing, supervising, and configuring Plurnk; wielding Command-Line Plurnk, Plurnk Term, Web & Desktop (`plurnk-web`, `plurnk-omarchy`), and `AGENTS.md` / `SKILL.md` / `PERSONA.md`; programmable Application Runtime (`/acp` & `plurnkbot`), Notifications/Streams/Schedules, Journaling/Rollback/Telemetry (`rewind`, `share --requiem`, `OTEL_*`), Securing & Hardening Plurnk, Integrations (`http(s)`/multimodal URIs, `MCP`, editors), and Plugins & Extensions (`mimetype`, `exec`, `scheme`, `provider`, `module`).
- **Part IV — Plurnky Patterns:** Architectural recipes and end-to-end tutorials built around *Funishments*: lazy agentic application topology, personas, permissions, and actors (three-role tenancy, SCIM actors, & confined `PERSONA.md`), Deep Skills (zero-RAG domain corpora & EXIF figures), narrow domain `/mcp` surfaces, and calm obligation-driven UX & social rooms.
- **Appendices & Back Matter:** ISA / CLI / Slash-Command Reference, Configuration Catalog, Glossary of Plurnkisms, About the Author & Colophon, and an automated Back-of-Book Index (print edition).

## Build & Verify

Requires [Quarto](https://quarto.org/) (bundles Pandoc and Typst) and Node.js 26+:

```sh
npm test              # contract lint + HTML, 7x10 KDP PDF + full-wrap cover, and Kindle EPUB3 render
npm run build:cover   # re-compile 1600x2560 Kindle/EPUB cover PNG from cover/kindle-cover.typ
npm run preview       # live-reloading local web preview
```

Rendered deliverables land in `_book/` (untracked) and deploy automatically to GitHub Pages via GitHub Actions on pushes mirrored to `github/main`:

- `_book/index.html` — Searchable web book edition.
- `_book/Practicing-Plurnk.pdf` — Amazon KDP `7" × 10"` No-Bleed B&W print interior (shared by Paperback and Hardcover).
- `_book/Practicing-Plurnk-KDP-Cover.pdf` — Parameterized `300 DPI` full-wrap `7" × 10"` paperback cover sized automatically to the rendered interior page count.
- `_book/Practicing-Plurnk-KDP-Hardcover-Cover.pdf` — Parameterized `300 DPI` case-laminate `7" × 10"` hardcover wrap cover (`15 mm` turn-in, `10 mm` spine hinges).
- `_book/Practicing-Plurnk.epub` & `_book/Practicing-Plurnk-Kindle-Cover.jpg` — KDP-sanitized Kindle EPUB3 e-book and `1600 × 2560` `300 DPI` RGB JPEG wood-engraved Syrian hamster cover.
- `_book/skills/plurnk-book/` & `_book/plurnk-book-skill.tar.gz` — Four-tier progressive-disclosure **Deep Skill** (`skill://plurnk-book/`), also published automatically on push to the `skill` branch (`plurnk skills add plurnk-book https://github.com/plurnk/plurnk-book.git --ref skill`) and exported via `@plurnk/plurnk-book/skill`.

## Remotes

- Canonical forge: `https://repo.possumtech.com/plurnk/plurnk-book` (`origin`)
- Public mirror: `https://github.com/plurnk/plurnk-book` (`github`)

## License

Dual-licensed ([`LICENSE`](./LICENSE)):

- **Prose, diagrams, and illustrations:** [CC BY-NC-ND 4.0](./LICENSE-PROSE)
- **Code examples, scripts, and build tooling:** [MIT](./LICENSE-CODE)
