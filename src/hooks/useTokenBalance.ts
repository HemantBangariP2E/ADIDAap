import { useCallback, useEffect, useState } from 'react'
import { fetchTokenBalance, type TokenBalance } from '../lib/tokenBalance'
import { getAppTokenAddress } from '../lib/tokenConfig'

export function useTokenBalance(walletAddress: string | null | undefined) {
  const [balance, setBalance] = useState<TokenBalance | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!walletAddress || !window.ethereum) {
      setBalance(null)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const next = await fetchTokenBalance(walletAddress, getAppTokenAddress())
      setBalance(next)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load token balance')
      setBalance(null)
    } finally {
      setLoading(false)
    }
  }, [walletAddress])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (!window.ethereum || !walletAddress) return

    const onChange = () => void refresh()
    window.ethereum.on?.('accountsChanged', onChange)
    window.ethereum.on?.('chainChanged', onChange)

    return () => {
      window.ethereum?.removeListener?.('accountsChanged', onChange)
      window.ethereum?.removeListener?.('chainChanged', onChange)
    }
  }, [walletAddress, refresh])

  return { balance, loading, error, refresh }
}
