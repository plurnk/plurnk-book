# Part IV: Plurnky Patterns

Full-stack production recipes built around Funishments and Scoutmaster Gookie: lazy agentic application topology, three-role tenancy with SCIM actors and confined PERSONA.md ceilings, zero-RAG Deep Skills with EXIF figure metadata, narrow domain /mcp surfaces, and calm obligation-driven UX.

## Chapters in This Part

| Chapter | File | Sections | Figures / Tables |
| :--- | :--- | :--- | :--- |
| [**Chapter 20: Anatomy of a Lazy Agentic Application**](20-lazy-agentic-applications.md#sec-lazy-agentic-applications) | `20-lazy-agentic-applications.md` | [§20.1 Keeping the LLM Off the Hot Path](20-lazy-agentic-applications.md#sec-llm-off-the-hot-path)<br>[§20.2 The Division of Authority: What to Keep and What to Delete](20-lazy-agentic-applications.md#sec-division-of-authority)<br>[§20.3 Bootstrapping and Graceful Standalone Fallbacks](20-lazy-agentic-applications.md#sec-wiring-two-process-stack) | 1 fig · 2 tbl · 1 listings |
| [**Chapter 21: Personas, Permissions, and Actors**](21-personas-permissions-and-actors.md#sec-personas-permissions-actors) | `21-personas-permissions-and-actors.md` | [§21.1 Permissions: Workspace Tenancy and Bilateral Authority](21-personas-permissions-and-actors.md#sec-mapping-product-tenancy)<br>[§21.2 Actors: OIDC Sign-In and Zero-Shadow Rosters](21-personas-permissions-and-actors.md#sec-zero-shadow-actor-rosters)<br>[§21.3 Personas: Addressing Inference Without Hardcoding Models](21-personas-permissions-and-actors.md#sec-structural-role-boundaries)<br>[§21.4 Zero-Duplication Media and Skill Assets via `/entries`](21-personas-permissions-and-actors.md#sec-zero-duplication-entries) | 1 fig · 1 tbl · 5 listings |
| [**Chapter 22: Deep Skills: Zero-RAG Domain Corpora**](22-deep-skills.md#sec-deep-skills) | `22-deep-skills.md` | [§22.1 Why Structured Domains Break Chunked Retrieval](22-deep-skills.md#sec-beyond-chunked-rag)<br>[§22.2 The Four-Tier Progressive Disclosure Spine](22-deep-skills.md#sec-deep-skill-spine)<br>[§22.3 Zero-Scan Visual Fluency with EXIF and `skill://` Pass-Through](22-deep-skills.md#sec-zero-scan-visual-fluency)<br>[§22.4 Mounting Deep Skills Alongside Domain MCP Skills](22-deep-skills.md#sec-composing-deep-skills) | 1 fig · 1 tbl · 6 listings |
| [**Chapter 23: Narrow Domain /mcp Surfaces**](23-narrow-domain-mcp-surfaces.md#sec-narrow-domain-mcp) | `23-narrow-domain-mcp-surfaces.md` | [§23.1 Drawing the Domain Boundary: Why Six Tools Beat Raw SQL](23-narrow-domain-mcp-surfaces.md#sec-drawing-domain-boundary)<br>[§23.2 Generative Study Artifacts: The Magic Markdown Play Engine](23-narrow-domain-mcp-surfaces.md#sec-magic-markdown-play)<br>[§23.3 Factual Ledgers Paired with Living Workspace Policy](23-narrow-domain-mcp-surfaces.md#sec-factual-ledgers-living-policy)<br>[§23.4 Self-Correcting Schemas, Causal Actors, and Loopback Auth](23-narrow-domain-mcp-surfaces.md#sec-self-correcting-mcp) | 1 fig · 1 tbl · 3 listings |
| [**Chapter 24: Calm Agentic UX and Social Channels**](24-obligation-ux-and-choreography.md#sec-choreography-and-social) | `24-obligation-ux-and-choreography.md` | [§24.1 Silence by Default: Obligation-Driven Wakeups](24-obligation-ux-and-choreography.md#sec-silence-by-default)<br>[§24.2 Progressive Live UI Over `/acp` and `/notifications`](24-obligation-ux-and-choreography.md#sec-progressive-live-ui)<br>[§24.3 Extending Outward: Social Rooms and Specialist Boundaries](24-obligation-ux-and-choreography.md#sec-social-rooms-and-specialists) | 1 fig · 1 tbl · 2 listings |

## Chapter Abstracts

### [Chapter 20: Anatomy of a Lazy Agentic Application](20-lazy-agentic-applications.md#sec-lazy-agentic-applications)

Parts I and II opened up Plurnk's virtual machine so you could see *why* its memory, pattern, and obligation mechanics work, and Part III toured every operational and programmable surface around that daemon. Now, as we step into **Part IV (*Plurnky Patterns*)** to build real software on top of Plurnk, all of that internal machinery disappears beneath the floorboards—which was the entire goal of building an agentic operating environment in the first place.

### [Chapter 21: Personas, Permissions, and Actors](21-personas-permissions-and-actors.md#sec-personas-permissions-actors)

As soon as an agentic application serves more than one human—parents and children in a household, instructors and students in a course, or managers and specialists on an operations desk—identity and permissions become the hardest part of the product. If every user shares one anonymous prompt pipe, one person's private coaching leaks into another person's screen, and anyone who talks the model into calling a mutation tool can approve their own assignments or delete someone else's work.

### [Chapter 22: Deep Skills: Zero-RAG Domain Corpora](22-deep-skills.md#sec-deep-skills)

Giving an application persona authoritative command over a large body of domain knowledge—an academic curriculum, an aviation maintenance manual, a clinical handbook, or an engineering standards library—usually sends teams straight down the retrieval-augmented generation (RAG) rabbit hole. Documents get sliced into arbitrary five-hundred-token windows, passed through an embedding API, loaded into a separate vector database, and stitched back together at query time by cosine similarity.

### [Chapter 23: Narrow Domain /mcp Surfaces](23-narrow-domain-mcp-surfaces.md#sec-narrow-domain-mcp)

Once an embedded persona has isolated participant threads ([Chapter 21: *Personas, Permissions, and Actors*](21-personas-permissions-and-actors.md#sec-personas-permissions-actors)) and an entire reference library mounted as a Deep Skill ([Chapter 22: *Deep Skills: Zero-RAG Domain Corpora*](22-deep-skills.md#sec-deep-skills)), she needs domain hands to create study experiences and record domain outcomes inside your application.

### [Chapter 24: Calm Agentic UX and Social Channels](24-obligation-ux-and-choreography.md#sec-choreography-and-social)

Nothing ruins an everyday application faster than an overeager AI assistant that chimes in on every button click, hovers over routine chores with unsolicited encouragement, or forces your backend into brittle cron-polling loops just to decide whether the model should say something. Good agentic software follows the same rule as good Unix tooling: **stay silent when deterministic work succeeds, and speak up only when judgment is genuinely called for**.
