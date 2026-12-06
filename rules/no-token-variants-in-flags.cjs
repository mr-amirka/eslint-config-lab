'use strict';

/** The merge functions whose last arguments are flags (minotation's `mne` and the function `mnClass` returns). */
const MERGE = 'mne';
const BASE = 'mnClass';

/** The tag of a token: its leading run of lowercase letters (`asFE` → `as`, `mine` → `mine`). */
const TAG = /^[a-z]+/;

/** That tag, when the key has an argument after it — a token's shape, not a bare word. */
function tagOf(key) {
  const match = TAG.exec(key);
  if (match === null || match[0] === key) {
    return undefined;
  }
  return match[0];
}

/** The name `mnClass`'s result is given: `…Class` (coding.md §17.7's `textAClass`, `bubbleClass`). */
const MERGED = /Class$/;

/** The call a flags object was given to: `mne(…)`, or what `mnClass(…)` returned — by its `…Class` name. */
function isMergeCall(call) {
  const callee = call.callee;
  if (callee.type === 'Identifier') {
    return callee.name === MERGE || MERGED.test(callee.name);
  }
  return false;
}

/**
 * A flag is a **state name**, not a token. Two tokens of one kind passed as flags (`{ asFE: mine, asFS: !mine }`)
 * choose between variants by a flag instead of saying the condition in the notation: the tokens are written once, each
 * with its state (`asFE.mine asFS.noMine`), and the flags carry the state names (`{ mine, noMine: !mine }`). The rule
 * catches the pair that gives it away — two keys whose tags are equal and whose arguments differ (minotation's `mne`,
 * web-apps' components; the owner's correction of 2026-12-06).
 *
 * @example
 * // ❌ bubbleClass({ asFE: item.mine, asFS: !item.mine })
 * // ✅ bubbleClass('asFE.mine asFS.noMine', { mine: item.mine, noMine: !item.mine })
 */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'A flag is a state name, not a token: two tokens of one kind are written with their states (minotation `mne`)',
    },
    schema: [],
    messages: {
      pair: 'A flag is a state name, not a token (minotation `mne`): two tokens of one kind cannot be chosen by flags. '
        + 'Write them with their states — `"{{first}}.mine {{second}}.noMine"` — and pass the states as flags: '
        + '`{ mine: …, noMine: … }`.',
    },
  },
  create(context) {
    return {
      ObjectExpression(node) {
        const call = node.parent;
        if (call.type !== 'CallExpression' || !isMergeCall(call)) {
          return;
        }
        const seen = new Map();
        for (const property of node.properties) {
          if (property.type !== 'Property' || property.computed || property.key.type !== 'Identifier') {
            continue;
          }
          const tag = tagOf(property.key.name);
          if (tag === undefined) {
            continue;
          }
          const first = seen.get(tag);
          if (first !== undefined) {
            context.report({
              node: property,
              messageId: 'pair',
              data: {
                first,
                second: property.key.name,
              },
            });
            return;
          }
          seen.set(tag, property.key.name);
        }
      },
    };
  },
};
