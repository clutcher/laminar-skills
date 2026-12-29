import { LeftOutReason, PartForm } from "./StatedParts.mjs";
import { LIST_MARKER_PATTERN } from "../../abstractions/text-forms/MarkdownRecognition.mjs";

const LINK_TO_A_HEADING_AT_THE_START = /^(?:\*\*|__|[*_])?\[[^\]]+\]\(#([^)\s]+)\)(?:\*\*|__|[*_])?(?=$|\s*:(?:\s|$)|\s+[-–—(])/;

const LINK_PATTERN = /\[([^\]]*)\]\([^)]*\)/g;

const NOT_A_LETTER_OR_DIGIT = /[^\p{L}\p{N}]+/gu;

const createAnchorKey = text => text.toLowerCase().replace(NOT_A_LETTER_OR_DIGIT, "");

function decodeAnchor(anchor) {
  try {
    return decodeURIComponent(anchor);
  } catch {
    return anchor;
  }
}

function listAnchorKeysOfTheHeadings(headings) {
  const anchorKeys = new Set();
  const countByHeadingKeyMap = new Map();
  for (const { text } of headings) {
    const headingKey = createAnchorKey(text.replace(LINK_PATTERN, "$1"));
    const earlierCount = countByHeadingKeyMap.get(headingKey) ?? 0;
    anchorKeys.add(earlierCount === 0 ? headingKey : `${headingKey}${earlierCount}`);
    countByHeadingKeyMap.set(headingKey, earlierCount + 1);
  }
  anchorKeys.delete("");
  return anchorKeys;
}

function listItemLists(statedParts) {
  const itemLists = [];
  statedParts.forEach((part, index) => {
    if (part.form !== PartForm.LIST_ITEM) return;
    if (statedParts[index - 1]?.form === PartForm.LIST_ITEM) itemLists.at(-1).push(part);
    else itemLists.push([part]);
  });
  return itemLists;
}

function createLinesLeftOut(items) {
  const [{ place: firstPlace }] = items;
  return { reason: LeftOutReason.NAVIGATION_LIST, place: { ...firstPlace, toLine: items.at(-1).place.toLine } };
}

export function separateTheNavigationLists(statedParts, headings, sourceLines) {
  const anchorKeys = listAnchorKeysOfTheHeadings(headings);
  const linksToAHeading = ({ place }) => {
    const itemText = sourceLines[place.fromLine - 1].replace(LIST_MARKER_PATTERN, "").trimEnd();
    const link = LINK_TO_A_HEADING_AT_THE_START.exec(itemText);
    return link !== null && anchorKeys.has(createAnchorKey(decodeAnchor(link[1])));
  };
  const navigationLists = listItemLists(statedParts).filter(items => items.every(linksToAHeading));
  const itemsOfTheNavigationLists = new Set(navigationLists.flat());
  return {
    statedParts: statedParts.filter(part => !itemsOfTheNavigationLists.has(part)),
    linesOfTheNavigationLists: navigationLists.map(createLinesLeftOut),
  };
}
