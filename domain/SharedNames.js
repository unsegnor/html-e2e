module.exports = function SharedNames () {
  const noted = new Map()

  function note ({ name, count, value }) {
    noted.set(name, { count, value })
  }

  function report () {
    if (noted.size === 0) return undefined
    return [
      'Some elements share the same name; the user read the first one, as all of them showed the same:',
      ...[...noted].map(([name, { count, value }]) => `  - "${name}": ${count} elements showing "${value}"`),
      'For the user: they cannot tell which element a name refers to, and may look at or change the wrong one.',
      'Technically: several fields have the same accessible name.',
      'How to avoid it: give each element a name that tells it apart, for example "billing address" and "shipping address".',
      '  https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html'
    ].join('\n')
  }

  return Object.freeze({ note, report })
}
