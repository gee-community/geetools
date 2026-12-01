const assert = require("node:assert/strict");
const { test } = require("node:test");
const { install } = require("../src/index.cjs");

function createClient() {
  class StringDouble {
    constructor(value) {
      this.value = value;
    }
    slice(start, end) {
      return new StringDouble(this.value.slice(start, end));
    }
    toUpperCase() {
      return new StringDouble(this.value.toUpperCase());
    }
    toLowerCase() {
      return new StringDouble(this.value.toLowerCase());
    }
    cat(other) {
      return new StringDouble(this.value + other.value);
    }
  }
  return { String: StringDouble };
}

test("accessors retain their own receiver across interleaved calls (test double)", () => {
  const ee = install(createClient());
  const first = new ee.String("hello world");
  const second = new ee.String("gOODBYE WORLD");
  const firstAccessor = first.geetools;
  const secondAccessor = second.geetools;
  assert.notStrictEqual(firstAccessor, secondAccessor);
  assert.equal(firstAccessor.capitalize().value, "Hello world");
  assert.equal(secondAccessor.capitalize().value, "Goodbye world");
  assert.equal(firstAccessor.capitalize().value, "Hello world");
  assert.equal(first.value, "hello world");
  assert.equal(second.value, "gOODBYE WORLD");
});

test("capitalize handles edge cases and returns a chainable object (test double)", () => {
  const ee = install(createClient());
  for (const [input, expected] of [
    ["", ""],
    ["a", "A"],
    ["A", "A"],
    ["hELLO WORLD", "Hello world"],
    ["Hello world", "Hello world"],
    ["123ABC", "123abc"],
    ["!HELLO", "!hello"],
  ]) {
    const result = new ee.String(input).geetools.capitalize();
    assert.ok(result instanceof ee.String);
    assert.equal(result.value, expected);
    assert.equal(result.cat(new ee.String("!")).value, `${expected}!`);
  }
});

test("installation is explicit, idempotent and preserves the supplied client", () => {
  const ee = createClient();
  const originalConstructor = ee.String;
  const originalSlice = ee.String.prototype.slice;
  assert.equal("geetools" in ee.String.prototype, false);
  assert.strictEqual(install(ee), ee);
  assert.strictEqual(install(ee), ee);
  assert.strictEqual(ee.String, originalConstructor);
  assert.strictEqual(ee.String.prototype.slice, originalSlice);
  assert.equal(
    Object.getOwnPropertyDescriptor(ee.String, "geetools").enumerable,
    false
  );
  assert.equal(
    Object.getOwnPropertyDescriptor(ee.String.prototype, "geetools").enumerable,
    false
  );
  for (const target of [ee.String, ee.String.prototype]) {
    assert.equal(
      Object.getOwnPropertyDescriptor(target, "geetools").configurable,
      false
    );
    assert.equal(Reflect.deleteProperty(target, "geetools"), false);
    assert.throws(
      () => Object.defineProperty(target, "geetools", { value: {} }),
      TypeError
    );
  }
  assert.throws(
    () => ee.String.geetools.capitalize(),
    /requires an ee.String instance/
  );
});

test("foreign namespaces are rejected without partial registration", () => {
  for (const location of ["constructor", "prototype"]) {
    const ee = createClient();
    const target = location === "constructor" ? ee.String : ee.String.prototype;
    const untouched =
      location === "constructor" ? ee.String.prototype : ee.String;
    const foreign = {};
    Object.defineProperty(target, "geetools", { value: foreign });
    assert.throws(() => install(ee), /already exists/);
    assert.strictEqual(target.geetools, foreign);
    assert.equal(Object.hasOwn(untouched, "geetools"), false);
  }
});

test("non-extensible targets are rejected without partial registration", () => {
  const ee = createClient();
  Object.preventExtensions(ee.String.prototype);
  assert.throws(() => install(ee), /non-extensible/);
  assert.equal(Object.hasOwn(ee.String, "geetools"), false);
});

test("invalid clients fail clearly", () => {
  for (const ee of [undefined, null, {}, { String: "not a constructor" }]) {
    assert.throws(() => install(ee), /requires an Earth Engine client/);
  }
});
