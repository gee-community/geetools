const { install } = require("../src/index.cjs");
const { initializeClient, evaluate } = require("./earthengine.cjs");

async function main() {
  const ee = install(await initializeClient());
  const result = ee.String("hello world").geetools.capitalize();
  console.log(await evaluate(result));
}

main().catch((error) => {
  console.error(error?.message || String(error));
  process.exitCode = 1;
});
