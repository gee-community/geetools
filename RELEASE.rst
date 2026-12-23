Release instructions
====================

This page contains the steps to make a release and some helpful resources to get you started.

Create an issue and copy/paste the steps below to release a new version. Close the issue when it is done.

These steps should be taken in order to create a new release!

Version ownership and prerequisites
-----------------------------------

The root ``.cz.yaml`` owns the canonical version, currently ``1.20.0``.
``cz bump`` from the repository root is the only release entrypoint. Commitizen
updates the configured Python version files and ``javascript/package.json``
directly, then creates the bump commit and tag. The npm lockfile is not part
of the version bump. Do not bump package versions independently.

Stable Python and npm version numbers are identical. Python-style prereleases
are not supported by this setup because npm requires a different spelling.
Coordinated releases do not promise API parity: JavaScript currently implements
only ``capitalize``.

Use Python 3.11 or newer for release tooling (the library minimum remains
Python 3.10) and Node.js 24. From the repository root:

.. code-block:: console

    pip install commitizen
    npm ci --prefix javascript

Node.js and the JavaScript dependencies are required for Husky's JavaScript
checks. Python pre-commit and the Python nox lint session run independently.

Publisher setup
---------------

The unit workflow runs shared lint followed by independent Python and JavaScript
checks. The separate ``.github/workflows/release.yaml`` workflow publishes Python
to PyPI using the existing ``PYPI_PASSWORD`` secret and npm using OIDC trusted
publishing on a GitHub-hosted runner.

For npm, verify that package repository metadata identifies
``https://github.com/gee-community/geetools``. Configure the trusted publisher
for owner ``gee-community``, repository ``geetools``, and workflow filename
``release.yaml`` (not the workflow display name). The maintainer configuring it
must have direct publish permission on the npm package. The publishing job needs
``id-token: write``, Node.js 22.14 or newer, and npm 11.5.1 or newer; this project
uses Node.js 24. No npm publishing token is needed for trusted publishing.

The npm package name is ``geetools``, replacing ``geetools-javascript-poc``.
The initial registry lookup returned 404, but that does not guarantee name
availability or ownership. Before the first coordinated automated release,
confirm access to the name. If npm requires the package to exist before trusted
publishing can be configured, a maintainer may need to log in interactively and
publish the baseline ``1.20.0`` package manually. This is a one-time bootstrap,
not an alternative versioning workflow. Configure OIDC afterward and use the
next coordinated ``cz bump`` release for automation; do not automate publication
of the already published baseline again. No setup or version-sync script
publishes packages.

Release checklist
-----------------

.. code-block:: md

    **Double check for quality-control**

    - [ ] There are no [open issues with a `impact: block-release` label](https://github.com/gee-community/geetools/labels/impact%3A%20block-release)

    **Prepare the codebase for a new version**

    - [ ] Confirm publisher setup, a clean worktree, and successful shared lint and independent Python/JavaScript CI checks.
    - [ ] From the repository root, run `cz bump` for a stable release.
    - [ ] Inspect the bump commit: root canonical version, Python versions, and javascript/package.json must agree.
    - [ ] Note the exact tag created by Commitizen, for example `v1.21.0` or `v1.21.0rc1`.
    - [ ] Push the bump commit: `git push upstream main`.
    - [ ] Explicitly push that existing tag: `git push upstream v1.21.0` (substitute the actual tag). Do not rely on `--follow-tags`, which does not push lightweight tags.

    **Make the release**

    - [ ] [Start a new GitHub release](https://github.com/gee-community/geetools/releases/new)
    - Call the release the current version, e.g. `v1.21.0`.
    - In the **`Choose a Tag:`** dropdown, select the existing Commitizen-created tag that you just pushed. Do not create another tag in GitHub.
    - Confirm that the tag points to the bump commit. Mark a prerelease as a GitHub prerelease.
    - Generate the automatic release notes, eventually manually specify the previous version (useful when several release candidate have been made)
    - [ ] Confirm that the release completed
    - Both independent publishers in the [release workflow](https://github.com/gee-community/geetools/actions/workflows/release.yaml) have completed successfully in the [actions tab](https://github.com/gee-community/geetools/actions).
    - [The PyPI version is updated](https://pypi.org/project/geetools/)
    - [The npm version is updated](https://www.npmjs.com/package/geetools), with `latest` for stable releases or `next` for prereleases.
    - [ ] Hide the previous patch version build in the RDT interface if needed.
    - [ ] Celebrate, you're done!

    Taken from [the release checklist](https://github.com/gee-community/geetools/blob/main/RELEASE.rst).

Retrying publication
--------------------

PyPI and npm publication are not transactional: one can succeed while the other
fails. Rerun only the failed publishing job after correcting the cause. Do not
bump again or republish the successful package to retry a release.

A manual release-workflow retry requires the tag input, identifying the existing
tag with an existing GitHub Release. Use exactly that released tag, not a branch
or a new version. Check registry state before retrying; an already published
version cannot be overwritten.
