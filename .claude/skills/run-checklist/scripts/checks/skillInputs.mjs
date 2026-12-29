import { DEFECT } from "../report/CheckReport.mjs";
import { skillFolderNameOf, skillFilePathOf } from "../files/PluginFiles.mjs";
import { readFrontmatter } from "../text/Frontmatter.mjs";
import { listCommandOptions } from "../text/CommandOptions.mjs";

export const skillInputsCheck = {
  name: "skill-inputs",
  classes: {
    "skill-with-no-input-row": DEFECT,
    "skill-input-with-no-row": DEFECT,
    "skill-input-row-stale": DEFECT,
    "skill-input-not-in-description": DEFECT,
  },
  modes: ["file", "all"],

  run({ config, files }, recorder) {
    const { skillsFolder } = config.hostSpec;
    const skillNames = new Set(files.textFilesIn([`${skillsFolder}/*/*.md`]).map((file) => skillFolderNameOf(file.path, skillsFolder)));

    for (const skillName of skillNames) {
      const skill = readSkill(files, `${skillsFolder}/${skillName}`, skillsFolder);
      recorder.countFilesRead(skill.texts.length);

      if (skill.description !== null) {
        reportSkill(skill, config.skillInputs, recorder);
      }
    }
  },
};

function readSkill(files, skillFolder, skillsFolder) {
  const texts = files.textFilesInTheFolder(skillFolder).filter((file) => isDirectMarkdownFile(file.path, skillFolder));
  const skillFilePath = skillFilePathOf(`${skillFolder}/`, skillsFolder);
  const { description } = readFrontmatter(texts.find((file) => file.path === skillFilePath)?.text ?? "").fields;

  return { name: skillFolderNameOf(`${skillFolder}/`, skillsFolder), path: skillFilePath, texts, description: typeof description === "string" ? description : null };
}

function isDirectMarkdownFile(filePath, skillFolder) {
  const nameInTheFolder = filePath.slice(skillFolder.length + 1);

  return nameInTheFolder.endsWith(".md") && !nameInTheFolder.includes("/");
}

function reportSkill(skill, { rowsBySkill, settingOptions }, recorder) {
  const rows = rowsBySkill[skill.name];

  if (rows === undefined) {
    recorder.add(skill.path, "skill-with-no-input-row", `skillInputs.rowsBySkill of the maintainer settings holds no rows for the skill ${skill.name}; add 1 row for each input that it takes`);
    return;
  }

  reportOptionsWithNoRow(skill, new Set([...rows.map((row) => row.input), ...settingOptions]), recorder);

  for (const row of rows) {
    reportRow(skill, row, recorder);
  }
}

function reportOptionsWithNoRow(skill, knownOptions, recorder) {
  for (const text of skill.texts) {
    for (const option of listCommandOptions(text.text).filter((commandOption) => !knownOptions.has(commandOption))) {
      recorder.add(text.path, "skill-input-with-no-row", `the option ${option} has no row; where it names what the skill reads, add a row with the words of the description to skillInputs.rowsBySkill.${skill.name}, else add it to skillInputs.settingOptions`);
    }
  }
}

function reportRow(skill, row, recorder) {
  if (!skill.texts.some((text) => text.text.replace(skill.description, "").includes(row.input))) {
    recorder.add(skill.path, "skill-input-row-stale", `no text of the skill names the input "${row.input}" of its row; remove the row or correct it`);
    return;
  }

  const missingWords = (row.descriptionHolds ?? []).filter((words) => !skill.description.toLowerCase().includes(words.toLowerCase()));

  if (missingWords.length > 0) {
    recorder.add(skill.path, "skill-input-not-in-description", `the skill takes "${row.input}", and its description does not hold: ${missingWords.join(", ")}`);
  }
}
