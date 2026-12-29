import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findLoosePieceDefects } = await import(path.join(scripts, "check/LoosePieces.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

const API = "src/kennel/booking/app/api";

const PIECE_CODE = "piece-loose-beside-its-type";

const createTheStay = (folder = API) => ({
  file: `${folder}/BookedStay.java`,
  kindWord: "record",
  name: "BookedStay",
  zone: "api",
  represents: "carrier",
  fields: [{ name: "stayId", type: "String" }, { name: "kennelStatus", type: "KennelStatus" }],
  methods: [],
});

const createTheStatus = ({ folder = API, name = "KennelStatus", file = `${folder}/KennelStatus.java` } = {}) => ({
  file,
  kindWord: "enum",
  name,
  zone: "api",
  represents: "carrier",
  fields: [{ name: "READY" }, { name: "FULL" }],
  methods: [],
});

const API_FOR_STAY_BOOKING = {
  file: `${API}/ApiForStayBooking.java`,
  kindWord: "interface",
  name: "ApiForStayBooking",
  zone: "api",
  represents: "contract",
  methods: [{ visibility: "public", name: "bookStay", parameters: [{ name: "dogId", type: "String" }], returns: "BookedStay" }],
};

const DOG_NOT_FOUND = { file: `${API}/DogNotFoundException.java`, kindWord: "class", name: "DogNotFoundException", zone: "api", extends: ["RuntimeException"], methods: [] };

const createTheFolders = (classes, kindOfFileMap) => {
  const innerAbstractionsOfFolderMap = new Map();
  for (const theClass of classes) {
    const folder = path.posix.dirname(theClass.file);
    const name = path.posix.basename(theClass.file);
    const innerAbstractions = innerAbstractionsOfFolderMap.get(folder) || [];
    if (!innerAbstractions.some(innerAbstraction => innerAbstraction.name === name)) innerAbstractions.push({ name, kind: kindOfFileMap[name] || "created" });
    innerAbstractionsOfFolderMap.set(folder, innerAbstractions);
  }
  return [...innerAbstractionsOfFolderMap].map(([folderPath, innerAbstractions]) => ({ path: folderPath, kind: "modified", innerAbstractions }));
};

const createTheModel = (classes, { kindOfFileMap = {}, scriptCases = [] } = {}) => createDesignModel({
  version: 1,
  folders: createTheFolders(classes, kindOfFileMap),
  classes,
  decisions: { scriptCases },
});

const describeTheDefects = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`);

test("should report a defect when a created piece of 1 type stands loose beside it in a folder of other parts", () => {
  // given
  const model = createTheModel([createTheStay(), createTheStatus(), API_FOR_STAY_BOOKING, DOG_NOT_FOUND]);

  // when
  const defects = findLoosePieceDefects(model);

  // then
  assert.deepEqual(describeTheDefects(defects), [`${PIECE_CODE} false classes[1]`]);
  assert.equal(defects[0].sentence, `KennelStatus holds a piece of the data of BookedStay, the only type of the model that holds it in a field, and it stands loose beside BookedStay in ${API}, which also holds ApiForStayBooking.java, DogNotFoundException.java; a type that holds a piece of the data of 1 other type goes with that type (code-style modules.md section 3): nest KennelStatus in BookedStay, or put BookedStay and KennelStatus into a subfolder named for BookedStay; in an api or spi folder every interface stays at the root and never gets a subfolder of its own, and the request, result and failure types of the interfaces stand in the 1 place that the project conventions choose among the 4 places of code-style modules.md section 3, where KennelStatus stands nested in BookedStay or in a subfolder named for BookedStay`);
});

test("should ask for the split by kind first when the folder of the type also holds a class of work", () => {
  // given
  const stays = "src/kennel/booking/domain/stays";
  const stay = { ...createTheStay(stays), zone: "domain", represents: "domain object" };
  const status = { ...createTheStatus({ folder: stays }), zone: "domain", represents: "domain object" };
  const stayBooking = { file: `${stays}/StayBooking.java`, kindWord: "class", name: "StayBooking", zone: "domain", represents: "work", fields: [], methods: [] };

  // when
  const defects = findLoosePieceDefects(createTheModel([stay, status, stayBooking]));

  // then
  assert.deepEqual(describeTheDefects(defects), [`${PIECE_CODE} false classes[1]`]);
  assert.equal(defects[0].sentence, `KennelStatus holds a piece of the data of BookedStay, the only type of the model that holds it in a field, and it stands loose beside BookedStay in ${stays}, which also holds StayBooking.java; a type that holds a piece of the data of 1 other type goes with that type (code-style modules.md section 3): ${stays} also holds the classes of work StayBooking, so split ${stays} by kind first, with its data types in a subfolder named for what they are, such as model, and its classes of work in another, such as services, and then put KennelStatus with BookedStay inside the folder of its kind`);
});

test("should report no case when the piece is nested in the type that holds it", () => {
  // given
  const stay = { ...createTheStay(), fields: [{ name: "kennelStatus", type: "BookedStay.KennelStatus" }] };
  const nestedStatus = createTheStatus({ name: "BookedStay.KennelStatus", file: stay.file });

  // when
  const defects = findLoosePieceDefects(createTheModel([stay, nestedStatus, API_FOR_STAY_BOOKING, DOG_NOT_FOUND]));

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the piece stands with its type in a subfolder named for that type", () => {
  // given
  const subfolder = `${API}/booked-stay`;
  const classes = [createTheStay(subfolder), createTheStatus({ folder: subfolder }), API_FOR_STAY_BOOKING, DOG_NOT_FOUND];

  // when
  const defects = findLoosePieceDefects(createTheModel(classes));

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when 2 types hold the piece in a field", () => {
  // given
  const cancelledStay = { ...createTheStay(), file: `${API}/CancelledStay.java`, name: "CancelledStay" };
  const classes = [createTheStay(), createTheStatus(), cancelledStay, API_FOR_STAY_BOOKING];

  // when
  const defects = findLoosePieceDefects(createTheModel(classes));

  // then
  assert.deepEqual(defects, []);
});

test("should count no method signature as a type that holds the piece", () => {
  // given
  const kennelChecker = { file: `${API}/ApiForKennelCheck.java`, kindWord: "interface", name: "ApiForKennelCheck", zone: "api", represents: "contract", methods: [{ visibility: "public", name: "checkKennel", parameters: [], returns: "KennelStatus" }] };

  // when
  const defects = findLoosePieceDefects(createTheModel([createTheStay(), createTheStatus(), kennelChecker]));

  // then
  assert.deepEqual(describeTheDefects(defects), [`${PIECE_CODE} false classes[1]`]);
});

test("should report no case when the folder holds only the type and its piece", () => {
  // when
  const defects = findLoosePieceDefects(createTheModel([createTheStay(), createTheStatus()]));

  // then
  assert.deepEqual(defects, []);
});

test("should count a file of the current tree as another part of the folder", () => {
  // given
  const currentTree = { listFilesUnder: folder => (folder === API ? [`${API}/ApiForStaySearch.java`] : []) };

  // when
  const defects = findLoosePieceDefects(createTheModel([createTheStay(), createTheStatus()]), currentTree);

  // then
  assert.match(defects[0].sentence, /which also holds ApiForStaySearch\.java;/);
});

test("should report no case when the folder is named for the piece itself", () => {
  // given
  const statusFolder = "src/kennel/booking/app/domain/kennel-status";
  const classes = [createTheStay(statusFolder), createTheStatus({ folder: statusFolder }), { ...DOG_NOT_FOUND, file: `${statusFolder}/DogNotFoundException.java` }];

  // when
  const defects = findLoosePieceDefects(createTheModel(classes));

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case for a moved piece and clear it only by a reason that names another type and its field", () => {
  // given
  const classes = [createTheStay(), createTheStatus(), API_FOR_STAY_BOOKING, DOG_NOT_FOUND];
  const kindOfFileMap = { "KennelStatus.java": "moved" };
  const defect = findLoosePieceDefects(createTheModel(classes, { kindOfFileMap }))[0];
  const answerOf = reason => ({ code: PIECE_CODE, name: "KennelStatus", text: defect.sentence, reason });

  // when
  const unanswered = checkDesignModel(createTheModel(classes, { kindOfFileMap }));
  const answeredWithoutHolder = checkDesignModel(createTheModel(classes, { kindOfFileMap, scriptCases: [answerOf("it is shared with the kennel side")] }));
  const answeredWithHolder = checkDesignModel(createTheModel(classes, { kindOfFileMap, scriptCases: [answerOf("KennelBoard#kennelStatus holds it in the current tree")] }));

  // then
  const lineOf = result => result.defects.find(found => found.code === PIECE_CODE);
  assert.equal(defect.recheck, true);
  assert.equal(lineOf(unanswered).foundWrong, false);
  assert.equal(lineOf(answeredWithoutHolder).foundWrong, false);
  assert.equal(lineOf(answeredWithHolder).foundWrong, true);
});

test("should keep the defect of a created piece whatever reason scriptCases gives", () => {
  // given
  const classes = [createTheStay(), createTheStatus(), API_FOR_STAY_BOOKING, DOG_NOT_FOUND];
  const sentence = findLoosePieceDefects(createTheModel(classes))[0].sentence;
  const scriptCase = { code: PIECE_CODE, name: "KennelStatus", text: sentence, reason: "KennelBoard#kennelStatus holds it" };

  // when
  const result = checkDesignModel(createTheModel(classes, { scriptCases: [scriptCase] }));

  // then
  const line = result.defects.find(found => found.code === PIECE_CODE);
  assert.equal(line.recheck, false);
  assert.equal(line.foundWrong, false);
});
