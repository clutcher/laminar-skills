import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findIoBodyTextDefects } = await import(path.join(scripts, "check/IoBodyTexts.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

const SHIPPING = "src/shop/shipping/out/courier";

const SEND_PARCEL_NOTICE = "sendParcelNotice";

const createTheSender = (body, extra = {}) => ({
  file: `${SHIPPING}/ParcelNoticeSender.java`,
  kindWord: "class",
  name: "ParcelNoticeSender",
  exposed: true,
  fields: [{ name: "courierClient", type: "CourierClient" }],
  methods: [{ visibility: "public", name: SEND_PARCEL_NOTICE, parameters: [{ name: "parcel", type: "Parcel" }], returns: "void", body, ...extra }],
});

const createTheModel = (sender, { innerAbstractionKind = "created", from = `ParcelNoticeSender#${SEND_PARCEL_NOTICE}`, scriptCases = [] } = {}) => createDesignModel({
  version: 1,
  folders: [{ path: SHIPPING, kind: "created", innerAbstractions: [{ name: "ParcelNoticeSender.java", kind: innerAbstractionKind }] }],
  classes: [sender],
  decisions: { owners: [], scriptCases, exits: [{ exit: "CourierClient#sendNotice", from, does: "sends the parcel notice", failure: { failed: "CourierUnavailable", handledAt: "framework" } }] },
});

const findTheStatements = body => findIoBodyTextDefects(createTheModel(createTheSender(body))).map(defect => defect.sentence.split(" a failure line: ")[1].split("; name a private part")[0]);

test("should report a recheck case when an I/O body builds a text and formats a value beside its I/O line", () => {
  // given
  const body = "String dueDateText = parcel.dueDate().format(DateTimeFormatter.ISO_LOCAL_DATE);\nString noticeText = parcel.title() + \" arrives on \" + dueDateText + \".\";\ncourierClient.sendNotice(parcel.address(), noticeText);";

  // when
  const defects = findIoBodyTextDefects(createTheModel(createTheSender(body)));

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`), ["io-body-builds-a-text true classes[0].methods[0]"]);
  assert.equal(defects[0].sentence, "ParcelNoticeSender#sendParcelNotice is an I/O body, which holds only its I/O line and its failure line (design-model.md, section 1), and it builds a text or formats a value outside a log line and a failure line: String dueDateText = parcel.dueDate().format(DateTimeFormatter.ISO_LOCAL_DATE) | String noticeText = parcel.title() + \" arrives on \" + dueDateText + \".\"; name a private part for that work, such as a method named for the text it returns, or move the work to the caller");
});

test("should read the text forms of each stack", () => {
  // when
  const statements = [
    "const noticeText = `${parcel.title} arrives`;",
    "notice_text = f\"{parcel.title} arrives\"",
    "val noticeText = \"${parcel.title} arrives\"",
    "notice_text = \"%s arrives\" % parcel.title",
    "StringBuilder noticeText = new StringBuilder();",
    "String noticeText = String.format(\"%s arrives\", parcel.title());",
    "const totalText = parcel.weightKilograms.toFixed(2);",
  ].map(statement => findTheStatements(statement));

  // then
  assert.deepEqual(statements.map(found => found.length), [1, 1, 1, 1, 1, 1, 1]);
});

test("should report no case on a body of only its I/O line, its failure line, a log line and the calls of private parts", () => {
  // given
  const body = "String noticeText = writeNoticeText(parcel);\ntry {\n    courierClient.sendNotice(parcel.address(), noticeText);\n} catch (CourierUnavailable unavailable) {\n    LOGGER.warn(\"parcel notice not sent for \" + parcel.id(), unavailable);\n    throw new ParcelNoticeFailedException(\"parcel notice not sent for \" + parcel.id(), unavailable);\n}";

  // when
  const defects = findIoBodyTextDefects(createTheModel(createTheSender(body)));

  // then
  assert.deepEqual(defects, []);
});

test("should read a log line and a failure line written over several lines as 1 statement each", () => {
  // given
  const body = "courierClient.sendNotice(parcel.address(), noticeText);\nlogger.info(\n    \"parcel notice sent for \" + parcel.id());\nthrow new ParcelNoticeFailedException(\n    \"parcel notice not sent for \" + parcel.id());";

  // when
  const defects = findIoBodyTextDefects(createTheModel(createTheSender(body)));

  // then
  assert.deepEqual(defects, []);
});

test("should read only the body of a changed method that an exit runs from", () => {
  // given
  const body = "courierClient.sendNotice(parcel.address(), parcel.title() + \" arrives\");";

  // when
  const notAnIoBody = findIoBodyTextDefects(createTheModel(createTheSender(body), { from: "ParcelDesk#shipParcel" }));
  const unchangedFile = findIoBodyTextDefects(createTheModel(createTheSender(body), { innerAbstractionKind: "unchanged" }));
  const unchangedMethod = findIoBodyTextDefects(createTheModel(createTheSender(body, { unchanged: true })));
  const changedIoBody = findIoBodyTextDefects(createTheModel(createTheSender(body)));

  // then
  assert.deepEqual(notAnIoBody, []);
  assert.deepEqual(unchangedFile, []);
  assert.deepEqual(unchangedMethod, []);
  assert.equal(changedIoBody.length, 1);
});

test("should print the recheck line in the design check and clear it by any reason under scriptCases", () => {
  // given
  const sender = createTheSender("courierClient.sendNotice(parcel.address(), parcel.title() + \" arrives\");");
  const sentence = findIoBodyTextDefects(createTheModel(sender))[0].sentence;
  const scriptCase = { code: "io-body-builds-a-text", name: `ParcelNoticeSender#${SEND_PARCEL_NOTICE}`, text: sentence, reason: "the notice text is the 1 argument the courier takes, and the caller holds no parcel title" };

  // when
  const unanswered = checkDesignModel(createTheModel(sender));
  const answered = checkDesignModel(createTheModel(sender, { scriptCases: [scriptCase] }));

  // then
  const lineOf = result => result.defects.find(defect => defect.code === "io-body-builds-a-text");
  assert.equal(lineOf(unanswered).foundWrong, false);
  assert.equal(lineOf(answered).foundWrong, true);
});
