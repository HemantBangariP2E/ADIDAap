import { useEffect, useState } from 'react'

const DEFAULT_WIDGET_URL = 'https://embedded-wallet.kalp.studio/my-widget.js'

/** Loads Kalp my-widget.js (exposes exectueMetamaskTxn, executeMPCTokenTxn, etc.) */
export function useKalpWidgetScript() {
  const [ready, setReady] = useState(
    () => typeof window.exectueMetamaskTxn === 'function',
  )
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window.exectueMetamaskTxn === 'function') {
      setReady(true)
      return
    }

    const scriptUrl =
      import.meta.env.VITE_EMBEDDED_WALLET_URL || DEFAULT_WIDGET_URL

    const existing = document.querySelector(
      `script[src="${scriptUrl}"]`,
    ) as HTMLScriptElement | null

    const onReady = () => {
      if (typeof window.exectueMetamaskTxn === 'function') {
        setReady(true)
        setError(null)
      } else {
        setError('Widget loaded but transaction API is unavailable.')
      }
    }

    if (existing) {
      if (existing.dataset.loaded === 'true') {
        onReady()
      } else {
        existing.addEventListener('load', onReady)
        return () => existing.removeEventListener('load', onReady)
      }
      return
    }

    const script = document.createElement('script')
    script.src = scriptUrl
    script.async = true
    script.onload = () => {
      script.dataset.loaded = 'true'
      onReady()
    }
    script.onerror = () => {
      setError('Failed to load Kalp wallet script.')
    }
    document.body.appendChild(script)
  }, [])

  return { ready, error }
}
