'use strict';
const {
  FUNCTIONS,
  IDENTIFIER,
  handlers,
  memberName,
  some,
} = require('./copies.cjs');

/** The events a stream's bytes come in by. */
const CHUNKS = new Set(['data']);
/** A line break a text is cut at: `'\n'`, `'\r\n'`, `/\r?\n/`. */
const LINE_BREAK = /^(\r?\n|\\r\?\\n|\\n|\\r\\n|\(\?:\\r\)\?\\n)$/;
/** How a text or a buffer is cut at a line break. */
const CUTS = new Set([
  'split',
  'indexOf',
]);

/**
 * Whether an argument is a line break in a text: a string or a pattern. A buffer cut at the newline's byte is not: a
 * byte cut never splits a UTF-8 character, and `LineDecoder` reads text, not bytes (a handshake's first line, its rest
 * handed on as bytes, is a job of its own).
 */
function isLineBreak(node) {
  if (!node || node.type !== 'Literal') {
    return false;
  }
  if (node.regex) {
    return LINE_BREAK.test(node.regex.pattern);
  }
  return typeof node.value === 'string' && LINE_BREAK.test(node.value);
}

/** Whether a function, or one it is inside, decodes bytes with its own `StringDecoder`. */
function decodesInside(node) {
  for (let at = node.parent; at; at = at.parent) {
    if (FUNCTIONS.has(at.type) && some(at.body, (inner) => inner.type === 'NewExpression'
      && inner.callee.type === IDENTIFIER && inner.callee.name === 'StringDecoder')) {
      return true;
    }
  }
  return false;
}

/**
 * lab D-076 point 4 (`fundamentals-first.md` § 1a): lines out of a stream of bytes are `LineDecoder`'s — a chunk ends
 * anywhere, inside a line or a UTF-8 character. Reported: the copy's shapes — a text or a buffer cut at a line break
 * (`.split('\n')`, `.indexOf('\n')`) inside a stream's `data` handler (written there, or named and
 * declared in reach), or inside a function holding its own `StringDecoder`.
 *
 * @type {import('eslint').Rule.RuleModule}
 */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Lines out of a stream of bytes go through fundamentool\'s LineDecoder (lab D-076)',
    },
    schema: [],
    messages: {
      copy: 'Lines out of a stream are fundamentool\'s `LineDecoder` — a chunk splits a line or a UTF-8 character '
        + 'anywhere (fundamentals-first.md § 1a, lab D-076).',
    },
  },
  create(context) {
    const events = handlers(context);
    const cuts = [];
    return {
      ...events.visitors,
      CallExpression(node) {
        events.visitors.CallExpression(node);
        if (CUTS.has(memberName(node.callee)) && isLineBreak(node.arguments[0])) {
          cuts.push(node);
        }
      },
      'Program:exit'() {
        for (const node of cuts) {
          if (events.isIn(node, CHUNKS) || decodesInside(node)) {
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
