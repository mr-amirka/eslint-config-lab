'use strict';
const fs = require('node:fs');
const path = require('node:path');

/** The one name a component folder's own file has (17-view-components.md §17.15). */
const INDEX = 'index.tsx';

/** The suffix every TSX file carries. */
const TSX = '.tsx';

/** A component's name starts a capital and holds no dash — `LeftColumn`, `MessageRow`; `levelMenuActions` is not one. */
const COMPONENT_NAME = /^[A-Z][A-Za-z0-9]*$/;

/** JSX — what makes a function a component in this rule's eyes. */
const JSX = /^JSX/;

/** An identifier node's type, as the parser names it. */
const IDENTIFIER = 'Identifier';

/** The calls that wrap a component's body without making it something else: `memo(...)`, `forwardRef(...)`. */
const WRAPPERS = [
  'memo',
  'forwardRef',
];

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

/** The function a value node is: itself, or the argument of a call that wraps one — `memo(function Body() {})`. */
function functionOf(node) {
  if (!node) {
    return undefined;
  }
  if (node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression') {
    return node;
  }
  if (node.type === 'CallExpression') {
    const callee = node.callee;
    const name = callee.type === IDENTIFIER ? callee.name : (callee.property && callee.property.name);
    if (WRAPPERS.includes(name)) {
      return functionOf(node.arguments[0]);
    }
  }
  return undefined;
}

/** The name a declaration gives its component — `undefined` when it is no component (no function, no JSX). */
function componentNameOf(declaration) {
  if (!declaration) {
    return undefined;
  }
  if (declaration.type === 'FunctionDeclaration') {
    const name = declaration.id && declaration.id.name;
    return name !== undefined && name !== null && hasJsx(declaration.body) ? name : undefined;
  }
  if (declaration.type === 'VariableDeclaration') {
    for (const declarator of declaration.declarations) {
      if (declarator.id.type !== IDENTIFIER) {
        continue;
      }
      const fn = functionOf(declarator.init);
      if (fn !== undefined && hasJsx(fn.body)) {
        return declarator.id.name;
      }
    }
  }
  return undefined;
}

/** Parses a sibling file — this rule's one look outside the file it is given (a folder's own `index.tsx`). */
const {
  parse,
} = require('@typescript-eslint/parser');

/** What each folder's `index.tsx` is, once read: `true` when it is the folder's component, `false` for a barrel. */
const folders = new Map();

/** Every component a file exports, default exports included. */
function exportedComponents(program) {
  const names = [];
  for (const node of program.body) {
    let declaration;
    if (node.type === 'ExportNamedDeclaration') {
      declaration = node.declaration;
    } else if (node.type === 'ExportDefaultDeclaration') {
      declaration = node.declaration;
    } else {
      continue;
    }
    const name = componentNameOf(declaration);
    if (name !== undefined) {
      names.push(name);
    }
  }
  return names;
}

/** Is this folder's own file the folder's component — `ChatsPage/index.tsx` exporting `ChatsPage`? */
function isComponentFolder(dir, folder) {
  if (folders.has(dir)) {
    return folders.get(dir);
  }
  const own = path.join(dir, INDEX);
  let answer = false;
  if (fs.existsSync(own)) {
    try {
      const program = parse(fs.readFileSync(own, 'utf8'), {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: {
          jsx: true,
        },
      });
      answer = exportedComponents(program).includes(folder);
    } catch {
      // A file that does not parse is the parser's report, not this rule's: its folder stays unknown, and nothing here
      // depends on a broken file.
      answer = false;
    }
  }
  folders.set(dir, answer);
  return answer;
}

/**
 * 17-view-components.md §17.15: a component is a folder, named after the component, and its own file is the folder's
 * `index.tsx`. Two things follow, and both are checkable from the file the linter is given:
 *
 * - the folder's component **carries the folder's name** — `ChatsPage/LeftColumn/index.tsx` exports `LeftColumn`, never
 *   `CatalogColumn` (a part that kept the name of where it was before it moved);
 * - a component **beside** the folder's own one is a folder of its own: `LevelScreen/LevelPlay.tsx` becomes
 *   `LevelScreen/LevelPlay/index.tsx` — deeper into the parent's hierarchy, where the tree reads as the component tree.
 *
 * A kind's folder (`L0/Button/`) is not touched: its `index.ts` (not `.tsx`) exports several versions, and a version is a
 * file of the kind, not a component with a folder of its own. **A folder is one only when its `index.tsx` is its
 * component** — exports the component named after the folder. A folder of modules with a barrel (`navigation/index.tsx`
 * exporting `./nav` and `./NavigationHost`) is a folder of *modules*: its parts stay files, and this rule leaves them be
 * (the owner's tree, 2026-12-10 — the first version of this rule took any `index.tsx` for a component and reported a
 * barrel's neighbours).
 *
 * @example
 * // ❌ src/NodesPage/LeftColumn/index.tsx — the folder is LeftColumn, the component is CatalogColumn
 * // ❌ src/LevelScreen/LevelPlay.tsx — beside the page's index.tsx
 *
 * // ✅ src/ChatsPage/RightColumn/Body/Thread/MessageRow/index.tsx
 */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'A component is a folder named after it, and its parts are folders under it (17-view-components.md §17.15)',
    },
    schema: [],
    messages: {
      name: 'The folder is `{{folder}}` and its component is `{{name}}` — a component carries its folder\'s name (17-view-components.md §17.15).',
      beside: '`{{file}}` is a component beside the folder\'s own one — a part of `{{folder}}` is a folder under it: move it to `{{target}}` (17-view-components.md §17.15).',
    },
  },
  create(context) {
    const filename = context.filename || context.getFilename();
    if (!filename.endsWith(TSX)) {
      return {};
    }
    const folder = path.basename(path.dirname(filename));
    const isIndex = path.basename(filename) === INDEX;

    return {
      Program(program) {
        const names = exportedComponents(program);
        if (names.length === 0) {
          return;
        }
        if (isIndex) {
          for (const name of names) {
            if (COMPONENT_NAME.test(name) && name !== folder) {
              context.report({
                node: program,
                messageId: 'name',
                data: {
                  folder,
                  name,
                },
              });
            }
          }
          return;
        }
        const dir = path.dirname(filename);
        if (!isComponentFolder(dir, folder)) {
          return;
        }
        for (const name of names) {
          if (!COMPONENT_NAME.test(name)) {
            continue;
          }
          context.report({
            node: program,
            messageId: 'beside',
            data: {
              file: path.basename(filename),
              folder,
              target: `${name}/${INDEX}`,
            },
          });
        }
      },
    };
  },
};
