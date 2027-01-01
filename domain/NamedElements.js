const EVERYONE = 'everyone'
const SCREEN_READER_USERS = 'screen reader users'
const PEOPLE_WITHOUT_SCREEN_READER = 'people who do not use a screen reader'

const CANDIDATES_SCRIPT = String.raw`
  const kind = arguments[0]
  const where = arguments[1] || document

  function perceivable (element) {
    if (!element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false
    const rect = element.getBoundingClientRect()
    return rect.width > 1 || rect.height > 1
  }

  function visibleText (node) {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent
    if (node.nodeType !== Node.ELEMENT_NODE) return ''
    if (node.tagName.toLowerCase() === 'svg' || !perceivable(node)) return ''
    return [...node.childNodes].map(visibleText).join('')
  }

  function referenced (element) {
    const ids = (element.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean)
    return ids.map(id => document.getElementById(id)).filter(Boolean)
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
    return {
      element,
      perceivable: perceivable(element),
      disabled: element.disabled === true || element.hasAttribute('disabled'),
      visibleNames: [shown, ...referenced(element).filter(perceivable).map(visibleText)],
      tooltips: [...attributes(element, 'title'), ...[...element.querySelectorAll('svg title')].map(title => title.textContent)],
      onlyHeardNames: [...attributes(element, 'aria-label'), ...alternativeTexts(element)],
      hiddenTexts: hiddenTexts(element),
      allText: [element.textContent, element.value || '', ...attributes(element, 'aria-label', 'title'), ...alternativeTexts(element), ...referenced(element).map(target => target.textContent)]
    }
  }

  function columnHeaders (element) {
    const cell = element.closest('td')
    const header = cell && cell.closest('table').querySelectorAll('thead th')[cell.cellIndex]
    return header ? [header] : []
  }

  // Screen readers announce the column header when entering a cell, unless
  // the header is removed from them.
  function announcedHeader (headers) {
    const announced = headers.filter(header => !header.closest('[aria-hidden="true"]') && header.checkVisibility({ visibilityProperty: true }))
    return announced.map(header => header.textContent).join(' ')
  }

  function describeField (element) {
    const labels = [...element.labels]
    const headers = columnHeaders(element)
    return {
      element,
      perceivable: perceivable(element),
      disabled: false,
      visibleNames: [
        ...labels.filter(perceivable).map(visibleText),
        ...attributes(element, 'placeholder'),
        ...referenced(element).filter(perceivable).map(visibleText),
        ...headers.filter(perceivable).map(visibleText)
      ],
      tooltips: [],
      onlyHeardNames: attributes(element, 'aria-label'),
      hiddenTexts: [],
      heardWithoutName: announcedHeader(headers),
      allText: [...labels.map(label => label.textContent), ...attributes(element, 'placeholder', 'aria-label'), ...referenced(element).map(target => target.textContent), ...headers.map(header => header.textContent)]
    }
  }

  function describeGroup (group) {
    const legends = [...group.children].filter(child => child.tagName.toLowerCase() === 'legend')
    return {
      element: group,
      perceivable: perceivable(group),
      disabled: false,
      visibleNames: [...legends.filter(perceivable).map(visibleText), ...referenced(group).filter(perceivable).map(visibleText)],
      tooltips: [],
      onlyHeardNames: attributes(group, 'aria-label'),
      hiddenTexts: [],
      allText: [...legends.map(legend => legend.textContent), ...attributes(group, 'aria-label'), ...referenced(group).map(target => target.textContent)]
    }
  }

  if (kind === 'action') {
    return [...where.querySelectorAll('button, a, input[type=button], input[type=submit]')].map(describeAction)
  }
  return [...where.querySelectorAll('output, select, input[type=checkbox], input[type=date], textarea, input:not([type]), input[type=text], input[type=password], input[type=email], input[type=search], input[type=number], input[type=tel], input[type=url]')].map(describeField)
    .concat([...where.querySelectorAll('fieldset:has(input[type=radio]), [role=radiogroup]')].map(describeGroup))
`

const LABELS_WITHOUT_FIELD_SCRIPT = `
  return [...document.querySelectorAll('label[for]')]
    .filter(label => !document.getElementById(label.htmlFor))
    .map(label => label.innerText)
`

function normalize (text) {
  return text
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
  async function usable ({ kind, name, within }) {
    for (const candidate of await candidatesNamed({ kind, name, within })) {
      const perception = await perceptionOf(candidate, name)
      if (perception.usable) return { element: candidate.element, ...perception }
    }
  }

  async function allUsable ({ kind, name, within }) {
    const elements = []
    for (const candidate of await candidatesNamed({ kind, name, within })) {
      if ((await perceptionOf(candidate, name)).usable) elements.push(candidate.element)
    }
    return elements
  }

  async function hiddenFrom ({ kind, name, within }) {
    for (const candidate of await candidatesNamed({ kind, name, within })) {
      const perception = await perceptionOf(candidate, name)
      if (perception.hiddenFrom) return perception.hiddenFrom
    }
  }

  async function labelWithoutField (name) {
    const labels = await driver.executeScript(LABELS_WITHOUT_FIELD_SCRIPT)
    return labels.find(label => normalize(label) === normalize(name))
  }

  async function candidatesNamed ({ kind, name, within }) {
    const candidates = await driver.executeScript(CANDIDATES_SCRIPT, kind, within)
    return candidates
      .filter(candidate => !candidate.disabled)
      .filter(candidate => candidate.allText.some(text => normalize(text).includes(normalize(name))))
  }

  return Object.freeze({ usable, allUsable, hiddenFrom, labelWithoutField })
}

// A name counts when people looking at the page and people using a screen
// reader both get it; a title counts too, as both can reach it.
async function perceptionOf (candidate, name) {
  const matches = text => normalize(text) === normalize(name)
  const heard = await candidate.element.getAccessibleName() || candidate.heardWithoutName || ''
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
