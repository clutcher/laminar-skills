import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findRemovedBodilessMethodDefects } = await import(path.join(scripts, "check/RemovedBodilessMethods.mjs"));

const LOANS = "src/library/loans";

const LOAN_MAPPER_FILE = `${LOANS}/LoanMapper.java`;

const LOAN_MAPPER_TEXT = "import org.mapstruct.Mapper;\n\n@Mapper(componentModel = \"spring\")\npublic interface LoanMapper {\n\n  default List<LoanView> toLoanViews(List<Loan> loans) {\n    if (loans == null || loans.isEmpty()) {\n      return List.of();\n    }\n    return toLoanViewList(loans);\n  }\n\n  List<LoanView> toLoanViewList(List<Loan> loans);\n\n  LoanView toLoanView(Loan loan);\n}\n";

const CATALOGUE_SOURCE_FILE = `${LOANS}/CatalogueSource.java`;

const CATALOGUE_SOURCE_TEXT = "public interface CatalogueSource {\n  List<Title> findTitles(String query);\n\n  int countCopies(String isbn);\n}\n";

const FINE_CALCULATOR_FILE = `${LOANS}/FineCalculator.java`;

const FINE_CALCULATOR_TEXT = "public abstract class FineCalculator {\n  public int calculateFineCents(Member member, int daysLate) {\n    return dailyRateCents(member) * daysLate;\n  }\n\n  protected abstract int dailyRateCents(Member member);\n}\n";

const REMINDER_CHANNEL_FILE = `${LOANS}/ReminderChannel.ts`;

const REMINDER_CHANNEL_TEXT = "export abstract class ReminderChannel {\n  abstract sendReminder(loan: Loan): void;\n\n  remindBorrowers(loans: Loan[]): void {\n    for (const loan of loans) {\n      this.sendReminder(loan);\n    }\n  }\n}\n";

const RENEWAL_POLICY_FILE = `${LOANS}/renewal_policy.py`;

const RENEWAL_POLICY_TEXT = "from abc import ABC, abstractmethod\n\n\nclass RenewalPolicy(ABC):\n    @abstractmethod\n    def max_renewals(self, member):\n        ...\n\n    def can_renew(self, member, renewals):\n        return renewals < self.max_renewals(member)\n";

const createTheTree = textOfFileMap => ({
  describe: () => "a fake tree",
  holdsTheFile: file => textOfFileMap.has(file),
  readFileText: file => textOfFileMap.get(file) ?? null,
});

const createTheModel = (theClass, kind = "modified") => createDesignModel({
  version: 1,
  folders: [{ path: LOANS, kind: "modified", innerAbstractions: [{ name: path.basename(theClass.file), kind }] }],
  classes: [theClass],
  decisions: {},
});

const createTheLoanMapper = (removed, methods) => ({ file: LOAN_MAPPER_FILE, kindWord: "interface", name: "LoanMapper", exposed: true, removed, methods });

const LOAN_VIEWS_ENTRY = { visibility: "public", name: "mapLoanViews", oldName: "toLoanViews", parameters: [{ name: "loans", type: "List<Loan>" }], returns: "List<LoanView>" };

const listSentences = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`);

test("should report a recheck case when the model removes a bodiless list method of a mapper interface that its default method calls", () => {
  // given
  const model = createTheModel(createTheLoanMapper(["toLoanViewList"], [LOAN_VIEWS_ENTRY, { visibility: "public", name: "mapLoanView", oldName: "toLoanView", parameters: [{ name: "loan", type: "Loan" }], returns: "LoanView" }]));
  const tree = createTheTree(new Map([[LOAN_MAPPER_FILE, LOAN_MAPPER_TEXT]]));

  // when
  const defects = findRemovedBodilessMethodDefects(model, tree);

  // then
  assert.deepEqual(listSentences(defects), ["removed-bodiless-method true classes[0].removed[0] LoanMapper loses toLoanViewList, which has no body in the current tree and which LoanMapper#toLoanViews calls; a library or an implementing class wrote the body of toLoanViewList; name the method of the model that now does its work, with its `body`, or keep toLoanViewList, renamed by `oldName`"]);
});

test("should report nothing when the model renames the bodiless list method by oldName and keeps it bodiless", () => {
  // given
  const listMethod = { visibility: "public", name: "mapLoanViewList", oldName: "toLoanViewList", parameters: [{ name: "loans", type: "List<Loan>" }], returns: "List<LoanView>" };
  const model = createTheModel(createTheLoanMapper([], [{ ...LOAN_VIEWS_ENTRY, calls: ["LoanMapper#mapLoanViewList"], body: "if (loans == null || loans.isEmpty()) {\n  return List.of();\n}\nreturn mapLoanViewList(loans);" }, listMethod]));
  const tree = createTheTree(new Map([[LOAN_MAPPER_FILE, LOAN_MAPPER_TEXT]]));

  // when
  const defects = findRemovedBodilessMethodDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the model removes a bodiless method of a hand-implemented interface that no method of the interface calls", () => {
  // given
  const catalogueSource = { file: CATALOGUE_SOURCE_FILE, kindWord: "interface", name: "CatalogueSource", exposed: true, removed: ["findTitles"], methods: [{ visibility: "public", name: "countCopies", unchanged: true, parameters: [{ name: "isbn", type: "String" }], returns: "int" }] };
  const tree = createTheTree(new Map([[CATALOGUE_SOURCE_FILE, CATALOGUE_SOURCE_TEXT]]));

  // when
  const defects = findRemovedBodilessMethodDefects(createTheModel(catalogueSource), tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when the model removes an abstract method of an abstract class that a concrete method of the class calls", () => {
  // given
  const fineCalculator = { file: FINE_CALCULATOR_FILE, kindWord: "abstract class", name: "FineCalculator", exposed: true, removed: ["dailyRateCents"], methods: [{ visibility: "public", name: "calculateFineCents", unchanged: true, parameters: [{ name: "member", type: "Member" }, { name: "daysLate", type: "int" }], returns: "int" }] };
  const tree = createTheTree(new Map([[FINE_CALCULATOR_FILE, FINE_CALCULATOR_TEXT]]));

  // when
  const defects = findRemovedBodilessMethodDefects(createTheModel(fineCalculator), tree);

  // then
  assert.deepEqual(listSentences(defects).map(sentence => sentence.split(";")[0]), ["removed-bodiless-method true classes[0].removed[0] FineCalculator loses dailyRateCents, which has no body in the current tree and which FineCalculator#calculateFineCents calls"]);
});

test("should report a recheck case when the model removes an abstract method of a TypeScript abstract class that another method calls on this", () => {
  // given
  const reminderChannel = { file: REMINDER_CHANNEL_FILE, kindWord: "abstract class", name: "ReminderChannel", exposed: true, removed: ["sendReminder"], methods: [{ visibility: "public", name: "remindBorrowers", unchanged: true, parameters: [{ name: "loans", type: "Loan[]" }], returns: "void" }] };
  const tree = createTheTree(new Map([[REMINDER_CHANNEL_FILE, REMINDER_CHANNEL_TEXT]]));

  // when
  const defects = findRemovedBodilessMethodDefects(createTheModel(reminderChannel), tree);

  // then
  assert.deepEqual(listSentences(defects).map(sentence => sentence.split(";")[0]), ["removed-bodiless-method true classes[0].removed[0] ReminderChannel loses sendReminder, which has no body in the current tree and which ReminderChannel#remindBorrowers calls"]);
});

test("should report nothing on a Python abstract method, because the check reads the declarations of Java, JavaScript and TypeScript only", () => {
  // given
  const renewalPolicy = { file: RENEWAL_POLICY_FILE, kindWord: "class", name: "RenewalPolicy", exposed: true, removed: ["max_renewals"], methods: [{ visibility: "public", name: "can_renew", unchanged: true, parameters: [{ name: "member", type: "Member" }, { name: "renewals", type: "int" }], returns: "bool" }] };
  const tree = createTheTree(new Map([[RENEWAL_POLICY_FILE, RENEWAL_POLICY_TEXT]]));

  // when
  const defects = findRemovedBodilessMethodDefects(createTheModel(renewalPolicy), tree);

  // then
  assert.deepEqual(defects, []);
});
