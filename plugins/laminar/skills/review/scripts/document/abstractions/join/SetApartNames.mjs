import { HeadingLookup } from "../HeadingLookup.mjs";
import { PartForm } from "../../extract/StatedParts.mjs";
import { createList, listBoldNames, listCleanLines, listCodeNames } from "../../extract/text/TextBlocks.mjs";
import { createNameKeyOfAThing } from "../../../abstractions/NameKeyCreation.mjs";
import { EnclosingStatement } from "./ThingJoin.mjs";

const FORMS_WITHOUT_MARKED_NAMES = Object.freeze([PartForm.FENCED_BLOCK, PartForm.PICTURE]);

function listMarkedNamesOfThePart({ place }, sourceLines) {
  const text = listCleanLines(sourceLines, place.fromLine, place.toLine).map(line => line.text).join(" ");
  return [...listBoldNames(text), ...listCodeNames(text)];
}

const readNameOfTheItem = (part, sourceLines) => createList(sourceLines, [part]).items[0].name;

const isStatedByABlockAsItsPart = ({ statedBy, statedEnclosingRef, enclosingRef }) => statedBy === EnclosingStatement.FORMAL_BLOCK && statedEnclosingRef === enclosingRef;

export class SetApartNames {
  constructor(statedParts, sourceLines, headings) {
    this.headingLookup = new HeadingLookup(headings);
    this.sectionIdsByMarkedNameKeyMap = new Map();
    for (const part of statedParts.filter(({ form }) => !FORMS_WITHOUT_MARKED_NAMES.includes(form))) this.addMarkedNamesOfThePart(part, sourceLines);
    this.nameKeysOfTheItems = new Set(statedParts.filter(({ form }) => form === PartForm.LIST_ITEM).map(part => createNameKeyOfAThing(readNameOfTheItem(part, sourceLines))));
  }

  addMarkedNamesOfThePart(part, sourceLines) {
    const sectionId = this.headingLookup.findSectionIdAboveTheLine(part.place.fromLine);
    for (const nameKey of listMarkedNamesOfThePart(part, sourceLines).map(createNameKeyOfAThing)) {
      this.sectionIdsByMarkedNameKeyMap.set(nameKey, (this.sectionIdsByMarkedNameKeyMap.get(nameKey) ?? new Set()).add(sectionId));
    }
  }

  createThingWithItsForm(thing) {
    return { ...thing, isOnlyInSentences: !thing.isRule && !this.isSetApart(thing), isSetApartElsewhere: this.isSetApartOnlyOutsideItsSection(thing), isNoEntryOfAList: this.isSetApartOnlyInsideASentenceOrCell(thing) };
  }

  isSetApartOnlyInsideASentenceOrCell(thing) {
    const isAnEntry = thing.isHeading || thing.isRule || thing.isARowAnItemOrInABlock || this.nameKeysOfTheItems.has(createNameKeyOfAThing(thing.name));
    return !isAnEntry && this.isSetApart(thing);
  }

  isSetApart({ isHeading, structureReadings, name }) {
    return isHeading || structureReadings.length > 0 || this.sectionIdsByMarkedNameKeyMap.has(createNameKeyOfAThing(name));
  }

  isSetApartOnlyOutsideItsSection(thing) {
    const standsUnderAHeading = this.headingLookup.headingAbstractions.some(heading => heading.id === thing.enclosingRef);
    if (thing.isHeading || thing.isRule || !standsUnderAHeading || !this.isSetApart(thing)) return false;
    return !isStatedByABlockAsItsPart(thing) && !this.isSetApartInTheSection(thing, thing.enclosingRef);
  }

  isSetApartInTheSection({ placesInItsTablesAndLists, name }, sectionId) {
    const standsInATableOrListOfTheSection = placesInItsTablesAndLists.some(place => this.headingLookup.findSectionIdAboveTheLine(place.fromLine) === sectionId);
    return standsInATableOrListOfTheSection || this.sectionIdsByMarkedNameKeyMap.get(createNameKeyOfAThing(name))?.has(sectionId) === true;
  }
}
