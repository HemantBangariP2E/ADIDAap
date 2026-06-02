import { BrowserProvider, formatEther } from 'ethers'
import { getChainInfo } from './chainConfig'
import { syncNativeTokenToStorage } from './chains'

export type MetaMaskSession = {
  walletAddress: string
  balance: string
  network: string
  blockchain: string
  chainId: number
}

export function isMetaMaskInstalled(): boolean {
  return typeof window !== 'undefined' && Boolean(window.ethereum)
}

/**
 * Connect MetaMask and persist session keys used by the Kalp widget / dapp.
 * Mirrors kalp-embedded-wallet-fe `useWallet.connectWallet` + `addWallet`.
 */
export async function connectMetaMask(): Promise<MetaMaskSession> {
  if (!window.ethereum) {
    throw new Error('Please install MetaMask to use this feature.')
  }

  const accounts = (await window.ethereum.request({
    method: 'eth_requestAccounts',
  })) as string[]

  const account = accounts[0]
  if (!account) {
    throw new Error('No MetaMask account selected.')
  }

  const provider = new BrowserProvider(window.ethereum)
  const balanceWei = await provider.getBalance(account)
  const balance = formatEther(balanceWei)
  const networkInfo = await provider.getNetwork()
  const chainId = Number(networkInfo.chainId)
  const chain = getChainInfo(chainId)

  localStorage.setItem('ownerAddress', account)
  localStorage.setItem('blockchainName', chain.blockchain)
  localStorage.setItem('networkName', chain.network)
  localStorage.setItem('chainIdConfig', String(chainId))
  localStorage.setItem('walletType', 'SELF CUSTODIAL')
  localStorage.setItem('providerName', 'metamask')
  localStorage.setItem('walletProvider', 'metamask')
  localStorage.setItem('isGasless', 'false')
  syncNativeTokenToStorage(chainId)

  return {
    walletAddress: account,
    balance,
    network: chain.network,
    blockchain: chain.blockchain,
    chainId,
  }
}

export function clearMetaMaskSession(): void {
  localStorage.removeItem('ownerAddress')
  localStorage.removeItem('blockchainName')
  localStorage.removeItem('networkName')
  localStorage.removeItem('chainIdConfig')
  localStorage.removeItem('walletType')
  localStorage.removeItem('providerName')
  localStorage.removeItem('walletProvider')
  localStorage.removeItem('userIdentifier')
  localStorage.removeItem('userShard')
}

export function isMetaMaskSession(): boolean {
  return localStorage.getItem('walletProvider') === 'metamask'
}

export function hasWalletSession(): boolean {
  if (localStorage.getItem('ownerAddress')) return true
  try {
    const raw = localStorage.getItem('walletDetails')
    if (!raw || raw === '{}') return false
    const d = JSON.parse(raw) as { walletAddress?: string; wallet_address?: string }
    return Boolean(d?.walletAddress?.trim() || d?.wallet_address?.trim())
  } catch {
    return false
  }
}
