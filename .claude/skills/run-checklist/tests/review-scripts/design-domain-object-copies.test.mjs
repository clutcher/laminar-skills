import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findDomainObjectCopyDefects } = await import(path.join(scripts, "check/DomainObjectCopies.mjs"));

const LOAN_MODULE = "library/loan/app";

const READER_MODULE = "library/reader/app";

const LOAN_FIELDS = [{ name: "id", type: "LoanId" }, { name: "bookId", type: "BookId" }, { name: "readerId", type: "ReaderId" }, { name: "dueDate", type: "LocalDate" }];

const createAClass = (folder, name, extra = {}) => ({ file: `${folder}/${name}.java`, kindWord: "class", name, exposed: true, fields: [], methods: [], ...extra });

const createTheModel = classes => {
  const folders = [...new Set(classes.map(theClass => path.dirname(theClass.file)))].map(folder => ({
    path: folder, kind: "created", innerAbstractions: classes.filter(theClass => path.dirname(theClass.file) === folder).map(theClass => ({ name: path.basename(theClass.file), kind: "created" })),
  }));
  return createDesignModel({ version: 1, folders, classes, decisions: {} });
};

const LOAN = createAClass(`${LOAN_MODULE}/internal`, "Loan", { fields: LOAN_FIELDS });

test("should report a recheck case when a domain object repeats the fields of another of the same module", () => {
  // given
  const model = createTheModel([LOAN, createAClass(`${LOAN_MODULE}/internal`, "LoanRecord", { fields: LOAN_FIELDS })]);

  // when
  const defects = findDomainObjectCopyDefects(model);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck}`), ["copies-a-domain-object true"]);
});

test("should report no case when the type that repeats the fields stands in the exposed folder of the module", () => {
  // given
  const model = createTheModel([LOAN, createAClass(`${LOAN_MODULE}/exposed`, "PublicLoan", { fields: LOAN_FIELDS })]);

  // when
  const defects = findDomainObjectCopyDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when a class of another module reads the type that repeats the fields", () => {
  // given
  const loanView = createAClass(`${LOAN_MODULE}/shared`, "LoanView", { fields: LOAN_FIELDS });
  const reminder = createAClass(`${READER_MODULE}/domain`, "ReturnReminder", { methods: [{ visibility: "public", name: "remindOf", parameters: [{ name: "loan", type: "LoanView" }], returns: "void" }] });
  const model = createTheModel([LOAN, loanView, reminder]);

  // when
  const defects = findDomainObjectCopyDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report the recheck case when only a class of the same module reads the type that repeats the fields", () => {
  // given
  const loanView = createAClass(`${LOAN_MODULE}/shared`, "LoanView", { fields: LOAN_FIELDS });
  const desk = createAClass(`${LOAN_MODULE}/domain`, "LoanDesk", { methods: [{ visibility: "public", name: "showLoan", parameters: [{ name: "loan", type: "LoanView" }], returns: "void" }] });
  const model = createTheModel([LOAN, loanView, desk]);

  // when
  const defects = findDomainObjectCopyDefects(model);

  // then
  assert.deepEqual(defects.map(defect => defect.code), ["copies-a-domain-object"]);
});

const LOAN_SCHEMA = `${LOAN_MODULE}/resources/schema.graphqls`;

const createASchemaType = name => createAClass(`${LOAN_MODULE}/resources`, name, { file: LOAN_SCHEMA, kindWord: "type", fields: LOAN_FIELDS });

test("should report no case when the type that repeats the fields is a type of the schema mapped from the domain object", () => {
  // given
  const model = createTheModel([LOAN, createASchemaType("LoanDetails")]);

  // when
  const defects = findDomainObjectCopyDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report the recheck case when a domain object beside the schema type, or a second schema type, repeats the fields", () => {
  // given
  const secondDomainObject = createTheModel([LOAN, createASchemaType("LoanDetails"), createAClass(`${LOAN_MODULE}/internal`, "LoanRecord", { fields: LOAN_FIELDS })]);
  const secondSchemaType = createTheModel([LOAN, createASchemaType("LoanDetails"), createASchemaType("LoanSummary")]);

  // when
  const defects = [secondDomainObject, secondSchemaType].map(findDomainObjectCopyDefects);

  // then
  assert.deepEqual(defects.map(found => found.map(defect => defect.code)), [["copies-a-domain-object"], ["copies-a-domain-object"]]);
});
