import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";

const PLUGIN_MANIFEST = "plugins/laminar/.claude-plugin/plugin.json";
const COPILOT_MANIFEST = "plugins/laminar/plugin.json";
const MARKETPLACE_MANIFEST = ".claude-plugin/marketplace.json";
const RELEASED_VERSION = "0.71.1";
const PREVIOUS_VERSION = "0.71.0";

function manifestsWithVersions(repository, { pluginVersion, marketplaceVersion, copilotVersion }) {
  repository
    .writeFile(PLUGIN_MANIFEST, JSON.stringify({ name: "laminar", version: pluginVersion }))
    .writeFile(MARKETPLACE_MANIFEST, JSON.stringify({ name: "laminar-skills", plugins: [{ name: "laminar", version: marketplaceVersion, source: "./plugins/laminar" }] }));

  if (copilotVersion !== undefined) {
    repository.writeFile(COPILOT_MANIFEST, JSON.stringify({ name: "laminar", version: copilotVersion, extensions: { "com.github.copilot": {} } }));
  }

  return repository;
}

test("should report nothing when the 3 manifests name the same version", (context) => {
  // given
  const repository = manifestsWithVersions(new FixtureRepository(), { pluginVersion: RELEASED_VERSION, marketplaceVersion: RELEASED_VERSION, copilotVersion: RELEASED_VERSION });
  context.after(() => repository.remove());

  // when
  const result = repository.check("manifest-versions");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when a version bump moved only the Claude Code manifest", (context) => {
  // given
  const repository = manifestsWithVersions(new FixtureRepository(), { pluginVersion: RELEASED_VERSION, marketplaceVersion: PREVIOUS_VERSION, copilotVersion: PREVIOUS_VERSION });
  context.after(() => repository.remove());

  // when
  const result = repository.check("manifest-versions", ["--file", `${repository.repositoryRoot}/${PLUGIN_MANIFEST}`]);

  // then
  assert.deepEqual(result.places, [`${MARKETPLACE_MANIFEST} manifest-versions-differ`, `${COPILOT_MANIFEST} manifest-versions-differ`]);
  assert.equal(result.exitCode, 1);
});

test("should report a defect naming both files and versions when only the marketplace entry is behind", (context) => {
  // given
  const repository = manifestsWithVersions(new FixtureRepository(), { pluginVersion: RELEASED_VERSION, marketplaceVersion: PREVIOUS_VERSION, copilotVersion: RELEASED_VERSION });
  context.after(() => repository.remove());

  // when
  const result = repository.check("manifest-versions");

  // then
  assert.deepEqual(result.places, [`${MARKETPLACE_MANIFEST} manifest-versions-differ`]);
  assert.equal(result.items[0].message, `the laminar entry of ${MARKETPLACE_MANIFEST} names ${PREVIOUS_VERSION}, and ${PLUGIN_MANIFEST} names ${RELEASED_VERSION}`);
});

test("should report a defect naming both files and versions when only the Copilot manifest is behind", (context) => {
  // given
  const repository = manifestsWithVersions(new FixtureRepository(), { pluginVersion: RELEASED_VERSION, marketplaceVersion: RELEASED_VERSION, copilotVersion: PREVIOUS_VERSION });
  context.after(() => repository.remove());

  // when
  const result = repository.check("manifest-versions", ["--file", `${repository.repositoryRoot}/${COPILOT_MANIFEST}`]);

  // then
  assert.deepEqual(result.places, [`${COPILOT_MANIFEST} manifest-versions-differ`]);
  assert.equal(result.items[0].message, `${COPILOT_MANIFEST} names ${PREVIOUS_VERSION}, and ${PLUGIN_MANIFEST} names ${RELEASED_VERSION}`);
  assert.equal(result.exitCode, 1);
});

test("should report a defect on the 2 other manifests when only the Claude Code manifest is behind", (context) => {
  // given
  const repository = manifestsWithVersions(new FixtureRepository(), { pluginVersion: PREVIOUS_VERSION, marketplaceVersion: RELEASED_VERSION, copilotVersion: RELEASED_VERSION });
  context.after(() => repository.remove());

  // when
  const result = repository.check("manifest-versions");

  // then
  assert.deepEqual(result.places, [`${MARKETPLACE_MANIFEST} manifest-versions-differ`, `${COPILOT_MANIFEST} manifest-versions-differ`]);
});

function requireCopilotManifest(config) {
  config.scopes.manifests.copilotPlugin.required = true;
  return config;
}

function leaveCopilotManifestOptional(config) {
  config.scopes.manifests.copilotPlugin.required = false;
  return config;
}

test("should report nothing when the Copilot manifest does not exist, the config does not require it and the 2 others agree", (context) => {
  // given
  const repository = manifestsWithVersions(new FixtureRepository(), { pluginVersion: PREVIOUS_VERSION, marketplaceVersion: PREVIOUS_VERSION }).writeConfig(leaveCopilotManifestOptional);
  context.after(() => repository.remove());

  // when
  const result = repository.check("manifest-versions");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect naming the Copilot manifest when the config requires it and it does not exist", (context) => {
  // given
  const repository = manifestsWithVersions(new FixtureRepository(), { pluginVersion: RELEASED_VERSION, marketplaceVersion: RELEASED_VERSION }).writeConfig(requireCopilotManifest);
  context.after(() => repository.remove());

  // when
  const result = repository.check("manifest-versions");

  // then
  assert.deepEqual(result.places, [`${COPILOT_MANIFEST} manifest-missing`]);
  assert.match(result.items[0].message, new RegExp(`^${COPILOT_MANIFEST} does not exist`));
  assert.equal(result.exitCode, 1);
});

test("should report nothing when the config requires the Copilot manifest and it exists with the same version", (context) => {
  // given
  const repository = manifestsWithVersions(new FixtureRepository(), { pluginVersion: RELEASED_VERSION, marketplaceVersion: RELEASED_VERSION, copilotVersion: RELEASED_VERSION }).writeConfig(requireCopilotManifest);
  context.after(() => repository.remove());

  // when
  const result = repository.check("manifest-versions");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});
