import { normalizeStatedText } from "../../../abstractions/StatedTextMatch.mjs";
import { HeadingLookup } from "../HeadingLookup.mjs";
import { listBoldNames, listCodeNames } from "../../extract/text/TextBlocks.mjs";
import { createNameKeyOfAThing } from "../../../abstractions/NameKeyCreation.mjs";
import { joinStatedTexts } from "./ThingJoin.mjs";

const createSentenceKey = (text, { fromLine }) => `${fromLine}|${normalizeStatedText(text)}`;

const listTextsOfTheThing = ({ visiblePart, internals, decision, changeText, limits, furtherStatements }) =>
  [visiblePart, internals, decision, changeText, ...limits, ...furtherStatements].filter(statedText => statedText !== undefined);

const isMarkedInTheSentence = ({ name }, sentence) => {
  const markedKeys = [...listBoldNames(sentence.text), ...listCodeNames(sentence.text)].map(createNameKeyOfAThing);
  return markedKeys.includes(createNameKeyOfAThing(name));
};

const isSetApart = (thing, sentence) => thing.isHeading || thing.structureReadings.length > 0 || isMarkedInTheSentence(thing, sentence);

export class OwnTexts {
  constructor(things, headings, sentencesOfTheSections) {
    this.thingsByRefMap = new Map(things.map(thing => [thing.ref, thing]));
    this.headingLookup = new HeadingLookup(headings);
    this.source = headings[0].namePlace.source;
    this.sentencesByHeadingIdMap = Map.groupBy(sentencesOfTheSections, sentence => this.headingLookup.findSectionIdAboveTheLine(sentence.fromLine));
    const statingThings = things.flatMap(thing => listTextsOfTheThing(thing).map(({ text, place }) => ({ key: createSentenceKey(text, place), thing })));
    this.statingThingsByKeyMap = Map.groupBy(statingThings, ({ key }) => key);
  }

  createThingWithItsOwnText(thing) {
    if (!thing.isHeading) return thing;

    const ownSentences = (this.sentencesByHeadingIdMap.get(thing.ref) ?? []).filter(sentence => !this.isSaidOfAThingUnderTheHeading(sentence, thing.ref));
    const statedTexts = ownSentences.map(({ text, columnName, fromLine, toLine }) => ({
      text,
      ...(columnName === undefined ? {} : { columnName }),
      place: this.headingLookup.createPlaceWithItsHeading({ source: this.source, fromLine, toLine }),
    }));
    const ownText = [thing.decision, ...statedTexts].filter(statedText => statedText !== undefined);
    return { ...thing, ownText: joinStatedTexts(ownText) };
  }

  isSaidOfAThingUnderTheHeading(sentence, headingRef) {
    const statingThings = (this.statingThingsByKeyMap.get(createSentenceKey(sentence.text, sentence)) ?? []).map(({ thing }) => thing);
    return statingThings.some(thing => (thing.isRule ? this.isARuleUnderTheHeading(thing, sentence, headingRef) : this.isSetApartUnderTheHeading(thing, sentence, headingRef)));
  }

  isARuleUnderTheHeading(rule, sentence, headingRef) {
    if (rule.enclosingRef === headingRef) return true;
    const holder = this.thingsByRefMap.get(rule.enclosingRef);
    return holder !== undefined && this.isSetApartUnderTheHeading(holder, sentence, headingRef);
  }

  isSetApartUnderTheHeading(thing, sentence, headingRef) {
    return isSetApart(thing, sentence) && this.standsUnderTheHeading(thing, headingRef);
  }

  standsUnderTheHeading(thing, headingRef) {
    for (let ref = thing.enclosingRef; ref !== undefined; ref = this.thingsByRefMap.get(ref)?.enclosingRef) {
      if (ref === headingRef) return true;
    }
    return false;
  }
}
