# Changelog

## 1.1.0

- **Plurnk `v14.10`, `plurnk 14.6`, `plurnk-web 14.6`, and `plurnkbot 0.7.5` Alignment:**
  - Documented ephemeral child-lifetime private-socket (`AF_UNIX`) CLI autostart (`plurnk#378`), release-pinned and SHA-256-verified `install.sh` (`glibc` & Alpine `musl`, `plurnk#376`, `#380`), best-effort `--share` export in `finally` on failed/cancelled runs (`plurnk#377`), and Harbor `ATIF-v1.7` trajectory export (`--format atif`, `plurnk-service#1830`).
  - Updated Chapters 11–13, 21–22, and Appendices A–C for unified four-tier Functionality (`service` $\to$ `workspace` $\to$ `persona` $\to$ `session`), `--opt-in` catalog posture with shared Git checkouts and `plurnk-service host-cache` pre-warming, declarative `skills` and `mcp` selectors on `PERSONA.md`, `/version` / `/usage` / `/copy` / `/title` interactive parity, and retirement of the `...` composer sigil.
  - Added the zero-ownership `PLURNK_EXECS_LAUNCHER` external OS sandbox wrapper seam (`bwrap`, `systemd-run`, `sandbox-exec`, `#1841`), `PLURNK_PROVIDERS_MAX_OUTPUT_TOKENS` (`#1838`), symmetrical `_PUBLIC_ONLY` / `_HTTPS_ONLY` / `_HOSTS` egress guards, and `plurnkbot 0.7.5` permission-matched `/mcp` tools and private owner-DM `507` storage alerts.
- ***Funishments* Deep Skill Mounting & Unified Media Streaming (`#4`):**
  - Updated Chapters 22 and 24 for `FUNISHMENTS_SKILLS_DIR` and `/skills/media` retirement, routing `skill://` and `workspace:///` media uniformly through `/chat/entries?target=...` with `ETag` / `304` revalidation and tying `kind: "event"` lossless transcripts back to Perpetual Stew preview pointers.
- **Web Discoverability, Favicon, and Live Amazon Editions (`#5`):**
  - Added `plurnk.svg` favicon, Open Graph & Twitter preview cards, `sitemap.xml`, `/llms.txt`, `App. A.N` Deep Skill appendix references, generalized the print copyright page stamp to `Plurnk v14`, and linked the live Amazon Kindle (`B0HYBJM6PY`), Paperback (`B0HYBXCFK6`), and Hardcover (`B0HYBWTNV8`) editions.

## 1.0.1

- **Reader PDF Cleanup:** Removed the redundant prepended front-cover page from `Practicing-Plurnk.pdf` so the downloadable `7" × 10"` PDF opens directly onto the illustrated Syrian hamster Title Page (`Page i`) followed by Copyright & Disclaimers (`Page ii`), preserving exact `180`-page recto/verso parity.

## 1.0.0

First Edition of ***Practicing Plurnk: Building Agentic Solutions with Plurnk*** by Matt Parrott.

- **Complete Four-Part Manuscript (24 Chapters & Appendices A–C):**
  - **Part I — Plurnky Principles:** Architectural tour, model-owned Perpetual Context versus lossy transcript compaction, and defending the virtual machine while standardizing outer protocol boundaries.
  - **Part II — Plurnky Paradigms:** The three-principal (`model`, `client`, `_plurnk`) operating environment, URI address space, seven resource/curation verbs, six bulk pattern dialects, subsystems, and Open Messages.
  - **Part III — Plurnky Practices:** `systemd` socket-activated installation, two-stage nine-layer `.env` cascade, Unix CLI `fd 3`/`fd 4` pipelines, Plurnk Term, Plurnk Web & Desktop, `AGENTS.md` / `SKILL.md` / `PERSONA.md`, language-agnostic `/acp` application runtimes & `plurnkbot`, `/notifications` SSE & `schedule:///`, journaling/`rewind`/OpenTelemetry, OAuth 2.1 / WAG / ID-JAG hardening, web & `MCP` integrations, and daemon plugins.
  - **Part IV — Plurnky Patterns:** Full-stack production recipes built around [**Funishments**](https://github.com/possumtech/funishments) and **Scoutmaster Gookie**—lazy agentic application topology, SCIM actor tenancy & confined `PERSONA.md` ceilings, zero-RAG Deep Skills with EXIF figure metadata, narrow domain `/mcp` surfaces, and calm obligation-driven UX.
- **Reader & Commercial Print/eBook Deliverables:**
  - Responsive searchable Web Edition (`https://plurnk.github.io/plurnk-book`), `7" × 10"` Reader PDF (`Practicing-Plurnk.pdf` with wood-engraved Syrian hamster front cover and Back-of-Book Index), universal EPUB3 (`Practicing-Plurnk.epub`), and Amazon KDP Kindle, Paperback (`ISBN 9798157826321`), and Hardcover (`ISBN 9798157833848`) editions.
- **Compiled `plurnk-book` Four-Tier Deep Skill (`skill://plurnk-book/`):**
  - Distributed as `plurnk-book-skill.tar.gz` and on the `skill` Git branch (`plurnk skills add plurnk-book https://github.com/plurnk/plurnk-book.git --ref skill`) with `130` `#sec-*` section anchors and `97` JSONPath-indexed technical concepts in `catalog.json`.
