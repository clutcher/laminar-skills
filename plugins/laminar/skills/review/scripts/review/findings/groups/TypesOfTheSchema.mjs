import { Scale } from "../../../abstractions/Abstraction.mjs";
import { DECLARED_BY_THE_SCHEMA } from "../../../enrichments/declarations/DeclaredByTheSchema.mjs";

const APPLICATION_MARK = ":";

const isNamedFor = (shownName, name) => shownName === name || String(shownName).endsWith(`${APPLICATION_MARK}${name}`);

function readTypeInCode({ target, items }, abstractionsFile) {
  const { name, places: [{ source, fromLine, toLine }] } = abstractionsFile.findAbstractionOrDecision(target.ids[0]);
  const declared = items.findByRole("typeOfTheSchema");
  return { name, file: source, from: fromLine, to: toLine ?? fromLine, declaredBySchema: { file: declared.place.source, line: declared.place.fromLine, shownName: declared.name } };
}

const isTheTypeOf = (type, group) => group.scale === Scale.CLASS && group.file === type.file
  && type.from <= group.line && group.line <= type.to && isNamedFor(group.shownName, type.name);

// A class that is only the form in code of a type of a schema is changed in the schema, so its finding names that type.
export class TypesOfTheSchema {
  constructor({ enrichments, abstractionsFile }) {
    this.types = enrichments.listEnrichments(DECLARED_BY_THE_SCHEMA).map(enrichment => readTypeInCode(enrichment, abstractionsFile));
  }

  addTheTypeTo(group) {
    const type = this.types.find(each => isTheTypeOf(each, group));
    return type === undefined ? group : { ...group, findings: group.findings.map(finding => ({ ...finding, declaredBySchema: type.declaredBySchema })) };
  }
}
