import { useCallback, useEffect, useState } from 'react'
import { formatNativeLine, shortBalanceError } from '../lib/formatBalance'
import {
  getNativeCurrency,
  getNativeDisplaySymbol,
  getStoredChainId,
  getWalletApiKey,
} from '../lib/mpcSession'
import type { EstimateGasApiResponse } from '../lib/walletEstimateGas'
import { sendMpcNativeTransfer } from '../lib/mpcNativeTransfer'
import { apiPost, createWalletApiBase } from '../lib/walletApi'

export function useMpcNativeWallet(walletAddress: string | null) {
  const [balanceLine, setBalanceLine] = useState('—')
  const [balanceLoading, setBalanceLoading] = useState(false)
  const [balanceError, setBalanceError] = useState<string | null>(null)

  const nativeCurrency = getNativeCurrency()
  const nativeSymbol = getNativeDisplaySymbol()

  const refreshBalance = useCallback(async () => {
    if (!walletAddress) return
    setBalanceLoading(true)
    setBalanceError(null)
    try {
      const cid = getStoredChainId()
      const data = await apiPost<unknown>(
        'v2/wallet/balance',
        {
          address: walletAddress,
          chainId: cid,
          currency: nativeCurrency,
        },
        { apiKey: getWalletApiKey() },
        { baseUrl: createWalletApiBase() },
      )
      setBalanceLine(formatNativeLine(data, nativeSymbol))
    } catch (e) {
      setBalanceError(shortBalanceError(String((e as Error).message)))
      setBalanceLine('—')
    } finally {
      setBalanceLoading(false)
    }
  }, [walletAddress, nativeCurrency, nativeSymbol])

  useEffect(() => {
    void refreshBalance()
  }, [refreshBalance])

  const estimateNativeTransferGas = useCallback(
    async (to: string, amount: number): Promise<EstimateGasApiResponse> => {
      if (!walletAddress) throw new Error('No wallet address')
      const cid = getStoredChainId()
      return apiPost<EstimateGasApiResponse>(
        'v2/wallet/estimate-gas',
        {
          chainId: cid,
          from: walletAddress,
          to: to.trim(),
          amount: Number.isFinite(amount) ? amount : 0,
        },
        { apiKey: getWalletApiKey() },
        { baseUrl: createWalletApiBase() },
      )
    },
    [walletAddress],
  )

  const sendNative = useCallback(
    async (to: string, amount: number) => {
      if (!walletAddress) throw new Error('No wallet address')
      const cid = getStoredChainId()
      return sendMpcNativeTransfer({
        fromAddress: walletAddress,
        to,
        amount,
        chainId: cid,
      })
    },
    [walletAddress],
  )

  return {
    nativeSymbol,
    balanceLine,
    balanceLoading,
    balanceError,
    refreshBalance,
    estimateNativeTransferGas,
    sendNative,
  }
}
