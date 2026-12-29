const { TestUser } = require('../index')
const { expect } = require('chai')
const FakeServer = require('../libraries/fake-server')
const expectToThrow = require('expect-to-throw')

const VISUALLY_HIDDEN = 'position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0;'

function fieldHtml (type, { value = '18', attributes = '' } = {}) {
  if (type === 'textarea') return `<textarea ${attributes}>${value}</textarea>`
  return `<input type="${type}" ${attributes} value="${value}">`
}

describe('finding fields by any accessible name', function () {
  let server, user

  this.beforeEach(async function () {
    server = await FakeServer()
    user = await TestUser({ showBrowser: false })
  })

  this.afterEach(async function () {
    await user.close()
    await server.close()
  })

  async function expectReportOnClose (expectedText) {
    let report
    try {
      await user.close()
    } catch (error) {
      report = error.message
    }
    expect(report, `Closing should report "${expectedText}"`).to.include(expectedText)
  }

  describe('wrapping label', function () {
    for (const type of ['text', 'password', 'textarea']) {
      it(`reads and writes a ${type} field wrapped in a label`, async function () {
        server.setBody(`<label>Date of birth: ${fieldHtml(type, { value: '18' })}</label>`)
        await user.open(server.url)

        expect(await user.get('date of birth')).to.equal('18')
        await user.set('date of birth', '25')
        expect(await user.get('date of birth')).to.equal('25')
      })
    }

    it('finds a field associated with multiple labels combined', async function () {
      server.setBody('<label for="birth">Date</label><label>of birth <input id="birth" type="text" value="18"></label>')
      await user.open(server.url)

      expect(await user.get('date of birth')).to.equal('18')
    })

    it('reports a hidden wrapping label around a textarea with initial text', async function () {
      server.setBody('<label style="display: none">Date of birth <textarea>18</textarea></label>')
      await user.open(server.url)

      await expectToThrow('hidden from everyone', () => user.get('date of birth'))
    })

    it('reports when a wrapping label is hidden from screen readers', async function () {
      server.setBody('<label aria-hidden="true">Date of birth <input type="text" value="18"></label>')
      await user.open(server.url)

      await expectToThrow('hidden from screen reader users', () => user.get('date of birth'))
    })

    it('reports when a wrapping label text is visually hidden for screen readers only', async function () {
      server.setBody(`<label><span style="${VISUALLY_HIDDEN}">Date of birth</span><input type="text" value="18"></label>`)
      await user.open(server.url)

      await expectToThrow('hidden from people who do not use a screen reader', () => user.get('date of birth'))
    })

    it('uses the field and reports when aria-label overrides a wrapping label', async function () {
      server.setBody('<label>Date of birth <textarea aria-label="Other name">18</textarea></label>')
      await user.open(server.url)

      expect(await user.get('date of birth')).to.equal('18')
      await expectReportOnClose('screen reader users hear "Other name" instead')
    })
  })

  describe('aria-label', function () {
    for (const type of ['text', 'password', 'textarea']) {
      it(`reads and writes a ${type} field named only by aria-label and reports sighted users are left out`, async function () {
        server.setBody(fieldHtml(type, { attributes: 'aria-label="Date of birth"' }))
        await user.open(server.url)

        expect(await user.get('date of birth')).to.equal('18')
        await user.set('date of birth', '25')
        expect(await user.get('date of birth')).to.equal('25')
        await expectReportOnClose('people who do not use a screen reader')
      })
    }

    it('reports a hidden field named by aria-label', async function () {
      server.setBody('<input type="text" aria-label="Date of birth" value="18" style="display: none">')
      await user.open(server.url)

      await expectToThrow('hidden from everyone', () => user.get('date of birth'))
    })
  })

  describe('aria-labelledby', function () {
    for (const type of ['text', 'password', 'textarea']) {
      it(`reads and writes a ${type} field named by aria-labelledby`, async function () {
        server.setBody(`<span id="field-name">Date of birth</span>${fieldHtml(type, { attributes: 'aria-labelledby="field-name"' })}`)
        await user.open(server.url)

        expect(await user.get('date of birth')).to.equal('18')
        await user.set('date of birth', '25')
        expect(await user.get('date of birth')).to.equal('25')
      })
    }

    it('finds a field named by multiple aria-labelledby references', async function () {
      server.setBody('<span id="part-1">Date</span> <span id="part-2">of birth</span><input type="text" aria-labelledby="part-1 part-2" value="18">')
      await user.open(server.url)

      expect(await user.get('date of birth')).to.equal('18')
    })

    it('finds an action named by multiple aria-labelledby references', async function () {
      server.setBody('<span id="part-1">Save</span> <span id="part-2">changes</span><button aria-labelledby="part-1 part-2">x</button>')
      await user.open(server.url)

      await user.mustBeAbleTo('save changes')
    })

    it('reports when one of the aria-labelledby references is hidden from sighted users', async function () {
      server.setBody('<span id="part-1">Date of birth</span><span id="part-2" style="display: none">secret</span><input type="text" aria-labelledby="part-1 part-2" value="18">')
      await user.open(server.url)

      expect(await user.get('date of birth')).to.equal('18')
      await expectReportOnClose('screen reader users hear "Date of birth secret" instead')
    })

    it('reports when aria-labelledby points only to hidden text', async function () {
      server.setBody('<span id="hidden-name" style="display: none">Date of birth</span><input type="text" aria-labelledby="hidden-name" value="18">')
      await user.open(server.url)

      await expectToThrow('hidden from people who do not use a screen reader', () => user.get('date of birth'))
    })
  })

  describe('title', function () {
    for (const type of ['text', 'password', 'textarea']) {
      it(`reads and writes a ${type} field named only by title`, async function () {
        server.setBody(fieldHtml(type, { attributes: 'title="Date of birth"' }))
        await user.open(server.url)

        expect(await user.get('date of birth')).to.equal('18')
        await user.set('date of birth', '25')
        expect(await user.get('date of birth')).to.equal('25')
      })
    }
  })
})
