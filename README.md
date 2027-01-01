
# Html-e2e
Library to run e2e tests against html writing them interface-agnostic. For example instead of calling the "click()" method on a "save" button we can call "doAction('save')" and it will look for buttons or links that can be clicked and contain the text "save".

## Getting started
Check the integration tests for examples of usage

## Design principle: semantic HTML enforcement

html-e2e does not adapt to whatever HTML a developer writes. Instead, it enforces semantically correct HTML by only recognising standard elements. If the HTML is not semantic, the test fails — which is the intended behaviour.

Examples:
- `getAll('tasks')` only works if there is a `<ul>` or `<ol>` labeled by a visible heading (`<h1>`–`<h6>`). A list of `<div>` or `<span>` items is not recognised and the call throws an error.
- `get('name')` only works with `<input>`, `<textarea>` or `<output>` elements associated to a `<label>`. A `<div>` displaying a value is not recognised: show a result in an `<output>` with its label, e.g. `<label for="total">Total</label><output id="total">42 €</output>`, and `get('total')` returns `'42 €'`. Nobody can write in an `<output>`, so `set('total', …)` fails.
- `set` and `get` also choose and read like a person: `set('Country', 'Spain')` picks the option that shows "Spain" in a `<select>` with its label; `set('Size', 'M')` picks the radio labelled "M" in a `<fieldset>` whose `<legend>` is "Size"; `set('Accept terms', true)` ticks a checkbox with its label. `get` returns the text of the chosen option or radio, or `true`/`false` for a checkbox. Choosing something the page does not offer fails listing what the user can choose.
- Dates are always written and read in ISO format, year-month-day: `set('Date of birth', '2026-12-31')` and `get('Date of birth')` returns `'2026-12-31'`, whatever the browser's language. The user types the date in the order the browser shows it (31/12/2026 in Spanish, 12/31/2026 in English). Writing a date in any other format, like `'31/12/2026'`, fails saying how to write it.

- `mustReceiveMessage('Saved')` checks that the page tells the user something, like "Saved" or an error. It waits for the message to appear, and it only counts when everyone gets it: shown as text inside a live region (`role="status"`, `role="alert"`, `aria-live` or `<output>`). A message only some users get (shown but not announced, or announced but not shown) is used and reported when the test closes; a message nobody perceives fails at once.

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
