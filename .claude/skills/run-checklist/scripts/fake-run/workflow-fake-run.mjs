import fs from "node:fs";
import path from "node:path";
import { listMissingRequiredManifestPaths, readManifestVersions } from "../files/ManifestVersions.mjs";
import { check, MAINTAINER_CONFIG, REPO } from "./fake-run-setup.mjs";

const readRepositoryTextOrNull = relativePath => (fs.existsSync(path.join(REPO, relativePath)) ? fs.readFileSync(path.join(REPO, relativePath), "utf8") : null);
const manifestVersions = readManifestVersions(MAINTAINER_CONFIG.scopes.manifests, readRepositoryTextOrNull);
const missingRequiredManifestPaths = listMissingRequiredManifestPaths(MAINTAINER_CONFIG.scopes.manifests, readRepositoryTextOrNull);
check("the Claude Code manifest, the laminar entry of marketplace.json and the Copilot manifest, where it exists, name the same version",
  Boolean(manifestVersions[0].version) && manifestVersions.every(manifestVersion => manifestVersion.version === manifestVersions[0].version)
  && missingRequiredManifestPaths.length === 0,
  [...manifestVersions.map(manifestVersion => `${manifestVersion.label} ${manifestVersion.version || "(none)"}`), ...missingRequiredManifestPaths.map(missingPath => `${missingPath} missing and required`)].join(", "));

await import("./agent-bodies-check.mjs");
await import("./skill-texts-check.mjs");
await import("./code-review-fake-run.mjs");
await import("./writers-fake-run.mjs");
await import("./ask-fake-run.mjs");
