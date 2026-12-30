import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const REQUIRED_FILES = [
  "SPEC.md",
  "README.md",
  "CHANGELOG.md",
  "AGENTS.md",
  "LICENSE",
  "LICENSE-PROSE",
  "LICENSE-CODE",
  "_brand.yml",
  "_quarto.yml",
  "package.json",
  "theme/plurnk-light.scss",
  "theme/plurnk-dark.scss",
  "theme/plurnk-print.typ",
  "theme/plurnk-body.typ",
  "theme/typst-show.typ",
  "theme/kdp-index.lua",
  "theme/plurnk-epub.css",
  "cover/hamster-woodcut.png",
  "cover/cover-ebook.png",
  "cover/kindle-cover.typ",
  "cover/kdp-print-cover.typ",
  "cover/kdp-hardcover-cover.typ",
  "scripts/sanitize-epub.py",
  "scripts/build-skill.mjs",
  "scripts/publish-skill-branch.mjs",
  "scripts/release.mjs",
  ".github/workflows/publish.yml",
];

function walkFiles(dir, predicate, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name === ".git" ||
      entry.name === "_book" ||
      entry.name === ".quarto" ||
      entry.name === "skills" ||
      entry.name === "node_modules"
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, predicate, acc);
    } else if (predicate(full)) {
      acc.push(path.relative(ROOT, full).replaceAll(path.sep, "/"));
    }
  }
  return acc;
}

function checkFenceBalance(relPath, content) {
  let openFence = null;
  const lines = content.split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trimStart();
    const match = /^(`{3,}|~{3,})/.exec(trimmed);
    if (!match) continue;
    const marker = match[1];
    if (!openFence) {
      openFence = { char: marker[0], len: marker.length, line: i + 1 };
    } else if (
      marker[0] === openFence.char &&
      marker.length >= openFence.len &&
      trimmed.slice(marker.length).trim() === ""
    ) {
      openFence = null;
    }
  }
  assert.equal(
    openFence,
    null,
    `${relPath}: unclosed code/div fence opened at line ${openFence?.line}`,
  );
}

// 1. Required files check
for (const rel of REQUIRED_FILES) {
  const full = path.join(ROOT, rel);
  assert.ok(existsSync(full), `Missing required file: ${rel}`);
  assert.ok(statSync(full).size > 0, `Required file is empty: ${rel}`);
}
assert.ok(existsSync(path.join(ROOT, ".nojekyll")), "Missing .nojekyll");

// 2. Dual-license markers check
const licenseSummary = readFileSync(path.join(ROOT, "LICENSE"), "utf8");
assert.match(licenseSummary, /CC BY-NC-ND 4\.0/);
assert.match(licenseSummary, /LICENSE-PROSE/);
assert.match(licenseSummary, /LICENSE-CODE/);

const licenseProse = readFileSync(path.join(ROOT, "LICENSE-PROSE"), "utf8");
assert.match(
  licenseProse,
  /Attribution-NonCommercial-NoDerivatives 4\.0 International/,
);

const licenseCode = readFileSync(path.join(ROOT, "LICENSE-CODE"), "utf8");
assert.match(licenseCode, /^MIT License/m);

// 3. _quarto.yml <-> disk .qmd parity and anchor validation
const quartoYml = readFileSync(path.join(ROOT, "_quarto.yml"), "utf8");
const declaredQmds = [...quartoYml.matchAll(/^\s*-\s+([^\s#]+\.qmd)\s*$/gm)].map(
  (m) => m[1],
);
assert.equal(
  declaredQmds.length,
  30,
  `Expected 30 .qmd entries in _quarto.yml (Welcome + Preface + 24 chapters + 4 appendices/back-matter), found ${declaredQmds.length}`,
);

const diskQmds = walkFiles(ROOT, (f) => f.endsWith(".qmd")).sort();
assert.deepEqual(
  [...declaredQmds].sort(),
  diskQmds,
  "Mismatch between .qmd files declared in _quarto.yml and .qmd files on disk",
);

const retiredAppPattern = new RegExp(
  ["Roblox", "Family", "Planner"].join("[ _-]+"),
  "i",
);
const vendorLockPattern = /(?:CLAUDE\.md|\.claude\/|\.cursor\/)/;

const seenIds = new Set();
for (const rel of declaredQmds) {
  const content = readFileSync(path.join(ROOT, rel), "utf8");
  const firstLine = content.split("\n")[0] ?? "";
  const headingMatch = /^#\s+.+\{#(sec-[a-z0-9-]+)(?:\s+[^}]*)?\}\s*$/.exec(
    firstLine,
  );
  assert.ok(
    headingMatch,
    `${rel}: first line must be a level-1 heading with an explicit {#sec-...} anchor`,
  );
  const secId = headingMatch[1];
  assert.ok(!seenIds.has(secId), `${rel}: duplicate section anchor #${secId}`);
  seenIds.add(secId);

  assert.doesNotMatch(
    content,
    retiredAppPattern,
    `${rel}: contains retired example application name (use Funishments)`,
  );
  assert.doesNotMatch(
    content,
    vendorLockPattern,
    `${rel}: contains single-vendor lock-in filename convention`,
  );
  assert.doesNotMatch(
    content,
    /\p{Extended_Pictographic}/u,
    `${rel}: contains bitmap emoji incompatible with vector print PDF output`,
  );
  for (const match of content.matchAll(/```\{mermaid\}([\s\S]*?)```/g)) {
    const body = match[1] ?? "";
    const widthMatch = /^\s*%%\|\s*fig-width:\s*([0-9.]+)\s*$/m.exec(body);
    assert.ok(
      widthMatch && Number(widthMatch[1]) <= 5.4,
      `${rel}: every {mermaid} block must declare '%%| fig-width: <= 5.4' to fit 7in trade print margins`,
    );
  }
  checkFenceBalance(rel, content);
}

for (const mdRel of ["SPEC.md", "README.md", "CHANGELOG.md", "AGENTS.md"]) {
  const content = readFileSync(path.join(ROOT, mdRel), "utf8");
  assert.doesNotMatch(
    content,
    retiredAppPattern,
    `${mdRel}: contains retired example application name`,
  );
  checkFenceBalance(mdRel, content);
}

// 4. Git tracked-artifact hygiene
const tracked = execFileSync("git", ["ls-files"], {
  cwd: ROOT,
  encoding: "utf8",
})
  .split("\n")
  .filter(Boolean);
for (const file of tracked) {
  assert.ok(
    !file.startsWith("_book/") &&
      !file.startsWith(".quarto/") &&
      !file.startsWith("skills/") &&
      !file.includes("_files/") &&
      !file.endsWith(".pdf") &&
      !file.endsWith(".epub") &&
      !file.endsWith(".tar.gz"),
    `Generated build artifact must not be tracked in git: ${file}`,
  );
}

// 5. Full multi-format Quarto render (HTML + Typst PDF + EPUB3)
console.log("Rendering HTML, Typst PDF, and EPUB3 via Quarto...");
const renderRes = spawnSync("quarto", ["render"], {
  cwd: ROOT,
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
});
assert.equal(
  renderRes.status,
  0,
  `Quarto render failed with status ${renderRes.status}:\n${renderRes.stderr ?? ""}`,
);
const renderCombined = `${renderRes.stdout ?? ""}\n${renderRes.stderr ?? ""}`;

assert.doesNotMatch(
  renderCombined,
  /Unable to resolve crossref|\?@(?:sec|fig|tbl|lst)-/i,
  `Quarto reported unresolved cross-references:\n${renderRes.stderr ?? ""}`,
);

const htmlIndex = path.join(ROOT, "_book", "index.html");
const htmlPreface = path.join(ROOT, "_book", "preface.html");
const pdfOut = path.join(ROOT, "_book", "Practicing-Plurnk.pdf");
const epubOut = path.join(ROOT, "_book", "Practicing-Plurnk.epub");
const noJekyll = path.join(ROOT, "_book", ".nojekyll");

assert.ok(existsSync(htmlIndex), "Missing rendered _book/index.html");
assert.ok(existsSync(htmlPreface), "Missing rendered _book/preface.html");
assert.ok(existsSync(noJekyll), "Missing _book/.nojekyll for GitHub Pages");
const sitemapXml = path.join(ROOT, "_book", "sitemap.xml");
assert.ok(existsSync(sitemapXml), "Missing rendered _book/sitemap.xml");
const indexHtmlContent = readFileSync(htmlIndex, "utf8");
for (const asin of ["B0HYBJM6PY", "B0HYBXCFK6", "B0HYBWTNV8"]) {
  assert.ok(
    indexHtmlContent.includes(`https://www.amazon.com/dp/${asin}`),
    `_book/index.html missing Amazon KDP link for ASIN ${asin}`,
  );
}
assert.match(
  indexHtmlContent,
  /property="og:image"[^>]+cover-ebook\.png/,
  "_book/index.html missing Open Graph cover-ebook.png meta tag",
);
assert.match(
  indexHtmlContent,
  /name="twitter:card"/,
  "_book/index.html missing Twitter Card meta tag",
);
const indexFaviconMatch = indexHtmlContent.match(
  /<link\b[^>]*\brel="icon"[^>]*\bhref="([^"]*plurnk\.svg)"|<link\b[^>]*\bhref="([^"]*plurnk\.svg)"[^>]*\brel="icon"/,
);
assert.ok(
  indexFaviconMatch,
  "_book/index.html missing <link rel=\"icon\" ... plurnk.svg> tag",
);
const indexFaviconHref = indexFaviconMatch[1] ?? indexFaviconMatch[2];
assert.ok(
  existsSync(path.resolve(path.dirname(htmlIndex), indexFaviconHref)),
  `Resolved favicon missing on disk for _book/index.html: ${indexFaviconHref}`,
);
const nestedChapterHtml = path.join(
  ROOT,
  "_book",
  "chapters",
  "part-1-principles",
  "01-overview.html",
);
const nestedHtmlContent = readFileSync(nestedChapterHtml, "utf8");
const nestedFaviconMatch = nestedHtmlContent.match(
  /<link\b[^>]*\brel="icon"[^>]*\bhref="([^"]*plurnk\.svg)"|<link\b[^>]*\bhref="([^"]*plurnk\.svg)"[^>]*\brel="icon"/,
);
assert.ok(
  nestedFaviconMatch,
  "Nested chapter HTML missing <link rel=\"icon\" ... plurnk.svg> tag",
);
const nestedFaviconHref = nestedFaviconMatch[1] ?? nestedFaviconMatch[2];
assert.ok(
  existsSync(path.resolve(path.dirname(nestedChapterHtml), nestedFaviconHref)),
  `Resolved relative favicon missing for nested chapter HTML: ${nestedFaviconHref}`,
);
assert.ok(existsSync(pdfOut), "Missing rendered _book/Practicing-Plurnk.pdf");
assert.ok(existsSync(epubOut), "Missing rendered _book/Practicing-Plurnk.epub");

const pdfMagic = readFileSync(pdfOut).subarray(0, 5).toString("ascii");
assert.equal(pdfMagic, "%PDF-", "Rendered PDF does not start with %PDF- header");

const epubMagic = readFileSync(epubOut).subarray(0, 4);
assert.deepEqual(
  [...epubMagic],
  [0x50, 0x4b, 0x03, 0x04],
  "Rendered EPUB does not start with ZIP magic header",
);

// Sanitize Quarto EPUB3 for strict Amazon KDP Kindle ingestion & emit 1600x2560 300-DPI JPEG cover
const sanitizeRes = spawnSync(
  "python3",
  [path.join(ROOT, "scripts", "sanitize-epub.py")],
  { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
);
assert.equal(
  sanitizeRes.status,
  0,
  `EPUB KDP sanitization failed:\n${sanitizeRes.stderr ?? ""}`,
);
const kindleCoverJpg = path.join(
  ROOT,
  "_book",
  "kdp",
  "Practicing-Plurnk-Kindle-Cover.jpg",
);
assert.ok(
  existsSync(kindleCoverJpg),
  "Missing rendered _book/kdp/Practicing-Plurnk-Kindle-Cover.jpg",
);
const epubCheck = spawnSync(
  "python3",
  [
    "-c",
    'import sys, zipfile; z = zipfile.ZipFile(sys.argv[1]); ch1 = z.read("EPUB/text/ch001.xhtml").decode(); nav = z.read("EPUB/nav.xhtml").decode(); assert "Copyright and Editions" in ch1, "ch001 missing Copyright and Editions"; assert "Welcome to the online edition" not in ch1, "web Welcome leaked into EPUB ch001"; assert "Copyright and Editions" in nav, "nav.xhtml missing Copyright and Editions"',
    epubOut,
  ],
  { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
);
assert.equal(
  epubCheck.status,
  0,
  `EPUB front-matter check failed:\n${epubCheck.stderr ?? ""}`,
);

function inspectPdfGeometry(pdfPath) {
  const raw = readFileSync(pdfPath, "latin1");
  const counts = [
    ...raw.matchAll(/\/Type\s*\/Pages\b[\s\S]{0,240}?\/Count\s+(\d+)/g),
  ].map((m) => Number(m[1]));
  const pageNodes = (raw.match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length;
  const pages = counts.length > 0 ? Math.max(...counts) : pageNodes;
  assert.ok(pages > 0, `Could not parse page count from ${pdfPath}`);

  const boxes = [
    ...raw.matchAll(
      /\/MediaBox\s*\[\s*0(?:\.0+)?\s+0(?:\.0+)?\s+([0-9.]+)\s+([0-9.]+)\s*\]/g,
    ),
  ].map((m) => ({ widthPts: Number(m[1]), heightPts: Number(m[2]) }));
  assert.ok(boxes.length > 0, `Could not parse /MediaBox from ${pdfPath}`);
  return { pages, boxes };
}

// 6. KDP 7" x 10" interior PDF trim verification & private _book/kdp/ wrap cover masters
const kdpDir = path.join(ROOT, "_book", "kdp");
mkdirSync(kdpDir, { recursive: true });
const kdpInteriorOut = path.join(
  kdpDir,
  "Practicing-Plurnk-KDP-Interior.pdf",
);
copyFileSync(pdfOut, kdpInteriorOut);

const interiorPdf = inspectPdfGeometry(pdfOut);
const interiorPages = interiorPdf.pages;
for (const box of interiorPdf.boxes) {
  assert.equal(
    box.widthPts,
    504,
    `Expected 7.00in (504pt) KDP trim width on every page, got ${box.widthPts}pt`,
  );
  assert.equal(
    box.heightPts,
    720,
    `Expected 10.00in (720pt) KDP trim height on every page, got ${box.heightPts}pt`,
  );
}
assert.ok(
  interiorPages >= 100,
  `Expected >= 100 KDP interior pages, got ${interiorPages}`,
);

const kdpCoverOut = path.join(kdpDir, "Practicing-Plurnk-KDP-Cover.pdf");
const coverRes = spawnSync(
  "quarto",
  [
    "typst",
    "compile",
    "--input",
    `pages=${interiorPages}`,
    path.join(ROOT, "cover", "kdp-print-cover.typ"),
    kdpCoverOut,
  ],
  { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
);
assert.equal(
  coverRes.status,
  0,
  `KDP full-wrap cover compile failed:\n${coverRes.stderr ?? ""}`,
);
assert.ok(
  existsSync(kdpCoverOut),
  "Missing rendered _book/kdp/Practicing-Plurnk-KDP-Cover.pdf",
);

const coverPdf = inspectPdfGeometry(kdpCoverOut);
assert.equal(coverPdf.pages, 1, "KDP full-wrap cover PDF must be a single spread page");
const expectedCoverWidthPts = (14.25 + interiorPages * 0.002252) * 72;
assert.ok(
  Math.abs(coverPdf.boxes[0].widthPts - expectedCoverWidthPts) < 0.1,
  `Expected KDP wrap cover width ${expectedCoverWidthPts.toFixed(2)}pt for ${interiorPages} pages, got ${coverPdf.boxes[0].widthPts}pt`,
);
assert.equal(
  coverPdf.boxes[0].heightPts,
  738,
  `Expected KDP wrap cover height 738pt (10.25in with bleed), got ${coverPdf.boxes[0].heightPts}pt`,
);

const kdpHardcoverOut = path.join(
  kdpDir,
  "Practicing-Plurnk-KDP-Hardcover-Cover.pdf",
);
const hardcoverRes = spawnSync(
  "quarto",
  [
    "typst",
    "compile",
    "--input",
    `pages=${interiorPages}`,
    path.join(ROOT, "cover", "kdp-hardcover-cover.typ"),
    kdpHardcoverOut,
  ],
  { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
);
assert.equal(
  hardcoverRes.status,
  0,
  `KDP hardcover wrap cover compile failed:\n${hardcoverRes.stderr ?? ""}`,
);
assert.ok(
  existsSync(kdpHardcoverOut),
  "Missing rendered _book/kdp/Practicing-Plurnk-KDP-Hardcover-Cover.pdf",
);
const hardcoverPdf = inspectPdfGeometry(kdpHardcoverOut);
assert.equal(
  hardcoverPdf.pages,
  1,
  "KDP hardcover wrap cover PDF must be a single spread page",
);
const expectedHcWidthPts = ((395.6 + interiorPages * 0.0572 + 4.8) / 25.4) * 72;
const expectedHcHeightPts = (290 / 25.4) * 72;
assert.ok(
  Math.abs(hardcoverPdf.boxes[0].widthPts - expectedHcWidthPts) < 0.2,
  `Expected KDP hardcover wrap width ${expectedHcWidthPts.toFixed(2)}pt for ${interiorPages} pages, got ${hardcoverPdf.boxes[0].widthPts}pt`,
);
assert.ok(
  Math.abs(hardcoverPdf.boxes[0].heightPts - expectedHcHeightPts) < 0.2,
  `Expected KDP hardcover wrap height ${expectedHcHeightPts.toFixed(2)}pt, got ${hardcoverPdf.boxes[0].heightPts}pt`,
);

// 7. Four-tier plurnk-book Deep Skill build & contract verification
const { buildPlurnkBookSkill } = await import("./build-skill.mjs");
const skillOutDir = path.join(ROOT, "_book", "skills", "plurnk-book");
const skillTarOut = path.join(ROOT, "_book", "plurnk-book-skill.tar.gz");
const skillBuild = buildPlurnkBookSkill({
  outDir: skillOutDir,
  tarOut: skillTarOut,
});

const skillMd = readFileSync(path.join(skillOutDir, "SKILL.md"), "utf8");
const fmMatch = /^---\nname:\s*([^\n]+)\ndescription:\s*([^\n]+)\n---\n/.exec(
  skillMd,
);
assert.ok(fmMatch, "SKILL.md missing valid single-block YAML frontmatter");
assert.equal(fmMatch[1].trim(), "plurnk-book");
assert.ok(
  fmMatch[2].trim().length > 20 && fmMatch[2].trim().length <= 1024,
  "SKILL.md description must be between 21 and 1024 characters",
);

const catalog = JSON.parse(
  readFileSync(path.join(skillOutDir, "catalog.json"), "utf8"),
);
assert.equal(catalog.skill, "plurnk-book");
assert.equal(catalog.counts.chapters, 24);
assert.equal(catalog.counts.appendices, 3);
assert.ok(catalog.counts.sections >= 100);
assert.ok(catalog.counts.indexedConcepts >= 80);

const tarMagic = readFileSync(skillTarOut).subarray(0, 2);
assert.deepEqual(
  [...tarMagic],
  [0x1f, 0x8b],
  "plurnk-book-skill.tar.gz does not start with gzip magic bytes",
);
const llmsTxtPath = path.join(ROOT, "_book", "llms.txt");
assert.ok(
  existsSync(llmsTxtPath) && statSync(llmsTxtPath).size > 500,
  "Missing or empty _book/llms.txt",
);

function collectSkillMarkdown(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectSkillMarkdown(full, acc);
    else if (entry.name.endsWith(".md")) acc.push(full);
  }
  return acc;
}

const skillMdFiles = collectSkillMarkdown(skillOutDir);
assert.equal(
  skillMdFiles.length,
  35,
  `Expected 35 Markdown files in plurnk-book Deep Skill (SKILL.md + taxonomy.md + preface.md + 4 part indexes + 24 chapters + appendices/index.md + 3 appendices), found ${skillMdFiles.length}`,
);

const anchorsByFile = new Map();
for (const mdFile of skillMdFiles) {
  const text = readFileSync(mdFile, "utf8");
  const ids = new Set(
    [...text.matchAll(/<a id="([a-z0-9-]+)"><\/a>/g)].map((m) => m[1]),
  );
  anchorsByFile.set(mdFile, ids);
}

for (const mdFile of skillMdFiles) {
  const relSkill = path.relative(skillOutDir, mdFile).replaceAll(path.sep, "/");
  const lines = readFileSync(mdFile, "utf8").split("\n");
  checkFenceBalance(`skill/${relSkill}`, lines.join("\n"));

  let inFence = null;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trimStart();
    const fenceM = /^(`{3,}|~{3,})(.*)$/.exec(trimmed);
    if (fenceM) {
      if (!inFence) {
        inFence = { char: fenceM[1][0], len: fenceM[1].length };
        assert.doesNotMatch(
          fenceM[2],
          /^\{/,
          `skill/${relSkill}:${i + 1}: uncompiled Quarto fence attribute '${fenceM[2]}'`,
        );
      } else if (
        fenceM[1][0] === inFence.char &&
        fenceM[1].length >= inFence.len &&
        fenceM[2].trim() === ""
      ) {
        inFence = null;
      }
      continue;
    }
    if (inFence) continue;

    // Strip inline code before checking for leaked Quarto macros or links
    const plain = line.replace(/`+[^`]*`+/g, "");
    assert.doesNotMatch(
      plain,
      /(?:^|[^a-zA-Z0-9_])@(?:sec|tbl|fig|lst)-[a-z0-9-]+/,
      `skill/${relSkill}:${i + 1}: unresolved Quarto cross-reference in '${line}'`,
    );
    assert.doesNotMatch(
      plain,
      /\{#(?:sec|tbl|fig)-|tbl-colwidths|^:{3,}\s*\{\.callout|\$\\(?:to|leftrightarrow)\$/,
      `skill/${relSkill}:${i + 1}: leaked Quarto/TeX markup in '${line}'`,
    );
    assert.doesNotMatch(
      plain,
      /§[A-Za-z]/,
      `skill/${relSkill}:${i + 1}: unbraced §<letter> conflicts with plurnk-spec-check in '${line}'`,
    );

    for (const linkM of plain.matchAll(/\[[^\]]+\]\(([^)\s]+)\)/g)) {
      const href = linkM[1];
      if (/^(?:https?:|mailto:|skill:)/i.test(href)) continue;
      const [filePart, anchorPart] = href.split("#");
      const targetFile = filePart
        ? path.resolve(path.dirname(mdFile), filePart)
        : mdFile;
      assert.ok(
        existsSync(targetFile),
        `skill/${relSkill}:${i + 1}: broken relative link '${href}'`,
      );
      if (anchorPart) {
        const targetIds = anchorsByFile.get(targetFile);
        assert.ok(
          targetIds && targetIds.has(anchorPart),
          `skill/${relSkill}:${i + 1}: missing anchor '#${anchorPart}' in '${path.relative(skillOutDir, targetFile)}'`,
        );
      }
    }
  }
}

console.log(
  `Verification passed: contracts valid; HTML, 7x10 KDP PDF (${interiorPages} pp + paperback & hardcover covers), KDP-sanitized Kindle EPUB3, and plurnk-book Deep Skill (${skillBuild.counts.chapters} ch, ${skillBuild.counts.indexedConcepts} concepts) built cleanly.`,
);
