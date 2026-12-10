// Keep isolated browser fixtures' class maps in sync with CSS Modules exports.
module.exports = function applyGlobalCompositions(sheet, classes, prefix) {
  sheet.walkDecls('composes', declaration => {
    const match = /^([\w-]+(?:\s+[\w-]+)*)\s+from\s+global$/.exec(declaration.value);
    if (!match) return;

    for (const selector of declaration.parent.selectors) {
      const local = selector.slice(1 + prefix.length);
      if (!Object.hasOwn(classes, local)) {
        throw declaration.error(`No local class for ${selector}`);
      }
      classes[local] += ' ' + match[1];
    }
    declaration.remove();
  });
};
