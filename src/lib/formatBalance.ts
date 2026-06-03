function envelope(data: unknown): Record<string, unknown> {
  if (!data || typeof data !== 'object') return {}
  return data as Record<string, unknown>
}

function unwrapObject(data: unknown): Record<string, unknown> {
  const d = envelope(data)
  const inner = d.result ?? d.data ?? d
  if (inner && typeof inner === 'object' && !Array.isArray(inner)) {
    return inner as Record<string, unknown>
  }
  return d
}

function formatAmount(value: string | number, symbol: string): string {
  const s = typeof value === 'number' ? String(value) : value.trim()
  if (!s) return '—'
  // API may already include a symbol (e.g. "10.0 ETH"); replace with the correct one.
  const amountOnly = s.replace(/\s+[A-Za-z]{2,10}$/i, '').trim() || s
  return symbol ? `${amountOnly} ${symbol}`.trim() : amountOnly
}

/** Native coin line, e.g. `0.05 ETH`. */
export function formatNativeLine(data: unknown, symbol = 'ETH'): string {
  if (typeof data === 'string' || typeof data === 'number') {
    return formatAmount(data, symbol)
  }

  const d = envelope(data)
  const result = d.result ?? d.data

  if (typeof result === 'string' || typeof result === 'number') {
    return formatAmount(result, symbol)
  }

  const o = unwrapObject(data)
  if (typeof o.native === 'string' || typeof o.native === 'number') {
    return formatAmount(o.native, symbol)
  }
  for (const key of ['balance', 'amount', 'value', 'formattedBalance', 'result'] as const) {
    const v = o[key]
    if (typeof v === 'string' && v.trim() && !v.startsWith('{')) {
      return formatAmount(v, symbol)
    }
    if (typeof v === 'number' && Number.isFinite(v)) return formatAmount(v, symbol)
  }
  return '—'
}

export function shortBalanceError(message: string): string {
  const m = message.trim()
  if (/too many requests/i.test(m) || /-32005/.test(m)) {
    return 'RPC rate limit — wait a few seconds and refresh.'
  }
  if (m.length > 120) return `${m.slice(0, 120)}…`
  return m
}
