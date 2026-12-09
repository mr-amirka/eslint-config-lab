# eslint-config-lab

[English version](./README.md)

Правила линтера лаборатории в одном месте (LAB D-013): то из `coding.md`, `subscriptions.md` и `auto-polish.md`, что
может проверить линтер, и собственные правила лаборатории для того, что не проверяет ни один готовый плагин. Каждый
проект берёт их, а не копирует правила.

## Установка

С GitHub, на зафиксированном коммите (LAB D-014) — одинаково внутри лаборатории и в CI проекта. Нужен ESLint 10
(одна версия на всю лабораторию: старый ESLint не знает части рекомендованных правил, а неизвестное правило роняет
весь конфиг).

```json
"devDependencies": {
  "eslint-config-lab": "github:mr-amirka/eslint-config-lab#<commit>"
}
```

## Использование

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
  // только собственные дополнения проекта
];
```

| Опция | По умолчанию | Что делает |
|-------|--------------|------------|
| `files` | `['**/*.{ts,tsx,js,mjs,cjs}']` | файлы, к которым применяются правила |
| `globals` | `{}` | глобальные имена окружения (`globals.browser`, `globals.node`, `globals.jest`…) |
| `react` | `false` | правила хуков React — как ошибки |
| `hotPaths` | — | файлы, где `coding.md` §6.2 действует строго: переменные цикла объявляются до цикла |

В тестах (`tests/`, `__tests__/`, `*.test.*`, `*.spec.*`) можно использовать таймеры напрямую и `require()` (свежий
экземпляр модуля в Jest); в CommonJS-файлах — `require()`.

Неизвестная опция или неверное значение — сразу ошибка, с ближайшим верным именем («did you mean») и списком верных
(`api-input-validation.md`).

## Что проверяет

| Правило | Конвенция |
|---------|-----------|
| по одному свойству / аргументу (3+) / параметру (3+) на строке; **массивы из 2+ элементов — по элементу на строке**, деструктуризация тоже | `coding.md` §6.7, LAB D-013, D-014 |
| `lab/specifier-newline` — каждое имя в `{}` у `import` / `export … from` на своей строке, даже одно (исправляется автоматически) | `coding.md` §6.7 |
| одна инструкция на строке | `coding.md` §6.7 |
| JSX: каждый атрибут на своей строке, даже один; закрывающая скобка — на отступе строки; `lab/jsx-child-newline` — каждый потомок на своей строке, а строка текста — один потомок (`Показано {a} из {b}`, вместе с элементом внутри текста), кроме одной строки у элемента без атрибутов, записанного в одну строку (`<Local>{LEX_APP_TITLE}</Local>`); исправление вставляет только переносы строк, никогда `{' '}`; `lab/jsx-child-curly-newline` — у многострочного потомка `{` и `}` на своих строках (всё исправляется автоматически) | `coding.md` §6.7, LAB D-034 (пункт 4: строка текста) |
| только именованный экспорт — без `export default`; конфиги инструментов (`*.config.*`, `.*rc.*`) и пресеты minotation (`*.mn.ts`) — исключение | `coding.md` §6.7 |
| `if` / `else` / `for` / `while` — всегда с блоком | `coding.md` §6.8 |
| неиспользуемые имена — ошибка (`_name` — намеренно не используется; свойства, отброшенные через rest, — норма) | `auto-polish.md`, LAB D-012 |
| никаких прямых `addEventListener` / `setTimeout` / `setInterval` / `requestAnimationFrame` | `subscriptions.md` §6 |
| `lab/no-length-in-loop-condition` — `.length` / `.size` в условии цикла (можно, если цикл меняет эту коллекцию) | `coding.md` §6.2 / §6.3 |
| `lab/no-repeated-comparison` — одно и то же сравнение дважды в одной функции (можно, если то, что оно читает, меняется; режим сборки — `process.env.NODE_ENV` — пишется у каждой проверки, lab D-023) | `coding.md` §6.3 |
| `lab/no-repeated-string` — строковое значение 3+ раз в модуле (имена модулей, ключи, типы, атрибуты JSX, результаты `typeof`, режим сборки в сравнении с `process.env.NODE_ENV` — не значения; пустая или односимвольная строка — `' '`, `','`, эмодзи — не считается, lab D-037); **включено по умолчанию с 0.3.0** (lab D-017.3), выключено в тестах | `coding.md` §1, §18.4; LAB D-017, D-037 |
| `lab/dev-only-checks` — проверка опций (`schema.parse(value, where)` — второй аргумент «где»: строка, шаблон, имя со словом `where`) вне ветки `process.env.NODE_ENV !== 'production'`; схема, построенная при загрузке модуля (из импорта `…/schema`, без pure-аннотации); условие с `typeof process` — сборщик оставляет его, и браузер пропускает проверку; исправляется автоматически на один `process.env.NODE_ENV` (LAB D-051). Проверка данных, приходящих во время работы, остаётся — с disable-комментарием и причиной. Выключено в тестах | `api-input-validation.md`; LAB D-023, D-051 |
| `lab/no-token-variants-in-flags` — объект флагов у `mne` / функции `…Class`, где два ключа — токены одного вида (`{ asFE: mine, asFS: !mine }`): флаг — это **имя состояния**, токены пишутся один раз со своим состоянием (`'asFE.mine asFS.noMine'`), а флаги несут состояния (`{ mine, noMine: !mine }`) | `coding.md` §17.7; minotation `mne`; слово владельца, 2026-12-06 |
| `lab/props-destructured-once` — компонент (функция, рисующая JSX, опции — в параметре `props`), читающий один проп более одного раза: такой проп деструктурируется наверху; прочитанный один раз остаётся `props.x`, а вложенная функция со своим `props` читает своё | `coding.md` §8.5, §6.3; слово владельца, 2026-12-06 |
| `lab/component-per-folder` — компонент, чьё имя не совпадает с именем папки (`NodesPage/LeftColumn/index.tsx` экспортирует `CatalogColumn`), или `.tsx`-компонент рядом с собственным `index.tsx` папки (`LevelScreen/LevelPlay.tsx`): компонент — это папка, названная по нему, а его части — папки внутри неё. Папка вида (`L0/Button/` с `index.ts` и версиями) такой не является — только папка с компонентом | `coding.md` §17.15; слово владельца, 2026-12-09 |
| `lab/page-holds-no-state` — `useState` / `useReducer` / `useUnit` / `useStore` / `useSyncExternalStore` в компоненте с именем `*Page`: страница связывает адрес и составляет свои части; состояние живёт в самой мелкой части, которая его показывает | `coding.md` §17.16; слово владельца, 2026-12-09 |
| `lab/declare-before-loop` — в `hotPaths`: переменная, объявленная внутри тела цикла | `coding.md` §6.2 |
| `lab/options-through-schema` — объект опций, проверенный вручную: вызов `assertKnownOptions` (удалён из fundamentool), `if`, который спрашивает вид поля `options` / `opts` / `config` / `settings` (`typeof`, `?.`, `Array.isArray`) и бросает или зовёт помощника, названного по провалу (`fail(…)`, `throw…`, `raise…`). Вместо этого — через `fundamentool/schema`: `object({ … }).parse(options, where)`. В тестах выключено (с 0.6.0) | `api-input-validation.md`; LAB D-073 |
| Копии стандартных инструментов — форма, которую принимает каждая рукописная (строки «—» таблицы `fundamentals-first.md` § 1a; с 0.7.0): `lab/queue-through-keyed-queue` — запись карты, заданная промисом, сцепленным с той же записью (`queues.set(key, queues.get(key).then(run))`) → `keyedQueue`; `lab/calls-through-rpc` — карта, спрошенная по `id` сообщения, разобранного из текста (`JSON.parse`), или в обработчике сообщения (`.on('message' \| 'data' \| 'line')`, `.onmessage`, `attachEvent`) → `fundamentool/rpc`; `lab/lines-through-line-decoder` — текст, разрезанный по переводу строки (`.split('\n')`, `.indexOf('\n')`), в обработчике `data` потока или рядом со своим `StringDecoder` → `LineDecoder` (буфер, разрезанный по байту перевода строки, не сообщается); `lab/did-you-mean-through-nearest-known` — функция с именем `levenshtein` / `editDistance` / `damerau…` или `distance`, берущая меньшее из трёх → `nearestKnown`; `lab/describe-through-describe-value` — `` `${typeof x} ${JSON.stringify(x)}` `` → `describeValue`. Обработчик, переданный по имени, прослеживается до объявления. Собственный модуль инструмента несёт комментарий отключения с причиной. Правила вызовов, строк и значений выключены в тестах | `fundamentals-first.md` § 1a; LAB D-076 п. 4 |
| `lab/schema-texts-through-i18n` — в модуле, импортирующем набор текстов (`fundamentool/i18n`, `./i18n`), текст, написанный на месте сообщением `.describe(…)` или `custom(…)`: это ключ, `text.t(K.…)`. Библиотека без набора оставляет английские сообщения (LAB D-076 п. 1). Выключено в тестах | `i18n.md`; LAB D-025, D-076 п. 4 |
| `react-hooks/rules-of-hooks`, `react-hooks/exhaustive-deps` — при `react: true` | — |
| рекомендованные правила ESLint и typescript-eslint с исключениями лаборатории (`arguments`, `x && y()`, перегрузки TS, `require` в CommonJS) | `coding.md` §6.1 |

Откуда правила: у каждого проекта лаборатории была своя копия; `lab/specifier-newline` и проверка именованного экспорта —
из affiliate, одна инструкция на строке и объявления в цикле — из minotation и trading.

## Тесты

`pnpm test` — правила через `RuleTester` ESLint; конфиг — в отдельном процессе Node (Jest не умеет загружать
ES-модульные плагины, которые он подключает). `pnpm lint` — пакет проверяет себя собственными правилами.
