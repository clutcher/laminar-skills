export const codeUnderReviewOfThePrepareReturn = prepared => prepared.codeUnderReview.list.map(([number, abstraction, judgeTypeAt, checkSetAt]) => ({
  id: `U${number}`,
  abstraction,
  judgeType: prepared.codeUnderReview.judgeTypes[judgeTypeAt],
  checks: prepared.codeUnderReview.checkSets[checkSetAt],
}));

export const ioPathsOfThePrepareReturn = prepared => prepared.ioPaths.map(([number, endNumber, endCallCount]) => ({
  id: `U${number}`,
  endMethod: `E${endNumber}`,
  endCalls: Array.from({ length: endCallCount }, (unused, at) => `E${endNumber}.${at + 1}`),
}));
