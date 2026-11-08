'use strict';
const {
  IDENTIFIER,
  MEMBER,
  bare,
  definitionOf,
  handlers,
  memberName,
} = require('./copies.cjs');

/** The events a message comes in by. */
const MESSAGES = new Set([
  'message',
  'data',
  'line',
]);
/** What a map of the calls waiting for an answer is asked. */
const PENDING = new Set([
  'get',
  'has',
  'delete',
]);

/** Whether an expression is `JSON.parse(…)`. */
function isParsed(node) {
  const value = bare(node);
  return value !== undefined && value.type === 'CallExpression' && value.callee.type === MEMBER
    && value.callee.object.type === IDENTIFIER && value.callee.object.name === 'JSON'
    && memberName(value.callee) === 'parse';
}

/**
 * lab D-076 point 4 (`fundamentals-first.md` § 1a): a call to a worker, a socket or a server and its answer go through
 * `fundamentool/rpc`. Reported: the copy's shape — a map asked by a message's `id` (`pending.get(reply.id)`), the
 * message parsed from text (`const reply = JSON.parse(line)`) or the map asked inside a message's handler
 * (`.on('message' | 'data' | 'line', …)`, `attachEvent(…, 'message', …)`, `.onmessage = …`).
 *
 * @type {import('eslint').Rule.RuleModule}
 */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Calls and their answers over a channel go through fundamentool/rpc (lab D-076)',
    },
    schema: [],
    messages: {
      copy: 'A call and its answer matched by id is `fundamentool/rpc` (`RpcClient` over a transport) — not a map of '
        + 'pending calls asked by a message\'s id (fundamentals-first.md § 1a, lab D-076).',
    },
  },
  create(context) {
    const events = handlers(context);
    const asked = [];
    return {
      ...events.visitors,
      CallExpression(node) {
        events.visitors.CallExpression(node);
        if (!PENDING.has(memberName(node.callee)) || bare(node.callee).type !== MEMBER || node.arguments.length !== 1
          || memberName(node.arguments[0]) !== 'id') {
          return;
        }
        const message = bare(bare(node.arguments[0]).object);
        const parsed = isParsed(message) || (message.type === IDENTIFIER && isParsed(definitionOf(context, message)));
        asked.push([
          node,
          parsed,
        ]);
      },
      'Program:exit'() {
        for (const [
          node,
          parsed,
        ] of asked) {
          if (parsed || events.isIn(node, MESSAGES)) {
            context.report({
              node,
              messageId: 'copy',
            });
          }
        }
      },
    };
  },
};
