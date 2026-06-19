import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';
import mutableProxyFactory from '../src/index.js';

describe('mutableProxyFactory', () => {
  let proxy;
  let setTarget;
  let setHandler;
  let getTarget;
  let getHandler;

  beforeEach(() => {
    const controller = mutableProxyFactory();
    proxy = controller.proxy;
    setTarget = controller.setTarget;
    getTarget = controller.getTarget;
    setHandler = controller.setHandler;
    getHandler = controller.getHandler;
  });

  it('sets the passed in value as the initial target', () => {
    const target = {};
    assert.deepStrictEqual(mutableProxyFactory(target).getTarget(), target);
  });

  it('should throw if constructor is passed a primitive or null defaultTarget', () => {
    assert.throws(() => {
      mutableProxyFactory(5);
    });
    assert.throws(() => {
      mutableProxyFactory(null);
    });
  });

  it('supports Object.create(null) as target', () => {
    const target = Object.create(null);
    const controller = mutableProxyFactory(target);
    assert.deepStrictEqual(controller.getTarget(), target);
  });

  it('should be callable with default target and return undefined', () => {
    const controller = mutableProxyFactory();
    assert.strictEqual(controller.proxy(), undefined);
  });

  describe('setTarget', () => {
    it('should throw if passed a primitive', () => {
      assert.throws(() => {
        setTarget(5);
      });
    });

    describe('proxy', () => {
      describe('when object set as target', () => {
        it('should be a plain object', () => {
          setTarget({ a: 'apple' });
          assert.strictEqual(Object.getPrototypeOf(proxy), Object.prototype);
        });
      });

      describe('when callable set as target', () => {
        it('should be a function', () => {
          setTarget(() => 5);
          assert.strictEqual(Object.getPrototypeOf(proxy), Function.prototype);
        });
      });

      describe('when array set as target', () => {
        it('should be an array', () => {
          setTarget([1, 2, 3]);
          assert.strictEqual(Object.getPrototypeOf(proxy), Array.prototype);
        });
      });

      describe('when object then callable set as target ', () => {
        beforeEach(() => {
          setTarget({ a: 'apple' });
          setTarget(() => 5);
        });

        it('should be a function', () => {
          assert.strictEqual(Object.getPrototypeOf(proxy), Function.prototype);
        });
      });

      describe('when object then array set as target ', () => {
        beforeEach(() => {
          setTarget({ a: 'apple' });
          setTarget([]);
        });

        it('should be an array', () => {
          assert.strictEqual(Object.getPrototypeOf(proxy), Array.prototype);
        });
      });

      describe('when callable then object set as target ', () => {
        beforeEach(() => {
          setTarget(() => 5);
          setTarget({ a: 'apple' });
        });

        it('should be a plain object', () => {
          assert.strictEqual(Object.getPrototypeOf(proxy), Object.prototype);
        });
      });

      describe('when callable then array set as target ', () => {
        beforeEach(() => {
          setTarget(() => 5);
          setTarget([]);
        });

        it('should be array', () => {
          assert.strictEqual(Object.getPrototypeOf(proxy), Array.prototype);
        });
      });

      describe('when array then object set as target ', () => {
        beforeEach(() => {
          setTarget([1, 2, 3]);
          setTarget({ a: 'apple' });
        });

        it('should be a plain object', () => {
          assert.strictEqual(Object.getPrototypeOf(proxy), Object.prototype);
        });
      });

      describe('when array then callable set as target ', () => {
        beforeEach(() => {
          setTarget([1, 2, 3]);
          setTarget(() => 5);
        });

        it('should be a function', () => {
          assert.strictEqual(Object.getPrototypeOf(proxy), Function.prototype);
        });
      });
    });
  });

  describe('setHandler', () => {
    it('should throw if passed an object with non-function fields', () => {
      assert.throws(() => {
        setHandler({ a: 'apple' });
      });
    });

    it('should throw if passed an object with non-trap fields', () => {
      assert.throws(() => {
        setHandler({ a: () => 5 });
      });
    });

    it('should throw if passed a primitive or null', () => {
      assert.throws(() => {
        setHandler(5);
      });
      assert.throws(() => {
        setHandler(null);
      });
    });

    it('should fall back to Reflect for missing traps', () => {
      const handler = {
        get(target, prop, receiver) {
          return prop === 'foo' ? 'bar' : Reflect.get(target, prop, receiver);
        }
      };
      setHandler(handler);
      setTarget({ foo: 1, baz: 2 });
      
      // 'get' trap from handler
      assert.strictEqual(proxy.foo, 'bar');
      // 'get' trap falls back to Reflect
      assert.strictEqual(proxy.baz, 2);
      
      // 'getPrototypeOf' is not in handler, falls back to Reflect
      assert.strictEqual(Object.getPrototypeOf(proxy), Object.prototype);
    });

    it('should bind the correct this context to custom handler traps', () => {
      const handler = Object.create({ mySecretValue: 42 }, {
        get: {
          value: function(target, prop, receiver) {
            return this.mySecretValue;
          },
          enumerable: true
        }
      });
      setHandler(handler);
      assert.strictEqual(proxy.anyProp, 42);
    });

    it('should return undefined for non-trap or non-function properties on the internal handler proxy', () => {
      const controller = mutableProxyFactory();
      assert.strictEqual(controller._handler.nonExistentTrap, undefined);
    });
  });

  describe('getHandler', () => {
    it('should return the current handler', () => {
      const handler = { get() {} };
      setHandler(handler);
      assert.deepStrictEqual(getHandler(), handler);
    });
  });

  describe('getTarget', () => {
    it('should return the current target', () => {
      const target = {};
      setTarget(target);
      assert.deepStrictEqual(getTarget(), target);
    });
  });
});
