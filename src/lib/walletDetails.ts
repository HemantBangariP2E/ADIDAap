/** Parsed from `localStorage.walletDetails` (Kalp MPC widget after OTP). */
export type WalletDetails = {
  success?: boolean
  message?: string
  userIndentifier?: string
  userIdentifier?: string
  AuthType?: string
  blockchain?: string
  network?: string
  mpc_session_id?: string
  recoverySessionId?: string
  resharedAt?: string
  newClientShare?: string
  walletAddress?: string
  wallet_address?: string
  wallet_type?: string
  blockchainNetworkConfig?: Array<{
    blockchain?: string
    network?: string
    chainId?: number | string
  }>
}

export function parseWalletDetails(): WalletDetails | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem('walletDetails')
    if (!raw || raw === '{}' || raw === 'null') return null
    const data = JSON.parse(raw) as WalletDetails
    if (!data || typeof data !== 'object') return null
    return data
  } catch {
    return null
  }
}

export function getWalletAddressFromDetails(details: WalletDetails | null): string | null {
  if (!details) return null
  const addr = details.walletAddress || details.wallet_address
  return addr?.trim() || null
}

/** Copy widget `walletDetails` into keys used by balance/send APIs. */
export function syncWalletDetailsToSession(): WalletDetails | null {
  const details = parseWalletDetails()
  if (!details) return null

  const address = getWalletAddressFromDetails(details)
  if (address) {
    localStorage.setItem('ownerAddress', address)
  }
  if (details.blockchain) {
    localStorage.setItem('blockchainName', details.blockchain)
  }
  if (details.network) {
    localStorage.setItem('networkName', details.network)
  }
  if (details.wallet_type) {
    localStorage.setItem('walletType', details.wallet_type)
  }
  const userId = details.userIndentifier || details.userIdentifier
  if (userId) {
    localStorage.setItem('userIdentifier', userId)
  }
  if (details.mpc_session_id) {
    localStorage.setItem('sessionId', details.mpc_session_id)
  }

  const cfg = details.blockchainNetworkConfig?.[0]
  if (cfg?.blockchain) {
    localStorage.setItem('blockChainConfig', cfg.blockchain)
  }
  if (cfg?.network) {
    localStorage.setItem('networkConfig', cfg.network)
  }
  if (cfg?.chainId != null && cfg.chainId !== '') {
    localStorage.setItem('chainIdConfig', String(cfg.chainId))
  }

  if (details.wallet_type === 'MPC' && !localStorage.getItem('walletProvider')) {
    localStorage.setItem('providerName', 'MPC')
  }

  return details
}

export function getSessionWalletAddress(): string | null {
  if (typeof window === 'undefined') return null
  const fromOwner = localStorage.getItem('ownerAddress')
  if (fromOwner) return fromOwner
  return getWalletAddressFromDetails(parseWalletDetails())
}

export function hasWalletDetailsSession(): boolean {
  return Boolean(getSessionWalletAddress())
}

export function formatNetworkLabel(blockchain?: string, network?: string): string {
  const b = (blockchain ?? '').trim()
  const n = (network ?? '').trim()
  if (b && n) return `${b} · ${n}`
  return b || n || '—'
}

export function shortenId(id: string, head = 8, tail = 6): string {
  if (id.length <= head + tail + 3) return id
  return `${id.slice(0, head)}…${id.slice(-tail)}`
}
