
# Html-e2e
Library to run e2e tests against html writing them interface-agnostic. For example instead of calling the "click()" method on a "save" button we can call "doAction('save')" and it will look for buttons or links that can be clicked and contain the text "save".

## Getting started
Check the integration tests for examples of usage

To check which actions are available without performing them:

```js
await user.mustBeAbleTo('edit')
await user.mustNotBeAbleTo('delete')
```

Both checks look for actions in the same way. If the user can delete, the second check fails with `The user can delete, but should not be able to`.
A successful `mustNotBeAbleTo` waits the full 5 seconds to make sure the action stays unavailable.

## Design principle: semantic HTML enforcement

html-e2e does not adapt to whatever HTML a developer writes. Instead, it enforces semantically correct HTML by only recognising standard elements. If the HTML is not semantic, the test fails — which is the intended behaviour.

Examples:
- `getAll('tasks')` only works if there is a `<ul>` or `<ol>` labeled by a visible heading (`<h1>`–`<h6>`). A list of `<div>` or `<span>` items is not recognised and the call throws an error.
- `get('name')` only works with `<input>` or `<textarea>` elements associated to a `<label>`. A `<div>` displaying a value is not recognised.

This is intentional: tests passing means the HTML is accessible, standards-compliant, and usable by screen readers and other agents — not just by this library.

## Run all tests

    npm test

## Elements replaced while the page loads

Like a person, html-e2e waits until the element it is going to use stops being replaced before clicking, reading or writing on it, so the scenario continues. But replacing elements in front of the user is avoidable and makes clicks and typed text get lost, so `close()` fails afterwards listing every element that was being replaced, its consequences and how to avoid it.

## Repository layout

- `domain/` — html-e2e itself: `TestUser`, tested through `test-integration/` from the point of view of someone writing e2e tests.
- `libraries/browser/` — starting Chrome and knowing whether an element is still on the page. Used by `TestUser`; see its README.
- `libraries/release-version/` — computing the version to publish. Used only by this repository's CI; see its README.
- `libraries/fake-server/` — a local web server whose page the integration tests set. See its README.
