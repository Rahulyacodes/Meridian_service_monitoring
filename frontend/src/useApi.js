import { useEffect, useState } from 'react'

export function useApi(url, retry) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function load() {
      try {
        const response = await fetch(url, { signal })
        if (!response.ok) throw new Error('Request failed')
        const data = await response.json()
        if (!signal.aborted) setResult({ url, retry, data })
      } catch {
        if (!signal.aborted) setResult({ url, retry, error: true })
      }
    }

    load()
    return () => controller.abort()
  }, [url, retry])

  const loading = result?.url !== url || result.retry !== retry
  return { data: result?.data, loading, error: !loading && result.error }
}
