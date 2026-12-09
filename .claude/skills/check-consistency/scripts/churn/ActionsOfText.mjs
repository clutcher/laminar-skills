// The action that a finding written in free text asks for, read from its words.
// Code names are taken out first, because a name such as splitOffRecords or
// inlineLimit would otherwise read as an action.

export const ACTIONS = Object.freeze({
  EXTRACT: "extract",
  INLINE: "inline",
  SPLIT: "split",
  MERGE: "merge",
  RENAME: "rename",
  KEEP_NAME: "keep-name",
  MAKE_PRIVATE: "make-private",
  MAKE_PUBLIC: "make-public",
  NEW_TYPE: "new-type",
  PLAIN_VALUE: "plain-value",
  NAMED_CONSTANT: "named-constant",
  INLINE_CONSTANT: "inline-constant",
});

// The first pattern that matches decides, so the narrow actions stand before the wide ones.
const ACTION_PATTERNS = [
  { action: ACTIONS.INLINE_CONSTANT, pattern: /\b(remove the constant|inline the (text|literal|constant|value)|use .{0,40}? directly|never a constant)\b/i },
  { action: ACTIONS.NAMED_CONSTANT, pattern: /\b(named constant|make (it |this )?a constant|extract (a|the) constant|name (the|this) (value|literal|number))\b/i },
  { action: ACTIONS.MAKE_PRIVATE, pattern: /\b(package-private|make (it|them|both|\w+) private|can be (package-)?private|narrow(er)? (the )?visibility|still public while)\b/i },
  { action: ACTIONS.MAKE_PUBLIC, pattern: /\b(make (it|them|both) public|must be public|widen (the )?visibility)\b/i },
  { action: ACTIONS.MERGE, pattern: /\b(merge|decide both in (1|one)|(1|one|a single) closed switch|in a switch over|combine (them|both|the two|the 2))\b/i },
  { action: ACTIONS.INLINE, pattern: /\b(inline (it|them|the method|the helper|the call)|over-extract\w*|fold (it |them |this )?into|remove the (wrapper|helper|indirection))\b/i },
  { action: ACTIONS.SPLIT, pattern: /\b(split (it|the|this|into)|(own|separate|new) class|missing boundary)\b/i },
  { action: ACTIONS.EXTRACT, pattern: /\b(extract|unnamed part|has no name|name the (part|step)|pull (it )?out|into (a|its own) (named )?(method|helper|function))\b/i },
  { action: ACTIONS.PLAIN_VALUE, pattern: /\b(plain (value|string|number|map)|drop the (type|wrapper))\b/i },
  { action: ACTIONS.NEW_TYPE, pattern: /\b(new type|own type|a type (for|that)|closed set of)\b/i },
  { action: ACTIONS.KEEP_NAME, pattern: /\b(keep (the|its) name|the name fits|name fits its)\b/i },
  { action: ACTIONS.RENAME, pattern: /\b(renam\w*|naming|name (hides|says|predicts|promises)|the verb \w+|names disagree)\b/i },
];

const CODE_SPAN = /`[^`]*`/g;
const CODE_NAME = /\S*([a-z][A-Z]|[#_]|\w\.\w|\w\()\S*/g;

export function findActionOfText(text) {
  const words = removeCodeNames(text);

  for (const { action, pattern } of ACTION_PATTERNS) {
    if (pattern.test(words)) return action;
  }

  return null;
}

function removeCodeNames(text) {
  return String(text ?? "").replace(CODE_SPAN, " ").replace(CODE_NAME, " ");
}
