'use strict';
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const {
  RuleTester,
} = require('eslint');
const rule = require('../rules/component-per-folder.cjs');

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

/**
 * A directory named as the folder under test, holding the files given — the rule reads the disk to know whether a folder
 * has a component of its own, and its name to compare the component's against.
 */
function folder(name, files) {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lab-folders-')), name);
  fs.mkdirSync(dir);
  for (const file of files) {
    fs.writeFileSync(path.join(dir, file), '');
  }
  return dir;
}

const COLUMN = folder('LeftColumn', [
  'index.tsx',
  'ChatList.tsx',
]);
const ALONE = folder('LeftColumn', ['index.tsx']);
const KIND = folder('Button', [
  'index.ts',
  'ButtonPrimary.tsx',
]);
const FLAT = folder('ui', [
  'Frame.tsx',
  'Column.tsx',
]);
/** A folder of modules: its `index.tsx` is a barrel, so its parts stay files (the owner's tree, 2026-12-10). */
const BARREL = folder('navigation', [
  'index.tsx',
  'NavigationHost.tsx',
]);
fs.writeFileSync(path.join(BARREL, 'index.tsx'), 'export * from "./nav";\nexport * from "./NavigationHost";');
fs.writeFileSync(path.join(COLUMN, 'index.tsx'), 'export function LeftColumn() { return <div />; }');
fs.writeFileSync(path.join(ALONE, 'index.tsx'), 'export function LeftColumn() { return <div />; }');

tester.run(
  'component-per-folder', rule, {
    valid: [
      // the folder's component carries the folder's name
      {
        filename: path.join(ALONE, 'index.tsx'),
        code: 'export function LeftColumn() { return <div />; }',
      },
      // wrapped in `memo`, still the folder's own name
      {
        filename: path.join(ALONE, 'index.tsx'),
        code: 'export const LeftColumn = memo(function LeftColumn() { return <div />; });',
      },
      // a builder beside the folder's component is no component: camelCase, and it is not the rule's business
      {
        filename: path.join(COLUMN, 'levelMenuActions.tsx'),
        code: 'export function levelMenuActions() { return <div />; }',
      },
      // a folder of modules: its `index.tsx` is a barrel, not a component — its parts stay files
      {
        filename: path.join(BARREL, 'NavigationHost.tsx'),
        code: 'export const NavigationHostRender = () => <div />;',
      },
      // a kind's folder: `index.ts` exports versions, and a version is a file of the kind, not a component folder
      {
        filename: path.join(KIND, 'ButtonPrimary.tsx'),
        code: 'export function ButtonPrimary() { return <button />; }',
      },
      // files of a flat folder without a component of its own — `ui/Frame.tsx` beside `ui/Column.tsx`
      {
        filename: path.join(FLAT, 'Frame.tsx'),
        code: 'export function Other() { return <div />; }',
      },
      // an index.tsx that exports no component (a factory of windows, a table)
      {
        filename: path.join(ALONE, 'index.tsx'),
        code: 'export function createWindows() { return 1; }',
      },
      // not TSX at all
      {
        filename: path.join(COLUMN, 'helpers.ts'),
        code: 'export function helper() { return 1; }',
      },
    ],
    invalid: [
      {
        // the component kept the name of where it was before the move
        filename: path.join(ALONE, 'index.tsx'),
        code: 'export function CatalogColumn() { return <div />; }',
        errors: [
          {
            messageId: 'name',
            data: {
              folder: path.basename(ALONE),
              name: 'CatalogColumn',
            },
          },
        ],
      },
      {
        // a component beside the folder's own one is a folder under it
        filename: path.join(COLUMN, 'ChatList.tsx'),
        code: 'export function ChatList() { return <div />; }',
        errors: [
          {
            messageId: 'beside',
            data: {
              file: 'ChatList.tsx',
              folder: path.basename(COLUMN),
              target: 'ChatList/index.tsx',
            },
          },
        ],
      },
      {
        // two components in one folder's own file: the second one has nowhere to be named from
        filename: path.join(ALONE, 'index.tsx'),
        code: 'export function LeftColumn() { return <div />; }\nexport function ColumnHeader() { return <div />; }',
        errors: [
          {
            messageId: 'name',
            data: {
              folder: path.basename(ALONE),
              name: 'ColumnHeader',
            },
          },
        ],
      },
    ],
  },
);
