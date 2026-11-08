'use strict';
const {
  IDENTIFIER,
  MEMBER,
  functionName,
  some,
} = require('./copies.cjs');

/** A name only an edit distance goes by. */
const EDIT_DISTANCE = /levenshtein|editdistance|damerau/i;

/** Whether a function's body takes the least of three — `Math.min(delete, insert, replace)`: an edit distance's step. */
function takesLeastOfThree(fn) {
  return some(fn.body, (node) => node.type === 'CallExpression' && node.callee.type === MEMBER
    && node.callee.object.type === IDENTIFIER && node.callee.object.name === 'Math' && node.callee.property.type
    === IDENTIFIER && node.callee.property.name === 'min' && node.arguments.length >= 3);
}

/**
 * lab D-076 point 4 (`fundamentals-first.md` § 1a): "did you mean" for a name looked up in data is fundamentool's
 * `nearestKnown`. Reported: an edit distance of one's own — a function named `levenshtein`, `editDistance`, `damerau…`,
 * or `distance` taking the least of three in its step. A geometric `distance` (`Math.hypot`, `Math.sqrt`) is not one.
 *
 * @type {import('eslint').Rule.RuleModule}
 */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: '"Did you mean" goes through fundamentool\'s nearestKnown (lab D-076)',
    },
    schema: [],
    messages: {
      copy: '"Did you mean" is fundamentool\'s `nearestKnown(name, known)` — not an edit distance of one\'s own '
        + '(fundamentals-first.md § 1a, lab D-076).',
    },
  },
  create(context) {
    const check = (fn) => {
      const name = functionName(fn);
      if (name !== undefined && (EDIT_DISTANCE.test(name) || (name === 'distance' && takesLeastOfThree(fn)))) {
        context.report({
          node: fn,
          messageId: 'copy',
        });
      }
    };
    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
};
