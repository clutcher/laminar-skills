import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { DesignModelStop, createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

// The in folder gives src/shop the backend layout, so the default zone order applies to every class of the base model.
const SHOP = "src/shop/in";

const FORECAST = { sixMonths: "low", oneYear: "low", threeYears: "low", change: "new rule", evidence: "domain", reason: "Rental prices change once a season." };

// The files of the skill code-style that the designer lists as read, by SKILL.md, section 7, for a design in Java.
const REFERENCES_READ = ["references/naming.md", "references/methods.md", "references/correctness.md", "references/comments.md", "references/performance.md", "references/tests.md", "references/classes.md sections 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12", "references/modules.md sections 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13", "conventions/java.md"];

const createBaseModel = () => ({
  version: 1,
  folders: [{ path: SHOP, kind: "created", innerAbstractions: ["Counter.java", "ApiForReturns.java", "RentalDesk.java", "Rentals.java", "Pricing.java", "Rental.java"].map(name => ({ name, kind: "created" })) }],
  classes: [
    { file: `${SHOP}/Counter.java`, kindWord: "class", name: "Counter", zone: "in", represents: "translator", exposed: true, does: "coordinates", fields: [{ name: "desk", type: "ApiForReturns" }],
      methods: [{ visibility: "public", name: "returnBike", parameters: [{ name: "rentalId", type: "String" }], returns: "Rental", calls: ["ApiForReturns#returnBike"], body: "return desk.returnBike(rentalId);" }] },
    { file: `${SHOP}/ApiForReturns.java`, kindWord: "interface", name: "ApiForReturns", zone: "api", represents: "contract", exposed: true,
      methods: [{ visibility: "public", name: "returnBike", parameters: [{ name: "rentalId", type: "String" }], returns: "Rental" }] },
    { file: `${SHOP}/RentalDesk.java`, kindWord: "class", name: "RentalDesk", zone: "domain", represents: "work", exposed: false, does: "coordinates", implements: ["ApiForReturns"],
      fields: [{ name: "rentals", type: "Rentals" }, { name: "pricing", type: "Pricing" }],
      methods: [{ visibility: "public", name: "returnBike", parameters: [{ name: "rentalId", type: "String" }], returns: "Rental",
        calls: ["Rentals#find", "Pricing#price", "Rentals#save"],
        body: "Rental rental = rentals.find(rentalId);\nint price = pricing.price(rental);\nrentals.save(rental);\nreturn rental;" }] },
    { file: `${SHOP}/Rentals.java`, kindWord: "interface", name: "Rentals", zone: "spi", represents: "contract", exposed: true,
      methods: [{ visibility: "public", name: "find", parameters: [{ name: "rentalId", type: "String" }], returns: "Rental" }, { visibility: "public", name: "save", parameters: [{ name: "rental", type: "Rental" }], returns: "void" }] },
    { file: `${SHOP}/Pricing.java`, kindWord: "class", name: "Pricing", zone: "domain", represents: "work", exposed: false, does: "computes",
      methods: [{ visibility: "public", name: "price", parameters: [{ name: "rental", type: "Rental" }], returns: "int" }] },
    { file: `${SHOP}/Rental.java`, kindWord: "record", name: "Rental", zone: "domain", represents: "domain object", madeWhen: "a customer rents a bike", exposed: true, fields: [{ name: "rentalId", type: "String" }, { name: "hours", type: "int" }], methods: [] },
  ],
  decisions: {
    conventions: { folder: ".claude/rules/conventions", found: false, files: [], zoneOrder: "default" },
    owners: [{ decision: "the price of a rental", owner: "Pricing#price", placement: "Pricing holds the price rules, so the price of a rental stands there", callers: ["RentalDesk#returnBike"], forecast: FORECAST }],
    entries: [{ entry: "Counter#returnBike", changed: true, reads: ["the path value rentalId"], validates: [{ data: "rentalId", check: "present", at: "Counter#returnBike" }], handler: "Counter#returnBike",
      responses: [{ outcome: "the bike is returned", status: 200, type: "Rental" }, { outcome: "the rental store fails", status: 500, type: "ProblemDetail", handledAt: "framework" }] }],
    exits: [
      { exit: "Rentals#find", from: "RentalDesk#returnBike", does: "reads the rental", failure: { absent: "null", failed: "RentalStoreException", handledAt: "framework" } },
      { exit: "Rentals#save", from: "RentalDesk#returnBike", does: "saves the rental", failure: { failed: "RentalStoreException", handledAt: "framework" } },
    ],
    tests: { integration: [{ entry: "Counter#returnBike", file: "t/CounterTest.java", substitutes: ["Rentals"], tests: ["shouldReturnTheBikeWhenTheRentalIsOpen"] }], unit: [] },
    questions: [],
    findings: [],
    stops: [],
    scriptCases: [],
    referencesRead: [...REFERENCES_READ],
  },
});

const findClassIn = (given, className) => given.classes.find(theClass => theClass.name === className);

const findDeskMethod = given => findClassIn(given, "RentalDesk").methods[0];

const checkTheChangedModel = (changeTheModel, repositoryRoot = null, reviewText = null, shapeReviews = []) => {
  const given = createBaseModel();
  changeTheModel(given);
  return checkDesignModel(createDesignModel(given), repositoryRoot, reviewText, shapeReviews);
};

const listCodes = result => result.defects.map(defect => defect.code);

const listHardCodes = result => result.defects.filter(defect => !defect.recheck).map(defect => defect.code);

const findDefect = (result, code) => result.defects.find(defect => defect.code === code);

const createRepository = filesByPath => {
  const repositoryRoot = createTemporaryFolder("design-cases-");
  for (const [file, text] of Object.entries(filesByPath)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return repositoryRoot;
};

const runCheckCommand = (given, extraArguments = []) => {
  const modelPath = path.join(createTemporaryFolder("design-cases-cli-"), "design-model.json");
  fs.writeFileSync(modelPath, typeof given === "string" ? given : JSON.stringify(given));
  return spawnSync(process.execPath, [path.join(scripts, "checkDesign.mjs"), "--model", modelPath, ...extraArguments], { encoding: "utf8" });
};

test("should report no defect when the base model is checked", () => {
  // when
  const result = checkTheChangedModel(() => {});

  // then
  assert.deepEqual(result.defects, []);
});

test("should report a path step without body to recheck when a step to an exit has no body and no calls", () => {
  // when
  const result = checkTheChangedModel(given => {
    const counter = findClassIn(given, "Counter").methods[0];
    delete counter.body;
    counter.calls = [];
    given.decisions.exits.push({ exit: "Rentals#find", from: "Counter#returnBike", does: "reads the rental", failure: { failed: "RentalStoreException", handledAt: "framework" } });
  });

  // then
  const defect = findDefect(result, "path-step-without-body");
  assert.equal(defect.recheck, true);
  assert.equal(defect.path, "classes[0].methods[0]");
});

test("should check a path step with 1 call by its signature when it has no body", () => {
  // when
  const matchingResult = checkTheChangedModel(given => { delete findClassIn(given, "Counter").methods[0].body; });
  const missingResult = checkTheChangedModel(given => {
    const counter = findClassIn(given, "Counter").methods[0];
    delete counter.body;
    counter.parameters = [{ name: "bikeId", type: "String" }];
  });

  // then
  assert.deepEqual(matchingResult.defects, []);
  assert.deepEqual(missingResult.defects.map(defect => [defect.code, defect.recheck]), [["data-source-missing", true]]);
  assert.match(missingResult.defects[0].sentence, /takes rentalId, and rentalId is no parameter of returnBike, no field of Counter and no member of the class of either/);
});

test("should print a path step in a language it does not parse as not checked and report no case", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.push({ name: "counter.py", kind: "created" });
    const counter = findClassIn(given, "Counter");
    counter.file = `${SHOP}/counter.py`;
    delete counter.methods[0].body;
    counter.methods[0].calls = [];
    given.decisions.exits.push({ exit: "Rentals#find", from: "Counter#returnBike", does: "reads the rental", failure: { failed: "RentalStoreException", handledAt: "framework" } });
  });

  // then
  assert.match(result.headLines[1], /not checked, in a language it does not parse: Counter#returnBike$/);
  assert.equal(findDefect(result, "path-step-without-body"), undefined);
});

test("should report a missing body when a method of a changed class calls 2 or more parts", () => {
  // when
  const result = checkTheChangedModel(given => { delete findDeskMethod(given).body; });

  // then
  assert.ok(result.defects.some(defect => defect.code === "key-missing" && defect.path === "classes[2].methods[0].body" && !defect.recheck));
});

test("should report only recheck cases when a from method has no calls and no body", () => {
  // when
  const result = checkTheChangedModel(given => {
    const returnBike = findDeskMethod(given);
    delete returnBike.calls;
    delete returnBike.body;
  });

  // then
  assert.deepEqual(listHardCodes(result), []);
  assert.equal(findDefect(result, "exit-not-reached-from").recheck, true);
});

test("should stop with each path and key when the model holds a null item, a text for a list and wrong types", () => {
  // given
  const given = createBaseModel();
  given.folders.push(null);
  given.decisions.owners.push(null);
  findClassIn(given, "RentalDesk").exposed = "yes";
  given.decisions.conventions.found = "no";
  given.decisions.questions = [{ id: "two words", fact: "f", options: [], recommendation: "r", autonomous: "stop" }];
  given.decisions.stops = [{ reason: "input-nothing-provides", at: "RentalDesk#returnBike", says: "s", round: "first" }];

  // when
  const createModel = () => createDesignModel(given);

  // then
  assert.throws(createModel, error => {
    assert.ok(error instanceof DesignModelStop);
    for (const expected of ["folders[1]: null, where no null", "decisions.owners[1]: null", "classes[2].exposed: \"yes\", where true or false", "decisions.conventions.found: \"no\"", "decisions.questions[0].id: \"two words\", where a text with no space", "decisions.stops[0].round: \"first\", where a number"]) {
      assert.ok(error.message.includes(expected), expected);
    }
    return true;
  });
});

test("should stop with exit 2 and the path when the command reads classes given as a text", () => {
  // given
  const given = createBaseModel();
  given.classes = "RentalDesk";

  // when
  const run = runCheckCommand(given);

  // then
  assert.equal(run.status, 2);
  assert.match(run.stderr, /is malformed:\n {2}classes: "RentalDesk", where a list is expected/);
  assert.doesNotMatch(run.stderr, /at .*\.mjs/);
});

test("should stop with exit 2 when the command reads a top level list or no JSON", () => {
  // when
  const listRun = runCheckCommand([1, 2]);
  const textRun = runCheckCommand("{ not json");

  // then
  assert.equal(listRun.status, 2);
  assert.match(listRun.stderr, /the top level: \[1,2\], where an object is expected/);
  assert.equal(textRun.status, 2);
  assert.match(textRun.stderr, /is no JSON/);
});

test("should print the usage and exit 2 when the command gets an unknown option", () => {
  // when
  const run = spawnSync(process.execPath, [path.join(scripts, "checkDesign.mjs"), "--model", "x.json", "--fast", "yes"], { encoding: "utf8" });

  // then
  assert.equal(run.status, 2);
  assert.match(run.stderr, /^usage: node checkDesign\.mjs/);
});

test("should report a current method once, as method-unlisted, and a removed name when the current file differs from the model", () => {
  // given
  const repositoryRoot = createRepository({ [`${SHOP}/RentalDesk.java`]: "// The class Helper below is gone\nclass RentalDesk {\n  public Rental returnBike(String rentalId) { return null; }\n  public void legacyReturn() {}\n}\n" });

  // when
  const result = checkTheChangedModel(given => {
    given.folders[0].kind = "modified";
    given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "RentalDesk.java").kind = "modified";
    findClassIn(given, "RentalDesk").removed = ["closeShift"];
  }, repositoryRoot);

  // then
  assert.deepEqual(result.defects.filter(defect => /legacyReturn/.test(defect.sentence)).map(defect => defect.code), ["method-unlisted"]);
  assert.equal(findDefect(result, "current-member-unaccounted"), undefined);
  assert.match(findDefect(result, "removed-name-not-in-tree").sentence, /closeShift/);
  assert.equal(findDefect(result, "current-class-unaccounted"), undefined);
});

test("should still report a public member as current-member-unaccounted in a language the method check does not read", () => {
  // given
  const repositoryRoot = createRepository({ [`${SHOP}/rental_desk.go`]: "package shop\n\ntype RentalDesk struct {}\n\nfunc (desk RentalDesk) CloseShift() {}\n" });

  // when
  const result = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.push({ name: "rental_desk.go", kind: "modified" });
    given.classes.push({ file: `${SHOP}/rental_desk.go`, kindWord: "struct", name: "RentalDesk", zone: "domain", exposed: false, methods: [] });
  }, repositoryRoot);

  // then
  assert.deepEqual(result.defects.filter(defect => /CloseShift/.test(defect.sentence)).map(defect => defect.code), ["current-member-unaccounted"]);
});

test("should report a Go struct the model leaves out when a changed Go file declares it", () => {
  // given
  const repositoryRoot = createRepository({ [`${SHOP}/rental_desk.go`]: "package shop\n\ntype RentalDesk struct {}\n\ntype ShiftLog struct {}\n" });

  // when
  const result = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.push({ name: "rental_desk.go", kind: "modified" });
    given.classes.push({ file: `${SHOP}/rental_desk.go`, kindWord: "struct", name: "RentalDesk2", zone: "domain", exposed: false, methods: [] });
  }, repositoryRoot);

  // then
  assert.deepEqual(result.defects.filter(defect => defect.code === "current-class-unaccounted").map(defect => defect.sentence.match(/declares (\w+)/)[1]), ["RentalDesk", "ShiftLog"]);
});

test("should report an old file unlisted when a created file takes its code from a file the model does not list", () => {
  // when
  const result = checkTheChangedModel(given => { given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "Pricing.java").oldPath = `${SHOP}/Prices.java`; });

  // then
  assert.deepEqual(listCodes(result), ["old-file-unlisted"]);
});

test("should report a conventions file unlisted when its paths stand in the inline list form", () => {
  // given
  const repositoryRoot = createRepository({
    ".claude/rules/conventions/layers.md": "---\npaths: [\"src/shop/**\"]\n---\n# Layers\n",
    ".claude/rules/conventions/web.md": "---\npaths: [\"web/**\", 'site/**']\n---\n# Web\n",
  });

  // when
  const result = checkTheChangedModel(() => {}, repositoryRoot);

  // then
  assert.deepEqual(result.defects.map(defect => defect.sentence.match(/conventions file (\S+)/)[1]), [".claude/rules/conventions/layers.md"]);
});

test("should report an implements relation the zone order does not allow and accept 1 it allows", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.push({ name: "JdbcRentals.java", kind: "created" }, { name: "CachedDesk.java", kind: "created" });
    given.classes.push(
      { file: `${SHOP}/JdbcRentals.java`, kindWord: "class", name: "JdbcRentals", zone: "out", represents: "translator", exposed: false, does: "translates", implements: ["Rentals"], methods: [] },
      { file: `${SHOP}/CachedDesk.java`, kindWord: "class", name: "CachedDesk", zone: "out", represents: "translator", exposed: false, implements: ["RentalDesk"], methods: [] },
    );
  });

  // then
  assert.deepEqual(result.defects.map(defect => defect.sentence), ["CachedDesk in zone out reaches RentalDesk in zone domain by its implements or extends, which the zone order does not allow"]);
});

test("should skip and count the edges of a class with no zone or a zone outside the order and report that zone once", () => {
  // when
  const result = checkTheChangedModel(given => {
    delete findClassIn(given, "Pricing").zone;
    given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "Pricing.java").kind = "unchanged";
    findClassIn(given, "Rental").zone = "core";
    findClassIn(given, "Rental").fields.push({ name: "counter", type: "Counter" });
  });

  // then
  assert.match(result.headLines[0], /; 3 edges of a class with no zone or a zone outside the order not checked against the zone order$/);
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [["zone-outside-the-order", "classes[5].zone"]]);
});

test("should report no data-flow case when a legal body splits a call over 2 lines", () => {
  // when
  const result = checkTheChangedModel(given => { findDeskMethod(given).body = "Rental rental = rentals.find(\n  rentalId);\nint price = pricing.price(rental);\nrentals.save(rental);\nreturn rental;"; });

  // then
  assert.deepEqual(result.defects, []);
});

test("should report no data-flow case when a legal body declares by a for-each, a destructuring and a lambda", () => {
  // when
  const result = checkTheChangedModel(given => {
    const returnBike = findDeskMethod(given);
    returnBike.parameters = [{ name: "rentalIds", type: "List<String>" }];
    returnBike.body = "for (String rentalId : rentalIds) {\n  Rental rental = rentals.find(rentalId);\n  rentals.save(rental);\n}\nconst { first, last } = rentalIds.edges();\nrentalIds.forEach(each -> pricing.price(each));\nreturn rentals.find(first);";
  });

  // then
  assert.deepEqual(result.defects, []);
});

test("should report no argument count when a legal body calls 1 of 2 overloads", () => {
  // when
  const result = checkTheChangedModel(given => {
    findClassIn(given, "Rentals").methods.push({ visibility: "public", name: "find", parameters: [{ name: "rentalId", type: "String" }, { name: "lock", type: "boolean" }], returns: "Rental" });
    findDeskMethod(given).body = "Rental rental = rentals.find(rentalId, true);\nint price = pricing.price(rental);\nrentals.save(rental);\nreturn rental;";
  });

  // then
  assert.deepEqual(result.defects, []);
});

test("should report a body in Python as not checked and never as a defect", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.push({ name: "rental_desk.py", kind: "created" });
    const desk = findClassIn(given, "RentalDesk");
    desk.file = `${SHOP}/rental_desk.py`;
    findDeskMethod(given).body = "rental = self.rentals.find(rental_id=rentalId)\nself.rentals.save(rental=rental)";
    given.decisions.referencesRead.push("conventions/python.md");
  });

  // then
  assert.match(result.headLines[1], /not checked, in a language it does not parse: RentalDesk#returnBike$/);
  assert.deepEqual(result.defects, []);
});

test("should report a call into the implemented zone and no exit in 2 zones when an out class holds and calls an spi type", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.push({ name: "CachedRentals.java", kind: "created" });
    given.classes.push({ file: `${SHOP}/CachedRentals.java`, kindWord: "class", name: "CachedRentals", zone: "out", represents: "translator", exposed: false, does: "coordinates", implements: ["Rentals"], fields: [{ name: "inner", type: "Rentals" }],
      methods: [{ visibility: "public", name: "warm", parameters: [{ name: "rentalId", type: "String" }], returns: "void", calls: ["Rentals#find"], body: "inner.find(rentalId);" }] });
  });

  // then
  assert.equal(findDefect(result, "exit-in-two-zones"), undefined);
  assert.equal(findDefect(result, "zone-order-broken"), undefined);
  assert.deepEqual([...new Set(result.defects.map(defect => defect.code))], ["call-into-the-implemented-zone"]);
  assert.match(findDefect(result, "call-into-the-implemented-zone").sentence, /^a call from an implementer into the zone it implements: CachedRentals in zone out reaches Rentals in zone spi by its field type$/);
});

test("should report no data-flow case when a legal body passes undefined, null and this", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.push({ name: "RentalDesk.ts", kind: "created" });
    findClassIn(given, "RentalDesk").file = `${SHOP}/RentalDesk.ts`;
    findDeskMethod(given).body = "const rental = this.rentals.find(rentalId)\nconst price = this.pricing.price(rental)\nthis.rentals.save(rental)\nreturn rental";
    findClassIn(given, "Pricing").methods.push({ visibility: "public", name: "quote", parameters: [{ name: "rental", type: "Rental" }, { name: "season", type: "Season" }, { name: "desk", type: "RentalDesk" }], returns: "int" });
    findDeskMethod(given).body += "\nthis.pricing.quote(undefined, null, this)";
    given.decisions.referencesRead.push("conventions/typescript.md");
  });

  // then
  assert.deepEqual(result.defects, []);
});

test("should stop when removedClasses is a text, depth.takenBy is outside its list or a stop reason is outside its list", () => {
  // given
  const removedClassesModel = createBaseModel();
  removedClassesModel.folders[0].innerAbstractions[0].removedClasses = "Ledger";
  const takenByModel = createBaseModel();
  takenByModel.decisions.owners[0].depth = { shape: "1 class", takenBy: "team", reason: "r" };
  const stopModel = createBaseModel();
  stopModel.decisions.stops = [{ reason: "out of time", at: "RentalDesk#returnBike", says: "s", round: 1 }];

  // when
  const createModels = [removedClassesModel, takenByModel, stopModel].map(given => () => createDesignModel(given));

  // then
  assert.throws(createModels[0], /folders\[0\]\.innerAbstractions\[0\]\.removedClasses: "Ledger", where a list is expected/);
  assert.throws(createModels[1], /decisions\.owners\[0\]\.depth\.takenBy: "team", where 1 of user, forecast, designer is expected/);
  assert.throws(createModels[2], /decisions\.stops\[0\]\.reason: "out of time", where 1 of input-nothing-provides/);
});

test("should report no defect when a stop names a model that breaks code-style", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.decisions.stops = [{ reason: "model-breaks-code-style", at: "RentalDesk#returnBike", says: "code-style methods.md §7", plan: 1, group: 1 }];
  });

  // then
  assert.deepEqual(result.defects, []);
});

test("should report an exit in 2 zones when an in class and a domain class reach the same exit", () => {
  // when
  const result = checkTheChangedModel(given => {
    const counter = findClassIn(given, "Counter");
    counter.fields.push({ name: "rentals", type: "Rentals" });
    counter.methods[0].calls.push("Rentals#find");
  });

  // then
  assert.match(findDefect(result, "exit-in-two-zones").sentence, /reached from 2 zones/);
});

test("should report an entry without validation only when it reads outside data", () => {
  // when
  const readingResult = checkTheChangedModel(given => { given.decisions.entries[0].validates = []; });
  const scheduledResult = checkTheChangedModel(given => {
    given.decisions.entries[0].validates = [];
    given.decisions.entries[0].reads = [];
    given.decisions.exits[1].failure.secondCall = "saves the same returned rental again, which changes nothing";
  });

  // then
  assert.deepEqual(listCodes(readingResult), ["entry-without-validation"]);
  assert.deepEqual(listCodes(scheduledResult), []);
});

test("should report a second call unstated when an entry that reads no outside data reaches an exit that writes with no secondCall", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.decisions.entries[0].validates = [];
    given.decisions.entries[0].reads = [];
  });

  // then
  assert.deepEqual(result.defects.map(defect => `${defect.code} ${defect.path}`), ["second-call-unstated decisions.exits[1].failure.secondCall"]);
  assert.match(findDefect(result, "second-call-unstated").sentence, /^the exit Rentals#save writes or sends on the path of the entry Counter#returnBike, which reads no outside data/);
});

test("should report no second call unstated when the entry that reaches the writing exit reads outside data", () => {
  // when
  const result = checkTheChangedModel(() => {});

  // then
  assert.deepEqual(listCodes(result), []);
});

test("should report integration tests without entry when they name an entry decisions.entries does not hold", () => {
  // when
  const result = checkTheChangedModel(given => { given.decisions.tests.integration.push({ entry: "RentalDesk#returnBike", file: "t/DeskTest.java", substitutes: [], tests: ["shouldSaveTheRentalWhenTheBikeIsBack"] }); });

  // then
  assert.deepEqual(listCodes(result), ["integration-without-entry"]);
});

test("should report a unit test of a coordinator as a recheck case", () => {
  // when
  const result = checkTheChangedModel(given => { given.decisions.tests.unit.push({ class: "RentalDesk", file: "t/RentalDeskTest.java", tests: ["shouldSaveTheRentalWhenTheBikeIsBack"] }); });

  // then
  assert.equal(findDefect(result, "unit-tests-of-a-coordinator").recheck, true);
});

// A private static part of RentalDesk that decides the late fee from its inputs alone.
const LATE_FEE_PART = { visibility: "private", static: true, name: "getLateFee", parameters: [{ name: "hours", type: "int" }], returns: "int", body: "if (hours > 24) {\n    return 10;\n}\n\nreturn 0;" };

const LATE_FEE_TEST = "shouldChargeTheLateFeeWhenTheRentalRunsPastADay";

// A second private static part of RentalDesk that decides the deposit from its inputs alone.
const DEPOSIT_PART = { visibility: "private", static: true, name: "getDeposit", parameters: [{ name: "bikeKind", type: "String" }], returns: "int", body: "if (bikeKind.equals(\"cargo\")) {\n    return 50;\n}\n\nreturn 20;" };

test("should report a coordinator that keeps a tested decision as a recheck case when a unit test names a coordinator with 1 deciding private static part", () => {
  // when
  const result = checkTheChangedModel(given => {
    findClassIn(given, "RentalDesk").methods.push({ ...LATE_FEE_PART });
    given.decisions.tests.unit.push({ class: "RentalDesk", file: "t/RentalDeskTest.java", tests: [LATE_FEE_TEST] });
  });

  // then
  const defect = findDefect(result, "coordinator-keeps-a-tested-decision");
  assert.deepEqual(listCodes(result), ["coordinator-keeps-a-tested-decision"]);
  assert.equal(defect.recheck, true);
  assert.match(defect.sentence, /RentalDesk#getLateFee/);
});

test("should close the coordinator that keeps a tested decision with 1 deciding part when a scriptCase answers it", () => {
  // given
  const changeTheModel = given => {
    findClassIn(given, "RentalDesk").methods.push({ ...LATE_FEE_PART });
    given.decisions.tests.unit.push({ class: "RentalDesk", file: "t/RentalDeskTest.java", tests: [LATE_FEE_TEST] });
  };
  const sentence = findDefect(checkTheChangedModel(changeTheModel), "coordinator-keeps-a-tested-decision").sentence;

  // when
  const result = checkTheChangedModel(given => {
    changeTheModel(given);
    given.decisions.scriptCases.push({ code: "coordinator-keeps-a-tested-decision", name: "RentalDesk", text: sentence, reason: "The late fee is a step of the rental desk, and no second member joins it." });
  });

  // then
  assert.equal(findDefect(result, "coordinator-keeps-a-tested-decision").foundWrong, true);
});

test("should report a coordinator that keeps a tested decision as a defect when a unit test names a coordinator with 2 deciding private static parts", () => {
  // when
  const result = checkTheChangedModel(given => {
    findClassIn(given, "RentalDesk").methods.push({ ...LATE_FEE_PART }, { ...DEPOSIT_PART });
    given.decisions.tests.unit.push({ class: "RentalDesk", file: "t/RentalDeskTest.java", tests: [LATE_FEE_TEST] });
  });

  // then
  const defect = findDefect(result, "coordinator-keeps-a-tested-decision");
  assert.deepEqual(listCodes(result), ["coordinator-keeps-a-tested-decision"]);
  assert.equal(defect.recheck, false);
  assert.match(defect.sentence, /RentalDesk#getLateFee, RentalDesk#getDeposit/);
});

test("should keep reporting a coordinator that keeps a tested decision with 2 deciding parts when a scriptCase answers it", () => {
  // when
  const result = checkTheChangedModel(given => {
    findClassIn(given, "RentalDesk").methods.push({ ...LATE_FEE_PART }, { ...DEPOSIT_PART });
    given.decisions.tests.unit.push({ class: "RentalDesk", file: "t/RentalDeskTest.java", tests: [LATE_FEE_TEST] });
    given.decisions.scriptCases.push({ code: "coordinator-keeps-a-tested-decision", name: "RentalDesk", text: "RentalDesk coordinates", reason: "Its branches need a unit test." });
  });

  // then
  assert.equal(findDefect(result, "coordinator-keeps-a-tested-decision").recheck, false);
});

test("should report no defect when the deciding part moves into a class that computes with its own unit test", () => {
  // when
  const result = checkTheChangedModel(given => {
    findClassIn(given, "Pricing").methods.push({ ...LATE_FEE_PART, visibility: "public", static: false });
    given.decisions.tests.unit.push({ class: "Pricing", file: "t/PricingTest.java", tests: [LATE_FEE_TEST] });
  });

  // then
  assert.deepEqual(listCodes(result), []);
});

test("should report the unit test of a coordinator as a recheck case when its private static part does not branch", () => {
  // when
  const result = checkTheChangedModel(given => {
    findClassIn(given, "RentalDesk").methods.push({ ...LATE_FEE_PART, body: "return hours * 2;" });
    given.decisions.tests.unit.push({ class: "RentalDesk", file: "t/RentalDeskTest.java", tests: ["shouldSaveTheRentalWhenTheBikeIsBack"] });
  });

  // then
  assert.deepEqual(listCodes(result), ["unit-tests-of-a-coordinator"]);
  assert.equal(findDefect(result, "unit-tests-of-a-coordinator").recheck, true);
});

test("should require does on a concrete class with methods and accept translates", () => {
  // when
  const missingResult = checkTheChangedModel(given => { delete findClassIn(given, "Pricing").does; });
  const translatesResult = checkTheChangedModel(given => { findClassIn(given, "Pricing").does = "translates"; });

  // then
  assert.deepEqual(missingResult.defects.map(defect => defect.path), ["classes[4].does"]);
  assert.deepEqual(translatesResult.defects, []);
});

test("should print a recheck case the designer found wrong as found-wrong and exit 0", () => {
  // given
  const given = createBaseModel();
  given.decisions.tests.unit.push({ class: "RentalDesk", file: "t/RentalDeskTest.java", tests: ["shouldSaveTheRentalWhenTheBikeIsBack"] });
  given.decisions.scriptCases.push({ code: "unit-tests-of-a-coordinator", name: "RentalDesk", text: "RentalDesk coordinates, so a unit test of it needs a substitute for each part it calls; its branches belong to integration tests", reason: "RentalDesk has branches that only a unit test reaches." });

  // when
  const run = runCheckCommand(given);

  // then
  assert.equal(run.status, 0);
  assert.match(run.stdout, /^found-wrong\tunit-tests-of-a-coordinator\tRentalDesk\tRentalDesk coordinates, so/m);
  assert.match(run.stdout, /^RESULT \{"defects":0,"recheck":0,"foundWrong":1,/m);
});

test("should report each item of review.md with no object and each object with no item when the review is read", () => {
  // given
  const reviewText = "# Review\n\n1. [high] Class RentalDesk mixes pricing\n2. Method RentalDesk#returnBike is long\n3. Module shop has no boundary\n";

  // when
  const result = checkTheChangedModel(given => { given.decisions.findings = [{ number: 1, closedBy: "Pricing" }, { number: 2, reason: "fix apart", says: "method scale" }]; }, null, reviewText);

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [["finding-without-object", "decisions.findings"], ["finding-number-unknown", "decisions.findings[1].number"]]);
});

test("should report a finding with both closedBy and reason, one with neither, an unknown name and a reason outside the list", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.decisions.findings = [
      { number: 1, closedBy: "Pricing", reason: "fix apart", says: "s" },
      { number: 2 },
      { number: 3, closedBy: "Tariffs" },
      { number: 4, reason: "too hard", says: "s" },
    ];
  });

  // then
  assert.deepEqual(listCodes(result), ["finding-closed-and-left", "finding-neither-closed-nor-left", "name-unresolved", "finding-reason-outside-list"]);
});

test("should report no defect when a folder path ends in a slash", () => {
  // when
  const result = checkTheChangedModel(given => { given.folders[0].path = `${SHOP}/`; });

  // then
  assert.deepEqual(result.defects, []);
});

const SHAPE_REVIEW_TEXT = "# Review\n\n1. Method `countOpenRentals` in `RentalDesk`\n   - Prediction Failure: the name hides a read.\n2. Module `src/shop/in`\n   - Unnamed Part Failure: the folder mixes parts.\n";

const addAnUnchangedDeskMethod = given => {
  given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "RentalDesk.java").kind = "modified";
  findClassIn(given, "RentalDesk").methods.push({ visibility: "public", name: "countOpenRentals", parameters: [], returns: "int" });
};

const DESK_IN_THE_TREE = { [`${SHOP}/RentalDesk.java`]: "class RentalDesk {\n  public Rental returnBike(String rentalId) { return null; }\n  public int countOpenRentals() { return 0; }\n}\n" };

test("should report each shape-run item with no object and each object of the run with no item when the shape review is read", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.decisions.findings = [{ run: 1, number: 1, closedBy: "the count moved into its own class" }, { run: 1, number: 3, reason: "fix apart", says: "the folder split reaches 3 modules" }, { number: 7, closedBy: "Pricing" }];
  }, null, null, [{ run: 1, text: SHAPE_REVIEW_TEXT }]);

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [["finding-without-object", "decisions.findings"], ["finding-number-unknown", "decisions.findings[1].number"]]);
  assert.match(result.headLines.at(-1), /^shape reviews: read for shape runs 1,/);
});

test("should accept outside the change on a shape-run item whose method the tree holds unchanged", () => {
  // given
  const repositoryRoot = createRepository(DESK_IN_THE_TREE);

  // when
  const result = checkTheChangedModel(given => {
    addAnUnchangedDeskMethod(given);
    given.decisions.findings = [{ run: 1, number: 1, reason: "outside the change", says: "the count is not part of the change" }, { run: 1, number: 2, closedBy: "split the folder" }];
  }, repositoryRoot, null, [{ run: 1, text: SHAPE_REVIEW_TEXT }]);

  // then
  assert.equal(findDefect(result, "outside-the-change-but-changed"), undefined);
});

test("should report outside the change on a shape-run item whose body holds a line the design writes or whose folder the design creates", () => {
  // given
  const repositoryRoot = createRepository(DESK_IN_THE_TREE);

  // when
  const result = checkTheChangedModel(given => {
    addAnUnchangedDeskMethod(given);
    findClassIn(given, "RentalDesk").methods[1].body = "return rentals.countOpen();";
    given.decisions.findings = [{ run: 1, number: 1, reason: "outside the change", says: "s" }, { run: 1, number: 2, reason: "outside the change", says: "s" }];
  }, repositoryRoot, null, [{ run: 1, text: SHAPE_REVIEW_TEXT }]);

  // then
  const sentences = result.defects.filter(defect => defect.code === "outside-the-change-but-changed").map(defect => defect.sentence);
  assert.deepEqual(sentences, [
    "the item 1 is left as outside the change, and the body of RentalDesk#countOpenRentals holds the line \"return rentals.countOpen();\", which the current tree does not hold, so the design writes it",
    "the item 2 is left as outside the change, and the folder src/shop/in is created",
  ]);
});

test("should report closed by an unchanged part when closedBy names a class of an unchanged file or a method marked unchanged, and accept a changed part", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAnUnchangedShiftMethod(given);
    given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "Rental.java").kind = "unchanged";
    given.decisions.findings = [{ number: 1, closedBy: "Rental" }, { number: 2, closedBy: "RentalDesk#openShift" }, { number: 3, closedBy: "RentalDesk#returnBike" }, { run: 1, number: 4, closedBy: "the count moved into its own class" }];
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [["closed-by-unchanged-part", "decisions.findings[0].closedBy"], ["closed-by-unchanged-part", "decisions.findings[1].closedBy"]]);
});

test("should accept outside the change on a shape-run item whose body lines and folder already stand in the current tree", () => {
  // given
  const repositoryRoot = createRepository(DESK_IN_THE_TREE);

  // when
  const result = checkTheChangedModel(given => {
    addAnUnchangedDeskMethod(given);
    given.folders[0].kind = "modified";
    findClassIn(given, "RentalDesk").methods[1].body = "return 0;";
    given.decisions.findings = [{ run: 1, number: 1, reason: "outside the change", says: "s" }, { run: 1, number: 2, reason: "outside the change", says: "s" }];
  }, repositoryRoot, null, [{ run: 1, text: SHAPE_REVIEW_TEXT }]);

  // then
  assert.deepEqual(result.defects.filter(defect => defect.code === "outside-the-change-but-changed"), []);
});

const RENTAL_PLAN_FILE = `${SHOP}/RentalPlan.java`;

const RENTAL_PLAN_IN_THE_TREE = { [RENTAL_PLAN_FILE]: "public enum RentalPlan {\n  HOURLY(1), DAYPASS(24);\n\n  private final int hours;\n\n  RentalPlan(int hours) { this.hours = hours; }\n}\n" };

const addTheModifiedRentalPlan = (given, file = RENTAL_PLAN_FILE) => {
  given.folders[0].innerAbstractions.push({ name: path.basename(file), kind: "modified" });
  given.classes.push({ file, kindWord: "enum", name: "RentalPlan", zone: "domain", exposed: true, fields: [{ name: "HOURLY" }, { name: "DAYPASS" }, { name: "hours", type: "int" }],
    methods: [{ visibility: "public", name: "getPriceCents", parameters: [], returns: "int", body: "return hours * 300;" }] });
};

const createFieldReviewText = itemHead => `# Review\n\n1. Variable \`${itemHead}\`\n   - Prediction Failure: the name hides the length of the rental.\n`;

const listOutsideTheChangeSentences = result => result.defects.filter(defect => defect.code === "outside-the-change-but-changed").map(defect => defect.sentence);

const checkTheFieldItem = (itemHead, changeTheModel = () => {}, filesByPath = RENTAL_PLAN_IN_THE_TREE) => {
  const repositoryRoot = createRepository(filesByPath);
  return checkTheChangedModel(given => {
    addTheModifiedRentalPlan(given);
    changeTheModel(given);
    given.decisions.findings = [{ run: 1, number: 1, reason: "outside the change", says: "the constant stands in the base commit, and the change leaves it as it is" }];
  }, repositoryRoot, null, [{ run: 1, text: createFieldReviewText(itemHead) }]);
};

test("should accept outside the change on a shape-run item on an enum constant that the current tree declares and the model lists with no oldName", () => {
  // when
  const result = checkTheFieldItem("DAYPASS` in `RentalPlan");

  // then
  assert.deepEqual(listOutsideTheChangeSentences(result), []);
});

test("should report outside the change on an enum constant item when the constant holds an oldName", () => {
  // when
  const result = checkTheFieldItem("DAYPASS` in `RentalPlan", given => {
    findClassIn(given, "RentalPlan").fields[1].oldName = "DAY";
  });

  // then
  assert.deepEqual(listOutsideTheChangeSentences(result), ["the item 1 is left as outside the change, and RentalPlan#DAYPASS holds an oldName"]);
});

test("should report outside the change on an enum constant item when the current tree declares no such constant", () => {
  // when
  const result = checkTheFieldItem("DAYPASS` in `RentalPlan", () => {}, { [RENTAL_PLAN_FILE]: "public enum RentalPlan {\n  HOURLY(1);\n\n  private final int hours;\n}\n" });

  // then
  assert.deepEqual(listOutsideTheChangeSentences(result), ["the item 1 is left as outside the change, and the current tree declares no field DAYPASS in RentalPlan, so the design creates it"]);
});

test("should report outside the change on a field group item when 1 of its constants is new", () => {
  // when
  const result = checkTheFieldItem("HOURLY, DAYPASS` in `RentalPlan", () => {}, { [RENTAL_PLAN_FILE]: "public enum RentalPlan {\n  HOURLY(1);\n\n  private final int hours;\n}\n" });

  // then
  assert.deepEqual(listOutsideTheChangeSentences(result), ["the item 1 is left as outside the change, and the current tree declares no field DAYPASS in RentalPlan, so the design creates it"]);
});

test("should accept a typed field whose line in the current tree holds its type and name, and report one whose model type differs", () => {
  // when
  const keptResult = checkTheFieldItem("hours` in `RentalPlan");
  const retypedResult = checkTheFieldItem("hours` in `RentalPlan", given => {
    findClassIn(given, "RentalPlan").fields[2].type = "Duration";
  });

  // then
  assert.deepEqual(listOutsideTheChangeSentences(keptResult), []);
  assert.deepEqual(listOutsideTheChangeSentences(retypedResult), ["the item 1 is left as outside the change, and the current tree holds no line with the type Duration and the field hours of RentalPlan, so the design retypes it"]);
});

test("should report outside the change on a field item when the field reader does not read the language of the file", () => {
  // given
  const kotlinFile = `${SHOP}/RentalPlan.kt`;

  // when
  const result = checkTheFieldItem("DAYPASS` in `RentalPlan", given => {
    given.classes.pop();
    given.folders[0].innerAbstractions.pop();
    addTheModifiedRentalPlan(given, kotlinFile);
  }, { [kotlinFile]: "enum class RentalPlan(val hours: Int) {\n  HOURLY(1), DAYPASS(24)\n}\n" });

  // then
  assert.deepEqual(listOutsideTheChangeSentences(result), [`the item 1 is left as outside the change, and the script cannot read the fields of ${kotlinFile}`]);
});

test("should report outside the change on a field item when its enclosing class is not in the model", () => {
  // when
  const result = checkTheFieldItem("WEEKLY` in `RentalTier");

  // then
  assert.deepEqual(listOutsideTheChangeSentences(result), ["the item 1 names no class or method of the model, so the script cannot show it outside the change"]);
});

test("should read the run number from the folder of each shape review and stop when that folder is no number", () => {
  // given
  const runsFolder = createTemporaryFolder("design-cases-runs-");
  for (const runFolder of ["2", "latest"]) {
    fs.mkdirSync(path.join(runsFolder, runFolder));
    fs.writeFileSync(path.join(runsFolder, runFolder, "review.md"), SHAPE_REVIEW_TEXT);
  }
  const given = createBaseModel();
  given.decisions.findings = [{ run: 2, number: 1, closedBy: "c" }, { run: 2, number: 2, closedBy: "c" }];

  // when
  const run = runCheckCommand(given, ["--shape-review", path.join(runsFolder, "2", "review.md")]);
  const stoppedRun = runCheckCommand(given, ["--shape-review", path.join(runsFolder, "latest", "review.md")]);

  // then
  assert.equal(run.status, 0);
  assert.match(run.stdout, /^shape reviews: read for shape runs 2,/m);
  assert.equal(stoppedRun.status, 2);
  assert.match(stoppedRun.stderr, /the folder of a shape run is its number/);
});

test("should report a cycle between 2 folders as its path when no 2 classes reach each other", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.folders.push({ path: "src/shop/pricing", kind: "created", innerAbstractions: [{ name: "Pricing.java", kind: "created" }] });
    given.folders[0].innerAbstractions = given.folders[0].innerAbstractions.filter(innerAbstraction => innerAbstraction.name !== "Pricing.java");
    const pricing = findClassIn(given, "Pricing");
    pricing.file = "src/shop/pricing/Pricing.java";
    pricing.fields = [{ name: "rentals", type: "Rentals" }];
  });

  // then
  assert.equal(findDefect(result, "cycle"), undefined);
  const defect = findDefect(result, "folder-cycle");
  assert.equal(defect.recheck, true);
  assert.equal(defect.sentence, "the folders reach each other in a cycle through their classes: src/shop/in -> src/shop/pricing -> src/shop/in");
});

test("should print a response type the model does not hold as a library type and report a field of a created class with no type", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.decisions.entries[0].responses.push({ outcome: "no rental has the id", status: 404, type: "FailureAnswer" });
    delete findClassIn(given, "Rental").fields[1].type;
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [["field-without-type", "classes[5].fields[1]"]]);
  assert.ok(result.headLines.includes("response types: library type, not checked: ProblemDetail, FailureAnswer"));
});

test("should check cycles only, print the no-zone-order line first and ignore each zone when no folder carries a zone name", () => {
  // when
  const result = checkTheChangedModel(given => {
    for (const folder of given.folders) folder.path = "src/shop/rentals";
    for (const theClass of given.classes) theClass.file = theClass.file.replace(SHOP, "src/shop/rentals");
    delete findClassIn(given, "Pricing").zone;
    findClassIn(given, "Rental").zone = "in";
  });

  // then
  assert.equal(result.headLines[0], "zone order: not applied, no conventions file, and no folder of the scope has the backend layout of an api, spi, in or out folder");
  assert.match(result.headLines[1], /zone order: none, so the cycle check reports cycles only$/);
  assert.equal(result.headLines[2], "zone: ignored on 5 classes, because no zone order applies");
  assert.deepEqual(result.defects, []);
});

test("should accept framework as the caller of an owner the host framework calls", () => {
  // when
  const result = checkTheChangedModel(given => { given.decisions.owners[0].callers = ["framework"]; });

  // then
  assert.deepEqual(result.defects, []);
});

test("should require does only on a class of a created, moved or modified file", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "Pricing.java").kind = "unchanged";
    delete findClassIn(given, "Pricing").does;
  });

  // then
  assert.deepEqual(result.defects, []);
});

test("should clear only the line whose code, name and text match a script case, wherever its class stands", () => {
  // given
  const caseText = "RentalDesk coordinates, so a unit test of it needs a substitute for each part it calls; its branches belong to integration tests";

  // when
  const result = checkTheChangedModel(given => {
    given.classes.reverse();
    given.decisions.tests.unit.push({ class: "RentalDesk", file: "t/RentalDeskTest.java", tests: ["shouldSaveTheRentalWhenTheBikeIsBack"] });
    given.decisions.tests.unit.push({ class: "Counter", file: "t/CounterUnitTest.java", tests: ["shouldReturnTheBikeWhenTheRentalIsOpen"] });
    given.decisions.scriptCases = [
      { code: "unit-tests-of-a-coordinator", name: "RentalDesk", text: caseText, reason: "Its branches need a unit test." },
      { code: "unit-tests-of-a-coordinator", name: "Counter", text: caseText, reason: "A copied text." },
    ];
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.name, defect.foundWrong]), [["RentalDesk", true], ["Counter", false]]);
  assert.deepEqual(result.unmatchedScriptCases.map(scriptCase => scriptCase.name), ["Counter"]);
});

test("should allow no validation for an entry marked unchanged and report it with the tree when its method changed", () => {
  // given
  const repositoryRoot = createRepository({ [`${SHOP}/Counter.java`]: "class Counter {\n  public Rental returnBike(String rentalId, String shopId) { return null; }\n}\n" });

  // when
  const result = checkTheChangedModel(given => {
    given.decisions.entries[0].changed = false;
    given.decisions.entries[0].validates = [];
  });
  const treeResult = checkTheChangedModel(given => {
    given.decisions.entries[0].changed = false;
    given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "Counter.java").kind = "modified";
    delete findClassIn(given, "Counter").methods[0].body;
  }, repositoryRoot);

  // then
  assert.deepEqual(result.defects, []);
  assert.equal(findDefect(treeResult, "entry-changed-but-marked-unchanged").sentence, "the entry Counter#returnBike is marked unchanged, and the current tree holds no Counter#returnBike with the parameters and the return type of the model");
});

test("should report a folder cycle that runs through a parameter type of a public member and keep it out of the class graph", () => {
  // given
  const moveTheDeskApart = given => {
    given.folders.push({ path: "src/shop/desk", kind: "created", innerAbstractions: [{ name: "RentalDesk.java", kind: "created" }] });
    given.folders[0].innerAbstractions = given.folders[0].innerAbstractions.filter(innerAbstraction => innerAbstraction.name !== "RentalDesk.java");
    findClassIn(given, "RentalDesk").file = "src/shop/desk/RentalDesk.java";
  };

  // when
  const result = checkTheChangedModel(given => {
    moveTheDeskApart(given);
    findClassIn(given, "Pricing").methods.push({ visibility: "public", name: "priceAtTheDesk", parameters: [{ name: "desk", type: "RentalDesk" }], returns: "int" });
  });
  const privateResult = checkTheChangedModel(given => {
    moveTheDeskApart(given);
    findClassIn(given, "Pricing").methods.push({ visibility: "private", name: "priceAtTheDesk", parameters: [{ name: "desk", type: "RentalDesk" }], returns: "int" });
  });

  // then
  assert.match(result.headLines[0], /, between classes and between folders; the folder graph also holds 7 edges from the parameter and return types of public members, and the class graph does not; /);
  assert.equal(findDefect(result, "cycle"), undefined);
  assert.equal(findDefect(result, "folder-cycle").sentence, "the folders reach each other in a cycle through their classes: src/shop/desk -> src/shop/in -> src/shop/desk");
  assert.equal(findDefect(privateResult, "folder-cycle"), undefined);
});

const markTheDeskModified = given => {
  given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "RentalDesk.java").kind = "modified";
};

const RENTAL_DESK_TEXT = "class RentalDesk {\n  private final Rentals rentals;\n  private final Pricing pricing;\n  public Rental returnBike(String rentalId) { return null; }\n  public void openShift(LocalDate day) {}\n}\n";

const addAnUnchangedShiftMethod = given => {
  markTheDeskModified(given);
  findClassIn(given, "RentalDesk").methods.push({ visibility: "public", name: "openShift", unchanged: true, parameters: [{ name: "day", type: "LocalDate" }], returns: "void", calls: ["Rentals#find", "Pricing#price"] });
};

test("should accept a method marked unchanged with no body and report it when the current file changed its signature", () => {
  // given
  const changedRoot = createRepository({ [`${SHOP}/RentalDesk.java`]: RENTAL_DESK_TEXT.replace("LocalDate day", "LocalDate day, String clerkId") });

  // when
  const modelResult = checkTheChangedModel(addAnUnchangedShiftMethod);
  const treeResult = checkTheChangedModel(addAnUnchangedShiftMethod, createRepository({ [`${SHOP}/RentalDesk.java`]: RENTAL_DESK_TEXT }));
  const changedResult = checkTheChangedModel(addAnUnchangedShiftMethod, changedRoot);

  // then
  assert.deepEqual(modelResult.defects, []);
  assert.deepEqual(treeResult.defects, []);
  assert.deepEqual(listCodes(changedResult), ["method-changed-but-marked-unchanged"]);
  assert.equal(findDefect(changedResult, "method-changed-but-marked-unchanged").path, "classes[2].methods[1].unchanged");
});

test("should report a method marked unchanged when the current file holds it with another return type", () => {
  // given
  const changedRoot = createRepository({ [`${SHOP}/RentalDesk.java`]: RENTAL_DESK_TEXT.replace("public void openShift", "public Shift openShift") });

  // when
  const result = checkTheChangedModel(addAnUnchangedShiftMethod, changedRoot);

  // then
  assert.deepEqual(listCodes(result), ["method-changed-but-marked-unchanged"]);
  assert.equal(findDefect(result, "method-changed-but-marked-unchanged").path, "classes[2].methods[1].unchanged");
});

const BOOKING_DESK_TS = [
  "export class BookingDesk {",
  "  bookLane = async (laneId: string, players: Player[]): Promise<Booking> => this.lanes.book(laneId, players);",
  "  cancel = (bookingId: string) => this.bookings.cancel(bookingId);",
  "  private countGames = <T extends Game>(games: T[], since: Date): number => games.length;",
  "  closeLane = laneId => this.lanes.close(laneId);",
  "  printScores = function (sheet: Sheet) { return sheet; };",
  "}",
  "export const findOpenLanes = (hall: Hall, day: Date): Lane[] => hall.lanes;",
  "export const priceGame: PriceRule = (game: Game) => game.price;",
].join("\n");

test("should read the parameters of a TypeScript arrow function or function assigned to a const or a class property when it checks a signature", async () => {
  // given
  const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));
  const currentTree = readCurrentTree(createRepository({ "src/hall/BookingDesk.ts": BOOKING_DESK_TS }));
  const file = "src/hall/BookingDesk.ts";
  const createMethod = (name, parameterNames) => ({ name, parameters: parameterNames.map(parameterName => ({ name: parameterName })) });

  // when
  const heldSignatures = [
    createMethod("bookLane", ["laneId", "players"]),
    createMethod("cancel", ["bookingId"]),
    createMethod("countGames", ["games", "since"]),
    createMethod("closeLane", ["laneId"]),
    createMethod("printScores", ["sheet"]),
    createMethod("findOpenLanes", ["hall", "day"]),
    createMethod("priceGame", ["game"]),
  ].filter(method => currentTree.holdsTheSignature(file, method)).map(method => method.name);
  const changedSignature = currentTree.holdsTheSignature(file, createMethod("bookLane", ["laneId"]));

  // then
  assert.deepEqual(heldSignatures, ["bookLane", "cancel", "countGames", "closeLane", "printScores", "findOpenLanes", "priceGame"]);
  assert.equal(changedSignature, false);
});

test("should report a method marked unchanged that holds a body", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAnUnchangedShiftMethod(given);
    findClassIn(given, "RentalDesk").methods[1].body = "rentals.find(day);";
  });

  // then
  assert.equal(findDefect(result, "method-changed-but-marked-unchanged").path, "classes[2].methods[1].body");
});

test("should read the variable of a for-each with no braces as declared when the loop body passes it", () => {
  // when
  const result = checkTheChangedModel(given => {
    findDeskMethod(given).body = "Rental rental = rentals.find(rentalId);\nfor (Rental earlier : List.of(rental)) pricing.price(earlier);\nrentals.save(rental);\nreturn rental;";
  });

  // then
  assert.deepEqual(result.defects, []);
});

const addAReturnRequest = given => {
  given.folders[0].innerAbstractions.push({ name: "ReturnRequest.java", kind: "created" });
  given.classes.push({ file: `${SHOP}/ReturnRequest.java`, kindWord: "record", name: "ReturnRequest", zone: "in", represents: "carrier", exposed: true, fields: [{ name: "rentalId", type: "String" }], methods: [] });
  findClassIn(given, "Counter").methods[0].parameters = [{ name: "request", type: "ReturnRequest" }];
};

test("should count a value as provided by its root name in a body and in the signature of a step with 1 call", () => {
  // when
  const bodyResult = checkTheChangedModel(given => {
    addAReturnRequest(given);
    findClassIn(given, "Counter").methods[0].body = "return desk.returnBike(request.rentalId());";
  });
  const signatureResult = checkTheChangedModel(given => {
    addAReturnRequest(given);
    delete findClassIn(given, "Counter").methods[0].body;
  });

  // then
  assert.deepEqual(bodyResult.defects, []);
  assert.deepEqual(signatureResult.defects, []);
});

test("should report a field of a modified class the model does not list and print the files in a language it does not read", () => {
  // given
  const repositoryRoot = createRepository({
    [`${SHOP}/RentalDesk.java`]: RENTAL_DESK_TEXT
      .replace("  private final Pricing pricing;\n", "  private final Pricing pricing;\n  @Inject private final Clock clock = Clock.systemUTC();\n")
      .replace("  public void openShift(LocalDate day) {}\n", ""),
    [`${SHOP}/pricing.py`]: "class Pricing:\n    pass\n",
  });

  // when
  const result = checkTheChangedModel(given => {
    markTheDeskModified(given);
    given.folders[0].innerAbstractions.push({ name: "pricing.py", kind: "modified" });
    findClassIn(given, "Pricing").file = `${SHOP}/pricing.py`;
    given.decisions.referencesRead.push("conventions/python.md");
  }, repositoryRoot);

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.recheck, defect.path]), [["field-unlisted", false, "classes[2].fields"]]);
  assert.match(findDefect(result, "field-unlisted").sentence, /declares the field clock of RentalDesk, a modified class/);
  assert.ok(result.headLines.includes(`field check: reads the fields of modified classes in Java, JavaScript and TypeScript; not checked, in a language it does not read: ${SHOP}/pricing.py`));
});

test("should report a public method of a modified class the model does not list and accept it when the model marks it unchanged", () => {
  // given
  const repositoryRoot = createRepository({ [`${SHOP}/RentalDesk.java`]: RENTAL_DESK_TEXT.replace("  public void openShift(LocalDate day) {}\n", "  public void openShift(LocalDate day) {}\n  private void closeShift() {}\n") });

  // when
  const unlistedResult = checkTheChangedModel(markTheDeskModified, repositoryRoot);
  const unchangedResult = checkTheChangedModel(addAnUnchangedShiftMethod, repositoryRoot);

  // then
  assert.deepEqual(listHardCodes(unlistedResult), ["method-unlisted"]);
  assert.equal(findDefect(unlistedResult, "method-unlisted").path, "classes[2].methods");
  assert.match(findDefect(unlistedResult, "method-unlisted").sentence, /declares the public method openShift of RentalDesk, a modified class, and the model neither lists it under methods nor under removed/);
  assert.deepEqual(unchangedResult.defects, []);
  assert.ok(unchangedResult.headLines.includes("method check: reads the public methods of modified classes in Java, JavaScript and TypeScript"));
});

test("should name the 2 fixes when a public method is unlisted in a modified file whose model lists no change", () => {
  // given
  const repositoryRoot = createRepository({ [`${SHOP}/RentalDesk.java`]: RENTAL_DESK_TEXT });

  // when
  const result = checkTheChangedModel(given => {
    markTheDeskModified(given);
    findDeskMethod(given).unchanged = true;
  }, repositoryRoot);

  // then
  assert.equal(findDefect(result, "method-unlisted").sentence, `the current file ${SHOP}/RentalDesk.java declares the public method openShift of RentalDesk, a modified class, and the model neither lists it under methods nor under removed, so a writer reads it as removed; the model lists no change in ${SHOP}/RentalDesk.java, so list the change the file takes, or mark the file unchanged`);
});

test("should accept a public method the model removes and print a class whose declaration it cannot read as not checked", () => {
  // given
  const repositoryRoot = createRepository({
    [`${SHOP}/RentalDesk.java`]: RENTAL_DESK_TEXT,
    [`${SHOP}/pricing.py`]: "class Pricing:\n    def price(self, rental):\n        return 0\n",
    [`${SHOP}/Rentals.java`]: "public interface RentalStore {\n  Rental find(String rentalId);\n}\n",
  });

  // when
  const result = checkTheChangedModel(given => {
    markTheDeskModified(given);
    findClassIn(given, "RentalDesk").removed = ["openShift"];
    given.folders[0].innerAbstractions.push({ name: "pricing.py", kind: "modified" });
    findClassIn(given, "Pricing").file = `${SHOP}/pricing.py`;
    given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "Rentals.java").kind = "modified";
  }, repositoryRoot);

  // then
  assert.equal(findDefect(result, "method-unlisted"), undefined);
  assert.ok(result.headLines.includes(`method check: reads the public methods of modified classes in Java, JavaScript and TypeScript; not checked, in a language it does not read: ${SHOP}/pricing.py; not checked, no declaration of the class read in its current file: Rentals`));
});

test("should read the public methods of a Java class, interface, record and enum and leave out constructors, nested types, private methods and fields", async () => {
  // given
  const { readDeclaredPublicMethodNames } = await import(path.join(scripts, "check/DeclaredMethods.mjs"));
  const deskText = [
    "public class HarbourDesk {",
    "  private final Map<String, List<Ferry>> ferriesByPier = new HashMap<>();",
    "  private final Comparator<Ferry> byDeparture = (first, second) -> { return 0; };",
    "  public HarbourDesk(Clock clock) {}",
    "  @Override",
    "  public String toString() { return \"desk(\" + ferriesByPier + \")\"; }",
    "  public <T extends Ferry> List<T> listFerries(",
    "      String pierId,",
    "      Class<T> ferryType) throws DockException {",
    "    return List.of();",
    "  }",
    "  static int countPiers() { return 0; }",
    "  private void closePier(String pierId) {}",
    "  public static class Berth {",
    "    public void moor() {}",
    "  }",
    "  public record Slot(int hour) {}",
    "}",
  ].join("\n");
  const scheduleText = "public interface DockSchedule {\n  Ferry findNext(String pierId);\n  default int countLate() { return 0; }\n  private void log() {}\n}\n";
  const ticketText = "public record Ticket(String ticketId, int seat) {\n  public Ticket {\n  }\n  public String ticketId() { return ticketId; }\n  public boolean isWindowSeat() { return seat % 2 == 0; }\n}\n";
  const deckText = "public enum Deck {\n  UPPER { public int level() { return 2; } },\n  LOWER(1);\n  Deck() {}\n  Deck(int level) {}\n  public int level() { return 1; }\n}\n";

  // when
  const deskNames = readDeclaredPublicMethodNames(deskText, "src/harbour/HarbourDesk.java", "HarbourDesk");
  const scheduleNames = readDeclaredPublicMethodNames(scheduleText, "src/harbour/DockSchedule.java", "DockSchedule");
  const ticketNames = readDeclaredPublicMethodNames(ticketText, "src/harbour/Ticket.java", "Ticket");
  const deckNames = readDeclaredPublicMethodNames(deckText, "src/harbour/Deck.java", "Deck");
  const berthNames = readDeclaredPublicMethodNames(deskText, "src/harbour/HarbourDesk.java", "HarbourDesk.Berth");

  // then
  assert.deepEqual([...deskNames].sort(), ["listFerries", "toString"]);
  assert.deepEqual([...scheduleNames].sort(), ["countLate", "findNext"]);
  assert.deepEqual([...ticketNames].sort(), ["isWindowSeat", "ticketId"]);
  assert.deepEqual([...deckNames], ["level"]);
  assert.deepEqual([...berthNames], ["moor"]);
  assert.equal(readDeclaredPublicMethodNames(deskText, "src/harbour/HarbourDesk.java", "Lighthouse"), null);
  assert.equal(readDeclaredPublicMethodNames("class Pier:\n    pass\n", "src/harbour/pier.py", "Pier"), null);
});

test("should read the public methods of a TypeScript class and leave out its constructor, accessors, private methods and function fields", async () => {
  // given
  const { readDeclaredPublicMethodNames } = await import(path.join(scripts, "check/DeclaredMethods.mjs"));
  const text = [
    "export class BoardingGate {",
    "  private readonly opensAt: string = \"08:00\";",
    "  closeGate = (gateId: string) => this.gates.close(gateId);",
    "  constructor(private readonly gates: Gates) {}",
    "  get isOpen(): boolean { return true; }",
    "  async scanPass({ passId, seat }: BoardingPass,",
    "    scannedAt: Date): Promise<Scan> {",
    "    return this.gates.scan(passId, seat, scannedAt);",
    "  }",
    "  static describeGate<T extends Gate>(gate: T): string { return gate.name; }",
    "  private countScans(): number { return 0; }",
    "  #resetGate(): void {}",
    "  _logScan(): void {}",
    "  protected announce(): void {}",
    "}",
  ].join("\n");
  const shapeText = "export interface GateRules {\n  maxQueue: number;\n  admits(passenger: Passenger): boolean\n  callNext?(): void;\n}\n";

  // when
  const gateNames = readDeclaredPublicMethodNames(text, "src/gate/BoardingGate.ts", "BoardingGate");
  const ruleNames = readDeclaredPublicMethodNames(shapeText, "src/gate/GateRules.ts", "GateRules");

  // then
  assert.deepEqual([...gateNames].sort(), ["describeGate", "scanPass"]);
  assert.deepEqual([...ruleNames].sort(), ["admits", "callNext"]);
});

test("should read the fields of a TypeScript class from its body, its constructor parameters and its assignments", async () => {
  // given
  const { readDeclaredFieldNames } = await import(path.join(scripts, "check/DeclaredFields.mjs"));
  const text = "export class RentalDesk {\n  private readonly opensAt: string = \"08:00\";\n  closedDays = [];\n  constructor(private readonly rentals: Rentals, pricing: Pricing) {\n    this.pricing = pricing;\n  }\n  returnBike(rentalId: string): Rental {\n    const rental = this.rentals.find(rentalId);\n    return rental;\n  }\n}\n";

  // when
  const fieldNames = readDeclaredFieldNames(text, "src/desk/RentalDesk.ts", "RentalDesk");

  // then
  assert.deepEqual([...fieldNames].sort(), ["closedDays", "opensAt", "pricing", "rentals"]);
});

test("should read each generic field of a record header as 1 field and never read a nested record as a field", async () => {
  // given
  const { readDeclaredFieldNames } = await import(path.join(scripts, "check/DeclaredFields.mjs"));
  const text = "public record ShelfReport(Map<Shelf.Code, Line> linesByShelf, DataLoader<String, Book> loader, int pages) {\n  @Builder(toBuilder = true)\n  public record Line(String isbn, Map<String, List<Loan>> loansByMember) {\n    public record Hold(String member) {}\n  }\n  static class Cursor { int at; }\n}\n";

  // when
  const fieldNames = readDeclaredFieldNames(text, "src/shelf/ShelfReport.java", "ShelfReport");
  const lineFieldNames = readDeclaredFieldNames(text, "src/shelf/ShelfReport.java", "Line");

  // then
  assert.deepEqual([...fieldNames].sort(), ["linesByShelf", "loader", "pages"]);
  assert.deepEqual([...lineFieldNames].sort(), ["isbn", "loansByMember"]);
});

test("should accept a method marked unchanged whose parameters hold a comma inside type arguments", () => {
  // given
  const repositoryRoot = createRepository({ [`${SHOP}/RentalDesk.java`]: RENTAL_DESK_TEXT.replace("LocalDate day", "Map<String, List<Rental>> rentalsByBike, DataLoader<String, Rental> loader") });

  // when
  const result = checkTheChangedModel(given => {
    addAnUnchangedShiftMethod(given);
    findClassIn(given, "RentalDesk").methods[1].parameters = [{ name: "rentalsByBike", type: "Map<String, List<Rental>>" }, { name: "loader", type: "DataLoader<String, Rental>" }];
  }, repositoryRoot);

  // then
  assert.deepEqual(result.defects, []);
});

test("should report a field with no type when its class stands in a modified file", () => {
  // when
  const result = checkTheChangedModel(given => {
    markTheDeskModified(given);
    delete findClassIn(given, "RentalDesk").fields[1].type;
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [["field-without-type", "classes[2].fields[1]"]]);
  assert.match(result.defects[0].sentence, /a class of a modified file/);
});

test("should report an existing defect that names no class of the model or misses a key", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.decisions.existingDefects = [
      { class: "RentalDesk", member: "pricing", defect: "the field has no type of its own", fix: "takes the type Pricing", group: 2 },
      { class: "ShiftLog", member: "entries", defect: "the list can hold null", fix: "holds no null", group: 2 },
      { class: "RentalDesk", member: "rentals", defect: "the field is public", group: 2 },
    ];
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [
    ["name-unresolved", "decisions.existingDefects[1].class"],
    ["key-missing", "decisions.existingDefects[2].fix"],
  ]);
});

test("should name an existing defect by its path when its member is missing", () => {
  // given
  const given = createBaseModel();
  given.decisions.existingDefects = [{ class: "RentalDesk", defect: "the field has no type of its own", fix: "takes the type Pricing", group: 2 }];

  // when
  const run = runCheckCommand(given);

  // then
  const keyMissingLines = run.stdout.split("\n").filter(line => line.startsWith("defect\tkey-missing\t"));
  assert.deepEqual(keyMissingLines, ["defect\tkey-missing\tdecisions.existingDefects[0].member\tthe key member is required here and is missing"]);
});

const addAStoreFailureHandler = (given, parameterType) => {
  given.folders[0].innerAbstractions.push({ name: "RentalStoreException.java", kind: "created" });
  given.classes.push({ file: `${SHOP}/RentalStoreException.java`, kindWord: "class", name: "RentalStoreException", zone: "domain", exposed: true, extends: ["StoreException"], fields: [], methods: [] });
  findClassIn(given, "Counter").methods.push({ visibility: "public", name: "answerStoreFailure", parameters: [{ name: "failure", type: parameterType }], returns: "String" });
  for (const exit of given.decisions.exits) exit.failure.handledAt = "Counter#answerStoreFailure";
};

test("should report a handler that takes no parameter of the failed type or of a supertype the model lists", () => {
  // when
  const sameTypeResult = checkTheChangedModel(given => addAStoreFailureHandler(given, "RentalStoreException"));
  const supertypeResult = checkTheChangedModel(given => addAStoreFailureHandler(given, "StoreException"));
  const otherTypeResult = checkTheChangedModel(given => addAStoreFailureHandler(given, "IllegalStateException"));

  // then
  assert.deepEqual(sameTypeResult.defects, []);
  assert.deepEqual(supertypeResult.defects, []);
  assert.deepEqual(otherTypeResult.defects.map(defect => [defect.code, defect.path]), [
    ["handler-takes-other-type", "decisions.exits[0].failure.handledAt"],
    ["handler-takes-other-type", "decisions.exits[1].failure.handledAt"],
  ]);
});

test("should report an entry whose path reaches an exit left to the framework when its responses list no framework response", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.decisions.entries[0].responses = given.decisions.entries[0].responses.filter(response => response.handledAt !== "framework");
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [["framework-response-unlisted", "decisions.entries[0].responses"]]);
  assert.match(result.defects[0].sentence, /the entry Counter#returnBike reaches RentalDesk#returnBike/);
});

test("should report exit-failure-unnamed when the failed of an exit with a handler method names no type", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAStoreFailureHandler(given, "RentalStoreException");
    given.decisions.exits[0].failure.failed = "unknown";
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [["exit-failure-unnamed", "decisions.exits[0].failure.failed"]]);
  assert.match(result.defects[0].sentence, /the exit Rentals#find fails with unknown, which names no type/);
});

test("should report exit-absent-unstated when an exit that reads a reply states no absent", () => {
  // when
  const result = checkTheChangedModel(given => { delete given.decisions.exits[0].failure.absent; });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [["exit-absent-unstated", "decisions.exits[0].failure.absent"]]);
  assert.match(result.defects[0].sentence, /the exit Rentals#find reads a reply that can be empty or missing/);
});

test("should accept an exit that reads a reply when its absent is a value or the word none", () => {
  // when
  const valueResult = checkTheChangedModel(given => { given.decisions.exits[0].failure.absent = "Optional.empty() for an id with no rental"; });
  const noneResult = checkTheChangedModel(given => { given.decisions.exits[0].failure.absent = "none"; });

  // then
  assert.deepEqual(valueResult.defects, []);
  assert.deepEqual(noneResult.defects, []);
});

test("should not report a missing absent on an exit that returns no reply or whose name reads nothing", () => {
  // when
  const noReplyResult = checkTheChangedModel(given => {
    given.classes.find(theClass => theClass.name === "Rentals").methods[0].returns = "void";
    delete given.decisions.exits[0].failure.absent;
  });
  const writeResult = checkTheChangedModel(given => { given.classes.find(theClass => theClass.name === "Rentals").methods[1].returns = "Rental"; });

  // then
  assert.ok(!listCodes(noReplyResult).includes("exit-absent-unstated"));
  assert.deepEqual(writeResult.defects, []);
});

test("should not report a missing absent on a reading exit that returns a boolean or a number, and still report one that returns a value type", () => {
  // given
  const checkTheFindReturning = returnType => checkTheChangedModel(given => {
    given.classes.find(theClass => theClass.name === "Rentals").methods[0].returns = returnType;
    delete given.decisions.exits[0].failure.absent;
  });

  // when
  const booleanResult = checkTheFindReturning("boolean");
  const numberResult = checkTheFindReturning("int");
  const valueTypeResult = checkTheFindReturning("Rental");

  // then
  assert.ok(!listCodes(booleanResult).includes("exit-absent-unstated"));
  assert.ok(!listCodes(numberResult).includes("exit-absent-unstated"));
  assert.deepEqual(listCodes(valueTypeResult), ["exit-absent-unstated"]);
});

const EXISTING_ABSENT_LINE = "exit absent: not checked, existing code that the change does not write: 1 exit with no absent";

const checkTheFindWithNoAbsent = changeTheStore => checkTheChangedModel(given => {
  delete given.decisions.exits[0].failure.absent;
  changeTheStore(given, findClassIn(given, "Rentals"), given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "Rentals.java"));
});

test("should report a missing absent on an exit of a created file and on an exit the change writes in a modified file", () => {
  // when
  const createdResult = checkTheFindWithNoAbsent(() => {});
  const writtenResult = checkTheFindWithNoAbsent((given, rentals, innerAbstraction) => { innerAbstraction.kind = "modified"; });

  // then
  assert.deepEqual(listCodes(createdResult), ["exit-absent-unstated"]);
  assert.deepEqual(listCodes(writtenResult), ["exit-absent-unstated"]);
  assert.ok(!writtenResult.headLines.includes(EXISTING_ABSENT_LINE));
});

test("should count a missing absent on an exit marked unchanged or of an unchanged file as existing code and report no defect", () => {
  // when
  const markedResult = checkTheFindWithNoAbsent((given, rentals, innerAbstraction) => {
    innerAbstraction.kind = "modified";
    rentals.methods[0].unchanged = true;
  });
  const unchangedFileResult = checkTheFindWithNoAbsent((given, rentals, innerAbstraction) => { innerAbstraction.kind = "unchanged"; });

  // then
  assert.ok(!listCodes(markedResult).includes("exit-absent-unstated"));
  assert.ok(!listCodes(unchangedFileResult).includes("exit-absent-unstated"));
  assert.ok(markedResult.headLines.includes(EXISTING_ABSENT_LINE));
  assert.ok(unchangedFileResult.headLines.includes(EXISTING_ABSENT_LINE));
});

test("should not report a missing absent on a reading exit that returns a stream, a collection or an array", () => {
  // given
  const checkTheFindReturning = returnType => checkTheFindWithNoAbsent((given, rentals) => { rentals.methods[0].returns = returnType; });

  // when
  const results = ["Stream<Rental>", "java.util.List<Rental>", "Rental[]", "Promise<Rental[]>", "list[Rental]", "IEnumerable<Rental>"].map(checkTheFindReturning);

  // then
  for (const result of results) assert.ok(!listCodes(result).includes("exit-absent-unstated"));
});

test("should report a missing absent on a reading exit that returns a map, a byte stream, a reader or a nullable list", () => {
  // given
  const checkTheFindReturning = returnType => checkTheFindWithNoAbsent((given, rentals) => { rentals.methods[0].returns = returnType; });

  // when
  const mapResults = ["Map<String, Rental>", "Record<string, Rental>", "dict[str, Rental]"].map(checkTheFindReturning);
  const otherResults = ["InputStream", "Reader", "Stream", "byte[]", "List<Rental>?", "Rental[] | null"].map(checkTheFindReturning);

  // then
  for (const result of mapResults) assert.deepEqual(listCodes(result), ["map-name-without-map-ending", "exit-absent-unstated"]);
  for (const result of otherResults) assert.deepEqual(listCodes(result), ["exit-absent-unstated"]);
});

test("should print an exit with no failure type as not checked when the framework answers it and the entry lists that response", () => {
  // when
  const listedResult = checkTheChangedModel(given => { given.decisions.exits[1].failure.failed = "the store fails"; });
  const unlistedResult = checkTheChangedModel(given => {
    given.decisions.exits[1].failure.failed = "the store fails";
    given.decisions.entries[0].responses = given.decisions.entries[0].responses.filter(response => response.handledAt !== "framework");
  });

  // then
  assert.deepEqual(listedResult.defects, []);
  assert.ok(listedResult.headLines.includes("exit failures: each failed checked for a type; not checked, left to the framework whose response the entry lists: Rentals#save"));
  assert.deepEqual(listCodes(unlistedResult), ["framework-response-unlisted", "exit-failure-unnamed"]);
});

test("should accept a failed that names a library type or a type of the model", () => {
  // when
  const libraryResult = checkTheChangedModel(given => { given.decisions.exits[0].failure.failed = "DataAccessException"; });
  const modelResult = checkTheChangedModel(given => { given.decisions.exits[0].failure.failed = "Rental"; });

  // then
  assert.deepEqual(libraryResult.defects, []);
  assert.deepEqual(modelResult.defects, []);
  assert.ok(libraryResult.headLines.includes("exit failures: each failed checked for a type"));
});

test("should report an existing defect whose group a class of the model also takes", () => {
  // when
  const result = checkTheChangedModel(given => {
    findClassIn(given, "Counter").group = 2;
    given.decisions.existingDefects = [{ class: "RentalDesk", member: "pricing", defect: "the field has no type of its own", fix: "takes the type Pricing", group: 2 }];
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [["existing-defect-group-taken", "decisions.existingDefects[0].group"]]);
});

const markTheInnerAbstractionOf = (given, fileName, kind) => {
  given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === fileName).kind = kind;
};

const PERIOD_CLASS = { file: `${SHOP}/Rental.java`, kindWord: "record", name: "Rental.Period", zone: "domain", exposed: true, fields: [{ name: "hours", type: "int" }],
  methods: [{ visibility: "public", name: "countHours", parameters: [], returns: "int" }] };

test("should compare a nested class of a modified file by its full dotted name when the current tree declares it", () => {
  // given
  const repositoryRoot = createRepository({ [`${SHOP}/Rental.java`]: "record Rental(String rentalId, int hours) {\n  record Period(int hours) {}\n}\n" });

  // when
  const dottedResult = checkTheChangedModel(given => {
    markTheInnerAbstractionOf(given, "Rental.java", "modified");
    given.classes.push({ ...PERIOD_CLASS });
  }, repositoryRoot);
  const bareResult = checkTheChangedModel(given => {
    markTheInnerAbstractionOf(given, "Rental.java", "modified");
    given.classes.push({ ...PERIOD_CLASS, name: "Period" });
  }, repositoryRoot);

  // then
  assert.equal(findDefect(dottedResult, "current-class-unaccounted"), undefined);
  assert.match(findDefect(bareResult, "current-class-unaccounted").sentence, /declares Rental\.Period, which the model/);
});

test("should read a dotted name with no folder as a nested class and a name with a file extension as a file", () => {
  // given
  const given = createBaseModel();
  given.classes.push({ ...PERIOD_CLASS }, { file: "Ledger.kt", kindWord: "class", name: "Ledger", methods: [] });

  // when
  const model = createDesignModel(given);

  // then
  assert.equal(model.findMethod("Rental.Period#countHours")?.name, "countHours");
  assert.equal(model.findClass("Ledger.kt#Ledger")?.name, "Ledger");
});

test("should report the word framework as a response type and print a type the model does not hold as a library type", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.decisions.entries[0].responses.push({ outcome: "the rental id is blank", status: 400, type: "framework" });
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [["framework-as-response-type", "decisions.entries[0].responses[2].type"]]);
  assert.ok(result.headLines.includes("response types: library type, not checked: ProblemDetail"));
});

test("should report a framework handler whose entry lists no response the framework writes for a failed check", () => {
  // when
  const listedResult = checkTheChangedModel(given => { given.decisions.entries[0].handler = "framework"; });
  const unlistedResult = checkTheChangedModel(given => {
    given.decisions.entries[0].handler = "framework";
    given.decisions.entries[0].responses = given.decisions.entries[0].responses.filter(response => response.handledAt !== "framework");
  });

  // then
  assert.deepEqual(listedResult.defects, []);
  assert.deepEqual(listCodes(unlistedResult).filter(code => code !== "framework-response-unlisted"), ["framework-handler-response-unlisted"]);
});

test("should report a migration group on a class of an unchanged file", () => {
  // when
  const result = checkTheChangedModel(given => {
    markTheInnerAbstractionOf(given, "Rental.java", "unchanged");
    findClassIn(given, "Rental").group = 2;
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [["group-on-unchanged-class", "classes[5].group"]]);
});

test("should require says when a question is answered on the author's delegation", () => {
  // given
  const question = { id: "late-fee", fact: "whether a late return costs a fee", recommendation: "no fee", autonomous: "default",
    options: [{ name: "no fee", shape: "Pricing#price ignores the hour" }, { name: "fee", shape: "Pricing#price adds a fee" }] };

  // when
  const withSaysResult = checkTheChangedModel(given => { given.decisions.questions = [{ ...question, answer: { option: "no fee", by: "delegate", says: "the shop owner" } }]; });
  const withoutSaysResult = checkTheChangedModel(given => { given.decisions.questions = [{ ...question, answer: { option: "no fee", by: "delegate" } }]; });

  // then
  assert.deepEqual(withSaysResult.defects, []);
  assert.deepEqual(withoutSaysResult.defects.map(defect => [defect.code, defect.path]), [["key-missing", "decisions.questions[0].answer.says"]]);
});

const commitTheTree = (repositoryRoot, message) => {
  const git = (...words) => spawnSync("git", ["-c", "user.name=Rental Clerk", "-c", "user.email=clerk@rentals.example", ...words], { cwd: repositoryRoot, encoding: "utf8" });
  git("init", "-q");
  git("add", "-A");
  git("commit", "-q", "-m", message);
  return git("rev-parse", "HEAD").stdout.trim();
};

test("should read the tree of the base commit and never the working folder when a base commit is given", () => {
  // given
  const repositoryRoot = createRepository({ [`${SHOP}/RentalDesk.java`]: RENTAL_DESK_TEXT });
  const baseCommit = commitTheTree(repositoryRoot, "the shop before the change");
  fs.writeFileSync(path.join(repositoryRoot, SHOP, "RentalDesk.java"), RENTAL_DESK_TEXT.replace("  public void openShift(LocalDate day) {}\n", ""));
  const removeTheShift = given => {
    markTheDeskModified(given);
    findClassIn(given, "RentalDesk").removed = ["openShift"];
  };
  const given = createBaseModel();
  removeTheShift(given);
  const modelPath = path.join(createTemporaryFolder("design-cases-base-"), "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(given));
  fs.writeFileSync(path.join(path.dirname(modelPath), "base-commit.txt"), `${baseCommit}\n`);

  // when
  const workingResult = checkTheChangedModel(removeTheShift, repositoryRoot);
  const baseResult = checkDesignModel(createDesignModel(given), repositoryRoot, null, [], { treeCommit: baseCommit, baseCommit });
  const commandRun = spawnSync(process.execPath, [path.join(scripts, "checkDesign.mjs"), "--model", modelPath, "--repo", repositoryRoot], { encoding: "utf8" });

  // then
  assert.deepEqual(listCodes(workingResult), ["removed-name-not-in-tree"]);
  assert.deepEqual(baseResult.defects, []);
  assert.match(commandRun.stdout, new RegExp(`current tree: read from .* at the commit ${baseCommit}`));
  assert.equal(commandRun.status, 0, commandRun.stdout);
});

test("should account a private helper class of a test file to its test", () => {
  // given
  const repositoryRoot = createRepository({
    "t/CounterTest.java": "class CounterTest {\n  public void shouldReturnTheBikeWhenTheRentalIsOpen() {}\n  private static class FakeRentals implements Rentals {\n    public Rental find(String rentalId) { return null; }\n  }\n}\n",
  });

  // when
  const result = checkTheChangedModel(given => {
    given.folders.push({ path: "t", kind: "modified", innerAbstractions: [{ name: "CounterTest.java", kind: "modified" }] });
    given.classes.push({ file: "t/CounterTest.java", kindWord: "class", name: "CounterTest", zone: "in", exposed: false, does: "coordinates",
      methods: [{ visibility: "public", name: "shouldReturnTheBikeWhenTheRentalIsOpen", unchanged: true, parameters: [], returns: "void" }] });
  }, repositoryRoot);

  // then
  assert.deepEqual(result.defects, []);
});

test("should report an existing defect that is both fixed and not fixed, and one that is neither", () => {
  // given
  const defect = { class: "RentalDesk", member: "pricing", defect: "the field has no type of its own" };

  // when
  const result = checkTheChangedModel(given => {
    given.decisions.existingDefects = [
      { ...defect, notFixed: "the pricing module is frozen until the next season" },
      { ...defect, fix: "takes the type Pricing", group: 2, notFixed: "the pricing module is frozen" },
      { ...defect },
    ];
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [
    ["existing-defect-fixed-and-not-fixed", "decisions.existingDefects[1]"],
    ["existing-defect-neither-fixed-nor-not-fixed", "decisions.existingDefects[2]"],
  ]);
});

test("should name an existing defect by its path in the sentence when its member is missing", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.decisions.existingDefects = [
      { class: "RentalDesk", member: "pricing", defect: "the field has no type of its own" },
      { class: "RentalDesk", defect: "the field has no type of its own" },
    ];
  });

  // then
  const sentences = result.defects.filter(defect => defect.code === "existing-defect-neither-fixed-nor-not-fixed").map(defect => defect.sentence);
  assert.deepEqual(sentences, [
    "the existing defect of RentalDesk#pricing holds neither fix and group nor notFixed, and holds 1 of them",
    "the existing defect of decisions.existingDefects[1] holds neither fix and group nor notFixed, and holds 1 of them",
  ]);
});

test("should report as a recheck case an exit on the path of a changed entry that the exits do not list", () => {
  // when
  const result = checkTheChangedModel(given => {
    findClassIn(given, "Rentals").methods.push({ visibility: "public", name: "countOpen", parameters: [], returns: "int" });
    findDeskMethod(given).calls.push("Rentals#countOpen");
    findDeskMethod(given).body = `${findDeskMethod(given).body.replace("return rental;", "rentals.countOpen();\nreturn rental;")}`;
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.recheck]), [["exit-unlisted", true]]);
  assert.match(result.defects[0].sentence, /the entry Counter#returnBike reaches Rentals#countOpen, a method of the exit class Rentals/);
});

const SEASON_SPLIT = "split Pricing#price into a season tariff and an hour rate";

const CEILING_OF_SHAPE_RUNS = 3;

// Shape run 3, the last shape run that the ceiling allows, keeps 2 items on Pricing.
const LAST_SHAPE_RUN = { run: CEILING_OF_SHAPE_RUNS, text: ["## Simplicity", "1. Class `Pricing`", "   - Unnamed Part Failure: Pricing also splits the season.", "2. Class `Pricing`", "   - Prediction Failure: Pricing#price also rates the hour.", ""].join("\n"), classes: [] };

const checkTheChangedModelAtTheCeiling = (changeTheModel, ceiling = CEILING_OF_SHAPE_RUNS) => {
  const given = createBaseModel();
  changeTheModel(given);
  return checkDesignModel(createDesignModel(given), null, null, [LAST_SHAPE_RUN], undefined, [], [], ceiling);
};

test("should report open-without-a-ceiling when a shape-run finding is open after the ceiling and the input states no ceiling", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.decisions.findings = [{ run: 3, number: 1, check: "S2", openAfterCeiling: SEASON_SPLIT }, { run: 3, number: 2, closedBy: "splits the hour rate" }];
  }, null, null, [LAST_SHAPE_RUN]);

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path, Boolean(defect.question), defect.recheck]), [["open-without-a-ceiling", "decisions.findings[0].openAfterCeiling", false, false]]);
  assert.match(result.defects[0].sentence, /^the item 1 \(S2\) of shape run 3 holds openAfterCeiling, and the input states no ceiling of shape runs, so no ceiling ends the shape loop/);
});

test("should report open-without-a-ceiling when the shape runs did not reach the ceiling", () => {
  // when
  const result = checkTheChangedModelAtTheCeiling(given => {
    given.decisions.findings = [{ run: 3, number: 1, openAfterCeiling: SEASON_SPLIT }, { run: 3, number: 2, closedBy: "splits the hour rate" }];
  }, 4);

  // then
  assert.deepEqual(listCodes(result), ["open-without-a-ceiling"]);
  assert.match(result.defects[0].sentence, /the shape runs reached 3 of the ceiling of 4/);
});

test("should report open-without-a-ceiling also when a decided reason stands beside openAfterCeiling and the input states no ceiling", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.decisions.findings = [{ run: 3, number: 1, openAfterCeiling: SEASON_SPLIT, reason: "fix apart", says: "the tariff split waits", decidedBy: "caller" }, { run: 3, number: 2, closedBy: "splits the hour rate" }];
  }, null, null, [LAST_SHAPE_RUN]);

  // then
  assert.deepEqual(listCodes(result), ["open-without-a-ceiling"]);
});

test("should report open-after-ceiling as a question defect when a shape-run finding is open after the ceiling with no decided reason", () => {
  // when
  const result = checkTheChangedModelAtTheCeiling(given => {
    given.decisions.findings = [{ run: 3, number: 1, check: "S2", openAfterCeiling: SEASON_SPLIT }, { run: 3, number: 2, closedBy: "splits the hour rate" }];
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path, defect.question, defect.recheck]), [["open-after-ceiling", "decisions.findings[0].openAfterCeiling", true, false]]);
  assert.match(result.defects[0].sentence, /^the item 1 \(S2\) of shape run 3 is open after the ceiling, and no reason class with says and decidedBy leaves it, so the plan ends with the outcome question/);
});

test("should report open-after-ceiling when a finding open after the ceiling holds a reason with no decidedBy, beside finding-closed-and-left", () => {
  // when
  const result = checkTheChangedModelAtTheCeiling(given => {
    given.decisions.findings = [{ run: 3, number: 1, openAfterCeiling: SEASON_SPLIT, reason: "fix apart", says: "the designer leaves it" }, { run: 3, number: 2, closedBy: "splits the hour rate" }];
  });

  // then
  assert.deepEqual(listCodes(result), ["finding-closed-and-left", "open-after-ceiling"]);
});

test("should report no defect when the user or the decided list gave a finding open after the ceiling a reason with says and decidedBy", () => {
  // when
  const result = checkTheChangedModelAtTheCeiling(given => {
    given.decisions.findings = [
      { run: 3, number: 1, openAfterCeiling: SEASON_SPLIT, reason: "question to the author", says: "keep 1 price method for this change", decidedBy: "user" },
      { run: 3, number: 2, openAfterCeiling: SEASON_SPLIT, reason: "fix apart", says: "the tariff split waits for the season ticket", decidedBy: "caller" },
    ];
  });

  // then
  assert.deepEqual(result.defects, []);
});

test("should report finding-reason-outside-list on a decided reason of a finding open after the ceiling that is not a reason class", () => {
  // when
  const result = checkTheChangedModelAtTheCeiling(given => {
    given.decisions.findings = [{ run: 3, number: 1, openAfterCeiling: SEASON_SPLIT, reason: "too hard", says: "s", decidedBy: "user" }, { run: 3, number: 2, closedBy: "splits the hour rate" }];
  });

  // then
  assert.deepEqual(listCodes(result), ["finding-reason-outside-list"]);
});

test("should report no open-after-ceiling when the tree closes the shape-run finding", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.decisions.findings = [{ run: 3, number: 1, closedBy: "split Pricing#price into a season tariff and an hour rate in shape run 4" }];
  });

  // then
  assert.deepEqual(result.defects, []);
});

const movePricingToTheInZone = given => { findClassIn(given, "Pricing").zone = "in"; };

test("should apply the default zone order only under a module with the backend layout and name each folder outside it once", () => {
  // when
  const layoutResult = checkTheChangedModel(movePricingToTheInZone);
  const outsideResult = checkTheChangedModel(given => {
    movePricingToTheInZone(given);
    given.folders[0].innerAbstractions = given.folders[0].innerAbstractions.filter(innerAbstraction => innerAbstraction.name !== "Pricing.java");
    given.folders.push({ path: "src/billing", kind: "created", innerAbstractions: [{ name: "Pricing.java", kind: "created" }] });
    findClassIn(given, "Pricing").file = "src/billing/Pricing.java";
  });

  // then
  assert.ok(listCodes(layoutResult).includes("zone-order-broken"));
  assert.ok(!listCodes(outsideResult).includes("zone-order-broken"));
  assert.deepEqual(outsideResult.headLines.filter(line => line.startsWith("zone order: not applied")), ["zone order: not applied to src/billing"]);
});

// The model whose Pricing moved into its own folder and holds the rentals, so the folders in and pricing reach each other.
const movePricingApart = given => {
  given.folders.push({ path: "src/shop/pricing", kind: "created", innerAbstractions: [{ name: "Pricing.java", kind: "created" }] });
  given.folders[0].innerAbstractions = given.folders[0].innerAbstractions.filter(innerAbstraction => innerAbstraction.name !== "Pricing.java");
  const pricing = findClassIn(given, "Pricing");
  pricing.file = "src/shop/pricing/Pricing.java";
  pricing.fields = [{ name: "rentals", type: "Rentals" }];
};

const leaveTheFolderCycleOutsideTheChange = given => {
  movePricingApart(given);
  const cycleLine = findDefect(checkDesignModel(createDesignModel(given)), "folder-cycle");
  given.decisions.scriptCases.push({ code: "folder-cycle", name: cycleLine.name, text: cycleLine.sentence, reason: "outside the change" });
};

const RENTAL_FILES = {
  [`${SHOP}/RentalDesk.java`]: "class RentalDesk { private Pricing pricing; }\n",
  [`${SHOP}/Rentals.java`]: "interface Rentals {}\n",
  [`${SHOP}/Rental.java`]: "record Rental(String rentalId) {}\n",
};

test("should clear a folder cycle left outside the change when every edge of it stands in the base commit, and report outside-the-change-but-changed when 1 edge does not", () => {
  // given
  const olderCycleRoot = createRepository({ ...RENTAL_FILES, "src/shop/pricing/Pricing.java": "class Pricing { private Rentals rentals; int price(Rental rental) { return 0; } }\n" });
  const olderCycleBase = commitTheTree(olderCycleRoot, "the shop with the pricing folder");
  const newEdgeRoot = createRepository({ ...RENTAL_FILES, "src/shop/pricing/Pricing.java": "class Pricing { int price() { return 0; } }\n" });
  const newEdgeBase = commitTheTree(newEdgeRoot, "the shop before the pricing reads rentals");
  const given = createBaseModel();
  leaveTheFolderCycleOutsideTheChange(given);

  // when
  const olderCycle = checkDesignModel(createDesignModel(given), olderCycleRoot, null, [], { treeCommit: olderCycleBase, baseCommit: olderCycleBase });
  const newEdge = checkDesignModel(createDesignModel(given), newEdgeRoot, null, [], { treeCommit: newEdgeBase, baseCommit: newEdgeBase });
  const notRead = checkDesignModel(createDesignModel(given));

  // then
  assert.equal(findDefect(olderCycle, "folder-cycle").foundWrong, true);
  assert.equal(findDefect(olderCycle, "outside-the-change-but-changed"), undefined);
  assert.deepEqual(olderCycle.unmatchedScriptCases, []);
  assert.equal(findDefect(newEdge, "folder-cycle").foundWrong, false);
  assert.equal(findDefect(newEdge, "outside-the-change-but-changed").sentence, "the folder cycle is left as outside the change, and no relation of the base commit makes its edge src/shop/pricing -> src/shop/in");
  assert.deepEqual(newEdge.unmatchedScriptCases, []);
  assert.equal(findDefect(notRead, "outside-the-change-but-changed").sentence, "the folder cycle is left as outside the change, and no --repo given, so its edges are not read in the base commit");
});

const RENTAL_PERIOD = { file: `${SHOP}/Rental.java`, kindWord: "record", name: "Rental.Period", fields: [{ name: "hours", type: "int" }], methods: [{ visibility: "public", name: "countHours", parameters: [], returns: "int" }] };

const listDataFlowCodes = result => listCodes(result).filter(code => ["data-source-missing", "body-call-unresolved", "argument-count-differs", "body-call-not-in-calls"].includes(code));

const readThePeriodOnReturn = (periodLine, given) => {
  given.classes.push(structuredClone(RENTAL_PERIOD));
  const returnBike = findDeskMethod(given);
  returnBike.parameters.push({ name: "period", type: "Rental.Period" });
  returnBike.calls.push("Rental.Period#countHours");
  returnBike.body = `Rental rental = rentals.find(rentalId);\n${periodLine}\nint price = pricing.price(rental);\nrentals.save(rental);\nreturn rental;`;
};

test("should resolve a receiver of a nested type by its dotted name and report a member the nested type lacks", () => {
  // when
  const heldResult = checkTheChangedModel(given => readThePeriodOnReturn("int hours = period.countHours();", given));
  const missingResult = checkTheChangedModel(given => readThePeriodOnReturn("int minutes = period.countMinutes();", given));

  // then
  assert.deepEqual(listDataFlowCodes(heldResult), []);
  assert.deepEqual(listDataFlowCodes(missingResult), ["body-call-unresolved"]);
  assert.match(findDefect(missingResult, "body-call-unresolved").sentence, /calls period\.countMinutes, and Rental\.Period holds no method and no field countMinutes$/);
});

const addTheFailureClass = given => {
  given.folders[0].innerAbstractions.push({ name: "RentalStoreException.java", kind: "created" });
  given.classes.push({ file: `${SHOP}/RentalStoreException.java`, kindWord: "class", name: "RentalStoreException", zone: "domain", exposed: true, extends: ["RuntimeException"], fields: [], methods: [] });
};

const addTheLineToReturn = (line, given) => {
  findDeskMethod(given).body = `Rental rental = rentals.find(rentalId);\n${line}\nint price = pricing.price(rental);\nrentals.save(rental);\nreturn rental;`;
};

test("should accept a member that a library supertype, a supertype of the model, the root object or an enum holds and report one on a class with no outside supertype", () => {
  // when
  const librarySupertype = checkTheChangedModel(given => {
    addTheFailureClass(given);
    const returnBike = findDeskMethod(given);
    returnBike.parameters.push({ name: "failure", type: "RentalStoreException" });
    addTheLineToReturn("rentals.find(failure.getMessage());", given);
  });
  const rootObject = checkTheChangedModel(given => addTheLineToReturn("String kind = rental.getClass().getSimpleName();", given));
  const enumMembers = checkTheChangedModel(given => {
    findClassIn(given, "Rental").kindWord = "enum";
    addTheLineToReturn("int count = Rental.values().length;\nString label = rental.name();", given);
  });
  const modelSupertype = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.push({ name: "Priced.java", kind: "created" });
    given.classes.push({ file: `${SHOP}/Priced.java`, kindWord: "interface", name: "Priced", zone: "domain", exposed: true, methods: [{ visibility: "public", name: "basePrice", parameters: [], returns: "int" }] });
    findClassIn(given, "Rental").implements = ["Priced"];
    addTheLineToReturn("int base = rental.basePrice();", given);
  });
  const noSupertype = checkTheChangedModel(given => addTheLineToReturn("int twice = pricing.priceTwice(rental);", given));

  // then
  assert.deepEqual(listDataFlowCodes(librarySupertype), []);
  assert.deepEqual(listDataFlowCodes(rootObject), []);
  assert.deepEqual(listDataFlowCodes(enumMembers), []);
  assert.deepEqual(listDataFlowCodes(modelSupertype), []);
  assert.deepEqual(listDataFlowCodes(noSupertype), ["body-call-unresolved"]);
  assert.match(findDefect(noSupertype, "body-call-unresolved").sentence, /Pricing holds no method and no field priceTwice$/);
});

const refuseOnFailure = (catchHead, refused, given) => {
  findClassIn(given, "Pricing").methods.push({ visibility: "public", name: "refuse", parameters: [{ name: "failure", type: "RentalStoreException" }], returns: "void" });
  const returnBike = findDeskMethod(given);
  returnBike.calls.push("Pricing#refuse");
  returnBike.body = `Rental rental = rentals.find(rentalId);\ntry {\n  pricing.price(rental);\n} catch (${catchHead}) {\n  pricing.refuse(${refused});\n}\nrentals.save(rental);\nreturn rental;`;
};

test("should read the variable of a catch clause as declared and report a value the clause does not declare", () => {
  // when
  const caught = checkTheChangedModel(given => refuseOnFailure("RentalStoreException failure", "failure", given));
  const undeclared = checkTheChangedModel(given => refuseOnFailure("RentalStoreException failure", "error", given));
  const multiCatch = checkTheChangedModel(given => refuseOnFailure("RentalStoreException | IllegalStateException failure", "failure", given));

  // then
  assert.deepEqual(listDataFlowCodes(caught), []);
  assert.deepEqual(listDataFlowCodes(undeclared), ["data-source-missing"]);
  assert.match(findDefect(undeclared, "data-source-missing").sentence, /passes error to pricing\.refuse, and error is no parameter/);
  assert.deepEqual(listDataFlowCodes(multiCatch), []);
});

const returnInsideATry = (findArgument, given) => {
  findDeskMethod(given).body = `try (var rental = rentals.find(${findArgument})) {\n  pricing.price(rental);\n  rentals.save(rental);\n  return rental;\n}`;
};

test("should read the resource of a try as declared and still check the call that opens it", () => {
  // when
  const resource = checkTheChangedModel(given => returnInsideATry("rentalId", given));
  const missing = checkTheChangedModel(given => returnInsideATry("bikeId", given));

  // then
  assert.deepEqual(listDataFlowCodes(resource), []);
  assert.deepEqual(listDataFlowCodes(missing), ["data-source-missing"]);
  assert.match(findDefect(missing, "data-source-missing").sentence, /passes bikeId to rentals\.find/);
  assert.equal(missing.defects.some(defect => /\b(?:var|try)\b/.test(defect.sentence)), false);
});

const priceEachDay = (dayArgument, given) => {
  findClassIn(given, "Pricing").methods.push({ visibility: "public", name: "priceDay", parameters: [{ name: "day", type: "int" }], returns: "int" });
  const returnBike = findDeskMethod(given);
  returnBike.parameters.push({ name: "count", type: "int" });
  returnBike.calls.push("Pricing#priceDay");
  addTheLineToReturn(`for (int day = 0; day < count; day++) {\n  pricing.priceDay(${dayArgument});\n}`, given);
};

const moveTheDeskToTypeScript = given => {
  given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "RentalDesk.java").name = "RentalDesk.ts";
  const desk = findClassIn(given, "RentalDesk");
  desk.file = `${SHOP}/RentalDesk.ts`;
  desk.fields.push({ name: "rentalsById", type: "Map<string, Rental>" });
  findDeskMethod(given).body = "const rental = rentals.find(rentalId);\nfor (const [openRentalId, openRental] of rentalsById) {\n  pricing.price(openRental);\n}\nrentals.save(rental);\nreturn rental;";
};

test("should read an indexed loop, a destructured for-of and a pattern variable as declared", () => {
  // when
  const indexedLoop = checkTheChangedModel(given => priceEachDay("day", given));
  const destructured = checkTheChangedModel(moveTheDeskToTypeScript);
  const patternVariable = checkTheChangedModel(given => {
    findDeskMethod(given).parameters.push({ name: "found", type: "Object" });
    findDeskMethod(given).body = "if (found instanceof Rental rental) {\n  pricing.price(rental);\n  rentals.save(rental);\n}\nreturn rentals.find(rentalId);";
  });
  const undeclared = checkTheChangedModel(given => priceEachDay("hour", given));

  // then
  assert.deepEqual(listDataFlowCodes(indexedLoop), []);
  assert.deepEqual(listDataFlowCodes(destructured), []);
  assert.deepEqual(listDataFlowCodes(patternVariable), []);
  assert.deepEqual(listDataFlowCodes(undeclared), ["data-source-missing"]);
  assert.match(findDefect(undeclared, "data-source-missing").sentence, /passes hour to pricing\.priceDay/);
});

const RENTAL_WITH_SPAN_TEXT = "public record Rental(String rentalId, int hours) {\n  public record Span(int hours) {}\n}\n";

const renameTheSpan = (oldName, given) => {
  given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "Rental.java").kind = "modified";
  given.classes.push({ ...structuredClone(RENTAL_PERIOD), oldName, methods: [] });
};

test("should account the old name of a renamed nested type and report another public method the model leaves out once, as method-unlisted", () => {
  // given
  const spanRoot = createRepository({ [`${SHOP}/Rental.java`]: RENTAL_WITH_SPAN_TEXT });
  const extraMemberRoot = createRepository({ [`${SHOP}/Rental.java`]: RENTAL_WITH_SPAN_TEXT.replace("}\n}\n", "}\n  public int countDays() { return 0; }\n}\n") });

  // when
  const innerOldName = checkTheChangedModel(given => renameTheSpan("Span", given), spanRoot);
  const dottedOldName = checkTheChangedModel(given => renameTheSpan("Rental.Span", given), spanRoot);
  const extraMember = checkTheChangedModel(given => renameTheSpan("Span", given), extraMemberRoot);

  // then
  assert.equal(findDefect(innerOldName, "current-member-unaccounted"), undefined);
  assert.equal(findDefect(dottedOldName, "current-member-unaccounted"), undefined);
  assert.deepEqual(extraMember.defects.filter(defect => /countDays/.test(defect.sentence)).map(defect => defect.code), ["method-unlisted"]);
});

const nestThePeriodAndItsUnit = given => {
  const rental = findClassIn(given, "Rental");
  rental.fields.push({ name: "periods", type: "List<Rental.Period>" });
  rental.methods.push({ visibility: "public", name: "countHours", parameters: [], returns: "int", calls: ["Rental.Period#countHours"] });
  given.classes.push({ ...structuredClone(RENTAL_PERIOD), fields: [{ name: "hours", type: "int" }, { name: "unit", type: "Rental.Unit" }] });
  given.classes.push({ file: `${SHOP}/Rental.java`, kindWord: "enum", name: "Rental.Unit", fields: [{ name: "HOUR" }, { name: "DAY" }], methods: [] });
};

const sealTheOutcome = given => {
  given.folders[0].innerAbstractions.push({ name: "Outcome.java", kind: "created" });
  given.classes.push({ file: `${SHOP}/Outcome.java`, kindWord: "sealed interface", name: "Outcome", zone: "domain", exposed: true, methods: [{ visibility: "public", name: "returned", parameters: [{ name: "rental", type: "Rental" }], returns: "Outcome", calls: ["Outcome.Returned"] }] });
  given.classes.push({ file: `${SHOP}/Outcome.java`, kindWord: "record", name: "Outcome.Returned", zone: "domain", exposed: true, implements: ["Outcome"], fields: [{ name: "rental", type: "Rental" }], methods: [] });
};

const reachThePricingFromThePeriod = given => {
  given.classes.push({ ...structuredClone(RENTAL_PERIOD), methods: [{ visibility: "public", name: "countHours", parameters: [], returns: "int", calls: ["Pricing#price"] }] });
  findClassIn(given, "Pricing").fields = [{ name: "period", type: "Rental.Period" }];
};

const PRICING_CYCLE_TEXT = "the classes reach each other in a cycle: Pricing -> Rental -> Pricing";

test("should read a nested class as its outer class in the class graph and keep a cycle through a nested class of another file", () => {
  // when
  const nestedSibling = checkTheChangedModel(nestThePeriodAndItsUnit);
  const sealedType = checkTheChangedModel(sealTheOutcome);
  const otherFile = checkTheChangedModel(reachThePricingFromThePeriod);

  // then
  assert.equal(findDefect(nestedSibling, "cycle"), undefined);
  assert.equal(findDefect(sealedType, "cycle"), undefined);
  assert.deepEqual(otherFile.defects.filter(defect => defect.code === "cycle").map(defect => defect.sentence), [PRICING_CYCLE_TEXT]);
});

test("should keep reporting a cycle through a nested class of another file when the designer marked its text of the split graph found wrong", () => {
  // when
  const result = checkTheChangedModel(given => {
    reachThePricingFromThePeriod(given);
    given.decisions.scriptCases = [{ code: "cycle", name: "Pricing", text: "the classes reach each other in a cycle: Pricing -> Rental.Period -> Pricing", reason: "a nested type is part of its outer type" }];
  });

  // then
  const cycle = findDefect(result, "cycle");
  assert.equal(cycle.sentence, PRICING_CYCLE_TEXT);
  assert.equal(cycle.foundWrong, false);
  assert.deepEqual(result.unmatchedScriptCases.map(scriptCase => scriptCase.text), ["the classes reach each other in a cycle: Pricing -> Rental.Period -> Pricing"]);
});

const SQL_TEXT_BLOCK = 'Rental rental = rentals.find("""\n  SELECT coalesce(returned_at, rented_at) FROM rental WHERE id = ?;\n  """);';

test("should read no call inside a string or a text block and still check the calls around it", () => {
  // when
  const textBlock = checkTheChangedModel(given => { findDeskMethod(given).body = `${SQL_TEXT_BLOCK}\nint price = pricing.price(rental);\nrentals.save(rental);\nreturn rental;`; });
  const plainString = checkTheChangedModel(given => { findDeskMethod(given).body = 'Rental rental = rentals.find("SELECT max(hours) FROM rental");\nint price = pricing.price(rental);\nrentals.save(rental);\nreturn rental;'; });
  const missingAfter = checkTheChangedModel(given => { findDeskMethod(given).body = `${SQL_TEXT_BLOCK}\nint price = pricing.price(missingRental);\nrentals.save(rental);\nreturn rental;`; });

  // then
  assert.deepEqual(listDataFlowCodes(textBlock), []);
  assert.deepEqual(listDataFlowCodes(plainString), []);
  assert.deepEqual(listDataFlowCodes(missingAfter), ["data-source-missing"]);
  assert.match(findDefect(missingAfter, "data-source-missing").sentence, /passes missingRental to pricing\.price/);
});

const addTheFailingSubstitute = (folderPath, given) => {
  const fileName = folderPath === SHOP ? "RentalsFailingEverySave.java" : "CounterTest.java";
  const className = folderPath === SHOP ? "RentalsFailingEverySave" : "CounterTest.RentalsFailingEverySave";
  if (folderPath === SHOP) given.folders[0].innerAbstractions.push({ name: fileName, kind: "created" });
  else given.folders.push({ path: folderPath, kind: "created", innerAbstractions: [{ name: fileName, kind: "created" }] });
  given.classes.push({ file: `${folderPath}/${fileName}`, kindWord: "class", name: className, zone: "in", exposed: false, implements: ["Rentals"], methods: [{ visibility: "public", name: "save", parameters: [{ name: "rental", type: "Rental" }], returns: "void" }] });
};

test("should leave a class of a test file out of the zone order and report a production class that breaks it", () => {
  // when
  const testClass = checkTheChangedModel(given => addTheFailingSubstitute("src/test/shop/in", given));
  const productionClass = checkTheChangedModel(given => addTheFailingSubstitute(SHOP, given));

  // then
  assert.equal(findDefect(testClass, "zone-order-broken"), undefined);
  assert.deepEqual(productionClass.defects.filter(defect => defect.code === "zone-order-broken").map(defect => defect.path), [`classes[${createBaseModel().classes.length}].implements[0]`]);
});

test("should accept a method marked unchanged whose parameter of a nested type the current file writes by its inner name and report it when the file adds a parameter", () => {
  // given
  const deskText = "class RentalDesk {\n  public Rental returnBike(String rentalId) { return null; }\n  public void openShift(Period period) {}\n}\n";
  const markThePeriodShiftUnchanged = given => {
    markTheDeskModified(given);
    given.classes.push(structuredClone(RENTAL_PERIOD));
    findClassIn(given, "RentalDesk").methods.push({ visibility: "public", name: "openShift", unchanged: true, parameters: [{ name: "period", type: "Rental.Period" }], returns: "void", calls: [] });
  };

  // when
  const sameResult = checkTheChangedModel(markThePeriodShiftUnchanged, createRepository({ [`${SHOP}/RentalDesk.java`]: deskText }));
  const changedResult = checkTheChangedModel(markThePeriodShiftUnchanged, createRepository({ [`${SHOP}/RentalDesk.java`]: deskText.replace("Period period", "Period period, String clerkId") }));

  // then
  assert.equal(findDefect(sameResult, "method-changed-but-marked-unchanged"), undefined);
  assert.equal(findDefect(changedResult, "method-changed-but-marked-unchanged").path, "classes[2].methods[1].unchanged");
});

test("should accept a method marked unchanged whose return type of a nested type the current file writes by its inner name and report it when the file returns another type", () => {
  // given
  const deskText = "class RentalDesk {\n  public Rental returnBike(String rentalId) { return null; }\n  public Period openShift(String clerkId) { return null; }\n}\n";
  const markThePeriodShiftUnchanged = given => {
    markTheDeskModified(given);
    given.classes.push(structuredClone(RENTAL_PERIOD));
    findClassIn(given, "RentalDesk").methods.push({ visibility: "public", name: "openShift", unchanged: true, parameters: [{ name: "clerkId", type: "String" }], returns: "Rental.Period", calls: [] });
  };

  // when
  const innerNameResult = checkTheChangedModel(markThePeriodShiftUnchanged, createRepository({ [`${SHOP}/RentalDesk.java`]: deskText }));
  const dottedNameResult = checkTheChangedModel(markThePeriodShiftUnchanged, createRepository({ [`${SHOP}/RentalDesk.java`]: deskText.replace("public Period", "public Rental.Period") }));
  const otherTypeResult = checkTheChangedModel(markThePeriodShiftUnchanged, createRepository({ [`${SHOP}/RentalDesk.java`]: deskText.replace("public Period", "public Span") }));

  // then
  assert.equal(findDefect(innerNameResult, "method-changed-but-marked-unchanged"), undefined);
  assert.equal(findDefect(dottedNameResult, "method-changed-but-marked-unchanged"), undefined);
  assert.equal(findDefect(otherTypeResult, "method-changed-but-marked-unchanged").path, "classes[2].methods[1].unchanged");
});

const COUNTER_TEST_TEXT = "class CounterTest {\n  @Test\n  void shouldReturnTheBikeWhenTheRentalIsOpen() {}\n  @Test\n  void shouldRefuseAReturnWhenTheRentalIdIsBlank() {}\n  // void shouldRefuseAReturnWhenTheShopIsClosed() {}\n}\n";

const removeTheBlankIdTest = (test, file = "t/CounterTest.java") => given => {
  given.decisions.tests.removed = [{ class: "Counter", file, test, why: "the check of a blank rental id moves into RentalId, whose own tests cover it" }];
};

test("should accept a removed test that its file holds and report a removed test whose name or file the current tree does not hold", () => {
  // given
  const repositoryRoot = createRepository({ "t/CounterTest.java": COUNTER_TEST_TEXT });

  // when
  const heldResult = checkTheChangedModel(removeTheBlankIdTest("shouldRefuseAReturnWhenTheRentalIdIsBlank"), repositoryRoot);
  const commentedResult = checkTheChangedModel(removeTheBlankIdTest("shouldRefuseAReturnWhenTheShopIsClosed"), repositoryRoot);
  const otherFileResult = checkTheChangedModel(removeTheBlankIdTest("shouldRefuseAReturnWhenTheRentalIdIsBlank", "t/DeskTest.java"), repositoryRoot);
  const noTreeResult = checkTheChangedModel(removeTheBlankIdTest("shouldRefuseAReturnWhenTheShopIsClosed"));

  // then
  assert.deepEqual(heldResult.defects, []);
  assert.deepEqual(commentedResult.defects.map(defect => [defect.code, defect.path, defect.name, defect.sentence]), [["removed-test-not-in-tree", "decisions.tests.removed[0]", "t/CounterTest.java#shouldRefuseAReturnWhenTheShopIsClosed", "the current file t/CounterTest.java holds no test shouldRefuseAReturnWhenTheShopIsClosed to remove"]]);
  assert.deepEqual(otherFileResult.defects.map(defect => defect.sentence), ["the current tree holds no file t/DeskTest.java to remove"]);
  assert.deepEqual(noTreeResult.defects, []);
});

test("should find a removed test named by a text with spaces, as a script test names it", () => {
  // given
  const repositoryRoot = createRepository({ "t/counter.test.js": "test(\"should refuse a return when the rental id is blank\", () => {});\n" });

  // when
  const heldResult = checkTheChangedModel(removeTheBlankIdTest("should refuse a return when the rental id is blank", "t/counter.test.js"), repositoryRoot);
  const missingResult = checkTheChangedModel(removeTheBlankIdTest("should refuse a return when the shop is closed", "t/counter.test.js"), repositoryRoot);

  // then
  assert.deepEqual(heldResult.defects, []);
  assert.deepEqual(listCodes(missingResult), ["removed-test-not-in-tree"]);
});

test("should require every key of a removed test and a class of the model", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.decisions.tests.removed = [{ class: "ReturnClerk", file: "t/CounterTest.java", test: "shouldRefuseAReturnWhenTheRentalIdIsBlank" }];
  });

  // then
  assert.deepEqual(result.defects.map(defect => [defect.code, defect.path]), [["name-unresolved", "decisions.tests.removed[0].class"], ["key-missing", "decisions.tests.removed[0].why"]]);
});

const listKeyMissingLinesOfTheRemovedTest = removedTest => {
  const given = createBaseModel();
  given.decisions.tests.removed = [removedTest];
  return runCheckCommand(given).stdout.split("\n").filter(line => line.startsWith("defect\tkey-missing\t"));
};

test("should name a removed test by its path when its file is missing", () => {
  // when
  const lines = listKeyMissingLinesOfTheRemovedTest({ class: "Counter", test: "shouldRefuseAReturnWhenTheRentalIdIsBlank", why: "the check of a blank rental id leaves with its class" });

  // then
  assert.deepEqual(lines, ["defect\tkey-missing\tdecisions.tests.removed[0].file\tthe key file is required here and is missing"]);
});

test("should name a removed test by its path when its test is missing", () => {
  // when
  const lines = listKeyMissingLinesOfTheRemovedTest({ class: "Counter", file: "t/CounterTest.java", why: "the check of a blank rental id leaves with its class" });

  // then
  assert.deepEqual(lines, ["defect\tkey-missing\tdecisions.tests.removed[0].test\tthe key test is required here and is missing"]);
});

test("should name a removed test by its path when its file and its test are missing", () => {
  // when
  const lines = listKeyMissingLinesOfTheRemovedTest({ class: "Counter", why: "the check of a blank rental id leaves with its class" });

  // then
  assert.deepEqual(lines, [
    "defect\tkey-missing\tdecisions.tests.removed[0].file\tthe key file is required here and is missing",
    "defect\tkey-missing\tdecisions.tests.removed[0].test\tthe key test is required here and is missing",
  ]);
});

const listDefectsOfTheRemovedTestClass = result => result.defects.filter(defect => defect.path === "decisions.tests.removed[0].class").map(defect => [defect.code, defect.sentence]);

const removeTheBlankIdTestOf = className => given => {
  given.decisions.tests.removed = [{ class: className, file: "t/CounterTest.java", test: "shouldRefuseAReturnWhenTheRentalIdIsBlank", why: "the check of a blank rental id leaves with its class" }];
};

// The model does not mark a removed class as changed: a class of a removed file has the kind removed, and a name under removedClasses has no class in the model, so the check accepts both as removed classes.
test("should accept a removed test of a class the change removes, by its file or by removedClasses, and report one of a class the change neither changes nor removes", () => {
  // when
  const removedFileResult = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "Pricing.java").kind = "removed";
    removeTheBlankIdTestOf("Pricing")(given);
  });
  const removedClassesResult = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "Counter.java").removedClasses = ["ReturnSlip"];
    removeTheBlankIdTestOf("ReturnSlip")(given);
  });
  const unchangedResult = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "Pricing.java").kind = "unchanged";
    removeTheBlankIdTestOf("Pricing")(given);
  });

  // then
  assert.deepEqual(listDefectsOfTheRemovedTestClass(removedFileResult), []);
  assert.deepEqual(listDefectsOfTheRemovedTestClass(removedClassesResult), []);
  assert.deepEqual(listDefectsOfTheRemovedTestClass(unchangedResult), [["test-without-group", "Pricing is a class the change neither changes nor removes, so no migration group removes the test"]]);
});

const COUNTER_TEST_FILE_NAME = "CounterTest.java";

const listTestWithoutGroupPaths = result => result.defects.filter(defect => defect.code === "test-without-group").map(defect => defect.path);

test("should report a created test file or a test file with removedClasses that holds no class of the model, and accept a modified test file", () => {
  // when
  const createdResult = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.push({ name: COUNTER_TEST_FILE_NAME, kind: "created" });
  });
  const removedClassesResult = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.push({ name: COUNTER_TEST_FILE_NAME, kind: "modified", removedClasses: ["FakeDesk"] });
  });
  const modifiedResult = checkTheChangedModel(given => {
    given.folders[0].innerAbstractions.push({ name: COUNTER_TEST_FILE_NAME, kind: "modified" });
  });

  // then
  assert.deepEqual(listTestWithoutGroupPaths(createdResult), ["folders[0].innerAbstractions[6]"]);
  assert.equal(findDefect(createdResult, "test-without-group").sentence, `the test file ${SHOP}/${COUNTER_TEST_FILE_NAME} holds no class of the model, so no migration group takes its step; name its tests under decisions.tests, or list the class it holds`);
  assert.deepEqual(listTestWithoutGroupPaths(removedClassesResult), ["folders[0].innerAbstractions[6]"]);
  assert.deepEqual(listTestWithoutGroupPaths(modifiedResult), []);
});

test("should report an inner abstraction that the model keeps under a removed inner folder, and accept a removed inner abstraction there", () => {
  // when
  const result = checkTheChangedModel(given => {
    given.folders.push({ path: "src/ledger", kind: "modified", innerAbstractions: [{ name: "archive", kind: "removed" }] });
    given.folders.push({ path: "src/ledger/archive", kind: "modified", innerAbstractions: [{ name: "LedgerBook.java", kind: "modified" }, { name: "OldEntries.java", kind: "removed" }] });
  });

  // then
  const defectsUnderRemovedFolder = result.defects.filter(defect => defect.code === "inner-abstraction-under-removed-folder");
  assert.deepEqual(defectsUnderRemovedFolder.map(defect => [defect.path, defect.sentence]), [["folders[2].innerAbstractions[0]", "the model removes the folder src/ledger/archive/ and lists src/ledger/archive/LedgerBook.java under it as a modified inner abstraction, so the step that removes the folder also deletes that inner abstraction; remove the inner abstraction too, or keep the folder"]]);
});

const TEST_SHOP = "src/test/shop";

test("should leave out a created inner abstraction of a test folder with no extension or that the model lists as a folder or holds a folder under, and report a created test file beside it that holds no class", () => {
  // given
  const testShopAt = createBaseModel().folders.length;

  // when
  const result = checkTheChangedModel(given => {
    given.folders.push({ path: TEST_SHOP, kind: "modified", innerAbstractions: [{ name: "in", kind: "created" }, { name: "stubs", kind: "created" }, { name: "rates.v2", kind: "created" }, { name: "fares.v1", kind: "created" }, { name: "ShopFixtures.java", kind: "created" }] });
    given.folders.push({ path: `${TEST_SHOP}/in`, kind: "created", innerAbstractions: [] });
    given.folders.push({ path: `${TEST_SHOP}/rates.v2`, kind: "created", innerAbstractions: [] });
    given.folders.push({ path: `${TEST_SHOP}/fares.v1/fakes`, kind: "created", innerAbstractions: [] });
  });

  // then
  assert.deepEqual(listTestWithoutGroupPaths(result), [`folders[${testShopAt}].innerAbstractions[4]`]);
});

const RENTAL_DESK_WITH_EXTENSION_TEXT = "class RentalDesk {\n  public Rental returnBike(String rentalId) { return null; }\n\n  public Rental extendRental(String rentalId, int hours)\n  {\n    Rental rental = rentals.find(rentalId);\n    if (rental == null) {\n      throw new RentalNotFoundException(rentalId);\n    }\n    return rentals.save(rental.withHours(hours));\n  }\n}\n";

const OPEN_RENTAL_BODY = "Rental rental = rentals.find(rentalId);\nif (rental == null) {\n    throw new IllegalStateException(rentalId);\n}\n\nreturn rental;";

const addTheOpenRentalPart = (visibility, body, given) => {
  markTheDeskModified(given);
  const desk = findClassIn(given, "RentalDesk");
  desk.methods.push({ visibility: "public", name: "extendRental", unchanged: true, parameters: [{ name: "rentalId", type: "String" }, { name: "hours", type: "int" }], returns: "Rental", calls: ["Rentals#find", "Rentals#save"] });
  desk.methods.push({ visibility, name: "getOpenRental", parameters: [{ name: "rentalId", type: "String" }], returns: "Rental", uses: ["rentals"], calls: ["Rentals#find"], body });
};

const listCopySentences = result => result.defects.filter(defect => defect.code === "copies-an-unchanged-method").map(defect => `${defect.path} ${defect.recheck} ${defect.sentence}`);

test("should report a recheck case when a private part copies 2 or more lines of a method marked unchanged that the current tree holds", () => {
  // given
  const repositoryRoot = createRepository({ [`${SHOP}/RentalDesk.java`]: RENTAL_DESK_WITH_EXTENSION_TEXT });

  // when
  const result = checkTheChangedModel(given => addTheOpenRentalPart("private", OPEN_RENTAL_BODY, given), repositoryRoot);

  // then
  assert.deepEqual(listCopySentences(result), ["classes[2].methods[2] true RentalDesk#getOpenRental copies 2 lines of RentalDesk#extendRental, which the model marks unchanged, from `Rental rental = rentals.find(rentalId);`: give the lines 1 owner and take extendRental into the change, or say why the 2 copies stay apart"]);
});

test("should report no copy of a method marked unchanged when the part shares 1 line, is public, or no current tree is read", () => {
  // given
  const repositoryRoot = createRepository({ [`${SHOP}/RentalDesk.java`]: RENTAL_DESK_WITH_EXTENSION_TEXT });
  const oneLineBody = "Rental rental = rentals.find(rentalId);\nreturn rental.isOpen() ? rental : null;";

  // when
  const oneLineResult = checkTheChangedModel(given => addTheOpenRentalPart("private", oneLineBody, given), repositoryRoot);
  const publicResult = checkTheChangedModel(given => addTheOpenRentalPart("public", OPEN_RENTAL_BODY, given), repositoryRoot);
  const noTreeResult = checkTheChangedModel(given => addTheOpenRentalPart("private", OPEN_RENTAL_BODY, given));

  // then
  assert.deepEqual(listCopySentences(oneLineResult), []);
  assert.deepEqual(listCopySentences(publicResult), []);
  assert.deepEqual(listCopySentences(noTreeResult), []);
});

test("should read the lines of a method marked unchanged apart from their comments and spacing, past an overload with no body", () => {
  // given
  const spacedText = "class RentalDesk {\n  public Rental returnBike(String rentalId) { return null; }\n  abstract Rental extendRental(String rentalId);\n  public Rental extendRental(String rentalId, int hours) {\n    // the rental must exist\n    Rental   rental = rentals.find( rentalId );\n    if (rental == null)  {\n      throw new RentalNotFoundException(rentalId);\n    }\n    return rentals.save(rental.withHours(hours));\n  }\n}\n";
  const repositoryRoot = createRepository({ [`${SHOP}/RentalDesk.java`]: spacedText });

  // when
  const result = checkTheChangedModel(given => addTheOpenRentalPart("private", OPEN_RENTAL_BODY, given), repositoryRoot);

  // then
  assert.deepEqual(listCopySentences(result).map(sentence => sentence.split(", from")[0]), ["classes[2].methods[2] true RentalDesk#getOpenRental copies 2 lines of RentalDesk#extendRental, which the model marks unchanged"]);
});
