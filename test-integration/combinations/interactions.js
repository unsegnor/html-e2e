const { expect } = require('chai')
const expectToThrow = require('expect-to-throw')
const { TEXT_VALUES } = require('./elements')
const { NAME, FINDS_AND_USES_IT, DOES_NOT_FIND_IT, FINDS_IT_BUT_CANNOT_WRITE_IN_IT, CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN, SEES_IT_DISAPPEAR_WHEN_PRESSING_IT, CANNOT_KNOW_WHICH_ONE, DOES_NOT_FIND_WHAT_TO_CHOOSE_IN } = require('./situations')

const HIDDEN = `"${NAME}" is on the page but hidden`

const interactions = [
  {
    name: 'doAction',
    on: 'action',
    [FINDS_AND_USES_IT]: async (user, { name = NAME, actor = user } = {}) => {
      await actor.doAction(name)
      expect(await user.get('result'), `Doing "${name}" should take effect once the page has finished loading`).to.equal('clicked')
    },
    [DOES_NOT_FIND_IT]: (user, { actor = user } = {}) => expectToThrow(`"${NAME}" not found`, () => actor.doAction(NAME)),
    [CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN]: (user, { actor = user } = {}) => expectToThrow(HIDDEN, () => actor.doAction(NAME)),
    [SEES_IT_DISAPPEAR_WHEN_PRESSING_IT]: (user, { actor = user } = {}) => expectToThrow(`"${NAME}" disappeared when the user pressed it`, () => actor.doAction(NAME))
  },
  {
    name: 'mustBeAbleTo',
    on: 'action',
    [FINDS_AND_USES_IT]: (user, { name = NAME } = {}) => user.mustBeAbleTo(name),
    [DOES_NOT_FIND_IT]: user => expectToThrow(`User is not able to ${NAME}`, () => user.mustBeAbleTo(NAME)),
    [CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN]: user => expectToThrow(HIDDEN, () => user.mustBeAbleTo(NAME))
  },
  {
    name: 'mustReceiveMessage',
    on: 'message',
    [FINDS_AND_USES_IT]: (user, { name = NAME } = {}) => user.mustReceiveMessage(name),
    [DOES_NOT_FIND_IT]: user => expectToThrow(`The user did not receive the message "${NAME}"`, () => user.mustReceiveMessage(NAME)),
    [CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN]: user => expectToThrow(HIDDEN, () => user.mustReceiveMessage(NAME))
  },
  {
    name: 'get',
    on: 'field',
    [FINDS_AND_USES_IT]: async (user, { name = NAME, values = TEXT_VALUES, value = values.shown, actor = user } = {}) => {
      expect(await actor.get(name), `Reading "${name}" should give what the field shows once the page has finished loading`).to.equal(value)
    },
    [DOES_NOT_FIND_IT]: (user, { actor = user } = {}) => expectToThrow(`Property "${NAME}" not found`, () => actor.get(NAME)),
    [CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN]: (user, { actor = user } = {}) => expectToThrow(HIDDEN, () => actor.get(NAME)),
    [CANNOT_KNOW_WHICH_ONE]: (user, { values = TEXT_VALUES, actor = user } = {}) => expectToThrow(`Several "${NAME}" show different values: "${values.other}", "${values.shown}"`, () => actor.get(NAME))
  },
  {
    name: 'set',
    on: 'field',
    [FINDS_AND_USES_IT]: async (user, { name = NAME, values = TEXT_VALUES, value = values.new, actor = user } = {}) => {
      await actor.set(name, value)
      expect(await actor.get(name), `What the user writes in "${name}" should stay in the field`).to.equal(value)
    },
    [DOES_NOT_FIND_IT]: (user, { values = TEXT_VALUES, actor = user } = {}) => expectToThrow(`Property "${NAME}" not found`, () => actor.set(NAME, values.new)),
    [CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN]: (user, { values = TEXT_VALUES, actor = user } = {}) => expectToThrow(HIDDEN, () => actor.set(NAME, values.new)),
    [FINDS_IT_BUT_CANNOT_WRITE_IN_IT]: (user, { values = TEXT_VALUES, actor = user } = {}) => expectToThrow(`User is not able to write in "${NAME}"`, () => actor.set(NAME, values.new)),
    [DOES_NOT_FIND_WHAT_TO_CHOOSE_IN]: (user, { values = TEXT_VALUES, actor = user } = {}) =>
      expectToThrow(`"${NAME}" does not offer "${values.new}". ${whatTheUserCanChoose(values.offered ?? [values.shown, values.other])}`, () => actor.set(NAME, values.new))
  }
]

function whatTheUserCanChoose (offered) {
  if (offered.length === 0) return 'There is nothing to choose yet'
  return 'The user can choose: ' + offered.map(option => `"${option}"`).join(', ')
}

module.exports = { interactions }
