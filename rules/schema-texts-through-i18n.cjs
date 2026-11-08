'use strict';
const {
  IDENTIFIER,
  memberName,
} = require('./copies.cjs');

/** A module of a project's text set: `fundamentool/i18n`, `./i18n`, `../i18n/index`. */
const TEXT_SET = /(^|\/)i18n(\/index(\.[cm]?[jt]s)?)?$/;

/** Whether a node is a text written in the code: a string or a template. */
function isText(node) {
  return node !== undefined && ((node.type === 'Literal' && typeof node.value === 'string')
    || node.type === 'TemplateLiteral');
}

/**
 * lab D-076 point 4 (`i18n.md`, lab D-025): in a project with a text set, a schema's message is a key of it —
 * `.describe(text.t(K.expected.count))`, `custom(check, text.t(K.expected.x))`. Reported: a text written in place as
 * `.describe(…)`'s or `custom(…)`'s message, in a module that imports a text set (the project has one). A library's
 * messages to the developer who called it wrongly stay English literals (lab D-076 point 1): its modules import no set.
 *
 * @type {import('eslint').Rule.RuleModule}
 */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'A schema\'s message is a key of the project\'s text set (lab D-076)',
    },
    schema: [],
    messages: {
      literal: 'A schema\'s message here is a key of the project\'s text set — `text.t(K.…)`, not a text in place '
        + '(i18n.md, lab D-076).',
    },
  },
  create(context) {
    let hasSet = false;
    const found = [];
    return {
      ImportDeclaration(node) {
        if (TEXT_SET.test(node.source.value)) {
          hasSet = true;
        }
      },
      CallExpression(node) {
        const describes = memberName(node.callee) === 'describe' && isText(node.arguments[0]);
        const custom = node.callee.type === IDENTIFIER && node.callee.name === 'custom' && isText(node.arguments[1]);
        if (describes || custom) {
          found.push(describes ? node.arguments[0] : node.arguments[1]);
        }
      },
      'Program:exit'() {
        if (hasSet) {
          for (const node of found) {
            context.report({
              node,
              messageId: 'literal',
            });
          }
        }
      },
    };
  },
};
