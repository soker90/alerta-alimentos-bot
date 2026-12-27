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

const normalizeAlertUrl = url => new URL(url, 'https://www.aesan.gob.es').pathname

const sortAlerts = alerts => alerts.toSorted((first, second) => {
  const sequenceOrder = compareAlertSequences(
    getAlertSequence(first.url),
    getAlertSequence(second.url)
  )

  return sequenceOrder || normalizeAlertUrl(first.url).localeCompare(normalizeAlertUrl(second.url))
})

export const getNewAlerts = (alerts, lastNewsUrl) => {
  const lastNewsPath = normalizeAlertUrl(lastNewsUrl)
  const uniqueAlerts = []
  const seenUrls = new Set()

  // Keep distinct AESAN amendments, but remove exact duplicate URLs.
  for (const alert of alerts) {
    const path = normalizeAlertUrl(alert.url)

    if (!seenUrls.has(path)) {
      seenUrls.add(path)
      uniqueAlerts.push(alert)
    }
  }

  // AESAN normally lists newest first. This also catches amendments to the
  // latest alert, whose numeric identifier is unchanged.
  const lastIndex = uniqueAlerts.findIndex(({ url }) => normalizeAlertUrl(url) === lastNewsPath)

  if (lastIndex !== -1) {
    const lastSequence = getAlertSequence(lastNewsUrl)

    return sortAlerts(uniqueAlerts.slice(0, lastIndex).filter(({ url }) => {
      return compareAlertSequences(getAlertSequence(url), lastSequence) >= 0
    }))
  }

  // If the stored URL is no longer in AESAN's listing, only publish higher
  // sequence numbers; older entries in the listing must not be replayed.
  const lastSequence = getAlertSequence(lastNewsUrl)

  return sortAlerts(uniqueAlerts.filter(({ url }) => {
    return compareAlertSequences(getAlertSequence(url), lastSequence) > 0
  }))
}
