'use strict';
// What the rules on copies of fundamentool's tools share (lab D-076 point 4): the event handler a node is inside, the
// name a function goes by.

const IDENTIFIER = 'Identifier';
const MEMBER = 'MemberExpression';
const FUNCTIONS = new Set([
  'FunctionExpression',
  'ArrowFunctionExpression',
  'FunctionDeclaration',
]);
/** The methods that add a listener by an event's name: `stream.on('data', fn)`. */
const LISTEN = new Set([
  'on',
  'once',
  'addListener',
  'prependListener',
]);

/** An expression without what changes nothing of its value: `(x as T)`, `x!`, `x?.y` as `x.y`. */
function bare(node) {
  let at = node;
  while (at && (at.type === 'TSAsExpression' || at.type === 'TSNonNullExpression' || at.type === 'ChainExpression'
    || at.type === 'TSSatisfiesExpression')) {
    at = at.expression;
  }
  return at;
}

/** A member's name: `then` of `p.then`, `'then'` of `p['then']`; `undefined` — computed from a value. */
function memberName(node) {
  const member = bare(node);
  if (!member || member.type !== MEMBER) {
    return undefined;
  }
  if (!member.computed && member.property.type === IDENTIFIER) {
    return member.property.name;
  }
  return member.property.type === 'Literal' && typeof member.property.value === 'string'
    ? member.property.value
    : undefined;
}

/** A string literal's value; `undefined` — not one. */
function stringOf(node) {
  return node && node.type === 'Literal' && typeof node.value === 'string' ? node.value : undefined;
}

/**
 * A listener's event and function, when a call adds one by the event's name: `stream.on('data', fn)`,
 * `target.addEventListener('message', fn)`, `attachEvent(worker, 'message', fn)`; `undefined` — not such a call.
 */
function listenerOf(call) {
  const callee = bare(call.callee);
  const name = callee.type === MEMBER ? memberName(callee) : undefined;
  if (name !== undefined && (LISTEN.has(name) || name === 'addEventListener')) {
    const event = stringOf(call.arguments[0]);
    return event === undefined || call.arguments[1] === undefined ? undefined : [
      event,
      call.arguments[1],
    ];
  }
  if (callee.type === IDENTIFIER && callee.name === 'attachEvent') {
    const event = stringOf(call.arguments[1]);
    return event === undefined || call.arguments[2] === undefined ? undefined : [
      event,
      call.arguments[2],
    ];
  }
  return undefined;
}

/** What a name stands for where it is used: its declaration's value, or the function it declares; `undefined` — none. */
function definitionOf(context, identifier) {
  for (let scope = context.sourceCode.getScope(identifier); scope; scope = scope.upper) {
    const variable = scope.set.get(identifier.name);
    if (variable) {
      const def = variable.defs[0];
      if (!def) {
        return undefined;
      }
      if (def.node.type === 'VariableDeclarator') {
        return def.node.init ? bare(def.node.init) : undefined;
      }
      return def.node;
    }
  }
  return undefined;
}

/** The function an expression is: written there, or named and declared in reach; `undefined` — none. */
function functionOf(context, node) {
  const value = bare(node);
  if (FUNCTIONS.has(value.type)) {
    return value;
  }
  if (value.type === IDENTIFIER) {
    const definition = definitionOf(context, value);
    return definition && FUNCTIONS.has(definition.type) ? definition : undefined;
  }
  return undefined;
}

/**
 * The handlers of events a module sets: a visitor that marks each function given as a listener (`.on('data', fn)`,
 * `.on('data', onData)` with `onData` declared in reach, `.onmessage = fn`), and `isIn(node, events)` — whether a node
 * is inside one of the events' handlers. Ask `isIn` at `Program:exit`, once every listener is seen.
 */
function handlers(context) {
  const events = new Map();
  const mark = (fnNode, event) => {
    const fn = functionOf(context, fnNode);
    if (fn) {
      events.set(fn, event);
    }
  };
  return {
    visitors: {
      CallExpression(call) {
        const listener = listenerOf(call);
        if (listener) {
          mark(listener[1], listener[0]);
        }
      },
      AssignmentExpression(assignment) {
        const name = memberName(assignment.left);
        if (name !== undefined && name.startsWith('on') && name.length > 2) {
          mark(assignment.right, name.slice(2));
        }
      },
    },
    isIn(node, wanted) {
      for (let at = node.parent; at; at = at.parent) {
        if (FUNCTIONS.has(at.type) && wanted.has(events.get(at))) {
          return true;
        }
      }
      return false;
    },
  };
}

/** The name a function goes by: its own, or the variable's, property's or method's it is the value of. */
function functionName(fn) {
  if (fn.id && fn.id.type === IDENTIFIER) {
    return fn.id.name;
  }
  const parent = fn.parent;
  if (parent && parent.type === 'VariableDeclarator' && parent.init === fn && parent.id.type === IDENTIFIER) {
    return parent.id.name;
  }
  if (parent && (parent.type === 'Property' || parent.type === 'MethodDefinition') && parent.value === fn
    && parent.key.type === IDENTIFIER) {
    return parent.key.name;
  }
  return undefined;
}

/** Whether a node or any node under it passes the test. */
function some(node, test) {
  if (!node || typeof node.type !== 'string') {
    return false;
  }
  if (test(node)) {
    return true;
  }
  for (const key of Object.keys(node)) {
    if (key === 'parent') {
      continue;
    }
    const child = node[key];
    if (Array.isArray(child) ? child.some((item) => some(item, test)) : child && typeof child.type === 'string'
      && some(child, test)) {
      return true;
    }
  }
  return false;
}

module.exports = {
  IDENTIFIER,
  MEMBER,
  FUNCTIONS,
  bare,
  memberName,
  stringOf,
  definitionOf,
  handlers,
  functionName,
  some,
};
