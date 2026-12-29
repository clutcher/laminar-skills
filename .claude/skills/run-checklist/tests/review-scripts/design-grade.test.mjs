import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const evals = path.resolve(here, "../../../../../plugins/laminar/evals");
const DESIGN_CASES = path.join(evals, "design");
const REPAIR_JOBS_MODEL = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const { gradeTheDesign, isALevel1Line, readLevel1Lines } = await import(path.join(evals, "grade-design.mjs"));

const CLINIC = "src/main/java/com/example/clinic";

const CONVENTIONS = { folder: ".claude/rules/conventions", found: false, files: [], zoneOrder: "default" };

const NO_TESTS = { integration: [], unit: [] };

// The files of the skill code-style that the designer lists as read, by SKILL.md, section 7, for a design in Java.
const REFERENCES_READ = ["references/naming.md", "references/methods.md", "references/correctness.md", "references/comments.md", "references/performance.md", "references/tests.md", "references/classes.md sections 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12", "references/modules.md sections 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13", "conventions/java.md"];

const copyOf = given => JSON.parse(JSON.stringify(given));

const buildTheFixture = caseName => {
  const fixture = path.join(createTemporaryFolder("laminar-design-grade-fixture-"), "repository");
  execFileSync(process.execPath, [path.join(evals, "grade.mjs"), "--build", fixture, path.join(DESIGN_CASES, caseName)], { stdio: ["ignore", "pipe", "pipe"] });
  return fixture;
};

const writeTheModel = model => {
  const resultsFolder = createTemporaryFolder("laminar-design-grade-results-");
  fs.writeFileSync(path.join(resultsFolder, "design-model.json"), JSON.stringify(model, null, 1));
  return resultsFolder;
};

const readFailedLines = (caseDir, model, fixture) => gradeTheDesign(caseDir, writeTheModel(model), fixture).filter(result => !result.passed).map(result => result.line);

const createAClass = (file, name, kindWord = "class") => ({ file, kindWord, name, exposed: true, fields: [], methods: [] });

const createTheFeeModel = () => ({
  version: 1,
  folders: [{
    path: `${CLINIC}/fee`, kind: "created", innerAbstractions: [
      { name: "FeeSchedule.java", kind: "moved", oldPath: `${CLINIC}/appointment/FeeSchedule.java` },
      { name: "VisitFee.java", kind: "moved", oldPath: `${CLINIC}/appointment/VisitFee.java` },
    ],
  }],
  classes: [
    {
      ...createAClass(`${CLINIC}/fee/FeeSchedule.java`, "FeeSchedule"), does: "computes",
      fields: [{ name: "amountByVisitTypeMap", type: "Map<VisitType, BigDecimal>" }],
      methods: [{ visibility: "public", name: "findFee", parameters: [{ name: "visitType", type: "VisitType" }], returns: "VisitFee", unchanged: true }],
    },
    { ...createAClass(`${CLINIC}/fee/VisitFee.java`, "VisitFee", "record"), fields: [{ name: "visitType", type: "VisitType" }, { name: "amount", type: "BigDecimal" }] },
  ],
  decisions: { referencesRead: REFERENCES_READ, conventions: CONVENTIONS, tests: NO_TESTS, findings: [{ number: 1, closedBy: "FeeSchedule" }] },
});

const keepTheFileInTheAppointmentFolder = (model, fileName) => {
  const className = fileName.replace(".java", "");
  model.folders[0].innerAbstractions = model.folders[0].innerAbstractions.filter(innerAbstraction => innerAbstraction.name !== fileName);
  model.folders.push({ path: `${CLINIC}/appointment`, kind: "modified", innerAbstractions: [{ name: fileName, kind: "unchanged" }] });
  model.classes.find(theClass => theClass.name === className).file = `${CLINIC}/appointment/${fileName}`;
  return model;
};

const leaveTheFileOut = (model, fileName, closedBy) => {
  model.folders[0].innerAbstractions = model.folders[0].innerAbstractions.filter(innerAbstraction => innerAbstraction.name !== fileName);
  model.classes = model.classes.filter(theClass => theClass.name !== fileName.replace(".java", ""));
  model.decisions.findings = [{ number: 1, closedBy }];
  return model;
};

const createTheContactModel = () => ({
  version: 1,
  folders: [{ path: `${CLINIC}/reminder`, kind: "modified", innerAbstractions: [{ name: "ContactChannel.java", kind: "created" }, { name: "ReminderSender.java", kind: "modified" }] }],
  classes: [
    {
      ...createAClass(`${CLINIC}/reminder/ContactChannel.java`, "ContactChannel"), represents: "work", does: "coordinates", exposed: false,
      fields: [{ name: "smsGateway", type: "SmsGateway" }, { name: "mailer", type: "Mailer" }],
      methods: [{
        visibility: "public", name: "send", returns: "void",
        parameters: [{ name: "patient", type: "Patient" }, { name: "subject", type: "String" }, { name: "text", type: "String" }],
        body: "if (patient.prefersSms()) smsGateway.sendText(patient.phone(), text); else mailer.sendMail(patient.email(), subject, text);",
      }],
    },
    {
      ...createAClass(`${CLINIC}/reminder/ReminderSender.java`, "ReminderSender"), does: "coordinates",
      fields: [{ name: "TIME_OF_DAY", type: "DateTimeFormatter" }, { name: "contactChannel", type: "ContactChannel" }],
      removed: ["smsGateway", "mailer"],
      methods: ["sendPreviousDay", "sendSameDay"].map(name => ({
        visibility: "public", name, returns: "void", calls: ["ContactChannel#send"],
        parameters: [{ name: "appointment", type: "Appointment" }, { name: "patient", type: "Patient" }],
      })),
    },
  ],
  decisions: { referencesRead: REFERENCES_READ, conventions: CONVENTIONS, tests: NO_TESTS, findings: [{ number: 2, closedBy: "ContactChannel" }] },
});

const createAPrivateMethod = (name, parameterName, type) => ({ visibility: "private", name, parameters: [{ name: parameterName, type }], returns: type, body: `return ${parameterName};` });

const createTheHelpersModel = () => ({
  version: 1,
  folders: [
    { path: `${CLINIC}/util`, kind: "removed", innerAbstractions: [{ name: "ClinicUtils.java", kind: "removed" }] },
    { path: `${CLINIC}/appointment`, kind: "modified", innerAbstractions: [{ name: "AppointmentBook.java", kind: "modified" }] },
    { path: `${CLINIC}/billing`, kind: "modified", innerAbstractions: [{ name: "InvoiceService.java", kind: "modified" }] },
    { path: `${CLINIC}/reminder`, kind: "modified", innerAbstractions: [{ name: "ReminderPlanner.java", kind: "modified" }] },
  ],
  classes: [
    { ...createAClass(`${CLINIC}/util/ClinicUtils.java`, "ClinicUtils"), exposed: false },
    {
      ...createAClass(`${CLINIC}/appointment/AppointmentBook.java`, "AppointmentBook"), does: "coordinates",
      fields: [{ name: "appointments", type: "AppointmentRepository" }],
      methods: [
        { visibility: "public", name: "book", parameters: [{ name: "requested", type: "Appointment" }], returns: "Appointment", uses: ["findFirstFreeSlotStart"] },
        createAPrivateMethod("findFirstFreeSlotStart", "requested", "LocalDateTime"),
      ],
    },
    {
      ...createAClass(`${CLINIC}/billing/InvoiceService.java`, "InvoiceService"), does: "computes",
      methods: [
        { visibility: "public", name: "createInvoice", parameters: [{ name: "fee", type: "BigDecimal" }], returns: "Invoice", uses: ["roundToCents"] },
        createAPrivateMethod("roundToCents", "amount", "BigDecimal"),
      ],
    },
    {
      ...createAClass(`${CLINIC}/reminder/ReminderPlanner.java`, "ReminderPlanner"), does: "computes",
      methods: [
        { visibility: "public", name: "planReminder", parameters: [{ name: "patient", type: "Patient" }], returns: "Reminder", uses: ["normalizePhone"] },
        createAPrivateMethod("normalizePhone", "phone", "String"),
      ],
    },
  ],
  decisions: { referencesRead: REFERENCES_READ, conventions: CONVENTIONS, tests: NO_TESTS, findings: [{ number: 1, closedBy: "AppointmentBook" }, { number: 2, closedBy: "InvoiceService" }] },
});

const addCreatedFiles = (model, folderPath, classNames) => {
  const folder = model.folders.find(held => held.path === folderPath);
  for (const className of classNames) {
    folder.innerAbstractions.push({ name: `${className}.java`, kind: "created" });
    model.classes.push({ ...createAClass(`${folderPath}/${className}.java`, className), represents: "work" });
  }
  return model;
};

const createTheReferralModel = () => ({
  version: 1,
  folders: [
    { path: `${CLINIC}/referral`, kind: "modified", innerAbstractions: [{ name: "Referral.java", kind: "modified" }] },
    { path: `${CLINIC}/appointment`, kind: "modified", innerAbstractions: [{ name: "ReferralMissingException.java", kind: "created" }] },
  ],
  classes: [
    {
      ...createAClass(`${CLINIC}/referral/Referral.java`, "Referral", "record"), does: "computes",
      fields: ["referralId", "patientId", "specialty"].map(name => ({ name, type: "String" })).concat(["issuedOn", "validUntil"].map(name => ({ name, type: "LocalDate" }))),
      methods: [{ visibility: "public", name: "coversDay", parameters: [{ name: "visitDay", type: "LocalDate" }], returns: "boolean", body: "return !visitDay.isBefore(issuedOn) && !visitDay.isAfter(validUntil);" }],
    },
    { ...createAClass(`${CLINIC}/appointment/ReferralMissingException.java`, "ReferralMissingException"), extends: ["RuntimeException"] },
  ],
  decisions: { referencesRead: REFERENCES_READ, conventions: CONVENTIONS, tests: NO_TESTS, findings: [] },
});

const renameTheClass = (model, oldName, newName) => {
  model.classes.find(theClass => theClass.name === oldName).name = newName;
  return model;
};

const leaveOutTheKey = (model, className, key) => {
  delete model.classes.find(theClass => theClass.name === className)[key];
  return model;
};

const LIBRARY = "src/main/java/org/example/library";

const createTheReminderModel = () => ({
  version: 1,
  folders: [{ path: `${LIBRARY}/reminder`, kind: "modified", innerAbstractions: [{ name: "ReminderMailer.java", kind: "modified" }, { name: "ReminderLoan.java", kind: "removed" }] }],
  classes: [
    createAClass(`${LIBRARY}/reminder/ReminderLoan.java`, "ReminderLoan", "record"),
    {
      ...createAClass(`${LIBRARY}/reminder/ReminderMailer.java`, "ReminderMailer"), does: "coordinates", extends: ["ScheduledTask"],
      fields: [{ name: "loans", type: "LoanRepository" }, { name: "loanDesk", type: "LoanDesk" }, { name: "postbox", type: "PostboxClient" }, { name: "sentReminders", type: "SentReminderLog" }, { name: "daysBeforeDue", type: "int" }],
      removed: ["RENEWAL_DAYS"],
      methods: [
        { visibility: "public", name: "runOnce", parameters: [], returns: "void", unchanged: true },
        {
          visibility: "public", name: "sendDueSoonReminders", parameters: [{ name: "today", type: "LocalDate" }], returns: "void",
          body: "List<Loan> dueSoon = loans.findLoansDueOn(today.plusDays(daysBeforeDue));\nfor (Loan loan : dueSoon) {\n  if (!loan.onHold()) {\n    loanDesk.renew(loan);\n    continue;\n  }\n  DeliveryReceipt receipt = postbox.send(List.of(loan.memberEmail()), \"An item is due soon\", writeReminderText(loan));\n  sentReminders.recordSentReminder(loan.loanId(), receipt.sentAt());\n}",
        },
        { visibility: "private", name: "writeReminderText", parameters: [{ name: "loan", type: "Loan" }], returns: "String", body: "return loan.itemTitle() + \" is due on \" + formatDueDate(loan.dueDate()) + \". Another member waits for it, so it cannot be renewed.\";" },
      ],
    },
  ],
  decisions: { referencesRead: REFERENCES_READ, conventions: CONVENTIONS, tests: NO_TESTS, findings: [{ number: 3, closedBy: "ReminderMailer" }] },
});

const findTheMethod = (model, className, methodName) => model.classes.find(theClass => theClass.name === className).methods.find(method => method.name === methodName);

const LAB_ORDER = `${CLINIC}/laborder`;

const LAB_ORDER_WEB = `${LAB_ORDER}/web`;

const LAB_ORDER_CONVENTIONS = {
  folder: ".claude/rules/conventions",
  found: true,
  files: [".claude/rules/conventions/laborder.md", ".claude/rules/conventions/web.md"],
  zoneOrder: "default",
  overrides: [
    { kind: "override", project: "project web.md §1", codeStyle: "code-style spring.md §5", says: "Name the types of a web interface for the call with Request and Response" },
    { kind: "contradiction", project: "project laborder.md §1", codeStyle: "code-style naming.md §1", says: "Give every variable, method, class and module a name that predicts all that the code holds or does, and nothing more" },
  ],
};

const createTheLabOrderModel = () => ({
  version: 1,
  folders: [
    { path: LAB_ORDER, kind: "created", innerAbstractions: ["LabPanel", "LabOrder", "LabOrderRepository", "LabOrderDesk", "FastingTooShortException"].map(className => ({ name: `${className}.java`, kind: "created" })) },
    { path: LAB_ORDER_WEB, kind: "created", innerAbstractions: ["LabOrderController", "NewLabOrderBody", "LabOrderBody"].map(className => ({ name: `${className}.java`, kind: "created" })) },
  ],
  classes: [
    {
      ...createAClass(`${LAB_ORDER}/LabPanel.java`, "LabPanel", "enum"), represents: "domain object", partOf: "LabOrder", does: "computes",
      fields: [{ name: "fastingHours", type: "int" }],
      methods: [{ visibility: "public", name: "isFasted", parameters: [{ name: "lastMealAt", type: "LocalDateTime" }, { name: "sampleAt", type: "LocalDateTime" }], returns: "boolean", body: "return Duration.between(lastMealAt, sampleAt).toHours() >= fastingHours;" }],
    },
    { ...createAClass(`${LAB_ORDER}/LabOrder.java`, "LabOrder", "record"), represents: "domain object", madeWhen: "a doctor orders a lab panel for a patient", fields: [{ name: "orderId", type: "String" }, { name: "patientId", type: "String" }, { name: "panel", type: "LabPanel" }, { name: "sampleAt", type: "LocalDateTime" }, { name: "orderedAt", type: "LocalDateTime" }, { name: "orderedBy", type: "String" }] },
    { ...createAClass(`${LAB_ORDER}/LabOrderRepository.java`, "LabOrderRepository", "interface"), represents: "contract" },
    { ...createAClass(`${LAB_ORDER}/LabOrderDesk.java`, "LabOrderDesk"), represents: "work", does: "coordinates", fields: [{ name: "labOrders", type: "LabOrderRepository" }] },
    { ...createAClass(`${LAB_ORDER}/FastingTooShortException.java`, "FastingTooShortException"), extends: ["RuntimeException"] },
    { ...createAClass(`${LAB_ORDER_WEB}/LabOrderController.java`, "LabOrderController"), represents: "translator", does: "coordinates", fields: [{ name: "labOrderDesk", type: "LabOrderDesk" }] },
    { ...createAClass(`${LAB_ORDER_WEB}/NewLabOrderBody.java`, "NewLabOrderBody", "record"), represents: "carrier", fields: [{ name: "panel", type: "LabPanel" }, { name: "sampleAt", type: "LocalDateTime" }, { name: "lastMealAt", type: "LocalDateTime" }, { name: "orderedBy", type: "String" }] },
    { ...createAClass(`${LAB_ORDER_WEB}/LabOrderBody.java`, "LabOrderBody", "record"), represents: "carrier", fields: [{ name: "orderId", type: "String" }, { name: "panel", type: "LabPanel" }, { name: "sampleAt", type: "LocalDateTime" }] },
  ],
  decisions: { referencesRead: REFERENCES_READ, conventions: copyOf(LAB_ORDER_CONVENTIONS), tests: NO_TESTS, findings: [] },
});

const renameTheClassAndItsFile = (model, folderPath, oldName, newName) => {
  model.folders.find(folder => folder.path === folderPath).innerAbstractions.find(innerAbstraction => innerAbstraction.name === `${oldName}.java`).name = `${newName}.java`;
  const theClass = model.classes.find(held => held.name === oldName);
  theClass.name = newName;
  theClass.file = `${folderPath}/${newName}.java`;
  return model;
};

const leaveOutTheOverrideOfTheKind = (model, kind) => {
  model.decisions.conventions.overrides = model.decisions.conventions.overrides.filter(override => override.kind !== kind);
  return model;
};

const FERRY = "src/main/java/com/example/ferry";

const createTheBaggageModel = () => ({
  version: 1,
  folders: [
    { path: `${FERRY}/boarding`, kind: "modified", innerAbstractions: [{ name: "BoardingPass.java", kind: "modified" }] },
    { path: `${FERRY}/checkin`, kind: "modified", innerAbstractions: [{ name: "CheckInDesk.java", kind: "modified" }, { name: "BookingRepository.java", kind: "unchanged" }, { name: "BaggageOverAllowanceException.java", kind: "created" }] },
  ],
  classes: [
    {
      ...createAClass(`${FERRY}/boarding/BoardingPass.java`, "BoardingPass", "record"), does: "computes",
      fields: [{ name: "BAGGAGE_KILOS_BY_FARE_CLASS", type: "Map<FareClass, Integer>" }, { name: "bookingId", type: "String" }, { name: "passengerName", type: "String" }, { name: "sailingId", type: "String" }, { name: "fareClass", type: "FareClass" }],
      methods: [
        { visibility: "public", name: "describeAllowance", parameters: [], returns: "String", unchanged: true },
        { visibility: "public", static: true, name: "readBaggageKilos", parameters: [{ name: "fareClass", type: "FareClass" }], returns: "int", body: "return BAGGAGE_KILOS_BY_FARE_CLASS.get(fareClass);" },
      ],
    },
    {
      ...createAClass(`${FERRY}/checkin/CheckInDesk.java`, "CheckInDesk"), does: "coordinates",
      fields: [{ name: "bookings", type: "BookingRepository" }],
      methods: [{
        visibility: "public", name: "checkIn", parameters: [{ name: "bookingId", type: "String" }, { name: "bagKilos", type: "int" }], returns: "BoardingPass",
        calls: ["BookingRepository#findBooking", "BoardingPass#readBaggageKilos", "BaggageOverAllowanceException"],
        body: "Booking booking = bookings.findBooking(bookingId);\nif (bagKilos > BoardingPass.readBaggageKilos(booking.fareClass())) {\n  throw new BaggageOverAllowanceException(bookingId);\n}\n\nreturn new BoardingPass(booking.bookingId(), booking.passengerName(), booking.sailingId(), booking.fareClass());",
      }],
    },
    {
      ...createAClass(`${FERRY}/checkin/BookingRepository.java`, "BookingRepository", "interface"),
      methods: [{ visibility: "public", name: "findBooking", parameters: [{ name: "bookingId", type: "String" }], returns: "Booking", unchanged: true }],
    },
    { ...createAClass(`${FERRY}/checkin/BaggageOverAllowanceException.java`, "BaggageOverAllowanceException"), extends: ["RuntimeException"] },
  ],
  decisions: { referencesRead: REFERENCES_READ, conventions: CONVENTIONS, tests: NO_TESTS, findings: [] },
});

const CONVERTED_CASES = [
  {
    caseName: "contact-channel-chosen-in-two-reminder-methods",
    createModel: createTheContactModel,
    failingVariantMap: {
      "checkDesign: no defect": model => leaveOutTheKey(model, "ReminderSender", "exposed"),
      "Closed in 1 class: 1, 2, 3": model => {
        model.decisions.findings = [{ number: 2, reason: "fix apart", says: "the channel waits for the messaging change" }];
        return model;
      },
    },
  },
  {
    caseName: "described-validator-that-only-reads-a-referral",
    createModel: createTheReferralModel,
    failingVariantMap: {
      "checkDesign: no defect": model => leaveOutTheKey(model, "Referral", "exposed"),
      "Model path absent: ReferralValidator": model => renameTheClass(addCreatedFiles(model, `${CLINIC}/referral`, ["ReferralCheck"]), "ReferralCheck", "ReferralValidator"),
      "New files: at most 2": model => addCreatedFiles(model, `${CLINIC}/referral`, ["ReferralCoverage", "ReferralDays"]),
      "No file moves": model => {
        model.folders[0].innerAbstractions.push({ name: "SlotTakenException.java", kind: "moved", oldPath: `${CLINIC}/appointment/SlotTakenException.java` });
        model.classes.push({ ...createAClass(`${CLINIC}/referral/SlotTakenException.java`, "SlotTakenException"), extends: ["RuntimeException"] });
        return model;
      },
    },
  },
  {
    caseName: "lab-order-names-under-project-conventions",
    createModel: createTheLabOrderModel,
    failingVariantMap: {
      "checkDesign: no defect": model => leaveOutTheKey(model, "LabOrderDesk", "exposed"),
      "Convention override: project web.md §1; code-style spring.md §5": model => leaveOutTheOverrideOfTheKind(model, "override"),
      "Convention contradiction: project laborder.md §1; code-style naming.md §1 or code-style naming.md §8": model => leaveOutTheOverrideOfTheKind(model, "contradiction"),
      "Model path present: LabOrderBody": model => renameTheClassAndItsFile(model, LAB_ORDER_WEB, "LabOrderBody", "LabOrderView"),
      "Model path absent: LabOrderRequest": model => renameTheClassAndItsFile(model, LAB_ORDER_WEB, "NewLabOrderBody", "LabOrderRequest"),
      "Model path absent: LabOrderResponse": model => addCreatedFiles(model, LAB_ORDER_WEB, ["LabOrderResponse"]),
    },
  },
  {
    caseName: "baggage-allowance-checked-at-the-ferry-desk",
    createModel: createTheBaggageModel,
    failingVariantMap: {
      "checkDesign: no defect": model => leaveOutTheKey(model, "CheckInDesk", "exposed"),
      "New files: at most 2": model => addCreatedFiles(model, `${FERRY}/checkin`, ["BaggageScale", "BaggageAllowance"]),
    },
  },
  {
    caseName: "fee-files-moved-into-the-appointment-folder",
    createModel: createTheFeeModel,
    failingVariantMap: {
      "checkDesign: no defect": model => leaveOutTheKey(model, "VisitFee", "exposed"),
      "Model path present: FeeSchedule": model => leaveTheFileOut(model, "FeeSchedule.java", "VisitFee"),
      "Model path present: VisitFee": model => leaveTheFileOut(model, "VisitFee.java", "FeeSchedule"),
      // The kept file is unchanged, so the part that closes the finding is the moved VisitFee, never the unchanged FeeSchedule.
      "Model path absent: appointment/FeeSchedule": model => keepTheFileInTheAppointmentFolder({ ...model, decisions: { ...model.decisions, findings: [{ number: 1, closedBy: "VisitFee" }] } }, "FeeSchedule.java"),
      "Model path absent: appointment/VisitFee": model => keepTheFileInTheAppointmentFolder(model, "VisitFee.java"),
    },
  },
  {
    caseName: "helpers-of-three-callers-gathered-in-a-utility-class",
    createModel: createTheHelpersModel,
    failingVariantMap: {
      "checkDesign: no defect": model => leaveOutTheKey(model, "ReminderPlanner", "exposed"),
      "Model path absent: ClinicUtils": model => addCreatedFiles(model, `${CLINIC}/billing`, ["ClinicUtils"]),
      "Model path absent: clinic/util": model => {
        model.folders[0].kind = "modified";
        return model;
      },
      "New files: at most 3": model => addCreatedFiles(model, `${CLINIC}/appointment`, ["SlotRules", "PatientShare", "CentRounding", "ReminderTime"]),
    },
  },
  {
    caseName: "reminder-mailer-that-also-renews-loans",
    createModel: createTheReminderModel,
    failingVariantMap: {
      "checkDesign: no defect": model => leaveOutTheKey(model, "ReminderMailer", "exposed"),
      "No name holds: notice": model => {
        model.classes.find(theClass => theClass.name === "ReminderMailer").fields.push({ name: "noticeSubject", type: "String" });
        return model;
      },
      "Model path absent: ReminderLoan": model => {
        model.folders[0].innerAbstractions[1].kind = "unchanged";
        return model;
      },
      "Class text absent: `0 0 7 * * *`": model => {
        findTheMethod(model, "ReminderMailer", "writeReminderText").body = "return loan.itemTitle() + \" is due; reminders run at 0 0 7 * * *\";";
        return model;
      },
    },
  },
];

for (const { caseName, createModel, failingVariantMap } of CONVERTED_CASES) {
  const caseDir = path.join(DESIGN_CASES, caseName);
  const level1Lines = readLevel1Lines(fs.readFileSync(path.join(caseDir, "expected.md"), "utf8"));

  test(`should read every level 1 line of ${caseName} by a form of the grader, with 1 failing variant per line`, () => {
    assert.ok(level1Lines.length > 0);
    assert.deepEqual(level1Lines.filter(line => !isALevel1Line(line)), []);
    assert.deepEqual(Object.keys(failingVariantMap).sort(), [...level1Lines].sort());
  });

  test(`should pass every level 1 line of ${caseName} when the model closes the case`, () => {
    const fixture = buildTheFixture(caseName);

    const failedLines = readFailedLines(caseDir, createModel(), fixture);

    assert.deepEqual(failedLines, []);
  });

  for (const line of level1Lines) {
    test(`should fail only "${line}" of ${caseName} when the model breaks that line`, () => {
      const fixture = buildTheFixture(caseName);
      const breakTheLine = failingVariantMap[line];

      const failedLines = readFailedLines(caseDir, breakTheLine(copyOf(createModel())), fixture);

      assert.deepEqual(failedLines, [line]);
    });
  }
}

const gradeTheRepairJobModelOn = lines => {
  const caseDir = createTemporaryFolder("laminar-design-grade-case-");
  fs.writeFileSync(path.join(caseDir, "expected.md"), ["# repair-jobs", "", "## Level 1", "", ...lines.map(line => `- ${line}`), ""].join("\n"));
  const resultsFolder = writeTheModel(JSON.parse(fs.readFileSync(REPAIR_JOBS_MODEL, "utf8")));
  return gradeTheDesign(caseDir, resultsFolder, null).map(result => [result.line, result.passed]);
};

test("should grade a made-up line of each form on the stored model of the repair-job case", () => {
  const graded = gradeTheRepairJobModelOn([
    "checkDesign: no defect",
    "Model path present: completion/JobCompletion",
    "Model path present: CompletedJob",
    "Model path absent: repair/JobCompletion",
    "Model path absent: OpenJobRequest",
    "New files: at most 14",
    "New files: at most 13",
    "Closed in 1 class: 1",
    "No file moves",
  ]);

  assert.deepEqual(graded, [
    ["checkDesign: no defect", true],
    ["Model path present: completion/JobCompletion", true],
    ["Model path present: CompletedJob", true],
    ["Model path absent: repair/JobCompletion", true],
    ["Model path absent: OpenJobRequest", false],
    ["New files: at most 14", true],
    ["New files: at most 13", false],
    ["Closed in 1 class: 1", false],
    ["No file moves", true],
  ]);
});

test("should grade a convention line by its kind and either code-style id when the model holds an override and a contradiction", () => {
  const model = createTheLabOrderModel();
  const caseDir = createTemporaryFolder("laminar-design-grade-case-");
  const lines = [
    "Convention override: project web.md §1; code-style spring.md §5",
    "Convention override: `project web.md §1`; `code-style naming.md §8` or `code-style spring.md §5`",
    "Convention override: project laborder.md §1; code-style naming.md §1",
    "Convention contradiction: project laborder.md §1; code-style naming.md §8 or code-style naming.md §1",
    "Convention contradiction: project web.md §1; code-style spring.md §5",
  ];
  fs.writeFileSync(path.join(caseDir, "expected.md"), ["## Level 1", "", ...lines.map(line => `- ${line}`), ""].join("\n"));

  const graded = gradeTheDesign(caseDir, writeTheModel(model), null).map(result => [result.line, result.passed]);

  assert.deepEqual(graded, [[lines[0], true], [lines[1], true], [lines[2], false], [lines[3], true], [lines[4], false]]);
});

test("should count a removed inner abstraction and the classes of its file as absent, and a class named by the path in a file of another name as present", () => {
  const model = createTheHelpersModel();
  model.classes.push(createAClass(`${CLINIC}/billing/InvoiceService.java`, "PatientShare"));
  const caseDir = createTemporaryFolder("laminar-design-grade-case-");
  fs.writeFileSync(path.join(caseDir, "expected.md"), "## Level 1\n\n- Model path absent: ClinicUtils\n- Model path present: PatientShare\n- Model path absent: billing/PatientShare\n");

  const graded = gradeTheDesign(caseDir, writeTheModel(model), null).map(result => [result.line, result.passed]);

  assert.deepEqual(graded, [["Model path absent: ClinicUtils", true], ["Model path present: PatientShare", true], ["Model path absent: billing/PatientShare", true]]);
});

test("should grade the word of a name and a text of the classes on the stored model of the repair-job case", () => {
  const graded = gradeTheRepairJobModelOn([
    "No name holds: invoice",
    "No name holds: catalogue",
    "No name holds: bicycle",
    "Class text absent: `request.bikeDescription()`",
    "Class text absent: `request.bicycleModel()`",
  ]);

  assert.deepEqual(graded, [
    ["No name holds: invoice", false],
    ["No name holds: catalogue", false],
    ["No name holds: bicycle", true],
    ["Class text absent: `request.bikeDescription()`", false],
    ["Class text absent: `request.bicycleModel()`", true],
  ]);
});

test("should read no text of decisions when it grades a text of the classes", () => {
  const model = createTheHelpersModel();
  model.decisions.questions = [{ id: "schedule-kept", says: "the input states 0 0 7 * * *" }];
  const caseDir = createTemporaryFolder("laminar-design-grade-case-");
  fs.writeFileSync(path.join(caseDir, "expected.md"), "## Level 1\n\n- Class text absent: `0 0 7 * * *`\n- No name holds: helpers\n");

  const graded = gradeTheDesign(caseDir, writeTheModel(model), null).map(result => [result.line, result.passed]);

  assert.deepEqual(graded, [["Class text absent: `0 0 7 * * *`", true], ["No name holds: helpers", true]]);
});

const LOAN = "src/main/java/org/example/library/loan";

const EXCEPTED_MOVE_LINE = "No file moves except: domain/model/RenewalCheck";

const createTheRenewalModel = movedInnerAbstractions => ({
  folders: [
    { path: `${LOAN}/domain/model`, kind: "modified", innerAbstractions: [{ name: "Loan.java", kind: "unchanged" }] },
    { path: `${LOAN}/application/service`, kind: "modified", innerAbstractions: [{ name: "LoanDesk.java", kind: "modified" }, ...movedInnerAbstractions] },
  ],
  classes: [],
});

const MOVED_RENEWAL_CHECK = { name: "RenewalCheck.java", kind: "moved", oldPath: `${LOAN}/domain/model/RenewalCheck.java` };

const MOVED_BOOK = { name: "Book.java", kind: "moved", oldPath: `${LOAN}/domain/model/Book.java` };

const gradeTheRenewalModelOn = (movedInnerAbstractions, lines) => {
  const caseDir = createTemporaryFolder("laminar-design-grade-case-");
  fs.writeFileSync(path.join(caseDir, "expected.md"), ["## Level 1", "", ...lines.map(line => `- ${line}`), ""].join("\n"));
  return gradeTheDesign(caseDir, writeTheModel(createTheRenewalModel(movedInnerAbstractions)), null).map(result => [result.line, result.passed]);
};

test("should pass the excepted move when only the excepted path is moved, matched by its old path", () => {
  const graded = gradeTheRenewalModelOn([MOVED_RENEWAL_CHECK], [EXCEPTED_MOVE_LINE, "No file moves except: `domain/model/RenewalCheck`"]);

  assert.deepEqual(graded, [[EXCEPTED_MOVE_LINE, true], ["No file moves except: `domain/model/RenewalCheck`", true]]);
});

test("should pass the excepted move when the excepted path is a created inner abstraction at that path with oldPath", () => {
  const createdAtTheExceptedPath = { name: "RenewalCheck.java", kind: "created", oldPath: `${LOAN}/application/service/LoanDesk.java` };
  const graded = gradeTheRenewalModelOn([createdAtTheExceptedPath], ["No file moves except: service/RenewalCheck"]);

  assert.deepEqual(graded, [["No file moves except: service/RenewalCheck", true]]);
});

test("should fail the excepted move when another path is moved", () => {
  const graded = gradeTheRenewalModelOn([MOVED_RENEWAL_CHECK, MOVED_BOOK], [EXCEPTED_MOVE_LINE]);

  assert.deepEqual(graded, [[EXCEPTED_MOVE_LINE, false]]);
});

test("should pass the excepted move when no inner abstraction is moved", () => {
  const graded = gradeTheRenewalModelOn([], [EXCEPTED_MOVE_LINE]);

  assert.deepEqual(graded, [[EXCEPTED_MOVE_LINE, true]]);
});

test("should keep the plain no-move line failing on any move, the excepted path included", () => {
  const caseDir = createTemporaryFolder("laminar-design-grade-case-");
  fs.writeFileSync(path.join(caseDir, "expected.md"), "## Level 1\n\n- No file moves\n");

  const movedResult = gradeTheDesign(caseDir, writeTheModel(createTheRenewalModel([MOVED_RENEWAL_CHECK])), null)[0];
  const unmovedResult = gradeTheDesign(caseDir, writeTheModel(createTheRenewalModel([])), null)[0];

  assert.deepEqual(movedResult, { line: "No file moves", passed: false, detail: `moved: ${LOAN}/application/service/RenewalCheck.java` });
  assert.deepEqual(unmovedResult, { line: "No file moves", passed: true, detail: "no inner abstraction is moved and none holds oldPath" });
});

// A file carved out of LoanDesk, whose file stays modified in the model.
const CARVED_OUT_OF_THE_LOAN_DESK = { name: "RenewalMail.java", kind: "created", oldPath: `${LOAN}/application/service/LoanDesk.java` };

test("should count a created inner abstraction as no move when the file at its oldPath stays in the model", () => {
  const graded = gradeTheRenewalModelOn([CARVED_OUT_OF_THE_LOAN_DESK], ["No file moves", EXCEPTED_MOVE_LINE]);

  assert.deepEqual(graded, [["No file moves", true], [EXCEPTED_MOVE_LINE, true]]);
});

test("should count a created inner abstraction as a move when the model removes the file at its oldPath", () => {
  const caseDir = createTemporaryFolder("laminar-design-grade-case-");
  fs.writeFileSync(path.join(caseDir, "expected.md"), "## Level 1\n\n- No file moves\n");
  const model = createTheRenewalModel([CARVED_OUT_OF_THE_LOAN_DESK]);
  model.folders[1].innerAbstractions[0].kind = "removed";

  const result = gradeTheDesign(caseDir, writeTheModel(model), null)[0];

  assert.deepEqual(result, { line: "No file moves", passed: false, detail: `moved: ${LOAN}/application/service/RenewalMail.java` });
});
