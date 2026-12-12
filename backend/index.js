import { existsSync } from 'node:fs'
import { join } from 'node:path'
import rawUsage from '../data/service-usage.json' with { type: 'json' }
import { createApp } from './app.js'
import { cleanUsage } from './data.js'

const { records, quality } = cleanUsage(rawUsage)
console.log(`Loaded ${records.length} of ${rawUsage.length} usage records`, quality)

const staticDir = process.argv.includes('--serve-ui') ? join(import.meta.dirname, '../frontend/dist') : null
if (staticDir && !existsSync(join(staticDir, 'index.html'))) {
  throw new Error('Run npm run build before starting Meridian.')
}

const app = createApp({ records, quality }, staticDir)
const host = staticDir && process.env.PORT ? '0.0.0.0' : '127.0.0.1'
const port = staticDir ? Number(process.env.PORT ?? 3002) : 3002

app.listen(port, host, (error) => {
  if (error) {
    console.error(error.message)
    process.exitCode = 1
    return
  }

  console.log(`${staticDir ? 'Meridian' : 'API'} listening at http://${host}:${port}`)
})
