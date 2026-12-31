function whoMissesIt (leftOut) {
  if (leftOut === 'screen reader users') return 'screen reader users are not told; it is not in a live region, or it is hidden from them'
  return 'people who do not use a screen reader do not see it; it is only announced'
}

module.exports = function MessagesNotReceivedByEveryone () {
  const noted = new Map()

  function note ({ text, leftOut }) {
    noted.set(text, leftOut)
  }

  function report () {
    if (noted.size === 0) return undefined
    return [
      'Some messages do not reach every user:',
      ...[...noted].map(([text, leftOut]) => `  - "${text}": ${whoMissesIt(leftOut)}`),
      'For the user: whoever is left out does not know whether what they did worked, or what went wrong.',
      'Technically: the message is either not shown or not in a live region (role="status", role="alert", aria-live or <output>) that screen readers announce when it changes.',
      'How to avoid it: show the message as visible text inside a live region that is already on the page before the message is written in it.',
      '  https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html'
    ].join('\n')
  }

  return Object.freeze({ note, report })
}
