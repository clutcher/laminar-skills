import { createComparedName } from "./DeciderFields.mjs";

const WORD = /[\p{L}\p{N}]+/gu;

export const joinWords = text => ` ${createComparedName(text).match(WORD)?.join(" ") ?? ""} `;
