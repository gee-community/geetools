const registrations = new WeakMap<object, { name: string; Accessor: object }>();

export function registerClassAccessor<Receiver extends object, AccessorType>(
  klass: { prototype: Receiver },
  name: string,
  Accessor: new (obj?: Receiver) => AccessorType
): void {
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
    get(this: Receiver) {
      return new Accessor(this);
    },
  });
  registrations.set(klass, { name, Accessor });
}
