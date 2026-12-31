const { TestUser } = require('../index')
const FakeServer = require('../libraries/fake-server')
const expectToThrow = require('expect-to-throw')

const PAGE = `
  <label for="notes">notes</label><input id="notes">
  <button>save</button>
  <table><caption>people</caption>
    <thead><tr><th>name</th><th>age</th></tr></thead>
    <tbody><tr><td>Ana</td><td><input value="35"></td></tr></tbody>
  </table>`

const examples = [
  { call: 'open()', does: user => user.open(), says: "Missing which page the user wants to open, e.g. open('http://localhost:3000')" },
  { call: 'doAction()', does: user => user.doAction(), says: "Missing what the user wants to do, e.g. doAction('save')" },
  { call: "doAction('')", does: user => user.doAction(''), says: "Missing what the user wants to do, e.g. doAction('save')" },
  { call: 'mustBeAbleTo()', does: user => user.mustBeAbleTo(), says: "Missing what the user should be able to do, e.g. mustBeAbleTo('save')" },
  { call: 'mustNotBeAbleTo()', does: user => user.mustNotBeAbleTo(), says: "Missing what the user should not be able to do, e.g. mustNotBeAbleTo('delete')" },
  { call: "mustNotBeAbleTo(' ')", does: user => user.mustNotBeAbleTo(' '), says: "Missing what the user should not be able to do, e.g. mustNotBeAbleTo('delete')" },
  { call: 'get()', does: user => user.get(), says: "Missing what the user wants to read, e.g. get('email')" },
  { call: 'set()', does: user => user.set(), says: "Missing where the user wants to write, e.g. set('email', 'ana@example.com')" },
  { call: "set('notes')", does: user => user.set('notes'), says: `Missing what the user wants to write in "notes", e.g. set('notes', 'some text')` },
  { call: 'row.doAction()', does: async user => (await firstPerson(user)).doAction(), says: "Missing what the user wants to do, e.g. doAction('save')" },
  { call: 'row.get()', does: async user => (await firstPerson(user)).get(), says: "Missing what the user wants to read, e.g. get('email')" },
  { call: 'row.set()', does: async user => (await firstPerson(user)).set(), says: "Missing where the user wants to write, e.g. set('email', 'ana@example.com')" },
  { call: "row.set('age')", does: async user => (await firstPerson(user)).set('age'), says: `Missing what the user wants to write in "age", e.g. set('age', 'some text')` }
]

describe('calling the user without saying everything it needs', function () {
  let server, user

  this.beforeEach(async function () {
    server = await FakeServer()
    user = await TestUser({ showBrowser: false })
    await server.setBody(PAGE)
    await user.open(server.url)
  })

  this.afterEach(async function () {
    await user.close()
    await server.close()
  })

  for (const { call, does, says } of examples) {
    it(`${call} says what is missing`, async function () {
      await expectToThrow(says, () => does(user))
    })
  }
})

async function firstPerson (user) {
  return (await user.getAll('people'))[0]
}
