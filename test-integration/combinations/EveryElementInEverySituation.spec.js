const { TestUser } = require('../../index')
const { expect } = require('chai')
const FakeServer = require('../../libraries/fake-server')
const { elements } = require('./elements')
const { situations, NAME, FINDS_AND_USES_IT, FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING, FINDS_IT_BUT_CANNOT_WRITE_IN_IT } = require('./situations')
const { interactions } = require('./interactions')
const notApplicable = require('./notApplicable')

describe('every element in every situation', function () {
  let server, user

  this.beforeEach(async function () {
    server = await FakeServer()
    user = await TestUser({ showBrowser: false })
  })

  this.afterEach(async function () {
    await user.close()
    await server.close()
  })

  for (const { element, situation, interaction, expected, reportsOnClosing } of applicableCombinations()) {
    it(`${interaction.name}: the user ${expected} a ${element.description} when ${situation.description}`, async function () {
      await server.setBody(element.place.around(situation.page(element)))
      await user.open(server.url)
      if (situation.before) await situation.before(user)

      await interactionResult(interaction, expected)(user, { values: { ...element.values, ...situation.shows }, actor: await element.place.whoActs(user) })

      if (reportsOnClosing) await expectReportOnClose(situation.reportMentions, namesTheUserLooksFor(element))
    })
  }

  it('every combination left out is still a real combination', function () {
    const unused = notApplicable.filter(rule => !allCombinations().some(combination => excludedBy(rule, combination)))
    expect(unused.map(rule => String(rule.situation)), 'These rules no longer leave anything out; remove them or fix the situation name').to.deep.equal([])
  })

  async function expectReportOnClose (problem, names) {
    const report = await closeAndGetReport()
    expect(report, `Closing should report "${NAME}" because of ${problem}, but nothing was reported`).to.be.a('string')
    expect(names.some(name => report.includes(`"${name}"`)), `The report should name ${names.map(name => `"${name}"`).join(' or ')}:\n${report}`).to.equal(true)
    expect(report, `The report should mention ${problem}`).to.include(problem)
  }

  async function closeAndGetReport () {
    try {
      await user.close()
    } catch (error) {
      return error.message
    }
  }
})

// The user looks for the table before the element in it, so a redrawn table
// may be reported by its own name.
function namesTheUserLooksFor (element) {
  return [NAME, ...element.place.containers]
}

function applicableCombinations () {
  return allCombinations()
    .filter(combination => !notApplicable.some(rule => excludedBy(rule, combination)))
    .map(combination => ({
      ...combination,
      expected: expectedOutcome(combination),
      reportsOnClosing: decidedOutcome(combination) === FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING
    }))
}

function allCombinations () {
  return elements.flatMap(element =>
    situations.flatMap(situation =>
      interactions
        .filter(interaction => interaction.on === element.kind && element.place.offers(interaction.name))
        .map(interaction => ({ element, situation, interaction }))))
}

function excludedBy (rule, { element, situation, interaction }) {
  if (!matchesSituation(rule.situation, situation.description)) return false
  if (rule.elements && !rule.elements(element)) return false
  if (rule.interactions && !rule.interactions.includes(interaction.name)) return false
  return true
}

function matchesSituation (ruleSituation, description) {
  return ruleSituation instanceof RegExp ? ruleSituation.test(description) : ruleSituation === description
}

function decidedOutcome ({ element, situation, interaction }) {
  const expected = typeof situation.expected === 'function' ? situation.expected(element) : situation.expected
  return typeof expected === 'string' ? expected : expected[interaction.name]
}

function expectedOutcome ({ element, situation, interaction }) {
  const expected = decidedOutcome({ element, situation, interaction })
  if (!expected) throw new Error(`Nobody decided what should happen when the user does ${interaction.name} on a ${element.description} and ${situation.description}. Add it to the situation or leave it out in notApplicable.js with a reason.`)
  if (interaction.name === 'set' && cannotBeWrittenByAnyone(element) && findsAndUses(expected)) return FINDS_IT_BUT_CANNOT_WRITE_IN_IT
  return expected
}

// A result the page shows is read like a field, but nobody can write in it.
function cannotBeWrittenByAnyone (element) {
  return element.writable === false
}

function findsAndUses (expected) {
  return [FINDS_AND_USES_IT, FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING].includes(expected)
}

function interactionResult (interaction, expected) {
  const outcome = expected === FINDS_AND_USES_IT_WITH_A_REPORT_ON_CLOSING ? FINDS_AND_USES_IT : expected
  if (!interaction[outcome]) throw new Error(`${interaction.name} does not know how to check that the user ${outcome} an element`)
  return interaction[outcome]
}
