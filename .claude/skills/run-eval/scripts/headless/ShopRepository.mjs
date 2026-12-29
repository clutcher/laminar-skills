import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const SHOP_FOLDER = "shop";

const WORKING_FOLDER = "start";

const REMOTE_FOLDER = "remote.git";

const DEFAULT_BRANCH = "main";

const CHANGE_BRANCH = "cancel-an-order";

const CODE_FOLDER = "src/";

const CHANGED_FILE = "src/orders/OrderService.java";

const DOCUMENT_TEXT = "# Order service\n\n## Order Manager\n\nThe Order Manager takes an order, reserves its stock and sends the invoice.\n\n## Payments\n\nA payment is captured when the parcel leaves the warehouse.\n";

const CLASS_END = "}\n";

const CHANGED_METHOD = "\n  public void check(Order order) {\n    order.releaseStock();\n    order.markCancelled();\n  }\n";

const FIXTURE_SETTINGS = ["user.name=fixture", "user.email=fixture@example.com", "commit.gpgsign=false", "core.hooksPath=/dev/null"].flatMap(setting => ["-c", setting]);

const createCodeText = className => `public class ${className} {\n  public void process(Order order) {\n    order.reserve();\n    order.invoice();\n  }\n${CLASS_END}`;

const createTextOfTheFile = file => (file.startsWith(CODE_FOLDER) ? createCodeText(path.basename(file, ".java")) : DOCUMENT_TEXT);

function createEnvironmentWithNoOuterRepository() {
  return Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")));
}

function runGit(folder, ...gitArguments) {
  execFileSync("git", [...FIXTURE_SETTINGS, ...gitArguments], { cwd: folder, env: createEnvironmentWithNoOuterRepository(), stdio: ["ignore", "ignore", "pipe"] });
}

function writeFile(folder, file, text) {
  const target = path.join(folder, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, text);
}

function commitEveryFile(folder, message) {
  runGit(folder, "add", "--all");
  runGit(folder, "commit", "--quiet", "-m", message);
}

function buildShop(shopFolder, files) {
  const workingFolder = path.join(shopFolder, WORKING_FOLDER);
  fs.mkdirSync(workingFolder);
  runGit(shopFolder, "init", "--quiet", "--bare", `--initial-branch=${DEFAULT_BRANCH}`, REMOTE_FOLDER);
  runGit(workingFolder, "init", "--quiet", `--initial-branch=${DEFAULT_BRANCH}`);
  for (const file of new Set([CHANGED_FILE, ...files])) writeFile(workingFolder, file, createTextOfTheFile(file));
  commitEveryFile(workingFolder, "Add the order service");
  runGit(workingFolder, "remote", "add", "origin", `../${REMOTE_FOLDER}`);
  runGit(workingFolder, "push", "--quiet", "origin", DEFAULT_BRANCH);
  runGit(workingFolder, "remote", "set-head", "origin", DEFAULT_BRANCH);
  runGit(workingFolder, "checkout", "--quiet", "-b", CHANGE_BRANCH);
  writeFile(workingFolder, CHANGED_FILE, createTextOfTheFile(CHANGED_FILE).slice(0, -CLASS_END.length) + CHANGED_METHOD + CLASS_END);
  commitEveryFile(workingFolder, "Cancel an order");
  runGit(workingFolder, "push", "--quiet", "--set-upstream", "origin", CHANGE_BRANCH);
}

export function prepareShopRepository(outputFolder, files) {
  const shopFolder = path.join(outputFolder, SHOP_FOLDER);
  if (!fs.existsSync(shopFolder)) {
    const unfinishedFolder = fs.mkdtempSync(path.join(outputFolder, "unfinished-shop-"));
    buildShop(unfinishedFolder, files);
    fs.renameSync(unfinishedFolder, shopFolder);
  }
  return path.join(shopFolder, WORKING_FOLDER);
}
