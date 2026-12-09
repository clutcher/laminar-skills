import { DEFECT } from "../report/CheckReport.mjs";
import { listManifestPaths, listMissingRequiredManifestPaths, readManifestVersions } from "../files/ManifestVersions.mjs";

export const manifestVersionsCheck = {
  name: "manifest-versions",
  classes: { "manifest-versions-differ": DEFECT, "manifest-missing": DEFECT },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const manifests = config.scopes.manifests;

    if (files.mode !== "all" && !files.candidatePaths.some((candidatePath) => listManifestPaths(manifests).includes(candidatePath))) {
      return;
    }

    const readText = (relativePath) => files.textOf(relativePath);
    reportMissingRequiredManifests(listMissingRequiredManifestPaths(manifests, readText), recorder);

    const [referenceVersion, ...comparedVersions] = readManifestVersions(manifests, readText);
    recorder.countFilesRead(comparedVersions.length + 1);

    for (const comparedVersion of comparedVersions.filter((manifestVersion) => manifestVersion.version !== referenceVersion.version)) {
      recorder.add(
        comparedVersion.path,
        "manifest-versions-differ",
        `${comparedVersion.label} names ${comparedVersion.version ?? "no version"}, and ${referenceVersion.label} names ${referenceVersion.version ?? "no version"}`,
      );
    }
  },
};

function reportMissingRequiredManifests(missingManifestPaths, recorder) {
  for (const missingManifestPath of missingManifestPaths) {
    recorder.add(missingManifestPath, "manifest-missing", `${missingManifestPath} does not exist, and scopes.manifests.copilotPlugin.required is true`);
  }
}
