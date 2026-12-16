import { DEFECT } from "../report/CheckReport.mjs";
import { placeOf } from "../text/LineSearch.mjs";

const HOME_ROOTS = "(?:home|Users)";
const NAME = "[A-Za-z0-9._-]+";
const UNIX_HOME_PATH = new RegExp(`(?:^|[^A-Za-z0-9_.~-])/${HOME_ROOTS}/${NAME}/`);
const WINDOWS_HOME_PATH = new RegExp(`[A-Za-z]:\\\\{1,2}Users\\\\{1,2}${NAME}\\\\`);

export const homePathsCheck = {
  name: "home-paths",
  classes: { "home-path": DEFECT },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    let fileCount = 0;

    for (const file of files.textFilesWithIgnoredMaintainerFilesIn(config.scopes.homePaths, config.scopes.homePathsLeftOut)) {
      fileCount += 1;

      file.text.split("\n").forEach((line, index) => {
        const reason = getHomePathReason(line, config.home);

        if (reason) {
          recorder.add(placeOf(file.path, index + 1), "home-path", reason);
        }
      });
    }

    recorder.countFilesRead(fileCount);
  },
};

function getHomePathReason(line, homeFolder) {
  if (homeFolder && homeFolder.length > 1 && line.includes(homeFolder)) {
    return "names the home folder of the person who runs the check, which no other clone has";
  }

  if (UNIX_HOME_PATH.test(line) || WINDOWS_HOME_PATH.test(line)) {
    return "names a path under a home folder, which no other clone has; write the path from the repository root or build it at run time";
  }

  return null;
}
