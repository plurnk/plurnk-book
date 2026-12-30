-- Automatic Back-of-Book Technical Index Generator for Practicing Plurnk (Typst Print Edition)
-- Runs exclusively when targeting Typst so HTML and Kindle EPUB3 remain untouched.

local TERMS = {
  { term = "ACPv2 (Agent Client Protocol v2)", patterns = { "ACPv2", "/acp" } },
  { term = "Actors (acp://)", patterns = { "acp://", "workspace%.actors" } },
  { term = "actorSession.sendEvent", patterns = { "sendEvent" } },
  { term = "AGENTS.local.md", patterns = { "AGENTS%.local%.md" } },
  { term = "AGENTS.md", patterns = { "AGENTS%.md" } },
  { term = "Aside annotations", patterns = { "// aside", "\"aside\"" } },
  { term = "Authentication (OAuth 2.1 & OIDC)", patterns = { "OAuth 2%.1", "PLURNK_AUTH_ISSUER", "OpenID Connect" } },
  { term = "bare verb", patterns = { "`bare`", "plurnk%.bare" } },
  { term = "Capability scopes", patterns = { "files:read", "entries:write", "schedule:write", "PLURNK_CLIENT_SCOPES", "--scopes" } },
  { term = "Channels (#fragment)", patterns = { "#stdout", "#stderr", "#readable", "#patch" } },
  { term = "client.personas.profiles", patterns = { "personas%.profiles" } },
  { term = "client.schedule.watch", patterns = { "schedule%.watch" } },
  { term = "Compaction vs. curation", patterns = { "compaction", "Perpetual Context" } },
  { term = "Configuration cascade", patterns = { "PLURNK_SERVICE_CLIENT_CONFIG", "%.env%.defaults", "--env-file" } },
  { term = "Containers & CI/CD", patterns = { "plurnk/plurnk@v14", "Dockerfile", "Kubernetes" } },
  { term = "copy verb", patterns = { "`copy`", "plurnk%.copy" } },
  { term = "Curated log (log:///)", patterns = { "log:///" } },
  { term = "Daemon supervision (plurnk-service)", patterns = { "plurnk%-service", "plurnk daemon" } },
  { term = "Deep Skills", patterns = { "Deep Skill", "skill://scouts" } },
  { term = "done verb", patterns = { "`done`", "plurnk%.done" } },
  { term = "edit verb", patterns = { "`edit`", "plurnk%.edit" } },
  { term = "Effort routing", patterns = { "PLURNK_PROVIDERS_EFFORT", "--effort", "/effort" } },
  { term = "Elicitations (question tool)", patterns = { "onElicitation", "`question`", "projectQuestionElicitation" } },
  { term = "Entries (/entries & workspace:///)", patterns = { "workspace:///", "readEntry", "/entries" } },
  { term = "Environment subsystem (env)", patterns = { "/env", "plurnk env" } },
  { term = "ETag & HTTP 304 caching", patterns = { "If%-None%-Match", "ETag" } },
  { term = "Event turns (kind: \"event\")", patterns = { "kind: \"event\"", "#review" } },
  { term = "EXIF zero-scan figure metadata", patterns = { "EXIF", "image%-meta" } },
  { term = "exec:/// subprocess streams", patterns = { "exec:///", "SubprocessExecutor" } },
  { term = "Exit codes (plurnk CLI)", patterns = { "Exit `64`", "exit `64`", "tbl%-cli%-exit%-codes", "--max%-turns" } },
  { term = "fail verb", patterns = { "`fail`", "plurnk%.fail" } },
  { term = "File descriptors (fd 3 & fd 4)", patterns = { "fd 3", "fd 4" } },
  { term = "File membership (members)", patterns = { "plurnk members", "/members" } },
  { term = "file:/// scheme", patterns = { "file:///" } },
  { term = "find verb", patterns = { "`find`", "plurnk%.find", "/find" } },
  { term = "fork verb", patterns = { "`fork`", "plurnk%.fork", "/fork" } },
  { term = "Full-text search (FTS5 ~)", patterns = { "FTS5" } },
  { term = "Funishments showcase app", patterns = { "possumtech/funishments", "FunishmentsMcp" } },
  { term = "Git jailing & --no-git", patterns = { "PLURNK_SERVICE_GIT_ALLOWED", "--no%-git" } },
  { term = "Gutter hash anchors (@hash)", patterns = { "@k9m2p", "@hash" } },
  { term = "Hibernation & scale-to-zero", patterns = { "plurnk%.socket", "service/hibernating", "PLURNK_SERVICE_IDLE_EXIT_SEC" } },
  { term = "HTTP & SSE URI schemes", patterns = { "http%(s%)://", "application/jsonl" } },
  { term = "ID-JAG enterprise MCP auth", patterns = { "ID%-JAG", "oauth%-id%-jag" } },
  { term = "Inbound /mcp server", patterns = { "Inbound `/mcp`", "/mcp/<workspace>" } },
  { term = "Journaling & /rewind", patterns = { "/rewind", "ops://" } },
  { term = "JSONPath ($) dialect", patterns = { "JSONPath", "RFC 9535" } },
  { term = "kill verb", patterns = { "`kill`", "plurnk%.kill" } },
  { term = "Lazy agentic applications", patterns = { "passive: true", "hot path" } },
  { term = "Loops & /loops", patterns = { "/loops", "Open Message" } },
  { term = "Magic Markdown (Play decks)", patterns = { "Magic Markdown", "set_play_deck", "reopen_play_card" } },
  { term = "MCP (Model Context Protocol)", patterns = { "mcp%.json", "plurnkSkills", "SkillsExtension" } },
  { term = "Mimetype plugins (BaseHandler)", patterns = { "BaseHandler", "plurnk%-mimetypes%-extra" } },
  { term = "Model catalog (models.dev)", patterns = { "models%.dev", "plurnk models", "PLURNK_MODEL" } },
  { term = "move verb", patterns = { "`move`", "plurnk%.move" } },
  { term = "note verb", patterns = { "`note`", "plurnk%.note", "note://" } },
  { term = "Notifications Watch (/notifications)", patterns = { "/notifications", "Last%-Event%-ID", "onResync" } },
  { term = "Obligations (schedule:///)", patterns = { "schedule:///", "VALUE=DATE" } },
  { term = "OpenTelemetry (OTEL_*)", patterns = { "OTEL_TRACES_EXPORTER", "plurnk%-otel", "traceparent" } },
  { term = "Output Schema (--output-schema)", patterns = { "output%.schema%.json", "--output%-schema", "outputSchema" } },
  { term = "Passive Streams (stream.append)", patterns = { "stream%.append", "Passive Stream" } },
  { term = "Pattern dialects", patterns = { "tbl%-pattern%-dialects", "pattern%.md" } },
  { term = "Personas (PERSONA.md)", patterns = { "PERSONA%.md", "persona://", "PLURNK_PERSONA" } },
  { term = "PlurnkActorSession", patterns = { "PlurnkActorSession", "createActorSession" } },
  { term = "PlurnkAcpClient", patterns = { "PlurnkAcpClient" } },
  { term = "plurnkbot chat bridge", patterns = { "plurnkbot" } },
  { term = "plurnk-omarchy desktop integration", patterns = { "plurnk%-omarchy" } },
  { term = "Plurnk Plugins & Extensions", patterns = { "PLURNK_SERVICE_EXTENSIONS", "DaemonModule" } },
  { term = "Plurnk Term", patterns = { "Plurnk Term", "--term%-session" } },
  { term = "Plurnk Web (plurnk-web)", patterns = { "plurnk%-web", "PLURNK_WEB_ENABLED" } },
  { term = "Principals (model, client, _plurnk)", patterns = { "`_plurnk`" } },
  { term = "Problem Details (RFC 9457)", patterns = { "RFC 9457", "application/problem%+json" } },
  { term = "Proposals & /review", patterns = { "PLURNK_SERVICE_PROPOSALS", "/approve", "/review" } },
  { term = "read verb", patterns = { "`read`", "plurnk%.read", "/read" } },
  { term = "reasoning:// journal plane", patterns = { "reasoning://" } },
  { term = "Regular expression (/) dialect", patterns = { "ECMAScript regex", "Regular expression" } },
  { term = "RENO (Reflective Emission Normalization)", patterns = { "RENO", "Reflective Emission Normalization" } },
  { term = "Requiem forensics (--requiem)", patterns = { "--requiem", "plurnk share" } },
  { term = "Reward ledgers & rewards.md", patterns = { "rewards%.md", "issue_reward", "get_reward_ledger" } },
  { term = "SCIM 2.0 actor roster", patterns = { "SCIM 2%.0", "PLURNK_ACTORS_POLICY" } },
  { term = "Scoutmaster Gookie", patterns = { "Scoutmaster Gookie", "Troop Rainbow Bridge" } },
  { term = "Secret store (--secret)", patterns = { "--secret", "AES%-256%-GCM" } },
  { term = "send verb", patterns = { "`send`", "plurnk%.send" } },
  { term = "Sessions (session://)", patterns = { "session://", "visibility: \"actor\"", "visibility: actor" } },
  { term = "sh, js, & python3 executors", patterns = { "`python3`", "exec:sh" } },
  { term = "Skills (SKILL.md & skill://)", patterns = { "SKILL%.md", "skill://" } },
  { term = "SPEC.md contract file", patterns = { "SPEC%.md" } },
  { term = "SQLite WAL & CAS persistence", patterns = { "SQLite", "PLURNK_SERVICE_STATE_ROOT" } },
  { term = "SSRF & DNS-pinned egress guards", patterns = { "SSRF", "PUBLIC_ONLY" } },
  { term = "Symbol graph (&) dialect", patterns = { "Tree%-sitter", "Symbol graph" } },
  { term = "Tenancy triad (acp, session, actor)", patterns = { "PLURNK_AUTH_DELEGATES", "delegateActor" } },
  { term = "wait verb", patterns = { "`wait`", "plurnk%.wait" } },
  { term = "WebSockets (ws:// & wss://)", patterns = { "ws%(s%)://" } },
  { term = "work verb", patterns = { "`work`", "plurnk%.work" } },
  { term = "Workload Authorization Grants (WAG)", patterns = { "oauth%-wag%+jwt", "PLURNK_AUTH_WAG" } },
  { term = "Workspaces", patterns = { "PLURNK_SERVICE_PROJECT_ROOT_BASE", "plurnk workspace" } },
  { term = "XDG Base Directories", patterns = { "XDG_CONFIG_HOME", "XDG_STATE_HOME" } },
  { term = "XPath 1.0 (//) dialect", patterns = { "XPath" } },
}

local function matches_entry(text, entry)
  for _, pat in ipairs(entry.patterns) do
    if string.find(text, pat) then
      return true
    end
  end
  return false
end

local function escape_typst_str(s)
  return s:gsub("\\", "\\\\"):gsub("\"", "\\\"")
end

function Para(el)
  if not quarto.doc.is_format("typst") then
    return nil
  end
  local text = pandoc.utils.stringify(el)
  local markers = {}
  for _, entry in ipairs(TERMS) do
    if matches_entry(text, entry) then
      table.insert(markers, pandoc.RawInline("typst", '#plurnk-idx("' .. escape_typst_str(entry.term) .. '")'))
    end
  end
  if #markers == 0 then
    return nil
  end
  for _, m in ipairs(markers) do
    table.insert(el.content, m)
  end
  return el
end

function Header(el)
  if not quarto.doc.is_format("typst") then
    return nil
  end
  if el.level == 1 and (el.identifier == "sec-welcome" or pandoc.utils.stringify(el) == "Welcome") then
    return {}
  end
  return nil
end

function Div(el)
  if not quarto.doc.is_format("typst") then
    return nil
  end
  if el.identifier == "sec-welcome" then
    return {}
  end
  return nil
end

function Pandoc(doc)
  if not quarto.doc.is_format("typst") then
    return nil
  end
  table.insert(doc.blocks, pandoc.RawBlock("typst", "#plurnk-render-index()"))
  return doc
end
