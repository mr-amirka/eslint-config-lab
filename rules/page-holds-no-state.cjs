'use strict';

/** An identifier node's type, as the parser names it. */
const IDENTIFIER = 'Identifier';

/** JSX — what makes a function a component in this rule's eyes. */
const JSX = /^JSX/;

/** The hooks a page does not call: a value it held or subscribed to would re-render the page and every part under it. */
const HOOKS = [
  'useState',
  'useReducer',
  'useUnit',
  'useStore',
  'useSyncExternalStore',
];

/** A page's name — `ChatsPage`, `NodesPage`; `LevelScreen` is a screen and keeps its own state. */
const PAGE = /^[A-Z][A-Za-z0-9]*Page$/;

/** Is the node, or anything under it, JSX? */
function hasJsx(node, seen) {
  if (!node || typeof node.type !== 'string') {
    return false;
  }
  if (JSX.test(node.type)) {
    return true;
  }
  const visited = seen || new Set();
  if (visited.has(node)) {
    return false;
  }
  visited.add(node);
  for (const key of Object.keys(node)) {
    if (key === 'parent') {
      continue;
    }
    const child = node[key];
    if (Array.isArray(child)) {
      if (child.some((item) => hasJsx(item, visited))) {
        return true;
      }
    } else if (hasJsx(child, visited)) {
      return true;
    }
  }
  return false;
}

/**
 * 17-view-components.md §17.16 (frontend-state.md § 2): **a page is a composition, not a component with state**. A value
 * a page held in `useState` — the search's text, a tab — re-renders the page and every column under it on each keystroke;
 * a value it read with `useUnit` re-renders them on every change of the store. Both belong to the part that shows the
 * value, which is the smallest part that needs it, and a `memo` boundary above it stops the rest.
 *
 * What a page keeps: the address's binding (`useEffect` over `route`) and the composition of its columns.
 *
 * @example
 * // ❌ src/ChatsPage/index.tsx — every keystroke re-renders both columns
 * export function ChatsPage(props: TPageProps) {
 *   const [words, setWords] = useState('');
 *
 * // ✅ the page composes; `LeftColumn` holds the text
 * export function ChatsPage(props: TPageProps) {
 *   return <Frame><LeftColumn chatId={props.route.params.chatId} /></Frame>;
 */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'A page holds no state: state lives in the smallest part that shows it (17-view-components.md §17.16)',
    },
    schema: [],
    messages: {
      state: '`{{hook}}` in a page — `{{page}}` re-renders every part it composes. The value belongs to the part that shows it (17-view-components.md §17.16, frontend-state.md § 2).',
    },
  },
  create(context) {
    /** A component's function body, once its own name is known to be a page's. */
    const checkBody = (fn, page) => {
      const walk = (node) => {
        if (!node || typeof node.type !== 'string') {
          return;
        }
        if (node.type === 'CallExpression' && node.callee.type === IDENTIFIER && HOOKS.includes(node.callee.name)) {
          context.report({
            node: node.callee,
            messageId: 'state',
            data: {
              hook: node.callee.name,
              page,
            },
          });
        }
        for (const key of Object.keys(node)) {
          if (key === 'parent') {
            continue;
          }
          const child = node[key];
          if (Array.isArray(child)) {
            child.forEach(walk);
          } else {
            walk(child);
          }
        }
      };
      walk(fn.body);
    };
    const checkFunction = (node) => {
      const name = node.id && node.id.name;
      if (name && PAGE.test(name) && hasJsx(node.body)) {
        checkBody(node, name);
      }
    };
    return {
      FunctionDeclaration: checkFunction,
      VariableDeclarator(node) {
        if (node.id.type !== IDENTIFIER || !PAGE.test(node.id.name)) {
          return;
        }
        const init = node.init;
        if (!init || (init.type !== 'ArrowFunctionExpression' && init.type !== 'FunctionExpression')) {
          return;
        }
        checkBody(init, node.id.name);
      },
    };
  },
};
