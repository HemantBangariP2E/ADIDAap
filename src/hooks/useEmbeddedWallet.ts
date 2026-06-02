import { useEffect, useRef } from 'react'
import { useKalpWidgetScript } from './useKalpWidgetScript'

/**
 * Renders Kalp MPC login widget into containerId (script loaded via useKalpWidgetScript).
 */
export function useEmbeddedWallet(containerId: string) {
  const { ready } = useKalpWidgetScript()
  const rendered = useRef(false)

  useEffect(() => {
    if (!ready || rendered.current) return

    const apiKey = import.meta.env.VITE_WIDGET_API_KEY
    const redirectUrl = import.meta.env.VITE_REDIRECT_URL || '/dashboard'

    if (!apiKey) {
      console.warn('VITE_WIDGET_API_KEY is not set — MPC widget will not initialize.')
      return
    }

    if (window.renderMyWidget) {
      window.renderMyWidget(containerId, apiKey, redirectUrl)
      rendered.current = true
    }
  }, [ready, containerId])
}
