export type ChainInfo = {
  blockchain: string
  name: string
  network: string
}

/** Chain metadata aligned with kalp-embedded-wallet-fe */
export const chainIdDetails: Record<number, ChainInfo> = {
  1: { blockchain: 'ETH', name: 'Ethereum', network: 'MAINNET' },
  11155111: { blockchain: 'ETH', name: 'Ethereum', network: 'SEPOLIA' },
  84532: { blockchain: 'BASE', name: 'Base', network: 'SEPOLIA' },
  8453: { blockchain: 'BASE', name: 'Base', network: 'MAINNET' },
  80002: { blockchain: 'POLY', name: 'Polygon', network: 'AMOY' },
  137: { blockchain: 'POLY', name: 'Polygon', network: 'MAINNET' },
}

export function getChainInfo(chainId: number): ChainInfo {
  return (
    chainIdDetails[chainId] ?? {
      blockchain: 'ETH',
      name: 'Ethereum',
      network: 'UNKNOWN',
    }
  )
}
