import { TargetAbstractionIds } from "../../../../../abstractions/TargetAbstractionIds.mjs";

export const createPlace = (source, fromLine, toLine) => (fromLine === undefined || fromLine === null ? { source } : { source, fromLine, ...(toLine === undefined || toLine === null ? {} : { toLine }) });

export const createPlaceOfSpan = ({ path, from, to }) => createPlace(path, from, to);

export const createItem = (role, fields, ...innerItems) => {
  const items = innerItems.flat();
  return { role, ...fields, ...(items.length ? { items } : {}) };
};

export const createNamedItems = (role, names) => (names ?? []).map(name => ({ role, name }));

export const createMark = (role, holds) => (holds ? [{ role }] : []);

export const createValue = (role, value) => (value === undefined || value === null ? [] : [{ role, value }]);

// A count of 0 and a missing count both say that there is nothing to count.
export const createCount = (role, value) => (value ? [{ role, value }] : []);

export const createModuleRoot = root => (root ? [{ role: "moduleRoot", place: createPlace(root) }] : []);

export const createLines = (path, lines, role = "line") => (lines ?? []).map(({ line, text }) => ({ role, place: createPlace(path, line), text }));

export const createLeftOut = (name, value, text) => ({ role: "leftOut", ...(name ? { name } : {}), ...(value ? { value } : {}), ...(text ? { text } : {}) });

export const createLeftOutWhere = (holds, name, value, text) => (holds ? [createLeftOut(name, value, text)] : []);

export const createSearchedOnlyThePatch = isAPatch => createMark("searchedOnlyThePatch", isAPatch);

export const createEnrichmentAbout = (declaration, ids, items) => declaration.createEnrichment(items, new TargetAbstractionIds(ids));

// The fields of 1 group are searched and read together, so what stands on the group is about all of them.
export const listIdsOfTheTarget = abstraction => (abstraction.fields ? abstraction.fields.map((_, index) => `${abstraction.id}.${index + 1}`) : [abstraction.id]);
