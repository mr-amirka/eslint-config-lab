'use strict';
const {
  MEMBER,
  bare,
  memberName,
  some,
} = require('./copies.cjs');

/** A promise's methods a chain goes on by. */
const CHAINED = new Set([
  'then',
  'catch',
  'finally',
]);

/**
 * lab D-076 point 4 (`fundamentals-first.md` § 1a): work put under a key, in order, is fundamentool's `keyedQueue`.
 * Reported: the copy's shape — a map's entry set to a promise chained on the same map's entry,
 * `queues.set(key, (queues.get(key) ?? Promise.resolve()).then(run))`.
 *
 * @type {import('eslint').Rule.RuleModule}
 */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Work put under a key in order goes through fundamentool\'s keyedQueue (lab D-076)',
    },
    schema: [],
    messages: {
      copy: 'Work put under a key in order is fundamentool\'s `keyedQueue` — not a map of promises chained per key '
        + '(fundamentals-first.md § 1a, lab D-076).',
    },
  },
  create(context) {
    const source = context.sourceCode;
    return {
      CallExpression(node) {
        if (memberName(node.callee) !== 'set' || node.arguments.length !== 2) {
          return;
        }
        const map = source.getText(bare(node.callee).object);
        const value = bare(node.arguments[1]);
        if (value.type !== 'CallExpression' || !CHAINED.has(memberName(value.callee))) {
          return;
        }
        // The chain starts from the same map's entry: `map.get(key)` somewhere in what `.then` is called on.
        const readsEntry = some(bare(value.callee).object, (inner) => inner.type === 'CallExpression'
          && memberName(inner.callee) === 'get' && bare(inner.callee).type === MEMBER
          && source.getText(bare(inner.callee).object) === map);
        if (readsEntry) {
          context.report({
            node,
            messageId: 'copy',
          });
        }
      },
    };
  },
};
