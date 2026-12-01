const registrations = new WeakMap();

function registerClassAccessor(klass, name, Accessor) {
  const previous = registrations.get(klass);
  if (previous?.name === name && previous.Accessor === Accessor) {
    return;
  }

  for (const target of [klass, klass.prototype]) {
    if (name in target) {
      throw new TypeError(`Accessor ${name} already exists`);
    }
    if (!Object.isExtensible(target)) {
      throw new TypeError(
        `Cannot register ${name} on a non-extensible class or prototype`
      );
    }
  }

  Object.defineProperty(klass, name, {
    get() {
      return new Accessor();
    },
  });
  Object.defineProperty(klass.prototype, name, {
    get() {
      return new Accessor(this);
    },
  });
  registrations.set(klass, { name, Accessor });
}

module.exports = { registerClassAccessor };
