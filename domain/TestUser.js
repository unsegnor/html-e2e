const { By } = require('selenium-webdriver')
const { startChrome, isStaleElementError, isDetached } = require('../libraries/browser')
const RecreatedElements = require('./RecreatedElements')
const NamedElements = require('./NamedElements')
const PartiallyPerceivedNames = require('./PartiallyPerceivedNames')
const SharedNames = require('./SharedNames')
const Messages = require('./Messages')
const MessagesNotReceivedByEveryone = require('./MessagesNotReceivedByEveryone')

const STABILITY_PERIOD_MS = 200
const STABILITY_POLL_MS = 25
const STABILITY_TIMEOUT_MS = 10000

const MISSING = {
  page: "Missing which page the user wants to open, e.g. open('http://localhost:3000')",
  action: "Missing what the user wants to do, e.g. doAction('save')",
  ability: "Missing what the user should be able to do, e.g. mustBeAbleTo('save')",
  reading: "Missing what the user wants to read, e.g. get('email')",
  message: "Missing which message the user should receive, e.g. mustReceiveMessage('Saved')",
  writingPlace: "Missing where the user wants to write, e.g. set('email', 'ana@example.com')",
  writingText: property => `Missing what the user wants to write in "${property}", e.g. set('${property}', 'some text')`
}

function mustBeSaid (argument, missing) {
  if (argument === undefined || argument === null || String(argument).trim() === '') throw new Error(missing)
}

function sleep (ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function findNotingRecreations ({ find, noteRecreation, deadline }) {
  while (true) {
    try {
      return await find()
    } catch (error) {
      if (!isStaleElementError(error) || Date.now() >= deadline) throw error
      noteRecreation()
      await sleep(STABILITY_POLL_MS)
    }
  }
}

async function isAResultShownByThePage (element) {
  return await element.getTagName() === 'output'
}

async function staysAttached (element) {
  const end = Date.now() + STABILITY_PERIOD_MS
  while (Date.now() < end) {
    if (await isDetached(element)) return false
    await sleep(STABILITY_POLL_MS)
  }
  return !await isDetached(element)
}

async function putValue ({ input, value, property }) {
  if (await input.getTagName() === 'select') return chooseOption({ list: input, text: value, property })
  if (await isARadioGroup(input)) return chooseRadio({ group: input, text: value, property })
  if (await isACheckbox(input)) return tick(input, value)
  if (await isADateField(input)) return typeDate({ input, isoDate: value, property })
  await input.clear()
  await input.sendKeys(value)
}

async function isADateField (input) {
  return await input.getAttribute('type') === 'date'
}

async function typeDate ({ input, isoDate, property }) {
  if (isoDate !== '' && !isAnIsoDate(isoDate)) throw notAnIsoDateError(property)
  await input.clear()
  if (isoDate === '') return
  await input.sendKeys(await inTheOrderTheBrowserShowsDates({ input, isoDate }))
}

function isAnIsoDate (text) {
  return /^\d{4}-\d{2}-\d{2}$/.test(text)
}

function notAnIsoDateError (property) {
  return new Error(`"${property}" is a date: write it as year-month-day, e.g. set('${property}', '2026-12-31')`)
}

// A person types the day, month and year in the order the browser shows them,
// which depends on the browser's language.
async function inTheOrderTheBrowserShowsDates ({ input, isoDate }) {
  const [year, month, day] = isoDate.split('-')
  const typed = { year, month, day }
  const order = await input.getDriver().executeScript(`
    return new Intl.DateTimeFormat(navigator.language).formatToParts(new Date(2000, 0, 2))
      .map(part => part.type)
      .filter(type => ['year', 'month', 'day'].includes(type))`)
  return order.map(part => typed[part]).join('')
}

// A person opens the list before choosing; a page that replaces the list when
// it is opened makes them open the new one.
async function chooseOption ({ list, text, property }) {
  await list.click()
  if (await isDetached(list)) return
  const options = await list.findElements(By.css('option'))
  const option = await findAsync(options, async option => await option.getText() === text)
  if (!option) throw notOfferedError({ property, text, offered: await Promise.all(options.map(option => option.getText())) })
  await option.click()
}

function notOfferedError ({ property, text, offered }) {
  return new Error(`"${property}" does not offer "${text}". ${whatTheUserCanChoose(offered)}`)
}

function whatTheUserCanChoose (offered) {
  if (offered.length === 0) return 'There is nothing to choose yet'
  return 'The user can choose: ' + offered.map(choice => '"' + choice + '"').join(', ')
}

async function findAsync (items, matches) {
  for (const item of items) {
    if (await matches(item)) return item
  }
}

async function tick (checkbox, ticked) {
  if (await checkbox.isSelected() !== ticked) await checkbox.click()
}

async function valueShownIn (field) {
  if (await field.getTagName() === 'select') return chosenOption(field)
  if (await isARadioGroup(field)) return chosenRadio(field)
  if (await isACheckbox(field)) return field.isSelected()
  return field.getAttribute('value')
}

async function chosenOption (list) {
  const chosen = await findAsync(await list.findElements(By.css('option')), option => option.isSelected())
  return chosen ? chosen.getText() : ''
}

async function chooseRadio ({ group, text, property }) {
  const radios = await group.findElements(By.css('input[type=radio]'))
  const radio = await findAsync(radios, async radio => await textOfRadio(radio) === text)
  if (!radio) throw notOfferedError({ property, text, offered: await Promise.all(radios.map(textOfRadio)) })
  await radio.click()
}

async function chosenRadio (group) {
  const chosen = await findAsync(await group.findElements(By.css('input[type=radio]')), radio => radio.isSelected())
  return chosen ? textOfRadio(chosen) : ''
}

function textOfRadio (radio) {
  return radio.getDriver().executeScript('return [...arguments[0].labels].map(label => label.innerText).join(" ").trim()', radio)
}

async function isARadioGroup (element) {
  return await element.getTagName() === 'fieldset' || await element.getAttribute('role') === 'radiogroup'
}

// Browsers ignore read-only on lists of options, checkboxes and radios: people can still change them.
async function isReadOnly (input) {
  if (await input.getTagName() === 'select' || await isACheckbox(input) || await isARadioGroup(input)) return false
  return await input.getAttribute('readonly') !== null
}

async function isACheckbox (element) {
  return await element.getAttribute('type') === 'checkbox'
}

async function isVisibleToUser(element) {
  const displayed = await element.isDisplayed()
  if (!displayed) return false
  const rect = await element.getRect()
  return rect.width > 1 || rect.height > 1
}

async function getTableHeaders (table) {
  const headers = await table.findElements(By.css('thead th'))
  const texts = []
  for (const header of headers) {
    texts.push((await header.getText()).trim().toLowerCase())
  }
  return texts
}

async function getListItems (list) {
  const items = await list.findElements(By.css('li'))
  const texts = []
  for (const item of items) {
    texts.push(await item.getText())
  }
  return texts
}

async function textOfCellWithoutField (row, headers, property) {
  const column = headers.indexOf(property.trim().toLowerCase())
  if (column === -1) return undefined
  const cell = (await (await row()).findElements(By.css('td')))[column]
  if (!cell || (await cell.findElements(By.css('input, textarea'))).length > 0) return undefined
  return cell.getText()
}

function thePage () {
  return undefined
}

module.exports = async function (testUserOptions) {
  const { showBrowser } = testUserOptions ?? {}
  let closed = false
  const recreatedElements = RecreatedElements()
  const partiallyPerceivedNames = PartiallyPerceivedNames()
  const sharedNames = SharedNames()
  const messagesNotReceivedByEveryone = MessagesNotReceivedByEveryone()

  const chrome = await startChrome({ showBrowser })
  const driver = chrome.driver
  const namedElements = NamedElements(driver)
  const messages = Messages(driver)

  const instance = Object.freeze({
    open,
    mustBeAbleTo,
    mustReceiveMessage,
    get,
    getValueFor: get,
    set,
    setValueFor: set,
    doAction,
    getAll,
    close
  })

  async function open (url) {
    mustBeSaid(url, MISSING.page)
    await driver.get(url)
  }

  function doAction (description) {
    return doActionWithin({ description, notFound: `"${description}" not found` })
  }

  async function doActionWithin ({ description, within = thePage, notFound }) {
    mustBeSaid(description, MISSING.action)
    await waitFor(noRunningProgress.bind(this))
    const find = () => findActionFor(description, within)
    const option = await stableElement({ find, name: description, interaction: 'click' })

    if (!option) throw await notFoundError({ kind: 'action', name: description, within, message: notFound })

    await clickUntilItTakes(option, description, find)
  }

  // A row is found again on every use: a person still sees the same row
  // when the page redraws the table.
  function makeRowObject (row, headers) {
    return {
      get: async property => {
        mustBeSaid(property, MISSING.reading)
        return await textOfCellWithoutField(row, headers, property) ?? getWithin({ property, within: row })
      },
      set: (property, value) => setWithin({ property, value, within: row }),
      doAction: description => doActionWithin({ description, within: row, notFound: `Action "${description}" not found in row` })
    }
  }

  // A click only happens if the button pressed is the one released. When the
  // page replaces it on press, a person sees nothing happen and clicks again.
  async function clickUntilItTakes (option, description, find) {
    const deadline = Date.now() + STABILITY_TIMEOUT_MS
    let element = option
    await press(element)
    while (await isDetached(element) && Date.now() < deadline) {
      await release()
      element = await stableElement({ find, name: description, interaction: 'click' })
      if (!element) throw new Error(`"${description}" disappeared when the user pressed it`)
      recreatedElements.note({ name: description, interaction: 'click' })
      await press(element)
    }
    await release()
  }

  function press (element) {
    return driver.actions().move({ origin: element }).press().perform()
  }

  function release () {
    return driver.actions().release().perform()
  }

  async function findActionFor (description, within) {
    return usableElement({ kind: 'action', name: description, within })
  }

  async function usableElement ({ kind, name, within = thePage }) {
    const match = await waitFor(async () => namedElements.usable({ kind, name, within: await within() }))
    if (match?.leftOut) partiallyPerceivedNames.note({ name, leftOut: match.leftOut, heard: match.heard })
    return match?.element
  }

  async function notFoundError ({ kind, name, within = thePage, message }) {
    const hiddenFrom = await namedElements.hiddenFrom({ kind, name, within: await within() })
    if (hiddenFrom) return new Error(`${message}: "${name}" is on the page but hidden from ${hiddenFrom}`)
    return new Error(message)
  }

  // A person waits until the page stops changing before acting on it; acting
  // earlier would hide from the test what a real user would experience.
  async function stableElement ({ find, name, interaction }) {
    const noteRecreation = () => recreatedElements.note({ name, interaction })
    const deadline = Date.now() + STABILITY_TIMEOUT_MS
    while (true) {
      const element = await findNotingRecreations({ find, noteRecreation, deadline })
      if (!element || Date.now() >= deadline || await staysAttached(element)) return element
      noteRecreation()
    }
  }

  async function noRunningProgress(){
    const progressTags = await driver.findElements(By.css('progress'))
    return (progressTags.length == 0)
  }

  function set (property, value) {
    return setWithin({ property, value })
  }

  async function setWithin ({ property, value, within }) {
    mustBeSaid(property, MISSING.writingPlace)
    if (value === undefined || value === null) throw new Error(MISSING.writingText(property))
    await waitFor(noRunningProgress.bind(this))
    await writeUntilItStays(property, value, within)
  }

  // A person whose text vanishes because the field was replaced types it again
  // in the new field; the replacement itself is still a defect to report.
  async function writeUntilItStays (property, value, within) {
    const deadline = Date.now() + STABILITY_TIMEOUT_MS
    let input = await stablePropertyInput(property, 'write', within)
    if (await cannotBeWritten(input)) throw new Error(`User is not able to write in "${property}"`)
    await putValue({ input, value, property })
    while (await isDetached(input) && Date.now() < deadline) {
      recreatedElements.note({ name: property, interaction: 'write' })
      input = await stablePropertyInput(property, 'write', within)
      await putValue({ input, value, property })
    }
  }

  function get (property) {
    return getWithin({ property })
  }

  async function getWithin ({ property, within }) {
    mustBeSaid(property, MISSING.reading)
    await waitFor(noRunningProgress.bind(this))
    const relatedInput = await stablePropertyInput(property, 'read', within)
    const value = await valueShownIn(relatedInput)
    await checkItIsTheOnlyValueNamed({ property, value, within })
    return value
  }

  // Several fields with the same name and value give the same answer whichever
  // is read; with different values no answer can be the right one.
  async function checkItIsTheOnlyValueNamed ({ property, value, within = thePage }) {
    const fields = await namedElements.allUsable({ kind: 'field', name: property, within: await within() })
    if (fields.length < 2) return
    const values = await Promise.all(fields.map(valueShownIn))
    if (values.some(other => other !== value)) {
      const shown = values.map(other => '"' + other + '"').join(', ')
      throw new Error(`Several "${property}" show different values: ${shown}. The user cannot know which one to read`)
    }
    sharedNames.note({ name: property, count: fields.length, value })
  }

  function stablePropertyInput (property, interaction, within) {
    return stableElement({ find: () => getPropertyInput(property, within), name: property, interaction })
  }

  async function getPropertyInput (property, within) {
    const labelWithoutField = await namedElements.labelWithoutField(property)
    if (labelWithoutField) throw new Error(`Missing input field for label "${labelWithoutField}"`)
    const input = await usableElement({ kind: 'field', name: property, within })
    if (!input) throw await notFoundError({ kind: 'field', name: property, within, message: `Property "${property}" not found` })
    return input
  }

  async function waitFor (fn) {
    try {
      return await driver.wait(async function () {
        return fn()
      }, 5000)
    } catch (e) {
      if (e.name != 'TimeoutError') throw e
    }
  }

  async function cannotBeWritten (input) {
    return await isAResultShownByThePage(input) || await isDisabled(input) || await isReadOnly(input)
  }

  async function isDisabled(element){
    const attributeValue = await element.getAttribute('disabled')
    if (attributeValue) return true
  }

  async function getAll (label) {
    if (label) {
      const matchingTable = await stableElement({ find: () => findTableByCaption(label), name: label, interaction: 'read' })
      if (matchingTable) {
        const headers = await getTableHeaders(matchingTable)
        const rows = await matchingTable.findElements(By.css('tbody tr'))
        return rows.map((_, index) => makeRowObject(() => rowOf(label, index), headers))
      }
    }

    const lists = await driver.findElements(By.css('ul, ol'))

    if (!label) {
      if (lists.length === 0) throw new Error('No list found')
      if (lists.length > 1) throw new Error('Multiple lists found, please specify a label')
      return getListItems(lists[0])
    }

    const matchingList = await findListByLabel(lists, label)
    if (matchingList) return getListItems(matchingList)

    throw new Error(`"${label}" not found`)
  }

  async function rowOf (tableLabel, index) {
    const table = await findTableByCaption(tableLabel)
    return (await table.findElements(By.css('tbody tr')))[index]
  }

  async function findTableByCaption (label) {
    const tables = await driver.findElements(By.css('table'))
    for (const table of tables) {
      const captions = await table.findElements(By.css('caption'))
      if (captions.length > 0) {
        const caption = captions[0]
        if (!await isVisibleToUser(caption)) continue
        const captionText = await caption.getText()
        if (captionText.trim().toLowerCase() === label.trim().toLowerCase()) return table
      }
    }
    return null
  }

  async function findListByLabel (lists, label) {
    for (const list of lists) {
      const heading = await driver.executeScript(`
        let sibling = arguments[0].previousElementSibling
        while (sibling) {
          if (/^H[1-6]$/.test(sibling.tagName)) return sibling
          sibling = sibling.previousElementSibling
        }
        return null
      `, list)

      if (heading) {
        if (!await isVisibleToUser(heading)) continue
        const headingText = await heading.getText()
        if (headingText.trim().toLowerCase() === label.trim().toLowerCase()) return list
      }
    }
    return null
  }

  async function mustBeAbleTo (description) {
    mustBeSaid(description, MISSING.ability)
    await waitFor(noRunningProgress.bind(this))
    const option = await stableElement({
      find: () => findActionFor(description),
      name: description,
      interaction: 'check'
    })

    if (!option) throw await notFoundError({ kind: 'action', name: description, message: `User is not able to ${description}` })
  }

  async function mustReceiveMessage (text) {
    mustBeSaid(text, MISSING.message)
    await waitFor(noRunningProgress)
    const message = await stableElement({ find: () => receivedMessage(text), name: text, interaction: 'receive' })
    if (!message) throw await messageNotReceivedError(text)
  }

  async function receivedMessage (text) {
    const message = await waitFor(() => messages.received(text))
    if (message?.leftOut) messagesNotReceivedByEveryone.note({ text, leftOut: message.leftOut })
    return message?.element
  }

  async function messageNotReceivedError (text) {
    const notReceived = `The user did not receive the message "${text}"`
    const hiddenFrom = await messages.hiddenFrom(text)
    if (hiddenFrom) return new Error(`${notReceived}: "${text}" is on the page but hidden from ${hiddenFrom}`)
    return new Error(notReceived)
  }

  async function close () {
    if (closed) return
    closed = true
    await chrome.quit()
    const reports = [recreatedElements.report(), partiallyPerceivedNames.report(), sharedNames.report(), messagesNotReceivedByEveryone.report()].filter(Boolean)
    if (reports.length > 0) throw new Error(reports.join('\n\n'))
  }

  return instance
}
