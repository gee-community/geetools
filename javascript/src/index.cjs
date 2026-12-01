const { registerClassAccessor } = require("./accessors.cjs");
const { StringAccessor } = require("./ee-string.cjs");

function install(ee) {
  if (typeof ee?.String !== "function" || !ee.String.prototype) {
    throw new TypeError(
      "install() requires an Earth Engine client with an ee.String constructor"
    );
  }
  registerClassAccessor(ee.String, "geetools", StringAccessor);
  return ee;
}

module.exports = { install };
