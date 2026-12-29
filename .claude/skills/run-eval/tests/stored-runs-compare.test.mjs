import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SCRIPTS = fileURLToPath(new URL("../scripts", import.meta.url));
const PLUGIN_SKILLS = fileURLToPath(new URL("../../../../plugins/laminar/skills", import.meta.url));
const REVIEW_SCRIPT = path.join(PLUGIN_SKILLS, "review/scripts/runReview.mjs");
const SHOP_FILE = "shop/orders.py";
const SHOP_CODE = `import sqlite3


class OrderPayments:
    def __init__(self, connection: sqlite3.Connection):
        self.connection = connection

    def mark_orders_paid(self, order_ids):
        for order_id in order_ids:
            self.save_payment(order_id)

    def save_payment(self, order_id):
        self.connection.execute("update orders set paid = 1 where id = ?", (order_id,))
`;

let workspace;

const inTheWorkspace = (...parts) => path.join(workspace, ...parts);

function writeFile(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function runNode(script, ...words) {
  return spawnSync("node", [script, ...words], { encoding: "utf8", env: { ...process.env, XDG_CACHE_HOME: inTheWorkspace("cache") } });
}

function runOrFail(script, ...words) {
  const finished = runNode(script, ...words);
  assert.equal(finished.status, 0, `${finished.stdout}${finished.stderr}`);
}

function copyWithAChangedLetter(folder, file, copyName) {
  const copy = inTheWorkspace(copyName);
  fs.cpSync(folder, copy, { recursive: true });
  const changedFile = path.join(copy, file);
  const text = fs.readFileSync(changedFile, "utf8");
  fs.writeFileSync(changedFile, text.replace("a", "e"));
  return copy;
}

const compare = (script, ...words) => runNode(path.join(SCRIPTS, script), ...words);

before(() => {
  workspace = fs.mkdtempSync(path.join(os.tmpdir(), "stored-runs-compare-"));
  writeFile(inTheWorkspace("repository", SHOP_FILE), SHOP_CODE);
});

after(() => fs.rmSync(workspace, { recursive: true, force: true }));

test("should name the call when 1 letter of it was changed in a copy of the baseline", () => {
  const engineRuns = inTheWorkspace("engine-runs");
  const engineRun = path.join(engineRuns, "run-001", "run");
  runOrFail(REVIEW_SCRIPT, "extract", "--by-failure", "--run", engineRun, "--repo", inTheWorkspace("repository"), "--files", SHOP_FILE);
  runOrFail(REVIEW_SCRIPT, "plan", "--run", engineRun);
  const baseline = inTheWorkspace("engine-baseline");
  compare("compare-engine.mjs", "--stored", engineRuns, "--out", baseline);
  const callFile = fs.readdirSync(path.join(baseline, "run-001", "run", "calls"))[0];
  const changedBaseline = copyWithAChangedLetter(baseline, path.join("run-001", "run", "calls", callFile), "engine-baseline-changed");

  const unchanged = compare("compare-engine.mjs", "--stored", engineRuns, "--baseline", baseline, "--out", inTheWorkspace("engine-unchanged"));
  const changed = compare("compare-engine.mjs", "--stored", engineRuns, "--baseline", changedBaseline, "--out", inTheWorkspace("engine-changed"));

  assert.equal(unchanged.status, 0, `${unchanged.stdout}${unchanged.stderr}`);
  assert.equal(changed.status, 1);
  assert.ok(changed.stdout.includes(`calls/${callFile}: differs`), changed.stdout);
});
