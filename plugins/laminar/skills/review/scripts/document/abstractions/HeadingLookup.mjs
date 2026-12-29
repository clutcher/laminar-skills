export class HeadingLookup {
  constructor(headingAbstractions) {
    this.headingAbstractions = headingAbstractions;
    this.namedHeadingsFromTheBottom = headingAbstractions.filter(heading => heading.name !== "").sort((first, second) => second.namePlace.fromLine - first.namePlace.fromLine);
  }

  findHeadingAboveTheLine(line) {
    return this.namedHeadingsFromTheBottom.find(heading => heading.namePlace.fromLine <= line);
  }

  findSectionIdAboveTheLine(line) {
    return this.findHeadingAboveTheLine(line)?.id ?? this.headingAbstractions[0].id;
  }

  createPlaceWithItsHeading(place) {
    return { source: place.source, heading: this.readHeadingAboveTheLine(place.fromLine), fromLine: place.fromLine, toLine: place.toLine };
  }

  readHeadingAboveTheLine(line) {
    const abstraction = this.findHeadingAboveTheLine(line);
    if (abstraction?.isNamedInTheFrontMatter !== true) return abstraction?.name ?? "";

    const { title } = abstraction;
    return title === undefined || line < title.line ? "" : title.name;
  }
}
