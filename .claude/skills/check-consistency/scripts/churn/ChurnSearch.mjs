// The search of 1 compare: the events of every design and every closing review, and the rows of churn they give.

import { listOppositeActionRows, listRenameRows, listVisibilityRows } from "./ChurnRows.mjs";
import { ACTIONS } from "./ActionsOfText.mjs";
import { SOURCE_KINDS } from "./FindingEvents.mjs";
import { listVisibilityEvents, readModelChanges } from "./ModelChanges.mjs";
import { readDesignFolder, readReviewFolder } from "./RunFolders.mjs";

const REVIEWS_ONLY = "reviews";
const VISIBILITY_ACTIONS = new Set([ACTIONS.MAKE_PRIVATE, ACTIONS.MAKE_PUBLIC]);

/**
 * Each design is paired with the closing reviews; a pair of 2 review findings is listed once, under reviews.
 * @param {{ designs: string[], reviews: string[] }} folders
 * @returns {import("./ChurnRows.mjs").ChurnRow[]}
 */
export function findChurnRows({ designs, reviews }) {
  const reviewEvents = reviews.flatMap((folder, index) => readReviewFolder(folder, index));
  const reviewRounds = new Set(reviewEvents.map((event) => event.round.label));
  const rows = [];

  for (const design of designs.flatMap(readDesignFolder)) {
    const { nameSteps, visibilitySteps, events: modelEvents } = readModelChanges(design.roundModels);
    const changeEvents = [...modelEvents, ...listVisibilityEvents(visibilitySteps)].map(markAsAModelChange);
    const designRows = listOppositeActionRows(design.name, [...design.events, ...changeEvents, ...reviewEvents]);

    rows.push(...designRows.filter((row) => !isAPairOfReviews(row, reviewRounds) && !isAVisibilityMoveOfTheModel(row)));
    rows.push(...listRenameRows(design.name, nameSteps));
    rows.push(...listVisibilityRows(design.name, visibilitySteps));
  }

  rows.push(...listOppositeActionRows(REVIEWS_ONLY, reviewEvents));
  return rows;
}

function isAPairOfReviews(row, reviewRounds) {
  return reviewRounds.has(row.first.round) && reviewRounds.has(row.second.round);
}

// 2 visibility moves of the model are a row of their own kind, so they are not listed again as opposite actions.
function isAVisibilityMoveOfTheModel(row) {
  return [row.first, row.second].every((side) => side.source.startsWith(SOURCE_KINDS.MODEL) && VISIBILITY_ACTIONS.has(side.action));
}

function markAsAModelChange(event) {
  return { ...event, kind: SOURCE_KINDS.MODEL, source: `${SOURCE_KINDS.MODEL} (${event.detail})` };
}
