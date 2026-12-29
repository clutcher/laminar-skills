import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { MIGRATION_STAGES, listMigrationSteps } = await import(path.join(scripts, "migration/MigrationSteps.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));
const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));

const GIT_FILE = "src/main/vcs/git.py";

const SYNC_FILE = "src/main/vcs/sync.py";

const GIT_TEXT = 'class Git:\n    def fetch(self, remote: str) -> None:\n        pass\n\n    @classmethod\n    def create(cls, path: str) -> "Git":\n        return cls()\n\n    @staticmethod\n    def strip_branch_ref(ref: str) -> str:\n        return ref\n';

const SYNC_TEXT = "class Sync:\n    def run(self, git: Git) -> None:\n        git.fetch(self.remote)\n";

const createRepository = filesByPath => {
  const repositoryRoot = createTemporaryFolder("design-python-receiver-");
  for (const [file, text] of Object.entries(filesByPath)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return repositoryRoot;
};

const createMethod = (name, parameters, returns = "") => ({ name, returns, parameters: parameters.map(([parameterName, type]) => ({ name: parameterName, type })) });

const FETCH = createMethod("fetch", [["remote", "str"]]);

const CREATE = createMethod("create", [["path", "str"]]);

const STRIP_BRANCH_REF = createMethod("strip_branch_ref", [["ref", "str"]]);

test("should match a Python signature whose parameters hold the receiver the model leaves out", () => {
  // given
  const tree = readCurrentTree(createRepository({ [GIT_FILE]: GIT_TEXT }));

  // then
  for (const method of [FETCH, CREATE, STRIP_BRANCH_REF]) {
    assert.equal(tree.holdsTheSignature(GIT_FILE, method), true, method.name);
    assert.equal(tree.holdsTheTypesOfTheSignature(GIT_FILE, method), true, method.name);
  }
});

test("should not match a Python method whose model lists an extra parameter", () => {
  // given
  const tree = readCurrentTree(createRepository({ [GIT_FILE]: GIT_TEXT }));
  const fetchWithAnExtra = createMethod("fetch", [["remote", "str"], ["depth", "int"]]);
  const fetchWithTheReceiver = createMethod("fetch", [["self", "Git"], ["remote", "str"]]);

  // then
  assert.equal(tree.holdsTheSignature(GIT_FILE, fetchWithAnExtra), false);
  assert.equal(tree.holdsTheTypesOfTheSignature(GIT_FILE, fetchWithAnExtra), false);
  assert.equal(tree.holdsTheSignature(GIT_FILE, createMethod("fetch", [["remote", "str"], ["branch", "str"]])), false);
  assert.equal(tree.holdsTheSignature(GIT_FILE, createMethod("fetch", [])), false);
  assert.equal(fetchWithTheReceiver.parameters.length, 2);
});

test("should keep a first parameter named self in a file of another language", () => {
  // given
  const tree = readCurrentTree(createRepository({ "src/Git.java": "class Git { void fetch(String self, String remote) {} }" }));

  // then
  assert.equal(tree.holdsTheSignature("src/Git.java", FETCH), false);
});

const createGitModel = () => ({
  version: 1,
  folders: [{ path: "src/main/vcs", kind: "modified", innerAbstractions: [{ name: "git.py", kind: "modified" }, { name: "sync.py", kind: "modified" }] }],
  classes: [
    { file: GIT_FILE, kindWord: "class", name: "Git", zone: "out", exposed: false, group: 1,
      methods: [{ visibility: "public", name: "fetch", parameters: [{ name: "remote", type: "str" }], returns: "None", body: "self.client.fetch(remote)" }] },
    { file: SYNC_FILE, kindWord: "class", name: "Sync", zone: "out", exposed: false, group: 1,
      methods: [{ visibility: "public", name: "run", parameters: [{ name: "git", type: "Git" }], returns: "None", calls: ["Git#fetch"], body: "git.fetch(self.remote)" }] },
  ],
  decisions: { tests: { unit: [], integration: [] } },
});

test("should plan no step that updates callers when only the body of a Python instance method changes", () => {
  // given
  const model = createDesignModel(createGitModel());

  // when
  const steps = listMigrationSteps(model, readCurrentTree(createRepository({ [GIT_FILE]: GIT_TEXT, [SYNC_FILE]: SYNC_TEXT })));

  // then
  const changedSteps = steps.filter(step => step.stage === MIGRATION_STAGES.CHANGED_MEMBERS);
  assert.ok(changedSteps.length > 0);
  assert.deepEqual(changedSteps.find(step => step.says.includes(" of Git ")).files, [GIT_FILE]);
  assert.ok(changedSteps.every(step => !step.says.includes("updates the callers")));
});

test("should plan the caller update when a Python instance method gains a parameter", () => {
  // given
  const given = createGitModel();
  given.classes[0].methods[0].parameters.push({ name: "depth", type: "int" });

  // when
  const steps = listMigrationSteps(createDesignModel(given), readCurrentTree(createRepository({ [GIT_FILE]: GIT_TEXT, [SYNC_FILE]: SYNC_TEXT })));

  // then
  assert.ok(steps.some(step => step.stage === MIGRATION_STAGES.CHANGED_MEMBERS && step.files.includes(SYNC_FILE)));
});

const checkTheGitModel = (parameters, repositoryRoot) => {
  const given = createGitModel();
  const fetch = given.classes[0].methods[0];
  delete fetch.body;
  fetch.unchanged = true;
  fetch.parameters = parameters;
  return checkDesignModel(createDesignModel(given), repositoryRoot, null, []);
};

test("should not report a Python instance method marked unchanged as changed, and report it when the model lists an extra parameter", () => {
  // given
  const repositoryRoot = createRepository({ [GIT_FILE]: GIT_TEXT, [SYNC_FILE]: SYNC_TEXT });

  // when
  const sameResult = checkTheGitModel([{ name: "remote", type: "str" }], repositoryRoot);
  const extraResult = checkTheGitModel([{ name: "remote", type: "str" }, { name: "depth", type: "int" }], repositoryRoot);

  // then
  assert.equal(sameResult.defects.find(defect => defect.code === "method-changed-but-marked-unchanged"), undefined);
  assert.ok(extraResult.defects.some(defect => defect.code === "method-changed-but-marked-unchanged"));
});
