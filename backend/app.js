import express from 'express'
import { buildAnalytics } from './analytics.js'
import { reportingPeriods } from './periods.js'

export function createApp({ records, quality }, staticDir) {
  const app = express()
  const services = [...new Set(records.map(row => row.service))].sort()

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  app.get('/api/services', (_request, response) => {
    response.json({ services })
  })

  app.get('/api/dashboard', (request, response) => {
    const { service = null } = request.query
    if (service !== null && !services.includes(service)) {
      return response.status(400).json({ error: 'Choose one service from /api/services.' })
    }

    const periods = reportingPeriods(records, request.query)
    if (records.length && !periods) {
      return response.status(400).json({
        error: 'Choose 7, 14 or 30 days, or provide valid from and to dates within the dataset.',
      })
    }

    const analytics = buildAnalytics(records, service, periods) ?? {
      available: null,
      period: null, previousPeriod: null, summary: null, services: [], daily: [], insights: [],
    }
    response.json({
      service,
      ...analytics,
      // Cleaning counts describe the full source file, even when filtering.
      dataQuality: quality,
    })
  })

  if (staticDir) app.use(express.static(staticDir))

  app.use((_request, response) => {
    response.status(404).json({ error: 'Endpoint not found.' })
  })

  app.use((error, _request, response, _next) => {
    console.error(error)
    response.status(500).json({ error: 'Could not process the request.' })
  })

  return app
}
