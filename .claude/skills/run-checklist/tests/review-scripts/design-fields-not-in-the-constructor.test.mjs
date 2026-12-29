import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));
const { findFieldNotInConstructorDefects } = await import(path.join(scripts, "check/FieldsNotInTheConstructor.mjs"));

const LOANS = "src/main/java/library/loans";

const LOAN_DESK_TEXT = `public class LoanDesk {
    private final LoanStore loanStore;
    private LoanPrinter loanPrinter;

    public LoanDesk(LoanStore loanStore) {
        this.loanStore = loanStore;
    }
}
`;

const writeTheTree = () => {
  const repositoryRoot = createTemporaryFolder("fields-not-in-the-constructor-");
  fs.mkdirSync(path.join(repositoryRoot, LOANS), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, LOANS, "LoanDesk.java"), LOAN_DESK_TEXT);
  return readCurrentTree(repositoryRoot);
};

const LOAN_STORE_FIELD = { name: "loanStore", type: "LoanStore" };

const UNCHANGED_CONSTRUCTOR = { visibility: "public", name: "LoanDesk", parameters: [LOAN_STORE_FIELD], unchanged: true };

const createTheCollaborator = (name, more = {}) => ({ file: `${LOANS}/${name}.java`, kindWord: "class", name, methods: [{ visibility: "public", name: "checkLoan", parameters: [], returns: "void" }], ...more });

const createTheModel = (field, constructor = UNCHANGED_CONSTRUCTOR) => createDesignModel({
  version: 1,
  folders: [{ path: LOANS, kind: "modified", innerAbstractions: [{ name: "LoanDesk.java", kind: "modified" }, { name: "LoanValidator.java", kind: "created" }, { name: "LoanState.java", kind: "created" }, { name: "LoanPrinter.java", kind: "modified" }] }],
  classes: [
    { file: `${LOANS}/LoanDesk.java`, kindWord: "class", name: "LoanDesk", fields: [LOAN_STORE_FIELD, field], methods: [constructor] },
    createTheCollaborator("LoanValidator"),
    createTheCollaborator("LoanPrinter"),
    createTheCollaborator("LoanState", { kindWord: "enum" }),
  ],
  decisions: {},
});

const LOAN_VALIDATOR_FIELD = { name: "loanValidator", type: "LoanValidator" };

test("should report a recheck case when the unchanged constructor does not take a new collaborator", () => {
  // given
  const model = createTheModel(LOAN_VALIDATOR_FIELD);

  // when
  const defects = findFieldNotInConstructorDefects(model, writeTheTree());

  // then
  assert.deepEqual(defects.map(({ code, recheck, path: place }) => [code, recheck, place]), [["field-not-in-constructor", true, "classes[0].fields[1]"]]);
  assert.match(defects[0].sentence, /^LoanDesk gets the new field loanValidator of the type LoanValidator, and its constructor is marked unchanged and does not take it, while it takes loanStore,/);
});

test("should report nothing when the model gives the constructor the new field", () => {
  // given
  const model = createTheModel(LOAN_VALIDATOR_FIELD, { visibility: "public", name: "LoanDesk", parameters: [LOAN_STORE_FIELD, LOAN_VALIDATOR_FIELD] });

  // when
  const defects = findFieldNotInConstructorDefects(model, writeTheTree());

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing for a field that the current class declares, a field with a value or a field that holds a state", () => {
  // given
  const fields = [{ name: "loanPrinter", type: "LoanPrinter" }, { ...LOAN_VALIDATOR_FIELD, value: "new LoanValidator()" }, { name: "lastState", type: "LoanState" }];

  // when
  const defects = fields.flatMap(field => findFieldNotInConstructorDefects(createTheModel(field), writeTheTree()));

  // then
  assert.deepEqual(defects, []);
});
