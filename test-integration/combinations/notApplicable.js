const actions = element => element.kind === 'action'
const fields = element => element.kind === 'field'
const inputButtons = element => element.description.startsWith('input ')
const allBut = include => element => !include(element)
const namedBy = way => element => element.namedBy === way
const inATableRow = element => element.description.endsWith('in a table row')
const resultsShownByThePage = element => element.writable === false

module.exports = [
  {
    situation: 'its label ends with a colon',
    elements: allBut(namedBy('label')),
    reason: 'Only labels are written with a trailing colon'
  },
  {
    situation: 'its placeholder ends with dots',
    elements: allBut(namedBy('placeholder')),
    reason: 'Only placeholders announce the expected text with dots'
  },
  {
    situation: /^it shows only an (icon|image)/,
    elements: fields,
    reason: 'A field is named by its label or placeholder; other ways of naming a field are issue #450'
  },
  {
    situation: /^it shows only an (icon whose svg title|image|icon and its name is (visually hidden|hidden) text)/,
    elements: inputButtons,
    reason: 'An input button can only show text in its value, not an image or other elements'
  },
  {
    situation: 'it is read-only',
    elements: actions,
    reason: 'Read-only only exists for fields that hold text; actions are disabled instead'
  },
  {
    situation: 'the page recreates it when the user focuses it',
    interactions: ['get', 'mustBeAbleTo'],
    reason: 'Reading a field or checking that an action is available does not focus anything'
  },
  {
    situation: 'the page recreates it when the user focuses it',
    elements: resultsShownByThePage,
    reason: 'Nobody can write in a result, so the user never focuses it'
  },
  {
    situation: 'the page removes it as soon as the user presses it',
    elements: fields,
    reason: 'Fields are written in, not pressed'
  },
  {
    situation: 'the page does not have it',
    elements: element => inATableRow(element) && element.isInATable,
    reason: 'Without the table there is no row to read from'
  },
  {
    situation: /^two elements have the same name/,
    interactions: ['doAction', 'mustBeAbleTo', 'set'],
    reason: 'Not decided yet: pressing or writing in only one of them changes what happens'
  },
  {
    situation: /^two elements have the same name/,
    elements: inATableRow,
    reason: 'A row has one cell per column, so its own names do not repeat'
  }
]
