---
name: plurnk-book
description: Practitioner handbook and architectural patterns from Practicing Plurnk (designing lazy multi-actor applications, confined PERSONA.md, zero-RAG Deep Skills, narrow /mcp surfaces, obligation UX, Unix CLI pipelines, systemd/WAG security hardening, and daemon extensions).
---

# Practicing Plurnk Deep Skill (`skill://plurnk-book/`)

This Deep Skill packages the complete manuscript of ***Practicing Plurnk: Building Agentic Solutions with Plurnk*** by Matt Parrott—24 chapters across 4 parts plus 3 technical appendices—as a progressive-disclosure architectural reference and tutorial corpus.

## Division of Labor with `skill://plurnk/`

1. **Use `skill://plurnk-book/` (this skill)** for **architecture, idioms, end-to-end recipes, and failure modes to avoid**: structuring lazy agentic web/mobile/bot applications on `/acp`, multi-actor SCIM tenancy, confined `PERSONA.md` capability ceilings, zero-RAG Deep Skills with EXIF figure metadata, narrow domain `/mcp` tools, calm `schedule:///` obligation UX, Unix `fd 3`/`fd 4` shell pipelines, `systemd` socket hibernation, OAuth 2.1 / WAG / ID-JAG enterprise security, and *Funishments* reference patterns.
2. **Defer to `skill://plurnk/` for version-exact runtime contracts**: whenever running inside a Plurnk daemon, `skill://plurnk/` reflects the *exact* installed binary's `.env.defaults`, `packages/*/SPEC.md`, and `dist/**/*.d.ts` declarations. If a flag name, default, or TypeScript signature in the live `skill://plurnk/` tree has evolved past Edition 1 of this book, **`skill://plurnk/` wins**.
3. **Progressive Disclosure**: Do not read all 24 chapters into context at once. Orient via [`catalog.json`](catalog.json), [`taxonomy.md`](taxonomy.md), or a Part index (`parts/<part>/index.md`), then read only the specific chapter or `#sec-*` section you need.

---

## Four-Tier Archive Spine

| Tier | Path (relative to `skill://plurnk-book/`) | Role |
| :--- | :--- | :--- |
| **1. Playbook** | [`SKILL.md`](SKILL.md) | Routing boundaries, `skill://plurnk/` precedence rule, and query recipes |
| **2. Catalog & Taxonomy** | [`catalog.json`](catalog.json), [`taxonomy.md`](taxonomy.md) | JSONPath-queryable manifest of all 4 Parts, 24 Chapters, 3 Appendices, `#sec-*` anchors, code listings, and Concept Index |
| **3. Part & Appendix Indexes** | [`parts/part-1-principles/index.md`](parts/part-1-principles/index.md), [`parts/part-2-paradigms/index.md`](parts/part-2-paradigms/index.md), [`parts/part-3-practices/index.md`](parts/part-3-practices/index.md), [`parts/part-4-patterns/index.md`](parts/part-4-patterns/index.md), [`appendices/index.md`](appendices/index.md) | Chapter summaries, section anchor maps, and figure/table inventories per division |
| **4. Chapters & Appendices** | [`preface.md`](preface.md), `parts/<part>/<nn-slug>.md`, `appendices/<a-c-slug>.md` | Complete GFM prose, resolved cross-reference links, Mermaid architecture diagrams, tables, and MIT-licensed code listings |

---

## Fast Query Recipes in Plurnk

### 1. Look Up Any Plurnk Concept via JSONPath (`catalog.json`)
- Find exact chapters and `#sec-*` anchors teaching Workload Authorization Grants, Deep Skills, or Notifications:
  - `find` → `uri: "skill://plurnk-book/catalog.json"`, `pattern: "$.concepts[?(@.term =~ /(?i)WAG|Deep Skills|Notifications/)]"`
- List all Part IV (*Funishments* full-stack pattern) chapters and their abstracts:
  - `find` → `uri: "skill://plurnk-book/catalog.json"`, `pattern: "$.chapters[?(@.part=='part-4-patterns')]"`

### 2. Full-Text Search Across Chapters (`~` FTS5)
- Search across Part III operational practices or Part IV application patterns:
  - `find` → `uri: "skill://plurnk-book/parts/**"`, `pattern: "~PlurnkActorSession delegateActor"`

### 3. Browse by Task Pathway
- Read [`taxonomy.md`](taxonomy.md) for task-oriented reading pathways and the complete Concept Index, or jump directly to a Part index such as [`parts/part-4-patterns/index.md`](parts/part-4-patterns/index.md).

---

## Licensing

Dual-licensed ([`LICENSE`](LICENSE)): prose and diagrams are **CC BY-NC-ND 4.0** ([`LICENSE-PROSE`](LICENSE-PROSE), freely readable and mountable as an Agent Skill; commercial print/eBook redistribution reserved); all code listings and configuration templates are **MIT** ([`LICENSE-CODE`](LICENSE-CODE), unrestricted commercial and open-source reuse).
