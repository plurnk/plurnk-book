<a id="sec-plurnk-primitives"></a>

# Chapter 5: The Plurnk Primitives

<a id="sec-bulk-pattern-matching"></a>

## 5.1 Bulk Pattern Matching at Scale

Plurnk is relentlessly lazy about what it pushes into the model's context, and equally eager about what it ingests behind the scenes.
Every non-binary file in the workspace, every log receipt, and every virtual entry is indexed automatically as it enters the database: Plurnk runs Tree-sitter across code files to extract a structural symbol graph, feeds text through SQLite's full-text search (FTS5) engine, and parses structured documents as JSON and XML/HTML trees.

All of that indexing happens quietly in the background so the model's pattern operations work across the entire workspace at interactive speed.
Instead of shelling out to mismatched external utilities, the model can query and transform resources by glob, regular expression, JSONPath, XPath, symbol graph, or full-text search—delivering all six dialects through one consistent pattern slot ([Table 5.1](#tbl-pattern-dialects)).

| Sigil | Dialect | Example Pattern | What It Selects |
| :--- | :--- | :--- | :--- |
| *(none)* | Literal or glob | `*Tenderfoot*` | Literal substrings or matching lines/paths |
| `/` or `^` | Regular expression | `/Req\s+\d+[a-z]/` | ECMAScript regex matches |
| `~` | Full-text search | `~"patrol cooking"` | Indexed FTS5 token and phrase matches |
| `//` | XPath 1.0 | `//card[@kind='quiz']` | XML or HTML elements, attributes, and text |
| `$` | JSONPath (RFC 9535) | `$.badges[?(@.eagle)]` | Structured JSON values and filtered members |
| `&` | Symbol graph | `&<verifyDeck` | Symbol definitions (`&`), callers (`&<`), or callees (`&>`) |

<a id="tbl-pattern-dialects"></a>
*Table 5.1: The six pattern dialects unified across Plurnk operations*

Because every one of those notations is ubiquitous and baked deeply into model pretraining, even modest local models wield them comfortably at scale—fundamentally changing how a model explores and reshapes both its project tree and its own working memory.

<a id="sec-everything-is-a-uri"></a>

## 5.2 Everything Is a URI

To give those patterns universal reach, Plurnk enforces a strict, Plan 9-inspired URI addressing scheme across the entire operating environment.
While uniform addressing is clean software architecture in its own right, here it is what makes model-owned context curation practical: combined with bulk patterns, sophisticated filtering of the model's own attention collapses into a single short expression.

Every log receipt, project file, virtual scratch entry, MCP resource, background stream, and sibling session has a URI composed of a scheme, an optional authority, and a path.
Resources with multiple data planes expose named channel fragments as well—a running shell command, for instance, has one base stream address with separate addressable channels for standard output and standard error that the model can inspect, copy, or discard independently.

<a id="sec-plurnk-server"></a>

## 5.3 The Plurnk Server

Inside a turn, the model acts exclusively through MCP servers, and the one MCP server every session is guaranteed to have is `plurnk` itself.
When a session boots, Plurnk materializes a compact tool catalog for that built-in server (leaving full per-tool JSON Schemas one pull deeper on demand):

```markdown
# plurnk (mcp:///plurnk.md)
`note` `{"text": ""}` — Distill and persist conclusions, findings, and plans across turns.
`find` `{"path": ""}` — List matching paths, or match pattern locations inside a path.
`read` `{"path": ""}` — Read files, entries, streams, or only the lines a pattern selects.
`edit` `{"path": ""}` — Create an entry, or replace pattern matches or a line/@hash range.
`copy` `{"from": "", "to": ""}` — Copy files, entries, streams, or selected text regions.
`move` `{"from": "", "to": ""}` — Move files, entries, curatable log items, or text regions.
`kill` `{"path": ""}` — Delete an entry, stop a stream/session, or retire log:/// items.
`work` `{"text": ""}` — Delegate a task to a persistent child session ("session://<name>").
`fork` `{"text": ""}` — Branch a session with a copy of the donor's log and scratch storage.
`bare` `{"text": ""}` — Run a single stateless, toolless model call.
`wait` `{}` — Yield the turn until open streams, timers, or child sessions settle.
`send` `{"text": ""}` — Deliver a progress update or message another session or stream.
`done` `{"text": ""}` — Deliver the final response resolving an Open Message.
`fail` `{"text": ""}` — Resolve an Open Message as failed.
```

Coordination verbs like `work`, `fork`, `bare`, `wait`, `send`, `done`, and `fail` govern messaging and multi-session choreography ([Chapter 7: *The Plurnk Messaging Model*](07-the-plurnk-messaging-model.md#sec-plurnk-messaging)), while day-to-day discovery, editing, and memory curation revolve around seven core primitives:

- `note` — Record a distilled conclusion, finding, or plan in active context.
- `find` — Search paths or locate pattern matches across files, logs, and virtual storage.
- `read` — Pull full contents, line slices, or pattern-matched regions from any resource.
- `edit` — Create a resource or surgically transform existing content by range, anchor, or pattern.
- `copy` and `move` — Transfer files, stream slices, or log excerpts across addresses (such as archiving a raw receipt into shared extended storage).
- `kill` — Delete a resource, stop a running stream, or evict spent receipts from active memory.

Whenever the model uses `find` and `read` to inspect a modifiable text resource, each returned line is prefixed in the gutter with a short content hash alongside its line number.
That makes `edit` remarkably resilient: in addition to bulk pattern replacements across structured and plain-text files, the model can target those hash handles so references stay pinned to the intended lines even when several `edit` calls reshape the same document in a single turn:

```js
// Read gutter excerpt from merit-badges/camping.md:
//   @k9m2p 14: - Complete one overnight campout.
//   @r4t8v 15: - Pitch a tent you helped select.

plurnk.edit({
  path: "merit-badges/camping.md",
  range: "@k9m2p",
  text: "- Complete two overnight campouts under troop auspices."
})
plurnk.kill({ path: "log:///1/[2-5]/*/read" })
```

We walk through these primitives so you understand why a Plurnk session behaves the way it does—not because your application has to micromanage them.
If anything, the cardinal takeaway from this chapter should be how many headaches it removes from your plate.
Because Plurnk's virtual machine handles orientation, discovery, tool presentation, and context curation natively, your client or agentic application carries far less bespoke machinery of its own.
