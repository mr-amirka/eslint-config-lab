'use strict';
const {
  RuleTester,
} = require('eslint');
const rule = require('../rules/queue-through-keyed-queue.cjs');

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
  'queue-through-keyed-queue', rule, {
    valid: [
      // a value set, no chain
      'cache.set(key, value);',
      // a promise kept by key, not chained on the map's own entry
      'cache.set(url, fetch(url).then((reply) => reply.json()));',
      // chained on another map's entry
      'queues.set(key, other.get(key).then(run));',
      // through the tool
      'queue.push(key, run);',
      // a set of one argument, a method not of a promise
      'flags.set(key);',
      'queues.set(key, (queues.get(key) ?? start).map(run));',
      // a computed member as the chain's step
      'queues.set(key, queues.get(key)[step](run));',
    ],
    invalid: [
      {
        code: 'queues.set(key, (queues.get(key) ?? Promise.resolve()).then(run));',
        errors: COPY,
      },
      {
        // a field of the instance, a chain of steps, a catch at its end
        code: 'class Writer { write(id) { this.chains.set(id, this.chains.get(id).then(() => save(id)).catch(log)); } }',
        errors: COPY,
      },
      {
        // the steps by their names in brackets
        code: "queues['set'](key, queues.get(key)['finally'](run));",
        errors: COPY,
      },
    ],
  },
);
