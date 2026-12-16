import { ADVISORY, DEFECT } from "../report/CheckReport.mjs";
import { agentFilePathsOf, skillFilesPatternOf, skillFolderNameOf } from "../files/PluginFiles.mjs";
import { characterCountOf, readFrontmatter } from "../text/Frontmatter.mjs";
import { placeOf } from "../text/LineSearch.mjs";

const SKILL_DESCRIPTION_CLASSES = {
  empty: "skill-description-empty",
  tooLong: "skill-description-too-long",
  nearTheLimit: "skill-description-near-the-limit",
  consequence: "the host drops the skill",
};
const COPILOT_MANIFEST_DESCRIPTION_CLASSES = {
  empty: "copilot-manifest-description-empty",
  tooLong: "copilot-manifest-description-too-long",
  nearTheLimit: "copilot-manifest-description-near-the-limit",
  consequence: "the Copilot install may refuse the manifest",
};

export const frontmatterCheck = {
  name: "frontmatter",
  classes: {
    "frontmatter-missing": DEFECT,
    "frontmatter-does-not-parse": DEFECT,
    "description-not-a-string": DEFECT,
    "skill-name-differs-from-folder": DEFECT,
    "skill-name-out-of-pattern": DEFECT,
    "skill-name-too-long": DEFECT,
    "skill-description-empty": DEFECT,
    "skill-description-too-long": DEFECT,
    "skill-description-near-the-limit": ADVISORY,
    "skill-compatibility-too-long": DEFECT,
    "copilot-manifest-description-empty": DEFECT,
    "copilot-manifest-description-too-long": DEFECT,
    "copilot-manifest-description-near-the-limit": ADVISORY,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const { hostSpec } = config;
    const skillFiles = skillFilesToCheck(hostSpec, files, config.shipped.notShipped);
    const agentFiles = agentFilesToCheck(config.scopes.manifests.plugin, files);
    const copilotManifestFiles = copilotManifestFilesToCheck(config.scopes.manifests.copilotPlugin.path, files);
    recorder.countFilesRead(skillFiles.length + agentFiles.length + copilotManifestFiles.length);

    for (const skillFile of skillFiles) {
      const fields = parsedFieldsOf(skillFile, recorder);

      if (fields) {
        reportSkillFields(skillFile.path, skillFile.skillsFolder, fields, hostSpec, recorder);
      }
    }

    for (const agentFile of agentFiles) {
      const fields = parsedFieldsOf(agentFile, recorder);

      if (fields && typeof fields.description !== "string") {
        reportDescriptionNotAString(agentFile.path, fields.description, recorder);
      }
    }

    for (const copilotManifestFile of copilotManifestFiles) {
      reportCopilotManifestDescription(copilotManifestFile, hostSpec, recorder);
    }
  },
};

function skillFilesToCheck(hostSpec, files, notShippedPatterns) {
  const pluginSkillFiles = files.textFilesIn([skillFilesPatternOf(hostSpec.skillsFolder)], notShippedPatterns)
    .map((skillFile) => ({ ...skillFile, skillsFolder: hostSpec.skillsFolder }));
  const maintainerSkillFiles = [...files.textFilesWithIgnoredMaintainerFilesIn([skillFilesPatternOf(hostSpec.maintainerSkillsFolder)])]
    .map((skillFile) => ({ ...skillFile, skillsFolder: hostSpec.maintainerSkillsFolder }));

  return [...pluginSkillFiles, ...maintainerSkillFiles];
}

function copilotManifestFilesToCheck(copilotManifestPath, files) {
  if (!files.candidatePaths.includes(copilotManifestPath)) {
    return [];
  }

  const copilotManifestText = files.textOf(copilotManifestPath);

  return copilotManifestText === null ? [] : [{ path: copilotManifestPath, text: copilotManifestText }];
}

function reportCopilotManifestDescription(copilotManifestFile, hostSpec, recorder) {
  const description = JSON.parse(copilotManifestFile.text).description;

  if (typeof description === "string") {
    reportDescriptionLength(copilotManifestFile.path, description, hostSpec, COPILOT_MANIFEST_DESCRIPTION_CLASSES, recorder);
  } else {
    reportDescriptionNotAString(copilotManifestFile.path, description, recorder);
  }
}

function agentFilesToCheck(pluginManifestPath, files) {
  const pluginManifestText = files.textOf(pluginManifestPath);

  if (pluginManifestText === null) {
    return [];
  }

  const candidatePaths = new Set(files.candidatePaths);

  return agentFilePathsOf(pluginManifestPath, pluginManifestText)
    .filter((agentPath) => candidatePaths.has(agentPath))
    .map((agentPath) => ({ path: agentPath, text: files.textOf(agentPath) }))
    .filter((agentFile) => agentFile.text !== null);
}

function parsedFieldsOf(file, recorder) {
  const frontmatter = readFrontmatter(file.text);

  if (!frontmatter.found) {
    recorder.add(file.path, "frontmatter-missing", "holds no frontmatter between 2 --- lines at its top; the host drops the file");
    return null;
  }

  for (const error of frontmatter.errors) {
    recorder.add(placeOf(file.path, error.lineNumber), "frontmatter-does-not-parse", `the frontmatter fails a strict YAML parser: ${error.message}; quote a value that holds ": "`);
  }

  return frontmatter.errors.length === 0 ? frontmatter.fields : null;
}

function reportDescriptionNotAString(filePath, description, recorder) {
  recorder.add(filePath, "description-not-a-string", `the description parses as ${JSON.stringify(description) ?? "nothing"}, not as 1 string`);
}

function reportSkillFields(skillPath, skillsFolder, fields, hostSpec, recorder) {
  reportSkillName(skillPath, skillsFolder, fields.name, hostSpec, recorder);

  if (typeof fields.description === "string") {
    reportDescriptionLength(skillPath, fields.description, hostSpec, SKILL_DESCRIPTION_CLASSES, recorder);
  } else {
    reportDescriptionNotAString(skillPath, fields.description, recorder);
  }

  reportSkillCompatibility(skillPath, fields.compatibility, hostSpec, recorder);
}

function reportSkillName(skillPath, skillsFolder, name, hostSpec, recorder) {
  const folderName = skillFolderNameOf(skillPath, skillsFolder);

  if (name !== folderName) {
    recorder.add(skillPath, "skill-name-differs-from-folder", `the name ${JSON.stringify(name) ?? "is missing and"} differs from the folder name "${folderName}"; the host drops the skill`);
  }

  if (!new RegExp(hostSpec.namePattern).test(String(name))) {
    recorder.add(skillPath, "skill-name-out-of-pattern", `the name ${JSON.stringify(name) ?? "is missing and"} does not match ${hostSpec.namePattern}; the host drops the skill`);
  }

  if (characterCountOf(String(name)) > hostSpec.nameCharacters) {
    recorder.add(skillPath, "skill-name-too-long", `the name holds ${characterCountOf(String(name))} characters, over ${hostSpec.nameCharacters}; the host drops the skill`);
  }
}

function reportDescriptionLength(filePath, description, hostSpec, descriptionClasses, recorder) {
  const descriptionCharacters = characterCountOf(description);

  if (descriptionCharacters === 0) {
    recorder.add(filePath, descriptionClasses.empty, `the description is empty; ${descriptionClasses.consequence}`);
  } else if (descriptionCharacters > hostSpec.descriptionCharacters) {
    recorder.add(filePath, descriptionClasses.tooLong, `the description holds ${descriptionCharacters} characters, over ${hostSpec.descriptionCharacters}; ${descriptionClasses.consequence}`);
  } else if (descriptionCharacters > hostSpec.descriptionAdvisoryCharacters) {
    recorder.add(filePath, descriptionClasses.nearTheLimit, `the description holds ${descriptionCharacters} characters, over ${hostSpec.descriptionAdvisoryCharacters} and close to the limit of ${hostSpec.descriptionCharacters}`);
  }
}

function reportSkillCompatibility(skillPath, compatibility, hostSpec, recorder) {
  if (compatibility === undefined) {
    return;
  }

  const compatibilityCharacters = characterCountOf(String(compatibility));

  if (compatibilityCharacters > hostSpec.compatibilityCharacters) {
    recorder.add(skillPath, "skill-compatibility-too-long", `the compatibility field holds ${compatibilityCharacters} characters, over ${hostSpec.compatibilityCharacters}`);
  }
}
