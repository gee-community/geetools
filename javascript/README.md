# geetools for JavaScript

## Google Earth Engine tools

[Google Earth Engine](https://earthengine.google.com/) is a cloud-based service
for processing geospatial vector and raster data. Its [JavaScript and Python
APIs](https://developers.google.com/earth-engine/guides) provide methods for
working with Earth Engine objects.

The geetools JavaScript implementation extends the official
`@google/earthengine` client with receiver-bound helpers under the `geetools`
namespace. It works with the host application's Earth Engine client and does
not fork that client or depend on the Earth Engine Code Editor. The Python
package remains a separate implementation.

## Installation

This is a private proof of concept and is not published to npm. It requires
Node.js 22 or newer and the `@google/earthengine` client. The host application
is responsible for authenticating and initializing its Earth Engine client.

## Why use it?

The helpers provide chainable operations on Earth Engine objects while keeping
computation server-side. For example, `capitalize()` returns a deferred
`ee.String`; it does not fetch a value from the server:

```javascript
const ee = require("@google/earthengine");
const { install } = require("./src/index.cjs");

install(ee);

const result = ee.String("hELLO WORLD").geetools.capitalize();
result.evaluate((value, error) => {
  if (error) throw new Error(String(error));
  console.log(value); // Hello world
});
```

`capitalize()` uppercases the first character and lowercases the remainder.
Empty strings remain empty. This is not title case or uppercase-all. Casing
follows Earth Engine string operations; exact Unicode parity with Python's
`str.capitalize()` is not guaranteed. The helper also works with computed
receivers and inside Earth Engine mapped computations. Authentication,
initialization, and evaluation remain under the host application's control.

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
