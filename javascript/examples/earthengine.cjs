const { readFile } = require("node:fs/promises");
const { homedir } = require("node:os");
const { join } = require("node:path");
const ee = require("@google/earthengine");

async function initializeClient() {
  const project = process.env.EARTHENGINE_PROJECT || process.env.EE_PROJECT;
  const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!project) {
    throw new Error(
      "Set EARTHENGINE_PROJECT to your Earth Engine project (EE_PROJECT is also accepted)."
    );
  }

  const savedPath = join(homedir(), ".config", "earthengine", "credentials");
  const credentials = JSON.parse(
    await readFile(credentialsPath || savedPath, "utf8").catch((error) => {
      if (error.code === "ENOENT") {
        throw new Error(
          "No credentials found. Run earthengine authenticate or set GOOGLE_APPLICATION_CREDENTIALS."
        );
      }
      throw error;
    })
  );
  if (
    credentials.type === "service_account" &&
    credentials.client_email &&
    credentials.private_key
  ) {
    await new Promise((resolve, reject) => {
      ee.data.authenticateViaPrivateKey(credentials, resolve, reject);
    });
  } else {
    if (
      !credentials.refresh_token ||
      !credentials.client_id ||
      !credentials.client_secret
    ) {
      throw new Error(
        "Saved OAuth credentials must contain refresh_token, client_id and client_secret. Run earthengine authenticate to renew them."
      );
    }
    async function refreshToken() {
      const response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: credentials.refresh_token,
          client_id: credentials.client_id,
          client_secret: credentials.client_secret,
        }),
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) {
        const failure = await response.json().catch(() => ({}));
        const knownErrors = [
          "invalid_grant",
          "invalid_client",
          "invalid_request",
          "unauthorized_client",
          "invalid_scope",
        ];
        const reason = knownErrors.includes(failure.error)
          ? `, ${failure.error}`
          : "";
        throw new Error(
          `Saved-login token refresh failed (HTTP ${response.status}${reason}). Run earthengine authenticate to renew your login.`
        );
      }
      const token = await response.json();
      if (!token.access_token) {
        throw new Error("Saved-login token refresh returned no access token.");
      }
      return token;
    }
    const token = await refreshToken();
    ee.data.setAuthToken(
      credentials.client_id,
      token.token_type || "Bearer",
      token.access_token,
      token.expires_in,
      [],
      undefined,
      false
    );
    ee.data.setAuthTokenRefresher((_authArgs, callback) => {
      refreshToken()
        .then(callback)
        .catch((error) => callback({ error: error.message }));
    });
  }
  ee.data.setDeadline(30000);
  await new Promise((resolve, reject) => {
    ee.initialize(null, null, resolve, reject, null, project);
  });
  return ee;
}

function evaluate(value) {
  return new Promise((resolve, reject) => {
    value.evaluate((result, error) => {
      if (error) {
        reject(new Error(String(error)));
      } else {
        resolve(result);
      }
    });
  });
}

module.exports = { initializeClient, evaluate };
