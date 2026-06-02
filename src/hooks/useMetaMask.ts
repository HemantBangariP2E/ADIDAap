import { useCallback, useEffect, useState } from 'react'
import { BrowserProvider, formatEther } from 'ethers'
import {
  clearMetaMaskSession,
  connectMetaMask,
  isMetaMaskInstalled,
  isMetaMaskSession,
  type MetaMaskSession,
} from '../lib/metamask'
import { getChainInfo } from '../lib/chainConfig'

export function useMetaMask() {
  const [session, setSession] = useState<MetaMaskSession | null>(null)
  const [connecting, setConnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const syncFromStorage = useCallback(() => {
    const address = localStorage.getItem('ownerAddress')
    if (!address || !isMetaMaskSession()) {
      setSession(null)
      return
    }
    const chainId = Number(localStorage.getItem('chainIdConfig') || '0')
    const chain = getChainInfo(chainId)
    setSession({
      walletAddress: address,
      balance: '0',
      network: localStorage.getItem('networkName') || chain.network,
      blockchain: localStorage.getItem('blockchainName') || chain.blockchain,
      chainId,
    })
  }, [])

  const connect = useCallback(async () => {
    setConnecting(true)
    setError(null)
    try {
      const next = await connectMetaMask()
      setSession(next)
      return next
    } catch (err) {
      const message = err instanceof Error ? err.message : 'MetaMask connection failed'
      setError(message)
      throw err
    } finally {
      setConnecting(false)
    }
  }, [])

  const disconnect = useCallback(() => {
    clearMetaMaskSession()
    setSession(null)
  }, [])

  const refreshBalance = useCallback(async () => {
    if (!window.ethereum || !session?.walletAddress) return
    const provider = new BrowserProvider(window.ethereum)
    const balanceWei = await provider.getBalance(session.walletAddress)
    setSession((prev) =>
      prev ? { ...prev, balance: formatEther(balanceWei) } : prev,
    )
  }, [session?.walletAddress])

  useEffect(() => {
    syncFromStorage()
  }, [syncFromStorage])

  useEffect(() => {
    if (!window.ethereum || !isMetaMaskSession()) return

    const handleAccountsChanged = async (accounts: unknown) => {
      const list = accounts as string[]
      if (!list.length) {
        disconnect()
        return
      }
      try {
        await connect()
      } catch {
        disconnect()
      }
    }

    const handleChainChanged = () => {
      void connect()
    }

    window.ethereum.on?.('accountsChanged', handleAccountsChanged)
    window.ethereum.on?.('chainChanged', handleChainChanged)

    return () => {
      window.ethereum?.removeListener?.('accountsChanged', handleAccountsChanged)
      window.ethereum?.removeListener?.('chainChanged', handleChainChanged)
    }
  }, [connect, disconnect])

  useEffect(() => {
    if (session?.walletAddress) {
      void refreshBalance()
    }
  }, [session?.walletAddress, refreshBalance])

  return {
    session,
    connecting,
    error,
    installed: isMetaMaskInstalled(),
    connect,
    disconnect,
    refreshBalance,
    isMetaMaskSession: isMetaMaskSession(),
  }
}
