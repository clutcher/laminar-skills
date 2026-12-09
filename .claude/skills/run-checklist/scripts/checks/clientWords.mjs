import { PROJECTS_FOLDER_PATH, projectAliasOf } from "../settings/MaintainerSettings.mjs";
import { DEFECT } from "../report/CheckReport.mjs";
import { lineNumbersHoldingWholeWord, placeOf } from "../text/LineSearch.mjs";

const PROJECT_FOLDERS_PATTERN = `${PROJECTS_FOLDER_PATH}/**`;

export const clientWordsCheck = {
  name: "client-words",
  classes: { "client-word": DEFECT },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    recorder.note(projectsNoteOf(config));

    const leftOutPatterns = [PROJECT_FOLDERS_PATTERN, ...config.scopes.clientWordsLeftOut];
    const scopedFiles = files.textFilesWithIgnoredMaintainerFilesIn(config.scopes.clientWords, leftOutPatterns);
    recorder.countFilesRead(scopedFiles.length);

    for (const file of scopedFiles) {
      for (const clientWord of config.clientWords) {
        for (const lineNumber of lineNumbersHoldingWholeWord(file.text, clientWord.word)) {
          recorder.add(placeOf(file.path, lineNumber), "client-word", `holds a client word of ${clientWord.projectAlias}, ${clientWord.source}`);
        }
      }
    }
  },
};

function projectsNoteOf(config) {
  const registeredProjects = config.projects.filter((project) => project.isRegistered);
  const repositoryCount = registeredProjects.reduce((sum, project) => sum + project.repositories.length, 0);
  const projectsWithoutRepository = config.projects.filter((project) => !project.isRegistered).map(projectAliasOf);
  const notes = [`${registeredProjects.length} projects registered`];

  if (repositoryCount !== registeredProjects.length) {
    notes.push(`${repositoryCount} repositories among them`);
  }

  if (projectsWithoutRepository.length > 0) {
    notes.push(`${projectsWithoutRepository.length} project folder(s) with no git repository at or below their path, whose folder name and words.txt still count: ${projectsWithoutRepository.join("; ")}`);
  }

  if (config.legacyClientWordsFile) {
    notes.push("the legacy words file counts until the cut-over step that deletes it");
  }

  return notes.join(", ");
}
