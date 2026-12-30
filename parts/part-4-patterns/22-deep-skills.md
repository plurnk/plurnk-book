<a id="sec-deep-skills"></a>

# Chapter 22: Deep Skills: Zero-RAG Domain Corpora

<a id="sec-beyond-chunked-rag"></a>

## 22.1 Why Structured Domains Break Chunked Retrieval

Giving an application persona authoritative command over a large body of domain knowledge—an academic curriculum, an aviation maintenance manual, a clinical handbook, or an engineering standards library—usually sends teams straight down the retrieval-augmented generation (RAG) rabbit hole.
Documents get sliced into arbitrary five-hundred-token windows, passed through an embedding API, loaded into a separate vector database, and stitched back together at query time by cosine similarity.

For unstructured prose archives, approximate vector recall has its place.
For structured instructional or operational domains, chunking introduces three painful failure modes at once:

- **Severed hierarchy and prerequisites:** Slicing a handbook every few paragraphs detaches an individual step or requirement from its governing safety rules, scope notes, and section prerequisites.
- **Orphaned tables and diagrams:** Technical manuals teach through numbered figures, labeled callouts, and cross-referenced tables that lose their meaning the moment a text splitter strips away surrounding captions or image paths.
- **Operational tax and sync drift:** Every edit to your source corpus now demands an embedding job, a vector index migration, and bespoke retrieval tools that still return disconnected fragments rather than navigable documents.

Before seeing how **Funishments** avoids that entire subsystem, a brief word is in order about who **Scoutmaster Gookie** actually is.
In mortal life, Gookie was our family hamster—devoted to her exercise wheel, dried bugs, and occasionally nipping an unsuspecting finger, and vocally displeased by the television and a memorable car trip spent in a plastic travel carrier.
Reborn across the Rainbow Bridge, she founded *Troop Rainbow Bridge* alongside our late family cat, Senior Patrol Leader Kitty Bo, and returned to our household workspace with an obnoxiously encyclopedic zeal for the Scout Oath, the twelve points of the Scout Law, and every requirement across the entire Scouting program.

For Gookie's obnoxious Scouting zeal to hold up in daily homeschooling, she cannot hallucinate requirements or bluff her way through radio wave propagation, contour lines, or first-aid triage.
She needs instant, verbatim command over all **7 Ranks**, **26 Special Awards**, and **142 Merit Badges**—a `246 MB` archive spanning more than `11,200` files, `1,500` converted booklet chapters, and `9,700` technical illustrations and diagrams (`skill://scouts/`).

Instead of standing up a vector database, **Funishments** mounts that entire quarter-gigabyte library as a **Deep Skill**: an immutable, hierarchically organized, EXIF-annotated corpus packaged inside a standard `SKILL.md` directory ([§13.2 (*Portable Agent Skills and Progressive Disclosure*)](../part-3-practices/13-skills-personas-and-policy.md#sec-agent-skills)).
When a coaching session wakes on Turn 0, that `246 MB` archive costs roughly twenty-five tokens of frontmatter description:

```yaml
---
name: scouts
description: Canonical Scouts BSA Program archive (7 Ranks, 26
  Special Awards, 142 Merit Badges, domain taxonomy, and full
  booklet chapters with EXIF-tagged figures and glossaries).
---
```

Nothing underneath `skill://scouts/` enters working memory until a Scout asks about Archery, Welding, Radio, or Eagle-required badges—and because `skill://` is read-only to model mutations, an enthusiastic turn can never accidentally edit or delete the canon.

<a id="sec-deep-skill-spine"></a>

## 22.2 The Four-Tier Progressive Disclosure Spine

Dropping fifteen hundred flat Markdown files into a single directory and telling a model *"good luck searching"* would replace vector noise with Aimless Grep Syndrome.
What makes a Deep Skill effortless even for a modest local model ([Chapter 2: *The Perpetual Stew*](../part-1-principles/02-perpetual-stew.md#sec-perpetual-stew)) is a **four-tier progressive disclosure spine** that lets the agent drill from program-wide taxonomy down to an exact paragraph and figure in two deterministic reads ([Table 22.1](#tbl-deep-skill-spine)).

| Tier | `skill://scouts/` Path | Footprint & Role | When Loaded |
| :--- | :--- | :--- | :--- |
| **1. Playbook** | `SKILL.md` | Routing rules, directory map, and query recipes | On first Scouting turn |
| **2. Catalog** | `catalog.json`, `taxonomy.md` | Machine-readable manifest of 7 Ranks, 26 Awards, 16 domains, and 142 Badges | Cross-program planning |
| **3. Subject Index** | `badges/<slug>/index.md` | Official requirements, counselor notes, and chapter/figure table of contents | When starting a badge |
| **4. Chapters** | `badges/<slug>/chapters/*.md` | Complete GFM chapter prose, tables, alerts, glossary, and figure links | Only for active sections |

<a id="tbl-deep-skill-spine"></a>
*Table 22.1: The four-tier progressive disclosure spine inside `skill://scouts/`*

Look at how clean Tier 2 and Tier 3 make navigation without any external search service.
At Tier 2, `skill://scouts/catalog.json` indexes every rank, special award, and merit badge with exact structural metadata—Eagle-required status, subject domain, chapter count, and figure count:

```json
{
  "counts": {
    "totalRanks": 7,
    "totalSpecialAwards": 26,
    "convertedBadges": 142,
    "totalFigures": 9741
  },
  "badges": [
    {
      "slug": "archery",
      "name": "Archery",
      "eagleRequired": false,
      "domain": "Sports & Target Activities",
      "path": "badges/archery/index.md",
      "chapterCount": 6,
      "figureCount": 58
    }
  ]
}
```

Because Plurnk queries JSON structures natively by JSONPath ([§5.1 (*Bulk Pattern Matching at Scale*)](../part-2-paradigms/05-the-plurnk-primitives.md#sec-bulk-pattern-matching)), Gookie can filter all Eagle-required badges or list every badge in a scientific domain in one sub-millisecond read without loading a single pamphlet.
Once she and Sam pick *Archery*, she reads `skill://scouts/badges/archery/index.md` (Tier 3)—which pairs the official requirements and counselor guidance with an explicit chapter map showing which chapter and how many figures cover safety rules, arrow anatomy, or recurve nocking geometry—and then pulls *only* `chapters/04-recurve-and-longbow.md` (Tier 4).

When a Scout instead asks an open cross-cutting question—*"Where do we learn how to use a bow square to set a nocking point?"*—Plurnk's built-in full-text search across `skill://scouts/badges/**` lands directly on the exact chapter heading and figure metadata without scanning unrelated badges.

<a id="sec-zero-scan-visual-fluency"></a>

## 22.3 Zero-Scan Visual Fluency with EXIF and `skill://` Pass-Through

Text alone only gets you halfway through a hands-on handbook.
Teaching a teenager how to tie a taut-line hitch, read topographic contour intervals, or align a bow square without diagrams turns clear physical geometry into baffling walls of words.

Yet bundling `9,741` images into an agent corpus normally creates an expensive dilemma: either images remain opaque filenames (`p14-fig2.webp`) that the model cannot search, or the model burns tens of thousands of multimodal vision tokens opening candidate images pixel by pixel just to find out which diagram shows a bow square.

`skill://scouts/` eliminates vision-scan guesswork through **dual zero-scan image metadata**:

1. **Inline Markdown figure records (`<!-- image-meta -->`):** During corpus build, every extracted illustration is converted to WebP and linked in its chapter right beside a structured HTML comment recording its caption, callout labels, section heading, page origin, and pixel dimensions:

```markdown
![Setting a nocking point](../images/p14-fig2.webp)
<!-- image-meta: {
  "caption": "Positioning a bow square on the string and rest",
  "labels": ["bowstring", "nocking point", "bow square", "rest"],
  "section": "Nocking the Arrow",
  "width": 640,
  "height": 480
} -->
```

2. **Embedded TIFF/EXIF header facts:** Every `.webp` file itself carries standard TIFF/EXIF header tags—`DocumentName` (`archery/chapters/04-recurve-and-longbow.md#p14-fig2`), `ImageDescription`, `Artist`, `Copyright`, and a UTF-8 JSON `UserComment` payload matching those structured labels. Because Plurnk parses raster headers and EXIF tags directly into structured resource metadata without decoding pixels, searching or reading an image entry tells Gookie its exact dimensions, source section, caption, and diagram callout labels at plain-text cost. She only invokes multimodal pixel inspection on the rare turn where visual inspection of the drawing itself is genuinely needed.

Watch what happens next when Gookie builds a lesson from that chapter.
She never downloads bytes, base64-encodes images, or uploads copies to an asset bucket.
She simply drops the canonical `skill://` URI straight into her chat message or Magic Markdown **Play** reading card:

```markdown
### Nocking Geometry

Study how the bow square rests flush on the arrow rest so the
nocking point sits slightly above square:

![Bow square](skill://scouts/badges/archery/images/p14-fig2.webp)
```

When **Funishments** renders that card in Sam's browser, its Markdown sanitizer strips standalone `<!-- image-meta -->` comments cleanly and rewrites `skill://scouts/badges/archery/images/p14-fig2.webp` onto `/chat/entries?target=skill%3A%2F%2Fscouts%2Fbadges%2Farchery%2Fimages%2Fp14-fig2.webp`—the exact same authenticated twenty-line Express route we built in [§21.4 (*Zero-Duplication Media and Skill Assets via `/entries`*)](21-personas-permissions-and-actors.md#sec-zero-duplication-entries), streaming immutable `skill://` media via `client.readEntry` with `Cache-Control: private, max-age=86400`, `ETag` / `304 Not Modified` revalidation, `X-Content-Type-Options: nosniff`, and `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox`.

<a id="sec-composing-deep-skills"></a>

## 22.4 Mounting Deep Skills Alongside Domain MCP Skills

Because a Deep Skill is just a standard skill directory, domain knowledge corpora stay cleanly decoupled from your application server.
Large reference archives—such as `skill://scouts/`, `skill://curriculum/`, `skill://ap/`, or even *Practicing Plurnk* itself (compiled on every push into a four-tier Deep Skill on its `skill` Git branch)—can be cataloged once at `service` scope with `--opt-in` (sharing one Git checkout across the daemon, or pre-warming read-only host directories into `host.db` via `plurnk-service host-cache`), while **Funishments**'s `/mcp` endpoint publishes only the application's own built-in `skill://play/SKILL.md` artifact grammar via the official MCP `SkillsExtension` (`@modelcontextprotocol/server/ext/skills`):

```bash
# Catalog shared Deep Skills once on plurnk-service (opt-in per workspace/persona):
plurnk skills --scope service add --opt-in scouts ~/.local/share/skills/scouts
plurnk skills --scope service add --opt-in curriculum ~/.local/share/skills/curriculum
plurnk skills --scope service add --opt-in plurnk-book \
  https://github.com/plurnk/plurnk-book.git --ref skill
```

Inside **Funishments**'s `.agents/mcp.json`, activating the application's `play` deck grammar alongside those daemon-mounted Deep Skills requires one declarative `plurnkSkills` line:

```json
{
  "mcpServers": {
    "funishments": {
      "type": "streamable-http",
      "url": "http://127.0.0.1:13083/mcp",
      "plurnkSkills": ["play"]
    }
  }
}
```

Look at how multiple focused skills compose in a single coaching turn once that catalog is mounted ([Figure 22.1](#fig-deep-skill-flow)):

<a id="fig-deep-skill-flow"></a>

```mermaid
flowchart TD
    ASK["Scout in /chat: 'Can we start Archery?'"] -->|"PlurnkActorSession"| GOOKIE["session://gookie (~25 tokens/skill at Turn 0)"]
    GOOKIE -->|"Drill index.md -> chapter + EXIF"| SCOUTS["skill://scouts/ (142 Badges, 9,741 Figures)"]
    GOOKIE -->|"Check active Math/Scribe Chit"| CURR["skill://curriculum/ (Tenderfoot -> Eagle Rails)"]
    SCOUTS & CURR -->|"Format via skill://play/"| DECK["funishments.set_play_deck (/play/archery-nocking)"]
    DECK -->|"Streams skill:// WebP media"| BROWSER["Scout Browser (0 tokens per quiz attempt)"]
```

*Figure 22.1: Scoutmaster Gookie composing a Deep Skill corpus, a progression rail, and a Play format skill into one interactive study deck.*

- **`skill://scouts/` (Domain Corpus Deep Skill)** supplies the exact Archery requirements, nocking-point reading passage, and EXIF-verified `p14-fig2.webp` diagram.
- **`skill://curriculum/` (Progression Railing Skill)** maps long-term homeschool milestones onto Scouting tiers (*Tenderfoot -> First Class -> Star & Life -> Eagle* upward toward forty Advanced Placement courses in `skill://ap/`) instead of rigid age-graded school bands. When Sam operates at *First Class* depth in science and outdoor skills while earning a foundational **Math Tool Chit** (*Ruler & Recipe Chit*, modeled on Scouting's *Totin' Chip* and *Firem'n Chit*), Gookie keeps the Archery physics un-watered-down and opportunistically grafts one fractional measurement question onto the lesson.
- **`skill://play/` (Artifact Grammar Skill)** specifies the four Magic Markdown card widgets so Gookie packages the passage, the `skill://scouts/...` diagram, the multi-select comprehension check, the fractional measurement input, and a two-sentence *Teach-It-Back* prompt into `/play/archery-nocking` in one `funishments.set_play_deck` tool call.

Notice what we did *not* build to get here: no vector database, no chunking heuristics, no multimodal pre-captioning job, no asset-sync pipeline, and no bloated system prompt.
With **Scoutmaster Gookie**'s domain eyes and library in place, [Chapter 23: *Narrow Domain /mcp Surfaces*](23-narrow-domain-mcp-surfaces.md#sec-narrow-domain-mcp) builds her domain hands: **Funishments**'s razor-thin `/mcp` server for interactive **Play** decks and factual household reward ledgers.
