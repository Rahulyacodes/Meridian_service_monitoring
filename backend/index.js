import rawUsage from '../data/service-usage.json' with { type: 'json' }
import { createApp } from './app.js'
import { cleanUsage } from './data.js'

const { records, quality } = cleanUsage(rawUsage)
console.log(`Loaded ${records.length} of ${rawUsage.length} usage records`, quality)

const app = createApp({ records, quality })
const host = '127.0.0.1'
const port = 3002

app.listen(port, host, (error) => {
  if (error) {
    console.error(error.message)
    process.exitCode = 1
    return
  }

  console.log(`API listening at http://${host}:${port}`)
})
