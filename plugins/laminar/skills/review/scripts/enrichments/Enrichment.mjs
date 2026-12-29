export const buildEnrichment = (name, target, items) => Object.freeze({ name, ...(target === undefined ? {} : { target }), items });
