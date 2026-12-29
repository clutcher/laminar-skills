import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findRepeatedConditionDefects } = await import(path.join(scripts, "check/RepeatedConditions.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

const CHARTERS = "src/marina/charters/domain";

const CODE = "repeated-conditions";

const START_WITH_GUARDS = `public Charter start(int crewOnBoard) {
    if (docked) {
        throw new CharterDockedException(id);
    }
    if (!hasEnoughCrew(crewOnBoard)) {
        throw new CharterRefusedException("charter " + id + " needs more crew");
    }

    return new Charter(id, false, crewOnBoard);
}`;

const IS_STARTABLE = `public boolean isStartable(int crew) {
    return hasEnoughCrew(crew) && !docked;
}`;

const IS_STARTABLE_BY_A_CALL = `public boolean isStartable(int crew) {
    if (docked || !hasEnoughCrew(crew)) {
        return false;
    }
    return start(crew) != null;
}`;

const CHECK_START = { visibility: "private", name: "checkStart", parameters: [{ name: "crew", type: "int" }], returns: "boolean", body: "private boolean checkStart(int crew) {\n    return !docked && hasEnoughCrew(crew);\n}" };

const IS_STARTABLE_BY_THE_PART = `public boolean isStartable(int crew) {
    if (docked || !hasEnoughCrew(crew)) {
        return false;
    }
    return checkStart(crew);
}`;

const IS_RETURNABLE = `public boolean isReturnable(int crew) {
    return !docked && hasFuelLeft();
}`;

const HAS_ENOUGH_CREW = { visibility: "private", name: "hasEnoughCrew", parameters: [{ name: "crew", type: "int" }], returns: "boolean", body: "private boolean hasEnoughCrew(int crew) {\n    return crew >= LEAST_CREW;\n}" };

const HAS_FUEL_LEFT = { visibility: "private", name: "hasFuelLeft", parameters: [], returns: "boolean", body: "private boolean hasFuelLeft() {\n    return fuelLiters > 0;\n}" };

const createTheMethod = (name, returns, body, parameterName = "crew") => ({ visibility: "public", name, parameters: [{ name: parameterName, type: "int" }], returns, body });

const createTheCharter = methods => ({
  file: `${CHARTERS}/Charter.java`,
  kindWord: "class",
  name: "Charter",
  fields: [{ name: "LEAST_CREW", type: "int" }, { name: "id", type: "String" }, { name: "docked", type: "boolean" }, { name: "fuelLiters", type: "int" }],
  methods,
});

const createTheModel = (methods, scriptCases = []) => createDesignModel({
  version: 1,
  folders: [{ path: CHARTERS, kind: "modified", innerAbstractions: [{ name: "Charter.java", kind: "modified" }] }],
  classes: [createTheCharter(methods)],
  decisions: { scriptCases },
});

const START = createTheMethod("start", "Charter", START_WITH_GUARDS, "crewOnBoard");

const listTheCases = model => findRepeatedConditionDefects(model).map(defect => `${defect.code} ${defect.recheck} ${defect.path}`);

test("should report a recheck case when 2 bodies test the same conditions and neither calls the other", () => {
  // given
  const model = createTheModel([START, createTheMethod("isStartable", "boolean", IS_STARTABLE), HAS_ENOUGH_CREW]);

  // when
  const defects = findRepeatedConditionDefects(model);

  // then
  assert.deepEqual(listTheCases(model), [`${CODE} true classes[0].methods[0]`]);
  assert.equal(defects[0].sentence, "Charter#start and Charter#isStartable test the same 2 conditions, `docked`, `hasEnoughCrew(crewOnBoard)`, and neither calls the other, so 1 business rule can stand in 2 bodies: let 1 body call the other, or move the conditions into 1 method that both call, or answer under scriptCases with businessRules, the 2 business rules, and a reason that says why the 2 bodies only look alike");
});

test("should report no case when 1 body calls the other", () => {
  // given
  const model = createTheModel([START, createTheMethod("isStartable", "boolean", IS_STARTABLE_BY_A_CALL), HAS_ENOUGH_CREW]);

  // when
  const cases = listTheCases(model);

  // then
  assert.deepEqual(cases, []);
});

test("should report no case when both bodies call 1 method that tests the same conditions", () => {
  // given
  const start = { ...START, body: START_WITH_GUARDS.replace("return new Charter", "checkStart(crewOnBoard);\n    return new Charter") };
  const model = createTheModel([start, createTheMethod("isStartable", "boolean", IS_STARTABLE_BY_THE_PART), CHECK_START, HAS_ENOUGH_CREW]);

  // when
  const cases = listTheCases(model);

  // then
  assert.deepEqual(cases, []);
});

const findTheCaseLine = result => result.defects.find(defect => defect.code === CODE);

const createTheScriptCase = (model, extra) => {
  const [defect] = findRepeatedConditionDefects(model);
  return { code: CODE, name: "Charter#start", text: defect.sentence, reason: "start refuses a docked charter for safety, while isStartable only greys out the start button", ...extra };
};

test("should mark the case found wrong when the answer names 2 different business rules", () => {
  // given
  const methods = [START, createTheMethod("isStartable", "boolean", IS_STARTABLE), HAS_ENOUGH_CREW];
  const scriptCase = createTheScriptCase(createTheModel(methods), { businessRules: ["a docked charter cannot start", "the start button shows only for a charter at sea"] });

  // when
  const result = checkDesignModel(createTheModel(methods, [scriptCase]));

  // then
  assert.equal(findTheCaseLine(result).foundWrong, true);
});

test("should keep the case open when the answer names no business rules or 2 equal ones", () => {
  // given
  const methods = [START, createTheMethod("isStartable", "boolean", IS_STARTABLE), HAS_ENOUGH_CREW];
  const reasonOnly = createTheScriptCase(createTheModel(methods), {});
  const sameRuleTwice = createTheScriptCase(createTheModel(methods), { businessRules: ["a docked charter cannot start", "A docked  charter cannot start"] });

  // when
  const withTheReasonOnly = checkDesignModel(createTheModel(methods, [reasonOnly]));
  const withTheSameRuleTwice = checkDesignModel(createTheModel(methods, [sameRuleTwice]));

  // then
  assert.equal(findTheCaseLine(withTheReasonOnly).foundWrong, false);
  assert.equal(findTheCaseLine(withTheSameRuleTwice).foundWrong, false);
});

test("should report no case when the 2 bodies test different conditions", () => {
  // given
  const model = createTheModel([START, createTheMethod("isReturnable", "boolean", IS_RETURNABLE), HAS_ENOUGH_CREW, HAS_FUEL_LEFT]);

  // when
  const cases = listTheCases(model);

  // then
  assert.deepEqual(cases, []);
});
