/** Wallet API client (same endpoints as custodial-daaps). */

const normalizeBase = (u: string | undefined) => (u?.trim().replace(/\/$/, '') ?? '')

function buildUrl(root: string, path: string): string {
  const p = path.replace(/^\//, '')
  const r = normalizeBase(root)
  if (!r) return `/${p}`
  return `${r}/${p}`
}

function extractJsonObject(text: string): Record<string, unknown> {
  const t = text.trim()
  if (!t) return {}
  try {
    const p = JSON.parse(t) as unknown
    if (p !== null && typeof p === 'object' && !Array.isArray(p)) {
      return p as Record<string, unknown>
    }
  } catch {
    /* ignore */
  }
  return {}
}

function messageFromApiBody(raw: Record<string, unknown>): string | undefined {
  const m = raw.message
  if (typeof m === 'string' && m.trim()) return m.trim()
  if (Array.isArray(m)) {
    const parts = m.filter((x): x is string => typeof x === 'string')
    if (parts.length) return parts.join('; ')
  }
  return undefined
}

function networkErrorDetail(url: string, err: unknown): string {
  const baseMsg = err instanceof Error ? err.message : String(err)
  if (
    baseMsg !== 'Failed to fetch' &&
    baseMsg !== 'Load failed' &&
    baseMsg !== 'NetworkError when attempting to fetch resource.'
  ) {
    return baseMsg
  }
  return `${baseMsg}: no response from ${url}. Check API is running and CORS/proxy settings.`
}

async function readJsonWrappedResponse<T>(
  res: Response,
  okLabel: string,
  _requestUrl: string,
): Promise<T> {
  const text = await res.text()
  const trimmed = text.trim()
  const rawErr = extractJsonObject(text)

  if (!res.ok) {
    const fromBody = messageFromApiBody(rawErr)
    const detail = fromBody || (trimmed && trimmed !== '{}' ? trimmed : '(empty body)')
    throw new Error(`${res.status}: ${detail}`)
  }

  if (!trimmed) {
    throw new Error(`${res.status}: empty response body (${okLabel})`)
  }

  const p = JSON.parse(trimmed) as unknown
  if (p === null || typeof p !== 'object' || Array.isArray(p)) {
    throw new Error(`${res.status}: expected JSON object from ${okLabel}`)
  }
  const raw = p as Record<string, unknown>
  let payload: unknown = raw.result ?? raw

  // ks-wallet-be often wraps as { success, data: { ... } } inside result
  if (
    payload !== null &&
    typeof payload === 'object' &&
    !Array.isArray(payload) &&
    'data' in payload
  ) {
    const envelope = payload as Record<string, unknown>
    if (envelope.data !== undefined && envelope.data !== null) {
      payload = envelope.data
    }
  }

  return payload as T
}

/** Read `partialSignature` from send-transaction / mpc sign (flat or nested envelope). */
export function extractPartialSignature(res: unknown): string {
  if (!res || typeof res !== 'object') {
    throw new Error('Invalid MPC sign response')
  }
  const root = res as Record<string, unknown>
  const direct = root.partialSignature
  if (typeof direct === 'string' && direct.trim()) return direct.trim()

  const data = root.data
  if (data && typeof data === 'object') {
    const nested = (data as Record<string, unknown>).partialSignature
    if (typeof nested === 'string' && nested.trim()) return nested.trim()
  }

  throw new Error('MPC sign response missing partialSignature')
}

/** `https://alpha-wallet-api.kalp.studio` — balance & send-transaction live here. */
export const DEFAULT_WALLET_API_BASE = 'https://alpha-wallet-api.kalp.studio'

export function createWalletApiBase(): string {
  return (
    normalizeBase(import.meta.env.VITE_CREATE_WALLET_BASE_URL as string | undefined) ||
    normalizeBase(import.meta.env.VITE_API_BASE_URL as string | undefined) ||
    DEFAULT_WALLET_API_BASE
  )
}

export type ApiConfig = { apiKey?: string }

export type ApiPostOptions = {
  baseUrl?: string
}

export async function apiPost<T>(
  path: string,
  body: Record<string, unknown>,
  cfg: ApiConfig,
  opts?: ApiPostOptions,
): Promise<T> {
  const root = normalizeBase(opts?.baseUrl ?? createWalletApiBase())
  const url = buildUrl(root, path)
  const apiKeyHeader = (cfg.apiKey ?? '').trim()
  if (!apiKeyHeader) {
    throw new Error('Missing API key. Set VITE_WIDGET_API_KEY in .env.')
  }

  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: apiKeyHeader,
        'ngrok-skip-browser-warning': 'true',
      },
      body: JSON.stringify(body),
    })
  } catch (e) {
    throw new Error(networkErrorDetail(url, e))
  }
  return readJsonWrappedResponse<T>(res, `POST ${path}`, url)
}
