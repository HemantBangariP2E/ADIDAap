import { CUSTOM_TOKEN_LABEL, getAppTokenAddress } from './tokenConfig'

export const CHAIN_IDS = {
  ETH_MAINNET: '1',
  ETH_SEPOLIA: '11155111',
  BASE_MAINNET: '8453',
  BASE_SEPOLIA: '84532',
  POLYGON_AMOY: '80002',
} as const

export type ChainKind = 'eth' | 'base' | 'polygon'

export type ChainConfig = {
  kind: ChainKind
  tokenAddress: string
  tokenLabel: string
  displayName: string
  isMainnet: boolean
}

function readStorage(): { chainId: string; blockchainName: string } {
  if (typeof window === 'undefined') {
    return { chainId: '', blockchainName: 'BASE' }
  }
  return {
    chainId: localStorage.getItem('chainIdConfig') || '',
    blockchainName: (localStorage.getItem('blockchainName') || 'BASE').toUpperCase(),
  }
}

export function isEthChain(chainId?: string, blockchainName?: string): boolean {
  const { chainId: id, blockchainName: name } =
    chainId !== undefined && blockchainName !== undefined
      ? { chainId, blockchainName: blockchainName.toUpperCase() }
      : readStorage()
  return name === 'ETH' || id === CHAIN_IDS.ETH_SEPOLIA || id === CHAIN_IDS.ETH_MAINNET
}

export function isPolygonChain(chainId?: string, blockchainName?: string): boolean {
  const { chainId: id, blockchainName: name } =
    chainId !== undefined && blockchainName !== undefined
      ? { chainId, blockchainName: blockchainName.toUpperCase() }
      : readStorage()
  return (
    id === CHAIN_IDS.POLYGON_AMOY ||
    name === 'POLYGON' ||
    name === 'MATIC' ||
    name === 'POLY'
  )
}

export function getChainConfig(
  chainId?: string,
  blockchainName?: string,
): ChainConfig {
  const { chainId: id, blockchainName: name } =
    chainId !== undefined && blockchainName !== undefined
      ? { chainId, blockchainName: blockchainName.toUpperCase() }
      : readStorage()

  const customToken = getAppTokenAddress()
  const customLabel = CUSTOM_TOKEN_LABEL

  if (isEthChain(id, name)) {
    const isMainnet = id === CHAIN_IDS.ETH_MAINNET
    return {
      kind: 'eth',
      tokenAddress: customToken,
      tokenLabel: customLabel,
      displayName: isMainnet ? 'Ethereum' : 'Ethereum Sepolia',
      isMainnet,
    }
  }

  if (isPolygonChain(id, name)) {
    return {
      kind: 'polygon',
      tokenAddress: customToken,
      tokenLabel: customLabel,
      displayName: 'Polygon Amoy',
      isMainnet: false,
    }
  }

  if (name === 'ADI') {
    const net = (typeof window !== 'undefined'
      ? localStorage.getItem('networkName')
      : ''
    )?.toUpperCase()
    return {
      kind: 'eth',
      tokenAddress: customToken,
      tokenLabel: customLabel,
      displayName: net === 'MAINNET' ? 'ADI Mainnet' : 'ADI Testnet',
      isMainnet: net === 'MAINNET',
    }
  }

  const isMainnet = id === CHAIN_IDS.BASE_MAINNET
  return {
    kind: 'base',
    tokenAddress: customToken,
    tokenLabel: customLabel,
    displayName: isMainnet ? 'Base' : 'Base Sepolia',
    isMainnet,
  }
}

export function getExplorerTxUrl(txHash: string): string {
  const { chainId: id, blockchainName: name } = readStorage()
  const config = getChainConfig(id, name)

  if (config.kind === 'eth') {
    return config.isMainnet
      ? `https://etherscan.io/tx/${txHash}`
      : `https://sepolia.etherscan.io/tx/${txHash}`
  }

  if (config.kind === 'polygon') {
    return `https://amoy.polygonscan.com/tx/${txHash}`
  }

  return config.isMainnet
    ? `https://basescan.org/tx/${txHash}`
    : `https://sepolia.basescan.org/tx/${txHash}`
}

/** Persist token contract for widget MetaMask helpers */
export function syncNativeTokenToStorage(_chainId?: number): void {
  localStorage.setItem('nativeToken', getAppTokenAddress())
}
