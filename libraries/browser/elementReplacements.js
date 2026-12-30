// Chrome runs this in each new document, before the application's scripts.
function watchPage () {
  const controls = 'button, a, input, textarea, table'
  const replacedAt = new WeakMap()
  let loadedAt
  window.addEventListener('load', () => {
    if (document.scripts.length) loadedAt = performance.now()
  }, { once: true })

  function controlsIn (nodes) {
    return [...nodes].flatMap(node => {
      if (node.nodeType !== 1) return []
      const inside = [...node.querySelectorAll(controls)]
      return node.matches(controls) ? [node, ...inside] : inside
    })
  }

  function visibleName (element) {
    if (element.tagName === 'BUTTON' || element.tagName === 'A') return element.textContent.trim()
    if (element.type === 'button' || element.type === 'submit') return element.value
    return element.placeholder || element.closest('label')?.textContent.trim()
  }

  function identity (element) {
    if (element.id) return 'id:' + element.id
    const label = element.name || element.getAttribute('aria-label') || visibleName(element)
    return JSON.stringify([element.tagName, element.type, label])
  }

  new window.MutationObserver(changes => {
    // remove() and append() can be separate records in the same update.
    // A node moved elsewhere in the page is still connected.
    const removed = new Map()
    for (const change of changes) {
      for (const element of controlsIn(change.removedNodes)) {
        if (element.isConnected) continue
        if (!removed.has(change.target)) removed.set(change.target, new Set())
        removed.get(change.target).add(identity(element))
      }
    }
    for (const change of changes) {
      const previous = removed.get(change.target)
      if (!previous) continue
      for (const element of controlsIn(change.addedNodes)) {
        if (previous.has(identity(element))) replacedAt.set(element, performance.now())
      }
    }
  }).observe(document, { childList: true, subtree: true })

  window[Symbol.for('html-e2e.replacements')] = (element, period) => {
    const now = performance.now()
    const last = replacedAt.get(element)
    if (last !== undefined && now - last < period) return { replaced: true, wait: period - (now - last) }
    // On a scripted page the first render may still be pending when load fires.
    // Give it half a quiet period from load, never from each interaction.
    const wait = loadedAt === undefined ? 0 : Math.max(0, period / 2 - (now - loadedAt))
    return { replaced: false, wait }
  }
}

module.exports = async function observeReplacements (driver) {
  if (!driver.sendDevToolsCommand) return () => null
  try {
    await driver.sendDevToolsCommand('Page.addScriptToEvaluateOnNewDocument', { source: '(' + watchPage + ')()' })
  } catch (error) {
    if (['UnknownCommandError', 'UnknownMethodError', 'UnsupportedOperationError'].includes(error.name)) return () => null
    throw error
  }
  return (element, period) => driver.executeScript(
    'return window[Symbol.for("html-e2e.replacements")]?.(arguments[0], arguments[1]) ?? null', element, period)
}
