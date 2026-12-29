import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ADVISORY, DEFECT } from "../report/CheckReport.mjs";
import { placeOf } from "../text/LineSearch.mjs";
import { listCodeSpansOfTheLines, listCommandsOfTheSpan } from "../text/MaintainerCommands.mjs";
import { knowsTheOption } from "../text/ScriptOptions.mjs";

const TEXT_FILES = [".claude/skills/*/SKILL.md", ".claude/skills/*/references/**/*.md", ".claude/skills/**/README.md", ".claude/rules/**/*.md", "AGENTS.md"];

const TEXT_FILES_LEFT_OUT = [".claude/skills/*/tests/**", "**/node_modules/**"];

const REPOSITORY_PATH_START = /^(\.claude|\.claude-plugin|\.github|plugins|docs|_bmad|_bmad-output)\//;

const SKILL_PATH_START = /^(scripts|references|data|tests)\//;

const PLACEHOLDER = /[<>*?{}$…|]|\.\.\.|\bNNN\b|\bN\b/;

const SKILL_FOLDER = /^\.claude\/skills\/[^/]+/;

const LINE_SUFFIX = /(:\d+(-\d+)?|#\S*)$/;

export const maintainerTextCheck = {
  name: "maintainer-text",
  classes: {
    "stale-path": DEFECT,
    "stale-script": DEFECT,
    "stale-option": DEFECT,
    "path-not-found": ADVISORY,
    "script-not-found": ADVISORY,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const textFiles = files.textFilesIn(TEXT_FILES, TEXT_FILES_LEFT_OUT);
    recorder.countFilesRead(textFiles.length);

    for (const file of textFiles) {
      for (const { span, lineNumber } of listCodeSpansOfTheLines(file.text)) {
        const reader = { root: config.repositoryRoot, filePath: file.path, place: placeOf(file.path, lineNumber), recorder };
        const commands = listCommandsOfTheSpan(span);
        if (commands.length === 0) reportAStalePath(span, reader);
        for (const command of commands) reportAStaleCommand(command, reader);
      }
    }
  },
};

const listBaseFolders = (root, filePath) => [root, path.join(root, path.dirname(filePath)), path.join(root, filePath.match(SKILL_FOLDER)?.[0] ?? "")];

const findTheFile = (given, { root, filePath }) => listBaseFolders(root, filePath).map(folder => path.resolve(folder, given)).find(candidate => fs.existsSync(candidate));

function isIgnoredByGit(root, given) {
  try {
    execFileSync("git", ["check-ignore", "--quiet", "--", given], { cwd: root, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function isASurePath(given, root) {
  return REPOSITORY_PATH_START.test(given) && !given.endsWith("/") && !isIgnoredByGit(root, given);
}

function reportAStalePath(span, reader) {
  const given = span.replace(LINE_SUFFIX, "");
  if (/\s/.test(given) || PLACEHOLDER.test(given)) return;
  if (!REPOSITORY_PATH_START.test(given) && !SKILL_PATH_START.test(given)) return;
  if (findTheFile(given, reader) !== undefined) return;
  const className = isASurePath(given, reader.root) ? "stale-path" : "path-not-found";
  reader.recorder.add(reader.place, className, `the path ${given} does not exist`);
}

function reportAStaleCommand({ script, options }, reader) {
  if (PLACEHOLDER.test(script)) return;
  const scriptFile = findTheFile(script, reader);
  if (scriptFile === undefined) {
    const className = isASurePath(script, reader.root) ? "stale-script" : "script-not-found";
    reader.recorder.add(reader.place, className, `the command names the script ${script}, which does not exist`);
    return;
  }
  for (const option of options.filter(each => !knowsTheOption(scriptFile, each))) {
    reader.recorder.add(reader.place, "stale-option", `the script ${script} does not know the option ${option}`);
  }
}
