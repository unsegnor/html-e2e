const actions = element => element.kind === 'action'
const fields = element => element.kind === 'field'
const inputButtons = element => element.description.startsWith('input ')
const allBut = include => element => !include(element)
const namedBy = way => element => element.namedBy === way
const inATableRow = element => element.description.endsWith('in a table row')
const resultsShownByThePage = element => element.writable === false
const messages = element => element.kind === 'message'
const controls = allBut(messages)
const offeringOptions = element => element.offersOptions === true
const radioGroups = namedBy('legend')
const listsOfOptions = element => offeringOptions(element) && !radioGroups(element)

module.exports = [
  {
    situation: 'its label ends with a colon',
    elements: element => !namedBy('label')(element) && !namedBy('legend')(element),
    reason: 'Only labels and legends are written with a trailing colon'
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
    situation: /^it shows only an (icon|image)/,
    elements: messages,
    reason: 'Not decided yet: a message shown only as an icon'
  },
  {
    situation: 'screen readers hear another name than the one shown',
    elements: messages,
    reason: 'A live region announces its text; aria-label names the region, not the message'
  },
  {
    situation: 'it is shown but not announced to screen readers',
    elements: controls,
    reason: 'Only messages are announced as they appear; controls are announced when the user reaches them'
  },
  {
    situation: 'it is shown but not announced to screen readers',
    elements: element => messages(element) && element.description !== 'message in a status region',
    reason: 'Without a live region every kind of message is the same plain text'
  },
  {
    situation: /^it is (disabled|read-only)$/,
    elements: messages,
    reason: 'Only controls can be disabled or read-only'
  },
  {
    situation: 'the page removes it as soon as the user presses it',
    elements: messages,
    reason: 'Messages are read, not pressed'
  },
  {
    situation: 'two elements have the same name and show different values',
    elements: messages,
    reason: 'A message has no value apart from its text'
  },
  {
    situation: 'it does not offer what the user wants to choose',
    elements: allBut(offeringOptions),
    reason: 'Only lists of options and radio groups limit what the user can choose'
  },
  {
    situation: 'it does not offer what the user wants to choose',
    interactions: ['get'],
    reason: 'Reading shows what is chosen, whatever else the list offers'
  },
  {
    situation: 'nothing is chosen in it yet',
    elements: allBut(radioGroups),
    reason: 'A list of options always shows one of its options chosen; other fields have nothing to choose'
  },
  {
    situation: 'it offers nothing to choose yet',
    elements: allBut(listsOfOptions),
    reason: 'A group without radios is not a group of options; other fields have nothing to choose'
  },
  {
    situation: 'it is read-only',
    elements: actions,
    reason: 'Read-only only exists for fields that hold text; actions are disabled instead'
  },
  {
    situation: 'the page recreates it when the user focuses it',
    interactions: ['get', 'mustBeAbleTo', 'mustReceiveMessage'],
    reason: 'Reading a field or a message, or checking that an action is available, does not focus anything'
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
