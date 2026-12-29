import { Scale } from "../../abstractions/Abstraction.mjs";
import { TOP_FOLDER } from "./TopFolder.mjs";

const NAMELESS_ENCLOSING = undefined;

// Only a type and a method give their name to what stands inside them. A section of a document and a namespace have no scale and give none.
const givesItsName = enclosing => enclosing?.scale === Scale.CLASS || enclosing?.scale === Scale.METHOD;

const isNamedInAMethod = enclosingName => enclosingName !== NAMELESS_ENCLOSING && enclosingName.includes("#");

export function formatShownName(scale, name, enclosingName) {
  if (scale === Scale.SYSTEM) return name;
  if (scale === Scale.MODULE) return name || TOP_FOLDER;
  if (scale === Scale.METHOD) return `${enclosingName || name}#${name}`;
  if (scale !== Scale.VARIABLE) return enclosingName ? `${enclosingName}.${name}` : name;
  return isNamedInAMethod(enclosingName) ? `${name} in ${enclosingName}` : `${enclosingName}#${name}`;
}

// The shown name of an abstraction starts or ends with the name of the type or the method around it, or holds none.
export function readEnclosingNameOfAShownName({ scale, name }, shownName) {
  if (scale === undefined || scale === Scale.CLASS) return shownName.endsWith(`.${name}`) ? shownName.slice(0, -name.length - 1) : NAMELESS_ENCLOSING;
  if (scale === Scale.VARIABLE && shownName.startsWith(`${name} in `)) return shownName.slice(name.length + " in ".length);
  return shownName.endsWith(`#${name}`) ? shownName.slice(0, -name.length - 1) : NAMELESS_ENCLOSING;
}

// The name that a message and a report show for an abstraction. The file holds it only where it differs from the name that the enclosing abstractions give.
export function readShownName(abstraction, abstractionsFile) {
  return abstraction.shownName ?? formatShownName(abstraction.scale, abstraction.name, findEnclosingName(abstraction, abstractionsFile));
}

export function findEnclosingName(abstraction, abstractionsFile) {
  if (abstraction.shownName !== undefined) return readEnclosingNameOfAShownName(abstraction, abstraction.shownName);

  const enclosing = abstractionsFile.findAbstractionOrDecision(abstraction.enclosingAbstractionId);
  return givesItsName(enclosing) ? readShownName(enclosing, abstractionsFile) : NAMELESS_ENCLOSING;
}
