export function createReportedPlaceAt(recordId, indexedFile) {
  const abstractionOrDecision = indexedFile.findAbstractionOrDecision(recordId);
  return { place: abstractionOrDecision.namePlace, shownName: abstractionOrDecision.shownName ?? abstractionOrDecision.name, recordId };
}
