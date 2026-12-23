export const getAlertSequence = (url) => {
  const pathname = new URL(url, 'https://www.aesan.gob.es').pathname
  const match = pathname.match(/^\/alertas\/(\d{4})_(\d+)(?:_[a-z0-9]+)*$/i)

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

export const getNewAlerts = (alerts, lastNewsUrl) => {
  const lastSequence = getAlertSequence(lastNewsUrl)
  const alertsBySequence = new Map()

  for (const alert of alerts) {
    const sequence = getAlertSequence(alert.url)
    const key = `${sequence.year}_${sequence.number}`
    const existing = alertsBySequence.get(key)
    const isVariant = url => /\/alertas\/\d{4}_\d+_/i.test(url)

    // AESAN can expose the same alert through AMP/suffixed URLs.
    // Prefer the canonical URL when both forms are present.
    if (!existing || (isVariant(existing.url) && !isVariant(alert.url))) {
      alertsBySequence.set(key, alert)
    }
  }

  return [...alertsBySequence.values()]
    .filter(({ url }) => compareAlertSequences(getAlertSequence(url), lastSequence) > 0)
    .toSorted((first, second) => {
      return compareAlertSequences(getAlertSequence(first.url), getAlertSequence(second.url))
    })
}
