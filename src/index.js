/**
 * Helper to check if a value is a valid Proxy target or handler.
 * @param {*} val
 * @returns {boolean}
 */
function isObject(val) {
  return val !== null && (typeof val === 'object' || typeof val === 'function');
}

/**
 * Creates a mutable proxy controller.
 * @param {Object|Function} [defaultTarget] - The initial target. Defaults to an empty function.
 * @returns {{
 *   setTarget: (target: Object|Function) => void,
 *   setHandler: (handler: Object) => void,
 *   getTarget: () => Object|Function,
 *   getHandler: () => Object,
 *   proxy: Object|Function
 * }}
 */
export default function mutableProxyFactory(defaultTarget) {
  let mutableHandler;
  let mutableTarget;

  function setTarget(target) {
    if (!isObject(target)) {
      throw new Error(`Target "${target}" is not an object`);
    }
    mutableTarget = target;
  }

  function setHandler(handler) {
    if (!isObject(handler)) {
      throw new Error(`Handler "${handler}" is not an object`);
    }
    Object.keys(handler).forEach(key => {
      const value = handler[key];

      if (typeof value !== 'function') {
        throw new Error(`Trap "${key}: ${value}" is not a function`);
      }

      if (!Reflect[key]) {
        throw new Error(`Trap "${key}: ${value}" is not a valid trap`);
      }
    });
    mutableHandler = handler;
  }

  setTarget(() => {});

  if (defaultTarget !== undefined) {
    setTarget(defaultTarget);
  }
  setHandler(Reflect);

  // Dynamically forward all the traps to the associated methods on the mutable handler
  const handler = new Proxy({}, {
    get(target, property) {
      const hasTrap = mutableHandler && typeof mutableHandler[property] === 'function';
      const trap = hasTrap ? mutableHandler[property] : Reflect[property];
      if (typeof trap !== 'function') {
        return undefined;
      }
      return (...args) => trap.apply(hasTrap ? mutableHandler : Reflect, [mutableTarget, ...args.slice(1)]);
    }
  });

  return {
    setTarget,
    setHandler,
    getTarget() {
      return mutableTarget;
    },
    getHandler() {
      return mutableHandler;
    },
    proxy: new Proxy(mutableTarget, handler),
    _handler: handler
  };
}
