import { formatLineWithItsText, formatPlace, formatPlaceWithItsText, holdsTheRole, quote } from "./ShownLines.mjs";

const readModuleRoot = item => item.items.findByRole("moduleRoot")?.place.source ?? "";

export const formatModuleWords = (item, homeRoot) => {
  const moduleRoot = readModuleRoot(item);
  if (moduleRoot === "") return "no module found";
  return moduleRoot === homeRoot ? "same module" : `module ${quote(moduleRoot)}`;
};

const createLinesOfAPlace = (readAt, homeRoot) => [
  `- ${formatModuleWords(readAt, homeRoot)} · ${formatPlaceWithItsText(readAt)}`,
  ...readAt.items.listByRole("lineBelow").map(line => `    ${formatLineWithItsText(line)}`),
];

function createLinesOfADeclaration(declaration, homeRoot) {
  const places = declaration.items.listByRole("readAt");
  return [
    `Value ${quote(declaration.name)} · ${formatPlace(declaration.place)}`,
    ...(places.length > 0 ? places.flatMap(readAt => createLinesOfAPlace(readAt, homeRoot)) : ["Lines: none"]),
  ];
}

const isSearchedForReads = declaration => holdsTheRole(declaration, "readAt") || holdsTheRole(declaration, "isReadByNoProductionCode");

// The production lines that read each value a test names, or no line where none of them is read.
export function createReadAtLines(namedDeclarations) {
  const searched = namedDeclarations.items.listByRole("declaration").filter(isSearchedForReads);
  if (!searched.some(declaration => holdsTheRole(declaration, "readAt"))) return [];
  return searched.flatMap(declaration => createLinesOfADeclaration(declaration, readModuleRoot(namedDeclarations)));
}
