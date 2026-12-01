# JavaScript Accessor Proof of Concept

This private Node.js package extends the official `@google/earthengine` npm
client without forking it or using the Earth Engine Code Editor. The Python
package remains unchanged.

## Accessor API

```javascript
const ee = require("@google/earthengine");
const { install } = require("./src/index.cjs");

install(ee);
// Authenticate and initialize ee in the host application before constructing objects.
const result = ee.String("hello world").geetools.capitalize();
result.evaluate((value, error) => {
  if (error) throw new Error(String(error));
  console.log(value); // Hello world
});
```

`capitalize()` uppercases the first character and lowercases the remainder:
`hELLO WORLD` becomes `Hello world`. Empty strings remain empty. This is not
title case or uppercase-all. Casing follows Earth Engine string operations;
exact Unicode parity with Python's `str.capitalize()` is not guaranteed.

The result is a deferred `ee.String`, not a native JavaScript string or Promise.
The helper only composes `slice`, `toUpperCase`, `toLowerCase`, and `cat`; it
never calls `getInfo()` or `evaluate()`, and it works on computed receivers and
inside EE mapped computations. Calling `ee.String.geetools.capitalize()` without
an associated instance raises a `TypeError`.

## Run

Requires Node.js 22 or newer. From this directory:

```sh
npm ci
npm test
```

Offline tests cover receiver binding, capitalization with test doubles,
registration and collision handling. A separate offline test uses the real npm
client with a mocked algorithm registry to check deferred expression construction,
serialization, chaining and reset behavior. It does not evaluate on Google's servers.

To run the real example, set `EARTHENGINE_PROJECT`, matching the Python tests.
`EE_PROJECT` remains an alias; `EARTHENGINE_PROJECT` takes precedence. By default,
the helper reads the login saved by `earthengine authenticate` or Python's
`ee.Authenticate()` in `~/.config/earthengine/credentials`. It refreshes access
tokens in Node without changing that file. If Google rejects the saved login,
run `earthengine authenticate` again before retrying.

Alternatively, set `GOOGLE_APPLICATION_CREDENTIALS` to a service-account JSON
file or an OAuth credential file with `client_id`, `client_secret`, and
`refresh_token`. The account must have Earth Engine and project access. The
example does not automatically discover ADC or VS Code credentials.
Keep credential files outside version control; `.credentials/` is ignored locally.
Existing applications can instead keep their own authentication flow and pass
their already-configured `ee` object to `install`.

```sh
export EARTHENGINE_PROJECT='your-earth-engine-project'
npm start
npm run test:integration
```

The example prints `Hello world` after server evaluation. Missing configuration,
authentication failure or evaluation failure produces a nonzero exit status;
there is no local fallback. Live tests evaluate tiny strings and lists, including
receiver isolation and `ee.List.map`. They do not mutate assets or start exports.

## Architecture

```text
Host application owns authentication and its @google/earthengine instance
  -> install(ee)
     -> constructor namespace for unbound access
     -> prototype getter creates StringAccessor(receiver)
        -> capitalize() composes public EE string operations
           -> host evaluates or continues building the EE computation
```

The getter is the JavaScript equivalent of the descriptor in Python geetools.
Each access creates a new receiver-bound accessor, avoiding shared mutable state.
Namespaces are non-enumerable and cannot be replaced. Installation preflights
collisions, refuses foreign namespaces and is idempotent within this package
instance. Independently bundled copies deliberately reject each other's
namespaces rather than silently overwrite them. The generic helper currently
registers one namespace per constructor, sufficient for `geetools`.

The installer accepts the host's client rather than importing a second one.
Earth Engine is a peer dependency, with an exact development version in the
lockfile. This package is private and is not published to npm. The current client
has transitive npm audit advisories through `googleapis` and `uuid`; replacing
those major dependencies or downgrading Earth Engine is outside this proof of concept.

`ee.String` exists before initialization, so its accessor can be installed before
or after initialization and survives `ee.reset()`. Future accessors for generated
classes such as `ee.Reducer` must be installed after initialization and reinstalled
if reset replaces their constructors.

For a broader port, keep three layers separate:

- EE computation helpers return deferred EE objects, with shared behavioral
  specifications and fixtures across Python and JavaScript.
- Asset services wrap JavaScript `ee.data` operations asynchronously, with
  pagination and explicit error handling. Python's synchronous path semantics
  cannot be translated literally.
- Chart-data helpers prepare tables or series; the host chooses a renderer.
  Python matplotlib rendering is not part of the JavaScript implementation.

No Python subprocess, new Earth Engine server algorithm, Code Editor runtime,
VS Code API or chart UI is required by this package.
