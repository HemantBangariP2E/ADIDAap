import { useCallback, useEffect, useState } from 'react'
import { getExplorerTxUrl } from '../lib/chains'
import { loadTransactions, type StoredTransaction } from '../lib/transactionStore'
import './TransactionHistoryList.css'

type TransactionHistoryListProps = {
  refreshKey?: number
}

export default function TransactionHistoryList({
  refreshKey = 0,
}: TransactionHistoryListProps) {
  const [txs, setTxs] = useState<StoredTransaction[]>([])

  const refresh = useCallback(() => {
    setTxs(loadTransactions())
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh, refreshKey])

  if (!txs.length) {
    return (
      <section className="tx-history">
        <h2 className="tx-history__title">Activity</h2>
        <p className="tx-history__empty">No transactions yet.</p>
      </section>
    )
  }

  return (
    <section className="tx-history">
      <h2 className="tx-history__title">Activity</h2>
      <ul className="tx-history__list">
        {txs.map((tx) => (
          <li key={tx.id} className="tx-history__item">
            <div className="tx-history__row">
              <span className={`tx-history__status tx-history__status--${tx.status.toLowerCase()}`}>
                {tx.status}
              </span>
              <span className="tx-history__amount">
                {tx.amount} {tx.tokenSymbol}
              </span>
            </div>
            <p className="tx-history__to" title={tx.to}>
              To {tx.to.slice(0, 8)}…{tx.to.slice(-6)}
            </p>
            {tx.status === 'FAILED' && tx.errorMessage && (
              <p className="tx-history__error">{tx.errorMessage}</p>
            )}
            <p className="tx-history__meta">
              {new Date(tx.createdAt).toLocaleString()}
              {tx.status === 'SUCCESS' && tx.txHash && !tx.txHash.startsWith('PENDING_') && (
                <>
                  {' · '}
                  <a
                    href={getExplorerTxUrl(tx.txHash)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Explorer
                  </a>
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
