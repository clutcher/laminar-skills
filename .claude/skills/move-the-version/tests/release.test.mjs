import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const RELEASE_SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../scripts/release.mjs");
const SARIF_SOURCE = "plugins/laminar/skills/review/scripts/review/render/reports/SarifReport.mjs";
const CHECK_WORDS_SOURCE = "plugins/laminar/skills/review/scripts/checks/CheckWords.mjs";
const CHECK_CONVENTIONS_SOURCE = "plugins/laminar/skills/check-conventions/SKILL.md";
const CONTRACT_FILE = "contract.md";
const SHARED_SETTINGS_FILE = "maintainer-settings.json";
const RELEASED_VERSION = "0.70.3";
const PLUGIN_MANIFEST = "plugins/laminar/.claude-plugin/plugin.json";
const MARKETPLACE_MANIFEST = ".claude-plugin/marketplace.json";
const COPILOT_MANIFEST = "plugins/laminar/plugin.json";

const PLUGIN_MANIFEST_TEXT = `{
  "name": "laminar",
  "keywords": ["code-review", "laminar"],
  "version": "${RELEASED_VERSION}",
  "agents": []
}
`;

const MARKETPLACE_MANIFEST_TEXT = `{
  "name": "laminar-skills",
  "plugins": [
    {
      "name": "laminar",
      "keywords": ["code-review", "laminar"],
      "version": "${RELEASED_VERSION}",
      "source": "./plugins/laminar"
    }
  ]
}
`;

const COPILOT_MANIFEST_TEXT = `{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  "name": "laminar",
  "version": "${RELEASED_VERSION}",
  "extensions": {
    "com.github.copilot": {}
  }
}
`;

const CONTRACT_TEXT = `# Formats that another session reads

The Source column of each row names the shipped files whose code writes that format.

## Confirmed by a reader

| Format | What the reader expects | Missing value means | Read by | Since version | Planned change | Source |
|---|---|---|---|---|---|---|
| \`review.sarif\` result \`ruleId\` | The check id | Always written | The project side | 0.69.0 | none | \`review/render/reports/SarifReport.mjs\`, \`checks/CheckWords.mjs\` |
| \`review.sarif\` bag \`to_consider\` | \`true\` on a consideration | No field means a finding | The project side | 0.69.2 | none | \`review/render/reports/SarifReport.mjs\` |
| First line of a \`check-conventions\` finding | The finding line | No scale is never valid | The project side | 0.56.0 | none | \`skills/check-conventions/SKILL.md\` |

## Read by no reader

- \`review.sarif\` result \`level\`.
`;

function sharedSettingsTextRequiringCopilotManifest(copilotManifestRequired) {
  return `${JSON.stringify({ scopes: { manifests: { copilotPlugin: { path: COPILOT_MANIFEST, required: copilotManifestRequired } } } }, null, 2)}\n`;
}

function createReleasedRepository({ withCopilotManifest = true, copilotManifestRequired = false } = {}) {
  const repositoryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "move-the-version-"));
  writeRepositoryFile(repositoryRoot, SHARED_SETTINGS_FILE, sharedSettingsTextRequiringCopilotManifest(copilotManifestRequired));
  writeRepositoryFile(repositoryRoot, PLUGIN_MANIFEST, PLUGIN_MANIFEST_TEXT);
  writeRepositoryFile(repositoryRoot, MARKETPLACE_MANIFEST, MARKETPLACE_MANIFEST_TEXT);

  if (withCopilotManifest) {
    writeRepositoryFile(repositoryRoot, COPILOT_MANIFEST, COPILOT_MANIFEST_TEXT);
  }

  writeRepositoryFile(repositoryRoot, CONTRACT_FILE, CONTRACT_TEXT);
  writeRepositoryFile(repositoryRoot, SARIF_SOURCE, "export const SARIF_VERSION = \"2.1.0\";\n");
  writeRepositoryFile(repositoryRoot, CHECK_WORDS_SOURCE, "export const CHECK_IDS = [\"S1\"];\n");
  writeRepositoryFile(repositoryRoot, CHECK_CONVENTIONS_SOURCE, "# Check conventions\n");
  runGit(repositoryRoot, ["init", "--quiet", "--initial-branch=main"]);
  runGit(repositoryRoot, ["add", "--all"]);
  runGit(repositoryRoot, ["commit", "--quiet", "--message", "release 0.70.3"]);
  return repositoryRoot;
}

function writeRepositoryFile(repositoryRoot, relativePath, text) {
  const file = path.join(repositoryRoot, relativePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function runGit(repositoryRoot, gitArguments) {
  return execFileSync("git", ["-c", "user.name=Release Test", "-c", "user.email=release@example.com", ...gitArguments], { cwd: repositoryRoot, encoding: "utf8" });
}

function runRelease(repositoryRoot, releaseArguments, environment = process.env) {
  return spawnSync("node", [RELEASE_SCRIPT, ...releaseArguments, "--root", repositoryRoot, "--contract", CONTRACT_FILE, "--settings", SHARED_SETTINGS_FILE], { encoding: "utf8", env: environment });
}

function createRecordingClaude() {
  const binFolder = fs.mkdtempSync(path.join(os.tmpdir(), "move-the-version-bin-"));
  const callsFile = path.join(binFolder, "calls.txt");
  const claudeFile = path.join(binFolder, "claude");
  fs.writeFileSync(claudeFile, `#!/bin/sh\necho "$@" >> "${callsFile}"\n`, { mode: 0o755 });
  return { callsFile, environment: { ...process.env, PATH: `${binFolder}${path.delimiter}${process.env.PATH}` } };
}

function readRepositoryText(repositoryRoot, relativePath) {
  return fs.readFileSync(path.join(repositoryRoot, relativePath), "utf8");
}

test("should propose the next patch version when the 3 manifests name the same version", () => {
  // given
  const repositoryRoot = createReleasedRepository();

  // when
  const release = runRelease(repositoryRoot, ["--patch", "--no-validate"]);

  // then
  assert.equal(release.status, 0);
  assert.match(release.stdout, /PROPOSED {2}0\.70\.4 \(patch\)/);
  assert.match(readRepositoryText(repositoryRoot, PLUGIN_MANIFEST), /"version": "0\.70\.3"/);
});

test("should write the next minor version into the 3 manifests when the release is written", () => {
  // given
  const repositoryRoot = createReleasedRepository();

  // when
  const release = runRelease(repositoryRoot, ["--minor", "--write", "--no-validate"]);

  // then
  assert.equal(release.status, 0);
  assert.equal(readRepositoryText(repositoryRoot, PLUGIN_MANIFEST), PLUGIN_MANIFEST_TEXT.replace(RELEASED_VERSION, "0.71.0"));
  assert.equal(readRepositoryText(repositoryRoot, MARKETPLACE_MANIFEST), MARKETPLACE_MANIFEST_TEXT.replace(RELEASED_VERSION, "0.71.0"));
  assert.equal(readRepositoryText(repositoryRoot, COPILOT_MANIFEST), COPILOT_MANIFEST_TEXT.replace(RELEASED_VERSION, "0.71.0"));
});

test("should write the next version into the Claude Code manifest and the marketplace entry only when the Copilot manifest does not exist", () => {
  // given
  const repositoryRoot = createReleasedRepository({ withCopilotManifest: false });

  // when
  const release = runRelease(repositoryRoot, ["--patch", "--write", "--no-validate"]);

  // then
  assert.equal(release.status, 0);
  assert.equal(readRepositoryText(repositoryRoot, PLUGIN_MANIFEST), PLUGIN_MANIFEST_TEXT.replace(RELEASED_VERSION, "0.70.4"));
  assert.equal(readRepositoryText(repositoryRoot, MARKETPLACE_MANIFEST), MARKETPLACE_MANIFEST_TEXT.replace(RELEASED_VERSION, "0.70.4"));
  assert.equal(fs.existsSync(path.join(repositoryRoot, COPILOT_MANIFEST)), false);
});

test("should refuse the release naming the Copilot manifest when the maintainer settings require it and it does not exist", () => {
  // given
  const repositoryRoot = createReleasedRepository({ withCopilotManifest: false, copilotManifestRequired: true });

  // when
  const release = runRelease(repositoryRoot, ["--patch", "--write", "--no-validate"]);

  // then
  assert.equal(release.status, 1);
  assert.match(release.stdout, new RegExp(`DEFECT {2}${COPILOT_MANIFEST} does not exist`));
  assert.equal(readRepositoryText(repositoryRoot, PLUGIN_MANIFEST), PLUGIN_MANIFEST_TEXT);
  assert.equal(readRepositoryText(repositoryRoot, MARKETPLACE_MANIFEST), MARKETPLACE_MANIFEST_TEXT);
});

test("should refuse the release when the marketplace entry names a different version", () => {
  // given
  const repositoryRoot = createReleasedRepository();
  writeRepositoryFile(repositoryRoot, MARKETPLACE_MANIFEST, MARKETPLACE_MANIFEST_TEXT.replace(RELEASED_VERSION, "0.70.2"));

  // when
  const release = runRelease(repositoryRoot, ["--patch", "--write", "--no-validate"]);

  // then
  assert.equal(release.status, 1);
  assert.match(release.stdout, /DEFECT/);
  assert.match(readRepositoryText(repositoryRoot, PLUGIN_MANIFEST), /"version": "0\.70\.3"/);
});

test("should refuse the release when the Copilot manifest names a different version", () => {
  // given
  const repositoryRoot = createReleasedRepository();
  writeRepositoryFile(repositoryRoot, COPILOT_MANIFEST, COPILOT_MANIFEST_TEXT.replace(RELEASED_VERSION, "0.70.2"));

  // when
  const release = runRelease(repositoryRoot, ["--patch", "--write", "--no-validate"]);

  // then
  assert.equal(release.status, 1);
  assert.match(release.stdout, /DEFECT/);
  assert.equal(readRepositoryText(repositoryRoot, PLUGIN_MANIFEST), PLUGIN_MANIFEST_TEXT);
  assert.equal(readRepositoryText(repositoryRoot, MARKETPLACE_MANIFEST), MARKETPLACE_MANIFEST_TEXT);
});

test("should list the sarif rows when a sarif source changed since the last release", () => {
  // given
  const repositoryRoot = createReleasedRepository();
  writeRepositoryFile(repositoryRoot, SARIF_SOURCE, "export const SARIF_VERSION = \"2.1.1\";\n");

  // when
  const release = runRelease(repositoryRoot, ["--patch", "--no-validate"]);

  // then
  assert.match(release.stdout, new RegExp(`CHANGED SOURCE {2}${SARIF_SOURCE}`));
  assert.match(release.stdout, /ROW {2}`review\.sarif` result `ruleId`/);
  assert.match(release.stdout, /ROW {2}`review\.sarif` bag `to_consider`/);
  assert.doesNotMatch(release.stdout, /ROW {2}First line of a `check-conventions` finding/);
  assert.match(release.stdout, /ROWS {2}2 touched/);
});

test("should list only the rows that name a changed source when 2 rows of 1 format name different sources", () => {
  // given
  const repositoryRoot = createReleasedRepository();
  writeRepositoryFile(repositoryRoot, CHECK_WORDS_SOURCE, "export const CHECK_IDS = [\"S1\", \"S2\"];\n");

  // when
  const release = runRelease(repositoryRoot, ["--patch", "--no-validate"]);

  // then
  assert.match(release.stdout, new RegExp(`CHANGED SOURCE {2}${CHECK_WORDS_SOURCE}`));
  assert.match(release.stdout, /ROW {2}`review\.sarif` result `ruleId`/);
  assert.doesNotMatch(release.stdout, /ROW {2}`review\.sarif` bag `to_consider`/);
  assert.match(release.stdout, /ROWS {2}1 touched/);
});

test("should list no row when no source changed since the last release", () => {
  // given
  const repositoryRoot = createReleasedRepository();

  // when
  const release = runRelease(repositoryRoot, ["--patch", "--no-validate"]);

  // then
  assert.doesNotMatch(release.stdout, /^ROW {2}/m);
  assert.match(release.stdout, /ROWS {2}none touched/);
});

test("should validate both manifest folders when validation is not left out", () => {
  // given
  const repositoryRoot = createReleasedRepository();
  const recordingClaude = createRecordingClaude();

  // when
  const release = runRelease(repositoryRoot, ["--patch"], recordingClaude.environment);

  // then
  assert.equal(release.status, 0);
  assert.equal(fs.readFileSync(recordingClaude.callsFile, "utf8"), "plugin validate .\nplugin validate plugins/laminar\n");
});

test("should leave the git history unchanged when the release is written", () => {
  // given
  const repositoryRoot = createReleasedRepository();
  const commitsBefore = runGit(repositoryRoot, ["rev-list", "--all", "--count"]);

  // when
  runRelease(repositoryRoot, ["--patch", "--write", "--no-validate"]);

  // then
  assert.equal(runGit(repositoryRoot, ["rev-list", "--all", "--count"]), commitsBefore);
  assert.equal(runGit(repositoryRoot, ["tag", "--list"]), "");
  assert.equal(runGit(repositoryRoot, ["diff", "--cached", "--name-only"]), "");
});
