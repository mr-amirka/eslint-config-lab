'use strict';

/** The parameter name the lab gives a component's props (coding.md §8.5 writes `props.x`). */
const PROPS = 'props';

/** JSX — what makes a function a component in this rule's eyes. */
const JSX = /^JSX/;

/** An identifier node's type, as the parser names it. */
const IDENTIFIER = 'Identifier';

/** Is the node, or anything under it, JSX? */
function hasJsx(node, seen) {
  if (!node || typeof node.type !== 'string') {
    return false;
  }
  if (JSX.test(node.type)) {
    return true;
  }
  seen = seen || new Set();
  if (seen.has(node)) {
    return false;
  }
  seen.add(node);
  for (const key of Object.keys(node)) {
    if (key === 'parent') {
      continue;
    }
    const child = node[key];
    if (Array.isArray(child)) {
      if (child.some((item) => hasJsx(item, seen))) {
        return true;
      }
    } else if (hasJsx(child, seen)) {
      return true;
    }
  }
  return false;
}

/** The name of `props.<name>` — `props.onRetry`, `props['onRetry']`; `undefined` for anything else. */
function propOf(node) {
  if (node.type !== 'MemberExpression' || node.object.type !== IDENTIFIER || node.object.name !== PROPS) {
    return undefined;
  }
  if (!node.computed && node.property.type === IDENTIFIER) {
    return node.property.name;
  }
  if (node.computed && node.property.type === 'Literal' && typeof node.property.value === 'string') {
    return node.property.value;
  }
  return undefined;
}

/** A read, not a write: `props.x = …` and `props.x++` are not what the rule counts. */
function isRead(node) {
  const parent = node.parent;
  if (parent.type === 'AssignmentExpression') {
    return parent.left !== node;
  }
  if (parent.type === 'UpdateExpression') {
    return false;
  }
  return true;
}

/** A function's own `props` parameter — a component inside a component keeps its reads to itself. */
function declaresProps(fn) {
  const first = fn.params[0];
  return first !== undefined && first.type === IDENTIFIER && first.name === PROPS;
}

/** Every `props.<name>` read of a function, its own nested functions included unless they declare `props` too. */
function readsOf(fn) {
  const counts = new Map();
  const walk = (node) => {
    if (!node || typeof node.type !== 'string') {
      return;
    }
    if ((node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression')
      && node !== fn && declaresProps(node)) {
      return;
    }
    const name = propOf(node);
    if (name !== undefined && isRead(node)) {
      counts.set(name, (counts.get(name) || 0) + 1);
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
  return counts;
}

/**
 * coding.md §8.5 (the React form of §6.3): a prop a component reads **more than once** is destructured at the top —
 * `const { onRetry, progress } = props` — so every place reads one name and a narrowing holds below it. A prop read once
 * stays `props.x`: a name for one read is a needless alias (§6.2).
 *
 * A component, for this rule, is a function that renders JSX and takes its options as a parameter named `props` (the
 * lab's own name for it). A nested function declaring its own `props` keeps its reads.
 *
 * @example
 * // ❌ props.onRetry read three times
 * <div data-status={props.onRetry ? 'error' : 'loading'}>{props.onRetry ? <F onRetry={props.onRetry} /> : null}</div>
 *
 * // ✅
 * const { onRetry } = props;
 */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'A prop a component reads more than once is destructured at the top (coding.md §8.5)',
    },
    schema: [],
    messages: {
      twice: '`props.{{name}}` is read {{count}} times — destructure it at the top of the component (coding.md §8.5).',
    },
  },
  create(context) {
    const check = (node) => {
      if (!declaresProps(node) || !hasJsx(node.body)) {
        return;
      }
      for (const [
        name,
        count,
      ] of readsOf(node)) {
        if (count > 1) {
          context.report({
            node: node.params[0],
            messageId: 'twice',
            data: {
              name,
              count,
            },
          });
        }
      }
    };
    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
};
