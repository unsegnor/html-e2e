const NAME = 'date of birth'
const LOADING = 'loading'
const ICON = '🗑'
const TINY_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAAAAACw='

const FINDS_AND_USES_IT = 'finds and uses'
const DOES_NOT_FIND_IT = 'does not find'
const FINDS_IT_BUT_CANNOT_WRITE_IN_IT = 'finds but cannot write in'
const FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING = 'finds and uses (with a report on closing)'
const CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN = 'cannot use the hidden'
const SEES_IT_DISAPPEAR_WHEN_PRESSING_IT = 'sees disappear on pressing'
const CANNOT_KNOW_WHICH_ONE = 'cannot know which one is meant by the name of'
const DOES_NOT_FIND_WHAT_TO_CHOOSE_IN = 'does not find what to choose in'

const SIGHTED_PEOPLE_LEFT_OUT = 'people who do not use a screen reader'
const SCREEN_READER_USERS_LEFT_OUT = 'screen reader users'
const ELEMENTS_REPLACED = 'replacing elements'
const NAME_SHARED = 'share the same name'

function onEveryControl (outcome) {
  return { doAction: outcome, mustBeAbleTo: outcome, get: outcome, set: outcome }
}

const situations = [
  {
    description: 'its name is shown just as the user says it',
    page: element => element.render({ name: NAME }),
    expected: FINDS_AND_USES_IT
  },
  {
    description: 'its name is shown with capital letters',
    page: element => element.render({ name: 'Date Of BIRTH' }),
    expected: FINDS_AND_USES_IT
  },
  {
    description: 'its name has extra spaces around it',
    page: element => element.render({ name: `   ${NAME}   ` }),
    expected: FINDS_AND_USES_IT
  },
  {
    description: 'its label ends with a colon',
    page: element => element.render({ name: `${NAME}:` }),
    expected: FINDS_AND_USES_IT
  },
  {
    description: 'its placeholder ends with dots',
    page: element => element.render({ name: `${NAME}...` }),
    expected: FINDS_AND_USES_IT
  },
  {
    description: 'it shows only an icon and its name is in its title',
    page: element => element.render({ name: ICON, nameAttributes: `title="${NAME}"` }),
    expected: FINDS_AND_USES_IT
  },
  {
    description: 'it shows only an icon whose svg title is its name',
    page: element => element.render({ name: `<svg width="16" height="16"><title>${NAME}</title><circle cx="8" cy="8" r="6"/></svg>` }),
    expected: FINDS_AND_USES_IT
  },
  {
    description: 'it shows only an image whose alt text, heard only by screen readers, is its name',
    page: element => element.render({ name: `<img alt="${NAME}" src="${TINY_IMAGE}">` }),
    expected: FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING,
    reportMentions: SIGHTED_PEOPLE_LEFT_OUT
  },
  {
    description: 'it shows only an icon and its name is in aria-label, heard only by screen readers',
    page: element => element.render({ name: ICON, nameAttributes: `aria-label="${NAME}"` }),
    expected: FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING,
    reportMentions: SIGHTED_PEOPLE_LEFT_OUT
  },
  {
    description: 'it shows only an icon and its name is visually hidden text, heard only by screen readers',
    page: element => element.render({ name: `${ICON}<span style="${VISUALLY_HIDDEN}">${NAME}</span>` }),
    expected: CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN
  },
  {
    description: 'it shows only an icon and its name is hidden text that nobody perceives',
    page: element => element.render({ name: `${ICON}<span style="display: none">${NAME}</span>` }),
    expected: CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN
  },
  {
    description: 'it shows only an icon and its name is visible text next to it, linked with aria-labelledby',
    page: element => `<span id="visible-name">${NAME}</span>` + element.render({ name: ICON, nameAttributes: 'aria-labelledby="visible-name"' }),
    expected: FINDS_AND_USES_IT
  },
  {
    description: 'its visible name is hidden from screen readers',
    page: element => element.render({ name: NAME, nameAttributes: 'aria-hidden="true"' }),
    expected: { ...onEveryControl(CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN), mustReceiveMessage: FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING },
    reportMentions: SCREEN_READER_USERS_LEFT_OUT
  },
  {
    description: 'it is shown but not announced to screen readers',
    page: element => element.render({ name: NAME, announced: false }),
    expected: { mustReceiveMessage: FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING },
    reportMentions: SCREEN_READER_USERS_LEFT_OUT
  },
  {
    description: 'screen readers hear another name than the one shown',
    page: element => element.render({ name: NAME, controlAttributes: 'aria-label="another name"' }),
    expected: FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING,
    reportMentions: SCREEN_READER_USERS_LEFT_OUT
  },
  {
    description: 'its name is only part of a longer word',
    page: element => element.render({ name: `${NAME}day` }),
    expected: DOES_NOT_FIND_IT
  },
  {
    description: 'another element before it has a longer name that contains its name',
    page: element =>
      element.render({ name: `${NAME} of your partner`, value: element.values.other, asAnotherElement: true }) +
      element.render({ name: NAME }),
    expected: FINDS_AND_USES_IT
  },
  {
    description: 'the page does not have it',
    page: () => '<p>Nothing to do here</p>',
    expected: DOES_NOT_FIND_IT
  },
  {
    description: 'its name appears one second after the page loads',
    page: element => element.render({ name: LOADING }) + afterMilliseconds(1000, element.rename(NAME)),
    expected: FINDS_AND_USES_IT
  },
  {
    description: 'its name appears one second after the user does another action',
    page: element =>
      `<button onclick="${inMilliseconds(1000, element.rename(NAME))}">show more</button>` +
      element.render({ name: LOADING }),
    before: user => user.doAction('show more'),
    expected: FINDS_AND_USES_IT
  },
  {
    description: 'the page shows a progress indicator until it finishes loading',
    page: element =>
      '<progress></progress>' +
      element.render({ name: NAME, value: element.values.other }) +
      afterMilliseconds(2000, `document.querySelector('progress').remove(); ${element.fill(element.values.shown)}`),
    expected: FINDS_AND_USES_IT
  },
  {
    description: 'it does not offer what the user wants to choose',
    page: element => element.render({ name: NAME, offersTheNewValue: false }),
    expected: { set: DOES_NOT_FIND_WHAT_TO_CHOOSE_IN }
  },
  {
    description: 'nothing is chosen in it yet',
    page: element => element.render({ name: NAME, nothingChosen: true }),
    shows: { shown: '' },
    expected: FINDS_AND_USES_IT
  },
  {
    description: 'it offers nothing to choose yet',
    page: element => element.render({ name: NAME, offersNothing: true }),
    shows: { shown: '', offered: [] },
    expected: { get: FINDS_AND_USES_IT, set: DOES_NOT_FIND_WHAT_TO_CHOOSE_IN }
  },
  {
    description: 'it is disabled',
    page: element => element.render({ name: NAME, controlAttributes: 'disabled' }),
    expected: { doAction: DOES_NOT_FIND_IT, mustBeAbleTo: DOES_NOT_FIND_IT, get: FINDS_AND_USES_IT, set: FINDS_IT_BUT_CANNOT_WRITE_IN_IT }
  },
  {
    description: 'it is read-only',
    page: element => element.render({ name: NAME, controlAttributes: 'readonly' }),
    expected: element => element.readOnlyIsIgnored ? FINDS_AND_USES_IT : { get: FINDS_AND_USES_IT, set: FINDS_IT_BUT_CANNOT_WRITE_IN_IT }
  },
  {
    description: 'its name is hidden with display none',
    page: element => element.render({ name: NAME, nameAttributes: 'style="display: none"' }),
    expected: CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN
  },
  {
    description: 'its name is hidden with visibility hidden',
    page: element => element.render({ name: NAME, nameAttributes: 'style="visibility: hidden"' }),
    expected: CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN
  },
  {
    description: 'its name is visually hidden for screen readers only',
    page: element => element.render({ name: NAME, nameAttributes: `style="${VISUALLY_HIDDEN}"` }),
    expected: { ...onEveryControl(CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN), mustReceiveMessage: FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING },
    reportMentions: SIGHTED_PEOPLE_LEFT_OUT
  },
  {
    description: 'the page recreates it while loading',
    page: element => recreatedEvery50MillisecondsForTwoSeconds(element.render({ name: NAME })),
    expected: FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING,
    reportMentions: ELEMENTS_REPLACED
  },
  {
    description: 'the page recreates it when the user focuses it',
    page: element => recreatedOnFirstFocus(element.render({ name: NAME })),
    expected: FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING,
    reportMentions: ELEMENTS_REPLACED
  },
  {
    description: 'the page removes it as soon as the user presses it',
    page: element => element.render({ name: NAME }) + removedOnPress(),
    expected: { doAction: SEES_IT_DISAPPEAR_WHEN_PRESSING_IT, mustBeAbleTo: FINDS_AND_USES_IT }
  },
  {
    description: 'two elements have the same name',
    page: element => element.render({ name: NAME, asAnotherElement: true }) + element.render({ name: NAME }),
    expected: { get: FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING, mustReceiveMessage: FINDS_AND_USES_IT },
    reportMentions: NAME_SHARED
  },
  {
    description: 'two elements have the same name and show different values',
    page: element => element.render({ name: NAME, value: element.values.other, asAnotherElement: true }) + element.render({ name: NAME }),
    expected: { get: CANNOT_KNOW_WHICH_ONE }
  }
]

const VISUALLY_HIDDEN = 'position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0;'

function afterMilliseconds (milliseconds, script) {
  return `<script>${inMilliseconds(milliseconds, script)}</script>`
}

function inMilliseconds (milliseconds, script) {
  return `setTimeout(function () { ${script} }, ${milliseconds})`
}

function recreatedEvery50MillisecondsForTwoSeconds (content) {
  return `
    <div id="recreated">${content}</div>
    <script>
      const start = Date.now()
      const recreating = setInterval(function () {
        if (Date.now() - start > 2000) return clearInterval(recreating)
        document.getElementById('recreated').innerHTML = ${JSON.stringify(content)}
      }, 50)
    </script>`
}

function recreatedOnFirstFocus (content) {
  return `
    <div id="recreated">${content}</div>
    <script>
      document.addEventListener('focusin', function recreate () {
        document.removeEventListener('focusin', recreate)
        document.getElementById('recreated').innerHTML = ${JSON.stringify(content)}
      })
    </script>`
}

function removedOnPress () {
  return "<script>document.getElementById('control').addEventListener('mousedown', event => event.currentTarget.remove())</script>"
}

module.exports = { situations, NAME, FINDS_AND_USES_IT, DOES_NOT_FIND_IT, FINDS_IT_BUT_CANNOT_WRITE_IN_IT, CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN, SEES_IT_DISAPPEAR_WHEN_PRESSING_IT, CANNOT_KNOW_WHICH_ONE, DOES_NOT_FIND_WHAT_TO_CHOOSE_IN, FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING }
