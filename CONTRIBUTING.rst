Contribute
==========

Thank you for your help improving **geetools**!

**geetools** uses `nox <https://nox.thea.codes/en/stable/>`__ to automate several development-related tasks.
Python automation lives in ``python/noxfile.py``. The main development sessions are:

-   ``mypy``: to perform a mypy check on the lib;
-   ``test``: to run the test with pytest;
-   ``docs``: to build the documentation in the ``build`` folder;
-   ``lint``: to run the pre-commits in an isolated environment

Every nox session is run in its own virtual environment, and the dependencies are installed automatically.

Run Python nox sessions from the ``python`` directory:

.. code-block:: console

    cd python
    nox -s <session name>

For example: ``nox -s test`` or ``nox -s docs``.

Workflow for contributing changes
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

We follow a typical GitHub workflow of:

-   Create a personal fork of this repo
-   Create a branch
-   Open a pull request
-   Fix findings of various linters and checks
-   Work through code review

See the following sections for more details.

Clone the repository
^^^^^^^^^^^^^^^^^^^^

First off, you'll need your own copy of **geetools** codebase. You can clone it for local development like so:

Fork the repository so you have your own copy on GitHub. See the `GitHub forking guide for more information <https://docs.github.com/en/get-started/quickstart/fork-a-repo>`__.

Then, clone the repository locally so that you have a local copy to work on:

.. code-block:: console

   git clone https://github.com/<YOUR USERNAME>/geetools
   cd geetools

From the repository root, install the development version of the Python library
and the shared tooling dependencies. Repository-wide lint and release tooling
require Python 3.11 or newer; the Python library still supports Python 3.10.
Use Node.js 24 for the JavaScript tooling:

.. code-block:: console

    pip install -e "./python[dev]"
    pip install commitizen
    npm ci --prefix javascript

This installs **geetools**, the JavaScript development dependencies, and shared
tools. Python development tools include:

-   `pre-commit <https://pre-commit.com>`__ for automatically enforcing code standards and quality checks before commits.
-   `nox <https://nox.thea.codes/en/stable/>`__, for automating common development tasks.

The npm installation activates Husky, which owns Git's single hook entry point.
To reactivate it manually, run:

.. code-block:: console

    npm run prepare --prefix javascript

Husky runs Python pre-commit for staged Python changes and JavaScript checks
for staged JavaScript changes. Mixed commits run both. Commitizen still checks
commit messages through pre-commit. Do not run ``pre-commit install`` alongside
Husky: both tools would compete for the same Git hook entry point.

Run Python checks from the root with
``pre-commit run --config python/.pre-commit-config.yaml --all-files`` or ``nox -s lint`` from
``python``; these do not require Node.js. Run JavaScript checks with
``npm run check --prefix javascript``. CI runs the two toolchains independently.

Windows line endings
^^^^^^^^^^^^^^^^^^^^

On Windows, set Git to keep LF line endings in this repository to avoid large CRLF/LF-only diffs during ``nox -s lint``:

.. code-block:: console

    git config --local core.autocrlf false
    git config --local core.eol lf

You only need to run these commands once per clone.

Initialize GEE available
^^^^^^^^^^^^^^^^^^^^^^^^

All the ``geetools`` package is build around the Google Earth Engine API. It is thus impossible to work within it if you are not registered. Please follow `Google instructions <https://developers.google.com/earth-engine/guides/access>`__ to use the tool.

Once you get access to GEE, you have 2 authentication options to work within `geetools`:

#.  Specify your project
#.  use a service account

Specify your project
####################

Here we assume your machine is already authenticated to GEE and some credentials are saved in your computer in the confi folder: ``~/.config/earthengine/credentials``.

In this case ``geetools`` ``docs`` and ``test`` session will only need to get the name of the project to use. Specify it in a environment variable:

.. code-block:: console

    export EARTHENGINE_PROJECT=<name of your project>


Service account
###############

.. note::

   This is the method used by all the CI/CD project pipeline from documentation to deployment.

If your machine is not authenticated you can use a service account from the GCP console and save its json API key in an environment variable:

.. code-block:: console

    export EARTHENGINE_SERVICE_ACCOUNT=<your key>

The key should have the following format and is generated from the `GCP console <https://cloud.google.com/iam/docs/keys-create-delete>`__:

.. code-block:: json

    {"client_id": "value", "client_secret": "value", "refresh_token": "value", "project": "value"}

Contribute to the codebase
^^^^^^^^^^^^^^^^^^^^^^^^^^

Any larger updates to the codebase should include appropriate checks and
documentation. Python tests are located in ``python/tests``, and the Sphinx
documentation is located in ``python/docs``. Run the following from ``python``:

To run the tests locally, use the following command:

.. code-block:: console

    nox -s test

JavaScript checks can be run from the repository root:

.. code-block:: console

    npm run lint --prefix javascript
    npm run typecheck --prefix javascript
    npm run build --prefix javascript
    npm run test --if-present --prefix javascript
    npm pack --dry-run --prefix javascript

There is currently no JavaScript test script or test framework; the optional
test command skips that missing script. The JavaScript API currently provides
only ``ee.String.geetools.capitalize()``. Coordinated versions do not imply API
parity with Python.

CI runs shared lint first, then independent Python checks (the test matrix,
mypy, documentation, and coverage) and JavaScript checks (lint, typecheck,
build, optional tests, and package validation). Publishing is handled separately
by the release workflow.

See :ref:`below <contributing-docs>` for more information on how to update the documentation.

.. _contributing-docs:

Contribute to the docs
^^^^^^^^^^^^^^^^^^^^^^

The documentation is built using `Sphinx <https://www.sphinx-doc.org/en/master/>`__ and deployed to `Read the Docs <https://readthedocs.org/>`__.

To build the documentation locally, run the following from ``python``:

.. code-block:: console

    nox -s docs

For each pull request, the documentation is built and deployed to make it easier to review the changes in the PR. To access the docs build from a PR, click on the "Read the Docs" preview in the CI/CD jobs.

Release new version
^^^^^^^^^^^^^^^^^^^

.. danger::

    Only maintainers can release new versions of **geetools**.

To release a new version, open an issue with the new version number e.g. ``RLS: 1.0.0``. copy/paste the instructions from the `release instructions <https://github.com/gee-community/geetools/blob/main/RELEASE.rst>`__ and follow the presented workflow.

The root ``.cz.yaml`` owns the canonical version. Always run ``cz bump`` from
the repository root to coordinate Python and npm versions; do not version the
packages independently. See the release instructions for publication setup,
prereleases, and retries.

Once you are done you can close the issue and celebrate!
