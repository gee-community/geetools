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

This proof of concept requires Node.js 22 or newer and the
`@google/earthengine` client. To build it from this directory:

```sh
npm ci
npm run build
npm run lint
npm run typecheck
```

The TypeScript source compiles to CommonJS JavaScript and type declarations in
`dist/`. `npm pack` builds the package automatically. The host application is
responsible for authenticating and initializing its Earth Engine client.

## Development checks

ESLint checks TypeScript conventions and JSDoc on classes, functions, and public
methods. Documentation must describe parameters and return values where
applicable, match parameter names, and use consistently ordered tags. TypeScript
annotations carry parameter and return types; do not repeat them in JSDoc.

Pre-commit runs both `npm run lint` and `npm run typecheck` when relevant files
change. Run `npm ci` in this directory before using those hooks. Prettier handles
formatting separately. The lint tooling requires Node.js 22.13 or newer on the
22.x release line, or a supported newer LTS release.

## Why use it?

The helpers provide chainable operations on Earth Engine objects while keeping
computation server-side. For example, `capitalize()` returns a deferred
`ee.String`; it does not fetch a value from the server:

```javascript
const ee = require("@google/earthengine");
const { install } = require(".");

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
lockfile. The published declarations use `@types/google__earthengine`, with
module augmentation for the string methods and accessor used here. Importing
the package loads those types; calling `install(ee)` is still required to
register the accessor at runtime. The current client
has transitive npm audit advisories through `googleapis` and `uuid`; replacing
those major dependencies or downgrading Earth Engine is outside this proof of concept.

`ee.String` exists before initialization, so its accessor can be installed before
or after initialization and survives `ee.reset()`. Future accessors for generated
classes such as `ee.Reducer` must be installed after initialization and reinstalled
if reset replaces their constructors.

No Python subprocess, new Earth Engine server algorithm, Code Editor runtime,
VS Code API or chart UI is required by this package.
