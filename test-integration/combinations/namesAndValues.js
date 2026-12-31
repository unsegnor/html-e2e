const names = [
  { description: 'has accents and is shown in capitals', shown: 'CONTRASEÑA', said: 'contraseña' },
  { description: 'has an apostrophe', shown: "user's name", said: "user's name" },
  { description: 'has double quotes', shown: 'say "hello"', said: 'say "hello"' },
  { description: 'is one word with a number', shown: 'step2', said: 'step2' }
]

const values = [
  { description: 'is empty', value: '', onlyIn: element => element.namedBy !== 'legend' },
  { description: 'has accents and quotes', value: `café "solo" y l'eau` },
  { description: 'has several lines', value: 'first line\nsecond line', onlyIn: element => element.description.startsWith('textarea') }
]

module.exports = { names, values }
