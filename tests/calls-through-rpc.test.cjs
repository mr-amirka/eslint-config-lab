'use strict';
const {
  RuleTester,
} = require('eslint');
const tsparser = require('@typescript-eslint/parser');
const rule = require('../rules/calls-through-rpc.cjs');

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
  'calls-through-rpc', rule, {
    valid: [
      // a map asked by an id outside any handler, of a value not parsed
      'function find(user) { return users.get(user.id); }',
      // a handler of another event
      "socket.on('close', (event) => pending.delete(event.id));",
      // a handler asking by another key
      "socket.on('data', (chunk) => store.get(chunk.user));",
      // a parsed value asked by another key, a map asked by a computed key
      'const reply = JSON.parse(line); pending.get(reply.key);',
      "socket.on('message', (event) => pending.get(event['id'], 1));",
      // a name declared as no function, a listener with no function
      "const onData = 1; socket.on('data', onData);",
      "socket.on('data');",
      "attachEvent(worker, 'message');",
      // a call of no member
      "socket.on('message', (event) => get(event.id));",
      // a name never declared
      "socket.on('data', handler); function other() { pending.get(event.id); }",
      // a parsed value not by JSON
      'const reply = YAML.parse(line); pending.get(reply.id);',
      // an event's name not written as a string, an assignment not to an on-property
      'socket.on(name, (event) => pending.get(event.id));',
      'worker.handler = (event) => pending.get(event.id);',
      'worker.on = (event) => pending.get(event.id);',
      // a listener that is no function: a call's result, a name with no declaration of its own
      "socket.on('data', makeHandler()); function f() { socket.on('data', arguments); }",
      // a name declared with no value yet
      "let onData; socket.on('data', onData);",
    ],
    invalid: [
      {
        // a reply parsed from a line, matched to the waiting call
        code: 'const read = lines((line) => { const answer = JSON.parse(line); const call = waiting.get(answer.id); waiting.delete(answer.id); });',
        errors: [
          ...COPY,
          ...COPY,
        ],
      },
      {
        // parsed in place
        code: 'calls.get(JSON.parse(text).id);',
        errors: COPY,
      },
      {
        // a worker's message, structured — no JSON
        code: 'worker.onmessage = (event) => { calls.delete(event.data.id); };',
        errors: COPY,
      },
      {
        // a handler declared by name, then given
        code: "const onMessage = function (event) { pending.has(event.id); }; port.addEventListener('message', onMessage);",
        errors: COPY,
      },
      {
        code: "function onLine(reply) { pending.get(reply.id); } attachEvent(socket, 'line', onLine);",
        errors: COPY,
      },
    ],
  },
);

// TypeScript's wrappers change nothing of the value: `JSON.parse(line) as TAnswer`, `reply!.id`.
new RuleTester({
  languageOptions: {
    parser: tsparser,
  },
}).run(
  'calls-through-rpc (TypeScript)', rule, {
    valid: ['const user = load() as TUser; users.get(user.id);'],
    invalid: [
      {
        code: 'const answer = JSON.parse(line) as TAnswer; waiting.get(answer!.id);',
        errors: COPY,
      },
      {
        code: 'const answer = JSON.parse(line) satisfies TAnswer; (waiting as TMap).delete(answer.id);',
        errors: COPY,
      },
    ],
  },
);
