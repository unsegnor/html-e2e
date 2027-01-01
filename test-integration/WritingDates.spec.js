const { TestUser } = require('../index')
const FakeServer = require('../libraries/fake-server')
const expectToThrow = require('expect-to-throw')

const PAGE = '<label for="birth">date of birth</label><input type="date" id="birth">'
const HOW_TO_WRITE_IT = '"date of birth" is a date: write it as year-month-day, e.g. set(\'date of birth\', \'2026-12-31\')'

const datesNotWrittenAsYearMonthDay = [
  { description: 'day first', date: '31/12/2026' },
  { description: 'month first', date: '12/31/2026' },
  { description: 'with the time', date: '2026-12-31T10:00' },
  { description: 'in words', date: '31 December 2026' }
]

describe('writing a date', function () {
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

  for (const { description, date } of datesNotWrittenAsYearMonthDay) {
    it(`says how to write it when the user writes it ${description}`, async function () {
      await expectToThrow(HOW_TO_WRITE_IT, () => user.set('date of birth', date))
    })
  }
})
