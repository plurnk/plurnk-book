import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = "plurnk-book";
const CANONICAL_ORIGIN = "ssh://git@ssh.possumtech.com/plurnk/plurnk-book.git";
const VALID_GITHUB = new Set([
  "git@github.com:plurnk/plurnk-book.git",
  "https://github.com/plurnk/plurnk-book.git",
]);

function run(cmd, args, cwd = ROOT) {
  return execFileSync(cmd, args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  }).trim();
}

function optionalGitConfig(key) {
  try {
    return run("git", ["config", "--get", key]);
  } catch {
    return "";
  }
}

function extractReleaseNotes(version) {
  const lines = readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8").split("\n");
  const starts = lines.flatMap((line, idx) =>
    line === `## ${version}` ? [idx] : [],
  );
  assert.equal(
    starts.length,
    1,
    `CHANGELOG.md: expected exactly one '## ${version}' section, found ${starts.length}`,
  );
  const start = starts[0];
  const next = lines.findIndex((line, idx) => idx > start && line.startsWith("## "));
  return `${lines.slice(start, next < 0 ? undefined : next).join("\n").trim()}\n`;
}

const skipBuild = process.argv.includes("--skip-build");
const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"));
const { version } = pkg;
assert.match(version, /^\d+\.\d+\.\d+$/, `Invalid semver release version: ${version}`);
const tag = `v${version}`;

// 1. Repository, GPG signature, and forge authority checks
assert.equal(
  run("git", ["status", "--porcelain"]),
  "",
  "Working tree must be clean before cutting a release",
);
const originUrl = run("git", ["remote", "get-url", "origin"]);
assert.equal(
  originUrl,
  CANONICAL_ORIGIN,
  `Unexpected canonical origin URL: ${originUrl}`,
);
const githubUrl = run("git", ["remote", "get-url", "github"]);
assert.ok(
  VALID_GITHUB.has(githubUrl),
  `Unexpected GitHub mirror URL: ${githubUrl}`,
);

const revision = run("git", ["rev-parse", "HEAD"]);
run("git", ["verify-commit", revision]);

const originMain = run("git", ["ls-remote", "origin", "refs/heads/main"]).split(/\s+/)[0];
const githubMain = run("git", ["ls-remote", "github", "refs/heads/main"]).split(/\s+/)[0];
assert.equal(
  originMain,
  revision,
  `HEAD (${revision}) must be pushed to origin/main (${originMain}) before releasing`,
);
assert.equal(
  githubMain,
  revision,
  `HEAD (${revision}) must be mirrored to github/main (${githubMain}) before releasing`,
);

const ghRepo = JSON.parse(run("gh", ["api", `repos/plurnk/${REPO}`]));
assert.equal(
  ghRepo.permissions?.push,
  true,
  `GitHub push/release permission unavailable on plurnk/${REPO}`,
);

const notes = extractReleaseNotes(version);

// 2. Build & verify all deliverables unless explicitly skipped after an identical green run
if (!skipBuild) {
  console.log("Running full verification & deliverable build (npm test)...");
  execFileSync("npm", ["test"], { cwd: ROOT, stdio: "inherit" });
}

const pdfPath = path.join(ROOT, "_book", "Practicing-Plurnk.pdf");
const epubPath = path.join(ROOT, "_book", "Practicing-Plurnk.epub");
const skillTarPath = path.join(ROOT, "_book", "plurnk-book-skill.tar.gz");
for (const p of [pdfPath, epubPath, skillTarPath]) {
  assert.ok(existsSync(p), `Missing required release deliverable: ${p}`);
}

const stage = mkdtempSync(path.join(tmpdir(), "plurnk-book-release-"));
try {
  // 3. Create GPG-signed tag v<version> and push to origin and github
  const localTag = run("git", ["tag", "--list", tag]);
  if (localTag === tag) {
    assert.equal(
      run("git", ["rev-parse", `${tag}^{commit}`]),
      revision,
      `Local tag ${tag} points away from ${revision}`,
    );
  } else {
    const remoteTag = run("git", ["ls-remote", "origin", `refs/tags/${tag}`]);
    if (remoteTag !== "") {
      run("git", ["fetch", "origin", `refs/tags/${tag}:refs/tags/${tag}`]);
    } else {
      run("git", ["tag", "-s", tag, revision, "-m", `Practicing Plurnk ${version}`]);
    }
  }
  run("git", ["verify-tag", tag]);
  const tagObject = run("git", ["rev-parse", `refs/tags/${tag}`]);

  for (const remote of ["origin", "github"]) {
    const remoteObj = run("git", ["ls-remote", remote, `refs/tags/${tag}`]).split(/\s+/)[0];
    if (remoteObj && remoteObj !== tagObject) {
      throw new Error(`Conflicting tag ${tag} on ${remote}`);
    }
    if (!remoteObj) {
      console.log(`Pushing signed tag ${tag} -> ${remote}...`);
      run(
        "git",
        ["push", ...(remote === "github" ? ["--no-verify"] : []), remote, `refs/tags/${tag}`],
      );
    }
  }

  // 4. Stage flat reader & Deep Skill release assets and GPG-sign SHA256SUMS.asc
  const assetsDir = path.join(stage, "assets");
  mkdirSync(assetsDir, { recursive: true });
  const flatAssets = [
    ["Practicing-Plurnk.pdf", pdfPath],
    ["Practicing-Plurnk.epub", epubPath],
    ["plurnk-book-skill.tar.gz", skillTarPath],
  ];

  const sumLines = [];
  const uploadPaths = [];
  for (const [flatName, srcFile] of flatAssets.sort((a, b) =>
    a[0].localeCompare(b[0]),
  )) {
    const dest = path.join(assetsDir, flatName);
    copyFileSync(srcFile, dest);
    const digest = createHash("sha256")
      .update(readFileSync(dest))
      .digest("hex");
    sumLines.push(`${digest}  ${flatName}`);
    uploadPaths.push(dest);
  }

  const sumsPath = path.join(assetsDir, "SHA256SUMS");
  const ascPath = path.join(assetsDir, "SHA256SUMS.asc");
  writeFileSync(sumsPath, `${sumLines.join("\n")}\n`, "utf8");

  const gpg = optionalGitConfig("gpg.program") || "gpg";
  const signingKey = optionalGitConfig("user.signingkey");
  run(gpg, [
    "--batch",
    "--yes",
    "--armor",
    "--detach-sign",
    ...(signingKey ? ["--local-user", signingKey] : []),
    "--output",
    ascPath,
    sumsPath,
  ]);
  run(gpg, ["--verify", ascPath, sumsPath]);

  const allAssets = [sumsPath, ascPath, ...uploadPaths];

  // 5. Create or update GitHub Release
  let releaseExists = false;
  try {
    const rel = JSON.parse(
      run("gh", ["api", `repos/plurnk/${REPO}/releases/tags/${tag}`]),
    );
    if (rel && rel.tag_name === tag) {
      releaseExists = true;
      const uploaded = new Set((rel.assets ?? []).map((a) => a.name));
      const missing = allAssets.filter((a) => !uploaded.has(path.basename(a)));
      if (missing.length > 0) {
        run("gh", [
          "release",
          "upload",
          tag,
          "--repo",
          `plurnk/${REPO}`,
          ...missing,
        ]);
      }
    }
  } catch {
    // Does not exist yet
  }

  if (!releaseExists) {
    console.log(`Creating GitHub Release ${tag} on plurnk/${REPO}...`);
    const body = `${notes}\n## Verification\n\nSource commit: [${revision.slice(0, 12)}](https://github.com/plurnk/${REPO}/commit/${revision})\nWeb edition: https://plurnk.github.io/plurnk-book/\n`;
    run("gh", [
      "release",
      "create",
      tag,
      ...allAssets,
      "--repo",
      `plurnk/${REPO}`,
      "--verify-tag",
      "--title",
      `Practicing Plurnk ${version}`,
      "--notes",
      body,
    ]);
  }

  console.log(
    `Release GREEN: signed tag ${tag} pushed to origin & github, and GitHub Release published with Practicing-Plurnk.pdf, Practicing-Plurnk.epub, plurnk-book-skill.tar.gz, and GPG-signed SHA256SUMS.`,
  );
} finally {
  rmSync(stage, { recursive: true, force: true });
}
