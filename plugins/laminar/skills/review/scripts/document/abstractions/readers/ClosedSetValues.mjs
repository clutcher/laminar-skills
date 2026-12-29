export const VALUE_REASON = "value of a closed set";

const createValueOfAClosedSet = ({ setKey, name, visiblePart }) => ({
  key: `${setKey}.${name.text}`,
  enclosingKey: setKey,
  name,
  visiblePart,
  joinsOnlyInItsOwner: true,
  reason: VALUE_REASON,
});

export function addValuesOfAClosedSet(builder, setKey, values) {
  const valuesByNameMap = new Map();
  for (const value of values) {
    if (!valuesByNameMap.has(value.name.text)) valuesByNameMap.set(value.name.text, value);
  }
  for (const value of valuesByNameMap.values()) builder.addAbstraction(createValueOfAClosedSet({ ...value, setKey }));
}
