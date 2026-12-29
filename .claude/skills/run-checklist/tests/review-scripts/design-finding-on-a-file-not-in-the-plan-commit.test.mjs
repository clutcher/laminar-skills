import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const RENTALS_FOLDER = "src/main/java/rentals";
const FEE_TABLE_FILE = `${RENTALS_FOLDER}/LateFeeTable.java`;
const MOVED_FEE_TABLE_FILE = `${RENTALS_FOLDER}/fees/LateFeeTable.java`;
const RETURN_DESK_FILE = `${RENTALS_FOLDER}/ReturnDesk.java`;

const runGit = (repositoryRoot, words) => spawnSync("git", ["-c", "user.name=Rental Clerk", "-c", "user.email=clerk@rentals.example", ...words], { cwd: repositoryRoot, encoding: "utf8" });

const writeFile = (repositoryRoot, file, text) => {
  fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, file), text);
};

// The bike rental at the plan commit of plan 3: an earlier committed group deleted or moved LateFeeTable.java, and ReturnDesk.java stays.
const createRentalRepository = feeTableFile => {
  const repositoryRoot = createTemporaryFolder("design-rental-repo-");
  runGit(repositoryRoot, ["init", "-q"]);
  writeFile(repositoryRoot, RETURN_DESK_FILE, "package rentals;\npublic class ReturnDesk {\n  public int closeRental(int daysLate) { return daysLate * 2; }\n}\n");
  if (feeTableFile) writeFile(repositoryRoot, feeTableFile, "package rentals.fees;\npublic class LateFeeTable {\n  public int lookUpFee(int daysLate) { int f = daysLate * 2; return f; }\n}\n");
  runGit(repositoryRoot, ["add", "-A"]);
  runGit(repositoryRoot, ["commit", "-q", "-m", "the plan commit"]);
  return repositoryRoot;
};

const createClass = (file, name, methodName) => ({ file, name, group: 1, methods: [{ visibility: "public", name: methodName, returns: "int", parameters: [{ name: "daysLate", type: "int" }], body: "return daysLate * 2;" }] });

// The carried model of plan 3: a moved file is modified at its new path and holds no oldPath, and a deleted file left the model.
const createModel = feeTableFile => ({
  version: 1,
  folders: [
    { path: RENTALS_FOLDER, kind: "modified", innerAbstractions: [{ name: "ReturnDesk.java", kind: "modified" }] },
    ...(feeTableFile ? [{ path: path.posix.dirname(feeTableFile), kind: "modified", innerAbstractions: [{ name: path.posix.basename(feeTableFile), kind: "modified" }] }] : []),
  ],
  classes: [createClass(RETURN_DESK_FILE, "ReturnDesk", "closeRental"), ...(feeTableFile ? [createClass(feeTableFile, "LateFeeTable", "lookUpFee")] : [])],
  decisions: { stops: [] },
});

// The finding of the run folder on the variable in LateFeeTable#lookUpFee, at the path the file had before the committed group.
const FINDING_ON_THE_OLD_FEE_TABLE = { number: 4, check: "S5", displayName: "f in LateFeeTable#lookUpFee", scale: "variable", file: FEE_TABLE_FILE, group: null, testCode: false };

const runPlanMigration = ({ repositoryRoot, model, withRepo = true }) => {
  const folder = createTemporaryFolder("design-rental-results-");
  const modelPath = path.join(folder, "design-model.json");
  const findingsPath = path.join(folder, "findings.json");
  fs.writeFileSync(modelPath, JSON.stringify(model, null, 2));
  fs.writeFileSync(findingsPath, JSON.stringify([FINDING_ON_THE_OLD_FEE_TABLE], null, 2));
  const words = ["--model", modelPath, "--out", path.join(folder, "migration.md"), "--findings", findingsPath, ...(withRepo ? ["--repo", repositoryRoot] : [])];
  const planned = spawnSync(process.execPath, [path.join(scripts, "planMigration.mjs"), ...words], { encoding: "utf8" });
  return { planned, migration: fs.existsSync(path.join(folder, "migration.md")) ? fs.readFileSync(path.join(folder, "migration.md"), "utf8") : "" };
};

test("should give a finding on a file that an earlier committed group deleted the no-step line that the file is not in the plan commit", () => {
  // given
  const repositoryRoot = createRentalRepository(null);

  // when
  const { planned, migration } = runPlanMigration({ repositoryRoot, model: createModel(null) });

  // then
  assert.equal(planned.status, 0, planned.stdout + planned.stderr);
  assert.match(planned.stdout, new RegExp(`^no step\\t4\\tS5\\tf in LateFeeTable#lookUpFee\\t${FEE_TABLE_FILE} is not in the plan commit$`, "m"));
  assert.match(migration, new RegExp(`^- finding 4: S5 on f in LateFeeTable#lookUpFee: ${FEE_TABLE_FILE} is not in the plan commit$`, "m"));
  assert.doesNotMatch(planned.stdout, /finding-without-group/);
});

test("should give a finding at the old path of a file that an earlier committed group moved the no-step line that the file is not in the plan commit", () => {
  // given
  const repositoryRoot = createRentalRepository(MOVED_FEE_TABLE_FILE);

  // when
  const { planned } = runPlanMigration({ repositoryRoot, model: createModel(MOVED_FEE_TABLE_FILE) });

  // then
  assert.equal(planned.status, 0, planned.stdout + planned.stderr);
  assert.match(planned.stdout, new RegExp(`^no step\\t4\\tS5\\tf in LateFeeTable#lookUpFee\\t${FEE_TABLE_FILE} is not in the plan commit$`, "m"));
});

test("should keep the defect finding-without-group on a file the plan commit lacks where no repository is given", () => {
  // given
  const repositoryRoot = createRentalRepository(null);

  // when
  const { planned } = runPlanMigration({ repositoryRoot, model: createModel(null), withRepo: false });

  // then
  assert.equal(planned.status, 1, planned.stdout + planned.stderr);
  assert.match(planned.stdout, /^defect\tfinding-without-group\tfinding 4: S5 on f in LateFeeTable#lookUpFee stands in src\/main\/java\/rentals\/LateFeeTable.java/m);
});
