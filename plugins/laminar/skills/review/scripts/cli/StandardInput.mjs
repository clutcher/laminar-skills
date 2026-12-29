import fs from "node:fs";

export const readStandardInputText = () => fs.readFileSync(0, "utf8");
