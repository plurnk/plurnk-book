import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_NAME = "plurnk-book";

const PART_META = [
  {
    slug: "part-1-principles",
    number: "I",
    title: "Plurnky Principles",
    summary:
      "Architectural philosophy: why stochastic intelligence needs an agentic operating environment, self-curated Perpetual Context over lossy transcript compaction, and defending the virtual machine while standardizing outer protocol boundaries.",
  },
  {
    slug: "part-2-paradigms",
    number: "II",
    title: "Plurnky Paradigms",
    summary:
      "Core virtual-machine model: the three principals (model, client, _plurnk), workspaces/sessions/loops/turns, the constant mcp wire envelope and RENO, URI schemes, seven resource/curation verbs, six bulk pattern dialects, host/workspace subsystems, and Open Messages.",
  },
  {
    slug: "part-3-practices",
    number: "III",
    title: "Plurnky Practices",
    summary:
      "Operational and programmable surfaces: systemd socket-activated installation, the two-stage nine-layer configuration cascade, Unix CLI fd 3/fd 4 pipelines, Plurnk Term, Plurnk Web & Desktop, AGENTS.md/SKILL.md/PERSONA.md, /acp application runtimes & plurnkbot, /notifications SSE & schedule:///, journaling/rewind/OTel, OAuth 2.1/WAG/ID-JAG hardening, MCP/web integrations, and daemon plugins.",
  },
  {
    slug: "part-4-patterns",
    number: "IV",
    title: "Plurnky Patterns",
    summary:
      "Full-stack production recipes built around Funishments and Scoutmaster Gookie: lazy agentic application topology, three-role tenancy with SCIM actors and confined PERSONA.md ceilings, zero-RAG Deep Skills with EXIF figure metadata, narrow domain /mcp surfaces, and calm obligation-driven UX.",
  },
];

const APPENDIX_LETTERS = ["A", "B", "C"];

function parseArgs(argv) {
  let outDir = path.join(ROOT, "_book", "skills", SKILL_NAME);
  let tarOut = path.join(ROOT, "_book", `${SKILL_NAME}-skill.tar.gz`);
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--out-dir" && argv[i + 1]) {
      outDir = path.resolve(ROOT, argv[i + 1]);
      i += 1;
    } else if (argv[i] === "--tar-out" && argv[i + 1]) {
      tarOut = argv[i + 1] === "none" ? null : path.resolve(ROOT, argv[i + 1]);
      i += 1;
    }
  }
  return { outDir, tarOut };
}

function luaPatternToRegex(luaPat) {
  let src = "";
  for (let i = 0; i < luaPat.length; i += 1) {
    const ch = luaPat[i];
    if (ch === "%" && i + 1 < luaPat.length) {
      const next = luaPat[i + 1];
      if (/[.^$*+?()[\]{}|\\/-]/.test(next)) {
        src += `\\${next}`;
      } else {
        src += next;
      }
      i += 1;
    } else if (/[.^$*+?()[\]{}|\\]/.test(ch)) {
      src += `\\${ch}`;
    } else {
      src += ch;
    }
  }
  return new RegExp(src);
}

function loadIndexTerms() {
  const luaSource = readFileSync(
    path.join(ROOT, "theme", "kdp-index.lua"),
    "utf8",
  );
  const terms = [];
  const rowRe =
    /\{\s*term\s*=\s*"((?:[^"\\]|\\.)*)"\s*,\s*patterns\s*=\s*\{([^}]*)\}\s*\}/g;
  for (const match of luaSource.matchAll(rowRe)) {
    const term = match[1].replaceAll('\\"', '"').replaceAll("\\\\", "\\");
    const patterns = [...match[2].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) =>
      luaPatternToRegex(
        m[1].replaceAll('\\"', '"').replaceAll("\\\\", "\\"),
      ),
    );
    terms.push({ term, patterns });
  }
  assert.ok(
    terms.length >= 50,
    `Expected >= 50 index terms from theme/kdp-index.lua, parsed ${terms.length}`,
  );
  return terms;
}

function discoverUnits() {
  const quartoYml = readFileSync(path.join(ROOT, "_quarto.yml"), "utf8");
  const qmds = [...quartoYml.matchAll(/^\s*-\s+([^\s#]+\.qmd)\s*$/gm)].map(
    (m) => m[1],
  );

  const units = [];
  let chapCounter = 0;
  let appCounter = 0;

  for (const srcRel of qmds) {
    if (
      srcRel === "index.qmd" ||
      srcRel === "appendices/d-colophon-and-author.qmd"
    ) {
      // Omit web landing / EPUB copyright frontispiece and print colophon from the technical Deep Skill.
      continue;
    }
    if (srcRel === "preface.qmd") {
      units.push({
        kind: "preface",
        srcRel,
        outRel: "preface.md",
        unitNumber: null,
        prefixLabel: "Preface",
        partSlug: null,
      });
    } else if (srcRel.startsWith("chapters/")) {
      chapCounter += 1;
      const segments = srcRel.split("/");
      const partSlug = segments[1];
      const baseMd = segments[2].replace(/\.qmd$/, ".md");
      units.push({
        kind: "chapter",
        srcRel,
        outRel: `parts/${partSlug}/${baseMd}`,
        unitNumber: String(chapCounter),
        prefixLabel: `Chapter ${chapCounter}`,
        partSlug,
      });
    } else if (srcRel.startsWith("appendices/")) {
      const letter = APPENDIX_LETTERS[appCounter];
      assert.ok(letter, `Unexpected appendix index for ${srcRel}`);
      appCounter += 1;
      const baseMd = path.basename(srcRel).replace(/\.qmd$/, ".md");
      units.push({
        kind: "appendix",
        srcRel,
        outRel: `appendices/${baseMd}`,
        unitNumber: letter,
        prefixLabel: `Appendix ${letter}`,
        partSlug: null,
      });
    }
  }

  assert.equal(chapCounter, 24, `Expected 24 chapters, found ${chapCounter}`);
  assert.equal(appCounter, 3, `Expected 3 technical appendices, found ${appCounter}`);
  return units;
}

function replaceOutsideInlineCode(line, replacer) {
  const result = [];
  let i = 0;
  while (i < line.length) {
    if (line[i] === "`") {
      let tickLen = 1;
      while (i + tickLen < line.length && line[i + tickLen] === "`") {
        tickLen += 1;
      }
      const ticks = "`".repeat(tickLen);
      const closeIdx = line.indexOf(ticks, i + tickLen);
      if (closeIdx !== -1) {
        result.push(line.slice(i, closeIdx + tickLen));
        i = closeIdx + tickLen;
        continue;
      }
    }
    let nextTick = line.indexOf("`", i);
    if (nextTick === -1) nextTick = line.length;
    result.push(replacer(line.slice(i, nextTick)));
    i = nextTick;
  }
  return result.join("");
}

function cleanInlineMath(segment) {
  return segment
    .replaceAll("$\\to$", "→")
    .replaceAll("$\\leftrightarrow$", "↔")
    .replace(/\$O\(\\text\{([^}]+)\}\)\$/g, "O($1)");
}

function parseFenceOpen(trimmed) {
  const match = /^(`{3,}|~{3,})(.*)$/.exec(trimmed);
  if (!match) return null;
  return {
    char: match[1][0],
    len: match[1].length,
    marker: match[1],
    info: match[2].trim(),
  };
}

function isFenceClose(trimmed, openFence) {
  const match = /^(`{3,}|~{3,})(.*)$/.exec(trimmed);
  if (!match) return false;
  return (
    match[1][0] === openFence.char &&
    match[1].length >= openFence.len &&
    match[2].trim() === ""
  );
}

function scanSymbols(units) {
  const symbols = new Map();

  for (const unit of units) {
    const raw = readFileSync(path.join(ROOT, unit.srcRel), "utf8");
    const lines = raw.split("\n");
    let openFence = null;
    let fenceLines = [];
    let h2Count = 0;
    let h3Count = 0;
    let tblCount = 0;
    let figCount = 0;
    let currentSecId = null;

    unit.sections = [];
    unit.tables = [];
    unit.figures = [];
    unit.listings = [];

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      const trimmed = line.trimStart();

      if (!openFence) {
        const fence = parseFenceOpen(trimmed);
        if (fence) {
          openFence = fence;
          fenceLines = [];
          continue;
        }
      } else {
        if (isFenceClose(trimmed, openFence)) {
          if (openFence.info === "{mermaid}") {
            figCount += 1;
            const figNumber = unit.unitNumber
              ? `${unit.unitNumber}.${figCount}`
              : `${figCount}`;
            let figId = null;
            let figCap = null;
            for (const fl of fenceLines) {
              const labelM = /^\s*%%\|\s*label:\s*(fig-[a-z0-9-]+)\s*$/.exec(
                fl,
              );
              if (labelM) figId = labelM[1];
              const capM = /^\s*%%\|\s*fig-cap:\s*"((?:[^"\\]|\\.)*)"\s*$/.exec(
                fl,
              );
              if (capM) figCap = capM[1].replaceAll('\\"', '"');
            }
            if (figId) {
              assert.ok(
                !symbols.has(figId),
                `${unit.srcRel}: duplicate figure id ${figId}`,
              );
              const entry = {
                kind: "fig",
                id: figId,
                number: figNumber,
                title: figCap ?? `Figure ${figNumber}`,
                outRel: unit.outRel,
              };
              symbols.set(figId, entry);
              unit.figures.push(entry);
            }
          } else {
            let lang = openFence.info;
            const quartoLangM = /^\{\.([a-zA-Z0-9_+-]+)(?:\s+[^}]*)?\}$/.exec(
              lang,
            );
            if (quartoLangM) lang = quartoLangM[1];
            else lang = lang.split(/\s+/)[0] ?? "";
            if (lang) {
              unit.listings.push({
                language: lang,
                lines: fenceLines.length,
                sectionId: currentSecId,
              });
            }
          }
          openFence = null;
          fenceLines = [];
        } else {
          fenceLines.push(line);
        }
        continue;
      }

      const headingM =
        /^(#{1,4})\s+(.+?)(?:\s+\{#(sec-[a-z0-9-]+)(?:\s+[^}]*)?\})?\s*$/.exec(
          line,
        );
      if (headingM) {
        const level = headingM[1].length;
        const cleanTitle = cleanInlineMath(headingM[2].trim());
        const secId = headingM[3] ?? null;

        let secNumber = null;
        if (level === 1) {
          unit.title = cleanTitle;
          unit.rootSecId = secId;
          secNumber = unit.unitNumber;
        } else if (level === 2) {
          h2Count += 1;
          h3Count = 0;
          secNumber = unit.unitNumber ? `${unit.unitNumber}.${h2Count}` : null;
        } else if (level === 3) {
          h3Count += 1;
          secNumber = unit.unitNumber
            ? `${unit.unitNumber}.${h2Count}.${h3Count}`
            : null;
        }

        if (secId) {
          assert.ok(
            !symbols.has(secId),
            `${unit.srcRel}: duplicate section id ${secId}`,
          );
          currentSecId = secId;
          const entry = {
            kind: "sec",
            id: secId,
            level,
            number: secNumber,
            unitPrefix: unit.prefixLabel,
            title: cleanTitle,
            outRel: unit.outRel,
          };
          symbols.set(secId, entry);
          unit.sections.push(entry);
        }
        continue;
      }

      const tblM = /^:\s+(.+?)\s+\{#(tbl-[a-z0-9-]+)(?:\s+[^}]*)?\}\s*$/.exec(
        line,
      );
      if (tblM) {
        tblCount += 1;
        const tblNumber = unit.unitNumber
          ? `${unit.unitNumber}.${tblCount}`
          : `${tblCount}`;
        const tblCap = cleanInlineMath(tblM[1].trim());
        const tblId = tblM[2];
        assert.ok(
          !symbols.has(tblId),
          `${unit.srcRel}: duplicate table id ${tblId}`,
        );
        const entry = {
          kind: "tbl",
          id: tblId,
          number: tblNumber,
          title: tblCap,
          outRel: unit.outRel,
        };
        symbols.set(tblId, entry);
        unit.tables.push(entry);
      }
    }
  }

  return symbols;
}

function formatSectionNumber(num) {
  return /^\d/.test(num) ? `§${num}` : `App. ${num}`;
}

function formatXrefLink(fromOutRel, target) {
  const relFile =
    fromOutRel === target.outRel
      ? ""
      : path.posix.relative(path.posix.dirname(fromOutRel), target.outRel);
  const href = `${relFile}#${target.id}`;

  if (target.kind === "tbl") {
    return `[Table ${target.number}](${href})`;
  }
  if (target.kind === "fig") {
    return `[Figure ${target.number}](${href})`;
  }
  if (target.level === 1) {
    return `[${target.unitPrefix}: *${target.title}*](${href})`;
  }
  if (target.number) {
    return `[${formatSectionNumber(target.number)} (*${target.title}*)](${href})`;
  }
  return `[*${target.title}*](${href})`;
}

function resolveLineProse(line, unit, symbols) {
  return replaceOutsideInlineCode(line, (segment) => {
    const mathCleaned = cleanInlineMath(segment);
    return mathCleaned.replace(
      /(^|[^a-zA-Z0-9_`])@((?:sec|tbl|fig)-[a-z0-9-]+)/g,
      (_full, prefix, refId) => {
        const target = symbols.get(refId);
        assert.ok(
          target,
          `${unit.srcRel}: unresolved cross-reference @${refId}`,
        );
        return `${prefix}${formatXrefLink(unit.outRel, target)}`;
      },
    );
  });
}

function transformUnit(unit, symbols, indexTerms, conceptHits) {
  const raw = readFileSync(path.join(ROOT, unit.srcRel), "utf8");
  const lines = raw.split("\n");
  const out = [];

  let openFence = null;
  let fenceLines = [];
  let callout = null;
  let h2Count = 0;
  let h3Count = 0;
  let tblCount = 0;
  let figCount = 0;
  let activeSection = unit.sections[0] ?? null;
  let activeSectionBuffer = [];

  const flushSectionConceptHits = () => {
    if (!activeSection || activeSectionBuffer.length === 0) return;
    const text = activeSectionBuffer.join("\n");
    const headingText = activeSection.title ?? "";
    for (const entry of indexTerms) {
      let score = 0;
      for (const re of entry.patterns) {
        if (re.test(headingText)) score += 10;
        const globalRe = new RegExp(re.source, "g");
        const hits = text.match(globalRe);
        if (hits) score += hits.length;
      }
      if (score > 0) {
        let bucket = conceptHits.get(entry.term);
        if (!bucket) {
          bucket = [];
          conceptHits.set(entry.term, bucket);
        }
        if (!bucket.some((item) => item.section.id === activeSection.id)) {
          bucket.push({ section: activeSection, score });
        }
      }
    }
    activeSectionBuffer = [];
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trimStart();

    if (!openFence) {
      const fence = parseFenceOpen(trimmed);
      if (fence) {
        openFence = fence;
        fenceLines = [];
        continue;
      }
    } else {
      if (isFenceClose(trimmed, openFence)) {
        if (openFence.info === "{mermaid}") {
          figCount += 1;
          const figNumber = unit.unitNumber
            ? `${unit.unitNumber}.${figCount}`
            : `${figCount}`;
          let figId = null;
          let figCap = null;
          const bodyLines = [];
          for (const fl of fenceLines) {
            const labelM = /^\s*%%\|\s*label:\s*(fig-[a-z0-9-]+)\s*$/.exec(fl);
            if (labelM) {
              figId = labelM[1];
              continue;
            }
            const capM = /^\s*%%\|\s*fig-cap:\s*"((?:[^"\\]|\\.)*)"\s*$/.exec(
              fl,
            );
            if (capM) {
              figCap = capM[1].replaceAll('\\"', '"');
              continue;
            }
            if (/^\s*%%\|\s*[a-z0-9-]+:/i.test(fl)) {
              continue;
            }
            bodyLines.push(fl);
          }
          const blockOut = [];
          if (figId) blockOut.push(`<a id="${figId}"></a>`, "");
          blockOut.push("```mermaid", ...bodyLines, "```");
          if (figCap) {
            const resolvedCap = resolveLineProse(figCap, unit, symbols);
            blockOut.push("", `*Figure ${figNumber}: ${resolvedCap}*`);
          }
          if (callout) {
            callout.lines.push(...blockOut);
          } else {
            out.push(...blockOut);
          }
          activeSectionBuffer.push(...bodyLines);
        } else {
          let lang = openFence.info;
          const quartoLangM = /^\{\.([a-zA-Z0-9_+-]+)(?:\s+[^}]*)?\}$/.exec(
            lang,
          );
          if (quartoLangM) lang = quartoLangM[1];
          const blockOut = [
            `${openFence.marker}${lang}`,
            ...fenceLines,
            openFence.marker,
          ];
          if (callout) {
            callout.lines.push(...blockOut);
          } else {
            out.push(...blockOut);
          }
          activeSectionBuffer.push(...fenceLines);
        }
        openFence = null;
        fenceLines = [];
      } else {
        fenceLines.push(line);
      }
      continue;
    }

    // Callout div handling: ::: {.callout-kind title="..."} ... :::
    const calloutOpenM =
      /^:{3,}\s*\{\.callout-(note|tip|important|warning|caution)(?:\s+title="((?:[^"\\]|\\.)*)")?\s*\}\s*$/.exec(
        trimmed,
      );
    if (!callout && calloutOpenM) {
      callout = {
        kind: calloutOpenM[1].toUpperCase(),
        title: calloutOpenM[2]
          ? resolveLineProse(
              calloutOpenM[2].replaceAll('\\"', '"'),
              unit,
              symbols,
            )
          : null,
        lines: [],
      };
      continue;
    }
    if (callout && /^:{3,}\s*$/.exec(trimmed)) {
      out.push(`> [!${callout.kind}]`);
      if (callout.title) {
        out.push(`> **${callout.title}**`, ">");
      }
      let startIdx = 0;
      let endIdx = callout.lines.length;
      while (startIdx < endIdx && callout.lines[startIdx].trim() === "") {
        startIdx += 1;
      }
      while (endIdx > startIdx && callout.lines[endIdx - 1].trim() === "") {
        endIdx -= 1;
      }
      for (const cl of callout.lines.slice(startIdx, endIdx)) {
        out.push(cl === "" ? ">" : `> ${cl}`);
      }
      activeSectionBuffer.push(...callout.lines);
      callout = null;
      continue;
    }

    // Heading handling
    const headingM =
      /^(#{1,4})\s+(.+?)(?:\s+\{#(sec-[a-z0-9-]+)(?:\s+[^}]*)?\})?\s*$/.exec(
        line,
      );
    if (headingM && !callout) {
      const level = headingM[1].length;
      const hashes = headingM[1];
      const cleanTitle = resolveLineProse(headingM[2].trim(), unit, symbols);
      const secId = headingM[3] ?? null;

      let displayTitle = cleanTitle;
      if (level === 1) {
        displayTitle =
          unit.kind === "preface"
            ? cleanTitle
            : `${unit.prefixLabel}: ${cleanTitle}`;
      } else if (level === 2) {
        h2Count += 1;
        h3Count = 0;
        if (unit.unitNumber) {
          displayTitle = `${unit.unitNumber}.${h2Count} ${cleanTitle}`;
        }
      } else if (level === 3) {
        h3Count += 1;
        if (unit.unitNumber) {
          displayTitle = `${unit.unitNumber}.${h2Count}.${h3Count} ${cleanTitle}`;
        }
      }

      if (secId) {
        flushSectionConceptHits();
        activeSection = symbols.get(secId) ?? activeSection;
        out.push(`<a id="${secId}"></a>`, "");
      }
      out.push(`${hashes} ${displayTitle}`);
      activeSectionBuffer.push(displayTitle);
      continue;
    }

    // Table caption handling: `: Caption {#tbl-id ...}`
    const tblM = /^:\s+(.+?)\s+\{#(tbl-[a-z0-9-]+)(?:\s+[^}]*)?\}\s*$/.exec(
      line,
    );
    if (tblM) {
      tblCount += 1;
      const tblNumber = unit.unitNumber
        ? `${unit.unitNumber}.${tblCount}`
        : `${tblCount}`;
      const resolvedCap = resolveLineProse(tblM[1].trim(), unit, symbols);
      const tblId = tblM[2];
      const tblLines = [
        `<a id="${tblId}"></a>`,
        `*Table ${tblNumber}: ${resolvedCap}*`,
      ];
      if (callout) {
        callout.lines.push(...tblLines);
      } else {
        out.push(...tblLines);
      }
      activeSectionBuffer.push(resolvedCap);
      continue;
    }

    const resolved = resolveLineProse(line, unit, symbols);
    if (callout) {
      callout.lines.push(resolved);
    } else {
      out.push(resolved);
    }
    activeSectionBuffer.push(resolved);
  }

  assert.equal(openFence, null, `${unit.srcRel}: unclosed code fence`);
  assert.equal(callout, null, `${unit.srcRel}: unclosed callout div`);
  flushSectionConceptHits();

  // Extract the complete opening prose paragraph of the chapter for catalog/index abstracts
  const paraLines = [];
  let startedProse = false;
  for (const l of out) {
    const t = l.trim();
    if (t === "") {
      if (startedProse) break;
      continue;
    }
    if (
      t.startsWith("#") ||
      t.startsWith("<a ") ||
      t.startsWith(">") ||
      t.startsWith("|") ||
      t.startsWith("```") ||
      t.startsWith("*Table ") ||
      t.startsWith("*Figure ") ||
      t.startsWith("- ") ||
      /^\d+\.\s/.test(t)
    ) {
      if (startedProse) break;
      continue;
    }
    startedProse = true;
    paraLines.push(t);
  }
  unit.abstract = paraLines.join(" ").replace(/:\s*$/, ".");

  return `${out.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
}

function buildPartIndex(part, partUnits) {
  const lines = [
    `# Part ${part.number}: ${part.title}`,
    "",
    part.summary,
    "",
    "## Chapters in This Part",
    "",
    "| Chapter | File | Sections | Figures / Tables |",
    "| :--- | :--- | :--- | :--- |",
  ];

  for (const unit of partUnits) {
    const baseFile = path.posix.basename(unit.outRel);
    const subSecs = unit.sections
      .filter((s) => s.level === 2)
      .map((s) => `[${formatSectionNumber(s.number)} ${s.title}](${baseFile}#${s.id})`)
      .join("<br>");
    const mediaSummary = `${unit.figures.length} fig · ${unit.tables.length} tbl · ${unit.listings.length} listings`;
    lines.push(
      `| [**${unit.prefixLabel}: ${unit.title}**](${baseFile}#${unit.rootSecId}) | \`${baseFile}\` | ${subSecs || "—"} | ${mediaSummary} |`,
    );
  }

  lines.push("", "## Chapter Abstracts", "");
  for (const unit of partUnits) {
    const baseFile = path.posix.basename(unit.outRel);
    const rebasedAbstract = (unit.abstract || "Reference chapter.").replace(
      /\]\(#([a-z0-9-]+)\)/g,
      `](${baseFile}#$1)`,
    );
    lines.push(
      `### [${unit.prefixLabel}: ${unit.title}](${baseFile}#${unit.rootSecId})`,
      "",
      rebasedAbstract,
      "",
    );
  }

  return `${lines.join("\n").trim()}\n`;
}

function buildAppendicesIndex(appendixUnits) {
  const lines = [
    "# Reference Appendices",
    "",
    "Fast-lookup reference tables and canonical terminology for Plurnk's virtual machine, CLI, interactive sigils, nine-layer `.env` configuration cascade, and domain vocabulary.",
    "",
    "> [!NOTE]",
    "> **Precedence with `skill://plurnk/`**",
    "> When running inside Plurnk, prefer `skill://plurnk/configuration/.env.defaults` and `skill://plurnk/packages/**/SPEC.md` for version-exact flags and `.d.ts` signatures of the running daemon if they have evolved beyond Edition 1.",
    "",
    "| Appendix | File | Sections |",
    "| :--- | :--- | :--- |",
  ];

  for (const unit of appendixUnits) {
    const baseFile = path.posix.basename(unit.outRel);
    const subSecs = unit.sections
      .filter((s) => s.level === 2)
      .map((s) => `[${formatSectionNumber(s.number)} ${s.title}](${baseFile}#${s.id})`)
      .join("<br>");
    lines.push(
      `| [**${unit.prefixLabel}: ${unit.title}**](${baseFile}#${unit.rootSecId}) | \`${baseFile}\` | ${subSecs || "—"} |`,
    );
  }

  return `${lines.join("\n").trim()}\n`;
}

function buildTaxonomy(units, concepts) {
  const lines = [
    "# Practicing Plurnk — Domain Taxonomy & Architectural Map",
    "",
    "Complete structural breakdown of ***Practicing Plurnk: Building Agentic Solutions with Plurnk*** by Matt Parrott.",
    "",
    "```mermaid",
    "flowchart LR",
    '  P1["Part I: Plurnky Principles\\n(Ch. 1–3 · Philosophy & VM)"] --> P2["Part II: Plurnky Paradigms\\n(Ch. 4–7 · Environment, URIs, Messaging)"]',
    '  P2 --> P3["Part III: Plurnky Practices\\n(Ch. 8–19 · Ops, CLI/Term/Web, Runtime, Security)"]',
    '  P3 --> P4["Part IV: Plurnky Patterns\\n(Ch. 20–24 · Funishments Full-Stack Architecture)"]',
    '  P3 --> APP["Appendices A–C\\n(ISA/CLI, .env Cascade, Glossary)"]',
    "```",
    "",
    "## Task-Oriented Reading Pathways",
    "",
    "| Engineering Goal | Primary Chapters to Read |",
    "| :--- | :--- |",
    "| **Understand Perpetual Context, RENO, and Plurnk's VM primitives** | [Ch. 2](parts/part-1-principles/02-perpetual-stew.md), [Ch. 4](parts/part-2-paradigms/04-the-plurnk-environment.md), [Ch. 5](parts/part-2-paradigms/05-the-plurnk-primitives.md), [Ch. 7](parts/part-2-paradigms/07-the-plurnk-messaging-model.md) |",
    "| **Install, supervise (`systemd` socket hibernation), and configure `.env` cascades** | [Ch. 8](parts/part-3-practices/08-installing-plurnk.md), [Ch. 9](parts/part-3-practices/09-configuring-plurnk.md), [Appendix B](appendices/b-configuration-catalog.md) |",
    "| **Automate Unix pipelines (`fd 3`/`fd 4`), CI jobs, and interactive Term/Web workflows** | [Ch. 10](parts/part-3-practices/10-command-line-plurnk.md), [Ch. 11](parts/part-3-practices/11-terminal-plurnk.md), [Ch. 12](parts/part-3-practices/12-web-and-desktop-plurnk.md) |",
    "| **Author `AGENTS.md`, portable `SKILL.md` playbooks, Deep Skills, and confined `PERSONA.md`** | [Ch. 13](parts/part-3-practices/13-skills-personas-and-policy.md), [Ch. 21](parts/part-4-patterns/21-personas-permissions-and-actors.md), [Ch. 22](parts/part-4-patterns/22-deep-skills.md) |",
    "| **Embed Plurnk as a lazy application runtime (`/acp`, `/notifications` SSE, `schedule:///`, `/mcp`)** | [Ch. 14](parts/part-3-practices/14-runtime-plurnk.md), [Ch. 15](parts/part-3-practices/15-plurnk-notifications.md), [Ch. 20](parts/part-4-patterns/20-lazy-agentic-applications.md), [Ch. 23](parts/part-4-patterns/23-narrow-domain-mcp-surfaces.md), [Ch. 24](parts/part-4-patterns/24-obligation-ux-and-choreography.md) |",
    "| **Audit, rewind, export `--requiem` forensics, and wire OpenTelemetry** | [Ch. 16](parts/part-3-practices/16-journaling-rollback-and-telemetry.md) |",
    "| **Harden production deployments (OAuth 2.1, WAG, ID-JAG, SCIM actors, capability ceilings)** | [Ch. 17](parts/part-3-practices/17-auth-security-and-hardening.md), [Ch. 21](parts/part-4-patterns/21-personas-permissions-and-actors.md) |",
    "| **Extend Plurnk via `MCP`, web/SSE URIs, `plurnkbot`, or daemon plugins (`mimetype`, `exec`, `scheme`, `provider`, `module`)** | [Ch. 18](parts/part-3-practices/18-plurnk-integrations.md), [Ch. 19](parts/part-3-practices/19-plurnk-plugins.md), [Ch. 24](parts/part-4-patterns/24-obligation-ux-and-choreography.md) |",
    "",
    "## Complete Table of Contents",
    "",
  ];

  const preface = units.find((u) => u.kind === "preface");
  if (preface) {
    lines.push(`- [**Preface**](${preface.outRel}#${preface.rootSecId})`);
  }
  for (const part of PART_META) {
    lines.push(
      `- [**Part ${part.number}: ${part.title}**](parts/${part.slug}/index.md)`,
    );
    for (const u of units.filter((x) => x.partSlug === part.slug)) {
      lines.push(
        `  - [**${u.prefixLabel}: ${u.title}**](${u.outRel}#${u.rootSecId})`,
      );
    }
  }
  lines.push("- [**Reference Appendices**](appendices/index.md)");
  for (const u of units.filter((x) => x.kind === "appendix")) {
    lines.push(
      `  - [**${u.prefixLabel}: ${u.title}**](${u.outRel}#${u.rootSecId})`,
    );
  }

  lines.push(
    "",
    "## Canonical Concept Index",
    "",
    `All ${concepts.length} indexed technical concepts (also queryable via JSONPath in [\`catalog.json\`](catalog.json)):`,
    "",
  );
  for (const c of concepts) {
    const links = c.sections
      .slice(0, 6)
      .map((s) => `[${s.ref}](${s.path})`)
      .join(", ");
    const extra =
      c.sections.length > 6 ? ` *(+${c.sections.length - 6} more)*` : "";
    lines.push(`- **${c.term}**: ${links}${extra}`);
  }

  return `${lines.join("\n").trim()}\n`;
}

function buildSkillMd() {
  return `---
name: plurnk-book
description: Practitioner handbook and architectural patterns from Practicing Plurnk (designing lazy multi-actor applications, confined PERSONA.md, zero-RAG Deep Skills, narrow /mcp surfaces, obligation UX, Unix CLI pipelines, systemd/WAG security hardening, and daemon extensions).
---

# Practicing Plurnk Deep Skill (\`skill://plurnk-book/\`)

This Deep Skill packages the complete manuscript of ***Practicing Plurnk: Building Agentic Solutions with Plurnk*** by Matt Parrott—24 chapters across 4 parts plus 3 technical appendices—as a progressive-disclosure architectural reference and tutorial corpus.

## Division of Labor with \`skill://plurnk/\`

1. **Use \`skill://plurnk-book/\` (this skill)** for **architecture, idioms, end-to-end recipes, and failure modes to avoid**: structuring lazy agentic web/mobile/bot applications on \`/acp\`, multi-actor SCIM tenancy, confined \`PERSONA.md\` capability ceilings, zero-RAG Deep Skills with EXIF figure metadata, narrow domain \`/mcp\` tools, calm \`schedule:///\` obligation UX, Unix \`fd 3\`/\`fd 4\` shell pipelines, \`systemd\` socket hibernation, OAuth 2.1 / WAG / ID-JAG enterprise security, and *Funishments* reference patterns.
2. **Defer to \`skill://plurnk/\` for version-exact runtime contracts**: whenever running inside a Plurnk daemon, \`skill://plurnk/\` reflects the *exact* installed binary's \`.env.defaults\`, \`packages/*/SPEC.md\`, and \`dist/**/*.d.ts\` declarations. If a flag name, default, or TypeScript signature in the live \`skill://plurnk/\` tree has evolved past Edition 1 of this book, **\`skill://plurnk/\` wins**.
3. **Progressive Disclosure**: Do not read all 24 chapters into context at once. Orient via [\`catalog.json\`](catalog.json), [\`taxonomy.md\`](taxonomy.md), or a Part index (\`parts/<part>/index.md\`), then read only the specific chapter or \`#sec-*\` section you need.

---

## Four-Tier Archive Spine

| Tier | Path (relative to \`skill://plurnk-book/\`) | Role |
| :--- | :--- | :--- |
| **1. Playbook** | [\`SKILL.md\`](SKILL.md) | Routing boundaries, \`skill://plurnk/\` precedence rule, and query recipes |
| **2. Catalog & Taxonomy** | [\`catalog.json\`](catalog.json), [\`taxonomy.md\`](taxonomy.md) | JSONPath-queryable manifest of all 4 Parts, 24 Chapters, 3 Appendices, \`#sec-*\` anchors, code listings, and Concept Index |
| **3. Part & Appendix Indexes** | [\`parts/part-1-principles/index.md\`](parts/part-1-principles/index.md), [\`parts/part-2-paradigms/index.md\`](parts/part-2-paradigms/index.md), [\`parts/part-3-practices/index.md\`](parts/part-3-practices/index.md), [\`parts/part-4-patterns/index.md\`](parts/part-4-patterns/index.md), [\`appendices/index.md\`](appendices/index.md) | Chapter summaries, section anchor maps, and figure/table inventories per division |
| **4. Chapters & Appendices** | [\`preface.md\`](preface.md), \`parts/<part>/<nn-slug>.md\`, \`appendices/<a-c-slug>.md\` | Complete GFM prose, resolved cross-reference links, Mermaid architecture diagrams, tables, and MIT-licensed code listings |

---

## Fast Query Recipes in Plurnk

### 1. Look Up Any Plurnk Concept via JSONPath (\`catalog.json\`)
- Find exact chapters and \`#sec-*\` anchors teaching Workload Authorization Grants, Deep Skills, or Notifications:
  - \`find\` → \`uri: "skill://plurnk-book/catalog.json"\`, \`pattern: "$.concepts[?(@.term =~ /(?i)WAG|Deep Skills|Notifications/)]"\`
- List all Part IV (*Funishments* full-stack pattern) chapters and their abstracts:
  - \`find\` → \`uri: "skill://plurnk-book/catalog.json"\`, \`pattern: "$.chapters[?(@.part=='part-4-patterns')]"\`

### 2. Full-Text Search Across Chapters (\`~\` FTS5)
- Search across Part III operational practices or Part IV application patterns:
  - \`find\` → \`uri: "skill://plurnk-book/parts/**"\`, \`pattern: "~PlurnkActorSession delegateActor"\`

### 3. Browse by Task Pathway
- Read [\`taxonomy.md\`](taxonomy.md) for task-oriented reading pathways and the complete Concept Index, or jump directly to a Part index such as [\`parts/part-4-patterns/index.md\`](parts/part-4-patterns/index.md).

---

## Licensing

Dual-licensed ([\`LICENSE\`](LICENSE)): prose and diagrams are **CC BY-NC-ND 4.0** ([\`LICENSE-PROSE\`](LICENSE-PROSE), freely readable and mountable as an Agent Skill; commercial print/eBook redistribution reserved); all code listings and configuration templates are **MIT** ([\`LICENSE-CODE\`](LICENSE-CODE), unrestricted commercial and open-source reuse).
`;
}

function buildLlmsTxt(units) {
  const baseUrl = "https://plurnk.github.io/plurnk-book";
  const skillBase = `${baseUrl}/skills/${SKILL_NAME}`;
  const lines = [
    "# Practicing Plurnk: Building Agentic Solutions with Plurnk",
    "",
    "> Complete practitioner's guide to Plurnk—an open-source agentic operating environment and virtual machine built around one Plan 9-inspired URI namespace, six bulk pattern dialects, and model-owned Perpetual Context.",
    "",
    "This site publishes both a human web edition and a compiled four-tier Agent Skill (`skill://plurnk-book/`). Agents and documentation indexers should prefer the clean GFM Markdown links below over scraping HTML chapter pages, or mount the skill directly (`plurnk skills add plurnk-book https://github.com/plurnk/plurnk-book.git --ref skill`).",
    "",
    "## Skill Manifest & Indexes",
    "",
    `- [SKILL.md](${skillBase}/SKILL.md): Routing playbook, precedence rules with \`skill://plurnk/\`, and query recipes.`,
    `- [taxonomy.md](${skillBase}/taxonomy.md): Task-oriented reading pathways, table of contents, and 97-term Concept Index.`,
    `- [catalog.json](${skillBase}/catalog.json): Machine-readable JSON manifest of all parts, chapters, \`#sec-*\` anchors, and ranked concepts.`,
    `- [plurnk-book-skill.tar.gz](${baseUrl}/plurnk-book-skill.tar.gz): Standalone gzipped Agent Skill archive for \`~/.agents/skills/\`.`,
    "",
  ];

  const preface = units.find((u) => u.kind === "preface");
  if (preface) {
    lines.push(
      "## Front Matter",
      "",
      `- [Preface](${skillBase}/${preface.outRel}): Orientation, conventions, running Funishments example, and licensing.`,
      "",
    );
  }

  for (const part of PART_META) {
    lines.push(
      `## Part ${part.number}: ${part.title}`,
      "",
      `- [Part ${part.number} Overview](${skillBase}/parts/${part.slug}/index.md): ${part.summary}`,
    );
    for (const u of units.filter((x) => x.partSlug === part.slug)) {
      const firstSentence =
        (u.abstract || "").split(/(?<=[.!?])\s+/)[0] || u.title;
      lines.push(
        `- [${u.prefixLabel}: ${u.title}](${skillBase}/${u.outRel}): ${firstSentence}`,
      );
    }
    lines.push("");
  }

  lines.push(
    "## Appendices",
    "",
    `- [Appendices Index](${skillBase}/appendices/index.md): Fast-lookup reference tables and canonical Plurnk terminology.`,
  );
  for (const u of units.filter((x) => x.kind === "appendix")) {
    const firstSentence =
      (u.abstract || "").split(/(?<=[.!?])\s+/)[0] || u.title;
    lines.push(
      `- [${u.prefixLabel}: ${u.title}](${skillBase}/${u.outRel}): ${firstSentence}`,
    );
  }

  return `${lines.join("\n").trim()}\n`;
}

export function buildPlurnkBookSkill(options = {}) {
  const {
    outDir = path.join(ROOT, "_book", "skills", SKILL_NAME),
    tarOut = path.join(ROOT, "_book", `${SKILL_NAME}-skill.tar.gz`),
    llmsTxtOut = tarOut
      ? path.join(path.dirname(tarOut), "llms.txt")
      : null,
  } = options;

  assert.equal(
    path.basename(outDir),
    SKILL_NAME,
    `Skill output directory basename must match '${SKILL_NAME}', got '${path.basename(outDir)}'`,
  );

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  const indexTerms = loadIndexTerms();
  const units = discoverUnits();
  const symbols = scanSymbols(units);
  const conceptHits = new Map();

  for (const unit of units) {
    const markdown = transformUnit(unit, symbols, indexTerms, conceptHits);
    const dest = path.join(outDir, unit.outRel);
    mkdirSync(path.dirname(dest), { recursive: true });
    writeFileSync(dest, markdown, "utf8");
  }

  for (const part of PART_META) {
    const partUnits = units.filter((u) => u.partSlug === part.slug);
    const idxDest = path.join(outDir, "parts", part.slug, "index.md");
    mkdirSync(path.dirname(idxDest), { recursive: true });
    writeFileSync(idxDest, buildPartIndex(part, partUnits), "utf8");
  }

  const appendixUnits = units.filter((u) => u.kind === "appendix");
  writeFileSync(
    path.join(outDir, "appendices", "index.md"),
    buildAppendicesIndex(appendixUnits),
    "utf8",
  );

  const concepts = [...conceptHits.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([term, ranked]) => ({
      term,
      sections: [...ranked]
        .sort((a, b) => b.score - a.score)
        .slice(0, 8)
        .map(({ section: s }) => ({
          ref: s.number ? formatSectionNumber(s.number) : s.unitPrefix,
          title: s.title,
          path: `${s.outRel}#${s.id}`,
        })),
    }));

  const catalog = {
    skill: SKILL_NAME,
    title: "Practicing Plurnk: Building Agentic Solutions with Plurnk",
    author: "Matt Parrott",
    edition: 1,
    license: {
      prose: "CC-BY-NC-ND-4.0",
      code: "MIT",
    },
    counts: {
      parts: PART_META.length,
      chapters: units.filter((u) => u.kind === "chapter").length,
      appendices: appendixUnits.length,
      sections: [...symbols.values()].filter((s) => s.kind === "sec").length,
      figures: [...symbols.values()].filter((s) => s.kind === "fig").length,
      tables: [...symbols.values()].filter((s) => s.kind === "tbl").length,
      codeListings: units.reduce((sum, u) => sum + u.listings.length, 0),
      indexedConcepts: concepts.length,
    },
    parts: PART_META.map((p) => ({
      slug: p.slug,
      number: p.number,
      title: p.title,
      summary: p.summary,
      indexPath: `parts/${p.slug}/index.md`,
    })),
    preface: (() => {
      const p = units.find((u) => u.kind === "preface");
      return {
        title: p.title,
        path: p.outRel,
        rootAnchor: p.rootSecId,
        sections: p.sections.map((s) => ({
          id: s.id,
          level: s.level,
          title: s.title,
          anchorPath: `${p.outRel}#${s.id}`,
        })),
      };
    })(),
    chapters: units
      .filter((u) => u.kind === "chapter")
      .map((u) => ({
        number: Number(u.unitNumber),
        part: u.partSlug,
        title: u.title,
        path: u.outRel,
        uri: `skill://${SKILL_NAME}/${u.outRel}`,
        rootAnchor: u.rootSecId,
        abstract: u.abstract,
        figureCount: u.figures.length,
        tableCount: u.tables.length,
        listingCount: u.listings.length,
        listingLanguages: [...new Set(u.listings.map((l) => l.language))],
        sections: u.sections.map((s) => ({
          id: s.id,
          number: s.number,
          level: s.level,
          title: s.title,
          anchorPath: `${u.outRel}#${s.id}`,
        })),
      })),
    appendices: appendixUnits.map((u) => ({
      letter: u.unitNumber,
      title: u.title,
      path: u.outRel,
      uri: `skill://${SKILL_NAME}/${u.outRel}`,
      rootAnchor: u.rootSecId,
      abstract: u.abstract,
      tableCount: u.tables.length,
      sections: u.sections.map((s) => ({
        id: s.id,
        number: s.number,
        level: s.level,
        title: s.title,
        anchorPath: `${u.outRel}#${s.id}`,
      })),
    })),
    concepts,
  };

  writeFileSync(
    path.join(outDir, "catalog.json"),
    `${JSON.stringify(catalog, null, 2)}\n`,
    "utf8",
  );
  writeFileSync(
    path.join(outDir, "taxonomy.md"),
    buildTaxonomy(units, concepts),
    "utf8",
  );
  writeFileSync(path.join(outDir, "SKILL.md"), buildSkillMd(), "utf8");

  for (const lic of ["LICENSE", "LICENSE-PROSE", "LICENSE-CODE"]) {
    copyFileSync(path.join(ROOT, lic), path.join(outDir, lic));
  }

  if (llmsTxtOut) {
    mkdirSync(path.dirname(llmsTxtOut), { recursive: true });
    writeFileSync(llmsTxtOut, buildLlmsTxt(units), "utf8");
  }

  if (tarOut) {
    mkdirSync(path.dirname(tarOut), { recursive: true });
    rmSync(tarOut, { force: true });
    execFileSync(
      "tar",
      [
        "--sort=name",
        "--mtime=UTC 2027-01-01",
        "--owner=0",
        "--group=0",
        "--numeric-owner",
        "-czf",
        tarOut,
        "-C",
        path.dirname(outDir),
        SKILL_NAME,
      ],
      { cwd: ROOT },
    );
    assert.ok(
      existsSync(tarOut) && statSync(tarOut).size > 0,
      `Failed to create skill tarball at ${tarOut}`,
    );
  }

  return { outDir, tarOut, counts: catalog.counts };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { outDir, tarOut } = parseArgs(process.argv.slice(2));
  const res = buildPlurnkBookSkill({ outDir, tarOut });
  console.log(
    `Built Deep Skill '${SKILL_NAME}' -> ${ path.relative(ROOT, res.outDir) } (${res.counts.chapters} chapters, ${res.counts.appendices} appendices, ${res.counts.sections} sections, ${res.counts.indexedConcepts} indexed concepts)${res.tarOut ? ` + ${path.relative(ROOT, res.tarOut)}` : ""}`,
  );
}
