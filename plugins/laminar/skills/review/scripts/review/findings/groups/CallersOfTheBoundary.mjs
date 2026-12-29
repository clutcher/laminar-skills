import { CHECKS_BY_ID_MAP } from "../../../checks/CheckCatalog.mjs";
import { ENTRY_BOUNDARY_JUDGE } from "../../../checks/JudgeType.mjs";
import { MAX_READ_PLACES } from "../../prepare/abstractions/walks/entryBoundaries/EntryBoundaryCallers.mjs";
import { createFileAndLineKey } from "../names/PlaceKeys.mjs";

const THE_CHECK_THAT_READS_THE_CALLERS = CHECKS_BY_ID_MAP.CP1.id;

const compareByText = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

const readsTheCallers = finding => finding.checkId === THE_CHECK_THAT_READS_THE_CALLERS;

const compareDecisionsFirst = (left, right) => Number(right.mayDecide) - Number(left.mayDecide) || compareByText(left.path, right.path) || left.line - right.line;

const createCallerLine = ({ application, path, line, text, lines }) => ({ application, file: path, line, text: text.trim(), context: lines });

const listPlacesOfTheCallers = ({ callers }) => callers.flatMap(({ application, readAt, reachedAt }) => (readAt.length ? readAt : reachedAt).map(place => ({ ...place, application })));

const listCallerLines = boundary => listPlacesOfTheCallers(boundary).sort(compareDecisionsFirst).slice(0, MAX_READ_PLACES).map(createCallerLine);

const listCallerApplications = ({ callers }) => [...new Set(callers.map(({ application }) => application))].sort(compareByText);

const formatConfirmation = callers => (callers.length ? `Read ${callers[0].file}, in ${callers[0].application}.` : "");

function addTheCallerFileToConfirm(finding, callers) {
  const confirmation = formatConfirmation(callers);
  const own = String(finding.whatWouldConfirm || "").trim();
  if (!confirmation || own.includes(confirmation)) return finding;
  return { ...finding, whatWouldConfirm: own ? `${own.replace(/[.]?$/, ".")} ${confirmation}` : confirmation };
}

function addTheBoundary(finding, boundary, callers) {
  const marked = { ...finding, application: boundary.application, callerApplications: listCallerApplications(boundary), callers, fills: boundary.fills };
  return readsTheCallers(finding) && finding.judgeType !== ENTRY_BOUNDARY_JUDGE ? addTheCallerFileToConfirm(marked, callers) : marked;
}

// A group of findings on an entry shows who reads what the entry gives.
export class CallersOfTheBoundary {
  constructor(entryBoundaries) {
    this.boundaryByPlaceMap = new Map(entryBoundaries.filter(({ callers }) => callers.length > 0).map(boundary => [createFileAndLineKey(boundary.path, boundary.line), boundary]));
  }

  findBoundaryAt({ file, line }) {
    return this.boundaryByPlaceMap.get(createFileAndLineKey(file, line));
  }

  findCitedBoundary(findings) {
    return findings.flatMap(({ citedLines }) => citedLines).map(cited => this.findBoundaryAt(cited)).find(Boolean);
  }

  findBoundaryOf(group) {
    if (group.findings[0].judgeType === ENTRY_BOUNDARY_JUDGE) return this.findBoundaryAt(group) ?? this.findCitedBoundary(group.findings);
    return this.findCitedBoundary(group.findings.filter(readsTheCallers));
  }

  addTheCallersTo(group) {
    const boundary = this.findBoundaryOf(group);
    if (boundary === undefined) return group;
    const callers = listCallerLines(boundary);
    return { ...group, callers, findings: group.findings.map(finding => addTheBoundary(finding, boundary, callers)) };
  }
}
