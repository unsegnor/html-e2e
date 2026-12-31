const { expect } = require('chai')
const expectToThrow = require('expect-to-throw')
const { FIELD_VALUE } = require('./elements')
const { NAME, FINDS_AND_USES_IT, DOES_NOT_FIND_IT, FINDS_IT_BUT_CANNOT_WRITE_IN_IT, CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN, SEES_IT_DISAPPEAR_WHEN_PRESSING_IT, CANNOT_KNOW_WHICH_ONE } = require('./situations')

const HIDDEN = `"${NAME}" is on the page but hidden`

const NEW_VALUE = 'new value'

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
    name: 'mustNotBeAbleTo',
    on: 'action',
    [FINDS_AND_USES_IT]: async (user, { name = NAME } = {}) => {
      await expectToThrow(`The user can ${name}, but should not be able to`, () => user.mustNotBeAbleTo(name))
      expect(await user.get('result'), 'Checking an action should not perform it').to.equal('')
    },
    [DOES_NOT_FIND_IT]: user => user.mustNotBeAbleTo(NAME),
    [CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN]: user => user.mustNotBeAbleTo(NAME)
  },
  {
    name: 'get',
    on: 'field',
    [FINDS_AND_USES_IT]: async (user, { name = NAME, value = FIELD_VALUE, actor = user } = {}) => {
      expect(await actor.get(name), `Reading "${name}" should give what the field shows once the page has finished loading`).to.equal(value)
    },
    [DOES_NOT_FIND_IT]: (user, { actor = user } = {}) => expectToThrow(`Property "${NAME}" not found`, () => actor.get(NAME)),
    [CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN]: (user, { actor = user } = {}) => expectToThrow(HIDDEN, () => actor.get(NAME)),
    [CANNOT_KNOW_WHICH_ONE]: (user, { actor = user } = {}) => expectToThrow(`Several "${NAME}" show different values: "40", "${FIELD_VALUE}"`, () => actor.get(NAME))
  },
  {
    name: 'set',
    on: 'field',
    [FINDS_AND_USES_IT]: async (user, { name = NAME, value = NEW_VALUE, actor = user } = {}) => {
      await actor.set(name, value)
      expect(await actor.get(name), `What the user writes in "${name}" should stay in the field`).to.equal(value)
    },
    [DOES_NOT_FIND_IT]: (user, { actor = user } = {}) => expectToThrow(`Property "${NAME}" not found`, () => actor.set(NAME, NEW_VALUE)),
    [CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN]: (user, { actor = user } = {}) => expectToThrow(HIDDEN, () => actor.set(NAME, NEW_VALUE)),
    [FINDS_IT_BUT_CANNOT_WRITE_IN_IT]: (user, { actor = user } = {}) => expectToThrow(`User is not able to write in "${NAME}"`, () => actor.set(NAME, NEW_VALUE))
  }
]

module.exports = { interactions }
