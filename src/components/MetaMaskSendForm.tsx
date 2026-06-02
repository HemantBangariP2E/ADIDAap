import { useState, type FormEvent } from 'react'
import { getExplorerTxUrl } from '../lib/chains'
import { getAppTokenAddress } from '../lib/tokenConfig'
import {
  extractTxHash,
  isValidEthAddress,
  metamaskTokenTransfer,
} from '../lib/kalpTransactions'
import { addTransaction, updateTransaction } from '../lib/transactionStore'
import './MetaMaskSendForm.css'

type MetaMaskSendFormProps = {
  fromAddress: string
  tokenSymbol?: string
  onSent?: () => void
}

export default function MetaMaskSendForm({
  fromAddress,
  tokenSymbol = 'TOKEN',
  onSent,
}: MetaMaskSendFormProps) {
  const tokenAddress = getAppTokenAddress()
  const metamaskReady = typeof window !== 'undefined' && Boolean(window.ethereum)

  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successHash, setSuccessHash] = useState<string | null>(null)

  const canSubmit =
    metamaskReady &&
    !loading &&
    recipient.trim() &&
    amount.trim() &&
    Number.parseFloat(amount) > 0

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessHash(null)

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

    if (!metamaskReady) {
      setError('MetaMask is not available. Install or unlock MetaMask and refresh.')
      return
    }

    setLoading(true)
    const pending = addTransaction({
      txHash: `PENDING_${Date.now()}`,
      from: fromAddress,
      to,
      amount,
      tokenSymbol,
      status: 'PENDING',
    })

    try {
      const { txHash, result } = await metamaskTokenTransfer(to, amount)
      const hash = txHash || extractTxHash(result)

      if (!hash) {
        throw new Error('Transaction submitted but no hash was returned.')
      }

      updateTransaction(pending.id, { txHash: hash, status: 'SUCCESS' })
      setSuccessHash(hash)
      setRecipient('')
      setAmount('')
      onSent?.()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Transaction failed. Please try again.'
      updateTransaction(pending.id, { status: 'FAILED', errorMessage: message })
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mm-send">
      <h2 className="mm-send__title">Send {tokenSymbol}</h2>
      <p className="mm-send__network">
        Token contract{' '}
        <span className="mm-send__mono" title={tokenAddress}>
          {tokenAddress}
        </span>
      </p>

      {!metamaskReady && (
        <p className="mm-send__alert mm-send__alert--error">
          MetaMask extension not detected.
        </p>
      )}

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
          <span>Amount ({tokenSymbol})</span>
          <input
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={loading}
          />
        </label>

        {error && <p className="mm-send__alert mm-send__alert--error">{error}</p>}

        {successHash && (
          <p className="mm-send__alert mm-send__alert--success">
            Sent!{' '}
            <a
              href={getExplorerTxUrl(successHash)}
              target="_blank"
              rel="noreferrer"
            >
              View on explorer
            </a>
          </p>
        )}

        <button type="submit" className="mm-send__submit" disabled={!canSubmit}>
          {loading ? 'Confirm in MetaMask…' : 'Send with MetaMask'}
        </button>
      </form>

      <p className="mm-send__hint">
        Confirm the transfer in MetaMask. You need enough <strong>{tokenSymbol}</strong>{' '}
        and native ETH (or chain gas token) on the <strong>same network</strong> where the
        token contract is deployed.
      </p>
    </section>
  )
}
