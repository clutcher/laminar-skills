export const METHOD_MARK = "#";

export const ENCLOSING_MARK = " in ";

// A value inside a method is shown as "value in Type#method".
export function findIndexOfTheEnclosingMark(shownName) {
  const enclosingMarkIndex = shownName.indexOf(ENCLOSING_MARK);
  const methodMarkIndex = shownName.indexOf(METHOD_MARK);
  return enclosingMarkIndex >= 0 && (methodMarkIndex < 0 || enclosingMarkIndex < methodMarkIndex) ? enclosingMarkIndex : -1;
}

export const holdsAnEnclosingMark = shownName => findIndexOfTheEnclosingMark(shownName) >= 0;
