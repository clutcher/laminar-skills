import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createAcceptingVerdict, getAnswerCheckFile, readAnswerCheckItems, runPrepareAnswerCheck, writeAnswerCheckReturn } from "./answer-check-returns.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const SCRIPTS = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");
const MODEL_FILE = "design-model.json";

const { checkTheAnswers } = await import(path.join(SCRIPTS, "answer/AnswerCheckStop.mjs"));
const { readDesignModel } = await import(path.join(SCRIPTS, "model/DesignModel.mjs"));

const STORE_FILE = "src/main/java/com/example/shop/out/ReservationStore.java";
const DESK_FILE = "src/main/java/com/example/shop/in/ReservationDesk.java";
const ZONE_FILE = ".claude/rules/conventions/modules.md";

const STORE_TEXT = `package com.example.shop.out;

public class ReservationStore {

    private static final String DELETE_OPEN_SQL = "delete from reservation where paid = false and order_id = ?";

    private final JdbcTemplate jdbcTemplate;

    public ReservationStore(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void deleteOpen(String orderId) {
        jdbcTemplate.update(DELETE_OPEN_SQL, orderId);
    }

    public int countOpen() {
        return jdbcTemplate.queryForObject("select count(*) from reservation where paid = false", Integer.class);
    }
}
`;

const DESK_TEXT = `package com.example.shop.in;

public class ReservationDesk {

    private final ReservationStore reservationStore;

    public boolean cancel(String orderId) {
        reservationStore.deleteOpen(orderId);
        return true;
    }
}
`;

const ZONE_TEXT = "# Modules\n\n## 1. Zones\n\n- in calls api\n- out calls nothing\n";

const SCRIPT_CASE = Object.freeze({
  code: "validator-outside-the-entry",
  name: "ReservationStore#deleteOpen",
  text: "the entry makes no check, or answer with the rule of the project that keeps this check out of the entry",
  reason: "The zone order forbids the entry ReservationDesk to call the api.",
});

const createShopModel = () => ({
  version: 1,
  folders: [{ path: "src/main/java/com/example/shop/out", kind: "modified", innerAbstractions: [{ name: "ReservationStore.java", kind: "modified" }] }],
  classes: [{
    file: STORE_FILE, kindWord: "class", name: "ReservationStore",
    fields: [{ name: "DELETE_OPEN_SQL", type: "String", value: "\"with open_reservation as (select id, paid from reservation where order_id = ?) delete from reservation using open_reservation where reservation.id = open_reservation.id and open_reservation.paid = false\"" }],
    methods: [
      { visibility: "public", name: "deleteOpen", parameters: [{ name: "orderId", type: "String" }], returns: "Deletion", body: "return Deletion.of(jdbcTemplate.update(DELETE_OPEN_SQL, orderId));" },
      { visibility: "public", name: "countOpen", parameters: [], returns: "int", unchanged: true },
    ],
  }],
  decisions: { conventions: { folder: ".claude/rules/conventions", found: true, files: [ZONE_FILE], zoneOrder: ZONE_FILE }, questions: [], scriptCases: [{ ...SCRIPT_CASE }], findings: [] },
});

const writeFile = (root, file, text) => {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), text);
};

const writeShopRepository = () => {
  const repositoryRoot = createTemporaryFolder("answer-check-repository-");
  writeFile(repositoryRoot, STORE_FILE, STORE_TEXT);
  writeFile(repositoryRoot, DESK_FILE, DESK_TEXT);
  writeFile(repositoryRoot, ZONE_FILE, ZONE_TEXT);
  return repositoryRoot;
};

const writeModel = (resultsFolder, given) => fs.writeFileSync(path.join(resultsFolder, MODEL_FILE), JSON.stringify(given));

const writeResults = given => {
  const resultsFolder = createTemporaryFolder("answer-check-results-");
  writeModel(resultsFolder, given);
  return resultsFolder;
};

const createShop = () => ({ repositoryRoot: writeShopRepository(), resultsFolder: writeResults(createShopModel()) });

const prepare = ({ resultsFolder, repositoryRoot }) => {
  const prepared = runPrepareAnswerCheck(resultsFolder, repositoryRoot);
  assert.equal(prepared.status, 0, prepared.stderr);
  return JSON.parse(prepared.stdout.trim().replace(/^RESULT /, ""));
};

const returnVerdicts = ({ resultsFolder }, run, changeTheVerdict = verdict => verdict) => writeAnswerCheckReturn(resultsFolder, run, readAnswerCheckItems(resultsFolder, run).map(item => changeTheVerdict(createAcceptingVerdict(item, resultsFolder), item)));

const checkTheShop = ({ resultsFolder, repositoryRoot }) => checkTheAnswers({ model: readDesignModel(path.join(resultsFolder, MODEL_FILE)), resultsFolder, plan: 1, repositoryRoot, isAStartedPlan: true });

const readCodes = ({ lines }) => lines.map(line => line.split("\t")[1]);

const findItem = ({ resultsFolder }, about, kind) => readAnswerCheckItems(resultsFolder, 1).find(item => item.about === about && item.kind === kind);

const FALSE_ANSWER = Object.freeze({ verdict: "false", at: `${ZONE_FILE}:5`, quote: "in calls api", says: "the zone order allows the call" });

const LOST_CONDITION = Object.freeze({ verdict: "lost", old: "delete from reservation where paid = false", new: "open_reservation.paid = false", example: "a reservation paid after the read is deleted" });

const findTheAnswerFalse = (verdict, item) => (item.kind === "recheck case" ? { id: item.id, ...FALSE_ANSWER } : verdict);

const changeShopModel = ({ resultsFolder }, change) => {
  const given = JSON.parse(fs.readFileSync(path.join(resultsFolder, MODEL_FILE), "utf8"));
  change(given);
  writeModel(resultsFolder, given);
};

test("should write the rule file of the zones beside an answer when its question speaks of a rule of the project", () => {
  // given
  const shop = createShop();

  // when
  const result = prepare(shop);

  // then
  const input = fs.readFileSync(result.input, "utf8");
  assert.equal(result.answers, 2);
  assert.match(input, new RegExp(`Answer: ${SCRIPT_CASE.reason.replace(".", "\\.")}\\nCode files: [^\\n]*${STORE_FILE}[^\\n]*\\nRule files: ${ZONE_FILE}\\n`));
});

test("should write the owner of each parameter into the answer when a case names unrelated inputs", () => {
  // given
  const shop = createShop();
  changeShopModel(shop, given => {
    given.decisions.scriptCases[0].unrelatedInputs = [{ parameter: "orderId", belongsTo: "the order" }];
  });

  // when
  prepare(shop);

  // then
  assert.match(readAnswerCheckItems(shop.resultsFolder, 1)[0].answer, /\norderId belongs to the order$/);
});

test("should ask who still reads the old key when the change renames a configuration key", () => {
  // given
  const shop = createShop();
  changeShopModel(shop, given => {
    given.decisions.renamedKeys = [{ oldKey: "shop.orders.max-retries", newKey: "shop.orders.retry-limit", reason: "the first try counts too" }];
  });

  // when
  prepare(shop);

  // then
  const renamedKey = findItem(shop, "shop.orders.max-retries", "renamed key");
  assert.match(renamedKey.answer, /^the first try counts too\n.*shop\.orders\.retry-limit/);
});

const STATEMENTS_OF_THE_DESIGN = Object.freeze([
  ["override", "code-style methods.md §12", decisions => { decisions.conventions.overrides = [{ kind: "override", project: "project modules.md §1", codeStyle: "code-style methods.md §12", says: "4 or fewer" }]; }],
  ["forms of a test name", "conventions.testNameForms", decisions => { decisions.conventions.testNameForms = ["should<Outcome>"]; }],
  ["zone order", "conventions.zoneOrder", () => {}],
  ["depth of a choice", "ReservationStore", (decisions, classes) => { classes.find(({ name }) => name === "ReservationStore").kindWord = "interface"; decisions.owners = [{ owner: "ReservationStore", decision: "where a reservation stands", depth: { shape: "1 interface", takenBy: "forecast", reason: "a second store comes" } }]; }],
  ["defect not fixed", "ReservationStore#countOpen", decisions => { decisions.existingDefects = [{ class: "ReservationStore", member: "countOpen", defect: "a failed count reads as 0", notFixed: "no entry reads it" }]; }],
  ["form kept after a stop", "ReservationStore#deleteOpen", decisions => { decisions.stops = [{ reason: "fix-changes-the-model", at: "ReservationStore#deleteOpen", says: "the name", plan: 1, keptBy: "naming.md §3" }]; }],
  ["question left open", "expiry-day", decisions => { decisions.questions = [{ id: "expiry-day", fact: "the day a reservation ends", recommendation: "7 days", autonomous: "open" }]; }],
  ["removed test", "ReservationStore", decisions => { decisions.tests = { removed: [{ class: "ReservationStore", file: "src/test/java/ReservationStoreTest.java", test: "shouldKeepPaidWhenDeleted", why: "another test holds it" }] }; }],
  ["second call of an exit", "ReservationStore#deleteOpen", decisions => { decisions.exits = [{ exit: "ReservationStore#deleteOpen", failure: { secondCall: "deletes nothing more" } }]; }],
  ["review item", "item 4", decisions => { decisions.findings = [{ number: 4, reason: "outside the change", says: "the lines stay" }]; }],
]);

for (const [kind, about, changeTheDecisions] of STATEMENTS_OF_THE_DESIGN) {
  test(`should ask for a verdict when a statement of the kind ${kind} turns a check off`, () => {
    // given
    const shop = createShop();
    changeShopModel(shop, given => changeTheDecisions(given.decisions, given.classes));

    // when
    prepare(shop);

    // then
    assert.notEqual(findItem(shop, about, kind), undefined);
  });
}

test("should show both rule files when the design overrides a rule of code-style", () => {
  // given
  const shop = createShop();
  changeShopModel(shop, given => STATEMENTS_OF_THE_DESIGN[0][2](given.decisions));

  // when
  const { input } = prepare(shop);

  // then
  assert.match(fs.readFileSync(input, "utf8"), /Rule files: [^\n]*code-style\/references\/methods\.md:\d+-\d+, \.claude\/rules\/conventions\/modules\.md:3-/);
});

test("should ask for no verdict when a contradiction follows the book", () => {
  // given
  const shop = createShop();
  changeShopModel(shop, given => {
    given.decisions.conventions.overrides = [{ kind: "contradiction", project: "project modules.md §1", codeStyle: "code-style methods.md §12", says: "4 or fewer" }];
  });

  // when
  prepare(shop);

  // then
  assert.equal(readAnswerCheckItems(shop.resultsFolder, 1).some(item => item.kind === "override"), false);
});

test("should show the query of both sides when a changed body uses a changed query constant", () => {
  // given
  const shop = createShop();

  // when
  prepare(shop);

  // then
  const behavior = findItem(shop, "ReservationStore#deleteOpen", "changed method");
  assert.match(behavior.oldText, /delete from reservation where paid = false[\s\S]*void deleteOpen/);
  assert.match(behavior.newText, /open_reservation\.paid = false[\s\S]*Deletion\.of/);
});

test("should list the unchanged caller when the planned method returns something new", () => {
  // given
  const shop = createShop();

  // when
  prepare(shop);

  // then
  const caller = readAnswerCheckItems(shop.resultsFolder, 1).find(item => item.kind === "unchanged caller");
  assert.equal(caller.about, "ReservationDesk#cancel");
  assert.match(caller.oldText, /reservationStore\.deleteOpen\(orderId\);\s+return true;/);
});

test("should refuse the prepare command when neither the review nor the request is given", () => {
  // given
  const shop = createShop();

  // when
  const prepared = runPrepareAnswerCheck(shop.resultsFolder, shop.repositoryRoot, []);

  // then
  assert.equal(prepared.status, 2);
  assert.match(prepared.stderr, /give --review or --request/);
});

test("should report the items as not checked when no answer check ran", () => {
  // given
  const shop = createShop();

  // when
  const checked = checkTheShop(shop);

  // then
  assert.deepEqual(readCodes(checked), ["answer-not-checked"]);
});

test("should report nothing and prepare nothing when every item holds an accepting verdict", () => {
  // given
  const shop = createShop();
  returnVerdicts(shop, prepare(shop).run);

  // when
  const checked = checkTheShop(shop);

  // then
  assert.deepEqual(checked.lines, []);
  assert.equal(prepare(shop).run, null);
});

test("should report the proof when an answer is shown false and a behavior is lost", () => {
  // given
  const shop = createShop();
  const { run } = prepare(shop);
  const deletion = findItem(shop, "ReservationStore#deleteOpen", "changed method");
  returnVerdicts(shop, run, (verdict, item) => (item.id === deletion.id ? { id: item.id, ...LOST_CONDITION } : findTheAnswerFalse(verdict, item)));

  // when
  const checked = checkTheShop(shop);

  // then
  assert.deepEqual(readCodes(checked), ["answer-shown-false", "behavior-lost"]);
  assert.match(checked.lines[0], /modules\.md:5: in calls api: the zone order allows the call/);
  assert.match(checked.lines[1], /old: delete from reservation where paid = false; new: open_reservation\.paid = false; example: a reservation paid after the read is deleted/);
});

test("should count an item as not checked when the quoted words stand in no file", () => {
  // given
  const shop = createShop();
  returnVerdicts(shop, prepare(shop).run, (verdict, item) => ({ ...findTheAnswerFalse(verdict, item), ...(item.kind === "recheck case" ? { quote: "in never calls api" } : {}) }));

  // when
  const checked = checkTheShop(shop);

  // then
  assert.deepEqual(readCodes(checked), ["answer-not-checked"]);
});

test("should ask only for the changed answer when the designer answers a false answer again", () => {
  // given
  const shop = createShop();
  returnVerdicts(shop, prepare(shop).run, findTheAnswerFalse);
  changeShopModel(shop, given => {
    given.decisions.scriptCases[0].reason = "ReservationDesk makes the check through the api.";
  });

  // when
  const secondRun = prepare(shop);

  // then
  assert.deepEqual([secondRun.run, secondRun.answers, secondRun.behaviors, secondRun.against], [2, 1, 0, 0]);
});

test("should ask for an accepted answer again when the planned code it speaks of changes", () => {
  // given
  const shop = createShop();
  returnVerdicts(shop, prepare(shop).run);
  changeShopModel(shop, given => {
    given.classes[0].methods[0].body = "return Deletion.of(jdbcTemplate.update(DELETE_OPEN_SQL, orderId.trim()));";
  });

  // when
  const secondRun = prepare(shop);

  // then
  assert.deepEqual([secondRun.answers, secondRun.behaviors], [1, 2]);
});

test("should refuse a fourth answer check and ask for a question when 3 of the plan have returned", () => {
  // given
  const shop = createShop();
  for (const reason of ["a first reason", "a second reason", "a third reason"]) {
    changeShopModel(shop, given => {
      given.decisions.scriptCases[0].reason = reason;
    });
    returnVerdicts(shop, prepare(shop).run, findTheAnswerFalse);
  }
  changeShopModel(shop, given => {
    given.decisions.scriptCases[0].reason = "a fourth reason";
  });

  // when
  const prepared = runPrepareAnswerCheck(shop.resultsFolder, shop.repositoryRoot);
  const checked = checkTheShop(shop);

  // then
  assert.equal(prepared.status, 2);
  assert.deepEqual(readCodes(checked), ["answer-not-checked"]);
  assert.match(checked.lines[0], /has used its 3 answer checks; write it as a question of the model with the id answer-[0-9a-f]{10}, with autonomous set to stop/);
});

const answerTheOpenItem = answerOfThePerson => {
  const shop = createShop();
  returnVerdicts(shop, prepare(shop).run, findTheAnswerFalse);
  const { id } = readAnswerCheckItems(shop.resultsFolder, 1).find(item => item.kind === "recheck case");
  changeShopModel(shop, given => {
    given.decisions.questions.push({ id, fact: "the zone order", options: [{ name: "keep the model", shape: "no call" }, { name: "call", shape: "1 call" }], recommendation: "keep the model", autonomous: "stop", answer: answerOfThePerson });
  });
  return shop;
};

test("should close a false answer when a person decides its question", () => {
  // given
  const shop = answerTheOpenItem({ option: "keep the model", by: "user" });

  // when
  const checked = checkTheShop(shop);

  // then
  assert.deepEqual(checked.lines, []);
});

test("should keep a false answer open when its question is answered by default", () => {
  // given
  const shop = answerTheOpenItem({ option: "keep the model", by: "default" });

  // when
  const checked = checkTheShop(shop);

  // then
  assert.equal(readCodes(checked).includes("answer-shown-false"), true);
});

test("should keep an item open when a person orders a change and the model holds the same code", () => {
  // given
  const shop = answerTheOpenItem({ option: "call", by: "user" });

  // when
  const checked = checkTheShop(shop);

  // then
  assert.deepEqual(readCodes(checked), ["order-not-in-the-model"]);
});

test("should keep an item open when the designer answers the order of a person with other words", () => {
  // given
  const shop = answerTheOpenItem({ option: "call", by: "user" });
  changeShopModel(shop, given => {
    given.decisions.scriptCases[0].reason = "another reason";
  });

  // when
  const checked = checkTheShop(shop);

  // then
  assert.deepEqual(readCodes(checked), ["order-not-in-the-model"]);
});

const loseTheCondition = (verdict, item) => (item.about === "ReservationStore#deleteOpen" && item.kind === "changed method" ? { id: item.id, ...LOST_CONDITION } : verdict);

const useEveryAnswerCheck = () => {
  const shop = createShop();
  for (const note of ["first", "second", "third"]) {
    changeShopModel(shop, given => {
      given.classes[0].methods[0].body = `return Deletion.of(jdbcTemplate.update(DELETE_OPEN_SQL, orderId), "${note}");`;
    });
    returnVerdicts(shop, prepare(shop).run, loseTheCondition);
  }
  return shop;
};

const restoreTheOldBody = shop => {
  const lostItem = readAnswerCheckItems(shop.resultsFolder, 3).find(item => item.kind === "changed method");
  changeShopModel(shop, given => {
    given.classes[0].fields[0].value = "\"delete from reservation where paid = false and order_id = ?\"";
    given.decisions.questions.push({ id: lostItem.id, fact: "the delete no longer tests paid on the row", options: [{ name: "keep the model" }, { name: "restore" }], autonomous: "stop", answer: { option: "restore", by: "user" } });
  });
};

test("should allow 1 more answer check when a person ordered a change after the third", () => {
  // given
  const shop = useEveryAnswerCheck();
  restoreTheOldBody(shop);

  // when
  const { run, input } = prepare(shop);
  returnVerdicts(shop, run);

  // then
  assert.equal(run, 4);
  assert.match(fs.readFileSync(input, "utf8"), /Decided questions: behavior-[0-9a-f]{10}: the delete no longer tests paid on the row, restore/);
  assert.deepEqual(checkTheShop(shop).lines, []);
});

test("should name the answer whose proof is gone when the quoted line of the design model changes", () => {
  // given
  const shop = createShop();
  const { run } = prepare(shop);
  const { id } = findItem(shop, "ReservationStore#deleteOpen", "recheck case");
  returnVerdicts(shop, run, verdict => (verdict.id === id ? { ...verdict, quote: "\"countOpen\"" } : verdict));
  changeShopModel(shop, given => {
    given.classes[0].methods.pop();
  });

  // when
  const checked = checkTheShop(shop);

  // then
  assert.deepEqual(readCodes(checked), ["answer-not-checked"]);
  assert.match(checked.lines[0], new RegExp(`do not stand in the file they name.*${id}`));
});

const cancelThroughTheStore = shop => changeShopModel(shop, given => {
  given.classes.push({
    file: DESK_FILE, kindWord: "class", name: "ReservationDesk", fields: [{ name: "reservationStore", type: "ReservationStore" }],
    methods: [{ visibility: "public", name: "cancel", parameters: [{ name: "orderId", type: "String" }], returns: "boolean", calls: ["ReservationStore#deleteOpen"], body: "reservationStore.deleteOpen(orderId);\nreturn true;" }],
  });
});

const loseTheCancel = (verdict, item) => (item.about === "ReservationDesk#cancel" ? { id: item.id, verdict: "lost", old: "reservationStore.deleteOpen(orderId);", new: "", example: "a paid reservation is deleted" } : verdict);

const repairTheStore = shop => changeShopModel(shop, given => {
  given.classes[0].fields[0].value = "\"delete from reservation where paid = false and order_id = ?\"";
});

const createShopWithALostCancel = () => {
  const shop = createShop();
  cancelThroughTheStore(shop);
  returnVerdicts(shop, prepare(shop).run, loseTheCancel);
  return shop;
};

const listAboutsOfTheRun = (shop, run) => readAnswerCheckItems(shop.resultsFolder, run).map(({ about }) => about);

test("should ask again for a lost behavior when the repair stands in a method it calls", () => {
  // given
  const shop = createShopWithALostCancel();
  repairTheStore(shop);

  // when
  const { run } = prepare(shop);

  // then
  assert.equal(run, 2);
  assert.equal(listAboutsOfTheRun(shop, 2).includes("ReservationDesk#cancel"), true);
});

test("should keep a lost behavior open when only the layout of the planned code changes", () => {
  // given
  const shop = createShopWithALostCancel();
  changeShopModel(shop, given => {
    given.classes[0].methods[0].body = "return  Deletion.of(\n  jdbcTemplate.update(DELETE_OPEN_SQL, orderId)); // the same";
  });

  // when
  prepare(shop);

  // then
  assert.equal(listAboutsOfTheRun(shop, 2).includes("ReservationDesk#cancel"), false);
  assert.equal(readCodes(checkTheShop(shop)).includes("behavior-lost"), true);
});

test("should ask again for an ordered item when the change stands in a method it calls", () => {
  // given
  const shop = createShopWithALostCancel();
  const { id } = readAnswerCheckItems(shop.resultsFolder, 1).find(item => item.about === "ReservationDesk#cancel");
  changeShopModel(shop, given => {
    given.decisions.questions.push({ id, fact: "the cancel", options: [{ name: "keep the model" }, { name: "restore" }], autonomous: "stop", answer: { option: "restore", by: "user" } });
  });
  const codesBefore = readCodes(checkTheShop(shop));
  repairTheStore(shop);

  // when
  returnVerdicts(shop, prepare(shop).run);

  // then
  assert.deepEqual(codesBefore, ["order-not-in-the-model"]);
  assert.deepEqual(checkTheShop(shop).lines, []);
});

test("should compare the removed method once when the class that takes its place names it", () => {
  // given
  const shop = createShop();
  const newFile = "src/main/java/com/example/shop/out/store/ReservationTable.java";
  changeShopModel(shop, given => {
    given.folders[0].innerAbstractions[0].kind = "removed";
    const [store] = given.classes;
    given.classes.push({ ...store, file: newFile, name: "ReservationTable", methods: [store.methods[0]], replacedBy: [{ removed: "ReservationStore#deleteOpen", by: "ReservationTable#deleteOpen" }] });
    store.methods = store.methods.map(({ body, ...method }) => ({ ...method, unchanged: true }));
    given.folders.push({ path: path.dirname(newFile), kind: "created", innerAbstractions: [{ name: "ReservationTable.java", kind: "created" }] });
  });

  // when
  prepare(shop);

  // then
  assert.match(findItem(shop, "ReservationTable#deleteOpen", "changed method").oldText, /delete from reservation where paid = false/);
  assert.equal(findItem(shop, "ReservationStore#deleteOpen", "removed method"), undefined);
});

const CART_FILE = "src/shop/cart.ts";

const CART_TEXT = `const MAX_LINES: number = 20

export const loadCart = async (cartId: string): Promise<Cart> => {
  const cart = await store.find(cartId)
  return cart ?? createEmptyCart(MAX_LINES)
}

export const closeCart: Closer = cart => store.close(cart)

export const cartApi = {
  reopenCart(cart) { return store.reopen(cart) },
}
`;

const createCartShop = (methods, removed = []) => {
  const shop = createShop();
  writeFile(shop.repositoryRoot, CART_FILE, CART_TEXT);
  changeShopModel(shop, given => {
    given.classes.push({ file: CART_FILE, kindWord: "module", name: "cart", fields: [], methods, removed });
  });
  return shop;
};

const createCartMethod = (name, body) => ({ visibility: "public", name, parameters: [{ name: "cartId", type: "string" }], returns: "Promise<Cart>", ...(body ? { body } : {}) });

const findCartItem = (shop, name) => {
  prepare(shop);
  return readAnswerCheckItems(shop.resultsFolder, 1).find(item => item.about.endsWith(`#${name}`));
};

test("should compare the old body when a changed TypeScript function is an arrow function", () => {
  // given
  const shop = createCartShop([createCartMethod("loadCart", "return store.find(cartId);")]);

  // when
  const item = findCartItem(shop, "loadCart");

  // then
  assert.equal(item.oldText, CART_TEXT.split("\n\n").slice(0, 2).join("\n\n"));
});

test("should compare the old body when an arrow function has a declared type", () => {
  // given
  const shop = createCartShop([createCartMethod("closeCart", "return store.closeNow(cartId);")]);

  // when
  const item = findCartItem(shop, "closeCart");

  // then
  assert.equal(item.oldText, "export const closeCart: Closer = cart => store.close(cart)");
});

test("should list a removed arrow function when nothing takes its place", () => {
  // given
  const shop = createCartShop([], ["closeCart"]);

  // when
  const item = findCartItem(shop, "closeCart");

  // then
  assert.deepEqual([item.kind, item.newText], ["removed method", ""]);
});

test("should say that the new body is not known when a changed method has no body in the model", () => {
  // given
  const shop = createCartShop([createCartMethod("loadCart")]);

  // when
  const item = findCartItem(shop, "loadCart");

  // then
  assert.match(item.newText, /The new body is not known/);
});

test("should say that the old code is not known when the script cannot read the old method", () => {
  // given
  const shop = createCartShop([createCartMethod("reopenCart", "return store.find(cartId);")]);

  // when
  const item = findCartItem(shop, "reopenCart");

  // then
  assert.match(item.oldText, /The old code is not known: .*reopenCart in src\/shop\/cart\.ts/);
});

test("should list a modified file when the model gives no class of it", () => {
  // given
  const shop = createShop();
  writeFile(shop.repositoryRoot, CART_FILE, CART_TEXT);
  changeShopModel(shop, given => {
    given.folders.push({ path: "src/shop", kind: "modified", innerAbstractions: [{ name: "cart.ts", kind: "modified" }] });
  });

  // when
  prepare(shop);

  // then
  assert.match(findItem(shop, CART_FILE, "changed file").newText, /The new code is not known/);
});

test("should list a removed method when the method named in its place is unchanged", () => {
  // given
  const shop = createShop();
  changeShopModel(shop, given => {
    const [store] = given.classes;
    store.methods.shift();
    store.removed = ["deleteOpen"];
    store.replacedBy = [{ removed: "deleteOpen", by: "ReservationStore#countOpen" }];
  });

  // when
  prepare(shop);

  // then
  assert.match(findItem(shop, "ReservationStore#deleteOpen", "removed method").newText, /names ReservationStore#countOpen in its place/);
});

const writeReadyResults = () => {
  const given = JSON.parse(fs.readFileSync(FIXTURE, "utf8"));
  for (const question of given.decisions.questions) question.answer = { option: question.options[0].name, by: "user" };
  given.decisions.questions[0].answer.by = "default";
  return writeResults(given);
};

const runFinishModel = resultsFolder => spawnSync(process.execPath, [path.join(SCRIPTS, "finishModel.mjs"), "--model", path.join(resultsFolder, MODEL_FILE), "--results", resultsFolder], { encoding: "utf8" });

test("should refuse ready and write the finish stop when an answer by default has no verdict", () => {
  // given
  const resultsFolder = writeReadyResults();

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.deepEqual(run.stdout.trimEnd().split("\n").slice(-2), ["stopped\tanswer check\t1 item(s) with no verdict, 0 item(s) shown wrong", 'RESULT {"stopped":"answer check","exit":1}']);
  assert.equal(JSON.parse(fs.readFileSync(path.join(resultsFolder, "plans/1/finish-stop.json"), "utf8")).at, "answer check");
  assert.equal(fs.existsSync(path.join(resultsFolder, "plans/1/outcome.json")), false);
});

test("should end the plan ready when the answer check accepts the answer by default", () => {
  // given
  const resultsFolder = writeReadyResults();
  prepare({ resultsFolder, repositoryRoot: createTemporaryFolder("answer-check-empty-repository-") });
  returnVerdicts({ resultsFolder }, 1);

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 ready ${resultsFolder}`);
  assert.equal(fs.existsSync(getAnswerCheckFile(resultsFolder, 1, "return.json")), true);
});
