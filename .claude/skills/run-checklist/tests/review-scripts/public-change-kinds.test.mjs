import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { extractedPatch, removeScratchRepositories, scratchChange, scripts, WalkedExtract } from "./scratch-change.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { listCodeUnderReview } from "./code-under-review-of-a-review.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { isImportLine } = await import(path.join(scripts, "code/inputs/source/lines/ImportLines.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));
const { ChangeKindsOfTheReport } = await import(path.join(scripts, "review/render/reports/ChangeKindsOfTheReport.mjs"));
const { PublicChangeKinds } = await import(path.join(scripts, "code/inputs/change/PublicChangeKinds.mjs"));

test.after(removeScratchRepositories);

const SHOP = "shop/src/main/java/com/example/shop";
const ORDER_TOTAL_JAVA = `${SHOP}/order/OrderTotal.java`;
const TAX_RULES_JAVA = `${SHOP}/pay/TaxRules.java`;

const javaClass = (packageName, name, bodyLines) => [`package ${packageName};`, "", `public class ${name} {`, ...bodyLines, "}"];

const COMPUTE_TOTAL = ["    public int computeTotal(int price, int count) {", "        return price * count;", "    }"];
const COMPUTE_TAX = ["    public int computeTax(int total) {", "        return total / 5;", "    }"];
const ROUND_TAX = ["    public int roundTax(int tax) {", "        return Math.round(tax / 10f) * 10;", "    }"];

const runFolders = [];

test.after(() => { for (const folder of runFolders) fs.rmSync(folder, { recursive: true, force: true }); });

const writtenExtractOf = (change, options = {}) => {
  const step = new WalkedExtract(change, options);
  const tree = step.run();
  const folder = createTemporaryFolder("laminar-public-kinds-run-");
  runFolders.push(folder);
  const written = step.writeTo(folder, tree);
  return { written, codeGraph: JSON.parse(fs.readFileSync(path.join(folder, "code-graph.json"), "utf8")) };
};

const reviewedChange = (base, change) => {
  const { repository } = scratchChange(base, change);
  return { base, change, ...writtenExtractOf(ChangeReader.createFromRevisions(repository, "main...change", [], [])) };
};

const listEveryAbstraction = abstractions => abstractions.flatMap(abstraction => [abstraction, ...listEveryAbstraction(abstraction.innerAbstractions || [])]);

const kindsOf = ({ written }) => Object.fromEntries(listEveryAbstraction(written.abstractions)
  .filter(abstraction => abstraction.publicChangeKind)
  .map(abstraction => [abstraction.displayName, abstraction.publicChangeKind]));

const changeKindOf = ({ written }, displayName) => listEveryAbstraction(written.abstractions).find(abstraction => abstraction.displayName === displayName).changeKind;

const fileKindsOf = ({ codeGraph }) => Object.fromEntries(codeGraph.extractedReview.publicChangeKinds.files.map(file => [file.path, file.kind]));

const folderKindsOf = ({ codeGraph }) => Object.fromEntries(codeGraph.extractedReview.publicChangeKinds.folders.map(folder => [folder.path, folder.kind]));

const judgedAtTheScale = ({ base, change }, scale) => listCodeUnderReview(planTheReviewOfAChange(base, change))
  .filter(codeUnderReview => codeUnderReview.scale === scale)
  .map(codeUnderReview => codeUnderReview.displayName);

test("should read a method moved to another class as moved and the 2 classes as modified, and judge no method, when the body is unchanged", () => {
  // given
  const base = {
    [ORDER_TOTAL_JAVA]: javaClass("com.example.shop.order", "OrderTotal", [...COMPUTE_TOTAL, "", ...COMPUTE_TAX]),
    [TAX_RULES_JAVA]: javaClass("com.example.shop.pay", "TaxRules", ROUND_TAX),
  };
  const change = {
    [ORDER_TOTAL_JAVA]: javaClass("com.example.shop.order", "OrderTotal", COMPUTE_TOTAL),
    [TAX_RULES_JAVA]: javaClass("com.example.shop.pay", "TaxRules", [...ROUND_TAX, "", ...COMPUTE_TAX]),
  };

  // when
  const reviewed = reviewedChange(base, change);

  // then
  assert.equal(kindsOf(reviewed)["TaxRules#computeTax"], "moved");
  assert.equal(changeKindOf(reviewed, "TaxRules#computeTax"), "MOVED");
  assert.equal(kindsOf(reviewed).TaxRules, "modified");
  assert.equal(kindsOf(reviewed).OrderTotal, "modified");
  assert.deepEqual(judgedAtTheScale(reviewed, "METHOD"), []);
  assert.ok(judgedAtTheScale(reviewed, "CLASS").includes("TaxRules"));
});

test("should read a method moved to another class as moved from a patch with no tree", () => {
  // given
  const base = {
    [ORDER_TOTAL_JAVA]: javaClass("com.example.shop.order", "OrderTotal", [...COMPUTE_TOTAL, "", ...COMPUTE_TAX]),
    [TAX_RULES_JAVA]: javaClass("com.example.shop.pay", "TaxRules", ROUND_TAX),
  };
  const change = {
    [ORDER_TOTAL_JAVA]: javaClass("com.example.shop.order", "OrderTotal", COMPUTE_TOTAL),
    [TAX_RULES_JAVA]: javaClass("com.example.shop.pay", "TaxRules", [...ROUND_TAX, "", ...COMPUTE_TAX]),
  };

  // when
  const moved = extractedPatch(base, change, ["-U3"]).listEveryAbstraction().find(abstraction => abstraction.displayName === "TaxRules#computeTax");

  // then
  assert.equal(moved.changeKind, "MOVED");
  assert.equal(moved.publicChangeKind, "moved");
});

test("should read a method reordered in its file as moved and judge no method on it", () => {
  // given
  const cart = "web/src/cart.ts";
  const countItems = ["export function countItems(items: string[]): number {", "  return items.length;", "}"];
  const showCart = ["export function showCart(total: number): string {", "  return \"Total \" + total;", "}"];
  const base = { "web/package.json": ["{ \"name\": \"web\" }"], [cart]: [...showCart, "", ...countItems] };
  const change = { [cart]: [...countItems, "", ...showCart] };

  // when
  const reviewed = reviewedChange(base, change);

  // then
  const moved = Object.entries(kindsOf(reviewed)).filter(([, kind]) => kind === "moved").map(([name]) => name);
  assert.equal(moved.length, 1);
  assert.equal(fileKindsOf(reviewed)[cart], "modified");
  assert.deepEqual(judgedAtTheScale(reviewed, "METHOD"), []);
});

test("should read the 2 new classes of a split as created, their methods as moved and the class they left as modified when the bodies are unchanged", () => {
  // given
  const invoice = `${SHOP}/order/Invoice.java`;
  const formatLine = ["    public String formatLine(String name, int total) {", "        return name + \": \" + total;", "    }"];
  const formatHeader = ["    public String formatHeader(String customer) {", "        return \"Invoice for \" + customer.trim();", "    }"];
  const base = { [invoice]: javaClass("com.example.shop.order", "Invoice", [...formatLine, "", ...formatHeader, "", ...COMPUTE_TOTAL]) };
  const change = {
    [invoice]: javaClass("com.example.shop.order", "Invoice", COMPUTE_TOTAL),
    [`${SHOP}/order/InvoiceLine.java`]: javaClass("com.example.shop.order", "InvoiceLine", formatLine),
    [`${SHOP}/order/InvoiceHeading.java`]: javaClass("com.example.shop.order", "InvoiceHeading", formatHeader),
  };

  // when
  const reviewed = reviewedChange(base, change);

  // then
  const kinds = kindsOf(reviewed);
  assert.equal(kinds.InvoiceLine, "created");
  assert.equal(kinds.InvoiceHeading, "created");
  assert.equal(kinds.Invoice, "modified");
  assert.equal(kinds["InvoiceLine#formatLine"], "moved");
  assert.equal(kinds["InvoiceHeading#formatHeader"], "moved");
  assert.deepEqual(judgedAtTheScale(reviewed, "METHOD"), []);
  assert.ok(judgedAtTheScale(reviewed, "CLASS").includes("InvoiceLine"));
});

test("should read a moved file with an edited body as modified and its unedited method as moved", () => {
  // given
  const base = { [`${SHOP}/order/TaxRules.java`]: javaClass("com.example.shop.order", "TaxRules", [...ROUND_TAX, "", ...COMPUTE_TAX]) };
  const change = {
    [`${SHOP}/order/TaxRules.java`]: null,
    [TAX_RULES_JAVA]: javaClass("com.example.shop.pay", "TaxRules", [...ROUND_TAX, "", "    public int computeTax(int total) {", "        return total / 4;", "    }"]),
  };

  // when
  const reviewed = reviewedChange(base, change);

  // then
  assert.equal(fileKindsOf(reviewed)[TAX_RULES_JAVA], "modified");
  assert.equal(kindsOf(reviewed).TaxRules, "modified");
  assert.equal(kindsOf(reviewed)["TaxRules#computeTax"], "modified");
  assert.equal(codeGraphKindAt(reviewed, TAX_RULES_JAVA, "roundTax"), "moved");
});

const codeGraphKindAt = ({ codeGraph }, filePath, name) => codeGraph.extractedReview.publicChangeKinds.files
  .find(file => file.path === filePath).declarations.find(declaration => declaration.name === name).kind;

test("should give the folder a file left a module abstraction that is modified and judged", () => {
  // given
  const base = {
    [`${SHOP}/order/OrderTotal.java`]: javaClass("com.example.shop.order", "OrderTotal", COMPUTE_TOTAL),
    [`${SHOP}/order/TaxRules.java`]: javaClass("com.example.shop.order", "TaxRules", COMPUTE_TAX),
  };
  const change = { [`${SHOP}/order/TaxRules.java`]: null, [TAX_RULES_JAVA]: javaClass("com.example.shop.pay", "TaxRules", COMPUTE_TAX) };

  // when
  const reviewed = reviewedChange(base, change);

  // then
  assert.equal(kindsOf(reviewed)[`${SHOP}/order`], "modified");
  assert.equal(changeKindOf(reviewed, `${SHOP}/order`), "BOUNDARY_CHANGED");
  assert.ok(judgedAtTheScale(reviewed, "MODULE").includes(`${SHOP}/order`));
  assert.equal(kindsOf(reviewed).TaxRules, "moved");
});

test("should list the file the change moved out of its folder and the file and the folder it removed as taken away", () => {
  // given
  const base = {
    [`${SHOP}/order/OrderTotal.java`]: javaClass("com.example.shop.order", "OrderTotal", COMPUTE_TOTAL),
    [`${SHOP}/order/TaxRules.java`]: javaClass("com.example.shop.order", "TaxRules", COMPUTE_TAX),
    [`${SHOP}/order/Discount.java`]: javaClass("com.example.shop.order", "Discount", ROUND_TAX),
    [`${SHOP}/coupons/Coupon.java`]: javaClass("com.example.shop.coupons", "Coupon", ROUND_TAX),
  };
  const change = { [`${SHOP}/order/TaxRules.java`]: null, [TAX_RULES_JAVA]: javaClass("com.example.shop.pay", "TaxRules", COMPUTE_TAX), [`${SHOP}/order/Discount.java`]: null, [`${SHOP}/coupons/Coupon.java`]: null };

  // when
  const reviewed = reviewedChange(base, change);

  // then
  const { removedPaths, pathsMovedAway } = reviewed.codeGraph.extractedReview.publicChangeKinds;
  assert.deepEqual([...removedPaths].sort(), [`${SHOP}/coupons`, `${SHOP}/coupons/Coupon.java`, `${SHOP}/order/Discount.java`]);
  assert.deepEqual(pathsMovedAway, [`${SHOP}/order/TaxRules.java`]);
});

test("should read a folder as unchanged when only a body inside one of its files changed", () => {
  // given
  const base = { [ORDER_TOTAL_JAVA]: javaClass("com.example.shop.order", "OrderTotal", COMPUTE_TOTAL) };
  const change = { [ORDER_TOTAL_JAVA]: javaClass("com.example.shop.order", "OrderTotal", ["    public int computeTotal(int price, int count) {", "        return Math.max(price, 0) * count;", "    }"]) };

  // when
  const reviewed = reviewedChange(base, change);

  // then
  assert.equal(kindsOf(reviewed)[`${SHOP}/order`], "unchanged");
  assert.equal(kindsOf(reviewed).OrderTotal, "modified");
  assert.equal(folderKindsOf(reviewed)[`${SHOP}/order`], undefined);
});

test("should read a source or dot line as an import line and leave other lines that start with a dot alone", () => {
  // given
  const lines = ["source lib/logging.sh", ". ./lib/logging.sh", ". \"$DIR/lib/logging.sh\"", ". logging", "  .then(render)", "export { formatPrice } from \"./b/price\";", "const { formatPrice } = require(\"./b/price\");"];

  // when
  const read = lines.map(isImportLine);

  // then
  assert.deepEqual(read, [true, true, true, false, false, true, true]);
});

test("should read a shell script whose only change is the path of a sourced file as unchanged", () => {
  // given
  const deploy = ["#!/bin/bash", "source lib/util.sh", "", "deploy_app() {", "  log_line \"deploying $1\"", "}"];
  const base = { "lib/util.sh": ["log_line() {", "  echo \"$1\"", "}"], "scripts/deploy.sh": deploy };
  const change = { "lib/util.sh": null, "lib/logging.sh": ["log_line() {", "  echo \"$1\"", "}"], "scripts/deploy.sh": deploy.map(line => line.replace("lib/util.sh", "lib/logging.sh")) };

  // when
  const reviewed = reviewedChange(base, change);

  // then
  assert.equal(fileKindsOf(reviewed)["scripts/deploy.sh"], "unchanged");
  assert.equal(fileKindsOf(reviewed)["lib/logging.sh"], "moved");
});

const loadPrices = folder => ["export async function loadPrices(): Promise<number[]> {", `  const prices = await import("${folder}/prices");`, "  return prices.list();", "}"];
const pricesIndex = folder => [`export { formatPrice } from "${folder}/price";`, `const { taxOf } = require("${folder}/tax");`, "", ...loadPrices(folder)];
const PRICE_FILES = folder => ({
  [`web/src/${folder}/price.ts`]: ["export const formatPrice = (price: number): string => `${price} EUR`;"],
  [`web/src/${folder}/tax.ts`]: ["export const taxOf = (price: number): number => price / 5;"],
  [`web/src/${folder}/prices.ts`]: ["export const list = (): number[] => [1, 2];"],
});

test("should read re-export, require and dynamic import path edits as no modification when they follow the move of the files they name", () => {
  // given
  const base = { "web/package.json": ["{ \"name\": \"web\" }"], ...PRICE_FILES("a"), "web/src/index.ts": pricesIndex("./a") };
  const change = { ...Object.fromEntries(Object.keys(PRICE_FILES("a")).map(given => [given, null])), ...PRICE_FILES("b"), "web/src/index.ts": pricesIndex("./b") };

  // when
  const reviewed = reviewedChange(base, change);

  // then
  assert.equal(fileKindsOf(reviewed)["web/src/index.ts"], "unchanged");
  assert.equal(codeGraphKindAt(reviewed, "web/src/index.ts", "loadPrices"), "unchanged");
});

test("should read re-export, require and dynamic import path edits as a modification when they repoint to another module and no file moved", () => {
  // given
  const base = { "web/package.json": ["{ \"name\": \"web\" }"], ...PRICE_FILES("a"), ...PRICE_FILES("b"), "web/src/index.ts": pricesIndex("./a") };
  const change = { "web/src/index.ts": pricesIndex("./b") };

  // when
  const reviewed = reviewedChange(base, change);

  // then
  assert.equal(fileKindsOf(reviewed)["web/src/index.ts"], "modified");
  assert.equal(codeGraphKindAt(reviewed, "web/src/index.ts", "loadPrices"), "modified");
});

test("should read a sourced path repointed to another script with no move as a modification", () => {
  // given
  const deploy = target => ["#!/bin/bash", `source ${target}`, "", "deploy_app() {", "  log_line \"deploying $1\"", "}"];
  const logLine = ["log_line() {", "  echo \"$1\"", "}"];
  const base = { "lib/util.sh": logLine, "lib/logging.sh": logLine, "scripts/deploy.sh": deploy("lib/util.sh") };
  const change = { "scripts/deploy.sh": deploy("lib/logging.sh") };

  // when
  const reviewed = reviewedChange(base, change);

  // then
  assert.equal(fileKindsOf(reviewed)["scripts/deploy.sh"], "modified");
});

test("should give the finding on a removed class the kind of the folder that held it and never unchanged", () => {
  // given
  const base = { [ORDER_TOTAL_JAVA]: javaClass("com.example.shop.order", "OrderTotal", COMPUTE_TOTAL), [`${SHOP}/order/Discount.java`]: javaClass("com.example.shop.order", "Discount", COMPUTE_TAX) };
  const change = { [`${SHOP}/order/Discount.java`]: null };
  const reviewed = reviewedChange(base, change);
  const removed = listEveryAbstraction(reviewed.written.abstractions).find(abstraction => abstraction.changeKind === "REMOVED");
  const changeKinds = new ChangeKindsOfTheReport(new PublicChangeKinds(reviewed.written.publicChangeKinds), { findChange: id => (id === "A7" ? { kind: "removed" } : undefined), findAbstractionOrDecision: () => ({ enclosingAbstractionId: "A6" }) });

  // when
  const sarif = JSON.parse(buildSarifReport({ kept: [findingOn({ recordId: "A7", file: removed.path, line: 3, scale: "class", shownName: removed.displayName })], version: "0.0.0", changeKinds }));

  // then
  assert.equal(removed.publicChangeKind, "modified");
  assert.equal(sarif.runs[0].results[0].properties.changeKind, "modified");
});

test("should read a call site that only takes the new name of a renamed class as no modification", () => {
  // given
  const checkout = name => javaClass("com.example.shop.order", "Checkout", [`    public int totalOf(int price) {`, `        return new ${name}().computeTax(price);`, "    }"]);
  const base = { [`${SHOP}/order/Taxes.java`]: javaClass("com.example.shop.order", "Taxes", COMPUTE_TAX), [`${SHOP}/order/Checkout.java`]: checkout("Taxes") };
  const change = { [`${SHOP}/order/Taxes.java`]: null, [`${SHOP}/order/TaxRules.java`]: javaClass("com.example.shop.order", "TaxRules", COMPUTE_TAX), [`${SHOP}/order/Checkout.java`]: checkout("TaxRules") };

  // when
  const reviewed = reviewedChange(base, change);

  // then
  assert.equal(fileKindsOf(reviewed)[`${SHOP}/order/Checkout.java`], "unchanged");
  assert.equal(codeGraphKindAt(reviewed, `${SHOP}/order/Checkout.java`, "totalOf"), "unchanged");
  assert.deepEqual(reviewed.codeGraph.extractedReview.publicChangeKinds.renames, [{ from: "Taxes", to: "TaxRules" }]);
});

test("should read a renamed method as modified and its call site in another class as no modification", () => {
  // given
  const caller = name => javaClass("com.example.shop.order", "Checkout", ["    public int taxOf(TaxRules rules, int total) {", `        return rules.${name}(total);`, "    }"]);
  const base = { [TAX_RULES_JAVA]: javaClass("com.example.shop.pay", "TaxRules", COMPUTE_TAX), [`${SHOP}/order/Checkout.java`]: caller("computeTax") };
  const change = { [TAX_RULES_JAVA]: javaClass("com.example.shop.pay", "TaxRules", COMPUTE_TAX.map(line => line.replace("computeTax", "calculateTax"))), [`${SHOP}/order/Checkout.java`]: caller("calculateTax") };

  // when
  const reviewed = reviewedChange(base, change);

  // then
  assert.equal(codeGraphKindAt(reviewed, TAX_RULES_JAVA, "calculateTax"), "modified");
  assert.equal(codeGraphKindAt(reviewed, `${SHOP}/order/Checkout.java`, "taxOf"), "unchanged");
});

const commitAll = (repository, files, message) => {
  const git = (...args) => execFileSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args], { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
  git("add", "-A");
  git("commit", "--quiet", "-m", message);
  return git("rev-parse", "HEAD").toString().trim();
};

test("should read the public change kinds against the kind base while the range under review stays the last commit", () => {
  // given
  const base = { [ORDER_TOTAL_JAVA]: javaClass("com.example.shop.order", "OrderTotal", COMPUTE_TOTAL) };
  const { repository } = scratchChange(base, { [TAX_RULES_JAVA]: javaClass("com.example.shop.pay", "TaxRules", COMPUTE_TAX) });
  const lastReviewed = execFileSync("git", ["rev-parse", "HEAD"], { cwd: repository }).toString().trim();
  commitAll(repository, { [TAX_RULES_JAVA]: javaClass("com.example.shop.pay", "TaxRules", ["    public int computeTax(int total) {", "        return total / 4;", "    }"]) }, "the fix after the review");
  const range = `${lastReviewed}..change`;

  // when
  const againstTheRange = writtenExtractOf(ChangeReader.createFromRevisions(repository, range, [], []));
  const againstTheKindBase = writtenExtractOf(ChangeReader.createFromRevisions(repository, range, [], []), { kindBase: "main", kindChange: ChangeReader.createFromRevisions(repository, "main..change", [], []) });

  // then
  assert.equal(kindsOf(againstTheRange).TaxRules, "modified");
  assert.equal(kindsOf(againstTheKindBase).TaxRules, "created");
  assert.equal(kindsOf(againstTheKindBase)["TaxRules#computeTax"], "created");
  assert.equal(againstTheKindBase.codeGraph.extractedReview.publicChangeKinds.kindBase, "main");
  assert.equal(againstTheKindBase.codeGraph.change.files.length, againstTheRange.codeGraph.change.files.length);
  assert.equal(changeKindOf(againstTheKindBase, "TaxRules#computeTax"), changeKindOf(againstTheRange, "TaxRules#computeTax"));
});

test("should stop the extract when a kind base is given without a range", () => {
  // given
  const runReview = path.join(scripts, "runReview.mjs");
  const folder = createTemporaryFolder("laminar-public-kinds-run-");
  runFolders.push(folder);

  // when
  const stopped = (() => {
    try { execFileSync("node", [runReview, "extract", "--run", folder, "--repo", folder, "--files", "x", "--kind-base", "main"], { stdio: ["ignore", "pipe", "pipe"] }); return null; }
    catch (error) { return error; }
  })();

  // then
  assert.equal(stopped.status, 2);
  assert.match(stopped.stderr.toString(), /--kind-base needs --range/);
});

const PUBLIC_CHANGE_KINDS_OF_A_RUN = {
  kindBase: null,
  files: [
    { path: "shop/TaxRules.java", kind: "modified", declarations: [
      { scale: "CLASS", name: "TaxRules", from: 3, to: 20, kind: "modified" },
      { scale: "METHOD", name: "computeTax", from: 4, to: 6, kind: "moved" },
      { scale: "METHOD", name: "roundTax", from: 8, to: 10, kind: "created" },
    ] },
  ],
  folders: [{ path: "shop", kind: "modified" }],
  applications: [],
};

const NO_CHANGES = { findChange: () => undefined };

const findingOn = fields => ({ checkId: "S1", confidence: "high", summary: "the same rule in 2 places", inChange: true, ...fields });

test("should give each finding of review.sarif the kind of its abstraction and each related place and related abstraction its own kind", () => {
  // given
  const changeKinds = new ChangeKindsOfTheReport(new PublicChangeKinds(PUBLIC_CHANGE_KINDS_OF_A_RUN), { findChange: () => ({ kind: "created", kindByItsLines: "created" }) });
  const kept = [
    findingOn({ recordId: "A7", file: "shop/TaxRules.java", line: 8, scale: "method", shownName: "TaxRules#roundTax", alsoAt: [{ file: "shop/TaxRules.java", line: 5, shownName: "TaxRules#computeTax" }, { file: "shop/Orders.java", line: 3, shownName: "Orders#total" }] }),
    findingOn({ file: "shop", line: 0, scale: "module", shownName: "shop", inChange: false }),
  ];

  // when
  const sarif = JSON.parse(buildSarifReport({ kept: kept, version: "0.0.0", changeKinds }));

  // then
  const [method, module] = sarif.runs[0].results;
  assert.equal(method.properties.changeKind, "created");
  assert.deepEqual(method.relatedLocations.map(location => location.properties.changeKind), ["moved", "unchanged"]);
  assert.deepEqual(method.properties.related_abstractions, [
    { abstraction: "TaxRules#computeTax", role: "also", changeKind: "moved" },
    { abstraction: "Orders#total", role: "also", changeKind: "unchanged" },
  ]);
  assert.equal(method.properties.also_abstraction, "TaxRules#computeTax");
  assert.equal(method.baselineState, "new");
  assert.equal(module.properties.changeKind, "modified");
  assert.equal(module.baselineState, "unchanged");
});

test("should list the abstractions on the path of a test plan item as related abstractions with their kinds", () => {
  // given
  const changeKinds = new ChangeKindsOfTheReport(new PublicChangeKinds(PUBLIC_CHANGE_KINDS_OF_A_RUN), NO_CHANGES);
  const testPlanItem = findingOn({
    checkId: "CD4", file: "shop/TaxRules.java", line: 4, scale: "method", shownName: "TaxRules#computeTax",
    entry: { file: "shop/TaxRules.java", line: 4, shownName: "TaxRules#computeTax" },
    exit: { file: "shop/TaxRules.java", line: 9, shownName: "TaxRules#roundTax" },
    takenBy: [{ file: "shop/Orders.java", line: 3, shownName: "Orders#total" }],
  });

  // when
  const sarif = JSON.parse(buildSarifReport({ kept: [testPlanItem], version: "0.0.0", changeKinds }));

  // then
  assert.deepEqual(sarif.runs[0].results[0].properties.related_abstractions, [
    { abstraction: "TaxRules#computeTax", role: "entry", changeKind: "moved" },
    { abstraction: "TaxRules#roundTax", role: "exit", changeKind: "created" },
    { abstraction: "Orders#total", role: "taken by", changeKind: "unchanged" },
  ]);
  assert.equal(sarif.runs[0].results[0].properties.changeKind, "moved");
});

test("should give a related place that is a folder the kind of that folder in review.sarif", () => {
  // given
  const changeKinds = new ChangeKindsOfTheReport(new PublicChangeKinds(PUBLIC_CHANGE_KINDS_OF_A_RUN), NO_CHANGES);
  const joinedModuleFinding = findingOn({ checkId: "S5", file: "billing", line: 0, scale: "module", shownName: "billing", alsoAt: [{ file: "shop", line: 0, shownName: "shop" }, { file: "archive", line: 0, shownName: "archive" }] });

  // when
  const sarif = JSON.parse(buildSarifReport({ kept: [joinedModuleFinding], version: "0.0.0", changeKinds }));

  // then
  const [module] = sarif.runs[0].results;
  assert.deepEqual(module.relatedLocations.map(location => location.properties.changeKind), ["modified", "unchanged"]);
  assert.deepEqual(module.properties.related_abstractions.map(related => [related.abstraction, related.changeKind]), [["shop", "modified"], ["archive", "unchanged"]]);
});

const ORDER_FOLDER = `${SHOP}/order`;

const kindsOfAnEditedArchive = new PublicChangeKinds({
  files: [{ path: `${ORDER_FOLDER}/archive/OrderTotal.java`, kind: "modified", declarations: [] }, { path: `${ORDER_FOLDER}/OrderDiscount.java`, kind: "created", declarations: [] }],
  folders: [{ path: `${ORDER_FOLDER}/archive`, kind: "modified" }],
});

test("should read a file of the folder as unchanged when only a file of the same name deeper down changed", () => {
  // given
  const theOrderTotalOfTheFolder = "OrderTotal.java";

  // when
  const kind = kindsOfAnEditedArchive.readKindOfTheInnerAbstractionOfTheFolder(ORDER_FOLDER, theOrderTotalOfTheFolder);

  // then
  assert.equal(kind, "unchanged");
});

test("should read the kind of a file or a subfolder directly inside the folder by its name, its path or the end of its path", () => {
  // given
  const namedInnerAbstractions = ["OrderDiscount.java", `${ORDER_FOLDER}/OrderDiscount.java`, "order/OrderDiscount.java", "archive/"];

  // when
  const kinds = namedInnerAbstractions.map(named => kindsOfAnEditedArchive.readKindOfTheInnerAbstractionOfTheFolder(ORDER_FOLDER, named));

  // then
  assert.deepEqual(kinds, ["created", "created", "created", "modified"]);
});
