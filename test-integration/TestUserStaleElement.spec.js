const { TestUser } = require('../index')
const { expect } = require('chai')
const FakeServer = require('../libraries/fake-server')

describe('elements recreated while the page loads', function () {
  let server, user

  this.beforeEach(async function () {
    server = await FakeServer()
    user = await TestUser({showBrowser: false})
  })

  this.afterEach(async function () {
    await user.close()
    await server.close()
  })

  for (const actionType of ['button', 'input button', 'input submit', 'link']) {
    it(`continues the scenario and reports the ${actionType} recreated while loading`, async function () {
      await server.setBody(pageThatRecreatesWhileLoading(
        resultField() + actionElement({type: actionType, text: 'target action'})
      ))
      await user.open(server.url)

      await user.doAction('target action')

      expect(await user.get('result')).to.equal('clicked', 'The click on "target action" should take effect once the page has loaded')
      await expectRecreationReportedOnClose('target action')
    })
  }

  for (const fieldType of ['text', 'textarea', 'password']) {
    it(`continues the scenario and reports the ${fieldType} field recreated while loading when reading it`, async function () {
      await server.setBody(pageThatRecreatesWhileLoading(
        fieldWithLabel({type: fieldType, label: 'test property', value: '18'})
      ))
      await user.open(server.url)

      expect(await user.get('test property')).to.equal('18')
      await expectRecreationReportedOnClose('test property')
    })

    it(`continues the scenario and reports the ${fieldType} field recreated while loading when writing on it`, async function () {
      await server.setBody(pageThatRecreatesWhileLoading(
        fieldWithLabel({type: fieldType, label: 'test property', value: 'old'})
      ))
      await user.open(server.url)

      await user.set('test property', 'new')

      expect(await user.get('test property')).to.equal('new', 'What the user writes should stay in the field once the page has loaded')
      await expectRecreationReportedOnClose('test property')
    })
  }

  it('continues the scenario and reports a field recreated when the user starts writing on it', async function () {
    await expectTextToSurviveRecreationOn('focusin')
  })

  it('writes the complete value when the first keystroke recreates the field', async function () {
    await expectTextToSurviveRecreationOn('keydown')
  })

  async function expectTextToSurviveRecreationOn (event) {
    await server.setBody(pageThatRecreatesOn(event,
      fieldWithLabel({type: 'text', label: 'test property', value: 'old'})
    ))
    await user.open(server.url)

    await user.set('test property', 'new')

    expect(await user.get('test property')).to.equal('new', 'What the user writes should stay in the field')
    await expectRecreationReportedOnClose('test property')
  }

  it('explains the consequences of recreating elements and how to avoid it', async function () {
    await server.setBody(pageThatRecreatesWhileLoading(
      fieldWithLabel({type: 'text', label: 'test property', value: 'old'})
    ))
    await user.open(server.url)
    await user.set('test property', 'new')

    const report = await closeAndGetReport()

    expect(report, 'The report should explain what the user experiences').to.include('For the user:')
    expect(report, 'The report should explain what happens technically').to.include('Technically:')
    expect(report, 'The report should point to how to avoid it').to.include('https://react.dev/reference/react-dom/client/hydrateRoot')
  })

  it('does not report anything when the page keeps its elements', async function () {
    await server.setBody(fieldWithLabel({type: 'text', label: 'test property', value: 'old'}))
    await user.open(server.url)
    await user.set('test property', 'new')

    const report = await closeAndGetReport()

    expect(report, `Nothing should be reported, but the report was:\n${report}`).to.equal(undefined)
  })

  async function expectRecreationReportedOnClose (elementName) {
    const report = await closeAndGetReport()
    expect(report, `Closing should report that the application recreated "${elementName}", but nothing was reported`).to.be.a('string')
    expect(report).to.include(`"${elementName}"`)
  }

  async function closeAndGetReport () {
    try {
      await user.close()
    } catch (error) {
      return error.message
    }
  }

  function pageThatRecreatesWhileLoading (content) {
    return `
      <div id="recreated-container">${content}</div>
      <script>
        const loadingDuration = 2000
        const startTime = Date.now()
        const recreate = setInterval(function () {
          if (Date.now() - startTime > loadingDuration) return clearInterval(recreate)
          document.getElementById('recreated-container').innerHTML = ${JSON.stringify(content)}
        }, 50)
      </script>
    `
  }

  function pageThatRecreatesOn (event, content) {
    return `
      <div id="recreated-container">${content}</div>
      <script>
        let recreated = false
        document.addEventListener('${event}', function () {
          if (recreated) return
          recreated = true
          document.getElementById('recreated-container').innerHTML = ${JSON.stringify(content)}
        })
      </script>
    `
  }

  function resultField () {
    return '<label for="result">Result</label><input type="text" id="result">'
  }

  function actionElement ({type, text}) {
    const writeClicked = `document.getElementById('result').value = 'clicked'`
    switch (type) {
      case 'button': return `<button onclick="${writeClicked}">${text}</button>`
      case 'input button': return `<input type="button" onclick="${writeClicked}" value="${text}">`
      case 'input submit': return `<input type="submit" onclick="${writeClicked}" value="${text}">`
      case 'link': return `<a href="#" onclick="${writeClicked}">${text}</a>`
      default: throw new Error(`Unsupported type ${type}`)
    }
  }

  function fieldWithLabel ({type, label, value}) {
    const id = 'test-input'
    const labelHtml = `<label for="${id}">${label}</label>`
    if (type === 'textarea') return `${labelHtml}<textarea id="${id}">${value}</textarea>`
    return `${labelHtml}<input type="${type}" id="${id}" value="${value}">`
  }
})
