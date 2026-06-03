import { useEffect, useState, type FormEvent } from 'react'
import { isValidEthAddress } from '../lib/kalpTransactions'
import type { EstimateGasApiResponse } from '../lib/walletEstimateGas'
import { formatBackendGasSummary } from '../lib/walletEstimateGas'
import './MetaMaskSendForm.css'

type MpcNativeSendFormProps = {
  walletAddress: string
  nativeSymbol: string
  estimateGas: (to: string, amount: number) => Promise<EstimateGasApiResponse>
  sendNative: (to: string, amount: number) => Promise<unknown>
  onSent?: () => void
}

export default function MpcNativeSendForm({
  walletAddress,
  nativeSymbol,
  estimateGas,
  sendNative,
  onSent,
}: MpcNativeSendFormProps) {
  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [gasEstimate, setGasEstimate] = useState<EstimateGasApiResponse | null>(null)
  const [gasLoading, setGasLoading] = useState(false)
  const [gasError, setGasError] = useState('')

  useEffect(() => {
    let cancelled = false
    const to = recipient.trim()
    const amt = Number(amount)
    if (!/^0x[a-fA-F0-9]{40}$/.test(to)) {
      setGasEstimate(null)
      setGasError('')
      setGasLoading(false)
      return
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setGasEstimate(null)
      setGasError('')
      setGasLoading(false)
      return
    }
    setGasLoading(true)
    setGasError('')
    const timer = window.setTimeout(() => {
      void estimateGas(to, amt)
        .then((r) => {
          if (cancelled) return
          setGasEstimate(r)
          setGasError('')
        })
        .catch((e) => {
          if (cancelled) return
          setGasEstimate(null)
          setGasError(String((e as Error).message))
        })
        .finally(() => {
          if (!cancelled) setGasLoading(false)
        })
    }, 450)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [recipient, amount, estimateGas])

  const canSubmit =
    !loading &&
    recipient.trim() &&
    amount.trim() &&
    Number.parseFloat(amount) > 0

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)

    const to = recipient.trim()
    if (!isValidEthAddress(to)) {
      setError('Enter a valid recipient wallet address (0x…).')
      return
    }

    const amountNum = Number.parseFloat(amount)
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setError('Amount must be greater than 0.')
      return
    }

    setLoading(true)
    try {
      const result = await sendNative(to, amountNum)
      const hash =
        typeof result === 'object' &&
        result !== null &&
        'transactionHash' in result &&
        typeof (result as { transactionHash: string }).transactionHash === 'string'
          ? (result as { transactionHash: string }).transactionHash
          : null
      const msg = hash ? `Sent! Tx: ${hash}` : 'Native transfer submitted successfully.'
      setSuccessMsg(msg)
      setRecipient('')
      setAmount('')
      onSent?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transfer failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const gasSummary = formatBackendGasSummary(gasEstimate, nativeSymbol)

  return (
    <section className="mm-send">
      <h2 className="mm-send__title">Send {nativeSymbol}</h2>
      <p className="mm-send__network">
        MPC wallet · signed with your key share + Kalp enclave, then broadcast on-chain
      </p>

      <form className="mm-send__form" onSubmit={(e) => void handleSubmit(e)}>
        <label className="mm-send__field">
          <span>Recipient address</span>
          <input
            type="text"
            placeholder="0x…"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            disabled={loading}
            autoComplete="off"
          />
        </label>

        <label className="mm-send__field">
          <span>Amount ({nativeSymbol})</span>
          <input
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={loading}
          />
        </label>

        {gasLoading && (
          <p className="mm-send__hint">Estimating network fee…</p>
        )}
        {!gasLoading && gasError && (
          <p className="mm-send__alert mm-send__alert--error">Gas estimate: {gasError}</p>
        )}
        {!gasLoading && !gasError && gasSummary && (
          <p className="mm-send__hint">
            Estimated network fee: <strong>{gasSummary}</strong>
          </p>
        )}

        {error && <p className="mm-send__alert mm-send__alert--error">{error}</p>}

        {successMsg && (
          <p className="mm-send__alert mm-send__alert--success">{successMsg}</p>
        )}

        <button type="submit" className="mm-send__submit" disabled={!canSubmit}>
          {loading ? 'Sending…' : `Send ${nativeSymbol}`}
        </button>
      </form>

      <p className="mm-send__hint">
        From <span className="mm-send__mono">{walletAddress}</span>. MPC wallets use{' '}
        <code>POST /v2/wallet/send-transaction</code> (MPC fields + transfer) then chain broadcast.
        Set <code>VITE_CHAIN_RPC_URL</code> if your chain RPC is not in the default list.
      </p>
    </section>
  )
}
