import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findSimplestFormDefects, namesAMethodWithARule } = await import(path.join(scripts, "check/SimplestForm.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

const NURSERY = "src/main/java/org/example/nursery";

const createAClass = (folder, name, extra = {}) => ({ file: `${NURSERY}/${folder}/${name}.java`, kindWord: "class", name, exposed: true, fields: [], methods: [], ...extra });

const createTheModel = (classes, owners = [], scriptCases = []) => {
  const folders = [...new Set(classes.map(theClass => path.dirname(theClass.file)))].map(folder => ({
    path: folder, kind: "created", innerAbstractions: classes.filter(theClass => path.dirname(theClass.file) === folder).map(theClass => ({ name: path.basename(theClass.file), kind: "created" })),
  }));
  return createDesignModel({ version: 1, folders, classes, decisions: { owners, scriptCases } });
};

const SEEDLING_BATCHES_FIELD = { name: "seedlingBatches", type: "List<SeedlingBatch>" };

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck}`);

test("should report a recheck case when a created type only holds a list of the language", () => {
  // given
  const model = createTheModel([createAClass("stock", "SeedlingBatches", { fields: [SEEDLING_BATCHES_FIELD], methods: [{ visibility: "public", name: "listBatches", parameters: [], returns: "List<SeedlingBatch>", body: "return seedlingBatches;" }] })]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection true"]);
});

test("should report no case when the type that holds the list also holds a rule", () => {
  // given
  const countReady = { visibility: "public", name: "countReadyBatches", parameters: [{ name: "day", type: "LocalDate" }], returns: "int", body: "int ready = 0;\nfor (SeedlingBatch batch : seedlingBatches) if (batch.isReadyOn(day)) ready++;\nreturn ready;" };
  const model = createTheModel([createAClass("stock", "SeedlingBatches", { fields: [SEEDLING_BATCHES_FIELD], methods: [countReady] })]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the type that holds the list is an exception", () => {
  // given
  const model = createTheModel([createAClass("stock", "UnknownBatchCodes", { fields: [{ name: "batchCodes", type: "Set<String>" }], extends: ["RuntimeException"] })]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when a created interface outside api and spi has 1 implementation", () => {
  // given
  const model = createTheModel([createAClass("stock", "BatchPricing", { kindWord: "interface" }), createAClass("stock", "BatchPricingByAge", { implements: ["BatchPricing"] })]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["interface-with-one-implementation true"]);
  assert.match(defects[0].sentence, /^BatchPricing is a created interface that only BatchPricingByAge implements/);
});

test("should report no case when the interface with 1 implementation stands in spi", () => {
  // given
  const model = createTheModel([createAClass("stock/app/spi", "BatchStore", { kindWord: "interface" }), createAClass("stock/out/db", "BatchStoreUsingJdbc", { implements: ["BatchStore"] })]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when a depth that the user took names the interface", () => {
  // given
  const owners = [{ decision: "the price of a batch", owner: "BatchPricing", depth: { shape: "interface BatchPricing with 1 implementation per pricing", takenBy: "user", reason: "a second pricing is planned" } }];
  const model = createTheModel([createAClass("stock", "BatchPricing", { kindWord: "interface" }), createAClass("stock", "BatchPricingByAge", { implements: ["BatchPricing"] })], owners);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

const PLANT_OF_SPECIES_FIELD = { name: "plantOfSpeciesMap", type: "Map<String, Plant>" };

const GET_OR_THROW = { visibility: "public", name: "getPlant", parameters: [{ name: "species", type: "String" }], returns: "Plant",
  body: "Plant plant = plantOfSpeciesMap.get(species);\nif (plant == null) {\n  throw new UnknownSpeciesException(species);\n}\nreturn plant;" };

const CHECK_ON_A_VALUE = { visibility: "public", name: "getPlantToWater", parameters: [{ name: "species", type: "String" }], returns: "Plant",
  body: "Plant plant = plantOfSpeciesMap.get(species);\nif (plant.moisture() > MOISTURE_LIMIT) {\n  throw new PlantTooWetException(species);\n}\nreturn plant;" };

const SEARCH_BY_A_RULE = { visibility: "public", name: "findThirstyPlants", parameters: [], returns: "List<Plant>",
  body: "return plantOfSpeciesMap.values().stream().filter(Plant::isThirsty).toList();" };

const createThePlantCatalog = (name, methods, extra = {}) => createAClass("catalog", name, { fields: [PLANT_OF_SPECIES_FIELD], methods, ...extra });

const listCollectionLines = model => checkDesignModel(model).defects.filter(defect => defect.code === "type-holds-only-a-collection");

test("should report a recheck case that names the service as the other way when a type only gets a plant by key or throws", () => {
  // given
  const model = createTheModel([createThePlantCatalog("PlantCatalog", [GET_OR_THROW])]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection true"]);
  assert.match(defects[0].sentence, /hold the collection as a field of the service that uses it and make the lookup a method of that service/);
});

test("should report the same recheck case when the type that only gets a plant by key is renamed", () => {
  // given
  const model = createTheModel([createThePlantCatalog("PlantRegistry", [GET_OR_THROW], { oldName: "PlantCatalog" })]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection true"]);
  assert.match(defects[0].sentence, /^PlantRegistry is a created type/);
});

test("should keep the recheck case open when a script case only restates the field", () => {
  // given
  const sentence = findSimplestFormDefects(createTheModel([createThePlantCatalog("PlantCatalog", [GET_OR_THROW])]))[0].sentence;
  const scriptCases = [{ code: "type-holds-only-a-collection", name: "PlantCatalog", text: sentence, reason: "PlantCatalog owns which plant a species stands for, by PlantCatalog#getPlant" }];
  const model = createTheModel([createThePlantCatalog("PlantCatalog", [GET_OR_THROW])], [], scriptCases);

  // when
  const lines = listCollectionLines(model);

  // then
  assert.deepEqual(lines.map(line => line.foundWrong), [false]);
});

test("should take a script case as an answer only when its reason names a method of the type with a rule", () => {
  // given
  const theClass = createThePlantCatalog("PlantCatalog", [GET_OR_THROW, CHECK_ON_A_VALUE]);
  const model = createTheModel([theClass]);

  // when
  const namesTheRule = namesAMethodWithARule(model, theClass, "PlantCatalog#getPlantToWater refuses a plant that is too wet.");
  const namesTheRead = namesAMethodWithARule(model, theClass, "PlantCatalog#getPlant reads the plant of a species");

  // then
  assert.deepEqual([namesTheRule, namesTheRead], [true, false]);
});

test("should report a recheck case when a factory of the type runs a private check that fails the start", () => {
  // given
  const factory = { visibility: "public", name: "of", parameters: [{ name: "plants", type: "List<Plant>" }], returns: "PlantCatalog", uses: ["requireOnePlantPerSpecies"],
    body: "requireOnePlantPerSpecies(plants);\nreturn new PlantCatalog(plants.stream().collect(toMap(Plant::species, plant -> plant)));" };
  const startCheck = { visibility: "private", name: "requireOnePlantPerSpecies", parameters: [{ name: "plants", type: "List<Plant>" }], returns: "void",
    body: "for (Plant plant : plants) {\n  if (plants.stream().filter(other -> other.species().equals(plant.species())).count() > 1) throw new DuplicateSpeciesException(plant.species());\n}" };
  const model = createTheModel([createThePlantCatalog("PlantCatalog", [factory, startCheck, GET_OR_THROW])]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection true"]);
});

test("should report no case when the type that holds the plants is a case of a closed set", () => {
  // given
  const model = createTheModel([createAClass("catalog", "PlantGroup", { kindWord: "interface" }), createThePlantCatalog("GreenhousePlants", [GET_OR_THROW], { implements: ["PlantGroup"] })]);

  // when
  const defects = findSimplestFormDefects(model).filter(defect => defect.code === "type-holds-only-a-collection");

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when a method of the type checks a value of the plant it read", () => {
  // given
  const model = createTheModel([createThePlantCatalog("PlantCatalog", [CHECK_ON_A_VALUE])]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when a method of the type searches the plants by a rule", () => {
  // given
  const model = createTheModel([createThePlantCatalog("PlantCatalog", [SEARCH_BY_A_RULE])]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the type that only holds plants is a test double of the config zone", () => {
  // given
  const model = createTheModel([createThePlantCatalog("RecordingPlantStore", [GET_OR_THROW], { zone: "config" })]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

const SHELVES_FIELD = { name: "shelves", type: "List<Shelf>" };

const createTheShelfRegistry = (represents, methods) => createAClass("model", "ShelfRegistry", { represents, madeWhen: "the library opens a room", fields: [SHELVES_FIELD], methods });

const FIND_BY_NAME = { visibility: "public", name: "findShelf", parameters: [{ name: "name", type: "String" }], returns: "Shelf", body: "for (Shelf shelf : shelves) if (shelf.name().equals(name)) return shelf;\nthrow new UnknownShelfException(name);" };

const FIND_OWNER = { visibility: "public", name: "findShelfOfCode", parameters: [{ name: "code", type: "String" }], returns: "Optional<Shelf>", body: "return shelves.stream().filter(shelf -> code.startsWith(shelf.prefix())).max(Comparator.comparingInt(shelf -> shelf.prefix().length()));" };

test("should report a defect when a created type marked domain object only finds or picks among the elements of its list", () => {
  // given
  const model = createTheModel([createTheShelfRegistry("domain object", [FIND_BY_NAME, FIND_OWNER])]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection false"]);
  assert.match(defects[0].sentence, /mark the class work, or give the whole a value that no element holds$/);
});

test("should keep the recheck case closed by its rule when the same type is marked work", () => {
  // given
  const model = createTheModel([createTheShelfRegistry("work", [FIND_BY_NAME, FIND_OWNER])]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no defect when a domain object of 1 list computes a value that no element holds", () => {
  // given
  const total = { visibility: "public", name: "getTotal", parameters: [], returns: "BigDecimal", body: "return lines.stream().map(CartLine::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);" };
  const find = { visibility: "public", name: "findLine", parameters: [{ name: "productId", type: "String" }], returns: "Optional<CartLine>", body: "return lines.stream().filter(line -> line.productId().equals(productId)).findFirst();" };
  const model = createTheModel([createAClass("model", "Cart", { represents: "domain object", madeWhen: "a customer adds a first product", fields: [{ name: "lines", type: "List<CartLine>" }], methods: [find, total] })]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report a defect when a domain object of 1 list only answers yes or no about its elements", () => {
  // given
  const holds = { visibility: "public", name: "holdsShelfOfCode", parameters: [{ name: "code", type: "String" }], returns: "boolean", body: "return shelves.stream().anyMatch(shelf -> code.startsWith(shelf.prefix()));" };
  const model = createTheModel([createTheShelfRegistry("domain object", [holds])]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection false"]);
});

test("should report no defect when a domain object of 1 list changes it under a rule that reads its elements", () => {
  // given
  const addRental = { visibility: "public", name: "addRental", parameters: [{ name: "rental", type: "Rental" }], returns: "void", body: "if (rentals.stream().filter(Rental::isOpen).count() >= 3) throw new TooManyRentalsException();\nrentals.add(rental);" };
  const model = createTheModel([createAClass("model", "MemberRentals", { represents: "domain object", partOf: "Member", fields: [{ name: "rentals", type: "List<Rental>" }], methods: [addRental] })]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no defect when a domain object of 1 list refuses an add behind a test of presence", () => {
  // given
  const addShelf = { visibility: "public", name: "addShelf", parameters: [{ name: "shelf", type: "Shelf" }], returns: "void", body: "if (shelves.contains(shelf)) throw new ShelfTakenException();\nshelves.add(shelf);" };
  const model = createTheModel([createTheShelfRegistry("domain object", [addShelf])]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report a defect when a domain object of 1 list adds to it behind a test of presence that refuses nothing", () => {
  // given
  const addShelf = { visibility: "public", name: "addShelf", parameters: [{ name: "shelf", type: "Shelf" }], returns: "void", body: "if (!shelves.contains(shelf)) shelves.add(shelf);" };
  const model = createTheModel([createTheShelfRegistry("domain object", [addShelf])]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection false"]);
});

test("should report the recheck case when the only method of a type of 1 map gets by key with a body written with its head", () => {
  // given
  const getWork = { visibility: "public", name: "getWork", parameters: [{ name: "kind", type: "String" }], returns: "Work", body: "public Work getWork(String kind) {\n  return workByKindMap.get(kind);\n}" };
  const model = createTheModel([createAClass("jobs", "WorkCatalogue", { fields: [{ name: "workByKindMap", type: "Map<String, Work>" }], methods: [getWork] })]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection true"]);
});

const ADD_SHELF_PARAMETERS = [{ name: "shelf", type: "Shelf" }];

const DISTINCT_SHELF_BODIES = [
  "if (shelves.stream().anyMatch(existing -> existing.name().equals(shelf.name()))) throw new ShelfTakenException();\nshelves.add(shelf);",
  "if (!shelves.stream().noneMatch(existing -> shelf.name().equals(existing.name()))) throw new ShelfTakenException();\nshelves.add(shelf);",
  "if (shelves.stream().filter(existing -> existing.name().equals(shelf.name())).findAny().isPresent()) throw new ShelfTakenException();\nshelves.add(shelf);",
  "for (Shelf existing : shelves) {\n  if (existing.name().equals(shelf.name())) throw new ShelfTakenException();\n}\nshelves.add(shelf);",
  "if (this.shelves.some(existing => existing.name === shelf.name)) throw new ShelfTakenException();\nthis.shelves.push(shelf);",
  "if any(existing.name == shelf.name for existing in self.shelves):\n    raise ShelfTakenError()\nself.shelves.append(shelf)",
];

for (const body of DISTINCT_SHELF_BODIES) {
  test(`should report no defect when a domain object of 1 list refuses an add behind a match of an element field against the argument: ${body.split("\n")[0]}`, () => {
    // given
    const addShelf = { visibility: "public", name: "addShelf", parameters: ADD_SHELF_PARAMETERS, returns: "void", body };
    const model = createTheModel([createTheShelfRegistry("domain object", [addShelf])]);

    // when
    const defects = findSimplestFormDefects(model);

    // then
    assert.deepEqual(defects, []);
  });
}

const SHELF_OF_NAME_MAP_FIELD = { name: "shelfOfNameMap", type: "Map<String, Shelf>" };

const SHELF_NAMES_FIELD = { name: "shelfNames", type: "List<String>" };

const SHELF_SET_FIELD = { name: "shelves", type: "Set<Shelf>" };

const PLAIN_ADDS_OF_EACH_FIELD = [
  [SHELF_OF_NAME_MAP_FIELD, "shelfOfNameMap.put(shelf.name(), shelf);"],
  [SHELF_NAMES_FIELD, "if (!shelfNames.contains(shelf.name())) shelfNames.add(shelf.name());"],
  [SHELF_SET_FIELD, "shelves.add(shelf);"],
];

for (const [field, body] of PLAIN_ADDS_OF_EACH_FIELD) {
  test(`should report a defect when a domain object of 1 collection adds to it plainly or behind a test of presence that refuses nothing: ${body.split("\n")[0]}`, () => {
    // given
    const addShelf = { visibility: "public", name: "addShelf", parameters: ADD_SHELF_PARAMETERS, returns: "void", body };
    const model = createTheModel([createAClass("model", "ShelfRegistry", { represents: "domain object", madeWhen: "the library opens a room", fields: [field], methods: [addShelf] })]);

    // when
    const defects = findSimplestFormDefects(model);

    // then
    assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection false"]);
  });
}

const GUARDED_ADDS_OF_EACH_FIELD = [
  [SHELF_OF_NAME_MAP_FIELD, "if (shelfOfNameMap.containsKey(shelf.name())) throw new ShelfTakenException();\nshelfOfNameMap.put(shelf.name(), shelf);"],
  [SHELF_OF_NAME_MAP_FIELD, "String name = shelf.getName();\nif (shelfOfNameMap.containsKey(name)) throw new ShelfTakenException();\nshelfOfNameMap.put(name, shelf);"],
  [SHELF_OF_NAME_MAP_FIELD, "if (shelfOfNameMap.putIfAbsent(shelf.name(), shelf) != null) throw new ShelfTakenException();"],
  [SHELF_NAMES_FIELD, "if (shelfNames.contains(shelf.name())) throw new ShelfTakenException();\nshelfNames.add(shelf.name());"],
  [SHELF_SET_FIELD, "if (!shelves.add(shelf)) throw new ShelfTakenException();"],
  [SHELF_SET_FIELD, "if (shelves.add(shelf) == false) throw new ShelfTakenException();"],
  [SHELVES_FIELD, "if (shelves.any { it.name == shelf.name }) throw ShelfTakenException()\nshelves.add(shelf)"],
  [SHELVES_FIELD, "if (!shelves.none { existing -> existing.name == shelf.name }) throw ShelfTakenException()\nshelves.add(shelf)"],
  [SHELVES_FIELD, "if (shelves.stream().anyMatch(shelf::equals)) throw new ShelfTakenException();\nshelves.add(shelf);"],
  [SHELVES_FIELD, "if (shelves.stream().map(Shelf::name).anyMatch(shelf.name()::equals)) throw new ShelfTakenException();\nshelves.add(shelf);"],
  [SHELVES_FIELD, "if (shelves.stream().filter(existing -> existing.name().equals(shelf.name())).count() > 0) throw new ShelfTakenException();\nshelves.add(shelf);"],
  [SHELVES_FIELD, "if (shelves.stream().anyMatch(existing -> existing.name().equals(shelf.name()) && existing.floor() == shelf.floor())) throw new ShelfTakenException();\nshelves.add(shelf);"],
];

for (const [field, body] of GUARDED_ADDS_OF_EACH_FIELD) {
  test(`should report no defect when a domain object of 1 collection refuses an add behind a test of presence: ${body.split("\n")[0]}`, () => {
    // given
    const addShelf = { visibility: "public", name: "addShelf", parameters: ADD_SHELF_PARAMETERS, returns: "void", body };
    const model = createTheModel([createAClass("model", "ShelfRegistry", { represents: "domain object", madeWhen: "the library opens a room", fields: [field], methods: [addShelf] })]);

    // when
    const defects = findSimplestFormDefects(model);

    // then
    assert.deepEqual(defects, []);
  });
}

const RULES_OVER_THE_ELEMENTS = [
  "if (shelves.stream().filter(existing -> existing.floor() == shelf.floor()).count() >= MAX_SHELVES_PER_FLOOR) throw new FloorFullException();\nshelves.add(shelf);",
  "if (shelves.stream().anyMatch(existing -> existing.name().equals(shelf.name()) && existing.kind() == ShelfKind.RARE_BOOKS)) throw new SecondRareBookShelfException();\nshelves.add(shelf);",
  "if (shelves.any { it.kind == ShelfKind.RARE_BOOKS }) throw SecondRareBookShelfException()\nshelves.add(shelf)",
];

for (const body of RULES_OVER_THE_ELEMENTS) {
  test(`should report no defect when a domain object of 1 list adds to it behind a rule over the elements: ${body.split("\n")[0]}`, () => {
    // given
    const addShelf = { visibility: "public", name: "addShelf", parameters: ADD_SHELF_PARAMETERS, returns: "void", body };
    const model = createTheModel([createTheShelfRegistry("domain object", [addShelf])]);

    // when
    const defects = findSimplestFormDefects(model);

    // then
    assert.deepEqual(defects, []);
  });
}

test("should report no defect when a domain object of 1 list adds to it behind a match against a fixed value, which limits the whole", () => {
  // given
  const body = "if (shelves.stream().anyMatch(existing -> existing.kind() == ShelfKind.RARE_BOOKS)) throw new SecondRareBookShelfException();\nshelves.add(shelf);";
  const addShelf = { visibility: "public", name: "addShelf", parameters: ADD_SHELF_PARAMETERS, returns: "void", body };
  const model = createTheModel([createTheShelfRegistry("domain object", [addShelf])]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should read the calls before a lambda block when a body with no head calls a method of the same name", () => {
  // given
  const body = "return seedlingBatches.stream().filter(batch -> batch.isReady()).map(batch -> {\n  return batch;\n}).toList();";
  const filter = { visibility: "public", name: "filter", parameters: [], returns: "List<SeedlingBatch>", body };
  const model = createTheModel([createAClass("stock", "SeedlingBatches", { fields: [SEEDLING_BATCHES_FIELD], methods: [filter] })]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

const SHELF_NAME_PARAMETERS = [{ name: "name", type: "String" }];

const SHELF_KIND_TALLY_FIELD = { name: "countOfKindMap", type: "Map<ShelfKind, Integer>" };

const SHELF_KIND_PARAMETERS = [{ name: "kind", type: "ShelfKind" }];

const createTheShelfRegistryOf = (field, methods) => createAClass("model", "ShelfRegistry", { represents: "domain object", madeWhen: "the library opens a room", fields: [field], methods });

const createAnAdd = (parameters, body) => ({ visibility: "public", name: "addShelf", parameters, returns: "void", body });

const createAPrivateStep = (name, parameters, body) => ({ visibility: "private", name, parameters, returns: "boolean", body });

const IS_TAKEN_BY_CONTAINS = createAPrivateStep("isTaken", ADD_SHELF_PARAMETERS, "return shelves.contains(shelf);");

const IS_TAKEN_BY_NAME = createAPrivateStep("isTaken", SHELF_NAME_PARAMETERS, "return shelves.stream().anyMatch(existing -> existing.name().equals(name));");

const IS_FLOOR_FULL = createAPrivateStep("isFloorFull", ADD_SHELF_PARAMETERS, "return shelves.stream().filter(existing -> existing.floor() == shelf.floor()).count() >= MAX_SHELVES_PER_FLOOR;");

// [point, field, methods]: each form changes the collection with no guard, so the object refuses nothing.
const PLAIN_CHANGE_FORMS = [
  ["an add by an operator", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "shelves += shelf")]],
  ["an add of an element the method creates", SHELVES_FIELD, [createAnAdd(SHELF_NAME_PARAMETERS, "shelves.add(new Shelf(name));")]],
  ["a computeIfAbsent that creates the element", SHELF_OF_NAME_MAP_FIELD, [createAnAdd(SHELF_NAME_PARAMETERS, "shelfOfNameMap.computeIfAbsent(name, key -> new Shelf(key));")]],
  ["a computeIfAbsent by a constructor reference", SHELF_OF_NAME_MAP_FIELD, [createAnAdd(SHELF_NAME_PARAMETERS, "shelfOfNameMap.computeIfAbsent(name, Shelf::new);")]],
];

for (const [point, field, methods] of PLAIN_CHANGE_FORMS) {
  test(`should report a defect when a domain object of 1 collection changes it with no guard: ${point}`, () => {
    // given
    const model = createTheModel([createTheShelfRegistryOf(field, methods)]);

    // when
    const defects = findSimplestFormDefects(model);

    // then
    assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection false"]);
  });
}

// [point, field, methods]: each form refuses the change behind a test of presence only.
const PRESENCE_REFUSAL_FORMS = [
  ["a write of an index", SHELF_OF_NAME_MAP_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "if (shelf.name in shelfOfNameMap) throw ShelfTakenException()\nshelfOfNameMap[shelf.name] = shelf")]],
  ["a delete of an index", SHELF_OF_NAME_MAP_FIELD, [{ visibility: "public", name: "removeShelf", parameters: ADD_SHELF_PARAMETERS, returns: "None", body: "if (shelf.name not in self.shelfOfNameMap):\n    raise UnknownShelfError()\ndel self.shelfOfNameMap[shelf.name]" }]],
  ["a putIfAbsent of a created element compared with null", SHELF_OF_NAME_MAP_FIELD, [createAnAdd(SHELF_NAME_PARAMETERS, "if (shelfOfNameMap.putIfAbsent(name, new Shelf(name)) != null) throw new ShelfTakenException();")]],
  ["a private step that only tests presence", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "if (isTaken(shelf)) throw new ShelfTakenException();\nshelves.add(shelf);"), IS_TAKEN_BY_CONTAINS]],
  ["a private step that only matches by name", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "if (isTaken(shelf.name())) throw new ShelfTakenException();\nshelves.add(shelf);"), IS_TAKEN_BY_NAME]],
  ["a require of Kotlin", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "require(shelves.none { it.name == shelf.name }) { \"taken\" }\nshelves.add(shelf)")]],
  ["a checkArgument of Guava", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "Preconditions.checkArgument(!shelves.contains(shelf), \"taken\");\nshelves.add(shelf);")]],
  ["an isTrue of Spring", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "Assert.isTrue(!shelves.contains(shelf), \"taken\");\nshelves.add(shelf);")]],
  ["a firstOrNull of Kotlin compared with null", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "if (shelves.firstOrNull { it.name == shelf.name } != null) throw ShelfTakenException()\nshelves.add(shelf)")]],
  ["a find of Kotlin compared with null", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "if (shelves.find { existing -> existing.name == shelf.name } != null) throw ShelfTakenException()\nshelves.add(shelf)")]],
  ["a remove behind !in of Kotlin", SHELVES_FIELD, [{ visibility: "public", name: "removeShelf", parameters: ADD_SHELF_PARAMETERS, returns: "Unit", body: "if (shelf !in shelves) throw UnknownShelfException()\nshelves.remove(shelf)" }]],
  ["2 key matches joined by or", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "if (shelves.stream().anyMatch(existing -> existing.name().equals(shelf.name()) || existing.code().equals(shelf.code()))) throw new ShelfTakenException();\nshelves.add(shelf);")]],
];

for (const [point, field, methods] of PRESENCE_REFUSAL_FORMS) {
  test(`should report no defect when a domain object of 1 collection refuses a change behind a test of presence: ${point}`, () => {
    // given
    const model = createTheModel([createTheShelfRegistryOf(field, methods)]);

    // when
    const defects = findSimplestFormDefects(model);

    // then
    assert.deepEqual(defects, []);
  });
}

// [point, field, methods]: each form changes the collection under a rule that reads the elements or their count.
const REAL_RULE_FORMS = [
  ["an add by an operator", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "if (shelves.size >= MAX_SHELVES) throw RoomFullException()\nshelves += shelf")]],
  ["a write of an index of Python", SHELF_OF_NAME_MAP_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "if len(self.shelfOfNameMap) >= MAX_SHELVES:\n    raise RoomFullError()\nself.shelfOfNameMap[shelf.name] = shelf")]],
  ["a write of an index of TypeScript", SHELF_OF_NAME_MAP_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "if (Object.keys(this.shelfOfNameMap).length >= MAX_SHELVES) throw new RoomFullException();\nthis.shelfOfNameMap[shelf.name] = shelf;")]],
  ["an add of an element the method creates", SHELVES_FIELD, [createAnAdd(SHELF_NAME_PARAMETERS, "if (shelves.size() >= MAX_SHELVES) throw new RoomFullException();\nshelves.add(new Shelf(name));")]],
  ["a private step that counts against a constant", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "if (isFloorFull(shelf)) throw new FloorFullException();\nshelves.add(shelf);"), IS_FLOOR_FULL]],
  ["a require of Kotlin", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "require(shelves.size < MAX_SHELVES) { \"full\" }\nshelves.add(shelf)")]],
  ["a checkState of Guava", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "Preconditions.checkState(shelves.size() < MAX_SHELVES, \"full\");\nshelves.add(shelf);")]],
  ["a firstOrNull of Kotlin against a fixed value", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "if (shelves.firstOrNull { it.kind == ShelfKind.RARE_BOOKS } != null) throw SecondRareBookShelfException()\nshelves.add(shelf)")]],
  ["a key match joined by or with a flag", SHELVES_FIELD, [createAnAdd(ADD_SHELF_PARAMETERS, "if (shelves.stream().anyMatch(existing -> existing.name().equals(shelf.name()) || existing.isRare())) throw new RareShelfException();\nshelves.add(shelf);")]],
  ["a merge of a tally by Integer::sum", SHELF_KIND_TALLY_FIELD, [createAnAdd(SHELF_KIND_PARAMETERS, "countOfKindMap.merge(kind, 1, Integer::sum);")]],
];

for (const [point, field, methods] of REAL_RULE_FORMS) {
  test(`should report no defect when a domain object of 1 collection changes it under a rule over the elements: ${point}`, () => {
    // given
    const model = createTheModel([createTheShelfRegistryOf(field, methods)]);

    // when
    const defects = findSimplestFormDefects(model);

    // then
    assert.deepEqual(defects, []);
  });
}

const SEED_TRAY_READERS_FIELD = { name: "seedTrayReaderBySupplierMap", type: "Map<String, SeedTrayReader>" };

const GET_SEED_TRAY_READER = { visibility: "public", name: "getSeedTrayReader", parameters: [{ name: "supplierName", type: "String" }], returns: "SeedTrayReader", body: "SeedTrayReader reader = seedTrayReaderBySupplierMap.get(supplierName);\nif (reader == null) throw new UnknownSupplierException(supplierName);\nreturn reader;" };

const createTheSeedTrayReaders = count => [
  createAClass("spi", "SeedTrayReader", { kindWord: "interface", represents: "contract" }),
  ...["Alder", "Birch", "Cedar"].slice(0, count).map(supplier => createAClass("out", `${supplier}SeedTrayReader`, { represents: "translator", implements: ["SeedTrayReader"] })),
];

const createTheSeedTrayReaderResolver = represents => createAClass("domain", "SeedTrayReaderResolver", { represents, fields: [SEED_TRAY_READERS_FIELD], methods: [GET_SEED_TRAY_READER] });

const listCollectionCodes = model => listCodes(findSimplestFormDefects(model).filter(defect => defect.code === "type-holds-only-a-collection"));

test("should report no case when a type marked work holds a map of the implementations of 1 contract and picks 1", () => {
  // given
  const model = createTheModel([...createTheSeedTrayReaders(2), createTheSeedTrayReaderResolver("work")]);

  // when
  const codes = listCollectionCodes(model);

  // then
  assert.deepEqual(codes, []);
});

test("should report a recheck case when a type marked work holds a map of a contract that only 1 class implements", () => {
  // given
  const model = createTheModel([...createTheSeedTrayReaders(1), createTheSeedTrayReaderResolver("work")]);

  // when
  const codes = listCollectionCodes(model);

  // then
  assert.deepEqual(codes, ["type-holds-only-a-collection true"]);
});

test("should report a recheck case when a type marked work only holds a map of values and looks 1 up", () => {
  // given
  const getSowingRule = { visibility: "public", name: "getSowingRule", parameters: [{ name: "name", type: "String" }], returns: "SowingRule", body: "SowingRule rule = sowingRuleByNameMap.get(name);\nif (rule == null) throw new UnknownSowingRuleException(name);\nreturn rule;" };
  const model = createTheModel([
    createAClass("domain", "SowingRule", { kindWord: "record", represents: "support", for: ["SowingRuleResolver"] }),
    createAClass("domain", "SowingRuleResolver", { represents: "work", fields: [{ name: "sowingRuleByNameMap", type: "Map<String, SowingRule>" }], methods: [getSowingRule] }),
  ]);

  // when
  const codes = listCollectionCodes(model);

  // then
  assert.deepEqual(codes, ["type-holds-only-a-collection true"]);
});

test("should report a defect when a type marked domain object holds a map of the implementations of 1 contract", () => {
  // given
  const resolver = { ...createTheSeedTrayReaderResolver("domain object"), madeWhen: "a supplier sends a first tray" };
  const model = createTheModel([...createTheSeedTrayReaders(2), resolver]);

  // when
  const codes = listCollectionCodes(model);

  // then
  assert.deepEqual(codes, ["type-holds-only-a-collection false"]);
});

const createTheWorkPlantCatalog = () => createThePlantCatalog("PlantCatalog", [GET_OR_THROW], { represents: "work" });

const createTheAnswerOfTheWorkPlantCatalog = (name, reason) => {
  const sentence = findSimplestFormDefects(createTheModel([createTheWorkPlantCatalog()]))[0].sentence;
  return [{ code: "type-holds-only-a-collection", name, text: sentence, reason }];
};

test("should close the recheck case of a type marked work that only looks up values when a script case names its lookup", () => {
  // given
  const scriptCases = createTheAnswerOfTheWorkPlantCatalog("PlantCatalog", "PlantCatalog#getPlant picks the plant of a species and fails where none has it; it is the class that picks, marked work.");
  const model = createTheModel([createTheWorkPlantCatalog()], [], scriptCases);

  // when
  const lines = listCollectionLines(model);

  // then
  assert.deepEqual(lines.map(line => [line.recheck, line.foundWrong]), [[true, true]]);
});

test("should keep the recheck case of a type marked work that only looks up values open when no script case answers it", () => {
  // given
  const model = createTheModel([createTheWorkPlantCatalog()]);

  // when
  const lines = listCollectionLines(model);

  // then
  assert.deepEqual(lines.map(line => [line.recheck, line.foundWrong]), [[true, false]]);
});

test("should keep the recheck case of a type marked work open when the script case names another class", () => {
  // given
  const scriptCases = createTheAnswerOfTheWorkPlantCatalog("PlantShelf", "PlantCatalog#getPlant picks the plant of a species; it is the class that picks, marked work.");
  const model = createTheModel([createTheWorkPlantCatalog(), createAClass("catalog", "PlantShelf", { represents: "work" })], [], scriptCases);

  // when
  const lines = listCollectionLines(model);

  // then
  assert.deepEqual(lines.map(line => [line.name, line.foundWrong]), [["PlantCatalog", false]]);
});

test("should keep the recheck case of a type marked work open when the script case only restates the field", () => {
  // given
  const scriptCases = createTheAnswerOfTheWorkPlantCatalog("PlantCatalog", "PlantCatalog holds the plants of each species.");
  const model = createTheModel([createTheWorkPlantCatalog()], [], scriptCases);

  // when
  const lines = listCollectionLines(model);

  // then
  assert.deepEqual(lines.map(line => line.foundWrong), [false]);
});
