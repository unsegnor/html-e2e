const EVERYONE = 'everyone'
const SCREEN_READER_USERS = 'screen reader users'
const PEOPLE_WITHOUT_SCREEN_READER = 'people who do not use a screen reader'

const CANDIDATES_SCRIPT = String.raw`
  const kind = arguments[0]

  function perceivable (element) {
    if (!element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false
    const rect = element.getBoundingClientRect()
    return rect.width > 1 || rect.height > 1
  }

  function visibleText (node, exclude) {
    if (node === exclude) return ''
    if (node.nodeType === Node.TEXT_NODE) return node.textContent
    if (node.nodeType !== Node.ELEMENT_NODE) return ''
    if (node.tagName.toLowerCase() === 'svg' || !perceivable(node)) return ''
    return [...node.childNodes].map(child => visibleText(child, exclude)).join('')
  }

  function rawText (node, exclude) {
    if (node === exclude) return ''
    if (node.nodeType === Node.TEXT_NODE) return node.textContent
    if (node.nodeType !== Node.ELEMENT_NODE) return ''
    return [...node.childNodes].map(child => rawText(child, exclude)).join('')
  }

  function referenced (element) {
    const ids = (element.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean)
    return ids.map(id => document.getElementById(id)).filter(Boolean)
  }

  function joinedNames (elements, read) {
    const text = elements.map(read).map(part => part.trim()).filter(Boolean).join(' ')
    return text ? [text] : []
  }

  function hiddenTexts (element) {
    return [...element.querySelectorAll('*')].filter(child => !perceivable(child)).map(child => child.textContent)
  }

  function attributes (element, ...names) {
    return names.map(name => element.getAttribute(name)).filter(value => value !== null)
  }

  function alternativeTexts (element) {
    return [...element.querySelectorAll('img[alt]')].map(image => image.alt)
  }

  function describeAction (element) {
    const shown = element.tagName.toLowerCase() === 'input' ? element.value : visibleText(element)
    const refs = referenced(element)
    return {
      element,
      perceivable: perceivable(element),
      disabled: element.disabled === true || element.hasAttribute('disabled'),
      visibleNames: [shown, ...joinedNames(refs.filter(perceivable), visibleText)],
      tooltips: [...attributes(element, 'title'), ...[...element.querySelectorAll('svg title')].map(title => title.textContent)],
      onlyHeardNames: [...attributes(element, 'aria-label'), ...alternativeTexts(element)],
      hiddenTexts: hiddenTexts(element),
      allText: [element.textContent, element.value || '', ...attributes(element, 'aria-label', 'title'), ...alternativeTexts(element), ...joinedNames(refs, target => target.textContent)]
    }
  }

  function describeField (element) {
    const labels = [...element.labels]
    const refs = referenced(element)
    return {
      element,
      perceivable: perceivable(element),
      disabled: false,
      visibleNames: [
        ...joinedNames(labels.filter(perceivable), label => visibleText(label, element)),
        ...attributes(element, 'placeholder'),
        ...joinedNames(refs.filter(perceivable), visibleText)
      ],
      tooltips: attributes(element, 'title'),
      onlyHeardNames: attributes(element, 'aria-label'),
      hiddenTexts: [],
      allText: [
        ...joinedNames(labels, label => rawText(label, element)),
        ...attributes(element, 'placeholder', 'aria-label', 'title'),
        ...joinedNames(refs, target => target.textContent)
      ]
    }
  }

  if (kind === 'action') {
    return [...document.querySelectorAll('button, a, input[type=button], input[type=submit]')].map(describeAction)
  }
  return [...document.querySelectorAll('textarea, input:not([type]), input[type=text], input[type=password], input[type=email], input[type=search], input[type=number], input[type=tel], input[type=url]')].map(describeField)
`

const LABELS_WITHOUT_FIELD_SCRIPT = `
  return [...document.querySelectorAll('label[for]')]
    .filter(label => !document.getElementById(label.htmlFor))
    .map(label => label.innerText)
`

function normalize (text) {
  return (text ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(:|\.\.\.)$/, '')
    .trim()
}

function hiddenTextIsHeard (heard, name) {
  return normalize(heard).includes(normalize(name))
}

module.exports = function NamedElements (driver) {
  async function usable ({ kind, name }) {
    for (const candidate of await candidatesNamed({ kind, name })) {
      const perception = await perceptionOf(candidate, name)
      if (perception.usable) return { element: candidate.element, ...perception }
    }
  }

  async function hiddenFrom ({ kind, name }) {
    for (const candidate of await candidatesNamed({ kind, name })) {
      const perception = await perceptionOf(candidate, name)
      if (perception.hiddenFrom) return perception.hiddenFrom
    }
  }

  async function labelWithoutField (name) {
    const labels = await driver.executeScript(LABELS_WITHOUT_FIELD_SCRIPT)
    return labels.find(label => normalize(label) === normalize(name))
  }

  async function candidatesNamed ({ kind, name }) {
    const candidates = await driver.executeScript(CANDIDATES_SCRIPT, kind)
    return candidates
      .filter(candidate => !candidate.disabled)
      .filter(candidate => candidate.allText.some(text => normalize(text).includes(normalize(name))))
  }

  return Object.freeze({ usable, hiddenFrom, labelWithoutField })
}

// A name counts when people looking at the page and people using a screen
// reader both get it; a title counts too, as both can reach it.
async function perceptionOf (candidate, name) {
  const matches = text => normalize(text) === normalize(name)
  const heard = await candidate.element.getAccessibleName()
  const seen = candidate.perceivable && candidate.visibleNames.some(matches)

  if (candidate.perceivable && candidate.tooltips.some(matches)) return { usable: true }
  if (seen && matches(heard)) return { usable: true }
  if (seen && heard === '') return { hiddenFrom: SCREEN_READER_USERS }
  if (seen) return { usable: true, leftOut: SCREEN_READER_USERS, heard }
  if (matches(heard) && candidate.onlyHeardNames.some(matches)) return { usable: true, leftOut: PEOPLE_WITHOUT_SCREEN_READER }
  if (matches(heard)) return { hiddenFrom: PEOPLE_WITHOUT_SCREEN_READER }
  if (candidate.hiddenTexts.some(matches)) return { hiddenFrom: hiddenTextIsHeard(heard, name) ? PEOPLE_WITHOUT_SCREEN_READER : EVERYONE }
  if (candidate.allText.some(matches)) return { hiddenFrom: EVERYONE }
  return {}
}
