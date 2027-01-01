const TEXT_VALUES = { shown: '18', other: '40', new: 'new value' }
const TICKED = { shown: true, other: false, new: false }
const DATES = { shown: '2026-12-31', other: '2025-01-15', new: '2027-03-04' }
const TABLE = 'people'
const MARK_CLICKED = "document.getElementById('result').value = document.querySelector('progress') ? 'clicked while loading' : 'clicked'"
const MARK_OTHER_CLICKED = "document.getElementById('result').value = 'clicked another element'"

const actions = [
  action({
    description: 'button',
    nameIsIn: 'innerText',
    html: ({ name, attributes }) => `<button ${attributes}>${name}</button>`
  }),
  action({
    description: 'input button',
    nameIsIn: 'value',
    html: ({ name, attributes }) => `<input type="button" ${attributes} value="${name}">`
  }),
  action({
    description: 'input submit',
    nameIsIn: 'value',
    html: ({ name, attributes }) => `<input type="submit" ${attributes} value="${name}">`
  }),
  action({
    description: 'link',
    nameIsIn: 'innerText',
    html: ({ name, attributes }) => `<a href="#" ${attributes}>${name}</a>`
  })
]

const fields = [
  fieldNamedByLabel({ type: 'text' }),
  fieldNamedByPlaceholder({ type: 'text' }),
  fieldNamedByLabel({ type: 'textarea' }),
  fieldNamedByPlaceholder({ type: 'textarea' }),
  fieldNamedByLabel({ type: 'password' }),
  dateFieldNamedByLabel(),
  fieldNamedByPlaceholder({ type: 'password' }),
  fieldNamedByColumnHeader(),
  outputNamedByLabel(),
  selectNamedByLabel(),
  checkboxNamedByLabel(),
  radioGroupNamedByLegend()
]

const messages = [
  message({
    description: 'message in a status region',
    html: ({ text, attributes }) => `<div role="status" ${attributes}>${text}</div>`
  }),
  message({
    description: 'message in an alert',
    html: ({ text, attributes }) => `<div role="alert" ${attributes}>${text}</div>`
  }),
  message({
    description: 'message in a live region',
    html: ({ text, attributes }) => `<div aria-live="polite" ${attributes}>${text}</div>`
  }),
  message({
    description: 'message in an output without a label',
    html: ({ text, attributes }) => `<output ${attributes}>${text}</output>`
  })
]

function action ({ description, nameIsIn, html }) {
  return {
    description,
    kind: 'action',
    namedBy: 'its text',
    render: ({ name, nameAttributes = '', controlAttributes = '', asAnotherElement = false }) =>
      (asAnotherElement ? '' : resultField()) +
      html({ name, attributes: `id="${ids(asAnotherElement).control}" onclick="${asAnotherElement ? MARK_OTHER_CLICKED : MARK_CLICKED}" ${nameAttributes} ${controlAttributes}` }),
    rename: newName => setProperty(ids().control, nameIsIn, newName),
    fill: () => ''
  }
}

function message ({ description, html }) {
  return {
    description,
    kind: 'message',
    namedBy: 'its text',
    render: ({ name, nameAttributes = '', controlAttributes = '', asAnotherElement = false, announced = true }) => {
      const attributes = `id="${ids(asAnotherElement).control}" ${nameAttributes} ${controlAttributes}`
      return announced ? html({ text: name, attributes }) : `<p ${attributes}>${name}</p>`
    },
    rename: newText => setProperty(ids().control, 'innerText', newText),
    fill: () => ''
  }
}

function fieldNamedByLabel ({ type, values = TEXT_VALUES }) {
  return {
    description: `${type} field named by a label`,
    kind: 'field',
    namedBy: 'label',
    values,
    render: ({ name, value = values.shown, nameAttributes = '', controlAttributes = '', asAnotherElement = false }) => {
      const { nameHolder, control } = ids(asAnotherElement)
      return `<label id="${nameHolder}" for="${control}" ${nameAttributes}>${name}</label>` +
        field({ type, value, attributes: `id="${control}" ${controlAttributes}` })
    },
    rename: newName => setProperty(ids().nameHolder, 'innerText', newName),
    fill: value => setProperty(ids().control, 'value', value)
  }
}

function dateFieldNamedByLabel () {
  return {
    ...fieldNamedByLabel({ type: 'date', values: DATES }),
    valueExamples: [
      { description: 'is empty', value: '' },
      { description: 'has a day and a month that could be swapped', value: '2027-01-05' },
      { description: 'is the 29th of February of a leap year', value: '2028-02-29' }
    ]
  }
}

function fieldNamedByPlaceholder ({ type }) {
  return {
    description: `${type} field named by a placeholder`,
    kind: 'field',
    namedBy: 'placeholder',
    render: ({ name, value = TEXT_VALUES.shown, nameAttributes = '', controlAttributes = '', asAnotherElement = false }) =>
      field({ type, value, attributes: `id="${ids(asAnotherElement).control}" placeholder="${name}" ${nameAttributes} ${controlAttributes}` }),
    rename: newName => setProperty(ids().control, 'placeholder', newName),
    fill: value => setProperty(ids().control, 'value', value)
  }
}

function fieldNamedByColumnHeader () {
  return {
    description: 'text field under a column header',
    kind: 'field',
    namedBy: 'column header',
    isInATable: true,
    render: ({ name, value = TEXT_VALUES.shown, nameAttributes = '', controlAttributes = '', asAnotherElement = false }) => {
      const { nameHolder, control } = ids(asAnotherElement)
      return `<table><caption>${asAnotherElement ? 'others' : TABLE}</caption>` +
        `<thead><tr><th>name</th><th id="${nameHolder}" ${nameAttributes}>${name}</th></tr></thead>` +
        `<tbody><tr><td>Ana</td><td>${field({ type: 'text', value, attributes: `id="${control}" ${controlAttributes}` })}</td></tr></tbody></table>`
    },
    rename: newName => setProperty(ids().nameHolder, 'innerText', newName),
    fill: value => setProperty(ids().control, 'value', value)
  }
}

function outputNamedByLabel () {
  return {
    description: 'result shown in an output named by a label',
    kind: 'field',
    namedBy: 'label',
    writable: false,
    render: ({ name, value = TEXT_VALUES.shown, nameAttributes = '', controlAttributes = '', asAnotherElement = false }) => {
      const { nameHolder, control } = ids(asAnotherElement)
      return `<label id="${nameHolder}" for="${control}" ${nameAttributes}>${name}</label>` +
        `<output id="${control}" ${controlAttributes}>${value}</output>`
    },
    rename: newName => setProperty(ids().nameHolder, 'innerText', newName),
    fill: value => setProperty(ids().control, 'value', value)
  }
}

function selectNamedByLabel () {
  return {
    description: 'list of options named by a label',
    kind: 'field',
    namedBy: 'label',
    readOnlyIsIgnored: true,
    offersOptions: true,
    render: ({ name, value = TEXT_VALUES.shown, nameAttributes = '', controlAttributes = '', asAnotherElement = false, offersTheNewValue = true, alsoOffering = [], offersNothing = false }) => {
      const { nameHolder, control } = ids(asAnotherElement)
      const options = (offersNothing ? [] : offeredOptions({ value, offersTheNewValue, alsoOffering }))
        .map(option => `<option value="${codeOf(option)}"${option === value ? ' selected' : ''}>${option}</option>`)
      return `<label id="${nameHolder}" for="${control}" ${nameAttributes}>${name}</label>` +
        `<select id="${control}" ${controlAttributes}>${options.join('')}</select>`
    },
    rename: newName => setProperty(ids().nameHolder, 'innerText', newName),
    fill: value => setProperty(ids().control, 'value', codeOf(value))
  }
}

function radioGroupNamedByLegend () {
  return {
    description: 'group of radio options named by a legend',
    kind: 'field',
    namedBy: 'legend',
    readOnlyIsIgnored: true,
    offersOptions: true,
    render: ({ name, value = TEXT_VALUES.shown, nameAttributes = '', controlAttributes = '', asAnotherElement = false, offersTheNewValue = true, alsoOffering = [], nothingChosen = false }) => {
      const { nameHolder, control } = ids(asAnotherElement)
      const options = offeredOptions({ value, offersTheNewValue, alsoOffering })
        .map(option => `<label><input type="radio" name="${control}" value="${codeOf(option)}"${option === value && !nothingChosen ? ' checked' : ''}>${option}</label>`)
      return `<fieldset id="${control}" ${controlAttributes}><legend id="${nameHolder}" ${nameAttributes}>${name}</legend>${options.join('')}</fieldset>`
    },
    rename: newName => setProperty(ids().nameHolder, 'innerText', newName),
    fill: value => `document.querySelector('#${ids().control} input[value="${codeOf(value)}"]').checked = true`
  }
}

function offeredOptions ({ value, offersTheNewValue, alsoOffering }) {
  const { shown, other } = TEXT_VALUES
  return [...new Set([value, shown, other, ...(offersTheNewValue ? [TEXT_VALUES.new] : []), ...alsoOffering])]
}

// What the page sends is not what the user sees, so reading it gives away
// whether the user is told the option they chose.
function codeOf (option) {
  return `code-${option}`
}

function checkboxNamedByLabel () {
  return {
    description: 'checkbox named by a label',
    kind: 'field',
    namedBy: 'label',
    readOnlyIsIgnored: true,
    values: TICKED,
    valueExamples: [
      { description: 'is ticked', value: true },
      { description: 'is not ticked', value: false }
    ],
    render: ({ name, value = TICKED.shown, nameAttributes = '', controlAttributes = '', asAnotherElement = false }) => {
      const { nameHolder, control } = ids(asAnotherElement)
      return `<input type="checkbox" id="${control}" ${value ? 'checked' : ''} ${controlAttributes}>` +
        `<label id="${nameHolder}" for="${control}" ${nameAttributes}>${name}</label>`
    },
    rename: newName => setProperty(ids().nameHolder, 'innerText', newName),
    fill: value => `document.getElementById('${ids().control}').checked = ${value}`
  }
}

function field ({ type, value, attributes }) {
  if (type === 'textarea') return `<textarea ${attributes}>${value}</textarea>`
  return `<input type="${type}" ${attributes} value="${value}">`
}

function ids (ofAnotherElement = false) {
  const prefix = ofAnotherElement ? 'another-' : ''
  return { nameHolder: `${prefix}name-holder`, control: `${prefix}control` }
}

function resultField () {
  return '<label for="result">Result</label><input type="text" id="result">'
}

function setProperty (id, property, value) {
  return `document.getElementById('${id}').${property} = '${value}'`
}

const onThePage = {
  description: '',
  around: page => page,
  whoActs: user => user,
  offers: () => true,
  containers: []
}

const inATableRow = {
  description: ' in a table row',
  around: (page, element) => element.isInATable ? page : `<table><caption>${TABLE}</caption><thead><tr><th>name</th><th>actions</th></tr></thead>` +
    `<tbody><tr><td>Ana</td><td>${page}</td></tr></tbody></table>`,
  whoActs: async user => (await user.getAll(TABLE))[0],
  offers: interaction => ['doAction', 'get', 'set'].includes(interaction),
  containers: [TABLE]
}

function placed (place) {
  return element => ({
    values: TEXT_VALUES,
    ...element,
    description: element.description + place.description,
    place: { ...place, around: page => place.around(page, element) }
  })
}

module.exports = {
  elements: [
    ...[...actions, ...fields, ...messages].map(placed(onThePage)),
    ...[...actions, ...fields.filter(field => field.isInATable)].map(placed(inATableRow))
  ],
  TEXT_VALUES
}
