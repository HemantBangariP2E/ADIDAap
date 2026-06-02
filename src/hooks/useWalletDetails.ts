import { useEffect, useState } from 'react'
import {
  parseWalletDetails,
  syncWalletDetailsToSession,
  type WalletDetails,
} from '../lib/walletDetails'

/** Keeps MPC `walletDetails` in sync when the embedded widget updates localStorage. */
export function useWalletDetails(enabled: boolean): WalletDetails | null {
  const [details, setDetails] = useState<WalletDetails | null>(() =>
    enabled ? syncWalletDetailsToSession() : null,
  )

  useEffect(() => {
    if (!enabled) {
      setDetails(null)
      return
    }

    const sync = () => setDetails(syncWalletDetailsToSession())

    sync()
    window.addEventListener('storage', sync)
    const interval = window.setInterval(sync, 1000)

    return () => {
      window.removeEventListener('storage', sync)
      window.clearInterval(interval)
    }
  }, [enabled])

  return details
}

export function readWalletDetailsOnce(): WalletDetails | null {
  return syncWalletDetailsToSession() ?? parseWalletDetails()
}
