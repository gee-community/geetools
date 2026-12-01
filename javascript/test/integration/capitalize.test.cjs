const assert = require("node:assert/strict");
const { before, test } = require("node:test");
const { install } = require("../../src/index.cjs");
const {
  initializeClient,
  evaluate,
} = require("../../examples/earthengine.cjs");

let ee;

before(async () => {
  ee = install(await initializeClient());
});

test(
  "capitalize evaluates correctly on Earth Engine",
  { timeout: 60000 },
  async () => {
    const inputs = [
      "",
      "a",
      "A",
      "hello world",
      "hELLO WORLD",
      "Hello world",
      "123ABC",
      "!HELLO",
    ];
    const expected = [
      "",
      "A",
      "A",
      "Hello world",
      "Hello world",
      "Hello world",
      "123abc",
      "!hello",
    ];
    const result = ee
      .List(inputs)
      .map((value) => ee.String(value).geetools.capitalize());
    assert.deepEqual(await evaluate(result), expected);
  }
);

test(
  "computed receivers remain independent, unchanged and chainable",
  { timeout: 60000 },
  async () => {
    const original = ee.String("hello ").cat("world");
    const first = original.geetools;
    const second = ee.String("gOODBYE WORLD").geetools;
    const result = first.capitalize();
    assert.ok(result instanceof ee.String);
    assert.deepEqual(
      await evaluate(
        ee.List([
          result,
          second.capitalize(),
          first.capitalize(),
          original,
          result.cat("!"),
        ])
      ),
      [
        "Hello world",
        "Goodbye world",
        "Hello world",
        "hello world",
        "Hello world!",
      ]
    );
  }
);
