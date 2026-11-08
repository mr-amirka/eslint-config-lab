'use strict';
const {
  RuleTester,
} = require('eslint');
const rule = require('../rules/describe-through-describe-value.cjs');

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
  'describe-through-describe-value', rule, {
    valid: [
      // the tool
      'const message = `got ${describeValue(value)}`;',
      // a kind alone, a text alone, of two values
      'const message = `got ${typeof value}`;',
      'const message = `got ${JSON.stringify(value)}`;',
      'const message = `${typeof a} ${JSON.stringify(b)}`;',
      // a call that shows no value, with no argument
      'const message = `${typeof a} ${JSON.parse(a)} ${String()} ${Number(a)} ${JSON.stringify()}`;',
      'const message = `${typeof a} ${Text.stringify(a)} ${JSON[name](a)}`;',
    ],
    invalid: [
      {
        code: 'const message = `${typeof value} ${JSON.stringify(value)}`;',
        errors: COPY,
      },
      {
        code: 'const message = `expects a string, got ${typeof options.url} ${String(options.url)}`;',
        errors: COPY,
      },
    ],
  },
);
