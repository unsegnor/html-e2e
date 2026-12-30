const assert = require('node:assert/strict')
const vm = require('node:vm')
const observeReplacements = require('./elementReplacements')

describe('observing controls replaced on the page', function () {
  it('does not wait for a stable control, including on later visits to a scripted page', async function () {
    const page = await browser()
    const save = control('BUTTON', 'save')
    assert.equal((await page.status(save)).wait, 0)

    page.load({ scripted: true })
    page.advance(200)
    assert.equal((await page.status(save)).wait, 0)
    assert.equal((await page.status(save)).wait, 0)
  })

  it('covers the first render on a scripted page without reporting a replacement on load', async function () {
    const page = await browser()
    page.load({ scripted: true })
    const save = control('BUTTON', 'save')
    const initial = await page.status(save)
    assert.equal(initial.replaced, false)
    assert.ok(initial.wait > 0 && initial.wait < 200)
    page.advance(20)
    assert.equal((await page.status(save)).wait, initial.wait - 20)
  })

  it('records replacements before the first query, including controls inside a redrawn container', async function () {
    const page = await browser()
    const save = control('BUTTON', 'save')
    const input = control('INPUT', 'name')
    page.mutate(change([container(control('BUTTON', 'save'), control('INPUT', 'name'))], [container(save, input)]))
    page.advance(75)
    assert.equal((await page.status(save)).replaced, true)
    assert.equal((await page.status(input)).wait, 125)
    assert.equal((await page.status(control('INPUT', 'untouched'))).wait, 0)
    page.advance(125)
    assert.equal((await page.status(input)).replaced, false)
    assert.equal((await page.status(save)).wait, 0)
  })

  it('restarts the quiet period for each new node and forgets the history on navigation', async function () {
    const page = await browser()
    const first = control('TEXTAREA', 'comments')
    const second = control('TEXTAREA', 'comments')
    page.mutate(change([control('TEXTAREA', 'comments')], [first]))
    page.advance(150)
    page.mutate(change([first], [second]))
    page.advance(100)
    assert.equal((await page.status(second)).wait, 100)
    page.load()
    assert.equal((await page.status(second)).wait, 0)
  })

  it('ignores unrelated additions, removals and moves of the same node', async function () {
    const page = await browser()
    const save = control('BUTTON', 'save')
    const cancel = control('BUTTON', 'cancel')
    const moved = control('A', 'help')
    page.mutate(change([], [save]))
    page.mutate(change([control('BUTTON', 'other')], []))
    page.mutate(change([control('BUTTON', 'save')], [cancel]))
    page.mutate(change([moved], [moved]))
    for (const element of [save, cancel, moved]) assert.equal((await page.status(element)).wait, 0)
  })

  it('recognises a removal and insertion at the same parent in one update', async function () {
    const page = await browser()
    const link = control('A', 'next')
    const parent = {}
    page.mutate(change([control('A', 'next')], [], parent), change([], [link], parent))
    assert.equal((await page.status(link)).replaced, true)
  })

  it('recognises controls without ids, independently of what the user typed', async function () {
    const page = await browser()
    const field = value => ({ ...control('INPUT'), type: 'text', closest: () => null, value })
    const button = value => ({ ...control('INPUT'), type: 'submit', value })
    const save = button('Save')
    const cancel = button('Cancel')
    const email = field('')
    page.mutate(change([field('old'), button('Save')], [email, save, cancel]))
    assert.equal((await page.status(email)).replaced, true)
    assert.equal((await page.status(save)).replaced, true)
    assert.equal((await page.status(cancel)).replaced, false)
  })

  it('does not associate similar controls in different parts of the page', async function () {
    const page = await browser()
    const button = () => ({ ...control('BUTTON'), textContent: 'Save' })
    const save = button()
    page.mutate(change([button()], []), change([], [save]))
    assert.equal((await page.status(save)).replaced, false)
  })

  it('falls back when the driver or document cannot run the observer', async function () {
    const unsupported = await observeReplacements({})
    assert.equal(await unsupported(), null)
    const blocked = await observeReplacements({
      sendDevToolsCommand: async () => { throw Object.assign(new Error(), { name: 'UnknownCommandError' }) }
    })
    assert.equal(await blocked(), null)
    const page = await browser()
    page.withoutPreload()
    assert.equal(await page.status(control('BUTTON', 'save')), null)
  })

  it('does not hide unexpected driver errors', async function () {
    const error = new Error('session lost')
    await assert.rejects(observeReplacements({ sendDevToolsCommand: async () => { throw error } }), error)
  })
})

function control (tagName, id) {
  return { tagName, id, nodeType: 1, matches: () => true, querySelectorAll: () => [], getAttribute: () => null }
}

function container (...controls) {
  return { nodeType: 1, matches: () => false, querySelectorAll: () => controls }
}

function change (removedNodes, addedNodes, target = {}) {
  for (const node of removedNodes) node.isConnected = false
  for (const node of addedNodes) node.isConnected = true
  return { target, removedNodes, addedNodes }
}

async function browser () {
  let preload, context, notify, now
  const read = await observeReplacements({
    async sendDevToolsCommand (command, { source }) {
      assert.equal(command, 'Page.addScriptToEvaluateOnNewDocument')
      preload = source
    },
    executeScript (script, ...args) {
      context.args = args
      return vm.runInNewContext('(function () { ' + script + ' }).apply(null, args)', context)
    }
  })

  function load ({ scripted = false } = {}) {
    let onLoad
    now = 0
    context = {
      document: { scripts: scripted ? [{}] : [] },
      performance: { now: () => now },
      addEventListener: (event, callback) => { if (event === 'load') onLoad = callback },
      MutationObserver: class {
        constructor (callback) { notify = callback }
        observe () {}
      }
    }
    context.window = context
    vm.runInNewContext(preload, context)
    onLoad()
  }

  load()
  return {
    load,
    withoutPreload: () => { context = { window: {} } },
    advance: ms => { now += ms },
    mutate: (...records) => notify(records),
    status: element => read(element, 200)
  }
}
