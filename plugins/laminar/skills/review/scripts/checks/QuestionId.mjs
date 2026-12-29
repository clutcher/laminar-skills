const ASK_FORM = /^(([A-Z]{2})[1-9][0-9]*)-[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseAsk(ask) {
  const [, questionId, marker] = ask.match(ASK_FORM) ?? [];
  return { questionId, marker };
}
