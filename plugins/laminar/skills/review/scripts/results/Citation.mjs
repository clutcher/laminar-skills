import { createPlaceKey } from "../abstractions/SourcePlace.mjs";

export class Citation {
  constructor({ field, recordId, place, text }) {
    this.field = field;
    this.recordId = recordId;
    this.place = place;
    this.text = text;
  }

  static listEachOnceInPlaceOrder(citations, sourcePaths) {
    const citationByKeyMap = new Map(citations.map(citation => [citation.createKey(), citation]));
    return [...citationByKeyMap.values()].sort((left, right) => left.comparePlace(right, sourcePaths));
  }

  comparePlace({ place }, sourcePaths) {
    return sourcePaths.indexOf(this.place.source) - sourcePaths.indexOf(place.source) || this.place.fromLine - place.fromLine || this.place.toLine - place.toLine;
  }

  createKey() {
    return `${this.recordId}\n${createPlaceKey(this.place)}\n${this.text ?? ""}`;
  }
}
