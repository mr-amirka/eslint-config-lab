'use strict';
const {
  IDENTIFIER,
  MEMBER,
} = require('./copies.cjs');

/** Whether a call shows a value as text: `JSON.stringify(x)`, `String(x)`. */
function shownValue(node) {
  if (node.type !== 'CallExpression' || node.arguments.length < 1) {
    return undefined;
  }
  const callee = node.callee;
  const json = callee.type === MEMBER && callee.object.type === IDENTIFIER && callee.object.name === 'JSON'
    && callee.property.type === IDENTIFIER && callee.property.name === 'stringify';
  const string = callee.type === IDENTIFIER && callee.name === 'String';
  return json || string ? node.arguments[0] : undefined;
}

/**
 * lab D-076 point 4 (`fundamentals-first.md` § 1a): a value named in a message ("got string \"x\"") is fundamentool's
 * `describeValue`. Reported: the copy's shape — a template showing a value's `typeof` and its text,
 * `` `${typeof value} ${JSON.stringify(value)}` ``.
 *
 * @type {import('eslint').Rule.RuleModule}
 */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'A value named in a message goes through fundamentool\'s describeValue (lab D-076)',
    },
    schema: [],
    messages: {
      copy: 'A value named in a message is fundamentool\'s `describeValue(value)` — not `typeof` and its text by hand '
        + '(fundamentals-first.md § 1a, lab D-076).',
    },
  },
  create(context) {
    const source = context.sourceCode;
    return {
      TemplateLiteral(node) {
        const kinds = new Set();
        const texts = new Set();
        for (const expression of node.expressions) {
          if (expression.type === 'UnaryExpression' && expression.operator === 'typeof') {
            kinds.add(source.getText(expression.argument));
          }
          const shown = shownValue(expression);
          if (shown !== undefined) {
            texts.add(source.getText(shown));
          }
        }
        if ([...kinds].some((name) => texts.has(name))) {
          context.report({
            node,
            messageId: 'copy',
          });
        }
      },
    };
  },
};
