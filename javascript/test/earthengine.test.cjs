const assert = require("node:assert/strict");
const { test } = require("node:test");
const ee = require("@google/earthengine");
const { install } = require("../src/index.cjs");

function stringAlgorithms() {
  return {
    "String.slice": {
      returns: "String",
      args: [
        { name: "string", type: "String" },
        { name: "start", type: "Integer" },
        { name: "end", type: "Integer", optional: true, default: null },
      ],
    },
    "String.toUpperCase": {
      returns: "String",
      args: [{ name: "string", type: "String" }],
    },
    "String.toLowerCase": {
      returns: "String",
      args: [{ name: "string", type: "String" }],
    },
    "String.cat": {
      returns: "String",
      args: [
        { name: "string1", type: "String" },
        { name: "string2", type: "String" },
      ],
    },
  };
}

test("real npm client builds receiver-bound EE expressions with a mocked algorithm registry", (context) => {
  ee.reset();
  context.mock.method(ee.data, "getAlgorithms", () => stringAlgorithms());
  context.mock.method(ee.ComputedObject.prototype, "getInfo", () => {
    assert.fail("capitalize must not evaluate an EE object");
  });
  context.mock.method(ee.ComputedObject.prototype, "evaluate", () => {
    assert.fail("capitalize must not evaluate an EE object");
  });
  context.after(() => ee.reset());

  assert.strictEqual(install(ee), ee);
  const original = ee.String("hello ").cat("world");
  const originalGraph = original.serialize();
  const first = original.geetools;
  const second = ee.String("goodbye world").geetools;
  const result = first.capitalize();
  const expected = original
    .slice(0, 1)
    .toUpperCase()
    .cat(original.slice(1).toLowerCase());

  assert.ok(result instanceof ee.String);
  assert.equal(result.serialize(), expected.serialize());
  assert.equal(original.serialize(), originalGraph);
  assert.equal(
    JSON.stringify(
      JSON.parse(ee.String("hello world").geetools.capitalize().serialize())
    ).includes("hello world"),
    true
  );
  assert.equal(second.capitalize().serialize().includes("goodbye world"), true);
  assert.equal(first.capitalize().serialize(), result.serialize());
  assert.ok(result.cat("!") instanceof ee.String);
  assert.equal(Object.keys(original).includes("geetools"), false);

  ee.reset();
  assert.strictEqual(install(ee), ee);
  assert.ok(
    ee.String("after reset").geetools.capitalize() instanceof ee.String
  );
});
