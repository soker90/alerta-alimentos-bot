export const getAlertSequence = (url) => {
  const pathname = new URL(url, 'https://www.aesan.gob.es').pathname
  const match = pathname.match(/^\\/alertas\\/(\\d{4})_(\\d+)(?:_[a-z0-9]+)*$/i)

  if (!match) {
    throw new Error(`No se pudo determinar la antigüedad de la alerta: ${url}`)
  }

  return {
    year: Number(match[1]),
    number: Number(match[2])
  }
}

export const compareAlertSequences = (first, second) => {
  return first.year - second.year || first.number - second.number
}

const normalizeAlertUrl = url => new URL(url, 'https://www.aesan.gob.es').pathname

export const getNewAlerts = (alerts, lastNewsUrl) => {
  const lastNewsPath = normalizeAlertUrl(lastNewsUrl)
  const uniqueAlerts = []
  const seenUrls = new Set()

  // AESAN publishes amendments as separate URLs with the same alert number
  // (for example, /2026_97 and /2026_97_amp). Keep each version.
  for (const alert of alerts) {
    const path = normalizeAlertUrl(alert.url)

    if (!seenUrls.has(path)) {
      seenUrls.add(path)
      uniqueAlerts.push(alert)
    }
  }

  // AESAN lists alerts newest first. If the exact last URL is still present,
  // everything before it is new, including amendments to that same alert.
  const lastIndex = uniqueAlerts.findIndex(({ url }) => normalizeAlertUrl(url) === lastNewsPath)

  if (lastIndex !== -1) {
    return uniqueAlerts.slice(0, lastIndex).reverse()
  }

  // If the previous URL has fallen off the current listing, fall back to
  // sequence numbers for ordinary new alerts.
  const lastSequence = getAlertSequence(lastNewsUrl)

  return uniqueAlerts
    .filter(({ url }) => compareAlertSequences(getAlertSequence(url), lastSequence) > 0)
    .toSorted((first, second) => {
      return compareAlertSequences(getAlertSequence(first.url), getAlertSequence(second.url))
    })
}
