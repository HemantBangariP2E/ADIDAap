import { isMetaMaskSession } from './metamask'
import { getSessionWalletAddress, parseWalletDetails } from './walletDetails'

export function isMpcSession(): boolean {
  if (typeof window === 'undefined') return false
  if (isMetaMaskSession()) return false
  const details = parseWalletDetails()
  if (details?.wallet_type === 'MPC') return true
  const provider = localStorage.getItem('providerName') || localStorage.getItem('walletProvider')
  if (provider === 'MPC') return true
  return Boolean(getSessionWalletAddress())
}

export function getWalletApiKey(): string {
  if (typeof window === 'undefined') {
    return (import.meta.env.VITE_WIDGET_API_KEY as string | undefined)?.trim() ?? ''
  }
  const fromEnv = (import.meta.env.VITE_WIDGET_API_KEY as string | undefined)?.trim()
  const fromStorage =
    localStorage.getItem('apiKey') ||
    localStorage.getItem('apikey') ||
    localStorage.getItem('widgetApiKey') ||
    ''
  return (fromStorage || fromEnv || '').trim()
}

export function getStoredChainId(): number {
  const raw =
    localStorage.getItem('chainIdConfig') ||
    import.meta.env.VITE_DEFAULT_CHAIN_ID ||
    '84532'
  const n = Number.parseInt(raw, 10)
  return Number.isFinite(n) ? n : 84532
}

/** Native currency code for `POST /v2/wallet/balance` and send-transaction. */
export function getNativeCurrency(): string {
  const details = parseWalletDetails()
  const name = (
    localStorage.getItem('blockchainName') ||
    details?.blockchain ||
    'BASE'
  ).toUpperCase()
  if (name === 'POLY' || name === 'POLYGON' || name === 'MATIC') return 'POL'
  if (name === 'BSC' || name === 'BNB') return 'BNB'
  if (name === 'ADI') return 'ETH'
  return 'ETH'
}
