# eslint-config-lab

[Русская версия](./README.ru.md)

The lab's lint rules in one place (LAB D-013): the parts of `coding.md`, `subscriptions.md` and `auto-polish.md` that a
linter can check, and the lab's own rules for what no ready-made plugin checks. Every project takes them instead of
copying rules.

## Install

From GitHub, at a fixed commit (LAB D-014) — the same inside the lab and in a project's CI. Needs ESLint 10 (the
lab's one version: an older ESLint doesn't know some recommended rules, and an unknown rule fails the whole config).

```json
"devDependencies": {
  "eslint-config-lab": "github:mr-amirka/eslint-config-lab#<commit>"
}
```

## Use

```js
// eslint.config.mjs
import lab from 'eslint-config-lab';
import globals from 'globals';

export default [
  { ignores: ['dist/**', 'coverage/**'] },
  ...lab({
    files: ['src/**/*.{ts,tsx}'],
    globals: globals.browser,
    react: true,
    hotPaths: ['src/parser/**'],
  }),
  // the project's own additions only
];
```

| Option | Default | What it does |
|--------|---------|--------------|
| `files` | `['**/*.{ts,tsx,js,mjs,cjs}']` | the files the rules apply to |
| `globals` | `{}` | the environment's globals (`globals.browser`, `globals.node`, `globals.jest`…) |
| `react` | `false` | React's hook rules, as errors |
| `hotPaths` | — | files where `coding.md` §6.2 holds strictly: a loop's variables are declared before the loop |

Tests (`tests/`, `__tests__/`, `*.test.*`, `*.spec.*`) may use timers directly and `require()` (Jest's fresh module
instance); CommonJS files may `require()`.

An unknown option or a wrong value is an error at once, with the nearest valid name ("did you mean") and the list of
valid ones (`api-input-validation.md`).

## What it checks

| Rule | Convention |
|------|------------|
| one property / argument (3+) / parameter (3+) per line; **arrays of 2+ elements — one element per line**, destructuring too | `coding.md` §6.7, LAB D-013, D-014 |
| `lab/specifier-newline` — every name in an `import` / `export … from` `{}` on its own line, a single one included (auto-fixed) | `coding.md` §6.7 |
| one statement per line | `coding.md` §6.7 |
| JSX: every attribute on its own line, a single one included; the closing bracket on the line's indent; `lab/jsx-child-newline` — every child on its own line, a line of text being one child (`Показано {a} из {b}`, an element inside the text included), except one line of an element without attributes written on one line (`<Local>{LEX_APP_TITLE}</Local>`); its fix inserts line breaks only, never `{' '}`; `lab/jsx-child-curly-newline` — a multi-line child's `{` and `}` on their own lines (all auto-fixed) | `coding.md` §6.7, LAB D-034 (point 4: a line of text) |
| named exports only — no `export default`; tool configs (`*.config.*`, `.*rc.*`) and minotation presets (`*.mn.ts`) are exempt | `coding.md` §6.7 |
| `if` / `else` / `for` / `while` always with a block | `coding.md` §6.8 |
| unused names are errors (`_name` — unused on purpose; props dropped with a rest are fine) | `auto-polish.md`, LAB D-012 |
| no direct `addEventListener` / `setTimeout` / `setInterval` / `requestAnimationFrame` | `subscriptions.md` §6 |
| `lab/no-length-in-loop-condition` — `.length` / `.size` in a loop's condition (allowed when the loop changes that collection) | `coding.md` §6.2 / §6.3 |
| `lab/no-repeated-comparison` — the same comparison twice in one function (allowed when what it reads changes; the build mode — `process.env.NODE_ENV` — is written out at each check, lab D-023) | `coding.md` §6.3 |
| `lab/no-token-variants-in-flags` — a flags object of `mne` / a `…Class` function with two keys of one token kind (`{ asFE: mine, asFS: !mine }`): a flag is a **state name**, the tokens are written once with their state (`'asFE.mine asFS.noMine'`) and the flags carry the states (`{ mine, noMine: !mine }`) | `coding.md` §17.7; minotation `mne`; the owner, 2026-12-06 |
| `lab/props-destructured-once` — a component (a function rendering JSX, its options in a parameter named `props`) that reads one prop more than once: destructure it at the top; a prop read once stays `props.x`, a nested function declaring its own `props` keeps its reads | `coding.md` §8.5, §6.3; the owner, 2026-12-06 |
| `lab/component-per-folder` — a component whose name is not its folder's (`NodesPage/LeftColumn/index.tsx` exporting `CatalogColumn`), or a `.tsx` component beside the folder's own `index.tsx` (`LevelScreen/LevelPlay.tsx`): a component is a folder named after it, its parts are folders under it. A kind's folder (`L0/Button/` with `index.ts` and its versions) is not one — only a folder with a component is | `coding.md` §17.15; the owner, 2026-12-09 |
| `lab/page-holds-no-state` — `useState` / `useReducer` / `useUnit` / `useStore` / `useSyncExternalStore` in a component named `*Page`: a page binds the address and composes its parts; state lives in the smallest part that shows it | `coding.md` §17.16; the owner, 2026-12-09 |
| `lab/declare-before-loop` — in `hotPaths`: a variable declared inside a loop's body | `coding.md` §6.2 |
| `lab/no-repeated-string` — a string value 3+ times in a module (module names, keys, types, JSX attributes, `typeof` results, a build mode compared with `process.env.NODE_ENV` aren't values; an empty or one-character string — `' '`, `','`, an emoji — doesn't count, lab D-037); **on by default since 0.3.0** (lab D-017.3), off in tests | `coding.md` §1, §18.4; LAB D-017, D-037 |
| `lab/dev-only-checks` — a check of options (`schema.parse(value, where)` — its second argument a "where": a string, a template, a name holding `where`) outside a `process.env.NODE_ENV !== 'production'` branch; a schema built when its module loads (from a `…/schema` import, without a pure annotation); a guard with `typeof process` — a bundler leaves it in and a browser skips the check, fixed automatically to `process.env.NODE_ENV` alone (LAB D-051). A check of data that arrives at run time stays — with a disable comment and its reason. Off in tests | `api-input-validation.md`; LAB D-023, D-051 |
| `lab/options-through-schema` — an options object checked by hand: a call of `assertKnownOptions` (removed from fundamentool), an `if` that asks the kind of a member of `options` / `opts` / `config` / `settings` (`typeof`, `?.`, `Array.isArray`) and throws or calls a helper named for failing (`fail(…)`, `throw…`, `raise…`). Checked through `fundamentool/schema` instead — `object({ … }).parse(options, where)`. Off in tests (since 0.6.0) | `api-input-validation.md`; LAB D-073 |
| The standard tools' copies — the shape each hand-written one takes (`fundamentals-first.md` § 1a's "—" rows; since 0.7.0): `lab/queue-through-keyed-queue` — a map's entry set to a promise chained on the same entry (`queues.set(key, queues.get(key).then(run))`) → `keyedQueue`; `lab/calls-through-rpc` — a map asked by a message's `id`, the message parsed from text (`JSON.parse`) or the map asked in a message's handler (`.on('message' \| 'data' \| 'line')`, `.onmessage`, `attachEvent`) → `fundamentool/rpc`; `lab/lines-through-line-decoder` — a text cut at a line break (`.split('\n')`, `.indexOf('\n')`) in a stream's `data` handler or beside its own `StringDecoder` → `LineDecoder` (a buffer cut at the newline's byte is not reported); `lab/did-you-mean-through-nearest-known` — a function named `levenshtein` / `editDistance` / `damerau…`, or `distance` taking the least of three → `nearestKnown`; `lab/describe-through-describe-value` — `` `${typeof x} ${JSON.stringify(x)}` `` → `describeValue`. A handler given by name is followed to its declaration. The tool's own module carries a disable comment with its reason. The calls, lines and value rules are off in tests | `fundamentals-first.md` § 1a; LAB D-076 point 4 |
| `lab/schema-texts-through-i18n` — in a module that imports a text set (`fundamentool/i18n`, `./i18n`), a text written in place as `.describe(…)`'s or `custom(…)`'s message: it is a key, `text.t(K.…)`. A library with no set keeps English messages (LAB D-076 point 1). Off in tests | `i18n.md`; LAB D-025, D-076 point 4 |
| `react-hooks/rules-of-hooks`, `react-hooks/exhaustive-deps` — with `react: true` | — |
| ESLint's and typescript-eslint's recommended rules, with the lab's exceptions (`arguments`, `x && y()`, TS overloads, `require` in CommonJS) | `coding.md` §6.1 |

Where the rules came from: the lab's projects each had a copy; `lab/specifier-newline` and the named-exports check come
from affiliate, one statement per line and the loop declarations from minotation and trading.

## Tests

`pnpm test` — the rules with ESLint's `RuleTester`; the config in a separate Node process (Jest can't load the
ES-module plugins it requires). `pnpm lint` — the package checks itself with its own rules.
