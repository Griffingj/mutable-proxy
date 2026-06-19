# MutableProxy

A utility for creating JavaScript Proxies with a dynamically mutable target and handler.

In standard JavaScript, a `Proxy` is immutable—its target and handler are locked upon instantiation. If you distribute a proxy reference across your application but later need to swap out the underlying object or redirect its intercepts, you cannot do so without updating all distributed references.

`MutableProxy` solves this by providing a stable, persistent proxy reference that allows you to dynamically swap the underlying target or handler at runtime. This is particularly useful for:
- **Dependency Injection (DI) & Lazy Initialization**: Resolving circular dependency graphs in DI containers (by providing a proxy placeholder that is later updated once dependencies are resolved), or exposing a service proxy before an external resource (like a database client) is fully initialized.
- **Hot Module Replacement (HMR)**: Live-swapping module or component implementations during development without losing state or reference tracking.
- **Testing & Mocking**: Modifying mock targets or handlers dynamically throughout different stages of a test suite.

## Basic Usage

The factory returns a controller object with functions to affect the mutable state of the proxy

```javascript
import mutableProxyFactory from 'mutable-proxy';

const {
  setTarget,
  setHandler,
  proxy
} = mutableProxyFactory();
```

Set a simple object as target for the proxy

```javascript
setTarget({ a: 'apple' });
console.log(proxy.a); // => 'apple'
console.log(Object.getPrototypeOf(proxy) === Object.prototype); // => 'true'
```

Set an array as target for the proxy

```javascript
setTarget(['a', 'b', 'c']);
console.log(proxy[1]); // => 'b'
console.log(Object.getPrototypeOf(proxy) === Array.prototype);// => 'true'
```

Set a function as target for the proxy

```javascript
setTarget(() => 5);
console.log(proxy()); // => '5'
console.log(Object.getPrototypeOf(proxy) === Function.prototype); // => 'true'
```

Set an object with a custom prototype for the proxy

```javascript
class Person {
  constructor(name) {
    this.name = name;
  }
  speak() {
    return `hi, my name is ${this.name}`;
  }
}

setTarget(new Person('John'));
console.log(proxy.speak()); // => 'hi, my name is John'
console.log(Object.getPrototypeOf(proxy)); // => 'Person {}'
```

## Limitations & Object Invariants

Because the underlying JavaScript engine validates proxy trap results against the **original target** passed during creation (rather than the dynamically swapped target), certain JavaScript constraints (invariants) apply:

- **Frozen/Sealed Targets**: If the original target has frozen or read-only properties, you cannot return different values for them when swapping targets. Doing so will cause the engine to throw a `TypeError`.
- **Non-Extensible Targets**: If the original target is non-extensible (e.g. via `Object.preventExtensions()`), the prototype of any swapped target must match the original target's prototype. Otherwise, calling `Object.getPrototypeOf(proxy)` will throw a `TypeError`.

To avoid these issues, use standard, extensible, and non-frozen objects or functions as your proxy targets.
