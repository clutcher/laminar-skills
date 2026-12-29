export function formatNames(names) {
  const lastName = names.at(-1);
  const otherNames = names.slice(0, -1);
  return otherNames.length === 0 ? lastName : `${otherNames.join(", ")} and ${lastName}`;
}
