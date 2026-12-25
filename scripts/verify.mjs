import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const REQUIRED_FILES = [
  "SPEC.md",
  "README.md",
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
  ".github/workflows/publish.yml",
];

function walkFiles(dir, predicate, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name === ".git" ||
      entry.name === "_book" ||
      entry.name === ".quarto" ||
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
  27,
  `Expected 27 .qmd entries in _quarto.yml (Preface + 23 chapters + 3 appendices), found ${declaredQmds.length}`,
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

for (const mdRel of ["SPEC.md", "README.md", "AGENTS.md"]) {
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
      !file.includes("_files/") &&
      !file.endsWith(".pdf") &&
      !file.endsWith(".epub"),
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
const pdfOut = path.join(ROOT, "_book", "Practicing-Plurnk.pdf");
const epubOut = path.join(ROOT, "_book", "Practicing-Plurnk.epub");
const noJekyll = path.join(ROOT, "_book", ".nojekyll");

assert.ok(existsSync(htmlIndex), "Missing rendered _book/index.html");
assert.ok(existsSync(noJekyll), "Missing _book/.nojekyll for GitHub Pages");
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

console.log(
  "Verification passed: contracts valid and HTML, Typst PDF, and EPUB3 built cleanly.",
);
