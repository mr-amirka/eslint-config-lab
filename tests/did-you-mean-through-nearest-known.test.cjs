'use strict';
const {
  RuleTester,
} = require('eslint');
const rule = require('../rules/did-you-mean-through-nearest-known.cjs');

const tester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

const COPY = [
  {
    messageId: 'copy',
  },
];

tester.run(
  'did-you-mean-through-nearest-known', rule, {
    valid: [
      // a geometric distance
      'function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }',
      'const distance = (a, b) => Math.min(a, b);',
      // the tool used
      'const nearest = nearestKnown(key, known);',
      // a function with no name, a name of another job
      '[1].map(function () { return Math.min(1, 2, 3); });',
      'function cost(a, b) { return Math.min(a, b, 1); }',
      // a min of another object
      'function distance(a, b) { return Calc.min(a, b, 1); }',
      'function distance(a, b) { return Math[pick](a, b, 1); }',
      'function distance(a, b) { return min(a, b, 1); }',
      // a method named by a computed key
      "const table = { ['levenshtein']() {} };",
    ],
    invalid: [
      {
        code: 'function levenshtein(a, b) { return 0; }',
        errors: COPY,
      },
      {
        // the copy eslint-config-lab holds: the least of three in its step
        code: 'function distance(a, b) { for (let i = 1; i < a.length; i++) { current[i] = Math.min(previous[i] + 1, current[i - 1] + 1, previous[i - 1]); } }',
        errors: COPY,
      },
      {
        code: 'const editDistance = (a, b) => 0;',
        errors: COPY,
      },
      {
        code: 'const tools = { damerauLevenshtein(a, b) { return 0; } };',
        errors: COPY,
      },
      {
        code: 'class Words { editDistance(a, b) { return 0; } }',
        errors: COPY,
      },
    ],
  },
);
