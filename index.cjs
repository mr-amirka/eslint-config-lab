'use strict';
// The lab's lint rules (LAB D-013): the parts of coding.md, subscriptions.md and auto-polish.md a linter can check,
// one copy for every project. A project spreads `lab()` into its flat config and adds only what is its own.
const tseslint = require('@typescript-eslint/eslint-plugin');
const tsparser = require('@typescript-eslint/parser');
const stylistic = require('@stylistic/eslint-plugin');
const js = require('@eslint/js');
const declareBeforeLoop = require('./rules/declare-before-loop.cjs');
const noLengthInLoopCondition = require('./rules/no-length-in-loop-condition.cjs');
const noRepeatedComparison = require('./rules/no-repeated-comparison.cjs');
const noRepeatedString = require('./rules/no-repeated-string.cjs');
const noTokenVariantsInFlags = require('./rules/no-token-variants-in-flags.cjs');
const propsDestructuredOnce = require('./rules/props-destructured-once.cjs');
const componentPerFolder = require('./rules/component-per-folder.cjs');
const pageHoldsNoState = require('./rules/page-holds-no-state.cjs');
const devOnlyChecks = require('./rules/dev-only-checks.cjs');
const optionsThroughSchema = require('./rules/options-through-schema.cjs');
const queueThroughKeyedQueue = require('./rules/queue-through-keyed-queue.cjs');
const callsThroughRpc = require('./rules/calls-through-rpc.cjs');
const linesThroughLineDecoder = require('./rules/lines-through-line-decoder.cjs');
const didYouMeanThroughNearestKnown = require('./rules/did-you-mean-through-nearest-known.cjs');
const describeThroughDescribeValue = require('./rules/describe-through-describe-value.cjs');
const schemaTextsThroughI18n = require('./rules/schema-texts-through-i18n.cjs');
const specifierNewline = require('./rules/specifier-newline.cjs');
const jsxChildCurlyNewline = require('./rules/jsx-child-curly-newline.cjs');
const jsxChildNewline = require('./rules/jsx-child-newline.cjs');

/** The severities a rule is set to. */
const ERROR = 'error';
const OFF = 'off';
/** The `@stylistic` option "with no exception". */
const ALWAYS = 'always';
/** A name starting with `_` is unused on purpose. */
const UNUSED_NAME = '^_';

const WHERE = 'eslint-config-lab';

/** The lab's own rules, as an ESLint plugin (`lab/…`). */
const plugin = {
  meta: {
    name: 'eslint-plugin-lab',
  },
  rules: {
    'declare-before-loop': declareBeforeLoop,
    'no-length-in-loop-condition': noLengthInLoopCondition,
    'no-repeated-comparison': noRepeatedComparison,
    'no-repeated-string': noRepeatedString,
    'no-token-variants-in-flags': noTokenVariantsInFlags,
    'props-destructured-once': propsDestructuredOnce,
    'component-per-folder': componentPerFolder,
    'page-holds-no-state': pageHoldsNoState,
    'dev-only-checks': devOnlyChecks,
    'options-through-schema': optionsThroughSchema,
    'queue-through-keyed-queue': queueThroughKeyedQueue,
    'calls-through-rpc': callsThroughRpc,
    'lines-through-line-decoder': linesThroughLineDecoder,
    'did-you-mean-through-nearest-known': didYouMeanThroughNearestKnown,
    'describe-through-describe-value': describeThroughDescribeValue,
    'schema-texts-through-i18n': schemaTextsThroughI18n,
    'specifier-newline': specifierNewline,
    'jsx-child-curly-newline': jsxChildCurlyNewline,
    'jsx-child-newline': jsxChildNewline,
  },
};

/** subscriptions.md §6: listeners and timers only through fundamentool's helpers. */
const SUBSCRIPTIONS = [
  ERROR,
  {
    selector: "CallExpression[callee.property.name='addEventListener']",
    message: 'Use attachEvent from fundamentool (subscriptions.md §1).',
  },
  {
    selector: 'CallExpression[callee.name=/^(setTimeout|setInterval|requestAnimationFrame)$/]',
    message: 'Use createTimeout / createInterval / createAnimationFrame / nextFrame from fundamentool (subscriptions.md §2).',
  },
];

/**
 * Files a tool requires a default export from (coding.md §6.7: the exception for tool configs): configs and minotation
 * presets (`*.mn.ts`, loaded by minotation's build plugins through their default export).
 */
const CONFIG_FILES = [
  '**/*.config.{js,cjs,mjs,ts,cts,mts}',
  '**/.*rc.{js,cjs,mjs}',
  '**/*.mn.{js,ts}',
];

/** CommonJS modules. */
const COMMONJS_FILES = ['**/*.{cjs,cts}'];

/** Tests — a cold path with its own needs. */
const TEST_FILES = [
  '**/tests/**',
  '**/__tests__/**',
  '**/*.test.*',
  '**/*.spec.*',
];

/**
 * The rules, by convention. ESLint's recommended set is `@eslint/js` 10's — the lab runs ESLint 10 everywhere
 * (`peerDependencies`): an older ESLint doesn't know some of its rules, and an unknown rule fails the whole config.
 */
const rules = {
  ...js.configs.recommended.rules,
  ...tseslint.configs.recommended.rules,

  // TypeScript checks undefined names itself; the base rule misreads TS syntax (typescript-eslint's advice).
  'no-undef': OFF,
  // TS overloads are not redeclarations.
  'no-redeclare': OFF,
  '@typescript-eslint/no-redeclare': ERROR,
  // coding.md §6.2: a placeholder value before a loop is overwritten on purpose (a stable hidden class).
  'no-useless-assignment': OFF,
  // coding.md: `x && y()` — the lab's terse conditional call.
  '@typescript-eslint/no-unused-expressions': OFF,
  // coding.md §6.1: `arguments` instead of rest parameters on hot paths.
  'prefer-rest-params': OFF,
  'prefer-spread': OFF,

  // auto-polish.md (LAB D-012): unused names fail; `_name` — unused on purpose; props dropped with a rest are fine.
  'no-unused-vars': OFF,
  '@typescript-eslint/no-unused-vars': [
    ERROR,
    {
      argsIgnorePattern: UNUSED_NAME,
      varsIgnorePattern: UNUSED_NAME,
      caughtErrorsIgnorePattern: UNUSED_NAME,
      ignoreRestSiblings: true,
    },
  ],

  // subscriptions.md §6.
  'no-restricted-syntax': SUBSCRIPTIONS,

  // coding.md §6.7: named exports only — `export default` lets one module be imported under any name. Tool configs
  // (`CONFIG_FILES`) are exempt.
  'no-restricted-exports': [
    ERROR,
    {
      restrictDefaultExports: {
        direct: true,
        named: true,
        defaultFrom: true,
        namedFrom: true,
        namespaceFrom: true,
      },
    },
  ],

  // coding.md §6.7: every element on its own line; one statement per line.
  '@stylistic/indent': [
    ERROR,
    2,
    {
      SwitchCase: 1,
    },
  ],
  '@stylistic/semi': [
    ERROR,
    ALWAYS,
  ],
  '@stylistic/quotes': [
    ERROR,
    'single',
    {
      avoidEscape: true,
    },
  ],
  '@stylistic/object-curly-newline': [
    ERROR,
    {
      ObjectExpression: {
        minProperties: 1,
      },
      ObjectPattern: {
        minProperties: 1,
      },
      ImportDeclaration: {
        minProperties: 1,
      },
      ExportDeclaration: {
        minProperties: 1,
      },
    },
  ],
  '@stylistic/object-property-newline': [
    ERROR,
    {
      allowAllPropertiesOnSameLine: false,
    },
  ],
  'lab/specifier-newline': ERROR,
  '@stylistic/function-paren-newline': [
    ERROR,
    {
      minItems: 3,
    },
  ],
  // LAB D-013: arrays of two or more elements — each element on its own line, destructuring too (LAB D-014); the
  // brackets break when the elements do.
  '@stylistic/array-bracket-newline': [
    ERROR,
    {
      multiline: true,
    },
  ],
  '@stylistic/array-element-newline': [
    ERROR,
    {
      minItems: 2,
    },
  ],
  '@stylistic/comma-dangle': [
    ERROR,
    'always-multiline',
  ],
  '@stylistic/no-trailing-spaces': ERROR,
  '@stylistic/max-statements-per-line': [
    ERROR,
    {
      max: 1,
    },
  ],
  // coding.md §6.7, LAB D-034: JSX — every attribute on its own line, a single one included; the closing bracket on the
  // line's indent, as `@stylistic/indent` puts it; every child on its own line, a line of text being one child
  // (`Показано {a} из {b}`, point 4), except one line of an element without attributes written on one line
  // (`<Local>{LEX_APP_TITLE}</Local>`); a multi-line child's braces on their own lines.
  '@stylistic/jsx-max-props-per-line': [
    ERROR,
    {
      maximum: 1,
      when: ALWAYS,
    },
  ],
  '@stylistic/jsx-first-prop-new-line': [
    ERROR,
    ALWAYS,
  ],
  '@stylistic/jsx-closing-bracket-location': [
    ERROR,
    'line-aligned',
  ],
  'lab/jsx-child-newline': ERROR,
  '@stylistic/jsx-curly-newline': [
    ERROR,
    {
      multiline: 'consistent',
      singleline: 'forbid',
    },
  ],
  'lab/jsx-child-curly-newline': ERROR,

  // coding.md §6.8: if / else / for / while — always with a block.
  curly: [
    ERROR,
    'all',
  ],
  '@stylistic/brace-style': [
    ERROR,
    '1tbs',
    {
      allowSingleLine: false,
    },
  ],

  // coding.md §6.2 / §6.3 (LAB D-013).
  'lab/no-length-in-loop-condition': ERROR,
  'lab/no-repeated-comparison': ERROR,
  // coding.md §1: a value 3+ times in a module is a constant (lab D-017; on by default since 0.3.0 — D-017.3)
  'lab/no-repeated-string': ERROR,
  // coding.md §17.7 (minotation `mne`): a flag is a state name, not a token — the owner's correction of 2026-12-06
  'lab/no-token-variants-in-flags': ERROR,
  // coding.md §8.5 (the React form of §6.3): a prop read more than once is destructured at the top — the owner's
  // correction of 2026-12-06 23:12
  'lab/props-destructured-once': ERROR,
  // coding.md §17.15 (the owner's correction of 2026-12-09): a component is a folder named after it, its parts are folders
  // under it, and `index.tsx` is the folder's own file
  'lab/component-per-folder': ERROR,
  // coding.md §17.16: a page is a composition — state lives in the smallest part that shows it
  'lab/page-holds-no-state': ERROR,
  // api-input-validation.md: a check of options runs only in development; a schema is built on first use (lab D-023)
  'lab/dev-only-checks': ERROR,
  // api-input-validation.md: an options object is checked through fundamentool/schema, never by hand (lab D-073)
  'lab/options-through-schema': ERROR,
  // fundamentals-first.md § 1a: the standard tools' copies — the shape each hand-written one takes (lab D-076 point 4)
  'lab/queue-through-keyed-queue': ERROR,
  'lab/calls-through-rpc': ERROR,
  'lab/lines-through-line-decoder': ERROR,
  'lab/did-you-mean-through-nearest-known': ERROR,
  'lab/describe-through-describe-value': ERROR,
  // i18n.md: in a project with a text set, a schema's message is its key (lab D-076 point 4)
  'lab/schema-texts-through-i18n': ERROR,
};

/** React's hook rules (`react: true`): a class of mistakes neither tsc nor a build catches. Errors, not warnings (LAB D-012). */
const REACT_RULES = {
  'react-hooks/rules-of-hooks': ERROR,
  'react-hooks/exhaustive-deps': ERROR,
};

/** What `lab()` accepts and what each option must be. */
const OPTIONS = {
  files: 'an array of glob strings',
  globals: 'an object of globals (e.g. from the `globals` package)',
  hotPaths: 'an array of glob strings',
  react: 'a boolean',
};
const OPTION_KEYS = Object.keys(OPTIONS);

/** Edit distance between two words, case aside — for "did you mean". */
// eslint-disable-next-line lab/did-you-mean-through-nearest-known -- the package imports no fundamentool; research 39 § 3b waits for the owner (lab D-076 point 5)
function distance(a, b) {
  const aLength = a.length;
  const bLength = b.length;
  let previous = Array.from({
    length: bLength + 1,
  }, (_, j) => j);
  let current;
  for (let i = 1; i <= aLength; i++) {
    current = [i];
    for (let j = 1; j <= bLength; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[bLength];
}

/** What a wrong value looks like in an error. */
function describe(value) {
  if (Array.isArray(value)) {
    return 'an array';
  }
  // eslint-disable-next-line lab/describe-through-describe-value -- the package imports no fundamentool; research 39 § 3b waits for the owner (lab D-076 point 5)
  return value === null ? 'null' : `${typeof value} ${JSON.stringify(value)}`;
}

const isGlobs = (value) => Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === 'string');

/** Checks `lab()`'s options (api-input-validation.md): an unknown key or a wrong value is an error. */
function assertOptions(options) {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError(`${WHERE}: expects an options object, got ${describe(options)}`);
  }
  for (const key of Object.keys(options)) {
    if (!Object.hasOwn(OPTIONS, key)) {
      const nearest = OPTION_KEYS.reduce((best, valid) => (distance(key, valid) < distance(key, best) ? valid : best));
      throw new TypeError(`${WHERE}: unknown option "${key}" — did you mean "${nearest}"? Valid options: ${OPTION_KEYS.join(', ')}`);
    }
  }
  const {
    files,
    globals,
    hotPaths,
    react,
  } = options;
  const wrong = (key, value) => new TypeError(`${WHERE}: "${key}" expects ${OPTIONS[key]}, got ${describe(value)}`);
  if (files !== undefined && !isGlobs(files)) {
    throw wrong('files', files);
  }
  if (hotPaths !== undefined && !isGlobs(hotPaths)) {
    throw wrong('hotPaths', hotPaths);
  }
  if (globals !== undefined && (typeof globals !== 'object' || globals === null || Array.isArray(globals))) {
    throw wrong('globals', globals);
  }
  if (react !== undefined && typeof react !== 'boolean') {
    throw wrong('react', react);
  }
}

/**
 * The lab's config for a project's sources, ready to spread into a flat config.
 *
 * @param options.files - the files it applies to (default: TS / JS sources).
 * @param options.globals - the globals of the environment (browser, node, jest…).
 * @param options.hotPaths - files where coding.md §6.2 holds strictly: a loop's variables declared before the loop.
 * @param options.react - React's hook rules (the plugin comes with this package).
 * @returns flat config entries.
 * @example
 * // eslint.config.mjs
 * import lab from 'eslint-config-lab';
 * export default [{ ignores: ['dist/**'] }, ...lab({ files: ['src/**\/*.ts'], hotPaths: ['src/parser/**'] })];
 */
function lab(options = {}) {
  assertOptions(options);
  const files = options.files || ['**/*.{ts,tsx,js,mjs,cjs}'];
  const plugins = {
    '@typescript-eslint': tseslint,
    '@stylistic': stylistic,
    lab: plugin,
  };
  let entryRules = rules;
  if (options.react) {
    plugins['react-hooks'] = require('eslint-plugin-react-hooks');
    entryRules = {
      ...rules,
      ...REACT_RULES,
    };
  }
  const config = [
    {
      files,
      languageOptions: {
        parser: tsparser,
        parserOptions: {
          ecmaVersion: 2022,
          sourceType: 'module',
          ecmaFeatures: {
            jsx: true,
          },
        },
        globals: options.globals || {},
      },
      linterOptions: {
        reportUnusedDisableDirectives: false,
      },
      plugins,
      rules: entryRules,
    },
    {
      files: CONFIG_FILES,
      rules: {
        'no-restricted-exports': OFF,
      },
    },
    {
      // Tests sleep with timers and fake the browser's own APIs — subscriptions.md is about the code under test; Jest's
      // `require()` inside a test gives a fresh module instance.
      files: TEST_FILES,
      plugins: {
        '@typescript-eslint': tseslint,
        lab: plugin,
      },
      rules: {
        'no-restricted-syntax': OFF,
        '@typescript-eslint/no-require-imports': OFF,
        // A test repeats its expected values on purpose — each assertion reads on its own
        'lab/no-repeated-string': OFF,
        // A test checks options and builds schemas as it needs
        'lab/dev-only-checks': OFF,
        'lab/options-through-schema': OFF,
        // A test builds its own fakes of channels and streams, and names values as it likes
        'lab/calls-through-rpc': OFF,
        'lab/lines-through-line-decoder': OFF,
        'lab/describe-through-describe-value': OFF,
        'lab/schema-texts-through-i18n': OFF,
      },
    },
    {
      // CommonJS: `require` is how a module imports there.
      files: COMMONJS_FILES,
      plugins: {
        '@typescript-eslint': tseslint,
      },
      rules: {
        '@typescript-eslint/no-require-imports': OFF,
      },
    },
  ];
  if (options.hotPaths) {
    config.push({
      files: options.hotPaths,
      plugins: {
        lab: plugin,
      },
      rules: {
        'lab/declare-before-loop': ERROR,
      },
    });
  }
  return config;
}

lab.rules = rules;
lab.plugin = plugin;
module.exports = lab;
