import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findNameOfRenamedClassDefects } = await import(path.join(scripts, "check/NamesOfRenamedClasses.mjs"));

const LOANS = "src/main/java/library/loans";

const LOAN_TESTS = "src/test/java/library/loans";

const OLD_REMINDER_FILE = `${LOANS}/LoanReminder.java`;

const REMINDER_JOB_FILE = `${LOANS}/LoanReminderJob.java`;

const WIRING_FILE = `${LOANS}/LoansConfiguration.java`;

const WIRING_TEXT = "public class LoansConfiguration {\n  @Bean\n  public LoanReminderJob loanReminder(Clock clock) {\n    return new LoanReminderJob(clock);\n  }\n\n  @Bean\n  public Clock createClock() {\n    return Clock.systemUTC();\n  }\n}\n";

const REMINDER_JOB = { file: REMINDER_JOB_FILE, kindWord: "class", name: "LoanReminderJob", oldName: "LoanReminder", exposed: true, methods: [{ visibility: "public", name: "remindBorrowers", unchanged: true, parameters: [], returns: "void" }] };

const createTheTree = textOfFileMap => ({
  describe: () => "a fake tree",
  files: [...textOfFileMap.keys()],
  holdsTheFile: file => textOfFileMap.has(file),
  readFileText: file => textOfFileMap.get(file) ?? null,
});

const createTheModel = (classes, testInnerAbstractions = []) => createDesignModel({
  version: 1,
  folders: [
    { path: LOANS, kind: "modified", innerAbstractions: classes.filter(theClass => theClass.file.startsWith(LOANS)).map(theClass => ({ name: path.basename(theClass.file), kind: theClass.oldName ? "moved" : "modified", ...(theClass.oldName ? { oldPath: OLD_REMINDER_FILE } : {}) })) },
    { path: LOAN_TESTS, kind: testInnerAbstractions.length ? "modified" : "unchanged", innerAbstractions: testInnerAbstractions },
  ],
  classes,
  decisions: {},
});

const createTheTestClass = name => ({ file: `${LOAN_TESTS}/${name}.java`, kindWord: "class", name, exposed: false, methods: [] });

const listDefectLines = defects => defects.map(defect => `${defect.code} ${defect.path}`);

test("should report a test class of the model whose subject is the class the model renames", () => {
  // given
  const model = createTheModel([REMINDER_JOB, createTheTestClass("LoanReminderTest"), createTheTestClass("LoanReminderJobTest")], [{ name: "LoanReminderTest.java", kind: "modified" }, { name: "LoanReminderJobTest.java", kind: "created" }]);

  // when
  const defects = findNameOfRenamedClassDefects(model);

  // then
  assert.deepEqual(listDefectLines(defects), ["name-keeps-renamed-class classes[1]"]);
  assert.equal(defects[0].sentence, "the test LoanReminderTest is named after LoanReminder, which the design renames to LoanReminderJob; rename the test after LoanReminderJob by oldName, because a test name starts with its class and keeps its tests together");
});

test("should report a test file of the tree that the model leaves out when its subject is the renamed class, and not one whose subject is a longer class", () => {
  // given
  const model = createTheModel([REMINDER_JOB]);
  const tree = createTheTree(new Map([
    [OLD_REMINDER_FILE, "public class LoanReminder {}\n"],
    [`${LOANS}/LoanReminderSchedule.java`, "public class LoanReminderSchedule {}\n"],
    [`${LOAN_TESTS}/LoanReminderTest.java`, "class LoanReminderTest {}\n"],
    [`${LOAN_TESTS}/LoanReminderScheduleTest.java`, "class LoanReminderScheduleTest {}\n"],
  ]));

  // when
  const defects = findNameOfRenamedClassDefects(model, [], tree);

  // then
  assert.deepEqual(listDefectLines(defects), [`name-keeps-renamed-class ${LOAN_TESTS}/LoanReminderTest.java`]);
});

test("should report a test file of the tree by the rename of an earlier plan that a committed group already made", () => {
  // given
  const earlierModel = createTheModel([REMINDER_JOB]);
  const model = createTheModel([{ ...REMINDER_JOB, oldName: undefined }]);
  const tree = createTheTree(new Map([[REMINDER_JOB_FILE, "public class LoanReminderJob {}\n"], [`${LOAN_TESTS}/LoanReminderTest.java`, "class LoanReminderTest {}\n"]]));

  // when
  const defects = findNameOfRenamedClassDefects(model, [earlierModel], tree);

  // then
  assert.deepEqual(listDefectLines(defects), [`name-keeps-renamed-class ${LOAN_TESTS}/LoanReminderTest.java`]);
});

test("should report nothing by the rename of an earlier plan that this model takes back", () => {
  // given
  const earlierModel = createTheModel([REMINDER_JOB]);
  const model = createTheModel([{ ...REMINDER_JOB, file: OLD_REMINDER_FILE, name: "LoanReminder", oldName: undefined }]);
  const tree = createTheTree(new Map([[OLD_REMINDER_FILE, "public class LoanReminder {}\n"], [`${LOAN_TESTS}/LoanReminderTest.java`, "class LoanReminderTest {}\n"]]));

  // when
  const defects = findNameOfRenamedClassDefects(model, [earlierModel], tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report a method of the model and a method of the current file of a changed class that hold the old name and not the new one", () => {
  // given
  const wiring = { file: WIRING_FILE, kindWord: "class", name: "LoansConfiguration", exposed: true, methods: [{ visibility: "public", name: "createLoanReminder", parameters: [], returns: "LoanReminderJob" }, { visibility: "public", name: "createLoanReminderJobClock", parameters: [], returns: "Clock" }] };
  const model = createTheModel([REMINDER_JOB, wiring]);
  const tree = createTheTree(new Map([[OLD_REMINDER_FILE, "public class LoanReminder {}\n"], [WIRING_FILE, WIRING_TEXT]]));

  // when
  const defects = findNameOfRenamedClassDefects(model, [], tree);

  // then
  assert.deepEqual(listDefectLines(defects), ["name-keeps-renamed-class classes[1].methods[0]", "name-keeps-renamed-class LoansConfiguration#loanReminder"]);
  assert.equal(defects[1].sentence, "the method LoansConfiguration#loanReminder holds the name LoanReminder, which the design renames to LoanReminderJob; rename it by oldName, so it names the class it works with");
});
