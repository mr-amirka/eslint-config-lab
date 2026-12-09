'use strict';
const {
  RuleTester,
} = require('eslint');
const rule = require('../rules/page-holds-no-state.cjs');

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
  'page-holds-no-state', rule, {
    valid: [
      // a page composes; the text is the column's
      'export function ChatsPage(props) { return <Frame><LeftColumn chatId={props.route.params.chatId} /></Frame>; }',
      // the address's binding is the page's own work
      'export function ChatsPage(props) { useEffect(() => { void service.open(props.route.params.chatId); }, [props]); return <Frame />; }',
      // a subscription in a part of the page, not in the page
      'export function LeftColumn(props) { const chats = useUnit(service.$chats); return <div>{chats.length}</div>; }',
      // a name that does not end in `Page` is not a page: a screen keeps its own state
      'export function LevelScreen() { const [open, setOpen] = useState(false); return <div onClick={() => setOpen(true)} />; }',
      // a factory named in camelCase is no page
      'export function createPage() { const [open] = useState(false); return <div />; }',
      // a page that returns no JSX: a helper the routes import, not a component
      'export function routePage() { useState(0); return 1; }',
    ],
    invalid: [
      {
        code: 'export function ChatsPage() { const [words, setWords] = useState(""); return <Frame words={words} onChange={setWords} />; }',
        errors: [
          {
            messageId: 'state',
            data: {
              hook: 'useState',
              page: 'ChatsPage',
            },
          },
        ],
      },
      {
        // a subscription is state the page does not own
        code: 'export const NodesPage = () => { const nodes = useUnit(catalog.$nodes); return <Frame nodes={nodes} />; };',
        errors: [
          {
            messageId: 'state',
            data: {
              hook: 'useUnit',
              page: 'NodesPage',
            },
          },
        ],
      },
      {
        // every hook that holds or subscribes, each its own report
        code: 'export function ChatsPage() { const [a] = useState(1); const b = useSyncExternalStore(s, g); return <Frame a={a} b={b} />; }',
        errors: [
          {
            messageId: 'state',
            data: {
              hook: 'useState',
              page: 'ChatsPage',
            },
          },
          {
            messageId: 'state',
            data: {
              hook: 'useSyncExternalStore',
              page: 'ChatsPage',
            },
          },
        ],
      },
    ],
  },
);
