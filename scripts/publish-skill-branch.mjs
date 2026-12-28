import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPlurnkBookSkill } from "./build-skill.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv) {
  const remotes = [];
  let sign = false;
  let branch = "skill";
  let skillDir = path.join(ROOT, "_book", "skills", "plurnk-book");
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--remote" && argv[i + 1]) {
      remotes.push(argv[i + 1]);
      i += 1;
    } else if (argv[i] === "--branch" && argv[i + 1]) {
      branch = argv[i + 1];
      i += 1;
    } else if (argv[i] === "--skill-dir" && argv[i + 1]) {
      skillDir = path.resolve(ROOT, argv[i + 1]);
      i += 1;
    } else if (argv[i] === "--sign") {
      sign = true;
    }
  }
  if (remotes.length === 0) {
    remotes.push("origin");
  }
  return { remotes, sign, branch, skillDir };
}

const { remotes, sign, branch, skillDir } = parseArgs(process.argv.slice(2));

if (!existsSync(path.join(skillDir, "SKILL.md"))) {
  buildPlurnkBookSkill({ outDir: skillDir });
}
assert.ok(
  existsSync(path.join(skillDir, "SKILL.md")),
  `Missing compiled SKILL.md in ${skillDir}`,
);

const sourceSha = execFileSync("git", ["rev-parse", "--short", "HEAD"], {
  cwd: ROOT,
  encoding: "utf8",
}).trim();

const remoteUrls = new Map();
for (const remote of remotes) {
  const url = execFileSync("git", ["remote", "get-url", remote], {
    cwd: ROOT,
    encoding: "utf8",
  }).trim();
  remoteUrls.set(remote, url);
}

const stage = mkdtempSync(path.join(tmpdir(), "plurnk-book-skill-branch-"));
try {
  cpSync(skillDir, stage, { recursive: true });
  execFileSync("git", ["init", "-q", "-b", branch], { cwd: stage });

  if (!sign) {
    execFileSync("git", ["config", "user.name", "github-actions[bot]"], {
      cwd: stage,
    });
    execFileSync(
      "git",
      ["config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"],
      { cwd: stage },
    );
    execFileSync("git", ["config", "commit.gpgsign", "false"], { cwd: stage });
  }

  execFileSync("git", ["add", "-A"], { cwd: stage });
  const commitArgs = [
    "commit",
    "-q",
    ...(sign ? ["-S"] : []),
    "-m",
    `chore(skill): build plurnk-book Deep Skill from ${sourceSha}`,
  ];
  execFileSync("git", commitArgs, { cwd: stage });

  for (const [remote, url] of remoteUrls.entries()) {
    // Propagate GitHub Actions extraheader authentication when pushing inside CI
    let authArgs = [];
    try {
      const extraHeader = execFileSync(
        "git",
        ["config", "--get", "http.https://github.com/.extraheader"],
        { cwd: ROOT, encoding: "utf8" },
      ).trim();
      if (extraHeader && url.startsWith("https://github.com/")) {
        authArgs = ["-c", `http.https://github.com/.extraheader=${extraHeader}`];
      }
    } catch {
      // Not set outside GitHub Actions checkout
    }

    execFileSync(
      "git",
      [...authArgs, "push", "--force", url, `HEAD:refs/heads/${branch}`],
      { cwd: stage, stdio: "inherit" },
    );
    console.log(`Published '${branch}' branch (${sourceSha}) -> ${remote} (${url})`);
  }
} finally {
  rmSync(stage, { recursive: true, force: true });
}
