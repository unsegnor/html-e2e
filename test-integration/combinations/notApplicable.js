const everyElement = () => true
const actions = element => element.kind === 'action'
const fields = element => element.kind === 'field'
const inputButtons = element => element.description.startsWith('input ')
const allBut = include => element => !include(element)
const namedBy = way => element => element.namedBy === way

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
    reason: 'Fields hold values rather than icon or image content; accessible field names are tested in TestingFieldAccessibleNames.spec.js'
  },
  {
    situation: /^it shows only an (icon whose svg title|image|icon and its name is visually hidden text)/,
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
    situation: 'two elements have the same name',
    elements: everyElement,
    reason: 'Not decided yet: should the user use the first one, or report that the name is ambiguous?'
  }
]
