export function listManifestPaths(manifests) {
  return [manifests.plugin, manifests.marketplace, manifests.copilotPlugin.path];
}

export function readManifestVersions(manifests, readText) {
  const requiredVersions = [
    { path: manifests.plugin, label: manifests.plugin, version: versionOf(readText(manifests.plugin)) },
    {
      path: manifests.marketplace,
      label: `the ${manifests.marketplaceEntry} entry of ${manifests.marketplace}`,
      version: marketplaceEntryVersionOf(readText(manifests.marketplace), manifests.marketplaceEntry),
    },
  ];
  const copilotManifestPath = manifests.copilotPlugin.path;
  const copilotManifestText = readText(copilotManifestPath);

  if (copilotManifestText === null) {
    return requiredVersions;
  }

  return [...requiredVersions, { path: copilotManifestPath, label: copilotManifestPath, version: versionOf(copilotManifestText) }];
}

export function listMissingRequiredManifestPaths(manifests, readText) {
  const copilotManifest = manifests.copilotPlugin;

  if (!copilotManifest.required) {
    return [];
  }

  return readText(copilotManifest.path) === null ? [copilotManifest.path] : [];
}

function versionOf(manifestText) {
  return manifestText === null ? undefined : JSON.parse(manifestText).version;
}

function marketplaceEntryVersionOf(marketplaceText, entryName) {
  if (marketplaceText === null) {
    return undefined;
  }

  return JSON.parse(marketplaceText).plugins?.find((plugin) => plugin.name === entryName)?.version;
}
