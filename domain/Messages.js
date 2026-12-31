const EVERYONE = 'everyone'
const SCREEN_READER_USERS = 'screen reader users'
const PEOPLE_WITHOUT_SCREEN_READER = 'people who do not use a screen reader'

const MESSAGES_SCRIPT = String.raw`
  const wanted = normalize(arguments[0])
  const LIVE = '[role=status], [role=alert], [role=log], [aria-live]:not([aria-live=off]), output'

  function normalize (text) {
    return text.toLowerCase().replace(/\s+/g, ' ').trim().replace(/(:|\.\.\.)$/, '').trim()
  }

  function shown (element) {
    if (!element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false
    const rect = element.getBoundingClientRect()
    return rect.width > 1 || rect.height > 1
  }

  function visibleText (node) {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent
    if (node.nodeType !== Node.ELEMENT_NODE || !shown(node)) return ''
    return [...node.childNodes].map(visibleText).join('')
  }

  // Screen readers read visually hidden text, but not text removed from them
  // or from the rendering.
  function heardText (node) {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent
    if (node.nodeType !== Node.ELEMENT_NODE) return ''
    if (node.getAttribute('aria-hidden') === 'true' || !node.checkVisibility({ visibilityProperty: true })) return ''
    return [...node.childNodes].map(heardText).join('')
  }

  function announcedByScreenReaders (element) {
    return element.closest(LIVE) !== null && !element.parentElement?.closest('[aria-hidden="true"]') && normalize(heardText(element)) === wanted
  }

  const holders = [...document.body.querySelectorAll('*')]
    .filter(element => normalize(element.textContent) === wanted)
    .filter(element => ![...element.children].some(child => normalize(child.textContent) === wanted))

  return holders.map(element => ({
    element,
    shown: normalize(visibleText(element)) === wanted,
    announced: announcedByScreenReaders(element)
  }))
`

// A message reaches someone when they see it or their screen reader
// announces it as it appears; it is a defect when it does not reach everyone.
function reception ({ shown, announced }) {
  if (shown && announced) return { received: true }
  if (shown) return { received: true, leftOut: SCREEN_READER_USERS }
  if (announced) return { received: true, leftOut: PEOPLE_WITHOUT_SCREEN_READER }
  return { hiddenFrom: EVERYONE }
}

module.exports = function Messages (driver) {
  async function received (text) {
    const receptions = (await driver.executeScript(MESSAGES_SCRIPT, text))
      .map(holder => ({ element: holder.element, ...reception(holder) }))
    return receptions.find(found => found.received && !found.leftOut) ??
      receptions.find(found => found.received)
  }

  async function hiddenFrom (text) {
    const holders = await driver.executeScript(MESSAGES_SCRIPT, text)
    return holders.length > 0 ? EVERYONE : undefined
  }

  return Object.freeze({ received, hiddenFrom })
}
