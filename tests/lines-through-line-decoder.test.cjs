'use strict';
const {
  RuleTester,
} = require('eslint');
const rule = require('../rules/lines-through-line-decoder.cjs');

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
  'lines-through-line-decoder', rule, {
    valid: [
      // a whole text cut into lines
      "const lines = text.split('\\n');",
      "stream.on('end', () => all.split('\\n'));",
      // a chunk cut at another separator
      "stream.on('data', (chunk) => chunk.split(','));",
      // a buffer cut at the newline's byte: a handshake's first line (no character is split)
      "socket.on('data', (chunk) => { const end = held.indexOf(0x0a); });",
      // a pattern that is no line break, a cut with no argument
      "stream.on('data', (chunk) => chunk.split(/,/));",
      "stream.on('data', (chunk) => chunk.split());",
      // a decoder in another function than the cut
      "function make() { return new StringDecoder('utf8'); } function cut(text) { return text.indexOf('\\n'); }",
    ],
    invalid: [
      {
        code: "stream.on('data', (chunk) => { for (const line of chunk.toString().split('\\n')) { handle(line); } });",
        errors: COPY,
      },
      {
        // a pattern, a handler given by name
        code: "const onData = (chunk) => chunk.toString().split(/\\r?\\n/); stream.once('data', onData);",
        errors: COPY,
      },
      {
        // the feeder of lines with its own decoder, attached elsewhere
        code: "function lines(onLine) { const decoder = new StringDecoder('utf8'); let held = ''; return (chunk) => { held += decoder.write(chunk); let end = held.indexOf('\\n'); }; }",
        errors: COPY,
      },
    ],
  },
);
