'use strict';
const {
  RuleTester,
} = require('eslint');
const rule = require('../rules/no-token-variants-in-flags.cjs');

const tester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

tester.run(
  'no-token-variants-in-flags', rule, {
    valid: [
      // the form the rule asks for: the states are the flags
      "bubbleClass('asFE.mine asFS.noMine', { mine: item.mine, noMine: !item.mine })",
      // a bare word is a state name, whatever its letters: `noTitle` and `mine` say different things
      "titleClass('o0.6.noTitle', { noTitle: !title })",
      // one token as a flag — adding a thing, not choosing between two (minotation's own example)
      "mne('dB f12', props.className, { cF00: isError, dN: !isOpen })",
      // a pair of plain words that are not tokens
      "listClass('', { mine: true, theirs: false })",
      // an object that is not a merge's argument at all
      'const options = { asFE: true, asFS: false };',
    ],
    invalid: [
      {
        code: 'bubbleClass({ asFE: item.mine, asFS: !item.mine })',
        errors: [
          {
            messageId: 'pair',
            data: {
              first: 'asFE',
              second: 'asFS',
            },
          },
        ],
      },
      {
        code: "mne('dF', { dN: closed, dB: open })",
        errors: [
          {
            messageId: 'pair',
          },
        ],
      },
      {
        code: 'chipClass({ bgF00: error, bg0F0: ok })',
        errors: [
          {
            messageId: 'pair',
          },
        ],
      },
    ],
  },
);
