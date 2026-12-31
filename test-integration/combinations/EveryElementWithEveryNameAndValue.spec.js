const { TestUser } = require('../../index')
const FakeServer = require('../../libraries/fake-server')
const { elements } = require('./elements')
const { interactions } = require('./interactions')
const { FINDS_AND_USES_IT } = require('./situations')
const { names, values } = require('./namesAndValues')

describe('every element with names and values of every kind', function () {
  let server, user

  this.beforeEach(async function () {
    server = await FakeServer()
    user = await TestUser({ showBrowser: false })
  })

  this.afterEach(async function () {
    await user.close()
    await server.close()
  })

  for (const element of elements) {
    for (const name of names) {
      for (const interaction of interactionsOn(element)) {
        it(`${interaction.name}: the user finds and uses a ${element.description} whose name ${name.description}`, async function () {
          await server.setBody(element.place.around(element.render({ name: asHtmlText(name.shown) })))
          await user.open(server.url)

          await interaction[FINDS_AND_USES_IT](user, { name: name.said, values: element.values, actor: await element.place.whoActs(user) })
        })
      }
    }
  }

  for (const element of elements.filter(element => element.kind === 'field')) {
    for (const value of valueExamplesFor(element)) {
      it(`get: the user reads a ${element.description} whose value ${value.description}`, async function () {
        await server.setBody(element.render({ name: 'notes', value: asHtml(value.value) }))
        await user.open(server.url)

        await interactionNamed('get')[FINDS_AND_USES_IT](user, { name: 'notes', value: value.value })
      })

      if (canBeWrittenIn(element)) {
        it(`set: the user writes in a ${element.description} a value that ${value.description}`, async function () {
          await server.setBody(element.render({ name: 'notes', alsoOffering: [asHtml(value.value)] }))
          await user.open(server.url)

          await interactionNamed('set')[FINDS_AND_USES_IT](user, { name: 'notes', value: value.value })
        })
      }
    }
  }
})

function valueExamplesFor (element) {
  return element.valueExamples ?? values.filter(value => !value.onlyIn || value.onlyIn(element))
}

function asHtml (value) {
  return typeof value === 'string' ? asHtmlText(value) : value
}

function interactionsOn (element) {
  return interactions.filter(interaction => interaction.on === element.kind && element.place.offers(interaction.name) &&
    (interaction.name !== 'set' || canBeWrittenIn(element)))
}

// Writing in a result nobody can write in is already checked in every situation.
function canBeWrittenIn (element) {
  return element.writable !== false
}

function interactionNamed (name) {
  return interactions.find(interaction => interaction.name === name)
}

function asHtmlText (text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}
