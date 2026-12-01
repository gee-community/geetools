import type * as ee from "@google/earthengine";
import { registerClassAccessor } from "./accessors.js";
import { StringAccessor } from "./ee-string.js";

export { StringAccessor } from "./ee-string.js";

export function install<Client extends ee.EarthEngineSdk>(
  client: Client
): Client {
  if (typeof client?.String !== "function" || !client.String.prototype) {
    throw new TypeError(
      "install() requires an Earth Engine client with an ee.String constructor"
    );
  }
  registerClassAccessor<ee.EeString, StringAccessor>(
    client.String,
    "geetools",
    StringAccessor
  );
  return client;
}
