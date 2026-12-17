import { isAMethodName, isAText, readList } from "../model/DesignModel.mjs";
import { writeSignature } from "./ChangedCode.mjs";

const listPlannedCodeOfTheMethod = method => [writeSignature(method), method.body].filter(isAText);

const listPlannedCodeOfTheClass = theClass => [
  ...readList(theClass.fields).map(field => [field.name, field.type, field.value].filter(isAText).join(" ")),
  ...readList(theClass.methods).flatMap(listPlannedCodeOfTheMethod),
];

export const listPlannedCode = (model, displayName) => {
  if (isAMethodName(displayName)) return model.listMethodsOfTheName(displayName).flatMap(listPlannedCodeOfTheMethod);
  const theClass = model.findClass(displayName);
  return theClass ? listPlannedCodeOfTheClass(theClass) : [];
};
