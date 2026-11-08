'use strict';
const {
  RuleTester,
} = require('eslint');
const rule = require('../rules/schema-texts-through-i18n.cjs');

const tester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

const LITERAL = [
  {
    messageId: 'literal',
  },
];
const SET = "import { K, text } from '../i18n';\n";

tester.run(
  'schema-texts-through-i18n', rule, {
    valid: [
      // a key of the set
      `${SET}const SIZE = number().describe(text.t(K.expected.bytes));`,
      `${SET}const PORT = custom(isPort, text.t(K.expected.port));`,
      // a library with no set: its messages stay English (lab D-076 point 1)
      "import { number } from 'fundamentool/schema';\nconst SIZE = number().describe('bytes');",
      // a describe of no text, a custom with no message, a test's describe
      `${SET}const SIZE = number().describe(NAME); const PORT = custom(isPort); describe('a suite', run);`,
      // another module of the same name
      "import { K } from './i18nKeys';\nconst SIZE = number().describe('bytes');",
    ],
    invalid: [
      {
        code: `${SET}const SIZE = number().describe('bytes — a whole number');`,
        errors: LITERAL,
      },
      {
        code: "import { createI18n } from 'fundamentool/i18n';\nconst PORT = custom(isPort, `a port, 1–${MAX}`);",
        errors: LITERAL,
      },
      {
        code: "import { text } from './i18n/index.ts';\nconst A = number().describe('a'); const B = string().describe('b');",
        errors: [
          ...LITERAL,
          ...LITERAL,
        ],
      },
    ],
  },
);
