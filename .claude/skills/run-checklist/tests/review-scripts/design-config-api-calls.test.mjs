import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findConfigApiCallDefects } = await import(path.join(scripts, "check/ConfigApiCalls.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

const SHOP = "src/main/java/org/example/shop";

const createAClass = (folder, name, zone, extra = {}) => ({ file: `${SHOP}/${folder}/${name}.java`, kindWord: "class", name, zone, exposed: true, fields: [], methods: [], ...extra });

const createTheModel = (classes, scriptCases = []) => {
  const folders = [...new Set(classes.map(theClass => path.dirname(theClass.file)))].map(folder => ({
    path: folder, kind: "created", innerAbstractions: classes.filter(theClass => path.dirname(theClass.file) === folder).map(theClass => ({ name: path.basename(theClass.file), kind: "created" })),
  }));
  return createDesignModel({ version: 1, folders, classes, decisions: { owners: [], scriptCases } });
};

const API_FOR_ABANDONED_CARTS = createAClass("app/api", "ApiForAbandonedCarts", "api", { kindWord: "interface", methods: [{ name: "scheduleReminders", parameters: [], returns: "void" }] });

const START_REMINDERS = { visibility: "public", name: "startReminders", parameters: [], returns: "void", calls: ["ApiForAbandonedCarts#scheduleReminders"] };

const createTheStarter = (folder, zone, methods) => createAClass(folder, "CartReminderStarter", zone, { fields: [{ name: "apiForAbandonedCarts", type: "ApiForAbandonedCarts" }], methods });

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck}`);

test("should report a recheck case when a method of the config zone returns nothing and calls the api", () => {
  // given
  const model = createTheModel([API_FOR_ABANDONED_CARTS, createTheStarter("config", "config", [START_REMINDERS])]);

  // when
  const defects = findConfigApiCallDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["config-class-calls-the-api true"]);
  assert.equal(defects[0].sentence, "CartReminderStarter#startReminders stands in config, returns nothing and calls ApiForAbandonedCarts#scheduleReminders; does the framework call it, at startup or at set times? Then it is an entry of the application, and an entry stands in the zone in (code-style modules.md section 11): move the class to in; where the framework does not call it, answer under scriptCases with who calls it");
});

test("should report no case when a bean method of the config zone returns its bean and calls the api", () => {
  // given
  const createReminder = { visibility: "public", name: "createReminderJob", parameters: [], returns: "ReminderJob", calls: ["ApiForAbandonedCarts#scheduleReminders"] };

  // when
  const defects = findConfigApiCallDefects(createTheModel([API_FOR_ABANDONED_CARTS, createTheStarter("config", "config", [createReminder])]));

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the class that calls the api stands in the zone in", () => {
  // when
  const defects = findConfigApiCallDefects(createTheModel([API_FOR_ABANDONED_CARTS, createTheStarter("in/startup", "in", [START_REMINDERS])]));

  // then
  assert.deepEqual(defects, []);
});

test("should read the config zone from a folder of the path where the class has no zone", () => {
  // given
  const starter = { ...createTheStarter("config", undefined, [START_REMINDERS]), zone: undefined };

  // when
  const defects = findConfigApiCallDefects(createTheModel([API_FOR_ABANDONED_CARTS, starter]));

  // then
  assert.deepEqual(listCodes(defects), ["config-class-calls-the-api true"]);
});

test("should close the recheck case by any answer under scriptCases", () => {
  // given
  const classes = [API_FOR_ABANDONED_CARTS, createTheStarter("config", "config", [START_REMINDERS])];
  const sentence = findConfigApiCallDefects(createTheModel(classes))[0].sentence;
  const scriptCase = { code: "config-class-calls-the-api", name: "CartReminderStarter#startReminders", text: sentence, reason: "only the wiring of the module calls it, once, to build the reminder job" };

  // when
  const result = checkDesignModel(createTheModel(classes, [scriptCase]));

  // then
  assert.equal(result.defects.find(defect => defect.code === "config-class-calls-the-api").foundWrong, true);
});

test("should report no case when the config method only calls the constructor of an api class", () => {
  // given
  const interceptor = createAClass("app/api", "AuditInterceptor", "api");
  const addInterceptors = { visibility: "public", name: "addInterceptors", parameters: [], returns: "void", calls: ["AuditInterceptor#AuditInterceptor"] };
  const orderService = { visibility: "public", name: "orderService", parameters: [], calls: ["AuditInterceptor"] };

  // when
  const defects = findConfigApiCallDefects(createTheModel([interceptor, createAClass("config", "WebConfiguration", "config", { methods: [addInterceptors, orderService] })]));

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the called class has no zone and stands in an api folder below out", () => {
  // given
  const carrierApi = { ...createAClass("out/carrier/api", "CarrierApi", undefined, { methods: [{ name: "ping", parameters: [], returns: "void" }] }), zone: undefined };
  const warmUp = { visibility: "public", name: "warmUp", parameters: [], returns: "void", calls: ["CarrierApi#ping"] };

  // when
  const defects = findConfigApiCallDefects(createTheModel([carrierApi, createAClass("config", "ClientConfiguration", "config", { methods: [warmUp] })]));

  // then
  assert.deepEqual(defects, []);
});
