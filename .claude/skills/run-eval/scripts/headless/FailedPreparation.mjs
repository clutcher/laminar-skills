import fs from "node:fs";

const FAILED_ENDING = ".failed-";

const CAUSE_FILE = "preparation-failed.txt";

function findFreeFolder(folder) {
  let number = 1;
  while (fs.existsSync(`${folder}${FAILED_ENDING}${number}`)) number += 1;
  return `${folder}${FAILED_ENDING}${number}`;
}

// A half-prepared folder would make the next start fail for a reason of its own, so it is set aside with its cause.
export function setAsideTheFailedPreparation(folder, cause) {
  if (!fs.existsSync(folder)) return cause;

  const aside = findFreeFolder(folder);
  fs.renameSync(folder, aside);
  fs.writeFileSync(`${aside}/${CAUSE_FILE}`, `${cause}\n`);
  return `${cause}; its folder stands at ${aside}`;
}
