import type * as ee from "@google/earthengine";
import { registerClassAccessor } from "./accessors.js";
import { StringAccessor } from "./ee-string.js";

export { StringAccessor } from "./ee-string.js";

/**
 * Install geetools accessors on the host application's Earth Engine client.
 *
 * @param client - Earth Engine client to extend in place.
 * @returns The same client with accessors registered.
 * @throws {TypeError} If the client is invalid or registration conflicts.
 */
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
