import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SHARED_SETTINGS_PATH, readSharedSettings } from "../../scripts/settings/MaintainerSettings.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const skillsFolder = path.resolve(here, "../../../../../plugins/laminar/skills");
const skillFolder = path.join(skillsFolder, "code-style");
const conventionCheckFolder = path.join(skillsFolder, "check-conventions");
const repositoryRoot = path.resolve(here, "../../../../..");
const { limits } = readSharedSettings(path.join(repositoryRoot, SHARED_SETTINGS_PATH));
const MAX_SKILL_LINES = limits.codeStyleSkillLines - 1;
const MAX_REFERENCE_LINES = limits.codeStyleReferenceLines;
const MAX_HOOK_CONVENTIONS_CHARACTERS = limits.conventionsCharacters;

function linesOf(file) {
  return fs.readFileSync(file, "utf8").replace(/\n$/, "").split("\n");
}

function markdownFilesIn(folder, root = skillFolder) {
  return fs.readdirSync(path.join(root, folder))
    .filter((name) => name.endsWith(".md"))
    .map((name) => path.join(root, folder, name));
}

function shortSkillFiles() {
  return [path.join(skillFolder, "SKILL.md"), path.join(conventionCheckFolder, "SKILL.md")];
}

function shortReferenceFiles() {
  return [...markdownFilesIn("references"), ...markdownFilesIn("conventions"), ...markdownFilesIn("references", conventionCheckFolder)];
}

function frontmatterOf(file) {
  const lines = linesOf(file);
  const end = lines.indexOf("---", 1);
  return lines.slice(1, end);
}

test("should keep the skill file under the skill line limit when the core grows", () => {
  // given
  const skillFiles = shortSkillFiles();

  // when
  const longSkillFiles = skillFiles.filter((file) => linesOf(file).length > MAX_SKILL_LINES).map((file) => path.relative(skillsFolder, file));

  // then
  assert.deepEqual(longSkillFiles, []);
});

test("should keep every reference and conventions file at or under the reference line limit when a rule is added", () => {
  // given
  const files = shortReferenceFiles();

  // when
  const longFiles = files.filter((file) => linesOf(file).length > MAX_REFERENCE_LINES).map((file) => path.basename(file));

  // then
  assert.deepEqual(longFiles, []);
});

test("should open every file of the skill with a table of contents when it holds sections", () => {
  // given
  const files = [...shortSkillFiles(), ...shortReferenceFiles()];

  // when
  const filesWithoutContents = files
    .filter((file) => linesOf(file).filter((line) => line.startsWith("## ")).length > 1)
    .filter((file) => !linesOf(file).slice(0, 15).some((line) => line.startsWith("Contents:")))
    .map((file) => path.basename(file));

  // then
  assert.deepEqual(filesWithoutContents, []);
});

test("should keep the frontmatter values free of a colon and space when they are written unquoted", () => {
  // given
  const skillFiles = [...shortSkillFiles(), path.join(skillsFolder, "review/SKILL.md")];

  // when
  const brokenLines = skillFiles.flatMap(frontmatterOf).filter((line) => {
    const value = line.slice(line.indexOf(":") + 1).trim();
    return !value.startsWith("\"") && !value.startsWith("'") && value.includes(": ");
  });

  // then
  assert.deepEqual(brokenLines, []);
});

test("should keep every conventions file small enough for the hook to add it whole when a rule is added", () => {
  // given
  const conventionsFiles = markdownFilesIn("conventions");

  // when
  const filesTooLongForTheHook = conventionsFiles
    .filter((file) => fs.readFileSync(file, "utf8").length > MAX_HOOK_CONVENTIONS_CHARACTERS)
    .map((file) => path.basename(file));

  // then
  assert.deepEqual(filesTooLongForTheHook, []);
});
