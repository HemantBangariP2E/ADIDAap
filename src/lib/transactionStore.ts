export type StoredTransaction = {
  id: string
  txHash: string
  from: string
  to: string
  amount: string
  tokenSymbol: string
  status: 'SUCCESS' | 'FAILED' | 'PENDING'
  errorMessage?: string
  createdAt: number
}

const STORAGE_KEY = 'mpcdapp_transactions'

export function loadTransactions(): StoredTransaction[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as StoredTransaction[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveTransactions(txs: StoredTransaction[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(txs))
}

export function addTransaction(tx: Omit<StoredTransaction, 'id' | 'createdAt'>): StoredTransaction {
  const entry: StoredTransaction = {
    ...tx,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    createdAt: Date.now(),
  }
  const all = [entry, ...loadTransactions()].slice(0, 100)
  saveTransactions(all)
  return entry
}

export function updateTransaction(
  id: string,
  patch: Partial<Pick<StoredTransaction, 'txHash' | 'status' | 'errorMessage'>>,
): void {
  const all = loadTransactions().map((t) => (t.id === id ? { ...t, ...patch } : t))
  saveTransactions(all)
}
