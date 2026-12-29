export const YamlUnreadReason = Object.freeze({
  ANCHOR: "an anchor of YAML is not read",
  ALIAS: "an alias of YAML is not read",
  TAG: "a tag of YAML is not read",
  DIRECTIVE: "a directive of YAML is not read",
  SECOND_DOCUMENT: "a second document in 1 block is not read",
  COMMENT: "a comment of a contract is not read",
});

export const findReasonOfAProperty = property => (property.startsWith("&") ? YamlUnreadReason.ANCHOR : YamlUnreadReason.TAG);
