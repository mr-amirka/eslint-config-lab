'use strict';
const {
  RuleTester,
} = require('eslint');
const rule = require('../rules/props-destructured-once.cjs');

const tester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: {
      ecmaFeatures: {
        jsx: true,
      },
    },
  },
});

tester.run(
  'props-destructured-once', rule, {
    valid: [
      // read once — a name for one read is a needless alias (§6.2)
      'function Header(props) { return <div className={props.className}>{props.children}</div>; }',
      // destructured at the top: the reads are of locals now
      'function Header(props) { const { title } = props; return <h1 title={title} data-x={title} />; }',
      // a handler's own `props` is another function's business
      'function List(props) { const onClick = (props) => <b>{props.id}</b>; return <div>{props.items.length}{onClick(props)}</div>; }',
      // not a component: no JSX
      'function measure(props) { return props.width + props.width; }',
      // a write is not a read
      'function Row(props) { props.value = 1; return <i>{props.value}</i>; }',
      // another object with props' name inside
      'function Row(other) { return <i>{other.a}{other.a}</i>; }',
    ],
    invalid: [
      {
        code: 'function Splash(props) { return <div data-status={props.onRetry ? 1 : 0}>{props.onRetry ? <F onRetry={props.onRetry} /> : null}</div>; }',
        errors: [
          {
            messageId: 'twice',
            data: {
              name: 'onRetry',
              count: 3,
            },
          },
        ],
      },
      {
        // a read inside a nested arrow is the component's read too
        code: 'const Row = (props) => <i onClick={() => props.close(props.id)}>{props.close}</i>;',
        errors: [
          {
            messageId: 'twice',
            data: {
              name: 'close',
              count: 2,
            },
          },
        ],
      },
      {
        // a computed string key counts as the same prop
        code: 'function Row(props) { return <i title={props[\'title\']}>{props.title}</i>; }',
        errors: [
          {
            messageId: 'twice',
            data: {
              name: 'title',
              count: 2,
            },
          },
        ],
      },
    ],
  },
);
