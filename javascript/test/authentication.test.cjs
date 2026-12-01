const assert = require("node:assert/strict");
const { test } = require("node:test");
const files = require("node:fs/promises");
const ee = require("@google/earthengine");

test("saved login registers a client ID and token before initialization, then refreshes", async (context) => {
  context.mock.env("EARTHENGINE_PROJECT", "test-project");
  context.mock.env("EE_PROJECT", "legacy-project");
  context.mock.env("GOOGLE_APPLICATION_CREDENTIALS", "");
  const credentials = {
    client_id: "test-client",
    client_secret: "test-secret",
    refresh_token: "test-refresh",
  };
  context.mock.method(files, "readFile", async () =>
    JSON.stringify(credentials)
  );
  const token = {
    access_token: "test-token",
    token_type: "Bearer",
    expires_in: 3600,
  };
  const request = context.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => token,
  }));
  let tokenRegistered = false;
  let refresher;
  context.mock.method(
    ee.data,
    "setAuthToken",
    (
      clientId,
      tokenType,
      accessToken,
      expiry,
      scopes,
      callback,
      updateLibrary
    ) => {
      assert.equal(clientId, credentials.client_id);
      assert.equal(accessToken, token.access_token);
      assert.equal(updateLibrary, false);
      tokenRegistered = true;
    }
  );
  context.mock.method(ee.data, "setAuthTokenRefresher", (callback) => {
    assert.equal(tokenRegistered, true);
    refresher = callback;
  });
  context.mock.method(ee.data, "setDeadline", () => {});
  context.mock.method(
    ee,
    "initialize",
    (base, tiles, success, failure, xsrf, project) => {
      assert.equal(tokenRegistered, true);
      assert.equal(project, "test-project");
      success();
    }
  );
  const { initializeClient } = require("../examples/earthengine.cjs");
  assert.strictEqual(await initializeClient(), ee);
  assert.equal(
    request.mock.calls[0].arguments[0],
    "https://oauth2.googleapis.com/token"
  );
  assert.equal(
    request.mock.calls[0].arguments[1].body.get("grant_type"),
    "refresh_token"
  );
  assert.deepEqual(
    await new Promise((resolve) => refresher({}, resolve)),
    token
  );

  request.mock.mockImplementation(async () => ({
    ok: false,
    status: 400,
    json: async () => ({
      error: "invalid_grant",
      error_description: "sensitive detail",
    }),
  }));
  await assert.rejects(initializeClient(), (error) => {
    assert.match(error.message, /HTTP 400, invalid_grant/);
    assert.equal(error.message.includes("sensitive detail"), false);
    return true;
  });
});
