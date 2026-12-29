import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));
const { writeDesignText } = await import(path.join(scripts, "render/DesignText.mjs"));

// The in, api and spi folders give src/library the backend layout, so the default zone order applies to every class under it.
const LIBRARY = "src/library";

const KIND_KEY_PATH = /\.(?:represents|for|madeWhen|partOf)$/;

const createAClass = (folder, name, zone, represents, extra = {}) => ({ file: `${LIBRARY}/${folder}/${name.split(".")[0]}.java`, kindWord: "class", name, zone, exposed: true, represents, fields: [], methods: [], ...extra });

const createBaseModel = () => ({
  version: 1,
  folders: [
    { path: `${LIBRARY}/domain`, kind: "created", innerAbstractions: [{ name: "LoanDesk.java", kind: "created" }] },
    { path: `${LIBRARY}/domain/loan`, kind: "created", innerAbstractions: ["Loan.java", "Copy.java"].map(name => ({ name, kind: "created" })) },
    { path: `${LIBRARY}/spi`, kind: "created", innerAbstractions: [{ name: "LoanStore.java", kind: "created" }] },
    { path: `${LIBRARY}/in`, kind: "created", innerAbstractions: [{ name: "LoanController.java", kind: "created" }] },
    { path: `${LIBRARY}/api`, kind: "created", innerAbstractions: [{ name: "RenewalAnswer.java", kind: "created" }] },
  ],
  classes: [
    createAClass("domain", "LoanDesk", "domain", "work", { does: "coordinates", fields: [{ name: "loanStore", type: "LoanStore" }] }),
    createAClass("domain/loan", "Loan", "domain", "domain object", { kindWord: "record", madeWhen: "a member borrows a copy", fields: [{ name: "loanId", type: "String" }, { name: "copy", type: "Copy" }] }),
    createAClass("domain/loan", "Copy", "domain", "domain object", { kindWord: "record", partOf: "Loan", fields: [{ name: "copyId", type: "String" }, { name: "title", type: "String" }] }),
    createAClass("spi", "LoanStore", "spi", "contract", { kindWord: "interface" }),
    createAClass("in", "LoanController", "in", "translator", { does: "translates", fields: [{ name: "loanDesk", type: "LoanDesk" }] }),
    createAClass("api", "RenewalAnswer", "api", "carrier", { kindWord: "record", fields: [{ name: "loanId", type: "String" }, { name: "newDueDate", type: "LocalDate" }] }),
  ],
  decisions: { conventions: { folder: ".claude/rules/conventions", found: false, files: [], zoneOrder: "default" }, exits: [], scriptCases: [] },
});

const addAClass = (given, theClass, innerAbstractionKind = "created") => {
  const folderPath = path.posix.dirname(theClass.file);
  let folder = given.folders.find(held => held.path === folderPath);
  if (!folder) {
    folder = { path: folderPath, kind: "created", innerAbstractions: [] };
    given.folders.push(folder);
  }
  const fileName = path.posix.basename(theClass.file);
  if (!folder.innerAbstractions.some(innerAbstraction => innerAbstraction.name === fileName)) folder.innerAbstractions.push({ name: fileName, kind: innerAbstractionKind });
  given.classes.push(theClass);
  return theClass;
};

const findClassIn = (given, className) => given.classes.find(theClass => theClass.name === className);

const checkTheModel = given => checkDesignModel(createDesignModel(given));

const checkTheChangedModel = changeTheModel => {
  const given = createBaseModel();
  changeTheModel(given);
  return checkTheModel(given);
};

const listKindLines = result => result.defects
  .filter(defect => defect.code === "kind-does-not-fit" || (defect.code === "key-missing" && KIND_KEY_PATH.test(defect.path)))
  .map(defect => [defect.recheck ? "recheck" : "defect", defect.code, defect.path]);

const listKindLinesOfTheClass = (result, className) => result.defects
  .filter(defect => defect.name === className && (defect.code === "kind-does-not-fit" || (defect.code === "key-missing" && KIND_KEY_PATH.test(defect.path))))
  .map(defect => [defect.recheck ? "recheck" : "defect", defect.code, defect.path]);

test("should print no line of the kinds when every created class holds its kind and the model agrees with it", () => {
  // when
  const result = checkTheModel(createBaseModel());

  // then
  assert.deepEqual(listKindLines(result), []);
});

test("should ask no kind of a test file, a failure type by exits or by its name, a class of the config zone or a class of a modified file", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAClass(given, { ...createAClass("domain", "LoanDeskTest", "domain"), represents: undefined, file: "src/test/library/LoanDeskTest.java" });
    addAClass(given, { ...createAClass("domain", "LoanStoreDown", "domain"), represents: undefined, extends: ["RuntimeException"] });
    given.decisions.exits.push({ exit: "LoanStore#save", from: "LoanDesk#renew", does: "saves the loan", failure: { failed: "LoanStoreDown", handledAt: "framework" } });
    addAClass(given, { ...createAClass("domain", "RenewalRefused", "domain"), represents: undefined, extends: ["LibraryError"] });
    addAClass(given, { ...createAClass("domain", "FineTooHighException", "domain"), represents: undefined });
    addAClass(given, { ...createAClass("config", "LibraryWiring", "config"), represents: undefined });
    addAClass(given, { ...createAClass("domain", "Member", "domain"), represents: undefined, kindWord: "record" }, "modified");
  });

  // then
  assert.deepEqual(listKindLines(result), []);
});

test("should report a missing represents and a value outside the 6 as a missing key", () => {
  // when
  const result = checkTheChangedModel(given => {
    delete findClassIn(given, "LoanDesk").represents;
    findClassIn(given, "LoanStore").represents = "entity";
  });

  // then
  assert.deepEqual(listKindLines(result), [["defect", "key-missing", "classes[0].represents"], ["defect", "key-missing", "classes[3].represents"]]);
  assert.match(result.defects.find(defect => defect.path === "classes[3].represents").sentence, /holds entity, where 1 of domain object, carrier, work, support, contract, translator is expected$/);
});

test("should report a support with no for and with an empty for as a missing key", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAClass(given, createAClass("domain", "RenewalLimits", "domain", "support"));
    addAClass(given, createAClass("domain", "FineLimits", "domain", "support", { for: [] }));
  });

  // then
  assert.deepEqual(listKindLines(result), [["defect", "key-missing", "classes[6].for"], ["defect", "key-missing", "classes[7].for"]]);
});

test("should report a domain object with neither and with both of madeWhen and partOf as a missing key", () => {
  // when
  const result = checkTheChangedModel(given => {
    delete findClassIn(given, "Loan").madeWhen;
    findClassIn(given, "Copy").madeWhen = "the library buys a copy";
  });

  // then
  assert.deepEqual(listKindLines(result), [["defect", "key-missing", "classes[1].madeWhen"], ["defect", "key-missing", "classes[2].madeWhen"]]);
  assert.match(result.defects.find(defect => defect.path === "classes[1].madeWhen").sentence, /holds neither$/);
  assert.match(result.defects.find(defect => defect.path === "classes[2].madeWhen").sentence, /holds both$/);
});

test("should accept a support nested in its for, in the folder of its for and in a folder below it, in every zone", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAClass(given, { ...createAClass("domain", "LoanDesk.RenewalLimits", "domain", "support", { for: ["LoanDesk"] }) });
    addAClass(given, createAClass("domain", "FineLimits", "domain", "support", { for: ["LoanDesk"] }));
    addAClass(given, createAClass("domain/limits", "HoldLimits", "domain", "support", { for: ["LoanDesk"] }));
    addAClass(given, createAClass("in", "PathNames", "in", "support", { for: ["LoanController"] }));
  });

  // then
  assert.deepEqual(listKindLines(result), []);
});

test("should report a support that stands neither in nor beside nor below its for, and accept 1 beside either of 2 names", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAClass(given, createAClass("spi", "RenewalLimits", "spi", "support", { for: ["LoanDesk"] }));
    addAClass(given, createAClass("in", "SharedLimits", "in", "support", { for: ["LoanDesk", "LoanController"] }));
  });

  // then
  assert.deepEqual(listKindLines(result), [["defect", "kind-does-not-fit", "classes[6].for"]]);
});

test("should report a support whose for names a domain object or a carrier", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAClass(given, createAClass("domain/loan", "LoanLimits", "domain", "support", { for: ["Loan"] }));
    addAClass(given, createAClass("api", "AnswerTexts", "api", "support", { for: ["RenewalAnswer"] }));
  });

  // then
  assert.deepEqual(listKindLines(result), [["defect", "kind-does-not-fit", "classes[6].for"], ["defect", "kind-does-not-fit", "classes[7].for"]]);
  assert.match(result.defects.find(defect => defect.path === "classes[6].for").sentence, /^LoanLimits is a support of Loan, which the model marks domain object$/);
});

test("should report a domain object of only constants and one of only 1 list or 1 map of another class of the model, created or existing", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAClass(given, { file: `${LIBRARY}/domain/Member.java`, kindWord: "record", name: "Member", zone: "domain", exposed: true, fields: [{ name: "memberId", type: "String" }], methods: [] }, "modified");
    addAClass(given, createAClass("domain", "RenewalRules", "domain", "domain object", { madeWhen: "the staff publish the rules", fields: [{ name: "MOST_RENEWALS", type: "int" }, { name: "RENEWAL_DAYS", type: "int" }] }));
    addAClass(given, createAClass("domain", "LoanList", "domain", "domain object", { madeWhen: "a member asks for the loans", fields: [{ name: "loans", type: "List<Loan>" }] }));
    addAClass(given, createAClass("domain", "MemberBook", "domain", "domain object", { madeWhen: "the library opens", fields: [{ name: "memberByIdMap", type: "Map<String, Member>" }] }));
  });

  // then
  assert.deepEqual(listKindLines(result), [["recheck", "kind-does-not-fit", "classes[7]"], ["recheck", "kind-does-not-fit", "classes[8]"], ["recheck", "kind-does-not-fit", "classes[9]"]]);
  assert.match(result.defects.find(defect => defect.path === "classes[8]" && defect.code === "kind-does-not-fit").sentence, /its only instance field, loans, is a collection of Loan, another class of the model/);
});

test("should accept a domain object of 1 collection of plain values, an enum, a sealed root whose fields are constants of its own cases and a case", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAClass(given, createAClass("domain", "ReadingList", "domain", "domain object", { madeWhen: "a member starts a reading list", fields: [{ name: "isbns", type: "List<String>" }] }));
    addAClass(given, createAClass("domain/loan", "LoanState", "domain", "domain object", { kindWord: "enum", partOf: "Loan", fields: [{ name: "OPEN" }, { name: "RETURNED" }] }));
    findClassIn(given, "Loan").fields.push({ name: "state", type: "LoanState" }, { name: "channel", type: "Channel" });
    addAClass(given, createAClass("domain/loan", "Channel", "domain", "domain object", { kindWord: "interface", partOf: "Loan", fields: [{ name: "AT_THE_DESK", type: "Channel.Desk" }, { name: "ONLINE", type: "Channel.Online" }] }));
    addAClass(given, createAClass("domain/loan", "Channel.Desk", "domain", "domain object", { kindWord: "record", partOf: "Channel", implements: ["Channel"], fields: [{ name: "DEFAULT_DESK", type: "Channel.Desk" }] }));
    addAClass(given, createAClass("domain/loan", "Channel.Online", "domain", "domain object", { kindWord: "record", partOf: "Channel", implements: ["Channel"], fields: [{ name: "portal", type: "String" }] }));
  });

  // then
  assert.deepEqual(listKindLines(result), []);
});

const addTheRuleHolder = given => addAClass(given, createAClass("domain", "RenewalRules", "domain", "domain object", {
  madeWhen: "the staff publish the rules",
  fields: [{ name: "MOST_RENEWALS", type: "int" }],
  methods: [{ visibility: "public", name: "allowsRenewal", parameters: [{ name: "renewals", type: "int" }], returns: "boolean", body: "return renewals < MOST_RENEWALS;" }],
}));

const findTheSentenceOfTheRuleHolder = () => checkTheChangedModel(addTheRuleHolder).defects.find(defect => defect.code === "kind-does-not-fit").sentence;

test("should close the case of only constants by a reason that names a method whose body holds a rule, and not by a reason that restates the field", () => {
  // given
  const text = findTheSentenceOfTheRuleHolder();

  // when
  const closed = checkTheChangedModel(given => {
    addTheRuleHolder(given);
    given.decisions.scriptCases.push({ code: "kind-does-not-fit", name: "RenewalRules", text, reason: "RenewalRules#allowsRenewal decides whether a loan renews" });
  });
  const restated = checkTheChangedModel(given => {
    addTheRuleHolder(given);
    given.decisions.scriptCases.push({ code: "kind-does-not-fit", name: "RenewalRules", text, reason: "it holds the most renewals of the library" });
  });

  // then
  assert.equal(closed.defects.find(defect => defect.code === "kind-does-not-fit").foundWrong, true);
  assert.equal(restated.defects.find(defect => defect.code === "kind-does-not-fit").foundWrong, false);
});

test("should report each kind against a zone where it never stands as a recheck case", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAClass(given, createAClass("in", "WalkInLoan", "in", "domain object", { madeWhen: "a member borrows at the desk", fields: [{ name: "loanId", type: "String" }] }));
    addAClass(given, createAClass("out", "MailRules", "out", "work"));
    addAClass(given, createAClass("domain", "RenewalRequest", "domain", "carrier"));
    addAClass(given, createAClass("domain", "LoanReader", "domain", "contract", { kindWord: "interface" }));
    addAClass(given, createAClass("domain", "LoanJsonMapper", "domain", "translator"));
  });

  // then
  assert.deepEqual(listKindLines(result), [6, 7, 8, 9, 10].map(at => ["recheck", "kind-does-not-fit", `classes[${at}].zone`]));
});

test("should print no line of a zone where no zone order applies", () => {
  // given
  const given = createBaseModel();
  for (const theClass of given.classes) theClass.file = theClass.file.replace(/\/(?:in|api|spi)\//, "/web/");
  for (const folder of given.folders) folder.path = folder.path.replace(/\/(?:in|api|spi)$/, "/web");
  addAClass(given, createAClass("web", "RenewalRequest", "domain", "carrier"));

  // when
  const result = checkTheModel(given);

  // then
  assert.deepEqual(listKindLines(result), []);
});

const checkThePartHeldBy = (partType, extraOfTheWhole = {}) => checkTheChangedModel(given => {
  addAClass(given, createAClass("domain/loan", "Fine", "domain", "domain object", { kindWord: "record", partOf: "Loan", fields: [{ name: "amount", type: "BigDecimal" }] }));
  const loan = findClassIn(given, "Loan");
  Object.assign(loan, extraOfTheWhole);
  if (partType) loan.fields.push({ name: "fines", type: partType });
});

test("should accept a part held by a field, a list element, a map value, a public parameter, a public return, an optional wrapper and a nesting", () => {
  // when
  const results = [
    checkThePartHeldBy("Fine"),
    checkThePartHeldBy("List<Fine>"),
    checkThePartHeldBy("Map<String, Fine>"),
    checkThePartHeldBy("Optional<Fine>"),
    checkThePartHeldBy(null, { methods: [{ visibility: "public", name: "addFine", parameters: [{ name: "fine", type: "Fine" }], returns: "void" }] }),
    checkThePartHeldBy(null, { methods: [{ name: "findLastFine", parameters: [], returns: "Fine" }] }),
    checkTheChangedModel(given => addAClass(given, { ...createAClass("domain/loan", "Loan.Renewal", "domain", "domain object", { kindWord: "record", partOf: "Loan" }), file: `${LIBRARY}/domain/loan/Loan.java` })),
  ];

  // then: a whole that only returns its part raises the case of the result of 1 call, which is not a line of the part
  for (const result of results) assert.deepEqual(listKindLines(result).filter(line => line[2].endsWith(".partOf")), []);
});

test("should report a part held only as a map key, only by a private method, by a whole that is absent and by a whole not marked domain object", () => {
  // when
  const mapKey = checkThePartHeldBy("Map<Fine, String>");
  const privateMethod = checkThePartHeldBy(null, { methods: [{ visibility: "private", name: "addFine", parameters: [{ name: "fine", type: "Fine" }], returns: "void" }] });
  const absent = checkTheChangedModel(given => {
    findClassIn(given, "Copy").partOf = "Shelf";
  });
  const notADomainObject = checkTheChangedModel(given => {
    findClassIn(given, "Copy").partOf = "LoanDesk";
    findClassIn(given, "LoanDesk").fields.push({ name: "copy", type: "Copy" });
  });

  // then
  assert.deepEqual(listKindLines(mapKey), [["defect", "kind-does-not-fit", "classes[6].partOf"]]);
  assert.deepEqual(listKindLines(privateMethod), [["defect", "kind-does-not-fit", "classes[6].partOf"]]);
  assert.deepEqual(listKindLines(absent), [["defect", "kind-does-not-fit", "classes[2].partOf"]]);
  assert.match(absent.defects.find(defect => defect.code === "kind-does-not-fit").sentence, /names no class of the model$/);
  assert.deepEqual(listKindLines(notADomainObject), [["defect", "kind-does-not-fit", "classes[2].partOf"]]);
  assert.match(notADomainObject.defects.find(defect => defect.code === "kind-does-not-fit").sentence, /which the model does not mark domain object$/);
});

test("should print no line of the removed code on a domain type of functions only and on a record that holds a constant of its own type", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAClass(given, createAClass("domain", "LoanDesk.Route", "domain", "support", { kindWord: "record", for: ["LoanDesk"], fields: [{ name: "execution", type: "Consumer<Loan>" }, { name: "onFailure", type: "Runnable" }] }));
    findClassIn(given, "LoanDesk.Route").file = `${LIBRARY}/domain/LoanDesk.java`;
    findClassIn(given, "Copy").fields.push({ name: "UNKNOWN", type: "Copy" });
  });

  // then
  assert.equal(result.defects.some(defect => defect.code === "type-not-of-the-domain"), false);
  assert.deepEqual(listKindLinesOfTheClass(result, "LoanDesk.Route"), []);
});

test("should keep the type that holds only a collection under every mark", () => {
  // when
  const codesOfEachMark = ["support", "domain object", "work"].map(represents => checkTheChangedModel(given => {
    addAClass(given, createAClass("domain", "LoanIndex", "domain", represents, {
      for: represents === "support" ? ["LoanDesk"] : undefined, madeWhen: represents === "domain object" ? "the library opens" : undefined,
      does: "computes", fields: [{ name: "loanByIdMap", type: "Map<String, Loan>" }],
      methods: [{ visibility: "public", name: "getLoan", parameters: [{ name: "loanId", type: "String" }], returns: "Loan", body: "return loanByIdMap.get(loanId);" }],
    }));
  }).defects.filter(defect => defect.name === "LoanIndex").map(defect => defect.code).sort());

  // then
  assert.deepEqual(codesOfEachMark, [["type-holds-only-a-collection"], ["kind-does-not-fit", "type-holds-only-a-collection"], ["type-holds-only-a-collection"]]);
});

const MARKS_OF_THE_CONSTANTS_HOLDER = ["work", "support", "carrier", "domain object"];

const createTheLimitsHolder = (folder, represents, extra = {}) => createAClass(folder, "LoanLimits", folder, represents, {
  for: represents === "support" ? ["LoanDesk"] : undefined,
  madeWhen: represents === "domain object" ? "the staff publish the limits" : undefined,
  fields: [{ name: "MOST_LOANS", type: "int" }, { name: "LOAN_DAYS", type: "int" }],
  methods: [{ visibility: "public", name: "LoanLimits", parameters: [], returns: "" }],
  ...extra,
});

const listConstantsLinesOfTheHolder = result => result.defects
  .filter(defect => defect.name === "LoanLimits" && defect.code === "kind-does-not-fit" && /its fields are only constants/.test(defect.sentence))
  .map(defect => [defect.recheck ? "recheck" : "defect", defect.code, defect.path]);

test("should report a class of only constants and constructors in the domain zone under every mark", () => {
  // when
  const linesOfEachMark = MARKS_OF_THE_CONSTANTS_HOLDER.map(represents => listConstantsLinesOfTheHolder(checkTheChangedModel(given => addAClass(given, createTheLimitsHolder("domain", represents)))));

  // then
  assert.deepEqual(linesOfEachMark, MARKS_OF_THE_CONSTANTS_HOLDER.map(() => [["recheck", "kind-does-not-fit", "classes[6]"]]));
});

test("should print no line of only constants for the same class in the out zone under every mark", () => {
  // when
  const linesOfEachMark = MARKS_OF_THE_CONSTANTS_HOLDER.map(represents => listConstantsLinesOfTheHolder(checkTheChangedModel(given => addAClass(given, createTheLimitsHolder("out", represents)))));

  // then
  assert.deepEqual(linesOfEachMark, MARKS_OF_THE_CONSTANTS_HOLDER.map(() => []));
});

test("should print no line of only constants for an enum and a closed set of the language in the domain zone", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAClass(given, createAClass("domain/loan", "LoanState", "domain", "work", { kindWord: "enum", fields: [{ name: "OPEN" }, { name: "RETURNED" }] }));
    addAClass(given, createAClass("domain", "Shelf", "domain", "work", { extends: ["Enum"], fields: [{ name: "FICTION", type: "str" }, { name: "SCIENCE", type: "str" }], methods: [{ name: "__init__", parameters: [], returns: "" }] }));
  });

  // then
  assert.deepEqual(listKindLines(result), []);
});

test("should read only the mark of the domain object for only constants where no zone order applies", () => {
  // given
  const createTheModelWithNoZoneOrder = represents => {
    const given = createBaseModel();
    for (const theClass of given.classes) theClass.file = theClass.file.replace(/\/(?:in|api|spi)\//, "/web/");
    for (const folder of given.folders) folder.path = folder.path.replace(/\/(?:in|api|spi)$/, "/web");
    addAClass(given, createTheLimitsHolder("domain", represents));
    return given;
  };

  // when
  const linesOfEachMark = MARKS_OF_THE_CONSTANTS_HOLDER.map(represents => listConstantsLinesOfTheHolder(checkTheModel(createTheModelWithNoZoneOrder(represents))));

  // then
  assert.deepEqual(linesOfEachMark, [[], [], [], [["recheck", "kind-does-not-fit", "classes[6]"]]]);
});

test("should close only constants in the domain zone by a reason that names a method whose body holds a rule, and raise no line where the class holds that method", () => {
  // given
  const allowsRenewal = { visibility: "public", name: "allowsRenewal", parameters: [{ name: "renewals", type: "int" }], returns: "boolean", body: "return renewals < MOST_LOANS;" };
  const addTheRuleHolder = (given, represents) => addAClass(given, createTheLimitsHolder("domain", represents, { methods: [allowsRenewal] }));
  const findTheSentence = given => checkTheModel(given).defects.find(defect => defect.name === "LoanLimits" && defect.code === "kind-does-not-fit").sentence;
  const markedDomainObject = createBaseModel();
  addTheRuleHolder(markedDomainObject, "domain object");
  const markedWork = createBaseModel();
  addAClass(markedWork, createTheLimitsHolder("domain", "work"));
  const textOfTheDomainObject = findTheSentence(markedDomainObject);
  const textOfTheWork = findTheSentence(markedWork);

  // when
  const closed = checkTheChangedModel(given => {
    addTheRuleHolder(given, "domain object");
    given.decisions.scriptCases.push({ code: "kind-does-not-fit", name: "LoanLimits", text: textOfTheDomainObject, reason: "LoanLimits#allowsRenewal decides whether a loan renews" });
  });
  const restated = checkTheChangedModel(given => {
    addAClass(given, createTheLimitsHolder("domain", "work"));
    given.decisions.scriptCases.push({ code: "kind-does-not-fit", name: "LoanLimits", text: textOfTheWork, reason: "it holds the loan limits of the library" });
  });
  const workWithTheRule = checkTheChangedModel(given => addTheRuleHolder(given, "work"));

  // then
  assert.equal(closed.defects.find(defect => defect.name === "LoanLimits" && defect.code === "kind-does-not-fit").foundWrong, true);
  assert.equal(restated.defects.find(defect => defect.name === "LoanLimits" && defect.code === "kind-does-not-fit").foundWrong, false);
  assert.deepEqual(listConstantsLinesOfTheHolder(workWithTheRule), []);
});

test("should print the kind of each class with its for, its event or its whole when the model is rendered", () => {
  // given
  const given = createBaseModel();
  addAClass(given, { ...createAClass("domain", "LoanDesk.RenewalLimits", "domain", "support", { for: ["LoanDesk"] }), file: `${LIBRARY}/domain/LoanDesk.java` });

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.match(designText, /\n\s+represents work\n/);
  assert.match(designText, /\n\s+represents domain object, made when a member borrows a copy\n/);
  assert.match(designText, /\n\s+represents domain object, part of Loan\n/);
  assert.match(designText, /\n\s+represents support, for LoanDesk\n/);
});

test("should render no kind line for a class with no represents", () => {
  // given
  const given = createBaseModel();
  for (const theClass of given.classes) delete theClass.represents;

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.doesNotMatch(designText, /represents/);
});

const RETURN_ITEM = { visibility: "public", name: "returnItem", parameters: [{ name: "loanId", type: "String" }, { name: "returnedOn", type: "LocalDate" }], returns: "LoanReturn" };

// LoanReturn is the result of 1 call: the api interface and the desk that implements it declare the same call, and nothing else names the type.
const addTheResultOfOneCall = (given, represents, extra = {}) => {
  addAClass(given, createAClass("api", "ApiForLending", "api", "contract", { kindWord: "interface", methods: [RETURN_ITEM] }));
  findClassIn(given, "LoanDesk").implements = ["ApiForLending"];
  findClassIn(given, "LoanDesk").methods.push({ ...RETURN_ITEM });
  const keysOfTheKind = represents === "domain object" ? { madeWhen: "a member returns a copy" } : represents === "support" ? { for: ["LoanDesk"] } : {};
  return addAClass(given, createAClass("domain", "LoanReturn", "domain", represents, { kindWord: "record", ...keysOfTheKind, fields: [{ name: "loanId", type: "String" }, { name: "fee", type: "BigDecimal" }], ...extra }));
};

const listResultLines = result => result.defects.filter(defect => defect.name === "LoanReturn" && defect.path.endsWith(".represents")).map(defect => [defect.recheck ? "recheck" : "defect", defect.code]);

test("should report the result of 1 call as a defect under the marks domain object, work and support, and not under carrier", () => {
  // when
  const linesOfTheMarks = ["domain object", "work", "support", "carrier"].map(represents => listResultLines(checkTheChangedModel(given => addTheResultOfOneCall(given, represents))));

  // then
  assert.deepEqual(linesOfTheMarks, [[["defect", "kind-does-not-fit"]], [["defect", "kind-does-not-fit"]], [["defect", "kind-does-not-fit"]], []]);
});

test("should name the call and the 2 ways out in the defect of the result of 1 call", () => {
  // when
  const result = checkTheChangedModel(given => addTheResultOfOneCall(given, "domain object"));

  // then
  const defect = result.defects.find(found => found.name === "LoanReturn" && found.path.endsWith(".represents"));
  assert.match(defect.sentence, /^LoanReturn is marked domain object, and only 1 call, returnItem\(String, LocalDate\), returns it, .* so it is a carrier named after that call; add to the model what stores or reads the type again, or mark the type carrier and name it after the call$/);
});

test("should print no case of the result of 1 call where a class holds it, storage takes it, a domain method reads it again or 2 calls return it", () => {
  // when
  const results = [
    checkTheChangedModel(given => {
      addTheResultOfOneCall(given, "domain object");
      findClassIn(given, "Loan").fields.push({ name: "returns", type: "List<LoanReturn>" });
    }),
    checkTheChangedModel(given => {
      addTheResultOfOneCall(given, "domain object");
      findClassIn(given, "LoanStore").methods.push({ visibility: "public", name: "saveReturn", parameters: [{ name: "loanReturn", type: "LoanReturn" }], returns: "void" });
    }),
    checkTheChangedModel(given => {
      addTheResultOfOneCall(given, "domain object");
      findClassIn(given, "Loan").methods.push({ visibility: "public", name: "closeBy", parameters: [{ name: "loanReturn", type: "LoanReturn" }], returns: "void" });
    }),
    checkTheChangedModel(given => {
      addTheResultOfOneCall(given, "domain object");
      findClassIn(given, "LoanDesk").methods.push({ visibility: "public", name: "returnLateItem", parameters: [{ name: "loanId", type: "String" }], returns: "Optional<LoanReturn>" });
    }),
  ];

  // then
  assert.deepEqual(results.map(listResultLines), [[], [], [], []]);
});

test("should report the result of 1 call where only a mapper of the in zone takes it", () => {
  // when
  const result = checkTheChangedModel(given => {
    addTheResultOfOneCall(given, "domain object");
    findClassIn(given, "LoanController").methods.push({ visibility: "public", name: "writeReturnBody", parameters: [{ name: "loanReturn", type: "LoanReturn" }], returns: "String" });
  });

  // then
  assert.deepEqual(listResultLines(result), [["defect", "kind-does-not-fit"]]);
});

const findTheResultCase = given => checkTheModel(given).defects.find(found => found.name === "LoanReturn" && found.path.endsWith(".represents"));

test("should print no case of the result of 1 call once the model holds a method of another class that takes the type", () => {
  // given
  const given = createBaseModel();
  addTheResultOfOneCall(given, "domain object");
  addAClass(given, createAClass("domain", "ReturnArchive", "domain", "work", { methods: [{ visibility: "public", name: "keepReturn", parameters: [{ name: "loanReturn", type: "LoanReturn" }], returns: "void" }] }));

  // when
  const defect = findTheResultCase(given);

  // then
  assert.equal(defect, undefined);
});

test("should report the result of 1 call where only a method of the config zone or of a test file takes it", () => {
  // when
  const results = ["config", "test"].map(place => checkTheChangedModel(given => {
    addTheResultOfOneCall(given, "domain object");
    const reader = place === "config"
      ? createAClass("config", "ReturnFixtures", "config", "support", { for: ["LoanDesk"] })
      : { ...createAClass("domain", "LoanReturnTest", "domain", "work"), file: "src/test/library/domain/LoanReturnTest.java" };
    reader.methods.push({ visibility: "public", name: "readReturn", parameters: [{ name: "loanReturn", type: "LoanReturn" }], returns: "void" });
    addAClass(given, reader);
  }));

  // then
  assert.deepEqual(results.map(listResultLines), [[["defect", "kind-does-not-fit"]], [["defect", "kind-does-not-fit"]]]);
});

test("should keep the result of 1 call when a config factory or a method that returns it inside another generic type also names it", () => {
  // when
  const results = [
    checkTheChangedModel(given => {
      addTheResultOfOneCall(given, "domain object");
      addAClass(given, createAClass("config", "ReturnFixtures", "config", "support", { for: ["LoanDesk"], methods: [{ visibility: "public", name: "createReturn", parameters: [], returns: "LoanReturn" }] }));
    }),
    checkTheChangedModel(given => {
      addTheResultOfOneCall(given, "domain object");
      findClassIn(given, "LoanDesk").methods.push({ visibility: "public", name: "listReturnPages", parameters: [], returns: "Page<LoanReturn>" });
    }),
  ];

  // then
  assert.deepEqual(results.map(listResultLines), [[["defect", "kind-does-not-fit"]], [["defect", "kind-does-not-fit"]]]);
});

test("should print no case of the result of 1 call where an out method takes a list of it or a class holds it as a map value", () => {
  // when
  const results = [
    checkTheChangedModel(given => {
      addTheResultOfOneCall(given, "domain object");
      addAClass(given, createAClass("out", "LoanStoreUsingJdbc", "out", "translator", { does: "translates", methods: [{ visibility: "public", name: "saveReturns", parameters: [{ name: "loanReturns", type: "List<LoanReturn>" }], returns: "void" }] }));
    }),
    checkTheChangedModel(given => {
      addTheResultOfOneCall(given, "domain object");
      findClassIn(given, "Loan").fields.push({ name: "returnOfCopyMap", type: "Map<String, LoanReturn>" });
    }),
  ];

  // then
  assert.deepEqual(results.map(listResultLines), [[], []]);
});

test("should print no case of the result of 1 call where the type is nested in another class", () => {
  // given
  const given = createBaseModel();
  const loanReturn = addTheResultOfOneCall(given, "domain object");
  loanReturn.file = findClassIn(given, "LoanDesk").file;
  loanReturn.name = "LoanDesk.LoanReturn";
  given.folders.forEach(folder => { folder.innerAbstractions = folder.innerAbstractions.filter(innerAbstraction => innerAbstraction.name !== "LoanReturn.java"); });

  // when
  const result = checkTheModel(given);

  // then
  assert.deepEqual(result.defects.filter(defect => /LoanReturn/.test(defect.name) && defect.path.endsWith(".represents")), []);
});

test("should print no case of the result of 1 call where no zone order applies", () => {
  // given
  const given = createBaseModel();
  addTheResultOfOneCall(given, "domain object");
  for (const theClass of given.classes) theClass.file = theClass.file.replace(/\/(?:in|api|spi)\//, "/web/");
  for (const folder of given.folders) folder.path = folder.path.replace(/\/(?:in|api|spi)$/, "/web");

  // when
  const result = checkTheModel(given);

  // then
  assert.deepEqual(listResultLines(result), []);
});

test("should print no case of the result of 1 call where an spi method also returns it", () => {
  // when
  const result = checkTheChangedModel(given => {
    addTheResultOfOneCall(given, "domain object");
    findClassIn(given, "LoanStore").methods.push({ visibility: "public", name: "findReturn", parameters: [{ name: "loanId", type: "String" }], returns: "Optional<LoanReturn>" });
  });

  // then
  assert.deepEqual(listResultLines(result), []);
});

test("should never raise an existing domain object that only 1 call returns", () => {
  // given
  const given = createBaseModel();
  addTheResultOfOneCall(given, "domain object");
  given.folders.find(folder => folder.path === `${LIBRARY}/domain`).innerAbstractions.find(innerAbstraction => innerAbstraction.name === "LoanReturn.java").kind = "modified";

  // when
  const result = checkTheModel(given);

  // then
  assert.deepEqual(listResultLines(result), []);
});

test("should take no scriptCases answer for the result of 1 call, also one that names the call itself", () => {
  // given
  const given = createBaseModel();
  addTheResultOfOneCall(given, "domain object");
  const defect = findTheResultCase(given);
  given.decisions.scriptCases = [{ code: defect.code, name: defect.name, text: defect.sentence, reason: "LoanDesk#returnItem stores it" }];

  // when
  const result = checkTheModel(given);

  // then
  assert.deepEqual(listResultLines(result), [["defect", "kind-does-not-fit"]]);
});

test("should accept a carrier in the domain zone that an api method returns or an spi method takes", () => {
  // when
  const result = checkTheChangedModel(given => {
    addTheResultOfOneCall(given, "carrier");
    addAClass(given, createAClass("domain", "RefundOrder", "domain", "carrier", { kindWord: "record", fields: [{ name: "amount", type: "BigDecimal" }] }));
    findClassIn(given, "LoanStore").methods.push({ visibility: "public", name: "sendRefund", parameters: [{ name: "refund", type: "RefundOrder" }], returns: "void" });
  });

  // then
  assert.deepEqual(listKindLines(result), []);
});

test("should report a carrier in the domain zone that no api or spi method takes or returns", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAClass(given, createAClass("domain", "RenewalRequest", "domain", "carrier", { kindWord: "record", fields: [{ name: "loanId", type: "String" }] }));
    findClassIn(given, "LoanDesk").methods.push({ visibility: "public", name: "renew", parameters: [{ name: "request", type: "RenewalRequest" }], returns: "void" });
  });

  // then
  const defect = result.defects.find(found => found.name === "RenewalRequest" && found.path.endsWith(".zone"));
  assert.equal(defect.recheck, true);
  assert.match(defect.sentence, /stands in the zone domain, and no api or spi method takes or returns it$/);
});

const listPartLines = result => result.defects.filter(defect => defect.code === "kind-does-not-fit" && defect.path.endsWith(".partOf")).map(defect => defect.name);

test("should report a part that stands loose beside its whole, or apart from it, in a folder that holds a class that is neither its whole nor a part of it", () => {
  // when
  const looseBesideTheWhole = checkTheChangedModel(given => {
    findClassIn(given, "Loan").file = `${LIBRARY}/domain/Loan.java`;
    findClassIn(given, "Copy").file = `${LIBRARY}/domain/Copy.java`;
    given.folders.find(folder => folder.path === `${LIBRARY}/domain`).innerAbstractions.push({ name: "Loan.java", kind: "created" }, { name: "Copy.java", kind: "created" });
    given.folders = given.folders.filter(folder => folder.path !== `${LIBRARY}/domain/loan`);
  });
  const apartFromTheWhole = checkTheChangedModel(given => {
    findClassIn(given, "Copy").file = `${LIBRARY}/domain/Copy.java`;
    given.folders.find(folder => folder.path === `${LIBRARY}/domain`).innerAbstractions.push({ name: "Copy.java", kind: "created" });
    given.folders.find(folder => folder.path === `${LIBRARY}/domain/loan`).innerAbstractions = [{ name: "Loan.java", kind: "created" }];
  });

  // then
  assert.deepEqual(listPartLines(looseBesideTheWhole), ["Copy"]);
  assert.deepEqual(listPartLines(apartFromTheWhole), ["Copy"]);
  assert.match(looseBesideTheWhole.defects.find(defect => defect.name === "Copy").sentence, /^Copy is part of Loan and stands loose in a folder that holds LoanDesk, which is neither Loan nor a part of it; nest it in Loan, or put Loan and its parts into a subfolder named for Loan$/);
});

test("should accept a part nested in its whole, in a folder named for its whole, beside another part of the same whole, and in a folder of only the whole and its parts", () => {
  // when
  const results = [
    checkTheChangedModel(given => addAClass(given, { ...createAClass("domain", "Loan.Renewal", "domain", "domain object", { kindWord: "record", partOf: "Loan" }), file: `${LIBRARY}/domain/loan/Loan.java` })),
    checkTheChangedModel(given => {
      addAClass(given, createAClass("domain/loan", "Fine", "domain", "domain object", { kindWord: "record", partOf: "Loan", fields: [{ name: "amount", type: "BigDecimal" }] }));
      findClassIn(given, "Loan").fields.push({ name: "fines", type: "List<Fine>" });
    }),
    checkTheChangedModel(given => {
      given.folders = given.folders.map(folder => (folder.path === `${LIBRARY}/domain/loan` ? { ...folder, path: `${LIBRARY}/domain/lending` } : folder));
      for (const className of ["Loan", "Copy"]) findClassIn(given, className).file = `${LIBRARY}/domain/lending/${className}.java`;
    }),
  ];

  // then
  for (const result of results) assert.deepEqual(listPartLines(result), []);
});

test("should read the outermost class of a nested whole as the whole, in the name of the folder and among the classes of the folder", () => {
  // when
  const result = checkTheChangedModel(given => {
    addAClass(given, { ...createAClass("domain/loan", "Loan.Fees", "domain", "domain object", { kindWord: "record", partOf: "Loan", fields: [{ name: "tally", type: "Tally" }] }), file: `${LIBRARY}/domain/loan/Loan.java` });
    addAClass(given, createAClass("domain/loan", "Tally", "domain", "domain object", { kindWord: "record", partOf: "Loan.Fees", fields: [{ name: "count", type: "int" }] }));
  });

  // then
  assert.deepEqual(listPartLines(result), []);
});

test("should report a part that stands alone in a folder of its own, apart from the folder of its whole", () => {
  // when
  const result = checkTheChangedModel(given => {
    findClassIn(given, "Copy").file = `${LIBRARY}/domain/copy/Copy.java`;
    given.folders.find(folder => folder.path === `${LIBRARY}/domain/loan`).innerAbstractions = [{ name: "Loan.java", kind: "created" }];
    given.folders.push({ path: `${LIBRARY}/domain/copy`, kind: "created", innerAbstractions: [{ name: "Copy.java", kind: "created" }] });
  });

  // then
  assert.deepEqual(listPartLines(result), ["Copy"]);
  assert.equal(result.defects.find(defect => defect.name === "Copy").sentence, `Copy is part of Loan and stands in ${LIBRARY}/domain/copy, apart from Loan in ${LIBRARY}/domain/loan; nest it in Loan, or put Loan and its parts into a subfolder named for Loan`);
});

test("should accept a part in a subfolder named for its whole when the whole stands in the folder above", () => {
  // when
  const result = checkTheChangedModel(given => {
    findClassIn(given, "Loan").file = `${LIBRARY}/domain/Loan.java`;
    given.folders.find(folder => folder.path === `${LIBRARY}/domain`).innerAbstractions.push({ name: "Loan.java", kind: "created" });
    given.folders.find(folder => folder.path === `${LIBRARY}/domain/loan`).innerAbstractions = [{ name: "Copy.java", kind: "created" }];
  });

  // then
  assert.deepEqual(listPartLines(result), []);
});

test("should accept a part in a folder named for its whole in the plural", () => {
  // when
  const result = checkTheChangedModel(given => {
    findClassIn(given, "Loan").file = `${LIBRARY}/domain/Loan.java`;
    given.folders.find(folder => folder.path === `${LIBRARY}/domain`).innerAbstractions.push({ name: "Loan.java", kind: "created" });
    given.folders = given.folders.map(folder => (folder.path === `${LIBRARY}/domain/loan` ? { ...folder, path: `${LIBRARY}/domain/loans`, innerAbstractions: [{ name: "Copy.java", kind: "created" }] } : folder));
    findClassIn(given, "Copy").file = `${LIBRARY}/domain/loans/Copy.java`;
  });

  // then
  assert.deepEqual(listPartLines(result), []);
});

test("should not report a part apart from a whole that has no file", () => {
  // when
  const result = checkTheChangedModel(given => {
    findClassIn(given, "Copy").file = `${LIBRARY}/domain/copy/Copy.java`;
    given.folders.find(folder => folder.path === `${LIBRARY}/domain/loan`).innerAbstractions = [];
    given.folders.push({ path: `${LIBRARY}/domain/copy`, kind: "created", innerAbstractions: [{ name: "Copy.java", kind: "created" }] });
    delete findClassIn(given, "Loan").file;
  });

  // then
  assert.equal(result.defects.some(defect => defect.name === "Copy" && / apart from /.test(defect.sentence)), false);
});
