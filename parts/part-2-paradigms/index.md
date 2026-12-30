# Part II: Plurnky Paradigms

Core virtual-machine model: the three principals (model, client, _plurnk), workspaces/sessions/loops/turns, the constant mcp wire envelope and RENO, URI schemes, seven resource/curation verbs, six bulk pattern dialects, host/workspace subsystems, and Open Messages.

## Chapters in This Part

| Chapter | File | Sections | Figures / Tables |
| :--- | :--- | :--- | :--- |
| [**Chapter 4: The Plurnk Environment**](04-the-plurnk-environment.md#sec-plurnk-environment) | `04-the-plurnk-environment.md` | [§4.1 Workspaces, Sessions, Loops, and Turns](04-the-plurnk-environment.md#sec-workspaces-sessions-loops)<br>[§4.2 Three Principals, One Machine](04-the-plurnk-environment.md#sec-three-principals)<br>[§4.3 Laziness and Forgiveness](04-the-plurnk-environment.md#sec-laziness-and-forgiveness) | 0 fig · 1 tbl · 1 listings |
| [**Chapter 5: The Plurnk Primitives**](05-the-plurnk-primitives.md#sec-plurnk-primitives) | `05-the-plurnk-primitives.md` | [§5.1 Bulk Pattern Matching at Scale](05-the-plurnk-primitives.md#sec-bulk-pattern-matching)<br>[§5.2 Everything Is a URI](05-the-plurnk-primitives.md#sec-everything-is-a-uri)<br>[§5.3 The Plurnk Server](05-the-plurnk-primitives.md#sec-plurnk-server) | 0 fig · 1 tbl · 2 listings |
| [**Chapter 6: The Plurnk Subsystems**](06-the-plurnk-subsystems.md#sec-plurnk-subsystems) | `06-the-plurnk-subsystems.md` | [§6.1 Host Runtimes and Streams](06-the-plurnk-subsystems.md#sec-host-runtimes)<br>[§6.2 Workspace Subsystems](06-the-plurnk-subsystems.md#sec-workspace-subsystems)<br>[§6.3 Proposals and Capability Scopes](06-the-plurnk-subsystems.md#sec-proposals-and-scopes) | 0 fig · 2 tbl · 2 listings |
| [**Chapter 7: The Plurnk Messaging Model**](07-the-plurnk-messaging-model.md#sec-plurnk-messaging) | `07-the-plurnk-messaging-model.md` | [§7.1 Open Messages and Turn Settlement](07-the-plurnk-messaging-model.md#sec-open-messages)<br>[§7.2 The Durable Session Graph](07-the-plurnk-messaging-model.md#sec-session-graph)<br>[§7.3 Projecting Outward to Open Wire Standards](07-the-plurnk-messaging-model.md#sec-wire-projection) | 1 fig · 1 tbl · 2 listings |

## Chapter Abstracts

### [Chapter 4: The Plurnk Environment](04-the-plurnk-environment.md#sec-plurnk-environment)

Every Plurnk session lives inside a workspace. A workspace usually wraps a project folder on disk (though folderless workspaces like a group chat or household room work the same way), and it also provides shared virtual extended storage across all sessions in that workspace.

### [Chapter 5: The Plurnk Primitives](05-the-plurnk-primitives.md#sec-plurnk-primitives)

Plurnk is relentlessly lazy about what it pushes into the model's context, and equally eager about what it ingests behind the scenes. Every non-binary file in the workspace, every log receipt, and every virtual entry is indexed automatically as it enters the database: Plurnk runs Tree-sitter across code files to extract a structural symbol graph, feeds text through SQLite's full-text search (FTS5) engine, and parses structured documents as JSON and XML/HTML trees.

### [Chapter 6: The Plurnk Subsystems](06-the-plurnk-subsystems.md#sec-plurnk-subsystems)

Earlier, we discussed how Plurnk delivers a model-optimized agentic operating environment instead of lazily falling back to the shell. That was a lie. I am a dishonest person with a toxic relationship with the truth. Plurnk absolutely can and will run shell commands—it simply does so on Plurnk's terms, exposing host execution as MCP tool operations that produce addressable streams the model handles with standard Plurnk patterns and paradigms.

### [Chapter 7: The Plurnk Messaging Model](07-the-plurnk-messaging-model.md#sec-plurnk-messaging)

Treating the end of a model's response as proof that a job is finished breaks down as soon as work spans multiple turns or actors. When a model stops calling tools and emits a paragraph of prose, text alone cannot tell you whether that prose is the final deliverable, a mid-flight status update, a clarifying question, or an early surrender after dropping half the prompt on the floor. Throw a second message into the middle of an active run—from an impatient human, a fired timer, or a peer session—and an implicit turn loop quickly loses track of who is still owed an answer.
