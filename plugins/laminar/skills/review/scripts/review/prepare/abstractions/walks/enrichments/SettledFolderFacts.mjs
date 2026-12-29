const createPlacedItem = (role, { name, path, line, text }, items = []) => ({ role, ...(name === undefined ? {} : { name }), place: { source: path, fromLine: line }, text, ...(items.length > 0 ? { items } : {}) });

const createFileItem = role => path => ({ role, place: { source: path } });

const createExposure = ({ type, opening, module, users }) => createPlacedItem("settledExposure", type, [createFileItem("moduleRoot")(module), createPlacedItem("opening", { ...opening, name: undefined }), ...users.map(createFileItem("userFile"))]);

const createImport = ({ importLine, inOutFile, inOutImport }) => createPlacedItem("settledImport", { ...importLine, name: inOutImport }, [createFileItem("importedFile")(inOutFile)]);

const createSpi = ({ apiSpiType, apiSpiTypeName, implementations }) => createPlacedItem("settledSpi", { ...apiSpiType, name: apiSpiTypeName }, implementations.map(implementation => createPlacedItem("implementation", implementation)));

const createTestFileName = ({ test, named }) => createPlacedItem("settledTestFileName", { ...test, name: undefined }, named ? [{ role: "namedFile", name: named.name, place: { source: named.path } }] : []);

// The facts of a folder that the script settles with no judge, as items of the enrichment moduleAroundTheFolder. module is the folder part of an extracted abstraction.
export const createItemsOfTheSettledFacts = ({ settledExposures = [], settledAppImports = [], settledSpiImplementedInsideApp = [], settledTestFileNames = [] }) => [
  ...settledExposures.map(createExposure),
  ...settledAppImports.map(createImport),
  ...settledSpiImplementedInsideApp.map(createSpi),
  ...settledTestFileNames.map(createTestFileName),
];
